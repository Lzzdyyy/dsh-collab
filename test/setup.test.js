import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createSetup, rememberLocalTeam } from '../setup.js';
import { TeamStore } from '../store.js';

async function fixture(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'collab-setup-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = path.join(dir, 'teams');
  const profile = { value: { unrelated: { keep: true } }, calls: 0 };
  const entry = {};
  const ctx = { fiber: { entry }, get(key) {
    assert.equal(key, 'configEditor');
    return { async edit(actual, change) { assert.equal(actual, entry); profile.value = change(profile.value); profile.calls++; } };
  } };
  const setup = (config = {}, extra = {}) => createSetup({ ctx, config, root, ...extra });
  return { dir, root, profile, setup };
}

test('empty setup status is read-only and suggests an absolute default', async t => {
  const f = await fixture(t);
  const status = await f.setup()({ action: 'status' });
  assert.equal(status.configured, false);
  assert.equal(status.writable, true);
  assert.equal(path.dirname(status.defaultDir), f.root);
  assert.deepEqual(status.localTeams, []);
  assert.deepEqual(await readdir(f.dir), []);
});

test('create persists valid store, preserves unrelated fields and discovers local team', async t => {
  const f = await fixture(t);
  const handler = f.setup();
  const before = await handler({ action: 'status' });
  assert.deepEqual(await handler({ action: 'create', displayName: ' Work ' }), { saved: true });
  const config = f.profile.value;
  assert.equal(config.teamDir, before.defaultDir);
  assert.equal(config.displayName, 'Work');
  assert.deepEqual(config.unrelated, { keep: true });
  assert.match(config.instanceId, /^instance-/);
  const store = await TeamStore.openExisting(config.teamDir);
  assert.equal(store.teamId, config.teamId);
  assert.deepEqual((await store.read({ existingOnly: true })).tasks, []);
  assert.deepEqual((await f.setup()({ action: 'status' })).localTeams, [{ teamDir: config.teamDir, teamId: config.teamId }]);
  await assert.rejects(handler({ action: 'create' }), { code: 'SETUP_BUSY' });
});

test('join infers team ID without modifying state; instances receive unique identities', async t => {
  const f = await fixture(t);
  await f.setup()({ action: 'create' });
  const original = { ...f.profile.value };
  const statePath = path.join(original.teamDir, 'state.json');
  const before = await readFile(statePath, 'utf8');
  f.profile.value = { unrelated: { keep: true } };
  await f.setup()({ action: 'join', teamDir: original.teamDir });
  assert.equal(f.profile.value.teamId, original.teamId);
  assert.notEqual(f.profile.value.instanceId, original.instanceId);
  assert.equal(await readFile(statePath, 'utf8'), before);
});

test('custom-folder creation is discoverable by another profile without joining or enrolling', async t => {
  const f = await fixture(t);
  const teamDir = path.join(f.dir, 'custom-team');
  await f.setup()({ action: 'create', teamDir, teamName: 'Local project' });
  const config = { ...f.profile.value };
  const state = await readFile(path.join(teamDir, 'state.json'), 'utf8');
  const calls = f.profile.calls;
  const status = await f.setup()({ action: 'status' });
  assert.deepEqual(status.localTeams, [{ teamDir, teamId: config.teamId, teamName: 'Local project' }]);
  assert.equal(status.configured, false);
  assert.deepEqual(status.enrolledSessionIds, []);
  assert.equal(f.profile.calls, calls);
  assert.equal(await readFile(path.join(teamDir, 'state.json'), 'utf8'), state);
});

