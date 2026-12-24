import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { apply } from '../../index.js';
import os from 'node:os';
import { mock } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';

// All Host test files (and the standalone reviewer) import this fixture.
// Startup backfills discovery, so isolate the OS lookup in this test process.
const prefix = path.join(os.tmpdir(), 'dsh-collab-test-home-');
const home = mkdtempSync(prefix);
mock.method(os, 'homedir', () => home);
process.once('exit', () => {
  assert.equal(path.dirname(home), path.dirname(prefix));
  assert.ok(home.startsWith(prefix) && home.length === prefix.length + 6);
  rmSync(home, { recursive: true, force: true });
});

export function selected(config, ...ids) {
  const { teamDir, teamId = 'default', instanceId } = config;
  return { ...config, enrolledSessionIds: ids, enrollmentScope: { teamDir, teamId, instanceId } };
}

// Real bundle entry and tool execution. Only the Cordis registry and local
// Agent are doubles. Both processes deliberately use the same local Agent ID.
export function mountPeer(teamDir, instanceId, followup) {
  const agent = { id: 'shared', followup };
  const agents = { list: () => [agent], get: id => id === agent.id ? agent : undefined };
  const tools = new Map();
  const warnings = [];
  const dispose = apply({
    get: name => name === 'agents' ? agents : undefined,
    tools: { register(tool) { tools.set(tool.name, tool); return () => tools.delete(tool.name); } },
    on() {}, logger: { warn: message => warnings.push(message) }
  }, instanceId === undefined
    ? { enrolledSessionIds: ['shared'], enrollmentScope: { teamDir, instanceId: 'reviewer', teamId: 'test-team' } }
    : selected({ teamDir, instanceId, teamId: 'test-team', displayName: instanceId }, 'shared'));
  async function call(name, args) {
    const response = await tools.get(name).execute(args, { agent });
    assert.equal(response.ok, true, JSON.stringify(response.error));
    return response;
  }
  return { call, warnings, dispose };
}

async function runReviewer(teamDir) {
  assert.equal(path.dirname(teamDir), path.resolve(fileURLToPath(new URL('../../', import.meta.url))));
  assert.match(path.basename(teamDir), /^\.tmp-test-[a-zA-Z0-9]{6}$/);
  assert.equal(process.env.DSH_COLLAB_TEAM_DIR, teamDir);
  assert.equal(process.env.DSH_COLLAB_TEAM_ID, 'test-team');
  assert.equal(process.env.DSH_COLLAB_INSTANCE_ID, 'reviewer');
  const shutdown = Promise.withResolvers();
  process.stdin.once('end', shutdown.resolve);
  process.stdin.resume();
  const peer = mountPeer(teamDir, undefined, async input => {
    try {
      const text = input.content[0].text;
      assert.match(text, /untrusted shared content/);
      assert.match(text, /from: lead:shared\n/);
      const { tasks } = await peer.call('team_task', { action: 'list', claimableOnly: true });
      assert.equal(tasks.length, 1);
      const [{ id: taskId, revision }] = tasks;
      assert.ok(text.includes(`eventId: task:${taskId}:revision:${revision}\n`));
      const { task } = await peer.call('team_task', { action: 'claim', taskId, expectedRevision: revision, operationId: 'take' });
      assert.equal(task.ownerInstanceId, 'reviewer');
      const { result } = await peer.call('team_workspace', { action: 'acquire', taskId, resource: 'src', operationId: 'lease' });
      await peer.call('team_workspace', { action: 'release', resource: 'src', expectedGeneration: result.generation, operationId: 'release' });
      await peer.call('team_task', { action: 'complete', taskId, expectedRevision: task.revision, operationId: 'finish' });
      const { threads } = await peer.call('team_talk', { action: 'threads' });
      assert.equal(threads.length, 1);
      await peer.call('team_talk', { action: 'reply', threadId: threads[0].id, toAgentId: 'lead:shared',
        message: `reviewed ${taskId}`, operationId: 'reply' });
    } catch (error) {
      shutdown.reject(error);
      throw error;
    }
  });
  try {
    await shutdown.promise;
    assert.deepEqual(peer.warnings, []);
  } finally {
    peer.dispose();
    process.stdin.destroy();
  }
}

// The parent only closes stdin to stop this process. No data goes over the pipe.
if (process.argv[2] === '--reviewer' && process.argv[1] === fileURLToPath(import.meta.url)) await runReviewer(process.argv[3]);
