import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { TeamStore } from '../store.js';

const time = '2026-01-01T00:00:00Z';
function history() {
  return { format: 1, teamId: 'performance-test', revision: 1, members: {}, tasks: [],
    threads: [{ id: 'thread-1', topic: 'History', createdAt: time,
      messages: Array.from({ length: 200 }, (_, i) => ({ id: `message-${i}`, senderId: 'instance:agent', text: 'x'.repeat(4000), createdAt: time })) }],
    locks: [], lockGenerations: {}, events: [], delivery: { messageCursors: {}, taskCursors: {} } };
}
async function fixture(t, state = history()) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-store-performance-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'state.json');
  await writeFile(file, JSON.stringify(state));
  return { dir, file, store: new TeamStore(dir, state.teamId) };
}

// Count actual validation work, not wall-clock time: filesystem timing varies
// widely on CI and must never make correctness tests flaky.
async function countDates(run) {
  const original = Date.parse;
  let calls = 0;
  Date.parse = value => { calls += 1; return original(value); };
  try { await run(); return calls; } finally { Date.parse = original; }
}

test('unchanged bytes skip repeated history validation but mutable reads remain private', async t => {
  const { store } = await fixture(t);
  assert.ok(await countDates(() => store.read()) >= 201);
  let draft;
  assert.equal(await countDates(async () => { draft = await store.read(); }), 0);
  draft.threads[0].messages[0].text = 'uncommitted';
  draft.tasks.push({ invalid: true });
  const next = await store.read();
  assert.equal(next.threads[0].messages[0].text, 'x'.repeat(4000));
  assert.deepEqual(next.tasks, []);
  assert.notEqual(next, draft);
  const view = await store.read({ readOnly: true });
  assert.ok(Object.isFrozen(view.threads[0].messages[0]));
  assert.equal(await store.read({ readOnly: true }), view);
  const writable = await store.read();
  assert.notEqual(writable, view);
  assert.equal(Object.isFrozen(writable.threads[0].messages[0]), false);
  writable.threads[0].messages.push({ local: true });
  assert.equal(view.threads[0].messages.length, 200);
});

test('same-size same-mtime peer edits are fully revalidated without a revision bump', async t => {
  const { store, file } = await fixture(t);
  await store.read({ readOnly: true });
  const before = await stat(file);
  const content = await readFile(file, 'utf8');
  const corrupted = content.replace(time, 'xxxxxxxxxxxxxxxxxxxx');
  assert.equal(corrupted.length, content.length);
  await writeFile(file, corrupted);
  await utimes(file, before.atime, before.mtime);
  await assert.rejects(store.read(), { code: 'CORRUPT_STORE' });
  await assert.rejects(store.read({ readOnly: true }), { code: 'CORRUPT_STORE' });
  await writeFile(file, content);
  assert.equal((await store.read()).revision, 1);
});

test('failed and unchanged mutable drafts never poison validation or the shared view', async t => {
  const { store, file } = await fixture(t);
  const original = await readFile(file, 'utf8');
  const before = await stat(file);
  await store.read({ readOnly: true });
  await store.updateSnapshot(state => {
    state.threads[0].messages[0].createdAt = 'invalid';
    return { changed: false };
  });
  await assert.rejects(store.updateSnapshot(state => {
    state.threads[0].messages.length = 0;
    throw new Error('abandon draft');
  }), /abandon draft/);
  const view = await store.read({ readOnly: true });
  assert.equal(view.threads[0].messages.length, 200);
  assert.equal(view.threads[0].messages[0].createdAt, time);
  assert.equal(await readFile(file, 'utf8'), original);
  assert.equal((await stat(file)).mtimeMs, before.mtimeMs);
});

test('successful writes are not considered validated until read from disk', async t => {
  const { store } = await fixture(t);
  await store.read();
  await store.updateSnapshot(state => {
    state.threads[0].messages[0].createdAt = 'invalid';
    return { changed: true };
  });
  await assert.rejects(store.read(), { code: 'CORRUPT_STORE' });
});

test('peer cursor changes remain visible and locked drafts preserve both writers', async t => {
  const { store, dir } = await fixture(t);
  const peer = new TeamStore(dir, store.teamId);
  await store.read({ readOnly: true });
  await peer.updateSnapshot(state => {
    state.delivery.messageCursors.peer = 7;
    return { changed: true };
  });
  const result = await store.updateSnapshot(state => {
    assert.equal(state.delivery.messageCursors.peer, 7);
    state.delivery.messageCursors.local = 9;
    return { changed: true };
  }, 'delivery');
  assert.equal(result.state.revision, 1);
  assert.deepEqual((await peer.read()).delivery.messageCursors, { peer: 7, local: 9 });
});

test('locked presence and cursor updates copy only their writable branch on an exact frozen hit', async t => {
  const state = history();
  state.members['host:worker'] = { instanceId:'host', agentId:'worker', memberId:'host:worker', activity:'idle', capabilities:['test'] };
  const { store, file } = await fixture(t,state);
  const original=await readFile(file);
  const view=await store.read({readOnly:true});
  await store.updateSnapshot(draft=>{
    assert.notEqual(draft,view);
    assert.equal(draft.threads,view.threads);
    assert.equal(draft.delivery,view.delivery);
    draft.members['host:worker'].capabilities.push('private');
    assert.throws(()=>draft.threads[0].messages.pop(),TypeError);
    return {changed:false};
  },'members');
  await assert.rejects(store.updateSnapshot(draft=>{
    draft.delivery.messageCursors.peer=10;
    throw new Error('abandoned');
  },'delivery'),/abandoned/);
  assert.equal(await store.read({readOnly:true}),view);
  assert.deepEqual(view.delivery.messageCursors,{});
  assert.deepEqual(view.members['host:worker'].capabilities,['test']);
  assert.deepEqual(await readFile(file),original);
  await store.updateSnapshot(draft=>{
    assert.equal(draft.threads,view.threads);
    draft.members['host:worker'].activity='generating';
    return {changed:true};
  },'members');
  assert.equal(view.members['host:worker'].activity,'idle');
  const after=await store.read();
  assert.equal(after.members['host:worker'].activity,'generating');
  assert.deepEqual(after.threads,state.threads);
});

test('scoped writes cannot publish over corruption, even with a same-size cached view', async t => {
  const {store,file}=await fixture(t);
  await store.read({readOnly:true});
  const broken=(await readFile(file,'utf8')).replace(time,'xxxxxxxxxxxxxxxxxxxx');
  await writeFile(file,broken);
  for(const key of ['members','delivery']) {
    await assert.rejects(store.updateSnapshot(()=>assert.fail('must read before writing'),key),{code:'CORRUPT_STORE'});
    assert.equal(await readFile(file,'utf8'),broken);
  }
});

test('oversized histories retain the bounded-cache full validation fallback', async t => {
  const state = history();
  state.legacyPayload = 'x'.repeat(8 * 1024 * 1024);
  const { store } = await fixture(t, state);
  assert.ok(await countDates(() => store.read()) >= 201);
  assert.ok(await countDates(() => store.read()) >= 201);
  const first = await store.read({ readOnly: true });
  const second = await store.read({ readOnly: true });
  assert.notEqual(first, second);
});

test('policy guards are republished on validated-byte and frozen-view cache hits', async t => {
  const { store } = await fixture(t);
  const published = [];
  store.onPolicies = policy => published.push(policy);
  await store.read();
  await store.read();
  await store.read({ readOnly: true });
  await store.read({ readOnly: true });
  assert.equal(published.length, 4);
  assert.ok(published.every(policy => policy.revision === 1));
});
