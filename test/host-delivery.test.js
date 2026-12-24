import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';

async function fixture(t, dispatcherWakeOn = ['assignment', 'direct']) {
  const dir = await mkdtemp(fileURLToPath(new URL('../.tmp-test-', import.meta.url)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const deliveries = [];
  const live = { id: 'worker', status: 'running',
    followup: input => deliveries.push({ mode: 'append', input }),
    steer: input => deliveries.push({ mode: 'interrupt', input }) };
  let current = live;
  const agents = { list: () => current ? [current] : [], get: id => id === 'worker' ? current : undefined };
  const config = { teamDir: dir, teamId: 'test', instanceId: 'b', enrolledSessionIds: ['worker'] };
  const a = createCollaboration({ ...config, instanceId: 'a', enrolledSessionIds: ['sender'] });
  const b = createCollaboration(config, { agents });
  await b.touchMany(agents.list());
  let clock = 0;
  const errors = [];
  const dispatcher = createInboxDispatcher({ store: b.store, identity: b.identity, agents,
    now: () => clock, report: error => errors.push(error), config: { dispatcherWakeOn } });
  t.after(() => dispatcher.stop());
  const call = args => a.perform('team_task', args, { agent: { id: 'sender' } });
  const add = (title, fields = {}) => call({ action: 'create', title, operationId: title, ownerAgentId: 'b:worker', ...fields });
  const post = text => a.perform('team_talk', { action: 'start', topic: text, message: text, operationId: text,
    toAgentId: 'b:worker' }, { agent: { id: 'sender' } });
  const profile = () => a.perform('team_find', { action: 'profile', memberId: 'b:worker' }, { agent: { id: 'sender' } });
  return { a, b, live, agents, config, deliveries, errors, dispatcher, call, add, post, profile,
    advance: (ms = 10001) => { clock += ms; }, remove: () => { current = undefined; } };
}

test('task delivery mode validates aliases and exact operation replay', async t => {
  const f = await fixture(t);
  const first = await f.add('steer', { interruption: true });
  assert.equal(first.task.deliveryMode, 'interrupt');
  assert.equal((await f.add('steer', { deliveryMode: 'interrupt' })).duplicate, true);
  await assert.rejects(f.add('steer', { deliveryMode: 'append' }), { code: 'OPERATION_CONFLICT' });
  for (const fields of [{ deliveryMode: 'now' }, { interruption: 'yes' }, { deliveryMode: 'append', interruption: true }]) {
    await assert.rejects(f.add('invalid', fields), { code: 'INVALID_INPUT' });
  }
  assert.equal((await f.add('default')).task.deliveryMode, 'append');
  const updated = await f.call({ action: 'update', taskId: first.task.id, expectedRevision: 1, operationId: 'update', deliveryMode: 'append' });
  assert.equal(updated.task.deliveryMode, 'append');
  assert.ok((await f.call({ action: 'list' })).tasks.every(task => task.deliveryMode === 'append'));
});

test('interrupt overtakes the ordinary backlog without acknowledging queued appends', async t => {
  const f = await fixture(t);
  const append = await f.add('later');
  const interrupt = await f.add('urgent', { deliveryMode: 'interrupt' });
  await f.dispatcher.scanNow(true);
  assert.deepEqual(f.deliveries.map(row => row.mode), ['interrupt']);
  assert.match(f.deliveries[0].input.content[0].text, /title: urgent/);
  assert.doesNotMatch(f.deliveries[0].input.content[0].text, /title: later/);
  const cursors = (await f.b.store.read()).delivery.taskCursors['b:worker'];
  assert.equal(cursors[append.task.id], undefined);
  assert.equal(cursors[interrupt.task.id], 1);
  await f.dispatcher.scanNow(true);
  assert.deepEqual(f.deliveries.map(row => row.mode), ['interrupt', 'append']);
  assert.equal(f.deliveries[1].input.role, 'user');
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'][append.task.id], 1);
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.equal(f.deliveries.length, 2);
});

test('an append cooldown never delays the first steer; subsequent steers still coalesce', async t => {
  const f = await fixture(t);
  await f.add('ordinary');
  await f.dispatcher.scanNow(true);
  for (let n=0; n<7; n++) await f.add(`backlog-${n}`);
  await f.add('priority', { deliveryMode:'interrupt' });
  await f.dispatcher.scanNow(true);
  await f.add('priority-2', { deliveryMode:'interrupt' });
  await f.dispatcher.scanNow(true);
  assert.deepEqual(f.deliveries.map(d=>d.mode), ['append','interrupt']);
  assert.match(f.deliveries[1].input.content[0].text, /title: priority\n/);
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.match(f.deliveries.at(-1).input.content[0].text, /title: priority-2/);
});

test('early assignment and ordinary chat can share one wake without renewing either slot', async t => {
  const f = await fixture(t);
  await f.post('start work');
  await f.dispatcher.scanNow();
  await f.post('other chat');
  await f.add('one');
  await f.add('two');
  f.advance(249);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 1);
  f.advance(1);
  await Promise.all([f.dispatcher.scanNow(), f.dispatcher.scanNow(true)]);
  assert.deepEqual(f.deliveries.map(d => d.mode), ['append', 'append']);
  const batch = f.deliveries[1].input.content[0].text;
  assert.match(batch, /title: one/);
  assert.match(batch, /title: two/);
  assert.match(batch, /other chat/);
  await f.add('three');
  await f.post('last chat');
  f.advance(9749);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 2);
  f.advance(1);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 3);
  assert.match(f.deliveries[2].input.content[0].text, /title: three/);
  assert.match(f.deliveries[2].input.content[0].text, /last chat/);
  assert.doesNotMatch(f.deliveries[2].input.content[0].text, /other chat/);
});