test('existing configured custom teams and manually pasted joins backfill discovery', async t => {
  const f = await fixture(t);
  const teamDir = path.join(f.dir, 'existing');
  const store = new TeamStore(teamDir, 'legacy');
  await store.updateSnapshot(() => ({ changed: true }));
  await rememberLocalTeam(teamDir, { root: f.root, teamId: 'wrong' });
  assert.deepEqual((await f.setup()({ action: 'status' })).localTeams, []);
  await rememberLocalTeam(teamDir, { root: f.root, teamId: 'legacy' });
  assert.deepEqual((await f.setup()({ action: 'status' })).localTeams, [{ teamDir, teamId: 'legacy' }]);
  const pasted = path.join(f.dir, 'pasted');
  await new TeamStore(pasted, 'pasted').updateSnapshot(() => ({ changed: true }));
  await f.setup()({ action: 'join', teamDir: pasted });
  assert.ok((await f.setup()({ action: 'status' })).localTeams.some(row => row.teamDir === pasted));
});

test('independent hosts retain concurrent discovery entries and never publish invalid directories', async t => {
  const f = await fixture(t);
  const paths = [path.join(f.dir, 'host-a'), path.join(f.dir, 'host-b')];
  await Promise.all(paths.map((dir, i) => new TeamStore(dir, `team-${i}`).updateSnapshot(() => ({ changed: true }))));
  await Promise.all([...paths, path.join(f.dir, 'missing')].map(teamDir => rememberLocalTeam(teamDir, { root: f.root })));
  assert.deepEqual((await f.setup()({ action: 'status' })).localTeams.map(row => row.teamDir).sort(), paths.sort());
  assert.equal((await readdir(path.join(f.root, '.known-teams'))).length, 2);
});

test('discovery validates stale and corrupt hints, deduplicates default folders, and tolerates index failures', async t => {
  const f = await fixture(t);
  await f.setup()({ action: 'create' });
  const config = { ...f.profile.value };
  assert.equal((await f.setup()({ action: 'status' })).localTeams.length, 1);
  const index = path.join(f.root, '.known-teams');
  await writeFile(path.join(index, 'a'.repeat(64) + '.json'), '{bad');
  await writeFile(path.join(config.teamDir, 'state.json'), '{}');
  assert.deepEqual((await f.setup()({ action: 'status' })).localTeams, []);
  await rememberLocalTeam(path.join(f.dir, 'missing'), { root: f.root });
  const blockedRoot = path.join(f.dir, 'blocked');
  await writeFile(blockedRoot, 'not a directory');
  f.profile.value = {};
  const custom = path.join(f.dir, 'still-works');
  const workDir = path.join(f.dir, 'project');
  await mkdir(workDir);
  await createSetup({ root: blockedRoot, ctx: { fiber: { entry: {} }, get: () => ({ edit: async (_, change) => { f.profile.value = change(f.profile.value); } }) } })({ action: 'create', teamDir: custom, workDir });
  assert.equal(f.profile.value.teamDir, custom);
});

test('disconnect requires exact confirmation, retains history and stable instance identity', async t => {
  const f = await fixture(t);
  await f.setup()({ action: 'create' });
  const config = { ...f.profile.value };
  const handler = f.setup(config);
  await assert.rejects(handler({ action: 'join', teamDir: config.teamDir }), { code: 'ALREADY_CONFIGURED' });
  await assert.rejects(handler({ action: 'disconnect', instanceId: 'wrong', teamId: config.teamId }), { code: 'CONFIRMATION_REQUIRED' });
  const state = await readFile(path.join(config.teamDir, 'state.json'), 'utf8');
  await handler({ action: 'disconnect', instanceId: config.instanceId, teamId: config.teamId });
  assert.equal(f.profile.value.teamDir, '');
  assert.equal(f.profile.value.teamId, '');
  assert.equal(f.profile.value.instanceId, config.instanceId);
  assert.equal(await readFile(path.join(config.teamDir, 'state.json'), 'utf8'), state);
  await f.setup({ ...f.profile.value })({ action: 'join', teamDir: config.teamDir });
  assert.equal(f.profile.value.instanceId, config.instanceId);
});

