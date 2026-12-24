import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';

async function fixture(t) {
  const dir = await mkdtemp(fileURLToPath(new URL('../.tmp-signal-', import.meta.url)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { teamDir: dir, teamId: 'signals', instanceId: 'host', enrolledSessionIds: ['a', 'b', 'c'] };
  const collab = createCollaboration(config);
  await collab.touchMany(['a', 'b', 'c'].map(id => ({ id })));
  const talk = (id, args) => collab.perform('team_talk', args, { agent: { id } });
  const signal = { requestId: 'confirm-1', status: 'requested', response: 'Please confirm readiness' };
  const args = { action: 'start', topic: 'Confirmation', operationId: 'request', toAgentId: 'host:b', signal };
  const { result: thread } = await talk('a', args);
  const reply = (status, fields = {}, id = 'b') => talk(id, { action: 'reply', threadId: thread.id,
    operationId: status, signal: { requestId: signal.requestId, status }, ...fields });
  return { dir, config, collab, talk, signal, args, thread, reply };
}

test('signals remain durable, structured and independent from natural-language acknowledgements', async t => {
  const f = await fixture(t);
  assert.deepEqual(f.thread.messages[0].signal, f.signal);
  await f.talk('b', { action: 'reply', threadId: f.thread.id, operationId: 'words', message: 'confirmed completed' });
  const accepted = await f.reply('accepted', { signal: { requestId: f.signal.requestId, status: 'accepted', response: 'Ready' } });
  assert.equal(accepted.result.to, 'host:a');
  assert.deepEqual(accepted.result.mentions, ['host:a']);
  await f.reply('completed');
  const reopened = createCollaboration(f.config);
  const page = await reopened.perform('team_talk', { action: 'read', threadId: f.thread.id }, { agent: { id: 'a' } });
  assert.deepEqual(page.messages.filter(m => m.signal).map(m => m.signal.status), ['requested', 'accepted', 'completed']);
  assert.equal(page.messages[1].signal, undefined);
  const inbox = await f.talk('a', { action: 'inbox' });
  assert.equal(inbox.messages.at(-1).signal.status, 'completed');
  await assert.rejects(f.reply('failed'), { code: 'SIGNAL_CONFLICT' });
});

test('thread summary keeps confirmations visible through read markers and text replies, scoped to each member', async t => {
  const f = await fixture(t);
  const summary = async actor => (await f.talk(actor, {action:'threads'})).threads[0].confirmation;
  assert.deepEqual(await summary('b'), { needsReply:1, awaitingReply:0, status:'requested' });
  assert.equal((await summary('a')).awaitingReply, 1);
  await f.talk('b', {action:'mark_read',threadId:f.thread.id,messageId:f.thread.messages[0].id});
  await f.talk('b', {action:'reply',threadId:f.thread.id,operationId:'plain',message:'confirmed'});
  assert.equal((await summary('b')).needsReply, 1);
  assert.equal(await summary('c'), undefined);
  assert.deepEqual((await f.reply('accepted')).confirmation,{needsReply:0,awaitingReply:0,status:'accepted'});
  await f.talk('a',{action:'reply',threadId:f.thread.id,operationId:'note',message:'completed'});
  assert.equal((await summary('a')).status,'accepted');
  await f.reply('completed');
  await f.talk('b',{action:'reply',threadId:f.thread.id,operationId:'more',message:'pending'});
  assert.equal(await summary('c'),undefined);
  assert.deepEqual(await summary('a'),{needsReply:0,awaitingReply:0,status:'completed'});
});

test('signal responses enforce original recipient, thread, correlation and terminal status', async t => {
  const f = await fixture(t);
  const other = await f.talk('a', { action: 'start', topic: 'Other', operationId: 'other' });
  const bytes = await readFile(f.collab.store.statePath);
  for (const [run, code] of [
    [() => f.reply('accepted', {}, 'c'), 'SIGNAL_FORBIDDEN'],
    [() => f.reply('accepted', { threadId: other.result.id }), 'SIGNAL_NOT_FOUND'],
    [() => f.reply('accepted', { toAgentId: 'host:c' }), 'INVALID_INPUT'],
    [() => f.reply('accepted', { signal: { requestId: 'missing', status: 'accepted' } }), 'SIGNAL_NOT_FOUND'],
    [() => f.talk('a', { ...f.args, operationId: 'duplicate-request' }), 'SIGNAL_CONFLICT']
  ]) {
    await assert.rejects(run(), { code });
    assert.deepEqual(await readFile(f.collab.store.statePath), bytes);
  }
  await f.reply('rejected');
  await assert.rejects(f.reply('completed'), { code: 'SIGNAL_CONFLICT' });
});

test('signal replay detects changed fields and stays idempotent after terminal resolution', async t => {
  const f = await fixture(t);
  await f.reply('completed');
  assert.equal((await f.reply('completed')).duplicate, true);
  assert.equal((await f.talk('a', f.args)).duplicate, true);
  for (const signal of [{ ...f.signal, response: 'changed' }, { ...f.signal, requestId: 'another' }]) {
    await assert.rejects(f.talk('a', { ...f.args, signal }), { code: 'OPERATION_CONFLICT' });
  }
  await assert.rejects(f.reply('completed', { signal: { requestId: f.signal.requestId, status: 'completed', response: 'changed' } }), { code: 'OPERATION_CONFLICT' });
});

test('signals validate input without affecting legacy messages or weakening read-only policies', async t => {
  const f = await fixture(t);
  for (const signal of [null, [], {}, { requestId: 'x', status: 'confirmed' },
    { requestId: ' ', status: 'requested' }, { requestId: 'x', status: 'requested', response: {} },
    { requestId: 'x', status: 'requested', response: 'x'.repeat(2001) },
    { requestId: 'x', status: 'requested', senderId: 'host:b' }]) {
    await assert.rejects(f.talk('a', { ...f.args, operationId: 'bad', signal }), { code: 'INVALID_INPUT' });
  }
  for (const toAgentId of [undefined, 'host:a']) {
    await assert.rejects(f.talk('a', { ...f.args, operationId: 'bad', toAgentId, signal: { requestId: 'new', status: 'requested' } }), { code: 'INVALID_INPUT' });
  }
  await f.collab.store.updateSnapshot(state => {
    state.policies = { 'host:b': { access: 'review', revision: 1 } };
    return { changed: true };
  });
  assert.equal((await f.reply('accepted')).result.signal.status, 'accepted');
  await f.collab.store.updateSnapshot(state => {
    state.policies['host:b'] = { access: 'read', revision: 2 };
    return { changed: true };
  });
  await assert.rejects(f.reply('completed'), { code: 'READ_ONLY' });
  const state = await f.collab.store.read();
  state.threads[0].messages[0].signal.status = 'invented';
  const corrupt = JSON.stringify(state);
  await writeFile(f.collab.store.statePath, corrupt);
  await assert.rejects(f.collab.store.read(), { code: 'CORRUPT_STORE' });
  assert.equal(await readFile(f.collab.store.statePath, 'utf8'), corrupt);
});

test('dispatcher carries bounded structured signals and retry guidance without interpreting text', async t => {
  const f = await fixture(t);
  const received = [];
  const agent = { id: 'b', async followup(input) { received.push(input); } };
  const dispatcher = createInboxDispatcher({ store: f.collab.store, identity: f.collab.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => dispatcher.stop());
  await dispatcher.scanNow(true);
  assert.equal(received.length, 1);
  assert.match(received[0].content[0].text, /"requestId":"confirm-1","status":"requested"/);
  assert.match(received[0].content[0].text, /team_talk reply/);
  assert.match(received[0].content[0].text, /not permission/);
});

test('a directed request steers only its addressee; plain replies and observers stay queued', async t => {
  const f = await fixture(t);
  const events = [];
  const agents = ['a','b','c'].map(id=>({ id, status:'running', steer:m=>events.push([id,'step',m.content[0].text]), followup:m=>events.push([id,'turn',m.content[0].text]) }));
  let now=0;
  const d = createInboxDispatcher({store:f.collab.store,identity:f.collab.identity,agents:{list:()=>agents,get:id=>agents.find(a=>a.id===id)},now:()=>now,config:{dispatcherWakeOn:['direct','thread']}});
  t.after(()=>d.stop());
  await f.talk('b',{action:'reply',threadId:f.thread.id,toAgentId:'host:a',message:'accepted',operationId:'words'});
  await f.reply('accepted');
  await d.scanNow(true);
  assert.ok(events.some(([id,mode,text])=>id==='b'&&mode==='step'&&text.includes('请求确认')));
  assert.ok(events.some(([id,mode,text])=>id==='a'&&mode==='turn'&&!text.includes('confirm-1')));
  await d.scanNow(true);
  assert.ok(events.some(([id,mode,text])=>id==='a'&&mode==='step'&&text.includes('已接受')));
  now+=10001;
  await f.talk('a',{action:'start',topic:'witness',participants:['host:c'],toAgentId:'host:b',signal:{requestId:'second',status:'requested'},operationId:'new'});
  await d.scanNow(true);
  assert.ok(events.some(([id,mode,text])=>id==='c'&&mode==='turn'&&text.includes('second')));
  assert.equal(events.filter(([id,mode])=>id==='c'&&mode==='step').length,0);
  await d.scanNow(true);
  assert.equal(events.length,5);
});

function timedRequester(t, f, { steer = true, config } = {}) {
  const events = [];
  let time = 0;
  const live = { id: 'a', followup: m => events.push(['turn', m.content[0].text]) };
  if (steer) live.steer = m => events.push(['step', m.content[0].text]);
  const dispatcher = createInboxDispatcher({ store: f.collab.store, identity: f.collab.identity, config,
    agents: { list: () => [live], get: id => id === live.id ? live : undefined }, now: () => time });
  t.after(() => dispatcher.stop());
  return { events, live, dispatcher, async scan(at) { time = at; await dispatcher.scanNow(); } };
}

test('accepted → completed gets one early steer, not a second interrupt task or a third signal', async t => {
  const f = await fixture(t);
  const { scan, events } = timedRequester(t, f);
  await f.reply('accepted');
  await scan(0);
  await f.collab.perform('team_task', { action: 'create', operationId: 'interrupt', title: 'not early',
    deliveryMode: 'interrupt', ownerAgentId: 'host:a' }, { agent: { id: 'b' } });
  await f.reply('completed');
  await scan(249);
  assert.equal(events.length, 1);
  await Promise.all([scan(250), scan(250)]);
  assert.deepEqual(events.map(([mode]) => mode), ['step', 'step']);
  assert.match(events[0][1], /"status":"accepted"/);
  assert.match(events[1][1], /"status":"completed"/);
  assert.doesNotMatch(events[1][1], /not early/);
  await f.talk('b', { action: 'start', topic: 'next', toAgentId: 'host:a', operationId: 'more',
    signal: { requestId: 'another', status: 'requested' } });
  await scan(9999);
  assert.equal(events.length, 2);
  await scan(10000);
  assert.match(events[2][1], /not early[\s\S]*another/);
  await scan(20000);
  assert.equal(events.length, 3);
});

test('a receipt can pass a throttled post without consuming it or promoting text to steer', async t => {
  const f = await fixture(t);
  const { scan, events } = timedRequester(t, f);
  const post = message => f.talk('b', { action: 'reply', threadId: f.thread.id, toAgentId: 'host:a', operationId: message, message });
  await post('first');
  await scan(0);
  await f.reply('accepted');
  await scan(100);
  // Spend the ordinary slot first, so the next post is actually throttled.
  await post('fast chat');
  await scan(250);
  assert.match(events[2][1], /fast chat/);
  const { result: postRow } = await post('earlier post');
  const { result: receipt } = await f.reply('completed');
  await scan(349);
  assert.equal(events.length, 3);
  await scan(350);
  assert.deepEqual(events.map(([mode]) => mode), ['turn', 'step', 'turn', 'step']);
  assert.match(events[3][1], /"status":"completed"/);
  assert.doesNotMatch(events[3][1], /earlier post/);
  const { delivery } = await f.collab.store.read();
  assert.ok(delivery.messageCursors['host:a'] < postRow.sequence);
  assert.equal(delivery.signalCursors['host:a'], receipt.sequence);
  await scan(10000);
  await scan(10000);
  assert.deepEqual(events.map(([mode]) => mode), ['turn', 'step', 'turn', 'step', 'turn']);
  assert.match(events[4][1], /earlier post/);
  assert.doesNotMatch(events[4][1], /confirm-1/);
  const final = (await f.collab.store.read()).delivery;
  assert.equal(final.messageCursors['host:a'], receipt.sequence);
  assert.equal(final.signalCursors['host:a'], undefined);
});

test('large backlog: receipts survive restart without replay, even when steer disappears', async t => {
  const f = await fixture(t);
  const expected = [];
  for (let i = 0; i < 20; i++) {
    const { result } = await f.talk('b', { action:'reply', threadId:f.thread.id, toAgentId:'host:a',
      operationId:`large-${i}`, message:'x'.repeat(4000) });
    expected.push(result.id);
    if (i === 8) await f.reply('accepted');
  }
  await f.reply('completed');
  const first = timedRequester(t, f);
  await first.scan(0);
  await first.scan(1);
  assert.deepEqual(first.events.map(([mode]) => mode), ['turn','step']);
  assert.match(first.events[1][1], /"accepted"[\s\S]*"completed"/);
  first.dispatcher.stop();
  const next = timedRequester(t, { collab: createCollaboration(f.config) }, { steer:false });
  for (let n = 0; n < 21; n++) await next.scan(10000*n);
  const bodies = [...first.events,...next.events].filter(([mode])=>mode==='turn').map(([,body])=>body);
  assert.deepEqual(bodies.map(body=>body.match(/eventId: message:(\S+)/)[1]), expected);
  assert.ok(bodies.every(body=>body.length<=8192 && !body.includes('confirm-1')));
  const inbox = await f.talk('a', {action:'inbox',unreadOnly:true});
  assert.equal(inbox.total,22,'delivery must not consume unread markers');
});

test('a failed priority wake does not acknowledge either stream or promote an observer signal', async t => {
  const f = await fixture(t);
  const d = timedRequester(t, f);
  const post = operationId => f.talk('b', {action:'reply',threadId:f.thread.id,operationId,toAgentId:'host:a',message:operationId});
  await post('start chat');
  await d.scan(0);
  await post('still pending');
  await f.talk('b', {action:'start',topic:'observer',participants:['host:a'],operationId:'not-mine',
    toAgentId:'host:c',signal:{requestId:'not-mine',status:'requested'}});
  await f.reply('accepted');
  const before = (await f.collab.store.read()).delivery;
  const fail = t.mock.method(d.live, 'steer', () => { throw new Error('busy'); });
  await d.scan(50);
  assert.equal(fail.mock.callCount(),1);
  assert.deepEqual((await f.collab.store.read()).delivery,before);
  fail.mock.restore();
  await d.scan(9999);
  assert.equal(d.events.length,2);
  assert.match(d.events[1][1], /still pending/);
  assert.doesNotMatch(d.events[1][1], /not-mine|"accepted"/);
  await d.scan(10000);
  assert.match(d.events[2][1], /not-mine/);
  assert.doesNotMatch(d.events[2][1], /still pending|"accepted"/);
  await d.scan(10050);
  assert.deepEqual(d.events.map(([mode])=>mode), ['turn','turn','turn','step']);
  assert.match(d.events[3][1], /"accepted"/);
  assert.doesNotMatch(d.events[3][1], /not-mine/);
});

test('priority respects opt-out, enrollment frontier and cursor validation', async t => {
  const f = await fixture(t);
  const d = timedRequester(t,f,{config:{dispatcherWakeOn:['thread']}});
  await f.reply('accepted');
  await d.scan(0);
  d.dispatcher.stop();
  const resumed = timedRequester(t,f);
  await resumed.scan(10);
  assert.equal(d.events.length + resumed.events.length,0);
  const state = await f.collab.store.read();
  for (const bad of [null, [], {'host:a':-1}, {'host:a':state.revision+1}, {'host:a':'1'}]) {
    state.delivery.signalCursors = bad;
    const raw = JSON.stringify(state);
    await writeFile(f.collab.store.statePath,raw);
    await assert.rejects(f.collab.store.read(),{code:'CORRUPT_STORE'});
    assert.equal(await readFile(f.collab.store.statePath,'utf8'),raw);
  }
  state.delivery.signalCursors = {'host:a':state.revision};
  await writeFile(f.collab.store.statePath,JSON.stringify(state));
  await f.collab.setEnrollment(['b']);
  await f.collab.setEnrollment(['a','b']);
  assert.equal((await f.collab.store.read()).delivery.signalCursors['host:a'],undefined);
  await f.reply('completed');
  await resumed.scan(20);
  assert.equal(resumed.events.length,1);
  assert.match(resumed.events[0][1], /"completed"/);
});

test('failed cursor commits and old Hosts cannot use early signal delivery', async t => {
  for (const steer of [true, false]) {
    const f = await fixture(t);
    const { scan, events } = timedRequester(t, f, { steer });
    await f.reply('accepted');
    if (steer) {
      const mock = t.mock.method(f.collab.store, 'updateSnapshot', async () => { throw new Error('commit failed'); });
      await assert.rejects(scan(0), /commit failed/);
      mock.mock.restore();
    } else await scan(0);
    await f.reply('completed');
    await scan(9999);
    assert.equal(events.length, 1);
    await scan(10000);
    assert.equal(events.length, 2);
    assert.equal(events[1][0], steer ? 'step' : 'turn');
    assert.match(events[1][1], /"status":"completed"/);
  }
});

test('Host exposes signal schema and lossless structured tool JSON', async t => {
  const f = await fixture(t);
  const registered = [];
  t.after(apply({ tools: { register(tool) { registered.push(tool); return () => {}; } }, on() {}, get() {} }, selected(f.config, 'a', 'b')));
  const tool = registered.find(tool => tool.name === 'team_talk');
  assert.deepEqual(tool.parameters.properties.signal.required, ['requestId', 'status']);
  const result = await tool.execute({ action: 'read', threadId: f.thread.id }, { agent: { id: 'a' } });
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
  assert.deepEqual(result.messages[0].signal, f.signal);
});

test('concurrent terminal signals serialize and a duplicate accepted transition cannot overwrite history', async t => {
  const f = await fixture(t);
  await f.reply('accepted');
  await assert.rejects(f.reply('accepted', { operationId: 'accepted-again' }), { code: 'SIGNAL_CONFLICT' });
  const settled = await Promise.allSettled([f.reply('completed'), f.reply('failed')]);
  assert.equal(settled.filter(row => row.status === 'fulfilled').length, 1);
  assert.equal(settled.find(row => row.status === 'rejected').reason.code, 'SIGNAL_CONFLICT');
  await assert.rejects(f.talk('a', { action: 'read', threadId: f.thread.id, signal: f.signal }), { code: 'INVALID_INPUT' });
});

test('escaped long signal responses cannot strand dispatcher delivery behind the batch budget', async t => {
  const f = await fixture(t);
  await f.reply('completed', { message: 'x'.repeat(4000), signal: { requestId: f.signal.requestId, status: 'completed', response: '\u0001'.repeat(2000) } });
  const received = [];
  const agent = { id: 'a', async followup(input) { received.push(input); } };
  const dispatcher = createInboxDispatcher({ store: f.collab.store, identity: f.collab.identity,
    agents: { list: () => [agent], get: () => agent }, config: { dispatcherWakeOn: ['direct'] } });
  t.after(() => dispatcher.stop());
  await dispatcher.scanNow(true);
  assert.equal(received.length, 1);
  assert.ok(received[0].content[0].text.length <= 8192);
  assert.match(received[0].content[0].text, /"responseTruncated":true/);
});
