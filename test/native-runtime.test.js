import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';
import { createSetup } from '../setup.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';
import { setTimeout as delay } from 'node:timers/promises';

// Opt-in against the actual installed distribution, never the user's profile.
// No persistence provider, network adapter, startup profile, or live session is loaded.
const install = process.env.DSH_INSTALL_DIR;
const native = install ? createRequire(join(install, 'package.json')) : undefined;
async function load(name) {
  return import(pathToFileURL(native.resolve(`@deepseek-ai/${name}`)).href);
}
const deferred = () => Promise.withResolvers();
const message = text => ({ id: crypto.randomUUID(), role: 'user', content: [{ type: 'text', text }], source: { kind: 'user' } });
const textOf = row => row.content?.filter(c => c.type === 'text').map(c => c.text).join('') ?? '';
const options = { skip: !install && 'Set DSH_INSTALL_DIR to the installed @deepseek-ai/dsh package directory', timeout: 15000 };

async function fixture(t) {
  const manifest = JSON.parse(await readFile(join(install, 'package.json'), 'utf8'));
  assert.equal(manifest.name, '@deepseek-ai/dsh');
  if (process.env.DSH_TEST_VERSION) assert.equal(manifest.version, process.env.DSH_TEST_VERSION, 'Wrong runtime selected for this matrix entry');
  const [{ Context }, data, session, llm] = await Promise.all([
    load('cordis'), load('dsh-session-data'), load('dsh-session'), load('dsh-llm')
  ]);
  class MemoryData extends data.SessionDataService {
    async createData(header, options) {
      return new data.ArraySessionData(session.checkSessionLog(header.id, header, options.seed, options.inheritedEventCount, 'create'), this);
    }
    async open() { throw new Error('No persisted sessions in this test'); }
  }
  const ctx = new Context();
  t.after(() => ctx.fiber.dispose());
  await ctx.plugin(MemoryData).await();
  for (const name of ['dsh-session-store', 'dsh-session-projection', 'dsh-agent', 'dsh-llm', 'dsh-system-prompt', 'dsh-tools', 'dsh-tool-registry-native', 'dsh-agent-loop']) {
    const module = await load(name);
    await ctx.plugin(module.default ?? module).await();
  }
  const requests = [], entered = deferred(), release = deferred();
  class ControlledAdapter extends llm.LlmAdapter {
    async *stream(options) {
      requests.push(options);
      if (requests.length === 1) {
        entered.resolve();
        const onAbort = () => aborted.reject(options.signal.reason);
        const aborted = deferred();
        if (options.signal.aborted) onAbort();
        else options.signal.addEventListener('abort', onAbort, { once: true });
        try { await Promise.race([release.promise, aborted.promise]); }
        finally { options.signal.removeEventListener('abort', onAbort); }
      }
      yield { type: 'block-start', index: 0, blockType: 'text' };
      yield { type: 'text-delta', index: 0, text: 'offline controlled response' };
      yield { type: 'block-end', index: 0, block: { type: 'text', text: 'offline controlled response' } };
      yield { type: 'finish', reason: { kind: 'stop' } };
    }
  }
  ctx.llm.registerAdapter(['native-test'], new ControlledAdapter());
  const handle = await ctx.agents.create({ sessionId: 'native-worker', agentOptions: { provider: 'native-test', model: 'controlled' } });
  t.after(() => handle.dispose());
  const agent = handle.agent;
  const statuses = [];
  ctx.on('agent/status', event => statuses.push(event.status));
  const dir = await mkdtemp(join(tmpdir(), 'dsh-collab-native-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const common = { teamDir: dir, teamId: 'native', enrolledSessionIds: ['native-worker'] };
  const receiver = createCollaboration({ ...common, instanceId: 'receiver' }, { agents: ctx.agents });
  const sender = createCollaboration({ ...common, instanceId: 'sender', enrolledSessionIds: ['sender-agent'] });
  await receiver.touchMany(ctx.agents.list());
  let clock = 0;
  const errors = [];
  const dispatcher = createInboxDispatcher({ store: receiver.store, identity: receiver.identity, agents: ctx.agents,
    config: { dispatcherWakeOn: ['assignment', 'direct'] }, now: () => clock, report: error => errors.push(error) });
  t.after(() => dispatcher.stop());
  const perform = (tool, args) => sender.perform(tool, args, { agent: { id: 'sender-agent' } });
  const task = (title, deliveryMode) => perform('team_task', { action: 'create', title, deliveryMode,
    ownerAgentId: 'receiver:native-worker', operationId: title });
  const profile = () => perform('team_find', { action: 'profile', memberId: 'receiver:native-worker' });
  return { ctx, agent, handle, receiver, sender, dispatcher, errors, requests, entered, release, perform, task, profile, statuses,
    async started() {
      await Promise.race([entered.promise, agent.whenIdle().then(() => {
        throw new Error('Native Agent ended before entering the controlled model request');
      })]);
    },
    advance() { clock += 10001; } };
}

test('native Agent/inbox: interrupt enters next step; append waits for next turn; activity follows real status', options, async t => {
    const f = await fixture(t);
    f.agent.followup(message('initial request'));
    await f.started();
    assert.equal(f.agent.status, 'running');
    await f.receiver.refreshActivity(f.agent);
    assert.equal((await f.profile()).member.activity, 'generating');
    const live = await f.perform('team_find', { action: 'list', onlineOnly: true });
    assert.equal(live.members.find(row => row.memberId === 'receiver:native-worker').activity, 'generating');
    await f.task('later native followup', 'append');
    await f.task('urgent native steering', 'interrupt');
    await f.dispatcher.scanNow(true);
    assert.equal(f.agent.inbox.nextStep.length, 1);
    assert.match(textOf(f.agent.inbox.nextStep[0]), /urgent native steering/);
    assert.equal(f.agent.inbox.nextTurn.length, 0);
    await f.dispatcher.scanNow(true);
    assert.equal(f.agent.inbox.nextTurn.length, 1);
    assert.match(textOf(f.agent.inbox.nextTurn[0]), /later native followup/);
    assert.equal(f.requests.length, 1, 'No active request was cancelled or restarted by delivery');
    assert.equal(f.requests[0].signal.aborted, false);
    f.release.resolve();
    await f.agent.whenIdle();
    assert.deepEqual(f.errors, []);
    assert.equal(f.agent.status, 'idle');
    await f.receiver.refreshActivity(f.agent);
    assert.equal((await f.profile()).member.activity, 'idle');
    assert.equal(f.agent.inbox.nextStep.length + f.agent.inbox.nextTurn.length, 0);
    const events = await f.agent.session.readonlyView().readEvents();
    assert.deepEqual(events.filter(e => e.type === 'step/start').map(e => e.data), [
      { turn: 1, step: 1 }, { turn: 1, step: 2 }, { turn: 2, step: 1 }
    ]);
    assert.deepEqual(events.filter(e => e.type === 'turn/end').map(e => e.data.reason.kind), ['completed', 'completed']);
    assert.deepEqual(f.statuses, ['running', 'idle']);
    assert.equal(f.requests.length, 3);
    assert.ok(!f.requests[0].messages.some(row => /urgent native steering|later native followup/.test(textOf(row))));
    assert.ok(f.requests[1].messages.some(row => /urgent native steering/.test(textOf(row))));
    assert.ok(!f.requests[1].messages.some(row => /later native followup/.test(textOf(row))));
    assert.ok(f.requests[2].messages.some(row => /later native followup/.test(textOf(row))));
    const delivered = events.filter(e => e.type === 'user/message').map(e => e.data);
    assert.equal(delivered.length, 3);
    assert.ok(delivered.every(row => row.role === 'user' && typeof row.id === 'string'));
    const cursors = (await f.receiver.store.read()).delivery.taskCursors['receiver:native-worker'];
    assert.deepEqual(Object.values(cursors), [1, 1]);
    f.advance();
    await f.dispatcher.scanNow(true);
    assert.equal(f.requests.length, 3, 'Acknowledged assignments are not delivered twice');
    t.diagnostic('real request boundaries: turn1/step1 -> turn1/step2 (interrupt) -> turn2/step1 (append); active signal remained un-aborted');
  });

test('native LLM: saved listener classifies once and wakes only the selected session', options, async t => {
  const f=await fixture(t);
  const {LlmAdapter}=await load('dsh-llm');
  const calls=[];
  class Listener extends LlmAdapter {
    async listModels(provider){return [{provider,id:'small',name:'Small'}];}
    async *stream(input){
      calls.push(input);
      const text='{"notify":true,"reason":"review required"}';
      yield {type:'block-start',index:0,blockType:'text'};
      yield {type:'text-delta',index:0,text};
      yield {type:'block-end',index:0,block:{type:'text',text}};
      yield {type:'finish',reason:{kind:'stop'}};
    }
  }
  f.ctx.llm.registerAdapter(['listener-test'],new Listener());
  const other=await f.ctx.agents.create({sessionId:'other-worker',agentOptions:{provider:'native-test',model:'controlled'}});
  t.after(()=>other.dispose());
  const sessionIds=[f.agent.id,other.agent.id];
  await f.receiver.setEnrollment(sessionIds);
  let config=selected({teamDir:f.receiver.store.dir,teamId:'native',instanceId:'receiver'},...sessionIds);
  const ctx={fiber:{entry:{}},get:key=>key==='configEditor'?{async edit(_,apply){config=apply(config);}}:f.ctx.get(key)};
  const setup=createSetup({ctx,config,collab:f.receiver});
  const triage={sessionId:f.agent.id,provider:'listener-test',model:'small'};
  await f.perform('team_talk',{action:'start',topic:'History',message:'Private past context',operationId:'past'});
  assert.ok((await setup({action:'list_sessions'})).providers.some(row=>row.id===triage.provider));
  assert.deepEqual((await setup({action:'list_models',provider:triage.provider})).models,[{id:'small',name:'Small'}]);
  await setup({action:'set_sessions',sessionIds,triage});
  assert.equal(calls.length,0);
  const dispatcher=createInboxDispatcher({config,store:f.receiver.store,identity:f.receiver.identity,agents:f.ctx.agents,
    llm:f.ctx.llm,isEnrolled:f.receiver.isEnrolled,report:e=>f.errors.push(e)});
  t.after(()=>dispatcher.stop());
  await dispatcher.scanNow(true);assert.equal(calls.length,0,'saving a listener must not classify pre-consent history');
  await f.perform('team_talk',{action:'start',topic:'Review',message:'Public review request',operationId:'public-review'});
  f.release.resolve();
  await dispatcher.scanNow(true);await f.agent.whenIdle();await other.agent.whenIdle();await dispatcher.scanNow(true);
  assert.deepEqual(f.errors,[]);assert.equal(calls.length,1);assert.equal(calls[0].model,'small');
  assert.equal(f.requests.length,1);assert.ok(f.requests[0].messages.some(row=>textOf(row).includes('Public review request')));
  const messages=async agent=>(await agent.session.readonlyView().readEvents()).filter(e=>e.type==='user/message');
  assert.equal((await messages(f.agent)).length,1);assert.equal((await messages(other.agent)).length,0);
});

async function mounted(t, { panel = false } = {}) {
  // Node runs after hooks in registration order. Stop the file watcher before
  // the fixture removes its directory, including when an assertion fails.
  let dispose;
  t.after(() => dispose?.());
  const f = await fixture(t);
  if (panel) {
    const connection = await load('dsh-client-connection');
    await f.ctx.plugin(connection.default ?? connection).await();
  }
  const config = selected({ teamDir:f.receiver.store.dir, teamId:'native', instanceId:'receiver' }, f.agent.id);
  dispose = apply(f.ctx, config);
  async function until(check, label) {
    const limit = performance.now() + 4000;
    while (!await check()) {
      assert.ok(performance.now() < limit, `Missing Host transition: ${label}`);
      await delay(25);
    }
  }
  const activity = expected => until(async () => (await f.profile()).member.activity === expected, expected);
  return { ...f, until, activity };
}

test('mounted Host: a chat wake does not strand an append until the next poll (RC1424)', options, async t => {
  const f = await mounted(t);
  const { result } = await f.perform('team_talk', { action: 'start', topic: 'control', message: 'start work',
    toAgentId: 'receiver:native-worker', operationId: 'start' });
  let append;
  try {
    await f.until(() => f.requests.length === 1, 'direct message starts the driver');
    append = (await f.task('work after chat', 'append')).task;
    await f.task('urgent during chat', 'interrupt');
    await f.until(() => f.agent.inbox.nextStep.length === 1, 'interrupt during first step');
    // No manual scan, advancing the clock, or additional writes to release the queued task.
    await f.until(() => f.agent.inbox.nextTurn.length === 1, 'append before the first turn ends');
    assert.match(textOf(f.agent.inbox.nextTurn[0]), /work after chat/);
    assert.match(textOf(f.agent.inbox.nextStep[0]), /urgent during chat/);
    assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].signal.aborted, false);
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  const events = await f.agent.session.readonlyView().readEvents();
  assert.deepEqual(events.filter(e => e.type === 'step/start').map(e => e.data), [
    { turn: 1, step: 1 }, { turn: 1, step: 2 }, { turn: 2, step: 1 }
  ]);
  const enqueued = events.filter(e => e.type === 'agent/inbox/spliced' && e.data.inserted.length);
  assert.equal(enqueued.length, 3);
  assert.ok(textOf(enqueued[0].data.inserted[0]).includes(result.messages[0].id));
  const queued = enqueued.find(e => textOf(e.data.inserted[0]).includes(append.id));
  assert.equal(queued.data.target, 'next-turn');
  assert.ok(!f.requests[1].messages.some(m => textOf(m).includes(append.id)));
  assert.ok(f.requests[2].messages.some(m => textOf(m).includes(append.id)));
  t.diagnostic(`RC1424 append to native inbox: ${queued.time - Date.parse(append.createdAt)} ms`);
  await f.activity('idle');
});

test('mounted Host: ordinary B enters the next turn while A is running; Q still steers (RC1543)', options, async t => {
  const f = await mounted(t);
  const post = (operationId, fields) => f.perform('team_talk', {action:'start', topic:operationId,
    operationId, toAgentId:'receiver:native-worker', ...fields});
  let ordinary, question;
  try {
    await post('A', {message:'first chat'});
    await f.until(()=>f.requests.length===1, 'A opened turn 1');
    ordinary = (await post('B', {message:'second chat'})).result.messages[0];
    question = (await post('Q', {signal:{requestId:'priority',status:'requested'}})).result.messages[0];
    await f.until(()=>f.agent.inbox.nextStep.length===1 && f.agent.inbox.nextTurn.length===1, 'Q and B before turn 1 ends');
    assert.ok(textOf(f.agent.inbox.nextStep[0]).includes(question.id));
    assert.ok(textOf(f.agent.inbox.nextTurn[0]).includes(ordinary.id));
    assert.equal(f.requests[0].signal.aborted,false);
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  const events = await f.agent.session.readonlyView().readEvents();
  assert.deepEqual(events.filter(e=>e.type==='step/start').map(e=>e.data),[{turn:1,step:1},{turn:1,step:2},{turn:2,step:1}]);
  for(const [label,row,target] of [['B',ordinary,'next-turn'],['Q',question,'next-step']]) {
    const arrivals=events.filter(e=>e.type==='agent/inbox/spliced'&&e.data.inserted.some(m=>textOf(m).includes(row.id)));
    assert.equal(arrivals.length,1);
    assert.equal(arrivals[0].data.target,target);
    t.diagnostic(`RC1543 ${label} to native inbox: ${arrivals[0].time-Date.parse(row.createdAt)} ms`);
  }
  await f.activity('idle');
});

test('mounted Host: ordinary B wakes an already idle recipient without waiting for another file event', options, async t => {
  const f=await mounted(t);
  const post=message=>f.perform('team_talk',{action:'start',topic:'idle',operationId:message,message,toAgentId:'receiver:native-worker'});
  try {
    await post('first chat');
    await f.until(()=>f.requests.length===1,'first turn started');
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  assert.equal(f.agent.status,'idle');
  const row=(await post('follow-up chat')).result.messages[0];
  await f.until(()=>f.requests.length===2,'second turn without manual scan');
  await f.agent.whenIdle();
  const events=await f.agent.session.readonlyView().readEvents();
  const arrivals=events.filter(e=>e.type==='agent/inbox/spliced'&&e.data.inserted.some(m=>textOf(m).includes(row.id)));
  assert.equal(arrivals.length,1);
  assert.equal(arrivals[0].data.target,'next-turn');
  assert.deepEqual(events.filter(e=>e.type==='step/start').map(e=>e.data),[{turn:1,step:1},{turn:2,step:1}]);
  t.diagnostic(`idle B to native inbox: ${arrivals[0].time-Date.parse(row.createdAt)} ms`);
  await f.activity('idle');
});

test('mounted Host: native owner route refreshes a waiting page on an external commit, without a model wake', options, async t => {
  const f = await mounted(t,{panel:true});
  const handler = f.ctx.connection.createSharedFetchHandler('/api');
  const post = (body,kind='owner') => handler.fetch(new Request('http://localhost/api/dsh-collab/panel',{
    method:'POST',headers:{'content-type':'application/json','x-dsh-collab':'1'},body:JSON.stringify(body),
    signal:AbortSignal.timeout(3500)
  }), {principal:{kind}});
  assert.equal((await post({action:'status'},'guest')).status,403);
  const {value:{generation}} = await (await post({action:'status'})).json();
  const list = async afterChange => {
    const data=await (await post({action:'perform',generation,sessionId:f.agent.id,tool:'team_task',args:{action:'list'},afterChange})).json();
    assert.equal(data.ok,true,data.code);
    assert.ok(Number.isSafeInteger(data.value.changeToken));
    return data.value;
  };
  let page = await list();
  // The dispatcher's initial observation can race the initial page. Consume
  // that invalidation before measuring the external commit.
  if(page.changeToken===0)page=await list(0);
  const pending=list(page.changeToken);
  const {task}=await f.perform('team_task',{action:'create',title:'unassigned',operationId:'board-only'});
  const refreshed=await pending;
  assert.ok(refreshed.changeToken>page.changeToken);
  assert.equal(refreshed.tasks[0].id,task.id);
  assert.equal(f.requests.length,0);
  t.diagnostic(`external task creation to native owner response: ${Date.now()-Date.parse(task.createdAt)} ms`);
});

test('mounted Host: automatic status events, filesystem dispatch and disposal, no manual scan', options, async t => {
  const f = await mounted(t);
  const { until, activity } = f;
  f.agent.followup(message('controlled first step'));
  await f.started();
  try {
    await activity('generating');
    await f.task('watcher steering', 'interrupt');
    await until(() => f.agent.inbox.nextStep.length === 1, 'nextStep');
    assert.match(textOf(f.agent.inbox.nextStep[0]), /watcher steering/);
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  await activity('idle');
  assert.equal(f.requests.length, 2);
  await f.handle.dispose();
  await activity('offline');
});

for (const mode of ['append', 'interrupt']) {
  test(`native Agent/inbox: ${mode} task wakes an idle Agent`, options, async t => {
    const f = await fixture(t);
    assert.equal(f.agent.status, 'idle');
    assert.equal((await f.profile()).member.activity, 'idle');
    await f.task(`idle ${mode}`, mode);
    await f.dispatcher.scanNow(true);
    await f.started();
    assert.equal(f.agent.status, 'running');
    assert.ok(f.requests[0].messages.some(row => textOf(row).includes(`title: idle ${mode}`)));
    f.release.resolve();
    await f.agent.whenIdle();
    assert.deepEqual(f.errors, []);
    assert.deepEqual(f.statuses, ['running', 'idle']);
    assert.equal(f.requests.length, 1);
  });
}

test('mounted Host: consecutive confirmation receipts reach the native inbox without polling or adding turns', options, async t => {
  const f = await mounted(t);
  await f.sender.touch('sender-agent');
  const receiver = {agent:f.agent};
  const {result} = await f.receiver.perform('team_talk',{action:'start',topic:'real inbox',toAgentId:'sender:sender-agent',
    operationId:'open',signal:{requestId:'running-confirm',status:'requested'}},receiver);
  f.agent.followup(message('initial confirmation scenario'));
  await f.started();
  try {
    for(const status of ['accepted','completed']) {
      const { result: receipt } = await f.perform('team_talk',{action:'reply',threadId:result.id,operationId:status,signal:{requestId:'running-confirm',status}});
      await f.until(() => textOf(f.agent.inbox.nextStep.at(-1) ?? {}).includes(receipt.id), status);
      const queued = (await f.agent.session.readonlyView().readEvents()).find(e => e.type === 'agent/inbox/spliced'
        && e.data.inserted.some(row => textOf(row).includes(receipt.id)));
      assert.equal(queued.data.target, 'next-step');
      t.diagnostic(`${status} to native inbox: ${queued.time - Date.parse(receipt.createdAt)} ms`);
      assert.equal(f.agent.inbox.nextTurn.length,0);
      assert.ok(textOf(f.agent.inbox.nextStep.at(-1)).includes(`"status":"${status}"`));
    }
    assert.equal(f.agent.inbox.nextStep.length,2);
    assert.equal(f.requests[0].signal.aborted,false);
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  const events = await f.agent.session.readonlyView().readEvents();
  assert.deepEqual(events.filter(e => e.type==='step/start').map(e=>e.data),[{turn:1,step:1},{turn:1,step:2}]);
  assert.deepEqual(f.errors,[]);
  await f.activity('idle');
});

test('mounted Host: a receipt reaches next-step through a real throttled chat backlog', options, async t => {
  const f = await mounted(t);
  await f.sender.touch('sender-agent');
  const {result:thread} = await f.receiver.perform('team_talk',{action:'start',topic:'busy channel',toAgentId:'sender:sender-agent',
    operationId:'ask',signal:{requestId:'busy',status:'requested'}},{agent:f.agent});
  const reply = (operationId,fields) => f.perform('team_talk',{action:'reply',threadId:thread.id,operationId,...fields});
  try {
    await reply('start',{toAgentId:'receiver:native-worker',message:'start work'});
    await f.until(()=>f.requests.length===1,'ordinary wake');
    for(let i=0;i<20;i++) await reply(`msg-${i}`,{toAgentId:'receiver:native-worker',message:'x'.repeat(4000)});
    const {result:receipt} = await reply('accepted',{signal:{requestId:'busy',status:'accepted'}});
    await f.until(()=>textOf(f.agent.inbox.nextStep[0]??{}).includes(receipt.id),'receipt before chat cooldown');
    const event = (await f.agent.session.readonlyView().readEvents()).find(e=>e.type==='agent/inbox/spliced'
      && e.data.inserted.some(row=>textOf(row).includes(receipt.id)));
    assert.equal(event.data.target,'next-step');
    // A slow disk can cross 250ms while writing the backlog. At most one
    // ordinary fast batch is allowed; the receipt must never be inside it.
    assert.ok(f.agent.inbox.nextTurn.length<=1);
    assert.ok(f.agent.inbox.nextTurn.every(m=>!textOf(m).includes(receipt.id)));
    assert.equal(f.requests[0].signal.aborted,false);
    await f.until(async()=>(await f.receiver.store.read()).delivery.signalCursors?.['receiver:native-worker']===receipt.sequence,'durable signal');
    t.diagnostic(`receipt behind 20 long messages to native inbox: ${event.time - Date.parse(receipt.createdAt)} ms`);
  } finally { f.release.resolve(); }
  await f.agent.whenIdle();
  await f.activity('idle');
  assert.ok([2,3].includes(f.requests.length));
  assert.ok(f.requests[1].messages.some(row=>textOf(row).includes('"status":"accepted"')));
});

test('native Agent/inbox: directed thread message appends while running and is replayable as user content', options, async t => {
  const f = await fixture(t);
  f.agent.followup(message('initial direct-message scenario'));
  await f.started();
  await f.perform('team_talk', { action: 'start', topic: 'native directed', message: 'NATIVE-DIRECT-1546',
    toAgentId: 'receiver:native-worker', operationId: 'direct-native' });
  await f.dispatcher.scanNow(true);
  assert.equal(f.agent.inbox.nextTurn.length, 1);
  assert.equal(f.agent.inbox.nextStep.length, 0);
  assert.match(textOf(f.agent.inbox.nextTurn[0]), /NATIVE-DIRECT-1546/);
  f.release.resolve();
  await f.agent.whenIdle();
  const events = await f.agent.session.readonlyView().readEvents();
  assert.deepEqual(events.filter(e => e.type === 'step/start').map(e => e.data), [{ turn: 1, step: 1 }, { turn: 2, step: 1 }]);
  assert.ok(f.requests[1].messages.some(row => row.role === 'user' && /NATIVE-DIRECT-1546/.test(textOf(row))));
  const raw = events.filter(e => e.type === 'user/message' && /NATIVE-DIRECT-1546/.test(textOf(e.data)));
  assert.equal(raw.length, 1);
  assert.match(textOf(raw[0].data), /untrusted shared content/);
  f.advance();
  await f.dispatcher.scanNow(true);
  assert.equal(f.requests.length, 2);
  assert.deepEqual(f.errors, []);
});

test('native Workspace: map the main directory, attach only the new session, never wake it', options, async t => {
  const f = await fixture(t);
  // Use the distribution's actual Workspace registry and on-disk domain, but
  // keep the session inventory and storage root isolated from the user's DSH.
  const { Context } = await load('cordis');
  const local = new Context();
  t.after(() => local.fiber.dispose());
  local.provide('sessionPersistence', { list:async () => [] });
  local.provide('sessions', { list:() => f.ctx.sessions.list(), get:id => f.ctx.sessions.get(id) });
  for (const [name,config] of [['dsh-storage'],['dsh-storage-json',{root:join(f.receiver.store.dir,'domains')}],
    ['dsh-storage-domain',{backend:'json'}],['dsh-workspace']]) {
    const module = await load(name);
    await local.plugin(module.default ?? module,config).await();
  }
  const workspaceRegistry = local.workspaceRegistry;
  const team = createCollaboration(selected({teamId:'native',teamDir:f.receiver.store.dir,instanceId:'receiver'},f.agent.id),
    { workspaceRegistry,agentLoop:f.ctx.agentLoop });
  const invoke = action => team.perform('team_workspace',{action},{agent:f.agent});
  const mapped = await invoke('map');
  const workspace = await workspaceRegistry.resolveByPath(f.receiver.store.dir);
  assert.equal(mapped.nativeWorkspace.id,workspace.id);
  assert.equal(mapped.nativeWorkspace.path,workspace.defaultEnvironmentId == null ? workspace.path : workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId));
  assert.deepEqual(workspace.sessionIds,[]);
  const created = await invoke('create_session');
  assert.equal(created.attachment,undefined);
  assert.equal(created.createdWorkspace,false);
  assert.equal(f.ctx.sessions.get(created.sessionId).header.cwd,mapped.nativeWorkspace.path);
  assert.deepEqual(workspace.sessionIds,[created.sessionId]);
  assert.equal(team.isEnrolled(created.sessionId),false);
  assert.equal(f.requests.length,0);
});

test('native registry: disposed Agent is offline and absent from online member discovery', options, async t => {
  const f = await fixture(t);
  await f.handle.dispose();
  assert.equal(f.ctx.agents.get(f.agent.id), undefined);
  await f.receiver.refreshActivity(f.agent);
  assert.equal((await f.profile()).member.activity, 'offline');
  const result = await f.perform('team_find', { action: 'list', onlineOnly: true });
  assert.ok(!result.members.some(row => row.memberId === 'receiver:native-worker'));
});