test('join never creates missing directories and rejects corrupt data', async t => {
  const f = await fixture(t);
  const missing = path.join(f.dir, 'missing');
  await assert.rejects(f.setup()({ action: 'join', teamDir: missing }), { code: 'ENOENT' });
  assert.deepEqual(await readdir(f.dir), []);
  const bad = path.join(f.dir, 'bad');
  await mkdir(bad);
  await writeFile(path.join(bad, 'state.json'), '{}');
  await assert.rejects(f.setup()({ action: 'join', teamDir: bad }), { code: 'INCOMPATIBLE_STORE' });
  assert.equal(await readFile(path.join(bad, 'state.json'), 'utf8'), '{}');
  assert.equal(f.profile.calls, 0);
});

test('create rejects nonempty and existing team directories without overwrite', async t => {
  const f = await fixture(t);
  await f.setup()({ action: 'create' });
  const old = f.profile.value;
  const state = await readFile(path.join(old.teamDir, 'state.json'), 'utf8');
  f.profile.value = {};
  await assert.rejects(f.setup()({ action: 'create', teamDir: old.teamDir }), { code: 'TEAM_EXISTS' });
  assert.equal(await readFile(path.join(old.teamDir, 'state.json'), 'utf8'), state);
  const nonempty = path.join(f.dir, 'nonempty');
  await mkdir(nonempty);
  await writeFile(path.join(nonempty, 'keep.txt'), 'keep');
  await assert.rejects(f.setup()({ action: 'create', teamDir: nonempty }), { code: 'TEAM_EXISTS' });
  assert.deepEqual(await readdir(nonempty), ['keep.txt']);
});

test('environment and absent config editor are explicitly read-only', async t => {
  const f = await fixture(t);
  const env = f.setup({}, { fromEnv: true });
  assert.equal((await env({ action: 'status' })).writable, false);
  await assert.rejects(env({ action: 'create' }), { code: 'ENV_CONFIG_READ_ONLY' });
  const absent = f.setup({}, { ctx: { get: () => undefined } });
  assert.equal((await absent({ action: 'status' })).writable, false);
  await assert.rejects(absent({ action: 'create' }), { code: 'CONFIG_UNAVAILABLE' });
  assert.deepEqual(await readdir(f.dir), []);
});

test('legacy config is displayed unchanged and invalid inputs cannot save', async t => {
  const f = await fixture(t);
  const config = { teamDir: path.join(f.dir, 'legacy'), teamId: 'old', instanceId: 'old-host', displayName: 'Old' };
  const handler = f.setup(config);
  const status = await handler({ action: 'status' });
  assert.equal(status.teamDir, config.teamDir);
  assert.equal(status.issue.code, 'ENOENT');
  assert.deepEqual(await readdir(f.dir), []);
  for (const body of [{ action: 'join', teamDir: 'relative' }, { action: 'create', displayName: 4 }, { action: 'oops' }]) {
    await assert.rejects(f.setup()(body), { code: 'INVALID_INPUT' });
  }
  assert.equal(f.profile.calls, 0);
});

test('concurrent requests and stale profile coordinates cannot overwrite connection', async t => {
  const f = await fixture(t);
  const handler = f.setup();
  const first = handler({ action: 'create' });
  await assert.rejects(handler({ action: 'create' }), { code: 'SETUP_BUSY' });
  await first;
  const newer = { ...f.profile.value };
  await assert.rejects(f.setup()({ action: 'join', teamDir: newer.teamDir }), { code: 'SETUP_BUSY' });
  assert.deepEqual(f.profile.value, newer);
});

function sessionFixture(f, { ids = [], agents = [], records = [], query = {}, edit, enrollment } = {}) {
  const config = { teamDir: path.join(f.dir, 'team'), teamId: 'team', instanceId: 'host', enrolledSessionIds: ids,
    enrollmentScope: { teamDir: path.join(f.dir, 'team'), teamId: 'team', instanceId: 'host' } };
  f.profile.value = structuredClone(config);
  const calls = { listed: 0, batches: [], enrolled: [] };
  const collab = { configured: true, enrolledSessionIds: [...ids], async setEnrollment(next, options) {
    calls.enrolled.push({ ids: next, options });
    await enrollment?.(next, options);
    this.enrolledSessionIds = [...next];
  } };
  const services = {
    agents: { list: () => agents },
    sessionTitle: { get: session => ({ title: session.title }) },
    sessionQuery: { async listSessions() { calls.listed++; return records; }, async readTitleSnapshots(batch) {
      calls.batches.push(batch);
      return batch.map(id => ({ sessionId: id, status: 'fulfilled', value: { title: { title: `Title ${id}` } } }));
    }, ...query },
    workspaceRegistry: { list: () => [{ title: 'Project', path: 'private-path', sessionIds: [...agents.map(a => a.id), ...records.map(r => r.header.id)] }] },
    configEditor: { async edit(entry, change) { if (edit) await edit(change); else { f.profile.value = change(f.profile.value); f.profile.calls++; } } },
  };
  const handler = f.setup(config, { collab, ctx: { fiber: { entry: {} }, get: key => services[key] } });
  return { handler, config, calls, collab, services };
}

