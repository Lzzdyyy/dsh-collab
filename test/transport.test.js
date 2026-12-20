import test from 'node:test';
import assert from 'node:assert/strict';
import { request, createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createLoopbackHintReceiver, notifyLoopbackHint } from '../transport.js';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';

const token = () => randomBytes(32).toString('hex');
function post(endpoint, secret, { body = '{"version":1}', headers = {}, method = 'POST' } = {}) {
  return new Promise((resolve, reject) => {
    const req = request(endpoint, { method, agent: false, headers: {
      Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body), ...headers
    } }, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); });
    req.on('error', reject);
    req.end(body);
  });
}

test('opt-in receiver accepts a bounded authenticated hint and closes idempotently', async t => {
  const secret = token();
  let hints = 0;
  const receiver = await createLoopbackHintReceiver({ token: secret, onHint: () => hints++ });
  t.after(() => receiver.close());
  assert.match(receiver.endpoint, /^http:\/\/127\.0\.0\.1:\d+\/dsh-collab\/hint$/);
  assert.equal(await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret }), true);
  assert.equal(hints, 1);
  await receiver.close();
  await receiver.close();
  assert.equal(await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret }), false);
});

test('receiver rejects browser origins, wrong credentials, wrong routes and payloads', async t => {
  const secret = token();
  let hints = 0;
  const receiver = await createLoopbackHintReceiver({ token: secret, onHint: () => hints++ });
  t.after(() => receiver.close());
  assert.equal(await post(receiver.endpoint, token()), 401);
  assert.equal(await post(receiver.endpoint, secret, { headers: { Origin: 'http://localhost:1234' } }), 403);
  assert.equal(await post(receiver.endpoint, secret, { headers: { Host: 'example.invalid' } }), 403);
  assert.equal(await post(receiver.endpoint + '/other', secret), 404);
  assert.equal(await post(receiver.endpoint, secret, { method: 'GET' }), 404);
  assert.equal(await post(receiver.endpoint, secret, { headers: { 'Content-Type': 'text/plain' } }), 415);
  for (const body of ['{', 'null', '[]', '{"version":2}', '{"version":1,"message":"do work"}']) {
    assert.equal(await post(receiver.endpoint, secret, { body }), 400);
  }
  assert.equal(await post(receiver.endpoint, secret, { body: 'x'.repeat(129) }), 413);
  assert.equal(hints, 0);
});

test('transport validates configuration and does not allow arbitrary remote endpoints', async () => {
  for (const secret of ['', 'x'.repeat(31), 'x'.repeat(257), 'x'.repeat(32) + '\n']) {
    await assert.rejects(createLoopbackHintReceiver({ token: secret, onHint() {} }), TypeError);
  }
  for (const endpoint of ['https://127.0.0.1:1234/dsh-collab/hint', 'http://localhost:1234/dsh-collab/hint',
    'http://192.0.2.1:1234/dsh-collab/hint', 'http://127.0.0.1/dsh-collab/hint',
    'http://user@127.0.0.1:1234/dsh-collab/hint', 'http://127.0.0.1:1234/dsh-collab/hint?token=secret',
    'http://127.0.0.1:1234/dsh-collab/hint#fragment', 'http://2130706433:1234/dsh-collab/hint']) {
    assert.throws(() => notifyLoopbackHint({ endpoint, token: token() }), TypeError);
  }
  assert.throws(() => notifyLoopbackHint({ endpoint: 'http://127.0.0.1:1234/dsh-collab/hint', token: token(), timeoutMs: 0 }), TypeError);
});

test('hung peer times out and callback failures do not become delivery acknowledgements', async t => {
  const server = createServer(() => {});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  assert.equal(await notifyLoopbackHint({ endpoint: `http://127.0.0.1:${server.address().port}/dsh-collab/hint`, token: token(), timeoutMs: 30 }), false);
  const reported = [];
  const secret = token();
  const receiver = await createLoopbackHintReceiver({ token: secret, onHint() { throw new Error('scan failed'); }, report: error => reported.push(error.message) });
  t.after(() => receiver.close());
  assert.equal(await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret }), true);
  assert.deepEqual(reported, ['scan failed']);
});

test('hint only rereads durable messages; duplicate/lost hints do not duplicate or lose delivery', async t => {
  const dir = await mkdtemp(fileURLToPath(new URL('../.tmp-transport-', import.meta.url)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { teamDir: dir, teamId: 'transport', instanceId: 'host', enrolledSessionIds: ['a', 'b'] };
  const collab = createCollaboration(config);
  await collab.touchMany([{ id: 'a' }, { id: 'b' }]);
  const received = [];
  const agent = { id: 'b', async followup(value) { received.push(value); } };
  const dispatcher = createInboxDispatcher({ store: collab.store, identity: collab.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => dispatcher.stop());
  const secret = token();
  let scan;
  const receiver = await createLoopbackHintReceiver({ token: secret, onHint: () => { scan = dispatcher.scanNow(true); return scan; } });
  t.after(() => receiver.close());
  const bytes = await readFile(collab.store.statePath);
  await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret });
  await scan;
  assert.equal(received.length, 0);
  assert.deepEqual(await readFile(collab.store.statePath), bytes);
  await collab.perform('team_talk', { action: 'start', topic: 'Durable first', message: 'hello', toAgentId: 'host:b', operationId: 'first' }, { agent: { id: 'a' } });
  await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret });
  await scan;
  assert.equal(received.length, 1);
  await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret });
  await scan;
  assert.equal(received.length, 1);
  await receiver.close();
  // A fresh process can recover from the same store without any transport.
  const reopened = createCollaboration(config);
  const recovering = createInboxDispatcher({ store: reopened.store, identity: reopened.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => recovering.stop());
  await collab.perform('team_talk', { action: 'start', topic: 'Offline fallback', message: 'persisted', toAgentId: 'host:b', operationId: 'second' }, { agent: { id: 'a' } });
  assert.equal(await notifyLoopbackHint({ endpoint: receiver.endpoint, token: secret }), false);
  await recovering.scanNow(true);
  assert.equal(received.length, 2);
  await recovering.scanNow(true);
  assert.equal(received.length, 2);
});
