import { access, lstat, mkdir, opendir, readdir, realpath, stat, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { CollabError, TeamStore, requireIdleWorkspace } from './store.js';
import { directoryActions } from './directories.js';
import { wakeKinds } from './dispatcher.js';

const idPattern = /^[a-zA-Z0-9._-]{1,80}$/;
const wizardDir = /^team-[0-9a-f-]{36}$/;
const defaultRoot = () => path.join(os.homedir(), '.dsh-collab', 'teams');
const knownDirectory = root => path.join(root, '.known-teams');
const fail = (code, message) => { throw new CollabError(code, message); };
const coordinates = config => Boolean(config.teamDir || config.teamId);
function directory(value) {
  if (typeof value !== 'string' || !value.trim() || !path.isAbsolute(value.trim()) || value.includes('\0')) {
    fail('INVALID_INPUT', 'teamDir must be an absolute directory path.');
  }
  return path.resolve(value.trim());
}
function name(value) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > 80) fail('INVALID_INPUT', 'displayName must be text up to 80 characters.');
  return value.trim();
}
async function exists(file) {
  try { await lstat(file); return true; } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}

// Discovery is a local convenience, never authorization to join. Use one small
// atomic record per path so independent Hosts cannot overwrite each other's list.
// A failed index write must not turn a successful profile save into a failure.
export async function rememberLocalTeam(teamDir, { root = defaultRoot(), teamId } = {}) {
  let temporary;
  try {
    const store = await TeamStore.openExisting(directory(teamDir));
    if (teamId !== undefined && store.teamId !== teamId) return;
    const target = await realpath(store.dir);
    const dir = knownDirectory(directory(root));
    const key = createHash('sha256').update(process.platform === 'win32' ? target.toLowerCase() : target).digest('hex');
    await mkdir(dir, { recursive: true });
    temporary = path.join(dir, `${key}.${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify({ teamDir: target }), { flag: 'wx', mode: 0o600 });
    await rename(temporary, path.join(dir, `${key}.json`));
  } catch {} finally {
    if (temporary) await rm(temporary, { force: true }).catch(() => {});
  }
}

// Resolve existing ancestors first, including junctions, before creating even
// a single directory inside a potentially unrelated project.
async function canonical(candidate) {
  const rest = [];
  while (!await exists(candidate)) {
    const parent = path.dirname(candidate);
    if (parent === candidate) fail('ENOENT', 'Directory root is unavailable.');
    rest.unshift(path.basename(candidate));
    candidate = parent;
  }
  return path.join(await realpath(candidate), ...rest);
}
function separate(a, b) {
  const inside = (x, y) => {
    const rel = path.relative(x, y);
    return rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
  };
  if (inside(a, b) || inside(b, a)) fail('DIRECTORY_OVERLAP', 'Choose independent data and project folders.');
}
async function project(value) {
  try {
    const dir = await realpath(directory(value));
    if ((await stat(dir)).isDirectory()) { await access(dir, constants.R_OK); return dir; }
  } catch {}
  fail('WORKDIR_INVALID', 'Choose an existing accessible project folder.');
}

// root is deliberately independent of DSH_HOME: sibling instances on this user
// account discover the same teams without modifying their individual profiles.
export function createSetup({ ctx, config = {}, collab, root = defaultRoot(), fromEnv = false }) {
  config = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
  root = directory(root);
  const defaultDir = path.join(root, `team-${randomUUID()}`);
  const defaultWorkDir = path.join(path.dirname(root), 'workspaces', path.basename(defaultDir));
  const effectiveTeamId = config.teamId === undefined && config.teamDir ? 'default' : config.teamId;
  let busy = false;
  let saved = false;
  function editor() {
    try { return ctx.get('configEditor'); } catch { return undefined; }
  }
  const canSave = () => !fromEnv && ctx.fiber?.entry !== undefined && typeof editor()?.edit === 'function';
  function service(key) { try { return ctx.get(key); } catch { return undefined; } }
  const enrollmentScope = { teamDir: config.teamDir || '', teamId: effectiveTeamId || '', instanceId: config.instanceId || '' };
  const enrollmentKey = c => JSON.stringify([c.enrolledSessionIds, c.enrollmentScope, c.dispatcherMainAgentId,
    c.dispatcherModelProvider, c.dispatcherModel, c.dispatcherWakeOn, c.dispatcherAfterRevision]);
  const enrollmentBaseline = enrollmentKey(config);
  const triageAllowed = Boolean(wakeKinds(config)?.has('triage'));
  const clean = value => typeof value === 'string' ? value.trim() : '';
  const sessionId = clean(config.dispatcherMainAgentId), provider = clean(config.dispatcherModelProvider), model = clean(config.dispatcherModel);
  const triage = sessionId && provider && model ? { sessionId, provider, model } : null;
  const noTriage = { dispatcherMainAgentId: '', dispatcherModelProvider: '', dispatcherModel: '', dispatcherAfterRevision: 0 };
  // Project only public IDs and labels. No provider settings, credentials or model calls.
  function choices(rows) {
    return rows.filter(row => row?.id && clean(row.id) === row.id && row.id.length <= 512)
      .map(row => ({ id: row.id, name: clean(row.name).slice(0, 160) || row.id }));
  }
  function providers() {
    const llm = service('llm');
    if (triageAllowed && llm?.stream && llm.listModels) try { return choices(llm.listProviders()); } catch {}
    return [];
  }
  async function models(id) {
    if (!providers().some(row => row.id === id)) fail('MODEL_UNAVAILABLE', 'Select a registered provider.');
    // A stalled catalog must not hold the setup save gate indefinitely.
    let timer;
    try {
      const timeout = new Promise((_, reject) => { timer = setTimeout(reject, 8000); });
      return choices(await Promise.race([service('llm').listModels(id), timeout]));
    }
    catch { fail('MODEL_UNAVAILABLE', 'Cannot read the provider catalog.'); }
    finally { clearTimeout(timer); }
  }
  function enrolledIds() {
    if (Array.isArray(collab?.enrolledSessionIds)) return [...collab.enrolledSessionIds];
    if (!config.enrollmentScope || Object.keys(enrollmentScope).some(key => config.enrollmentScope[key] !== enrollmentScope[key])) return [];
    return Array.isArray(config.enrolledSessionIds) ? [...config.enrolledSessionIds] : [];
  }
  const userSession = header => header && !['subagent', 'side'].includes(header.origin) && !(header.delegationDepth > 0);
  // DSH keeps archived sessions in both the live registry and workspace membership.
  const archive = () => new Set(service('workspaceRegistry')?.archivedSessionIds);
  async function sessionChoices({ validateIds, knownTitleIds, localTitlesOnly } = {}) {
    const rows = new Map();
    const hidden = archive();
    // A client hint can only skip title work, never add or admit a candidate.
    const titled = new Set(Array.isArray(knownTitleIds) ? knownTitleIds.slice(0, 500) : []);
    let partial = false;
    try {
      for (const agent of (service('agents')?.list?.() || [])) {
        if (!userSession(agent.session?.header)) continue;
        const id = agent.id;
        if (typeof id !== 'string' || !id || id.length > 160 || id.trim() !== id || hidden.has(id)) continue;
        const row = { id, live: true };
        if (!validateIds) try {
          const title = service('sessionTitle')?.get?.(agent.session)?.title;
          if (typeof title === 'string') row.conversationName = title;
        } catch { partial = true; }
        rows.set(id, row);
      }
    } catch { partial = true; }
    // A save only validates new IDs. Live user sessions have already passed
    // the same eligibility checks; only offline choices need the full catalog.
    if (validateIds?.every(id => rows.has(id))) return new Set(rows.keys());
    const query = service('sessionQuery');
    try {
      if (!query?.listSessions) partial = true;
      const records = await query?.listSessions?.(AbortSignal.timeout(1800));
      for (const record of records || []) {
        if (!userSession(record.header) || (!record.live && (!record.persisted || record.formatStatus === 'migration-required'))) continue;
        const id = record.header.id;
        if (typeof id === 'string' && id && id.length <= 160 && id.trim() === id && !hidden.has(id) && !rows.has(id)) rows.set(id, { id, live: Boolean(record.live) });
      }
    } catch { partial = true; }
    // Saving revalidates identity only; don't read every conversation title twice.
    if (validateIds) return new Set(rows.keys());
    // A ready DSH sidebar already has title projections. Folding cold logs is
    // reserved for explicit reloads and clients without a usable snapshot.
    const ids = localTitlesOnly === true ? [] : [...rows.keys()].filter(id => !rows.get(id).conversationName && !titled.has(id));
    const deadline = ids.length ? AbortSignal.timeout(5000) : null;
    for (let start = 0; start < ids.length; start += 50) {
      try {
        if (deadline.aborted || !query?.readTitleSnapshots) { partial = true; break; }
        const results = await query.readTitleSnapshots(ids.slice(start, start + 50), deadline);
        for (const row of results || []) {
          if (row.status !== 'fulfilled') { partial = true; continue; }
          if (rows.has(row.sessionId) && typeof row.value?.title?.title === 'string') rows.get(row.sessionId).conversationName = row.value.title.title;
        }
      } catch { partial = true; }
    }
    try {
      for (const workspace of service('workspaceRegistry')?.list?.() || []) {
        for (const id of workspace.sessionIds || []) if (rows.has(id)) rows.get(id).projectName = workspace.title || '';
      }
    } catch { partial = true; }
    const savedIds = enrolledIds();
    for (const id of savedIds) if (!rows.has(id)) rows.set(id, { id, live: false, unavailable: true });
    // Titles may take seconds. Recheck before returning even the fallback rows.
    const archived = archive();
    for (const id of archived) rows.delete(id);
    return { sessions: [...rows.values()].sort((a, b) => (a.conversationName || a.id).localeCompare(b.conversationName || b.id)),
      enrolledSessionIds: savedIds, archivedEnrolledSessionIds: savedIds.filter(id => archived.has(id)),
      providers: providers(), ...(partial ? { partial: true } : {}) };
  }
  async function localTeams() {
    const teams = [];
    const seen = new Set();
    async function add(teamDir) {
      if (teams.length >= 20) return;
      try {
        const target = await realpath(directory(teamDir));
        const key = process.platform === 'win32' ? target.toLowerCase() : target;
        if (seen.has(key)) return;
        seen.add(key);
        const store = await TeamStore.openExisting(target);
        const { teamName } = await store.read({ existingOnly: true });
        teams.push({ teamDir: target, teamId: store.teamId, ...(teamName ? { teamName } : {}) });
      } catch {}
    }
    async function scan(dir, visit) {
      try {
        let scanned = 0;
        for await (const item of await opendir(dir)) {
          if (++scanned > 100 || teams.length >= 20) break;
          await visit(item);
        }
      } catch {} // Missing or unreadable discovery hints never prevent manual join.
    }
    await scan(root, async item => {
      if (item.isDirectory() && !item.name.startsWith('.')) await add(path.join(root, item.name));
    });
    await scan(knownDirectory(root), async item => {
      if (!item.isFile() || !/^[a-f0-9]{64}\.json$/.test(item.name)) return;
      try {
        const file = path.join(knownDirectory(root), item.name);
        if ((await lstat(file)).size > 4096) return;
        await add(JSON.parse(await readFile(file, 'utf8')).teamDir);
      } catch {}
    });
    return teams;
  }
  async function status() {
    const folders = directoryActions(ctx);
    const configured = Boolean(collab?.configured ?? (config.teamDir && effectiveTeamId && idPattern.test(config.instanceId || '')));
    const result = { configured, writable: canSave(), fromEnv: Boolean(fromEnv), defaultDir, defaultWorkDir,
      canPick: folders.canPick, canOpen: folders.canOpen, localTeams: coordinates(config) || fromEnv ? [] : await localTeams(),
      enrolledSessionIds: enrolledIds(), triage, triageAllowed, triageNewOnly: true };
    for (const key of ['instanceId', 'teamId', 'teamDir', 'displayName']) if (typeof config[key] === 'string') result[key] = config[key];
    if (coordinates(config)) {
      if (typeof effectiveTeamId === 'string') result.teamId = effectiveTeamId;
      try {
        const store = collab?.store instanceof TeamStore && collab.store.teamId === effectiveTeamId && collab.store.dir === config.teamDir
          ? collab.store : new TeamStore(config.teamDir, effectiveTeamId);
        const state = await store.read({ existingOnly: true, readOnly: true });
        result.workDir = state.workDir ?? store.dir;
        result.legacyWorkDir = !state.workDir;
        result.teamName = state.teamName || '';
        result.defaultLocation = path.dirname(store.dir) === root && wizardDir.test(path.basename(store.dir));
        await access(store.dir, constants.W_OK);
      } catch (error) {
        result.issue = { code: error.code || 'SETUP_FAILED' };
        if (error.code === 'TEAM_MOVED') result.movedTo = error.details.to;
        if (error.code === 'MIGRATION_PENDING') result.pendingTo = error.details.to;
      }
    }
    return result;
  }
  async function persist(patch, compareEnrollment = false, validate) {
    await editor().edit(ctx.fiber.entry, current => {
      // The editor may observe a newer profile than this Host incarnation.
      if (['teamDir', 'teamId', 'instanceId'].some(key => (current[key] ?? '') !== (config[key] ?? ''))) {
        fail('SETUP_BUSY', 'Connection configuration changed. Reload the setup panel before retrying.');
      }
      if (compareEnrollment && enrollmentKey(current) !== enrollmentBaseline) {
        fail('SETUP_BUSY', 'Session selection changed. Reload the setup panel before retrying.');
      }
      validate?.();
      return { ...current, ...patch };
    });
    saved = true;
    return { saved: true };
  }
  async function manageFolders(body) {
    if (!config.teamDir || !effectiveTeamId || !config.instanceId || body.teamId !== effectiveTeamId || body.instanceId !== config.instanceId) fail('STALE_TEAM', 'Confirm the current team first.');
    const store = new TeamStore(config.teamDir, effectiveTeamId);
    if (body.action === 'set_workdir') {
      const workDir = await project(body.workDir);
      separate(await realpath(store.dir), workDir);
      await store.updateSnapshot(async state => {
        if (!await exists(store.statePath) || (state.workDir ?? store.dir) !== body.previousWorkDir) fail('STALE_TEAM', 'Project binding changed.');
        if (state.workDir === workDir) return { changed: false };
        requireIdleWorkspace(state);
        state.workDir = workDir;
        return { changed: true };
      });
      return { updated: true, workDir };
    }
    const to = directory(body.teamDir);
    let target;
    if (body.action === 'follow_move') {
      target = await store.confirmMove(to);
    } else {
      const resume = body.action === 'resume_move' || body.action === 'cancel_move';
      if (resume) {
        const current = await status();
        if (current.pendingTo !== to) fail('MIGRATION_CHECK_FAILED', 'Pending destination changed.');
      }
      const dest = await canonical(to);
      const source = await realpath(store.dir);
      separate(source, dest);
      if (resume && dest !== to) fail('MIGRATION_CHECK_FAILED', 'Destination directory changed.');
      if (await exists(to) && (!(await lstat(to)).isDirectory() || (!resume && (await readdir(to)).length))) fail('TEAM_EXISTS', 'Choose a new or empty data directory.');
      if (body.action === 'cancel_move') {
        if (!await exists(dest)) fail('ROLLBACK_UNSAFE', 'Cannot verify an unavailable destination.');
        await store.cancelPending(dest);
        return { restored: true, teamDir: store.dir };
      }
      target = await store.relocate(dest, resume, async workDir => separate(await canonical(workDir), dest));
    }
    await access(target.dir, constants.W_OK);
    // No session auto-admission: rebind only a currently valid local selection.
    const result = await persist({ teamDir: target.dir, enrolledSessionIds: enrolledIds(), enrollmentScope: { ...enrollmentScope, teamDir: target.dir } }, true);
    await rememberLocalTeam(target.dir, { root });
    return { ...result, teamDir: target.dir };
  }
  return async (body = {}, signal) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('INVALID_INPUT', 'Setup request must be an object.');
    if (body.action === 'status') return status();
    if (body.action === 'pick_directory') return directoryActions(ctx).pick(signal ?? AbortSignal.timeout(120000));
    if (body.action === 'open_directory') return directoryActions(ctx).open(config.teamDir);
    if (body.action === 'list_sessions') return sessionChoices({ knownTitleIds: body.knownTitleIds, localTitlesOnly: body.localTitlesOnly });
    if (body.action === 'list_models') return { models: await models(body.provider) };
    if (body.action === 'set_sessions') {
      if (fromEnv) fail('ENV_CONFIG_READ_ONLY', 'This connection is supplied by environment variables.');
      if (!canSave()) fail('CONFIG_UNAVAILABLE', 'Configuration cannot be saved in this profile.');
      if (!coordinates(config) || collab?.configured === false) fail('NOT_CONFIGURED', 'This instance is not connected.');
      if (busy || saved) fail('SETUP_BUSY', 'Setup is saving or awaiting Host reload. Reload the setup panel.');
      if (!Array.isArray(body.sessionIds) || body.sessionIds.length > 200 || body.sessionIds.some(id => typeof id !== 'string' || id.length < 1 || id.length > 160)) fail('INVALID_INPUT', 'Choose valid sessions.');
      busy = true;
      try {
        const ids = [...new Set(body.sessionIds)];
        const previous = new Set(enrolledIds());
        const added = ids.filter(id => !previous.has(id));
        if (added.length) {
          const allowed = await sessionChoices({ validateIds: added });
          if (added.some(id => !allowed.has(id))) fail('NO_SESSION', 'Choose a session listed by this Host.');
        }
        const patch = { enrolledSessionIds: ids, enrollmentScope };
        // Removing the recipient revokes the route even for older clients. Never
        // reactivate a dormant listener through an unrelated membership edit.
        if (body.triage === null || (body.triage === undefined && sessionId && (!previous.has(sessionId) || !ids.includes(sessionId)))) {
          Object.assign(patch, noTriage);
        } else if (body.triage !== undefined) {
          const choice = body.triage;
          if (!triageAllowed || !ids.includes(choice.sessionId) || !clean(choice.model)) fail('INVALID_INPUT', 'Choose an enrolled session and model.');
          if (!(await models(choice.provider)).some(row => row.id === choice.model)) fail('MODEL_UNAVAILABLE', 'Choose a listed model.');
          Object.assign(patch, { dispatcherMainAgentId: choice.sessionId, dispatcherModelProvider: choice.provider, dispatcherModel: choice.model });
        }
        // Recheck after any slow session/model lookups, before saving a stale team.
        const snapshot = await collab?.store?.read({ existingOnly: true });
        // Persist the consent boundary with the route, not in a separate shared
        // write. An ordinary restart must still process subsequent offline posts.
        if (body.triage && (body.triage.sessionId !== sessionId || body.triage.provider !== provider || body.triage.model !== model || !previous.has(sessionId))) {
          if (!Number.isSafeInteger(snapshot?.revision)) fail('NOT_CONFIGURED', 'Cannot establish the start of public triage.');
          patch.dispatcherAfterRevision = snapshot.revision;
        }
        const result = await persist(patch, true, () => {
          // Existing archived selections may be retained or revoked, never newly admitted.
          const archived = archive();
          if (ids.some(id => !previous.has(id) && archived.has(id)) || archived.has(body.triage?.sessionId)) {
            fail('NO_SESSION', 'Archived sessions cannot be selected. Reload the session list.');
          }
        });
        await collab.setEnrollment(ids);
        return { ...result, enrolledSessionIds: ids };
      } finally { busy = false; }
    }
    const managing = ['migrate','follow_move','resume_move','cancel_move','set_workdir'].includes(body.action);
    if (!managing && !['create', 'join', 'disconnect'].includes(body.action)) fail('INVALID_INPUT', 'Unknown setup action.');
    if (fromEnv) fail('ENV_CONFIG_READ_ONLY', 'This connection is supplied by environment variables. Change the launch environment to disconnect or reconfigure it.');
    if (!canSave()) fail('CONFIG_UNAVAILABLE', 'Configuration cannot be saved in this profile.');
    if (busy || saved) fail('SETUP_BUSY', 'Setup is saving or awaiting Host reload. Reload the setup panel.');
    busy = true;
    try {
      if (managing) return await manageFolders(body);
      if (body.action === 'disconnect') {
        if (!coordinates(config)) fail('NOT_CONFIGURED', 'This instance is not connected.');
        if (body.instanceId !== config.instanceId || body.teamId !== effectiveTeamId) fail('CONFIRMATION_REQUIRED', 'Confirm the current instanceId and teamId before disconnecting.');
        const result = await persist({ teamDir: '', teamId: '', instanceId: config.instanceId || '', enrolledSessionIds: [], ...(sessionId ? noTriage : {}), enrollmentScope: { teamDir: '', teamId: '', instanceId: config.instanceId || '' } }, true);
        try { await collab?.setEnrollment?.([], { disconnect: true }); }
        catch (error) { if (!['TEAM_MOVED','MIGRATION_PENDING'].includes(error.code)) throw error; }
        return result;
      }
      if (coordinates(config)) fail('ALREADY_CONFIGURED', 'Disconnect the current connection before joining or creating another team.');
      const displayName = name(body.displayName);
      const instanceId = typeof config.instanceId === 'string' && idPattern.test(config.instanceId) ? config.instanceId : `instance-${randomUUID()}`;
      let store;
      if (body.action === 'join') {
        store = await TeamStore.openExisting(directory(body.teamDir));
        await access(store.dir, constants.W_OK);
      } else {
        const teamDir = body.teamDir === undefined || body.teamDir === '' ? defaultDir : directory(body.teamDir);
        if (await exists(teamDir)) {
          if (!(await lstat(teamDir)).isDirectory() || (await readdir(teamDir)).length) fail('TEAM_EXISTS', 'Create requires a new or empty directory. Existing team data was left untouched.');
        }
        const teamName = name(body.teamName);
        const useDefault = body.workDir === undefined || body.workDir === '';
        const workDir = useDefault ? await canonical(defaultWorkDir) : await project(body.workDir);
        separate(await canonical(teamDir), workDir);
        await mkdir(teamDir, { recursive: true });
        if (useDefault) {
          await mkdir(path.dirname(workDir), { recursive: true });
          await mkdir(workDir);
        }
        separate(await realpath(teamDir), await realpath(workDir));
        store = new TeamStore(teamDir, `team-${randomUUID()}`);
        await store.updateSnapshot(async state => {
          // Recheck while holding the TeamStore lock. Never overwrite a team
          // created concurrently, even if its ID happens to match ours.
          if (await exists(store.statePath)) fail('TEAM_EXISTS', 'A team already exists here. Join it instead.');
          if ((await readdir(teamDir)).some(item => item !== '.state-write-lock')) fail('TEAM_EXISTS', 'The directory is no longer empty. Existing data was left untouched.');
          state.workDir = workDir;
          if (teamName) state.teamName = teamName;
          return { changed: true };
        });
      }
      const result = await persist({ teamDir: store.dir, teamId: store.teamId, instanceId, displayName, enrolledSessionIds: [],
        enrollmentScope: { teamDir: store.dir, teamId: store.teamId, instanceId } }, true);
      await rememberLocalTeam(store.dir, { root });
      return result;
    } catch (error) {
      if (!error.code) error.code = 'SETUP_FAILED';
      throw error;
    } finally { busy = false; }
  };
}