test('status does not enumerate sessions and preserves saved unavailable selections', async t => {
  const f = await fixture(t);
  const s = sessionFixture(f, { ids: ['gone'] });
  const status = await s.handler({ action: 'status' });
  assert.deepEqual(status.enrolledSessionIds, ['gone']);
  assert.equal('sessions' in status, false);
  assert.equal(s.calls.listed, 0);
  const result = await s.handler({ action: 'list_sessions' });
  assert.deepEqual(result.sessions, [{ id: 'gone', live: false, unavailable: true }]);
});

test('session candidates merge live and offline user sessions, batch titles and expose no paths', async t => {
  const f = await fixture(t);
  const agents = [
    { id: 'live', session: { header: {}, title: 'Live title' } },
    { id: 'child', session: { header: { origin: 'subagent' } } },
    { id: 'side', session: { header: { origin: 'side' } } },
  ];
  const records = Array.from({ length: 103 }, (_, i) => ({ header: { id: `offline-${i}`, cwd: 'secret' }, persisted: true, live: false }));
  records.push({ header: { id: 'child', origin: 'subagent' }, persisted: true }, { header: { id: 'depth', delegationDepth: 1 }, persisted: true },
    { header: { id: 'old' }, persisted: true, formatStatus: 'migration-required' });
  const s = sessionFixture(f, { agents, records });
  const result = await s.handler({ action: 'list_sessions' });
  assert.equal(result.sessions.length, 104);
  assert.deepEqual(s.calls.batches.map(batch => batch.length), [50, 50, 3]);
  assert.deepEqual(result.sessions.find(row => row.id === 'live'), { id: 'live', live: true, conversationName: 'Live title', projectName: 'Project' });
  assert.equal(result.sessions.find(row => row.id === 'offline-0').live, false);
  assert.doesNotMatch(JSON.stringify(result), /secret|private-path|cwd|persisted/);
});

test('archive registry excludes live, cold and fallback choices before title work; restore and remove are explicit',async t=>{
  const f=await fixture(t);
  const agents=[{id:'hot',session:{header:{},title:'private'}}];
  const records=['cold','saved','normal','cached'].map(id=>({header:{id},persisted:true}));
  const s=sessionFixture(f,{ids:['saved','unavailable'],agents,records});
  const archived=s.services.workspaceRegistry.archivedSessionIds=['hot','cold','saved'];
  s.services.sessionTitle.get=()=>assert.fail('should not read archived title');
  const rows=await s.handler({action:'list_sessions',knownTitleIds:['cached','pretend']});
  assert.deepEqual(rows.sessions.map(r=>r.id).sort(),['cached','normal','unavailable']);
  assert.deepEqual(rows.archivedEnrolledSessionIds,['saved']);
  assert.deepEqual(s.calls.batches,[['normal']]);
  for(const id of ['hot','cold','pretend'])await assert.rejects(s.handler({action:'set_sessions',sessionIds:[id]}),{code:'NO_SESSION'});
  assert.equal(f.profile.calls,0);
  archived.splice(1,1);
  assert.ok((await s.handler({action:'list_sessions'})).sessions.some(r=>r.id==='cold'));
  await s.handler({action:'set_sessions',sessionIds:['cold','unavailable']});
  assert.deepEqual(f.profile.value.enrolledSessionIds,['cold','unavailable']);
});

