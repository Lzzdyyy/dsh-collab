import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { name, newer, parse } from './release.mjs';

const registry = 'https://registry.npmjs.org/';
const url = registry + name.replace('/', '%2f');
const integrity = bytes => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

export function decide(metadata, version, dist, expected) {
  assert.equal(parse(version).dist, dist);
  if (metadata) {
    assert.equal(metadata.name, name);
    const entry = metadata.versions[version];
    if (entry) {
      assert.equal(entry.dist.integrity, expected, 'Existing version has different contents; never overwrite it');
      return 'verify';
    }
    const prior = metadata['dist-tags'][dist];
    if (prior && prior !== '0.0.0-stage') assert(newer(version, prior), `Refusing to roll ${dist} back from ${prior}`);
    const stable = metadata['dist-tags'].latest;
    if (stable && stable !== '0.0.0-stage') assert(newer(version, stable), 'Version is older than latest');
  }
  return 'publish';
}

async function get(target) {
  return fetch(target, { redirect: 'error', signal: AbortSignal.timeout(20000), headers: { 'cache-control': 'no-cache' } });
}

async function metadata() {
  const response = await get(url);
  if (response.status === 404) return null;
  assert(response.ok, `npm returned HTTP ${response.status}`);
  return response.json();
}

// npm accepted 1.1.1 about 126 s before it was publicly readable. Never retry
// the publish: only repeat the public reads, with at most 300 s of backoff.
export async function waitForRegistry(check, sleep = delay) {
  for (let attempt = 0; attempt <= 13; attempt++) {
    if (attempt) await sleep(1000 * Math.min(2 ** attempt, 30));
    if (await check()) return;
  }
  throw new Error('Version not visible on npm yet. Inspect registry before retrying on the same tag.');
}

async function main([file, dist, mode]) {
  const version = JSON.parse(readFileSync('package.json')).version;
  assert.equal(file, `lzzdyyy-dsh-collab-${version}.tgz`);
  assert(!mode || mode === '--verify-only');
  const expected = integrity(readFileSync(file));
  const action = decide(await metadata(), version, dist, expected);
  if (action === 'publish' && !mode) {
    assert.equal(process.env.GITHUB_REPOSITORY, 'Lzzdyyy/dsh-collab');
    assert.equal(process.env.GITHUB_REF, `refs/tags/v${version}`);
    assert(process.env.ACTIONS_ID_TOKEN_REQUEST_URL, 'Expected a GitHub Actions OIDC job');
    execFileSync('npm', ['publish', `./${file}`, '--ignore-scripts', '--provenance', '--access=public', `--tag=${dist}`, `--registry=${registry}`], { stdio: 'inherit' });
  }
  await waitForRegistry(async () => {
    const data = await metadata();
    const entry = data?.versions[version];
    if (!entry) return false;
    assert.equal(entry.dist.integrity, expected);
    if (action === 'publish' && data['dist-tags'][dist] !== version) return false;
    const target = new URL(entry.dist.tarball);
    assert.equal(target.origin, new URL(registry).origin);
    const res = await get(target);
    if (res.status === 404) return false;
    assert(res.ok, `Tarball HTTP ${res.status}`);
    assert.equal(integrity(Buffer.from(await res.arrayBuffer())), expected);
    return true;
  });
  console.log(`${name}@${version}: verified registry metadata and downloaded tarball (${action})`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
