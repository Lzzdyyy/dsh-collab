import test from 'node:test';
import assert from 'node:assert/strict';
import process from 'node:process';
import path from 'node:path';
import { directoryActions } from '../directories.js';

const ctxOf = services => ({ get(name) { return services[name]; } });

test('uses only the DSH native directory picker and forwards AbortSignal', async () => {
  const signal = new AbortController().signal;
  let received;
  const actions = directoryActions(ctxOf({ directoryPicker: { capability: () => ({ kind: 'native', pick: value => { received = value; return '/tmp/team'; } }) } }));
  assert.equal(actions.canPick, true);
  assert.deepEqual(await actions.pick(signal), { path: '/tmp/team' });
  assert.equal(received, signal);
  assert.equal(directoryActions(ctxOf({ directoryPicker: { capability: () => ({ kind: 'browse', pick: () => '/tmp/nope' }) } })).canPick, false);
});

test('returns null when native picker is cancelled and reports unavailable picker', async () => {
  const actions = directoryActions(ctxOf({ directoryPicker: { capability: () => ({ kind: 'native', pick: () => null }) } }));
  assert.deepEqual(await actions.pick(new AbortController().signal), { path: null });
  await assert.rejects(() => directoryActions(ctxOf({})).pick(), error => error.code === 'PICKER_UNAVAILABLE');
});

test('opens an existing directory with injected spawn and awaits spawn', async () => {
  let invocation;
  const fakeSpawn = (command, args, options) => {
    invocation = { command, args, options };
    return { once(event, handler) { if (event === 'spawn') queueMicrotask(handler); }, unref() {} };
  };
  const actions = directoryActions(ctxOf({}), { spawn: fakeSpawn });
  const result = await actions.open(process.cwd());
  assert.deepEqual(result, { opened: true });
  assert.deepEqual(invocation.args, [path.resolve(process.cwd())]);
  assert.equal(invocation.options.shell, false);
});

test('maps asynchronous spawn failures to OPEN_UNAVAILABLE', async () => {
  const fakeSpawn = (_command, _args, _options) => ({ once(event, handler) { if (event === 'error') queueMicrotask(() => handler(new Error('missing'))); }, unref() {} });
  await assert.rejects(() => directoryActions(ctxOf({}), { spawn: fakeSpawn }).open(process.cwd()), error => error.code === 'OPEN_UNAVAILABLE');
});

test('rejects files, UNC paths, and missing directories without launching apps', async () => {
  const actions = directoryActions(ctxOf({}), { spawn: () => { throw new Error('must not launch'); } });
  await assert.rejects(() => actions.open(path.join(process.cwd(), 'package.json')), error => error.code === 'OPEN_UNAVAILABLE');
  await assert.rejects(() => actions.open('\\\\server\\share'), error => error.code === 'OPEN_UNAVAILABLE');
  await assert.rejects(() => actions.open(path.join(process.cwd(), '__missing_team_dir__')), error => error.code === 'OPEN_UNAVAILABLE');
});
