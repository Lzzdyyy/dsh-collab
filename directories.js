import { stat } from 'node:fs/promises';
import { spawn as nativeSpawn } from 'node:child_process';
import path from 'node:path';
import { CollabError } from './store.js';

const unavailable = (code, message) => new CollabError(code, message);
const service = (ctx, name) => {
  try { return typeof ctx?.get === 'function' ? ctx.get(name) : undefined; } catch { return undefined; }
};
const nativeCapability = ctx => {
  const picker = service(ctx, 'directoryPicker');
  if (!picker || typeof picker.capability !== 'function') return undefined;
  try {
    const capability = picker.capability();
    return capability?.kind === 'native' && typeof capability.pick === 'function' ? capability : undefined;
  } catch { return undefined; }
};
const cancelled = (error, signal) => signal?.aborted || error?.name === 'AbortError' || error?.code === 'ABORT_ERR' || error?.code === 'ERR_ABORTED';

async function pick(ctx, signal) {
  if (signal?.aborted) return { path: null };
  const capability = nativeCapability(ctx);
  if (!capability) throw unavailable('PICKER_UNAVAILABLE', 'No native directory picker is available.');
  try {
    const result = await capability.pick(signal);
    if (result === null || result === undefined) return { path: null };
    const selected = typeof result === 'string' ? result : result.path;
    return { path: typeof selected === 'string' && selected ? selected : null };
  } catch (error) {
    if (cancelled(error, signal)) return { path: null };
    throw unavailable('PICKER_UNAVAILABLE', 'Could not open the native directory picker.');
  }
}

function validAbsoluteDirectory(dir) {
  if (typeof dir !== 'string' || !dir.trim() || dir.includes('\0')) return null;
  const value = dir.trim();
  if (!path.isAbsolute(value) || value.startsWith('\\\\') || value.startsWith('//')) return null;
  return path.normalize(value);
}

async function open(dir, spawn = nativeSpawn) {
  const target = validAbsoluteDirectory(dir);
  if (!target) throw unavailable('OPEN_UNAVAILABLE', 'Only an absolute local directory can be opened.');
  let info;
  try { info = await stat(target); } catch { throw unavailable('OPEN_UNAVAILABLE', 'The configured team directory is unavailable.'); }
  if (!info.isDirectory()) throw unavailable('OPEN_UNAVAILABLE', 'The configured team path is not a directory.');

  const platform = process.platform;
  const root = process.env.SystemRoot || 'C:\\Windows';
  const command = platform === 'win32' ? path.join(root, 'explorer.exe') : platform === 'darwin' ? '/usr/bin/open' : platform === 'linux' ? '/usr/bin/xdg-open' : undefined;
  if (!command) throw unavailable('OPEN_UNAVAILABLE', 'No supported OS file manager is available.');
  try {
    const child = spawn(command, [target], { shell: false, detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => {
      let settled = false;
      const done = (error) => { if (settled) return; settled = true; error ? reject(error) : resolve(); };
      child.once?.('error', done);
      child.once?.('spawn', () => done());
      if (!child.once) done();
    });
    child.unref?.();
    return { opened: true };
  } catch {
    throw unavailable('OPEN_UNAVAILABLE', 'Unable to launch the OS file manager.');
  }
}

export function directoryActions(ctx, { spawn = nativeSpawn } = {}) {
  return {
    canPick: Boolean(nativeCapability(ctx)),
    canOpen: ['win32', 'darwin', 'linux'].includes(process.platform),
    pick: signal => pick(ctx, signal),
    open: dir => open(dir, spawn)
  };
}
