import { randomUUID } from 'node:crypto';
import { CollabError } from './store.js';
import { createSetup } from './setup.js';

// DSH Connection exact routes are authenticated and owner-only. No shell,
// session creation, arbitrary tool execution or lock overrides via this route.
const actions = new Map([
  ['team_find', ['list', 'profile', 'set_profile', 'architecture', 'set_architecture', 'assign_role']],
  ['team_task', ['list', 'get', 'create', 'update', 'complete', 'reopen']],
  ['team_talk', ['threads', 'read', 'start', 'brainstorm', 'reply', 'mark_read']],
  ['team_workspace', ['list', 'status']]
]);
const readOnly = new Set(['list', 'profile', 'architecture', 'get', 'threads', 'read', 'status']);
const object = x => x && typeof x === 'object' && !Array.isArray(x);
const bad = code => { throw new CollabError(code, code); };
const response = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });

// Narrow invalidation only when the retained transaction tail *proves* which
// lists changed. Never infer missing commits from just the newest event.
const listForEvent = new Map([
  ...['create','claim','update','complete','reopen'].map(op => [`task.${op}`, 'team_task']),
  ...['start','brainstorm','reply','send','close'].map(op => [`talk.${op}`, 'team_talk']),
  ...['acquire','renew','release'].map(op => [`workspace.${op}`, 'team_workspace'])
]);
function changedLists(state, previous) {
  if (!previous) return null;
  const count = state.revision - previous.revision;
  const events = state.events;
  if (count < 0 || count > events.length) return null;
  const start = events.length - count;
  if (previous.revision && (!previous.eventId || events[start - 1]?.eventId !== previous.eventId)) return null;
  const tools = new Set();
  for (let i = start; i < events.length; i++) {
    const event = events[i];
    const tool = listForEvent.get(event.type);
    if (!tool || event.revision !== state.revision - (events.length - 1 - i)) return null;
    tools.add(tool);
  }
  return tools;
}

// Reuse the dispatcher's validated snapshots. No extra file watcher, server,
// session events or message history in memory. These are invalidation hints,
// never a substitute for an authorized read of the current team.
export function createPanelChanges() {
  const waiting = new Set();
  const tokens = new Map([...actions.keys()].map(tool => [tool, 0]));
  let previous, disposed = false;
  function invalidate(only) {
    for (const [tool, value] of tokens) if (!only || tool === only) tokens.set(tool, value + 1);
    for (const entry of waiting) if (!only || entry.tool === only) entry.finish();
  }
  function observe(state) {
    // Presence and read markers can change without a transaction revision.
    // Cursor-only commits must not cause another round of panel reads.
    const members = Object.values(state.members);
    const roster = JSON.stringify(members.map(m => [m.memberId,m.enrolled,m.displayName,m.projectName,m.conversationName]));
    const presence = JSON.stringify(members.map(m => [m.online,m.activity,m.lastSeenAt,m.presenceTtlSeconds]));
    const markers = JSON.stringify(state.threads.map(row => row.readThrough));
    const tools = changedLists(state, previous);
    // Roster / policy edits can affect labels and controls on every page.
    if (!tools || previous.roster !== roster) invalidate();
    else {
      if (previous.presence !== presence) tools.add('team_find');
      if (previous.markers !== markers) tools.add('team_talk');
      for (const tool of tools) invalidate(tool);
    }
    previous = { revision: state.revision, eventId: state.events.at(-1)?.eventId, roster, presence, markers };
  }
  async function wait(tool, after, signal) {
    if (disposed) bad('STALE_TEAM');
    if (signal.aborted) bad('CANCELLED');
    if (after !== undefined && (!Number.isSafeInteger(after) || after < 0)) bad('INVALID_INPUT');
    if (after === tokens.get(tool)) {
      // Leave room for foreground requests on HTTP/1.1. Overflow readers
      // receive a normal snapshot without a token and use legacy polling.
      if (waiting.size >= 3) return;
      await new Promise(resolve => {
        const entry = { tool, finish() {
          clearTimeout(timer);
          signal.removeEventListener('abort', entry.finish);
          waiting.delete(entry);
          resolve();
        } };
        // Expired leases disappear on a clock boundary even without a write.
        const timer = setTimeout(entry.finish, tool === 'team_workspace' ? 5000 : 15000);
        timer.unref?.();
        waiting.add(entry);
        signal.addEventListener('abort', entry.finish, { once: true });
      });
      if (disposed) bad('STALE_TEAM');
      if (signal.aborted) bad('CANCELLED');
    }
    // Sample BEFORE reading the page. A change during the read must cause
    // the next request to return immediately, not park on a newer token.
    return tokens.get(tool);
  }
  return { observe, invalidate, wait, dispose() { disposed = true; invalidate(); } };
}