test('an older throttled blocked alert cannot hide a ready assignment or be acknowledged with it', async t => {
  const f = await fixture(t, ['assignment', 'blocked']);
  const { task: previous } = await f.add('blocked work');
  await f.dispatcher.scanNow();
  await f.call({ action: 'update', taskId: previous.id, expectedRevision: 1, status: 'blocked', operationId: 'report' });
  const { task: ready } = await f.add('new assignment');
  f.advance(250);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 2);
  assert.match(f.deliveries[1].input.content[0].text, /title: new assignment/);
  assert.doesNotMatch(f.deliveries[1].input.content[0].text, /blocked work/);
  const cursors = (await f.b.store.read()).delivery.taskCursors['b:worker'];
  assert.equal(cursors[previous.id], 1);
  assert.equal(cursors[ready.id], 1);
  f.advance(9750);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 3);
  assert.match(f.deliveries[2].input.content[0].text, /title: blocked work[\s\S]*status: blocked/);
});

test('a failed cursor commit does not fast-replay a followup already handed to DSH', async t => {
  const f = await fixture(t);
  await f.add('uncommitted');
  const update = f.b.store.updateSnapshot;
  f.b.store.updateSnapshot = async () => { throw new Error('commit failed'); };
  await assert.rejects(f.dispatcher.scanNow(), /commit failed/);
  f.b.store.updateSnapshot = update;
  f.advance(9999);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 1);
  f.advance(1);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 2);
  assert.equal(f.deliveries[1].input.content[0].text, f.deliveries[0].input.content[0].text);
});

test('a rejected early followup backs off for the full window without consuming the assignment', async t => {
  const f = await fixture(t);
  await f.add('first');
  await f.dispatcher.scanNow();
  const { task } = await f.add('second');
  const accept = f.live.followup;
  f.live.followup = () => { throw new Error('host busy'); };
  f.advance(500);
  await f.dispatcher.scanNow();
  assert.equal(f.errors.length, 1);
  f.live.followup = accept;
  f.advance(9999);
  await f.dispatcher.scanNow();
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'][task.id], undefined);
  f.advance(1);
  await f.dispatcher.scanNow();
  assert.equal(f.deliveries.length, 2);
  assert.match(f.deliveries[1].input.content[0].text, /title: second/);
});

