import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { name, newer, parse, prepare } from '../scripts/release.mjs';
import { decide, waitForRegistry } from '../scripts/registry.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('npm package, patch and browser loader identify the same public bundle', () => {
  const manifest = JSON.parse(read('package.json'));
  assert.equal(manifest.name, name);
  assert(!manifest.private);
  assert.equal(manifest.publishConfig.registry, 'https://registry.npmjs.org/');
  assert.equal(manifest.publishConfig.access, 'public');
  assert(read('cordis.patch.yml').includes(`name: '${name}'`));
  assert(read('client.js').includes(`id: '${name}'`));
  assert(read('CHANGELOG.md').includes(`## ${manifest.version} · `));
});

test('release input is strictly ordered, channel-specific and not shell syntax', () => {
  for (const bad of ['1.0', '1.01.1', 'v1.1.0', '1.1.0-1', '1.1.0-rc.01', '1.1.0\n', '1.1.0+dev', '1.1.0; rm', '1.1.0-$(whoami)']) assert.throws(() => parse(bad));
  const versions = ['1.9.9', '1.10.0-alpha.1', '1.10.0-beta.2', '1.10.0-rc.1', '1.10.0-rc.10', '1.10.0', '2.0.0'];
  versions.forEach((a, i) => versions.forEach((b, j) => assert.equal(newer(a, b), i > j)));
  assert.equal(parse('1.10.0-rc.10').dist, 'next');
  assert.equal(parse('1.10.0').dist, 'latest');
});

test('preparation inserts one changelog entry and refuses wrong channels, duplicate headings and empty notes', () => {
  const log = '# Changes\n\n## 1.1.0 · old\n';
  const run = (notes, channel = 'latest', version = '1.2.0') => prepare('1.1.0', version, channel, notes, log, '2026-12-24');
  assert.equal(run('First\\n$HOME'), '# Changes\n\n## 1.2.0 · 2026-12-24\n\nFirst\n$HOME\n\n## 1.1.0 · old\n');
  for (const args of [[' '], ['x\\n## 1.1.0'], ['x', 'next'], ['x', 'latest', '1.1.0'], ['x', 'latest', '1.2.0-alpha.1']]) assert.throws(() => run(...args));
});

test('npm synchronizer refuses conflicts and rollbacks, but allows matching immutable retries', () => {
  const data = { name, versions: { '1.0.0': { dist: { integrity: 'old' } } }, 'dist-tags': { latest: '1.1.0', next: '1.2.0-rc.1' } };
  assert.equal(decide(null, '1.1.0', 'latest', 'new'), 'publish');
  assert.equal(decide(data, '1.0.0', 'latest', 'old'), 'verify');
  assert.equal(decide(data, '1.2.0-rc.2', 'next', 'new'), 'publish');
  assert.equal(decide(data, '1.2.0', 'latest', 'new'), 'publish');
  for (const args of [['1.0.0', 'latest'], ['1.0.1', 'latest'], ['1.2.0-beta.2', 'next'], ['1.2.0-rc.2', 'latest']]) assert.throws(() => decide(data, ...args, 'wrong'));
});

test('registry propagation: tolerate the 126 s observed for 1.1.1, bound waits and fail fast on conflicts', async () => {
  let elapsed = 0;
  const sleep = async ms => { elapsed += ms; };
  await waitForRegistry(async () => elapsed >= 126000, sleep);
  assert.equal(elapsed, 150000);
  elapsed = 0;
  await assert.rejects(waitForRegistry(async () => false, sleep), /not visible/);
  assert.equal(elapsed, 300000);
  elapsed = 0;
  await waitForRegistry(async () => true, sleep);
  await assert.rejects(waitForRegistry(async () => { throw new Error('digest mismatch'); }, sleep), /digest mismatch/);
  assert.equal(elapsed, 0);
});
