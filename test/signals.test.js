import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';

async function fixture(t) {
  const dir = await mkdtemp(fileURLToPath(new URL('../.tmp-signal-', import.meta.url)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { teamDir: dir, teamId: 'signals', instanceId: 'host', enrolledSessionIds: ['a', 'b', 'c'] };
  const collab = createCollaboration(config);
  await collab.touchMany(['a', 'b', 'c'].map(id => ({ id })));
  const talk = (id, args) => collab.perform('team_talk', args, { agent: { id } });
  const signal = { requestId: 'confirm-1', status: 'requested', response: 'Please confirm readiness' };
  const args = { action: 'start', topic: 'Confirmation', operationId: 'request', toAgentId: 'host:b', signal };
  const { result: thread } = await talk('a', args);
  const reply = (status, fields = {}, id = 'b') => talk(id, { action: 'reply', threadId: thread.id,
    operationId: status, signal: { requestId: signal.requestId, status }, ...fields });
  return { dir, config, collab, talk, signal, args, thread, reply };
}

test('signals remain durable, structured and independent from natural-language acknowledgements', async t => {
  const f = await fixture(t);
  assert.deepEqual(f.thread.messages[0].signal, f.signal);
  await f.talk('b', { action: 'reply', threadId: f.thread.id, operationId: 'words', message: 'confirmed completed' });
  const accepted = await f.reply('accepted', { signal: { requestId: f.signal.requestId, status: 'accepted', response: 'Ready' } });
  assert.equal(accepted.result.to, 'host:a');
  assert.deepEqual(accepted.result.mentions, ['host:a']);
  await f.reply('completed');
  const reopened = createCollaboration(f.config);
  const page = await reopened.perform('team_talk', { action: 'read', threadId: f.thread.id }, { agent: { id: 'a' } });
  assert.deepEqual(page.messages.filter(m => m.signal).map(m => m.signal.status), ['requested', 'accepted', 'completed']);
  assert.equal(page.messages[1].signal, undefined);
  const inbox = await f.talk('a', { action: 'inbox' });
  assert.equal(inbox.messages.at(-1).signal.status, 'completed');
  await assert.rejects(f.reply('failed'), { code: 'SIGNAL_CONFLICT' });
});

test('signal responses enforce original recipient, thread, correlation and terminal status', async t => {
  const f = await fixture(t);
  const other = await f.talk('a', { action: 'start', topic: 'Other', operationId: 'other' });
  const bytes = await readFile(f.collab.store.statePath);
  for (const [run, code] of [
    [() => f.reply('accepted', {}, 'c'), 'SIGNAL_FORBIDDEN'],
    [() => f.reply('accepted', { threadId: other.result.id }), 'SIGNAL_NOT_FOUND'],
    [() => f.reply('accepted', { toAgentId: 'host:c' }), 'INVALID_INPUT'],
    [() => f.reply('accepted', { signal: { requestId: 'missing', status: 'accepted' } }), 'SIGNAL_NOT_FOUND'],
    [() => f.talk('a', { ...f.args, operationId: 'duplicate-request' }), 'SIGNAL_CONFLICT']
  ]) {
    await assert.rejects(run(), { code });
    assert.deepEqual(await readFile(f.collab.store.statePath), bytes);
  }
  await f.reply('rejected');
  await assert.rejects(f.reply('completed'), { code: 'SIGNAL_CONFLICT' });
});

test('signal replay detects changed fields and stays idempotent after terminal resolution', async t => {
  const f = await fixture(t);
  await f.reply('completed');
  assert.equal((await f.reply('completed')).duplicate, true);
  assert.equal((await f.talk('a', f.args)).duplicate, true);
  for (const signal of [{ ...f.signal, response: 'changed' }, { ...f.signal, requestId: 'another' }]) {
    await assert.rejects(f.talk('a', { ...f.args, signal }), { code: 'OPERATION_CONFLICT' });
  }
  await assert.rejects(f.reply('completed', { signal: { requestId: f.signal.requestId, status: 'completed', response: 'changed' } }), { code: 'OPERATION_CONFLICT' });
});

test('signals validate input without affecting legacy messages or weakening read-only policies', async t => {
  const f = await fixture(t);
  for (const signal of [null, [], {}, { requestId: 'x', status: 'confirmed' },
    { requestId: ' ', status: 'requested' }, { requestId: 'x', status: 'requested', response: {} },
    { requestId: 'x', status: 'requested', response: 'x'.repeat(2001) },
    { requestId: 'x', status: 'requested', senderId: 'host:b' }]) {
    await assert.rejects(f.talk('a', { ...f.args, operationId: 'bad', signal }), { code: 'INVALID_INPUT' });
  }
  for (const toAgentId of [undefined, 'host:a']) {
    await assert.rejects(f.talk('a', { ...f.args, operationId: 'bad', toAgentId, signal: { requestId: 'new', status: 'requested' } }), { code: 'INVALID_INPUT' });
  }
  await f.collab.store.updateSnapshot(state => {
    state.policies = { 'host:b': { access: 'review', revision: 1 } };
    return { changed: true };
  });
  assert.equal((await f.reply('accepted')).result.signal.status, 'accepted');
  await f.collab.store.updateSnapshot(state => {
    state.policies['host:b'] = { access: 'read', revision: 2 };
    return { changed: true };
  });
  await assert.rejects(f.reply('completed'), { code: 'READ_ONLY' });
  const state = await f.collab.store.read();
  state.threads[0].messages[0].signal.status = 'invented';
  const corrupt = JSON.stringify(state);
  await writeFile(f.collab.store.statePath, corrupt);
  await assert.rejects(f.collab.store.read(), { code: 'CORRUPT_STORE' });
  assert.equal(await readFile(f.collab.store.statePath, 'utf8'), corrupt);
});

test('dispatcher carries bounded structured signals and retry guidance without interpreting text', async t => {
  const f = await fixture(t);
  const received = [];
  const agent = { id: 'b', async followup(input) { received.push(input); } };
  const dispatcher = createInboxDispatcher({ store: f.collab.store, identity: f.collab.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => dispatcher.stop());
  await dispatcher.scanNow(true);
  assert.equal(received.length, 1);
  assert.match(received[0].content[0].text, /"requestId":"confirm-1","status":"requested"/);
  assert.match(received[0].content[0].text, /team_talk reply/);
  assert.match(received[0].content[0].text, /not permission/);
});

test('Host exposes signal schema and lossless structured tool JSON', async t => {
  const f = await fixture(t);
  const registered = [];
  t.after(apply({ tools: { register(tool) { registered.push(tool); return () => {}; } }, on() {}, get() {} }, selected(f.config, 'a', 'b')));
  const tool = registered.find(tool => tool.name === 'team_talk');
  assert.deepEqual(tool.parameters.properties.signal.required, ['requestId', 'status']);
  const result = await tool.execute({ action: 'read', threadId: f.thread.id }, { agent: { id: 'a' } });
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
  assert.deepEqual(result.messages[0].signal, f.signal);
});

test('concurrent terminal signals serialize and a duplicate accepted transition cannot overwrite history', async t => {
  const f = await fixture(t);
  await f.reply('accepted');
  await assert.rejects(f.reply('accepted', { operationId: 'accepted-again' }), { code: 'SIGNAL_CONFLICT' });
  const settled = await Promise.allSettled([f.reply('completed'), f.reply('failed')]);
  assert.equal(settled.filter(row => row.status === 'fulfilled').length, 1);
  assert.equal(settled.find(row => row.status === 'rejected').reason.code, 'SIGNAL_CONFLICT');
  await assert.rejects(f.talk('a', { action: 'read', threadId: f.thread.id, signal: f.signal }), { code: 'INVALID_INPUT' });
});

test('escaped long signal responses cannot strand dispatcher delivery behind the batch budget', async t => {
  const f = await fixture(t);
  await f.reply('completed', { message: 'x'.repeat(4000), signal: { requestId: f.signal.requestId, status: 'completed', response: '\u0001'.repeat(2000) } });
  const received = [];
  const agent = { id: 'a', async followup(input) { received.push(input); } };
  const dispatcher = createInboxDispatcher({ store: f.collab.store, identity: f.collab.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => dispatcher.stop());
  await dispatcher.scanNow(true);
  assert.equal(received.length, 1);
  assert.ok(received[0].content[0].text.length <= 8192);
  assert.match(received[0].content[0].text, /"responseTruncated":true/);
});