test('archive changes during title lookup and during config editor queue are rechecked',async t=>{
  const f=await fixture(t),archived=[];
  const s=sessionFixture(f,{records:[{header:{id:'race'},persisted:true}],query:{async readTitleSnapshots(){archived.push('race');return [];}},
    edit:change=>{archived.push('race');change(f.profile.value);}});
  s.services.workspaceRegistry.archivedSessionIds=archived;
  assert.deepEqual((await s.handler({action:'list_sessions'})).sessions,[]);
  archived.length=0;
  await assert.rejects(s.handler({action:'set_sessions',sessionIds:['race']}),{code:'NO_SESSION'});
  assert.deepEqual(s.calls.enrolled,[]);
});

test('partial listing preserves unavailable selections and permits keeping or removing them', async t => {
  const f = await fixture(t);
  const s = sessionFixture(f, { ids: ['gone'], query: { async listSessions() { throw new Error('offline'); } } });
  assert.equal((await s.handler({ action: 'list_sessions' })).partial, true);
  assert.deepEqual(await s.handler({ action: 'set_sessions', sessionIds: ['gone'] }), { saved: true, enrolledSessionIds: ['gone'] });
  const next = sessionFixture(f, { ids: ['gone'] });
  assert.deepEqual(await next.handler({ action: 'set_sessions', sessionIds: [] }), { saved: true, enrolledSessionIds: [] });
  assert.deepEqual(f.profile.value.enrollmentScope, next.config.enrollmentScope);
});

test('saving eligible live sessions skips the corpus; mixed or excluded IDs still need validation', async t => {
  const f = await fixture(t);
  const agents = [{ id: 'live', session: { header: {} } }, { id: 'child', session: { header: { origin: 'subagent' } } }];
  const records = [{ header: { id: 'cold' }, persisted: true }];
  const live = sessionFixture(f, { ids: ['gone'], agents, records });
  await live.handler({ action: 'set_sessions', sessionIds: ['gone', 'live'] });
  assert.equal(live.calls.listed, 0);
  assert.deepEqual(live.calls.enrolled[0].ids, ['gone', 'live']);
  const mixed = sessionFixture(f, { agents, records });
  await assert.rejects(mixed.handler({ action: 'set_sessions', sessionIds: ['live', 'child'] }), { code: 'NO_SESSION' });
  await mixed.handler({ action: 'set_sessions', sessionIds: ['live', 'cold'] });
  assert.equal(mixed.calls.listed, 2);
  assert.deepEqual(mixed.calls.batches, []);
  assert.deepEqual(mixed.calls.enrolled[0].ids, ['live', 'cold']);
  const raced = sessionFixture(f, { agents, edit: change => {
    raced.services.workspaceRegistry.archivedSessionIds = ['live'];
    change(f.profile.value);
  } });
  await assert.rejects(raced.handler({ action: 'set_sessions', sessionIds: ['live'] }), { code: 'NO_SESSION' });
  assert.equal(raced.calls.listed, 0);
  assert.deepEqual(raced.calls.enrolled, []);
});

test('selection validates candidates and the 200 session limit, persists before awaiting admission', async t => {
  const f = await fixture(t);
  const records = Array.from({ length: 200 }, (_, i) => ({ header: { id: `session-${i}` }, persisted: true }));
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const s = sessionFixture(f, { records, enrollment: async ids => {
    assert.deepEqual(f.profile.value.enrolledSessionIds, ids);
    await pending;
  } });
  await assert.rejects(s.handler({ action: 'set_sessions', sessionIds: ['unknown'] }), { code: 'NO_SESSION' });
  await assert.rejects(s.handler({ action: 'set_sessions', sessionIds: Array(201).fill('session-0') }), { code: 'INVALID_INPUT' });
  let settled = false;
  const save = s.handler({ action: 'set_sessions', sessionIds: records.map(row => row.header.id) }).then(result => { settled = true; return result; });
  await assert.rejects(s.handler({ action: 'set_sessions', sessionIds: [] }), { code: 'SETUP_BUSY' });
  assert.equal(settled, false);
  release();
  assert.equal((await save).enrolledSessionIds.length, 200);
  assert.equal(s.calls.enrolled.length, 1);
  assert.deepEqual(s.calls.batches, [], 'revalidating eligibility should not read any titles');
});