// These hints are local to the owner response. Never attach them to a shared
// record, tool result or edit payload (a native title can contain private text).
async function panelLabels({ ctx, agents, collab }, cards, knownTitleIds) {
  const local = cards.filter(m => m?.instanceId === collab.identity.instanceId);
  const ids = new Set(local.map(m => m.agentId));
  if (!ids.size) return;
  // Hints only skip optional cold reads. They cannot add a session to this
  // response, supply a title or influence enrollment or shared data.
  const known = new Set(Array.isArray(knownTitleIds) ? knownTitleIds.slice(0, 200) : []);
  for (const m of local) if (m.conversationName) known.add(m.agentId);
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
    if (!titles.get(id) && !known.has(id)) missing.push(id);
  }
  if (missing.length) try {
    const results = await service('sessionQuery')?.readTitleSnapshots(missing, AbortSignal.timeout(1800));
    for (const row of results || []) if (row.status === 'fulfilled' && missing.includes(row.sessionId)) {
      titles.set(row.sessionId, clean(row.value.title?.title, 200));
    }
  } catch {}
  for (const m of local) {
    if (projects.get(m.agentId)) m.localProject = projects.get(m.agentId);
    if (titles.get(m.agentId)) m.localConversation = titles.get(m.agentId);
  }
}

// A visible task or post can refer to someone beyond the loaded roster page.
async function panelResult(options, tool, args, result, members, knownTitleIds) {
  if (tool === 'team_find' && ['list', 'profile'].includes(args.action)) {
    await panelLabels(options, [...(result.members || []), result.self, result.member], knownTitleIds);
  } else if (members) {
    const ids = new Set();
    for (const task of result.tasks || (tool === 'team_task' ? [result] : [])) {
      if (task.ownerAgentId && task.ownerInstanceId) ids.add(`${task.ownerInstanceId}:${task.ownerAgentId}`);
    }
    for (const m of result.messages || []) {
      ids.add(m.senderId);
      if (m.to) ids.add(m.to);
    }
    for (const lock of result.locks || []) ids.add(lock.owner);
    if (ids.size) {
      const labels = [];
      for (const id of ids) if (Object.hasOwn(members, id) && members[id].enrolled === true) {
        const { memberId, instanceId, agentId, displayName, projectName, conversationName } = members[id];
        labels.push({ memberId, instanceId, agentId, displayName, projectName, conversationName });
      }
      await panelLabels(options, labels, knownTitleIds);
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
    if (body.afterChange !== undefined && body.action !== 'perform') bad('INVALID_INPUT');
    if (body.action === 'status') return { ...await setup({ action: 'status' }), generation };
    // A profile may have changed teams while this browser tab was open.
    if (body.generation !== generation) bad('STALE_TEAM');
    if (['create', 'join', 'disconnect', 'pick_directory', 'open_directory', 'migrate', 'follow_move', 'resume_move', 'cancel_move', 'set_workdir'].includes(body.action)) {
      const { action, teamDir, displayName, instanceId, teamId, teamName, workDir, previousWorkDir } = body;
      return setup({ action, teamDir, displayName, instanceId, teamId, teamName, workDir, previousWorkDir }, signal);
    }
    if (body.action === 'list_sessions') return setup({ action: 'list_sessions', knownTitleIds: body.knownTitleIds, localTitlesOnly: body.localTitlesOnly });
    if (body.action === 'list_models') return setup({ action: 'list_models', provider: body.provider });
    if (body.action === 'set_sessions') {
      if (!Array.isArray(body.sessionIds)) bad('INVALID_INPUT');
      await options.initialize?.();
      return setup({ action: 'set_sessions', sessionIds: body.sessionIds, triage: body.triage });
    }
    const { tool, args, sessionId } = body;
    if (body.action === 'edit_member' && object(args)) return collab.editMember(args);
    if (body.action !== 'perform' || !object(args) || !actions.get(tool)?.includes(args.action)) bad('INVALID_INPUT');
    if (typeof sessionId !== 'string' || !sessionId || sessionId.length > 160) bad('NO_SESSION');
    const list = args.action === 'list' || args.action === 'threads';
    if (body.afterChange !== undefined && (!list || !options.changes)) bad('INVALID_INPUT');
    const agent = agents?.get?.(sessionId);
    if (!agent || agent.id !== sessionId) bad('NO_SESSION');
    let changeToken;
    if (list && options.changes) {
      if (!collab.isEnrolled(sessionId)) bad('NOT_ENROLLED');
      changeToken = await options.changes.wait(tool, body.afterChange, signal);
      if (agents.get(sessionId) !== agent) bad('NO_SESSION');
      if (!collab.isEnrolled(sessionId)) bad('NOT_ENROLLED');
    }
    if (collab.isEnrolled(sessionId)) await options.initialize?.();
    if (!readOnly.has(args.action) && (typeof args.operationId !== 'string' || !args.operationId.trim())) bad('INVALID_INPUT');
    if (['assign_role', 'set_architecture'].includes(args.action) && !Number.isSafeInteger(args.expectedRevision)) bad('INVALID_INPUT');
    if (tool === 'team_task' && args.status !== undefined && !['pending','in_progress','blocked','completed','cancelled'].includes(args.status)) bad('INVALID_INPUT');
    // Keep names consistent with the page without reopening the shared file.
    let members;
    const result = await collab.perform(tool, args, { agent, panel: true, onRoster: rows => { members = rows; } });
    if (changeToken !== undefined) result.changeToken = changeToken;
    return panelResult(options, tool, args, result, members, body.knownTitleIds);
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
