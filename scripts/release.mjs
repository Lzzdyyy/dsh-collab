import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const name = '@lzzdyyy/dsh-collab';
const registry = 'https://registry.npmjs.org/';
const number = '(0|[1-9][0-9]{0,8})';
const versionPattern = new RegExp(`^${number}\\.${number}\\.${number}(?:-(alpha|beta|rc)\\.${number})?$`);
const read = file => readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const output = (key, value) => {
  assert(!/[\r\n]/.test(value));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
  console.log(`${key}=${value}`);
};

export function parse(version) {
  const match = versionPattern.exec(version);
  assert(match && match[0] === version, 'Expected X.Y.Z or X.Y.Z-alpha.N / beta.N / rc.N (without v)');
  const [, major, minor, patch, stage, serial] = match;
  return { dist: stage ? 'next' : 'latest', order: [+major, +minor, +patch, ['alpha', 'beta', 'rc', undefined].indexOf(stage), +(serial ?? 0)] };
}

export function newer(version, previous) {
  const a = parse(version).order, b = parse(previous).order;
  const i = a.findIndex((value, i) => value !== b[i]);
  return i !== -1 && a[i] > b[i];
}

export function prepare(current, version, channel, notes, log, date) {
  assert(newer(version, current), 'Choose a version newer than main; retry an existing release on its tag');
  assert.equal(parse(version).dist, channel, 'Channel and version disagree');
  const body = notes.trim().replaceAll('\\n', '\n');
  assert(body && body.length <= 10000 && !/^## /m.test(body), 'Provide release notes without level-two headings (max 10000 characters)');
  assert(!log.includes(`\n## ${version} · `), 'Duplicate changelog entry');
  const index = log.indexOf('\n## ');
  assert(index > 0, 'No changelog section found');
  return log.slice(0, index) + `\n## ${version} · ${date}\n\n${body}\n` + log.slice(index);
}

export function validateFiles(manifest, result, patch, client) {
  assert.equal(manifest.name, name);
  assert(!manifest.private);
  assert.deepEqual(manifest.publishConfig, { access: 'public', registry });
  assert.equal(manifest.repository.url, 'git+https://github.com/Lzzdyyy/dsh-collab.git');
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(manifest.exports['./client'], './client.js');
  assert(patch.includes(`name: '${name}'`) && client.includes(`id: '${name}'`), 'DSH Host/Client name mismatch');
  assert.equal(result.name, name);
  assert.equal(result.version, manifest.version);
  assert.equal(result.filename, `lzzdyyy-dsh-collab-${manifest.version}.tgz`);
  const required = [
    'package.json', 'README.md', 'LICENSE', 'CHANGELOG.md', 'icon.svg', 'screenshots.json', 'cordis.patch.yml',
    'index.js', 'client.js', 'collaboration.js', 'directories.js', 'dispatcher.js', 'setup.js', 'signals.js', 'store.js', 'transport.js', 'web.js',
    'docs/ARCHITECTURE.md', 'docs/DETAIL.md', 'docs/IMPLEMENTATION.md', 'docs/TRANSPORT.md', 'locale/en.json', 'locale/zh.json',
    'assets/discussions.png', 'assets/icon-180.png', 'assets/members.png', 'assets/tasks.png'
  ];
  assert.deepEqual(result.files.map(file => file.path).sort(), required.sort(), 'Review changed package contents before publishing');
}

function main([command, arg]) {
  const manifest = json('package.json');
  const env = process.env;
  if (command === 'prepare') {
    const date = new Date().toISOString().slice(0, 10);
    const log = prepare(manifest.version, env.VERSION, env.CHANNEL, env.NOTES, read('CHANGELOG.md'), date);
    writeFileSync('package.json', read('package.json').replace(`"version": "${manifest.version}"`, `"version": "${env.VERSION}"`));
    writeFileSync('CHANGELOG.md', log);
    assert.equal(json('package.json').version, env.VERSION);
    output('tag', `v${env.VERSION}`);
    return;
  }
  const { version } = manifest;
  const tag = `v${version}`;
  const { dist } = parse(version);
  if (command === 'check-tag') {
    assert.equal(env.GITHUB_REF, `refs/tags/${tag}`, 'Tag differs from package version');
    if (env.GITHUB_EVENT_NAME === 'release') {
      const { release } = json(env.GITHUB_EVENT_PATH);
      assert.equal(release.tag_name, tag);
      assert.equal(release.prerelease, dist === 'next', 'GitHub prerelease must match npm channel');
    }
    const section = read('CHANGELOG.md').split(/^## /m).find(part => part.startsWith(`${version} · `));
    assert(section && section.includes('\n') && section.slice(section.indexOf('\n')).trim(), 'Missing release notes');
    writeFileSync(arg, section.slice(section.indexOf('\n')).trim() + '\n');
    output('tag', tag);
    output('dist', dist);
  } else if (command === 'check-pack') {
    const report = json(arg);
    const result = report[0] ?? report[name]; // npm 10/11 and npm 12
    validateFiles(manifest, result, read('cordis.patch.yml'), read('client.js'));
    const bytes = readFileSync(result.filename);
    assert.equal('sha512-' + createHash('sha512').update(bytes).digest('base64'), result.integrity);
    output('file', result.filename);
    output('sha256', createHash('sha256').update(bytes).digest('hex'));
  } else throw new Error('Unknown release operation');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
