import { mkdir, open, readFile, rename, rm, readdir, statfs, lstat } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { validSignal } from './signals.js';

const FORMAT = 1;
// Fail closed even on older Hosts: a retired store is not a format-1 team.
const MOVE = 'dsh-collab/move-1';
const moveId = value => typeof value === 'string' && /^[0-9a-f-]{36}$/.test(value);
const absolute = value => typeof value === 'string' && !value.includes('\0') && path.isAbsolute(value);
const checkFailed = () => new CollabError('MIGRATION_CHECK_FAILED', 'Cannot verify the team move. Check both directories before retrying.');
export function requireIdleWorkspace(state) {
  if (state.locks.some(lock => lock.leaseUntil > Date.now())) throw new CollabError('ACTIVE_LEASES', 'Release active workspace leases first.');
}
const MAX_EVENTS = 2000;
const MAX_TASKS = 1000;
const MAX_THREADS = 200;
const MAX_MESSAGES_PER_THREAD = 200;
const MAX_MESSAGES_TOTAL = 5000;
export const MAX_LIST_ITEMS = 20;
export const LIST_LENGTHS = Object.freeze({ blockedBy: 250, writeScopes: 260, capabilities: 80, participants: 250, mentions: 300 });
// Format 1 used to derive recipients from the entire 4,000-character message plus a direct target.
const MAX_LEGACY_MENTIONS = 4001;
const validList = (items, field, limit = MAX_LIST_ITEMS) => Array.isArray(items) && items.length <= limit
  && items.every(value => typeof value === 'string' && value.length <= LIST_LENGTHS[field]);
const LOCK_WAIT_MS = 2_000;
const MAX_STATE_BYTES = 64 * 1024 * 1024;
const MAX_VIEW_BYTES = 8 * 1024 * 1024;

// JSON is acyclic, but legacy fields can be nested arbitrarily deeply.
function freezeView(state) {
  const pending = [state];
  while (pending.length) {
    const row = Object.freeze(pending.pop());
    for (const value of Object.values(row)) if (value && typeof value === 'object') pending.push(value);
  }
  return state;
}

export class CollabError extends Error {
  constructor(code, message, details) {
    super(message);
    this.name = 'CollabError';
    this.code = code;
    this.details = details;
  }
}

export function accessOf(state, actor) {
  return state.policies?.[actor]?.access ?? 'collaborate';
}

// Called inside the same transaction as the mutation, including on replays.
export function checkAccess(state, actor, type) {
  const access = accessOf(state, actor);
  if (access === 'collaborate' || (access === 'review' && type === 'talk.reply')) return;
  throw new CollabError('READ_ONLY', 'This member can only inspect team data' + (access === 'review' ? ' and reply to existing threads.' : '.'));
}

const emptyState = teamId => ({ format: FORMAT, teamId, revision: 0, members: {}, tasks: [], threads: [], locks: [], lockGenerations: {}, delivery: { messageCursors: {}, taskCursors: {} }, events: [] });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export function serializeState(state, maxBytes = MAX_STATE_BYTES) {
  const content = JSON.stringify(state);
  const bytes = Buffer.byteLength(content, 'utf8');
  if (bytes > maxBytes) {
    throw new CollabError('STORE_LIMIT', `Serialized team state is ${bytes} bytes; the configured safety limit is ${maxBytes} bytes. Back up the team directory and reduce retained data before retrying.`, { bytes, maxBytes });
  }
  return content;
}

export class TeamStore {
  constructor(teamDir, teamId) {
    if (typeof teamDir !== 'string' || !path.isAbsolute(teamDir)) {
      throw new CollabError('NOT_CONFIGURED', 'Configure teamDir as an absolute shared directory.');
    }
    if (!/^[a-zA-Z0-9._-]{1,80}$/.test(teamId || '')) {
      throw new CollabError('NOT_CONFIGURED', 'Configure teamId using 1–80 letters, numbers, dots, underscores, or hyphens.');
    }
    this.dir = path.resolve(teamDir);
    this.teamId = teamId;
    this.statePath = path.join(this.dir, 'state.json');
    this.lockPath = path.join(this.dir, '.state-write-lock');
  }

