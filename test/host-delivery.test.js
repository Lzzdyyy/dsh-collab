import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';

async function fixture(t) {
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
    now: () => clock, report: error => errors.push(error), config: { dispatcherWakeOn: ['assignment', 'direct'] } });
  t.after(() => dispatcher.stop());
  const call = args => a.perform('team_task', args, { agent: { id: 'sender' } });
  const add = (title, fields = {}) => call({ action: 'create', title, operationId: title, ownerAgentId: 'b:worker', ...fields });
  const profile = () => a.perform('team_find', { action: 'profile', memberId: 'b:worker' }, { agent: { id: 'sender' } });
  return { a, b, live, agents, config, deliveries, errors, dispatcher, call, add, profile,
    advance: () => { clock += 10001; }, remove: () => { current = undefined; } };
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

test('dispatcher keeps append and interrupt tasks in separate acknowledged batches', async t => {
  const f = await fixture(t);
  const append = await f.add('later');
  const interrupt = await f.add('urgent', { deliveryMode: 'interrupt' });
  await f.dispatcher.scanNow(true);
  assert.deepEqual(f.deliveries.map(row => row.mode), ['append']);
  assert.match(f.deliveries[0].input.content[0].text, /title: later/);
  assert.doesNotMatch(f.deliveries[0].input.content[0].text, /title: urgent/);
  let cursors = (await f.b.store.read()).delivery.taskCursors['b:worker'];
  assert.equal(cursors[append.task.id], 1);
  assert.equal(cursors[interrupt.task.id], undefined);
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.deepEqual(f.deliveries.map(row => row.mode), ['append', 'interrupt']);
  assert.equal(f.deliveries[1].input.role, 'user');
  assert.equal((await f.b.store.read()).delivery.taskCursors['b:worker'][interrupt.task.id], 1);
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.equal(f.deliveries.length, 2);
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
