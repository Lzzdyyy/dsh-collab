import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { writeFileSync, utimesSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TeamStore } from '../store.js';

const time = '2026-01-01T00:00:00Z';
function history() {
  return { format: 1, teamId: 'large-test', revision: 1, members: {}, tasks: [],
    threads: Array.from({ length: 25 }, (_, thread) => ({ id: `thread-${thread}`, topic: 'History', createdAt: time,
      messages: Array.from({ length: 200 }, (_, message) => ({ id: `${thread}-${message}`, senderId: 'host:worker', text: 'x'.repeat(4000), createdAt: time })) })),
    locks: [], lockGenerations: {}, events: [], delivery: { messageCursors: {}, taskCursors: {} } };
}
async function fixture(t, state = history()) {
  const prefix = path.join(os.tmpdir(), 'dsh-large-store-');
  const dir = await mkdtemp(prefix);
  t.after(async () => {
    assert.equal(path.dirname(dir), path.resolve(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith('dsh-large-store-'));
    await rm(dir, { recursive: true, force: true });
  });
  const file = path.join(dir, 'state.json');
  const content = JSON.stringify(state);
  await writeFile(file, content);
  return { store: new TeamStore(dir, state.teamId), file, dir, bytes: Buffer.byteLength(content) };
}

// Informational only: correctness tests must never depend on noisy IO timing.
if (process.env.DSH_COLLAB_BENCH === '1') test('benchmark 5000-message large-history reads', async t => {
  const { store, bytes } = await fixture(t);
  const rows = [];
  for (const readers of [1, 6]) {
    const samples = [];
    for (let round = 0; round < 5; round++) {
      const started = performance.now();
      const results = await Promise.all(Array.from({ length: readers }, () => store.read({ readOnly: true })));
      samples.push(performance.now() - started);
      assert.equal(results[0].threads.length, 25);
    }
    samples.sort((a, b) => a - b);
    rows.push({ readers, medianMs: Number(samples[2].toFixed(2)), samples: samples.map(ms => Number(ms.toFixed(2))) });
  }
  t.diagnostic(JSON.stringify({ bytes, messages: 5000, rows }));
});

test('overlapping large readers share validation, not a resident snapshot or mutable draft', async t => {
  const { store } = await fixture(t);
  const original = Date.parse;
  let dates = 0;
  Date.parse = value => { dates++; return original(value); };
  try {
    const views = await Promise.all(Array.from({ length: 6 }, () => store.read({ readOnly: true })));
    assert.ok(views.every(view => view === views[0]));
    assert.equal(dates, 5025);
    assert.ok(Object.isFrozen(views[0].threads[0].messages[0]));
    assert.throws(() => { views[0].threads[0].messages[0].text = 'mutated'; }, TypeError);
    const next = await store.read({ readOnly: true });
    assert.notEqual(next, views[0]);
    assert.equal(dates, 10050, 'the last overlapping reader must discard the large temporary entry');
    const drafts = await Promise.all([store.read(), store.read()]);
    assert.notEqual(drafts[0], drafts[1]);
    drafts[0].threads[0].messages[0].text = 'private';
    assert.equal(drafts[1].threads[0].messages[0].text, 'x'.repeat(4000));
    assert.equal(views[0].threads[0].messages[0].text, 'x'.repeat(4000));
  } finally { Date.parse = original; }
});

test('new reads after a same-size same-mtime write cannot reuse an in-flight old view', async t => {
  const { store, file } = await fixture(t);
  const content = await readFile(file, 'utf8');
  const before = await stat(file);
  const changed = content.replace('"text":"x', '"text":"y');
  assert.equal(Buffer.byteLength(changed), Buffer.byteLength(content));
  let fresh;
  let published = 0;
  store.onPolicies = () => {
    published++;
    if (fresh) return;
    // Synchronously publish while the first validated result is still inside
    // #read. A new reader must inspect new bytes, regardless of pending peers.
    writeFileSync(file, changed);
    utimesSync(file, before.atime, before.mtime);
    fresh = store.read({ readOnly: true }).then(state => ({ state }), error => ({ error }));
  };
  const peers = await Promise.allSettled(Array.from({ length: 6 }, () => store.read({ readOnly: true })));
  assert.ok(peers.some(result => result.status === 'fulfilled'));
  const result = await fresh;
  assert.equal(result.error, undefined);
  assert.equal(result.state.threads[0].messages[0].text, 'y' + 'x'.repeat(3999));
  assert.ok(published >= 2);
});

test('large same-size corruption is rejected even while validated peers remain in flight', async t => {
  const { store, file } = await fixture(t);
  const content = await readFile(file, 'utf8');
  const before = await stat(file);
  const corrupted = content.replace(time, 'xxxxxxxxxxxxxxxxxxxx');
  assert.equal(corrupted.length, content.length);
  let fresh;
  store.onPolicies = () => {
    if (fresh) return;
    writeFileSync(file, corrupted);
    utimesSync(file, before.atime, before.mtime);
    fresh = store.read({ readOnly: true }).then(state => ({ state }), error => ({ error }));
  };
  await Promise.allSettled(Array.from({ length: 6 }, () => store.read({ readOnly: true })));
  assert.equal((await fresh).error?.code, 'CORRUPT_STORE');
  await assert.rejects(store.read(), { code: 'CORRUPT_STORE' });
});

test('large views never bypass team identity, migration markers or the small-view cache', async t => {
  const { store, file, dir } = await fixture(t);
  await Promise.all([store.read({ readOnly: true }), store.read({ readOnly: true })]);
  await assert.rejects(new TeamStore(dir, 'other-team').read({ readOnly: true }), { code: 'INCOMPATIBLE_STORE' });
  await writeFile(file, JSON.stringify({ format: 'dsh-collab/move-1', teamId: store.teamId,
    id: '00000000-0000-0000-0000-000000000000', phase: 'moved', to: dir }));
  await assert.rejects(store.read({ readOnly: true }), { code: 'TEAM_MOVED' });
  const small = history();
  small.threads.length = 1;
  await writeFile(file, JSON.stringify(small));
  const first = await store.read({ readOnly: true });
  assert.equal(await store.read({ readOnly: true }), first);
  assert.ok(Object.isFrozen(first));
});
