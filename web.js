import { randomUUID } from 'node:crypto';
import { CollabError } from './store.js';
import { createSetup } from './setup.js';

// DSH Connection exact routes are authenticated and owner-only. No shell,
// session creation, arbitrary tool execution or lock overrides via this route.
const actions = new Map([
  ['team_find', ['list', 'profile', 'set_profile', 'architecture', 'set_architecture', 'assign_role']],
  ['team_task', ['list', 'get', 'create', 'update', 'complete', 'reopen']],
  ['team_talk', ['threads', 'read', 'start', 'brainstorm', 'reply']],
  ['team_workspace', ['list', 'status']]
]);
const readOnly = new Set(['list', 'profile', 'architecture', 'get', 'threads', 'read', 'status']);
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const bad = code => { throw new CollabError(code, code); };
const response = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

// These hints are local to the owner response. Never attach them to a shared
// record, tool result or edit payload (a native title can contain private text).
async function panelLabels({ ctx, agents, collab }, cards) {
  const ids = new Set(cards.filter(m => m?.instanceId === collab.identity.instanceId).map(m => m.agentId));
  if (!ids.size) return;
  const service = key => { try { return ctx.get(key); } catch {} };
  const clean = (value, max) => typeof value === 'string' ? value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max) : '';
  const projects = new Map(), titles = new Map(), missing = [];
  try {
    for (const workspace of service('workspaceRegistry')?.list() || []) {
      for (const id of workspace.sessionIds) if (ids.has(id)) projects.set(id, clean(workspace.title, 160));
    }
  } catch {} // Missing optional services must not prevent team operations.
  const live = service('sessionTitle');
  for (const id of ids) {
    try {
      const session = agents?.get?.(id)?.session;
      if (session) titles.set(id, clean(live?.get(session)?.title, 200));
    } catch {}
    if (!titles.get(id)) missing.push(id);
  }
  if (missing.length) try {
    const results = await service('sessionQuery')?.readTitleSnapshots(missing, AbortSignal.timeout(1800));
    for (const row of results || []) if (row.status === 'fulfilled' && missing.includes(row.sessionId)) {
      titles.set(row.sessionId, clean(row.value.title?.title, 200));
    }
  } catch {}
  for (const m of cards) if (m?.instanceId === collab.identity.instanceId) {
    if (projects.get(m.agentId)) m.localProject = projects.get(m.agentId);
    if (titles.get(m.agentId)) m.localConversation = titles.get(m.agentId);
  }
}

// A visible task or post can refer to someone beyond the loaded roster page.
async function panelResult(options, tool, args, result) {
  if (tool === 'team_find' && ['list', 'profile'].includes(args.action)) {
    await panelLabels(options, [...(result.members || []), result.self, result.member].filter(Boolean));
  } else if (readOnly.has(args.action)) {
    const ids = new Set();
    for (const task of result.tasks || (tool === 'team_task' ? [result] : [])) {
      if (task.ownerAgentId && task.ownerInstanceId) ids.add(`${task.ownerInstanceId}:${task.ownerAgentId}`);
    }
    for (const m of result.messages || []) ids.add(m.senderId);
    for (const lock of result.locks || []) ids.add(lock.owner);
    if (ids.size) {
      const { members } = await options.collab.store.read();
      const labels = [];
      for (const id of ids) if (Object.hasOwn(members, id) && members[id].enrolled === true) {
        const { memberId, instanceId, agentId, displayName, projectName, conversationName } = members[id];
        labels.push({ memberId, instanceId, agentId, displayName, projectName, conversationName });
      }
      await panelLabels(options, labels);
      result.labels = labels;
    }
  }
  return result;
}

export function teamRoute(options) {
  const { agents, collab } = options;
  const setup = createSetup(options);
  const generation = randomUUID();
  async function dispatch(body, signal) {
    if (!object(body)) bad('INVALID_INPUT');
    if (body.action === 'status') return { ...await setup({ action: 'status' }), generation };
    // A profile may have changed teams while this browser tab was open.
    if (body.generation !== generation) bad('STALE_TEAM');
    if (['create', 'join', 'disconnect', 'pick_directory', 'open_directory', 'migrate', 'follow_move', 'resume_move', 'cancel_move', 'set_workdir'].includes(body.action)) {
      const { action, teamDir, displayName, instanceId, teamId, teamName, workDir, previousWorkDir } = body;
      return setup({ action, teamDir, displayName, instanceId, teamId, teamName, workDir, previousWorkDir }, signal);
    }
    if (body.action === 'list_sessions') return setup({ action: 'list_sessions' });
    if (body.action === 'set_sessions') {
      if (!Array.isArray(body.sessionIds)) bad('INVALID_INPUT');
      await options.initialize?.();
      return setup({ action: 'set_sessions', sessionIds: body.sessionIds });
    }
    const { tool, args, sessionId } = body;
    if (body.action === 'edit_member' && object(args)) return collab.editMember(args);
    if (body.action !== 'perform' || !object(args) || !actions.get(tool)?.includes(args.action)) bad('INVALID_INPUT');
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 160) bad('NO_SESSION');
    const agent = agents?.get?.(sessionId);
    if (!agent || agent.id !== sessionId) bad('NO_SESSION');
    if (collab.isEnrolled(sessionId)) await options.initialize?.();
    if (!readOnly.has(args.action) && (typeof args.operationId !== 'string' || !args.operationId.trim())) bad('INVALID_INPUT');
    if (['assign_role', 'set_architecture'].includes(args.action) && !Number.isSafeInteger(args.expectedRevision)) bad('INVALID_INPUT');
    if (tool === 'team_task' && args.status !== undefined && !['pending','in_progress','blocked','completed','cancelled'].includes(args.status)) bad('INVALID_INPUT');
    return panelResult(options, tool, args, await collab.perform(tool, args, { agent }));
  }
  return {
    path: '/api/dsh-collab/panel', methods: ['POST'], requestBody: 'buffered',
    async fetch(request) {
      const fail = (code, status = 400) => response({ ok: false, code }, status);
      if (request.method !== 'POST' || request.headers.get('x-dsh-collab') !== '1' ||
          !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') || '')) return fail('INVALID_INPUT');
      if (Number(request.headers.get('content-length')) > 131072) return fail('INVALID_INPUT', 413);
      let body;
      try {
        const raw = await request.text();
        if (Buffer.byteLength(raw) > 131072) return fail('INVALID_INPUT', 413);
        body = JSON.parse(raw);
      } catch { return fail('INVALID_INPUT'); }
      try { return response({ ok: true, value: await dispatch(body, request.signal) }); }
      catch (error) {
        // Never echo profile values, OS paths, raw state, or editor diagnostics.
        const code = /^[A-Z][A-Z0-9_]{1,63}$/.test(error?.code) ? error.code : 'SAVE_FAILED';
        return fail(code, ['STALE_TEAM', 'REVISION_CONFLICT'].includes(code) ? 409 : 400);
      }
    }
  };
}