test('unsupported or rejected steering never silently appends or acknowledges a task', async t => {
  const f = await fixture(t);
  const { task } = await f.add('urgent', { deliveryMode: 'interrupt' });
  delete f.live.steer;
  await f.dispatcher.scanNow(true);
  assert.equal(f.deliveries.length, 0);
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'], undefined);
  f.live.steer = () => { throw new Error('steering rejected'); };
  await f.dispatcher.scanNow(true);
  assert.equal(f.errors.length, 1);
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'], undefined);
  f.live.steer = input => f.deliveries.push({ mode: 'interrupt', input });
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'][task.id], 1);
});

test('member discovery distinguishes generating, idle, unknown and expired/offline activity', async t => {
  const f = await fixture(t);
  assert.equal((await f.profile()).member.activity, 'generating');
  f.live.status = 'idle';
  await f.b.refreshActivity(f.live);
  assert.equal((await f.profile()).member.activity, 'idle');
  delete f.live.status;
  await f.b.touchMany(f.agents.list());
  assert.equal((await f.profile()).member.activity, 'unknown');
  f.live.status = 'running';
  await f.b.refreshActivity(f.live);
  await f.b.store.updateSnapshot(state => {
    state.members['b:worker'].lastSeenAt = new Date(Date.now() - 100000).toISOString();
    return { changed: true };
  });
  assert.equal((await f.profile()).member.activity, 'offline');
  await f.b.touchMany(f.agents.list());
  f.remove();
  await f.b.refreshActivity(f.live);
  assert.equal((await f.profile()).member.activity, 'offline');
});

test('status bursts share a waiting draft, but never a write that already sampled the Agent', async t => {
  const f = await fixture(t);
  const sampled = Promise.withResolvers(), release = Promise.withResolvers();
  const original = f.b.store.updateSnapshot.bind(f.b.store);
  let reads = 0;
  t.mock.method(f.b.store,'updateSnapshot',mutate => {
    reads++;
    return original(async state => {
      const result = mutate(state);
      if (reads === 1) { sampled.resolve(state.members['b:worker'].activity); await release.promise; }
      return result;
    });
  });
  const first = Array.from({length:12},()=>f.b.refreshActivity(f.live));
  f.live.status = 'idle';
  try {
    assert.equal(await sampled.promise,'idle');
    assert.equal(reads,1);
    f.live.status = 'running';
    first.push(f.b.refreshActivity(f.live),f.b.refreshActivity(f.live));
    assert.equal(reads,2);
  } finally { release.resolve(); }
  await Promise.all(first);
  assert.equal((await f.profile()).member.activity,'generating');
});

test('pending status is per member, clears on failure and cannot revive a removed Agent', async t => {
  const f = await fixture(t);
  const bad = t.mock.method(f.b.store,'updateSnapshot',async()=>{throw new Error('lock timeout');});
  const failed = await Promise.allSettled([f.b.refreshActivity(f.live),f.b.refreshActivity(f.live)]);
  assert.ok(failed.every(r=>r.reason.message==='lock timeout'));
  assert.equal(bad.mock.callCount(),1);
  bad.mock.restore();
  const pending = f.b.refreshActivity(f.live);
  f.remove();
  await pending;
  assert.equal((await f.profile()).member.activity,'offline');
  const local = createCollaboration({...f.config,enrolledSessionIds:['worker','other']});
  await local.touchMany([{id:'worker'},{id:'other'}]);
  const spy = t.mock.method(local.store,'updateSnapshot');
  await Promise.all(['worker','other','worker'].map((id,i)=>local.refreshActivity({id,status:i===2?'running':'idle'})));
  assert.equal(spy.mock.callCount(),2);
  const {members}=await local.store.read();
  assert.equal(members['b:worker'].activity,'generating');
  assert.equal(members['b:other'].activity,'idle');
});

