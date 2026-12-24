import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';

async function fixture(t) {
  const dir = await mkdtemp(fileURLToPath(new URL('../.tmp-ordinary-', import.meta.url)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  let clock = 0;
  const deliveries = [], errors = [];
  const agent = { id: 'worker', followup: input => deliveries.push({ time: clock, mode: 'append', text: input.content[0].text }),
    steer: input => deliveries.push({ time: clock, mode: 'interrupt', text: input.content[0].text }) };
  const agents = { list: () => [agent], get: id => id === agent.id ? agent : undefined };
  const config = { teamDir: dir, teamId: 'ordinary', instanceId: 'b', enrolledSessionIds: ['worker'] };
  const a = createCollaboration({ ...config, instanceId: 'a', enrolledSessionIds: ['sender'] });
  const b = createCollaboration(config, { agents });
  await b.touchMany([agent]);
  const start = (options = {}) => {
    const d = createInboxDispatcher({ store: b.store, identity: b.identity, agents, now: () => clock,
      config: { dispatcherWakeOn: ['direct', 'assignment'] }, report: error => errors.push(error), ...options });
    t.after(() => d.stop());
    return d;
  };
  const dispatcher = start();
  const post = text => a.perform('team_talk', { action: 'start', topic: text, message: text,
    operationId: text, toAgentId: 'b:worker' }, { agent: { id: 'sender' } });
  const task = (title, deliveryMode = 'append') => a.perform('team_task', { action: 'create', title,
    operationId: title, ownerAgentId: 'b:worker', deliveryMode }, { agent: { id: 'sender' } });
  const confirm = id => a.perform('team_talk', { action: 'start', topic: id, operationId: id,
    toAgentId: 'b:worker', signal: { requestId: id, status: 'requested' } }, { agent: { id: 'sender' } });
  const scan = async time => { clock = time; await dispatcher.scanNow(true); };
  return { a, b, agent, dispatcher, deliveries, errors, post, task, confirm, scan, start };
}

test('ordinary A/B coalesces at 250ms, stays append, and sustained C waits for the original 10s boundary', async t => {
  const f = await fixture(t);
  await f.post('A'); await f.scan(0);
  await f.post('B1'); await f.post('B2'); await f.scan(249);
  assert.equal(f.deliveries.length, 1);
  await f.scan(250);
  assert.deepEqual(f.deliveries.map(d => [d.time, d.mode]), [[0, 'append'], [250, 'append']]);
  assert.match(f.deliveries[1].text, /Original message[^\n]*\nB1[\s\S]*Original message[^\n]*\nB2/);
  await f.post('C'); await f.scan(9999);
  assert.equal(f.deliveries.length, 2);
  await f.scan(10000);
  assert.equal(f.deliveries.at(-1).time, 10000);
  assert.match(f.deliveries.at(-1).text, /\nC$/);
});

test('ordinary early delivery cannot spend the independent append-assignment opportunity or delay interrupt', async t => {
  const f = await fixture(t);
  await f.post('A'); await f.scan(0);
  await f.post('B'); await f.scan(250);
  await f.task('reserved assignment'); await f.scan(251);
  assert.equal(f.deliveries.length, 3);
  assert.match(f.deliveries[2].text, /title: reserved assignment/);
  await f.task('interrupt', 'interrupt'); await f.scan(252);
  assert.equal(f.deliveries.at(-1).mode, 'interrupt');
  await f.post('C'); await f.scan(9999);
  assert.equal(f.deliveries.length, 4);
});

test('failed ordinary fast batch backs off 10s without acknowledging either queued message', async t => {
  const f = await fixture(t);
  await f.post('A'); await f.scan(0);
  const before = (await f.b.store.read()).delivery.messageCursors['b:worker'];
  await f.post('B'); await f.post('C');
  const accept = f.agent.followup;
  f.agent.followup = () => { throw new Error('host busy'); };
  await f.scan(250);
  assert.equal(f.errors.length, 1);
  assert.equal((await f.b.store.read()).delivery.messageCursors['b:worker'], before);
  f.agent.followup = accept;
  await f.scan(10249); assert.equal(f.deliveries.length, 1);
  await f.scan(10250); assert.equal(f.deliveries.length, 2);
  assert.match(f.deliveries[1].text, /\nB[\s\S]*\nC$/);
});

test('uncommitted first wake earns no fast slot and restart retains only committed cursors', async t => {
  const f = await fixture(t);
  await f.post('A');
  const update = f.b.store.updateSnapshot;
  f.b.store.updateSnapshot = async () => { throw new Error('commit failed'); };
  await assert.rejects(f.scan(0), /commit failed/);
  f.b.store.updateSnapshot = update;
  await f.scan(250); assert.equal(f.deliveries.length, 1);
  await f.scan(10000); assert.equal(f.deliveries.length, 2);
  await f.post('B'); await f.scan(10250);
  assert.equal(f.deliveries.length, 3);
  f.dispatcher.stop();
  await f.start().scanNow(true);
  assert.equal(f.deliveries.length, 3);
});

test('ready directed confirmation overtakes the ordinary fast slot without acknowledging its backlog', async t => {
  const f = await fixture(t);
  await f.post('A'); await f.scan(0);
  await f.post('B'); await f.confirm('confirm');
  await f.scan(250);
  assert.equal(f.deliveries[1].mode, 'interrupt');
  assert.match(f.deliveries[1].text, /"requestId":"confirm"/);
  assert.doesNotMatch(f.deliveries[1].text, /\nB/);
  await f.scan(251);
  assert.equal(f.deliveries[2].mode, 'append');
  assert.match(f.deliveries[2].text, /\nB$/);
});

test('after a full chat batch, task rotation cannot take the early slot before a ready confirmation',async t=>{
  const f=await fixture(t);
  for(let i=0;i<6;i++)await f.post(`post-${i}`);
  await f.scan(0);
  assert.equal(f.deliveries[0].text.match(/eventId: message:/g).length,5);
  await f.task('ready assignment');await f.confirm('ready receipt');
  await f.scan(250);
  assert.equal(f.deliveries[1].mode,'interrupt');
  assert.match(f.deliveries[1].text,/ready receipt/);
  await f.scan(251);
  assert.equal(f.deliveries[2].mode,'append');
  assert.match(f.deliveries[2].text,/ready assignment[\s\S]*post-5/);
  await f.scan(10000);
  assert.equal(f.deliveries.length,3);
});

test('a cooling confirmation cannot hide a ready ordinary fast batch', async t => {
  const f = await fixture(t);
  await f.post('A'); await f.scan(0);
  await f.confirm('first-confirm'); await f.scan(100);
  await f.post('B'); await f.confirm('next-confirm'); await f.scan(349);
  assert.equal(f.deliveries[2].mode, 'append');
  assert.match(f.deliveries[2].text, /\nB$/);
  await f.scan(350);
  assert.equal(f.deliveries[3].mode, 'interrupt');
  assert.match(f.deliveries[3].text, /"requestId":"next-confirm"/);
});

test('signals without steer never consume the ordinary fast slot', async t => {
  const f = await fixture(t);
  delete f.agent.steer;
  await f.post('A'); await f.scan(0);
  await f.confirm('confirm'); await f.scan(250);
  assert.equal(f.deliveries.length, 1);
  await f.scan(10000);
  assert.equal(f.deliveries.length, 2);
  assert.equal(f.deliveries[1].mode, 'append');
});

test('observer signals are not ordinary messages and get no ordinary early batch', async t => {
  const f = await fixture(t);
  f.dispatcher.stop();
  const d = f.start({ config: { dispatcherWakeOn: ['direct', 'thread'] } });
  await f.post('A'); await d.scanNow(true);
  await f.b.setEnrollment(['worker', 'peer']);
  await f.b.touchMany([{ id: 'peer' }]);
  await f.a.perform('team_talk', { action: 'start', topic: 'observed', operationId: 'observed',
    toAgentId: 'b:peer', participants: ['b:worker'], signal: { requestId: 'observed', status: 'requested' } },
  { agent: { id: 'sender' } });
  await f.scan(250); // Advance the shared clock; the stopped dispatcher does no work.
  await d.scanNow(true);
  assert.equal(f.deliveries.length, 1);
  await f.scan(10000); await d.scanNow(true);
  assert.equal(f.deliveries.length, 2);
  assert.equal(f.deliveries[1].mode, 'append');
});

test('state observer receives the read-only snapshot and stamp without affecting delivery on failure', async t => {
  const f = await fixture(t);
  f.dispatcher.stop();
  const observations = [];
  const d = f.start({ onStateChange: (state, stamp) => { observations.push({ state, stamp }); throw new Error('observer failed'); } });
  await f.post('A'); await d.scanNow(true);
  assert.equal(observations.length, 1);
  assert.equal(typeof observations[0].stamp, 'string');
  assert.equal(observations[0].state.threads.length, 1);
  assert.equal(f.deliveries.length, 1);
  assert.equal(f.errors[0].message, 'observer failed');
  d.stop(); await d.scanNow(true);
  assert.equal(observations.length, 1);
});