test('stale enrollment CAS and failed config writes never admit sessions', async t => {
  const f = await fixture(t);
  const stale = sessionFixture(f, { ids: ['gone'] });
  f.profile.value.enrolledSessionIds = ['newer'];
  await assert.rejects(stale.handler({ action: 'set_sessions', sessionIds: [] }), { code: 'SETUP_BUSY' });
  assert.deepEqual(stale.calls.enrolled, []);
  const failed = sessionFixture(f, { edit: async () => { throw new Error('write failed'); } });
  await assert.rejects(failed.handler({ action: 'set_sessions', sessionIds: [] }), /write failed/);
  assert.deepEqual(failed.calls.enrolled, []);
});

test('disconnect clears shared old enrollment only after config save and awaits it', async t => {
  const f = await fixture(t);
  const failed = sessionFixture(f, { ids: ['gone'], edit: async () => { throw new Error('write failed'); } });
  await assert.rejects(failed.handler({ action: 'disconnect', instanceId: 'host', teamId: 'team' }), /write failed/);
  assert.deepEqual(failed.calls.enrolled, []);
  const s = sessionFixture(f, { ids: ['gone'], enrollment: async (ids, options) => {
    assert.equal(f.profile.value.teamDir, '');
    assert.deepEqual(ids, []);
    assert.deepEqual(options, { disconnect: true });
  } });
  await s.handler({ action: 'disconnect', instanceId: 'host', teamId: 'team' });
  assert.equal(s.calls.enrolled.length, 1);
});

test('environment session selection is read-only and legacy unscoped ids are not enrolled', async t => {
  const f = await fixture(t);
  const env = f.setup({}, { fromEnv: true });
  await assert.rejects(env({ action: 'set_sessions', sessionIds: [] }), { code: 'ENV_CONFIG_READ_ONLY' });
  const legacy = f.setup({ enrolledSessionIds: ['old'] });
  assert.deepEqual((await legacy({ action: 'status' })).enrolledSessionIds, []);
});

test('admission failures are not reported as saved success and stale scopes cannot overwrite', async t => {
  const f = await fixture(t);
  const failed = sessionFixture(f, { enrollment: async () => { throw new Error('admission failed'); } });
  await assert.rejects(failed.handler({ action: 'set_sessions', sessionIds: [] }), /admission failed/);
  assert.deepEqual(f.profile.value.enrolledSessionIds, []);
  const stale = sessionFixture(f);
  f.profile.value.enrollmentScope.teamId = 'another-team';
  await assert.rejects(stale.handler({ action: 'set_sessions', sessionIds: [] }), { code: 'SETUP_BUSY' });
  assert.deepEqual(stale.calls.enrolled, []);
});

test('creating and joining reset saved selection without touching an old collaboration handle', async t => {
  const f = await fixture(t);
  const config = { enrolledSessionIds: ['stale'], enrollmentScope: { teamDir: 'old', teamId: 'old', instanceId: 'old' } };
  f.profile.value = structuredClone(config);
  const collab = { setEnrollment() { assert.fail('must not mutate old team enrollment'); } };
  await f.setup(config, { collab })({ action: 'create' });
  const created = { ...f.profile.value };
  assert.deepEqual(created.enrolledSessionIds, []);
  assert.deepEqual(created.enrollmentScope, { teamDir: created.teamDir, teamId: created.teamId, instanceId: created.instanceId });
  f.profile.value = structuredClone(config);
  await f.setup(config, { collab })({ action: 'join', teamDir: created.teamDir });
  assert.deepEqual(f.profile.value.enrolledSessionIds, []);
  assert.equal(f.profile.value.enrollmentScope.teamId, created.teamId);
});