  // Only the setup wizard may infer the team ID, from a fully validated
  // existing store. Normal reads always require an exact team ID match.
  static async openExisting(teamDir) {
    const store = new TeamStore(teamDir, 'pending');
    const state = await store.#read(true, true);
    return new TeamStore(teamDir, state.teamId);
  }

  #view;
  // Keep only bytes that passed every validator. Never retain mutable drafts:
  // callers may edit them, including after a failed or unchanged transaction.
  #validatedBytes;
  // Large snapshots are never a resident cache. Share at most one validated,
  // frozen result only while read-only calls overlap; every caller still reads
  // its own file bytes, so a write cannot turn a new read into a stale hit.
  #largeReaders = 0;
  #largeView;

  async read({ existingOnly = false, readOnly = false } = {}) {
    return this.#read(existingOnly, false, this.statePath, false, { readOnly });
  }

  // The synchronous tool guard must never see a pending (or failed) edit.
  // Detach only its small policy table, not the entire message history.
  #publishPolicies(state) {
    this.onPolicies?.({ revision: state.revision, policies: structuredClone(state.policies) });
  }

  async #read(existingOnly, discover, file = this.statePath, allowMarker = false, { readOnly = false, draftKey } = {}) {
    if (!existingOnly) await mkdir(this.dir, { recursive: true });
    if (readOnly) this.#largeReaders += 1;
    let handle;
    try {
      handle = await open(file, 'r');
      const { size } = await handle.stat();
      if (size > MAX_STATE_BYTES) {
        throw new CollabError('STORE_LIMIT', `Team state file is ${size} bytes; the safety limit is ${MAX_STATE_BYTES} bytes. Back up the team directory and reduce retained data before retrying.`, { bytes: size, maxBytes: MAX_STATE_BYTES });
      }
      // Heartbeats, migrations and cursors need not bump revision; compare
      // exact bytes, never timestamps. A scoped transaction can share frozen
      // history, but its writable branch must always be a private deep copy.
      const bytes = size <= MAX_VIEW_BYTES || readOnly ? await handle.readFile() : null;
      if (bytes && bytes.length > MAX_STATE_BYTES) {
        throw new CollabError('STORE_LIMIT', `Team state file exceeds the safety limit of ${MAX_STATE_BYTES} bytes.`, { bytes: bytes.length, maxBytes: MAX_STATE_BYTES });
      }
      if (readOnly && bytes.length > MAX_VIEW_BYTES && this.#largeView?.bytes.equals(bytes)) {
        const { state } = this.#largeView;
        this.#publishPolicies(state);
        return state;
      }
      if ((readOnly || draftKey) && bytes && this.#view?.bytes.equals(bytes)) {
        const { state } = this.#view;
        this.#publishPolicies(state);
        return readOnly ? state : { ...state, [draftKey]: structuredClone(state[draftKey]) };
      }
      if (readOnly) this.#view = undefined;
      const state = JSON.parse(bytes ? bytes.toString('utf8') : await handle.readFile({ encoding: 'utf8' }));
      if (!state || typeof state !== 'object' || Array.isArray(state)) {
        throw new CollabError('CORRUPT_STORE', 'Team state must be a JSON object; data was left untouched.');
      }
      if (state.format === MOVE && (discover || state.teamId === this.teamId)) {
        if (!absolute(state.to) || !moveId(state.id) || !['pending', 'moved'].includes(state.phase) || (state.previousId !== undefined && !moveId(state.previousId))) throw checkFailed();
        if (allowMarker) return state;
        throw new CollabError(state.phase === 'pending' ? 'MIGRATION_PENDING' : 'TEAM_MOVED', 'Team storage moved or paused. Confirm the new folder in team settings.', { to: state.to });
      }
      if (state.format !== FORMAT || (discover ? typeof state.teamId !== 'string' || !/^[a-zA-Z0-9._-]{1,80}$/.test(state.teamId) : state.teamId !== this.teamId)) {
        throw new CollabError('INCOMPATIBLE_STORE', 'Team data version or teamId does not match; refusing to modify it.');
      }
      // Reusing validation is safe only for identical on-disk bytes. A fresh
      // parse still isolates every mutable read, even from abandoned drafts.
      if (bytes && this.#validatedBytes?.equals(bytes)) {
        if (readOnly) this.#view = { bytes: this.#validatedBytes, state: freezeView(state) };
        this.#publishPolicies(state);
        return state;
      }
      if (!Number.isSafeInteger(state.revision) || state.revision < 0 || !state.members || typeof state.members !== 'object' || Array.isArray(state.members) || !Array.isArray(state.tasks) || !Array.isArray(state.threads) || !Array.isArray(state.locks) || !Array.isArray(state.events) || (state.lockGenerations !== undefined && (!state.lockGenerations || typeof state.lockGenerations !== 'object' || Array.isArray(state.lockGenerations)))) {
        throw new CollabError('CORRUPT_STORE', 'Team state has an invalid shape; data was left untouched.');
      }
      if ((state.workDir !== undefined && !absolute(state.workDir)) || (state.moveId !== undefined && !moveId(state.moveId))
        || (state.teamName !== undefined && (typeof state.teamName !== 'string' || state.teamName.length > 80))) {
        throw new CollabError('CORRUPT_STORE', 'Invalid workspace or team metadata.');
      }
      const validTrigger = (trigger, through) => trigger && Number.isSafeInteger(trigger.revision)
        && trigger.revision > 0 && trigger.revision <= through
        && (trigger.kind === undefined || ['assignment', 'blocked'].includes(trigger.kind))
        && typeof trigger.actor === 'string' && trigger.actor.length > 0
        && typeof trigger.time === 'string' && Number.isFinite(Date.parse(trigger.time));
      const validWake = (wake, revision) => wake === undefined || (wake && typeof wake === 'object' && !Array.isArray(wake)
        && Number.isSafeInteger(wake.through) && wake.through > 0 && wake.through <= revision
        && (wake.trigger === null || validTrigger(wake.trigger, wake.through))
        && (wake.assignment === undefined || (wake.trigger?.kind === 'blocked' && wake.assignment?.kind === 'assignment'
          && validTrigger(wake.assignment, wake.trigger.revision - 1))));
      const validTask = task => task && typeof task.id === 'string' && task.id.length > 0 && Number.isSafeInteger(task.revision) && task.revision > 0
        && validWake(task.wake, task.revision)
        && typeof task.title === 'string' && task.title.length > 0 && task.title.length <= 160
        && (task.description === undefined || (typeof task.description === 'string' && task.description.length <= 5000))
        && (task.status === undefined || ['pending', 'in_progress', 'blocked', 'completed', 'cancelled'].includes(task.status))
        && (task.deliveryMode === undefined || ['append', 'interrupt'].includes(task.deliveryMode))
        && (task.ownerAgentId === undefined || typeof task.ownerAgentId === 'string')
        && (task.ownerInstanceId === undefined || typeof task.ownerInstanceId === 'string')
        && typeof task.createdBy === 'string' && task.createdBy.length > 0
        && (task.updatedBy === undefined || (typeof task.updatedBy === 'string' && task.updatedBy.length > 0))
        && typeof task.createdAt === 'string' && Number.isFinite(Date.parse(task.createdAt))
        && typeof task.updatedAt === 'string' && Number.isFinite(Date.parse(task.updatedAt))
        && (task.sequence === undefined || (Number.isSafeInteger(task.sequence) && task.sequence >= 0))
        && validList(task.blockedBy, 'blockedBy') && validList(task.writeScopes, 'writeScopes');
      const validMember = (memberId, member) => member && typeof member === 'object' && !Array.isArray(member)
        && member.memberId === memberId && typeof member.instanceId === 'string' && member.instanceId.length > 0
        && typeof member.agentId === 'string' && member.agentId.length > 0
        && member.memberId === `${member.instanceId}:${member.agentId}`
        && (member.enrolled === undefined || typeof member.enrolled === 'boolean')
         && (member.displayName === undefined || typeof member.displayName === 'string')
         && (member.projectName === undefined || (typeof member.projectName === 'string' && member.projectName.length <= 160))
         && (member.conversationName === undefined || (typeof member.conversationName === 'string' && member.conversationName.length <= 200))
         && (member.role === undefined || typeof member.role === 'string')
        && (member.introduction === undefined || typeof member.introduction === 'string')
        && (member.capabilities === undefined || validList(member.capabilities, 'capabilities'))
        && (member.lastSeenAt === undefined || (typeof member.lastSeenAt === 'string' && Number.isFinite(Date.parse(member.lastSeenAt))))
        && (member.presenceTtlSeconds === undefined || (Number.isFinite(member.presenceTtlSeconds) && member.presenceTtlSeconds > 0))
        && (member.activity === undefined || ['generating', 'idle', 'offline', 'unknown'].includes(member.activity))
        && (member.online === undefined || typeof member.online === 'boolean');
      const validMessage = message => message && typeof message.id === 'string' && message.id.length > 0
        && (message.signal === undefined || validSignal(message.signal))
        && typeof message.senderId === 'string' && message.senderId.length > 0
        && typeof message.text === 'string' && message.text.length <= 4000
        && typeof message.createdAt === 'string' && Number.isFinite(Date.parse(message.createdAt))
        && (message.sequence === undefined || (Number.isSafeInteger(message.sequence) && message.sequence >= 0))
        && (message.to === undefined || typeof message.to === 'string')
        && (message.unresolvedMentions === undefined || typeof message.unresolvedMentions === 'boolean')
        && (message.mentions === undefined || validList(message.mentions, 'mentions', MAX_LEGACY_MENTIONS));
      const validReadThrough = ({ readThrough, messages, participants }) => {
        if (readThrough === undefined) return true;
        if (!readThrough || typeof readThrough !== 'object' || Array.isArray(readThrough)) return false;
        const byId = new Map(messages.map(message => [message.id, message]));
        return Object.entries(readThrough).every(([actor, id]) => {
          const message = byId.get(id);
          return actor.includes(':') && message && message.senderId !== actor
            && (participants?.includes(actor) || message.to === actor || message.mentions?.includes(actor));
        });
      };
      const validThread = thread => thread && typeof thread.id === 'string' && thread.id.length > 0
        && typeof thread.topic === 'string' && thread.topic.length > 0 && thread.topic.length <= 240
        && (thread.kind === undefined || ['discussion', 'brainstorm'].includes(thread.kind))
        && (thread.status === undefined || ['open', 'closed'].includes(thread.status))
        && (thread.createdBy === undefined || (typeof thread.createdBy === 'string' && thread.createdBy.length > 0))
        && typeof thread.createdAt === 'string' && Number.isFinite(Date.parse(thread.createdAt))
        && (thread.updatedAt === undefined || (typeof thread.updatedAt === 'string' && Number.isFinite(Date.parse(thread.updatedAt))))
        && (thread.sequence === undefined || (Number.isSafeInteger(thread.sequence) && thread.sequence >= 0))
        && (thread.participants === undefined || validList(thread.participants, 'participants'))
        && Array.isArray(thread.messages) && thread.messages.every(validMessage) && validReadThrough(thread);
      const validLock = lock => lock && typeof lock.id === 'string' && lock.id.trim().length > 0 && typeof lock.resource === 'string' && lock.resource.length > 0
        && typeof lock.owner === 'string' && lock.owner.length > 0 && Number.isSafeInteger(lock.generation) && lock.generation >= 1
        && Number.isSafeInteger(lock.leaseUntil) && Number.isFinite(new Date(lock.leaseUntil).getTime());
      const validRole = role => role && typeof role === 'object' && !Array.isArray(role)
        && typeof role.id === 'string' && role.id.trim().length > 0 && role.id.length <= 60
        && typeof role.name === 'string' && role.name.trim().length > 0 && role.name.length <= 100
        && typeof role.goal === 'string' && role.goal.length <= 500
        && Array.isArray(role.deliverables) && role.deliverables.length <= 8
        && role.deliverables.every(value => typeof value === 'string' && value.trim().length > 0 && value.length <= 120);
      const validAssignments = ({ assignments, roles }) => {
        if (assignments === undefined) return true;
        if (!assignments || typeof assignments !== 'object' || Array.isArray(assignments)) return false;
        const ids = new Set(roles.map(role => role.id));
        return Object.entries(assignments).every(([memberId, roleId]) => Object.hasOwn(state.members, memberId) && ids.has(roleId));
      };
      const validPolicies = state.policies === undefined || (state.policies && typeof state.policies === 'object' && !Array.isArray(state.policies)
        && Object.entries(state.policies).every(([id, item]) => Object.hasOwn(state.members, id)
          && item && Number.isSafeInteger(item.revision) && item.revision > 0
          && ['collaborate', 'review', 'read'].includes(item.access)
          && (item.role === undefined || (validRole(item.role) && item.role.id === 'personal'))));
      const validArchitecture = state.architecture === undefined || (state.architecture && typeof state.architecture === 'object' && !Array.isArray(state.architecture)
        && ['software', 'game', 'blank'].includes(state.architecture.template)
        && Number.isSafeInteger(state.architecture.revision) && state.architecture.revision > 0
        && typeof state.architecture.updatedAt === 'string' && Number.isFinite(Date.parse(state.architecture.updatedAt))
        && typeof state.architecture.updatedBy === 'string' && state.architecture.updatedBy.length > 0
        && Array.isArray(state.architecture.roles) && state.architecture.roles.length <= 30 && state.architecture.roles.every(validRole)
        && new Set(state.architecture.roles.map(role => role.id)).size === state.architecture.roles.length
        && validAssignments(state.architecture));
      const validGenerationMap = map => map && typeof map === 'object' && !Array.isArray(map) && Object.values(map).every(value => Number.isSafeInteger(value) && value >= 0);
      const validCursorMap = map => map && typeof map === 'object' && !Array.isArray(map) && Object.values(map).every(value => Number.isSafeInteger(value) && value >= 0);
      const validTaskCursors = map => map && typeof map === 'object' && !Array.isArray(map) && Object.values(map).every(validCursorMap);
      const validDelivery = state.delivery === undefined || (state.delivery && typeof state.delivery === 'object' && !Array.isArray(state.delivery)
        && (state.delivery.messageCursors === undefined || validCursorMap(state.delivery.messageCursors))
        && (state.delivery.signalCursors === undefined || (validCursorMap(state.delivery.signalCursors)
          && Object.values(state.delivery.signalCursors).every(sequence => sequence <= state.revision)))
        && (state.delivery.taskCursors === undefined || validTaskCursors(state.delivery.taskCursors))
        && (state.delivery.classifierCursors === undefined || validCursorMap(state.delivery.classifierCursors)));
      if (!state.threads.every(thread => thread && typeof thread === 'object' && !Array.isArray(thread))) {
        throw new CollabError('CORRUPT_STORE', 'Team state contains malformed records; data was left untouched.');
      }
      const totalMessages = state.threads.reduce((total, thread) => total + (Array.isArray(thread.messages) ? thread.messages.length : 0), 0);
      const uniqueMessageIds = () => new Set(state.threads.flatMap(thread => thread.messages.map(message => message.id))).size === totalMessages;
      if (state.events.length > MAX_EVENTS || state.tasks.length > MAX_TASKS || state.threads.length > MAX_THREADS || totalMessages > MAX_MESSAGES_TOTAL
        || state.threads.some(thread => Array.isArray(thread.messages) && thread.messages.length > MAX_MESSAGES_PER_THREAD)
        || !Object.entries(state.members).every(([memberId, member]) => validMember(memberId, member)) || !state.tasks.every(validTask) || !state.threads.every(validThread)
        || new Set(state.tasks.map(task => task.id)).size !== state.tasks.length
        || new Set(state.threads.map(thread => thread.id)).size !== state.threads.length || !uniqueMessageIds()
        || !state.locks.every(validLock) || new Set(state.locks.map(lock => lock.id)).size !== state.locks.length
        || !state.events.every(event => event && typeof event.operationId === 'string' && typeof event.actor === 'string') || !validPolicies || !validArchitecture || !validGenerationMap(state.lockGenerations || {}) || !validDelivery) {
        throw new CollabError('CORRUPT_STORE', 'Team state contains malformed records; data was left untouched.');
      }
      // Check the actual read too: an external in-place writer could grow a
      // file after stat. The view shares this buffer, not a second large copy.
      this.#validatedBytes = bytes && bytes.length <= MAX_VIEW_BYTES ? bytes : undefined;
      this.#view = readOnly && this.#validatedBytes ? { bytes: this.#validatedBytes, state: freezeView(state) } : undefined;
      if (readOnly && bytes.length > MAX_VIEW_BYTES && this.#largeReaders > 1) {
        this.#largeView = { bytes, state: freezeView(state) };
      }
      this.#publishPolicies(state);
      return state;
    } catch (error) {
      if (error instanceof CollabError) throw error;
      if (!existingOnly && !handle && error?.code === 'ENOENT') return emptyState(this.teamId);
      if (error instanceof SyntaxError) throw new CollabError('CORRUPT_STORE', `Cannot parse ${this.statePath}; data was left untouched.`);
      throw error;
    } finally {
      if (handle) await handle.close().catch(() => {});
      if (readOnly && --this.#largeReaders === 0) this.#largeView = undefined;
    }
  }

  async #writeAtomic(destination, content, owner) {
    const temp = `${destination}.${process.pid}.${randomUUID()}.tmp`;
    const handle = await open(temp, 'wx');
    try {
      try {
        await handle.writeFile(content, 'utf8');
        await handle.sync();
      } finally {
        await handle.close();
      }
      // Recheck after the slow write/sync, as close to publication as possible.
      if (owner) await this.#checkOwner(owner);
      await rename(temp, destination);
      if (destination === this.statePath) this.#view = undefined;
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {});
      throw error;
    }
  }

  async #checkOwner(owner) {
    let current;
    try {
      current = JSON.parse(await readFile(path.join(this.lockPath, 'owner.json'), 'utf8'));
    } catch (error) {
      if (error?.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error;
    }
    if (current?.epoch !== owner.epoch) {
      throw new CollabError('STORE_LOCK_LOST', 'Cannot verify the team-store lock owner. Check the lock and re-read team state before retrying.', { lockPath: this.lockPath });
    }
  }

  async #acquire(started) {
    await mkdir(this.dir, { recursive: true });
    let retriedDelete = false;
    const owner = { pid: process.pid, epoch: randomUUID(), startedAt: new Date().toISOString() };
    while (true) {
      try {
        await mkdir(this.lockPath);
        try {
          await this.#writeAtomic(path.join(this.lockPath, 'owner.json'), JSON.stringify(owner));
          return owner;
        } catch (error) {
          await rm(this.lockPath, { recursive: true, force: true }).catch(() => {});
          throw error;
        }
      } catch (error) {
        // On Windows mkdir can report EPERM while a peer's just-removed
        // directory is still delete-pending. Retry only that mkdir once.
        if (process.platform === 'win32' && !retriedDelete && error?.code === 'EPERM'
            && error.syscall === 'mkdir' && error.path === this.lockPath && performance.now() - started < LOCK_WAIT_MS) {
          retriedDelete = true;
          await sleep(5);
          continue;
        }
        if (error?.code !== 'EEXIST') throw error;
        if (performance.now() - started >= LOCK_WAIT_MS) {
          let lockOwner;
          try {
            const candidate = JSON.parse(await readFile(path.join(this.lockPath, 'owner.json'), 'utf8'));
            if (candidate && Number.isInteger(candidate.pid) && typeof candidate.epoch === 'string' && typeof candidate.startedAt === 'string') {
              lockOwner = { pid: candidate.pid, epoch: candidate.epoch, startedAt: candidate.startedAt };
            } else lockOwner = { unavailable: 'owner record is malformed' };
          } catch (ownerError) {
            if (ownerError?.code !== 'ENOENT' && !(ownerError instanceof SyntaxError)) throw ownerError;
            lockOwner = { unavailable: ownerError?.code === 'ENOENT' ? 'owner record is not published' : 'owner record is malformed' };
          }
          throw new CollabError(
            'STORE_BUSY',
            `The team-store lock is held and will not be reclaimed automatically (${lockOwner.pid ? `PID ${lockOwner.pid}, started ${lockOwner.startedAt}` : lockOwner.unavailable}). If you verify the owning DSH process has stopped, remove ${this.lockPath} manually and retry.`,
            { lockPath: this.lockPath, owner: lockOwner }
          );
        }
        await sleep(25 + Math.floor(Math.random() * 25));
      }
    }
  }

  // One local contender per store. Hand off immediately instead of making
  // every tool, presence event and cursor commit poll the same directory.
  // The filesystem lock remains authoritative, even between queued writers.
  #writers = new Set();

  async #withLock(run) {
    const started = performance.now();
    const turn = Promise.withResolvers();
    this.#writers.add(turn);
    if (this.#writers.size > 1) {
      const timeout = setTimeout(() => {
        this.#writers.delete(turn);
        turn.reject(new CollabError('STORE_BUSY', 'Local team writes are still pending. Re-read team state before retrying.'));
      }, LOCK_WAIT_MS);
      try { await turn.promise; } finally { clearTimeout(timeout); }
    }
    try {
      return await this.#runLocked(run, started);
    } finally {
      this.#writers.delete(turn);
      this.#writers.values().next().value?.resolve();
    }
  }

  async #runLocked(run, started) {
    const owner = await this.#acquire(started);
    let succeeded = false;
    try {
      const result = await run(owner);
      succeeded = true;
      return result;
    } finally {
      try {
        await this.#checkOwner(owner);
        await rm(this.lockPath, { recursive: true, force: true });
      } catch (error) {
        // Never replace a failed mutation's original error with a cleanup error.
        if (succeeded) throw new CollabError('STORE_RELEASE_FAILED', 'The operation finished but lock release failed. Re-read state before retrying; a write may already be committed.', { lockPath: this.lockPath, cause: error.code });
      }
    }
  }

  // Never resolve a destination from a marker alone: the operator must
  // confirm that exact path. Each link also checks the receiving move ID.
  async confirmMove(to) {
    const marker = await this.#read(true, false, this.statePath, true);
    if (marker.format !== MOVE || marker.phase !== 'moved' || marker.to !== to) throw checkFailed();
    const target = new TeamStore(to, this.teamId);
    const received = await target.#read(true, false, target.statePath, true);
    if ((received.format === MOVE ? received.previousId : received.moveId) !== marker.id) throw checkFailed();
    return target;
  }

  // Rollback is safe only before publication, with both stores locked. Never
  // overwrite a published destination (it may have received new work already).
  async cancelPending(to) {
    const target = new TeamStore(to, this.teamId);
    return this.#withLock(async owner => {
      const marker = await this.#read(true, false, this.statePath, true);
      if (marker.format !== MOVE || marker.phase !== 'pending' || marker.to !== target.dir) throw checkFailed();
      return target.#withLock(async other => {
        if ((await readdir(target.dir)).some(name => name !== '.state-write-lock')) {
          throw new CollabError('ROLLBACK_UNSAFE', 'Destination is no longer empty. Resume the move instead.');
        }
        const backup = path.join(this.dir, `state.before-${marker.id}.json`);
        const state = await this.#read(true, false, backup);
        if (state.moveId !== marker.previousId) throw checkFailed();
        const original = await readFile(backup);
        if (!isDeepStrictEqual(JSON.parse(original), state)) throw checkFailed();
        await target.#checkOwner(other);
        await this.#writeAtomic(this.statePath, original, owner);
      });
    });
  }

  async relocate(to, resume, validateProject) {
    const target = new TeamStore(to, this.teamId);
    if (target.dir === this.dir) throw checkFailed();
    // Serialize with ALL mutations, including heartbeats and cursor commits.
    // A crash between the two publications leaves a resumable pending marker,
    // never two writable copies. No profile editor calls while holding locks.
    return this.#withLock(async owner => {
      const source = await this.#read(true, false, this.statePath, true);
      if (resume ? source.format !== MOVE || source.phase !== 'pending' || source.to !== target.dir : source.format === MOVE) throw checkFailed();
      const marker = resume ? source : { format: MOVE, phase: 'pending', teamId: this.teamId,
        id: randomUUID(), previousId: source.moveId, to: target.dir };
      const backup = path.join(this.dir, `state.before-${marker.id}.json`);
      const state = resume ? await this.#read(true, false, backup) : source;
      requireIdleWorkspace(state);
      if (state.moveId !== marker.previousId || !(await lstat(this.statePath)).isFile()) throw checkFailed();
      const next = { ...state, workDir: state.workDir ?? this.dir, moveId: marker.id };
      await validateProject(next.workDir);
      const content = serializeState(next);
      return target.#withLock(async other => {
        const files = (await readdir(target.dir)).filter(name => name !== '.state-write-lock');
        if (files.length) {
          if (!resume || !files.includes('state.json')) throw new CollabError('TEAM_EXISTS', 'Choose an empty destination.');
          // Publication succeeded before a crash. Do not overwrite newer work.
          const found = await target.#read(true, false, target.statePath, true);
          if ((found.format === MOVE ? found.previousId : found.moveId) !== marker.id) throw checkFailed();
        } else {
          const bytes = BigInt(Buffer.byteLength(content));
          for (const dir of resume ? [target.dir] : [target.dir, this.dir]) {
            const info = await statfs(dir, { bigint: true });
            if (info.bavail * info.bsize < bytes + 65536n) throw new CollabError('DISK_FULL', 'Insufficient free space for migration.');
          }
          // Validate staging files on the destination volume before freezing
          // the source. Staging belongs to the transaction lock and is cleaned
          // together with it. Project files and unrelated files are never read.
          const stage = path.join(target.lockPath, 'prepared.json');
          await target.#writeAtomic(stage, content, other);
          if (!isDeepStrictEqual(await target.#read(true, false, stage), next)) throw checkFailed();
          if (!resume) {
            const original = await readFile(this.statePath);
            const handle = await open(backup, 'wx', 0o600);
            try { await handle.writeFile(original); await handle.sync(); } finally { await handle.close(); }
            if (!(await readFile(backup)).equals(original) || !isDeepStrictEqual(await this.#read(true, false, backup), state)) throw checkFailed();
            await this.#writeAtomic(this.statePath, JSON.stringify(marker), owner);
          }
          await this.#checkOwner(owner);
          await target.#checkOwner(other);
          if ((await readdir(target.dir)).some(name => name !== '.state-write-lock')) throw checkFailed();
          await rename(stage, target.statePath);
          if (!isDeepStrictEqual(await target.read({ existingOnly: true }), next)) throw checkFailed();
        }
        await this.#writeAtomic(this.statePath, JSON.stringify({ ...marker, phase: 'moved' }), owner);
        return target;
      });
    });
  }

  async updateSnapshot(mutate, draftKey) {
    return this.#withLock(async owner => {
      // Only these narrow internal updates opt in. Full edits, migrations and
      // all cache misses still get a new parse. Never cache a working copy.
      const state = draftKey === 'members' || draftKey === 'delivery'
        ? await this.#read(false, false, this.statePath, false, { draftKey })
        : await this.read();
      const result = await mutate(state);
      if (!result?.changed) return { state, value: result?.value, changed: false };
      await this.#writeAtomic(this.statePath, serializeState(state), owner);
      return { state, value: result.value, changed: true };
    });
  }

  async update({ actor, operationId, type, data = {}, matchesReplay }, mutate) {
    return this.#withLock(async owner => {
      const state = await this.read();
      checkAccess(state, actor, type);
      if (operationId) {
        const prior = state.events.find(event => event.operationId === operationId && event.actor === actor);
        if (prior) {
          if (prior.type !== type || (matchesReplay && !matchesReplay(prior))) {
            throw new CollabError('OPERATION_CONFLICT', 'This operationId belongs to a different request. Check the original operation before using a new ID.');
          }
          return { state, event: prior, duplicate: true };
        }
      }
      const value = await mutate(state);
      state.revision += 1;
      const event = {
        eventId: randomUUID(), revision: state.revision,
        operationId: operationId || randomUUID(), type, actor,
        time: new Date().toISOString(), data, result: value
      };
      state.events.push(event);
      if (state.events.length > MAX_EVENTS) state.events.splice(0, state.events.length - MAX_EVENTS);
      await this.#writeAtomic(this.statePath, serializeState(state), owner);
      this.#publishPolicies(state);
      return { state, event, value, duplicate: false };
    });
  }
}