test('concurrent assignments and replies survive staggered reconnects without replay to caught-up peers', async t => {
  const f = await fixture(t);
  const ids = Array.from({ length: 8 }, (_, i) => `peer-${i}`);
  const inbox = new Map(ids.map(id => [id, []]));
  const peers = ids.map(id => ({ id, followup: input => inbox.get(id).push(input.content[0].text) }));
  let online = peers.slice(0, 4);
  const agents = { list: () => online, get: id => online.find(p => p.id === id) };
  const b = createCollaboration(selected(f.config, ...ids), { agents });
  await b.setEnrollment(ids);
  const start = () => {
    const d = createInboxDispatcher({ store: b.store, identity: b.identity, agents, isEnrolled: b.isEnrolled });
    t.after(() => d.stop());
    return d;
  };
  await Promise.all(ids.map(id => f.a.perform('team_talk', { action: 'start', topic: 'check',
    toAgentId: `b:${id}`, message: `post-${id}`, operationId: `post-${id}` }, { agent: { id: 'sender' } })));
  const first = start();
  await first.scanNow(true);
  await first.stop();
  for (const [i,id] of ids.entries()) assert.equal(inbox.get(id).length, i < 4 ? 1 : 0);
  await Promise.all(ids.map((id, i) => f.add(`task-${id}`, { ownerAgentId: `b:${ids[4 + i % 4]}` })));
  online = peers;
  await b.touchMany(online);
  // Each scan has a five-item budget; restart between scans to use persisted cursors only.
  for (let i = 0; i < 5; i++) {
    const d = start();
    await d.scanNow(true);
    await d.stop();
  }
  for (const [i,id] of ids.entries()) {
    const body = inbox.get(id).join('\n');
    assert.deepEqual(body.match(/post-peer-\d/g), [`post-${id}`]);
    const tasks = body.match(/title: task-peer-\d/g) || [];
    assert.deepEqual(tasks.sort(), i < 4 ? [] : [`title: task-${ids[i-4]}`, `title: task-${id}`]);
  }
});

test('Host exposes delivery schema and publishes agent/status transitions', async t => {
  const f = await fixture(t);
  const handlers = new Map(), tools = new Map();
  const dispose = apply({ get: name => name === 'agents' ? f.agents : undefined,
    tools: { register: tool => { tools.set(tool.name, tool); return () => {}; } },
    on: (name, handler) => { handlers.set(name, handler); return () => handlers.delete(name); } }, selected(f.config, 'worker'));
  t.after(dispose);
  const properties = tools.get('team_task').parameters.properties;
  assert.deepEqual(properties.deliveryMode.enum, ['append', 'interrupt']);
  assert.equal(properties.interruption.type, 'boolean');
  await tools.get('team_find').execute({ action: 'list' }, { agent: f.live });
  f.live.status = 'idle';
  handlers.get('agent/status')({ agent: f.live, status: 'idle' });
  // Event delivery is nonblocking; wait on the store's serialized mutation queue.
  await f.b.refreshActivity(f.live);
  assert.equal((await f.profile()).member.activity, 'idle');
});

test('store accepts legacy missing fields and rejects malformed activity or delivery modes without rewriting', async t => {
  const f = await fixture(t);
  const { task } = await f.add('legacy');
  const state = await f.b.store.read();
  delete state.members['b:worker'].activity;
  delete state.tasks[0].deliveryMode;
  await writeFile(f.b.store.statePath, JSON.stringify(state));
  assert.equal((await f.profile()).member.activity, 'unknown');
  assert.equal((await f.call({ action: 'get', taskId: task.id })).deliveryMode, 'append');
  for (const [row, field, bad] of [
    [state.members['b:worker'], 'activity', 'busy'], [state.members['b:worker'], 'activity', null],
    [state.tasks[0], 'deliveryMode', 'immediate'], [state.tasks[0], 'deliveryMode', false]
  ]) {
    row[field] = bad;
    const bytes = JSON.stringify(state);
    await writeFile(f.b.store.statePath, bytes);
    await assert.rejects(f.b.store.read(), { code: 'CORRUPT_STORE' });
    assert.equal(await readFile(f.b.store.statePath, 'utf8'), bytes);
    delete row[field];
  }
});
