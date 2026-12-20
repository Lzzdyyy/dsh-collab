import { CollabError } from './store.js';

export const SIGNAL_STATUSES = ['requested', 'accepted', 'rejected', 'completed', 'failed'];

export function validSignal(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).every(key => ['requestId', 'status', 'response'].includes(key))
    && typeof value.requestId === 'string' && value.requestId.trim() === value.requestId
    && value.requestId.length > 0 && value.requestId.length <= 120
    && SIGNAL_STATUSES.includes(value.status)
    && (value.response === undefined || (typeof value.response === 'string' && value.response.length <= 2000));
}

export function cleanSignal(value) {
  if (!validSignal(value)) throw new CollabError('INVALID_INPUT', 'signal needs requestId (1–120 characters), a supported status, and optional response text up to 2000 characters.');
  return { requestId: value.requestId, status: value.status, ...(value.response === undefined ? {} : { response: value.response }) };
}

// Correlation and authority come from immutable durable messages, never from
// natural-language replies or a caller-supplied sender/status summary.
export function signalTarget(state, actor, signal, to, threadId) {
  const history = state.threads.flatMap(thread => thread.messages
    .filter(message => message.signal?.requestId === signal.requestId)
    .map(message => ({ threadId: thread.id, ...message })));
  const request = history.find(message => message.signal.status === 'requested');
  if (signal.status === 'requested') {
    if (history.length) throw new CollabError('SIGNAL_CONFLICT', 'requestId already exists. Use a new requestId for a new request.');
    if (!to || to === actor) throw new CollabError('INVALID_INPUT', 'A signal request needs a different member as toAgentId.');
    return to;
  }
  if (!request || request.threadId !== threadId) throw new CollabError('SIGNAL_NOT_FOUND', 'No matching signal request exists in this thread.');
  if (request.to !== actor) throw new CollabError('SIGNAL_FORBIDDEN', 'Only the addressed member may respond to this request.');
  if (to !== undefined && to !== request.senderId) throw new CollabError('INVALID_INPUT', 'Signal responses must target the original requester.');
  const latest = history.at(-1).signal.status;
  if (['rejected', 'completed', 'failed'].includes(latest) || (latest === 'accepted' && signal.status === 'accepted')) {
    throw new CollabError('SIGNAL_CONFLICT', 'This signal transition is already resolved. Read its history before retrying.');
  }
  return request.senderId;
}
