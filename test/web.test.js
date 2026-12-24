import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCollaboration } from '../collaboration.js';
import { createPanelChanges, teamRoute } from '../web.js';
import { apply } from '../index.js';
import { selected } from './fixtures/roundtrip.js';

async function request(route, body, overrides = {}) {
  const req = new Request('http://localhost' + route.path, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-dsh-collab': '1' },
    body: JSON.stringify(body), ...overrides
  });
  const response = await route.fetch(req);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return { status: response.status, ...await response.json() };
}

async function fixture(t, beforeRemove) {
  const dir = await mkdtemp(path.resolve(import.meta.dirname, '../.tmp-test-'));
  t.after(async () => {
    try { await beforeRemove?.(); }
    finally { await rm(dir, { recursive: true, force: true, maxRetries: 3 }); }
  });
  const config = { teamDir: dir, teamId: 'demo', instanceId: 'lead' };
  const a = createCollaboration(selected(config,'shared','older'));
  const b = createCollaboration(selected({ ...config, instanceId: 'peer' },'shared','remote-only'));
  const agent = { id: 'shared' };
  await a.touch(agent.id);
  await b.touch(agent.id);
  const opts = { config, ctx: {}, agents: { get: id => id === agent.id ? agent : undefined }, collab: a, root: path.join(dir, 'unrelated') };
  const route = teamRoute(opts);
  const { value: { generation } } = await request(route, { action: 'status' });
  const memberId = 'peer:shared';
  const send = body => request(route, { generation, ...body });
  const edit = patch => send({ action: 'edit_member', args: { operationId: 'p1', memberId, expectedRevision: 0, role: null, access: 'read', ...patch } });
  const panel = (tool, args) => send({ action: 'perform', sessionId: 'shared', tool, args });
  const peer = (tool, args) => b.perform(tool, args, { agent });
  return { a,b,agent,memberId,config,route,opts,send,edit,panel,peer };
}

test('change hints notice presence and manual read markers but ignore dispatcher acknowledgements',async t=>{
  const {a,b,peer,agent}=await fixture(t);
  const changes=createPanelChanges();t.after(()=>changes.dispose());
  const observe=async()=>{const state=await a.store.read({readOnly:true});changes.observe(state);return state.revision;};
  const {result:thread}=await peer('team_talk',{action:'start',topic:'unread',message:'hello',toAgentId:'lead:shared',operationId:'post'});
  const revision=await observe();
  const signal=new AbortController().signal;
  const tokens=()=>Promise.all(['team_find','team_task','team_talk','team_workspace'].map(tool=>changes.wait(tool,undefined,signal)));
  const before=await tokens();
  await b.store.updateSnapshot(s=>{s.delivery.messageCursors['peer:shared']=revision;return {changed:true};});
  assert.equal(await observe(),revision);assert.deepEqual(await tokens(),before);
  const members=changes.wait('team_find',before[0],signal);
  const threads=changes.wait('team_talk',before[2],signal);
  await b.markOffline(agent.id);
  assert.equal(await observe(),revision);assert.equal(await members,before[0]+1);
  assert.deepEqual(await tokens(),[before[0]+1,...before.slice(1)]);
  await a.perform('team_talk',{action:'mark_read',threadId:thread.id,messageId:thread.messages[0].id},{agent});
  assert.equal(await observe(),revision);assert.equal(await threads,before[2]+1);
  assert.deepEqual(await tokens(),[before[0]+1,before[1],before[2]+1,before[3]]);
  await peer('team_task',{action:'create',title:'task',operationId:'new-task'});
  assert.equal(await observe(),revision+1);
  // A commit between the previous response and subscription cannot get lost.
  assert.equal(await changes.wait('team_task',before[1],signal),before[1]+1);
  assert.deepEqual(await tokens(),[before[0]+1,before[1]+1,before[2]+1,before[3]]);
  await peer('team_talk',{action:'reply',threadId:thread.id,message:'second',operationId:'reply'});
  await peer('team_workspace',{action:'acquire',resource:'src',operationId:'lock'});
  assert.equal(await observe(),revision+3);
  assert.deepEqual(await tokens(),[before[0]+1,before[1]+1,before[2]+2,before[3]+1]);
});

test('change hints fall back to all lists on incomplete history, policy edits and rollbacks',async t=>{
  const changes=createPanelChanges();t.after(()=>changes.dispose());
  const signal=new AbortController().signal;
  const tokens=()=>Promise.all(['team_find','team_task','team_talk','team_workspace'].map(k=>changes.wait(k,undefined,signal)));
  const state={members:{},threads:[],revision:0,events:[]};
  const event=(revision,type='task.update')=>({revision,type,eventId:String(revision)});
  async function all(revision,events){
    const before=await tokens();changes.observe({...state,revision,events});
    assert.deepEqual(await tokens(),before.map(x=>x+1));
  }
  await all(2,[event(1),event(2)]);
  await all(4,[event(3),event(4)]); // previous anchor dropped
  await all(6,[event(4),event(4),event(6)]); // gap
  await all(7,[event(6),event(7,'owner.member')]);
  await all(8,[event(7),event(8,'future.action')]);
  await all(1,[event(1)]);
  await all(1,[{...event(1),eventId:'replacement'}]);
});

test('owner panel only marks explicit incoming messages and rechecks access after a read',async t=>{
  const {a,agent,panel,peer}=await fixture(t);
  const {result}=await peer('team_talk',{action:'start',topic:'Check',message:'first',toAgentId:'lead:shared',operationId:'m1'});
  const threadId=result.id;
  const open=()=>panel('team_talk',{action:'read',threadId,limit:1});
  const mark=messageId=>panel('team_talk',{action:'mark_read',threadId,messageId,operationId:'advance'});
  const page=(await open()).value;
  assert.equal(page.canMarkRead,true);assert.equal(page.messages[0].unread,true);
  const {result:second}=await peer('team_talk',{action:'reply',threadId,message:'second',toAgentId:'lead:shared',operationId:'m2'});
  assert.equal((await open()).value.unreadCount,2);
  assert.equal((await mark(page.messages[0].id)).value.unreadCount,1);
  assert.equal((await mark(page.messages[0].id)).value.changed,false);
  const tool=await a.perform('team_talk',{action:'read',threadId},{agent});
  assert.equal('canMarkRead' in tool,false);
  for(const [n,access] of ['review','read'].entries()){
    await a.editMember({operationId:`restrict-${n}`,memberId:'lead:shared',expectedRevision:n,role:null,access});
    assert.equal((await open()).value.canMarkRead,false);
    assert.equal((await mark(second.id)).code,'READ_ONLY');
    assert.equal((await open()).value.unreadCount,1);
  }
});

test('bounded waits free capacity on abort and degrade to snapshots; clock-only changes still refresh',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const changes=createPanelChanges();t.after(()=>changes.dispose());
  const stop=new AbortController();const signal=new AbortController().signal;
  const cancelled=changes.wait('team_task',0,stop.signal);
  const members=changes.wait('team_find',0,signal);
  const locks=changes.wait('team_workspace',0,signal);
  assert.equal(await changes.wait('team_talk',0,signal),undefined);
  stop.abort();await assert.rejects(cancelled,{code:'CANCELLED'});
  const next=changes.wait('team_task',0,signal);
  t.mock.timers.tick(5000);assert.equal(await locks,0);
  changes.invalidate('team_task');assert.equal(await next,1);
  t.mock.timers.tick(10000);assert.equal(await members,0);
  const closing=changes.wait('team_find',0,signal);
  changes.dispose();await assert.rejects(closing,{code:'STALE_TEAM'});
});

test('conditional panel reads reject writes and recheck the Agent, enrollment and generation',async t=>{
  const {a,opts,agent}=await fixture(t);
  const changes=createPanelChanges();t.after(()=>changes.dispose());
  const route=teamRoute({...opts,changes});
  const {value:{generation}}=await request(route,{action:'status'});
  const body={action:'perform',generation,sessionId:agent.id,tool:'team_task',args:{action:'list'}};
  const send=(fields,signal)=>request(route,{...body,...fields},{signal});
  const before=await readFile(a.store.statePath);
  assert.equal((await send({generation:'old',afterChange:0})).code,'STALE_TEAM');
  assert.equal((await send({afterChange:0,action:'edit_member',args:{}})).code,'INVALID_INPUT');
  assert.equal((await send({afterChange:0,args:{action:'create',operationId:'forbidden',title:'never'}})).code,'INVALID_INPUT');
  for(const afterChange of [-1,1.5,null,'1'])assert.equal((await send({afterChange})).code,'INVALID_INPUT');
  const {value:page}=await send({});assert.equal(page.changeToken,0);
  const parked=async()=>{
    const {value:{changeToken}}=await send({});
    const entered=Promise.withResolvers();
    const original=changes.wait;
    changes.wait=(...args)=>{entered.resolve();return original(...args);};
    const pending=send({afterChange:changeToken});
    // Wait for the conditional request to enter the actual Host wait.
    await entered.promise;changes.wait=original;
    return {pending};
  };
  const first=await parked();opts.agents.get=()=>({...agent});changes.invalidate();
  assert.equal((await first.pending).code,'NO_SESSION');
  opts.agents.get=()=>agent;
  assert.deepEqual(await readFile(a.store.statePath),before);
  const second=await parked();await a.setEnrollment([]);changes.invalidate();
  assert.equal((await second.pending).code,'NOT_ENROLLED');
});

test('panel rejects malformed, stale, nonlocal and out-of-scope requests without mutation', async t => {
  const f = await fixture(t);
  const { route, send, panel } = f;
  const before = await readFile(f.a.store.statePath);
  assert.deepEqual(route.methods, ['POST']);
  assert.equal((await request(route, {}, { headers: {} })).status, 400);
  assert.equal((await request(route, {}, { body: '{' })).status, 400);
  assert.equal((await request(route, { text: '中'.repeat(50000) })).status, 413);
  assert.equal((await send({ generation: 'old', action: 'disconnect' })).code, 'STALE_TEAM');
  assert.equal((await send({ action: 'perform', sessionId: 'peer:shared', tool: 'team_task', args: { action: 'list' } })).code, 'NO_SESSION');
  for (const [tool, action] of [['edit','edit'],['team_workspace','create_session'],['team_workspace','acquire'],['team_find','edit_member'],['team_find','assign_role']]) {
    assert.equal((await panel(tool,{action,operationId:'x'})).code, 'INVALID_INPUT');
  }
  assert.equal((await panel('team_task',{action:'create',title:'No operation ID'})).code,'INVALID_INPUT');
  assert.deepEqual(await readFile(f.a.store.statePath), before);
});

test('lightweight session picker keeps Host eligibility checks but avoids opening cold logs', async t => {
  const {opts}=await fixture(t);
  let batches=0;
  const services={workspaceRegistry:{archivedSessionIds:['archived']},sessionQuery:{
    listSessions:()=>Array.from({length:100},(_,i)=>({header:{id:`cold-${i}`},persisted:true})).concat([
      {header:{id:'archived'},persisted:true},{header:{id:'child',origin:'subagent'},persisted:true}]),
    readTitleSnapshots:ids=>{batches++;return ids.map(sessionId=>({sessionId,status:'fulfilled',value:{title:{title:'Restored'}}}));}
  }};
  const route=teamRoute({...opts,ctx:{get:key=>services[key]}});
  const {value:{generation}}=await request(route,{action:'status'});
  const body={action:'list_sessions',generation};
  const {value:fast}=await request(route,{...body,localTitlesOnly:true});
  assert.equal(batches,0);
  assert.equal(fast.sessions.filter(r=>r.id.startsWith('cold-')).length,100);
  assert.ok(!fast.sessions.some(r=>['archived','child'].includes(r.id)));
  const {value:full}=await request(route,body);
  assert.equal(batches,2);
  assert.equal(full.sessions.filter(r=>r.conversationName==='Restored').length,100);
});

test('panel task, profile, invite and discussion share Agent state and operation replay', async t => {
  const { a,agent,memberId,peer,panel } = await fixture(t);
  const args = { action:'create',title:'Inspect',ownerAgentId:memberId,operationId:'t' };
  const {value:{task}} = await panel('team_task',args);
  assert.equal((await a.perform('team_task',args,{agent})).duplicate,true);
  assert.equal((await peer('team_task',{action:'get',taskId:task.id})).ownerInstanceId,'peer');
  assert.equal((await panel('team_task',{action:'complete',taskId:task.id,expectedRevision:0,operationId:'c'})).status,409);
  const {value:{result}} = await panel('team_talk',{action:'brainstorm',participants:[memberId],topic:'Test',operationId:'b'});
  await peer('team_talk',{action:'reply',threadId:result.id,message:'reviewed',operationId:'r'});
  assert.equal((await panel('team_talk',{action:'read',threadId:result.id})).value.messages[1].text,'reviewed');
  const input = {action:'set_profile',displayName:'Owner',capabilities:['ui'],operationId:'u'};
  assert.deepEqual((await panel('team_find',input)).value.self,(await a.perform('team_find',input,{agent})).self);
});

test('initial board gets the full self and public roles in one read; Agent and next pages stay compact', async t => {
  const { a,agent,panel } = await fixture(t);
  await panel('team_find',{action:'set_profile',introduction:'A'.repeat(120),operationId:'intro'});
  await panel('team_find',{action:'set_architecture',template:'software',expectedRevision:0,operationId:'arch'});
  const read=a.store.read.bind(a.store); let calls=0;
  a.store.read=(...args)=>{calls++;return read(...args);};
  const args={action:'list',limit:1};
  const {value:first}=await panel('team_find',args);
  assert.equal(calls,1);
  assert.equal(first.self.introduction.length,120);
  assert.equal(first.architecture.template,'software');
  assert.equal(first.architecture.assignments,undefined);
  const next=await panel('team_find',{...args,afterMemberId:first.nextAfterMemberId});
  for(const compact of [next.value,await a.perform('team_find',{...args,panel:true},{agent})]){
    assert.equal(compact.architecture,undefined);
    assert.equal(compact.self.profileTruncated,true);
  }
});

test('panel custom roles round-trip across instances, preserving assignments by ID until removed', async t => {
  const {panel,peer,memberId}=await fixture(t);
  const role={id:'custom-qa',name:'校对',goal:'核对文案',deliverables:['审阅记录','修改建议']};
  const save=(roles,expectedRevision,operationId)=>panel('team_find',{action:'set_architecture',template:'blank',roles,expectedRevision,operationId});
  assert.equal((await save([role],0,'new')).status,200);
  assert.equal((await panel('team_find',{action:'assign_role',memberId,role:role.id,expectedRevision:1,operationId:'assign'})).status,200);
  const read=async()=> (await peer('team_find',{action:'role_card'})).role;
  assert.deepEqual(await read(),role);
  assert.equal((await save([],1,'stale')).status,409);
  const renamed={...role,name:'本地化校对'};
  assert.equal((await save([renamed],2,'rename')).status,200);
  assert.deepEqual(await read(),renamed);
  assert.equal((await save([],3,'remove')).status,200);
  assert.equal(await read(),null);
});

test('owner edits personal duties without changing template, profile, or another same-ID session', async t => {
  const { a,b,agent,peer,panel,edit,memberId } = await fixture(t);
  await panel('team_find',{action:'set_architecture',template:'software',operationId:'s',expectedRevision:0});
  await panel('team_find',{action:'assign_role',role:'tester',memberId,operationId:'r',expectedRevision:1});
  const role = { name:'Reviewer',goal:'Report issues',deliverables:['Findings'] };
  const first = await edit({role});
  assert.equal(first.value.member.personalRole.name,'Reviewer');
  assert.equal((await edit({role})).value.duplicate,true);
  assert.equal((await edit({access:'collaborate'})).code,'OPERATION_CONFLICT');
  assert.equal((await edit({operationId:'stale'})).code,'REVISION_CONFLICT');
  await b.touchMany([]); await b.touchMany([agent]);
  const card = await peer('team_find',{action:'role_card'});
  assert.deepEqual(card.role,{id:'personal',...role});
  assert.equal(card.access,'read');
  assert.equal((await panel('team_find',{action:'list'})).value.members.find(m=>m.memberId===memberId).access,'read');
  assert.equal((await panel('team_task',{action:'create',title:'same local id',operationId:'ok'})).ok,true);
  await assert.rejects(peer('team_find',{action:'edit_member',access:'collaborate',memberId}),{code:'INVALID_ACTION'});
  assert.equal((await a.store.read()).policies[memberId].access,'read');
  assert.equal((await edit({operationId:'clear',expectedRevision:1,access:'collaborate'})).ok,true);
  assert.equal((await peer('team_find',{action:'role_card'})).role.id,'tester');
  await peer('team_task',{action:'create',title:'allowed',operationId:'q'});
});

test('owner can edit a member display and project/conversation labels atomically', async t => {
  const { a, edit, memberId, panel } = await fixture(t);
  const first = await edit({ displayName: '评审主实例', projectName: '支付重构', conversationName: 'API 评审' });
  assert.equal(first.value.member.displayName, '评审主实例');
  assert.equal(first.value.member.projectName, '支付重构');
  assert.equal(first.value.member.conversationName, 'API 评审');
  const profile = await panel('team_find', { action: 'profile', memberId });
  assert.equal(profile.value.member.projectName, '支付重构');
  assert.equal(profile.value.member.conversationName, 'API 评审');
  const replay = await edit({ displayName: '评审主实例', projectName: '支付重构', conversationName: 'API 评审' });
  assert.equal(replay.value.duplicate, true);
  assert.equal((await edit({ projectName: 'x'.repeat(161) })).code, 'INVALID_INPUT');
  assert.equal((await edit({ conversationName: 'x'.repeat(201) })).code, 'INVALID_INPUT');
  const state = await a.store.read();
  assert.equal(state.members[memberId].projectName, '支付重构');
});

test('pencil edits preserve access and personal duties across refreshes and exact retries', async t => {
  const { a,b,edit,memberId,agent }=await fixture(t);
  const role={name:'测试',goal:'验收',deliverables:['报告']};
  await edit({role});
  const patch={operationId:'rename',memberId,expectedRevision:1,namesOnly:true,displayName:'验收组',projectName:'客户端',conversationName:'回归',access:undefined,role:undefined};
  const {value:{member}}=await edit(patch);
  assert.equal(member.access,'read');
  assert.deepEqual(member.personalRole,{...role,id:'personal'});
  assert.equal(member.displayName,'验收组');
  assert.equal((await edit(patch)).value.duplicate,true);
  assert.equal((await edit({...patch,displayName:'错人'})).code,'OPERATION_CONFLICT');
  assert.equal((await edit({...patch,operationId:'stale'})).code,'REVISION_CONFLICT');
  assert.equal((await edit({...patch,access:'collaborate'})).code,'INVALID_INPUT');
  assert.equal((await edit({...patch,displayName:'  '})).code,'INVALID_INPUT');
  await b.touchMany([]);
  await b.touchMany([{...agent,projectName:'do not copy',conversationName:'not a public label'}]);
  const state=await a.store.read();
  assert.equal(state.members[memberId].projectName,'客户端');
  assert.equal(state.members[memberId].conversationName,'回归');
  assert.equal(state.members['lead:shared'].displayName,'lead');
  const reset=await edit({...patch,expectedRevision:2,operationId:'reset',projectName:'',conversationName:''});
  assert.equal(reset.value.member.conversationName,undefined);
  assert.equal(reset.value.member.access,'read');
});

test('owner labels use native live and offline titles locally, not raw logs, paths or remote sessions', async t => {
  const { a,b,agent,opts,panel }=await fixture(t);
  agent.session={id:agent.id};
  await a.touch('older');await b.touch('remote-only');
  const requests=[];
  const services={
    workspaceRegistry:{list:()=>[{title:'本机项目',path:'private-home',sessionIds:['shared','older','remote-only']}]},
    sessionTitle:{get:s=>s===agent.session?{title:'本机对话',messageSeqs:[1]}:undefined},
    sessionQuery:{async readTitleSnapshots(ids){requests.push(ids);return [
      {sessionId:'older',status:'fulfilled',value:{session:{cwd:'private-home'},title:{title:'历史标题'}}},
      {sessionId:'other',status:'rejected',reason:'private-error'}
    ];}}
  };
  opts.ctx.get=k=>services[k];
  const original=await readFile(a.store.statePath);
  const list=(await panel('team_find',{action:'list'})).value;
  assert.equal(list.self.localProject,'本机项目');
  assert.equal(list.self.localConversation,'本机对话');
  assert.equal(list.members.find(m=>m.agentId==='older').localConversation,'历史标题');
  for(const peer of list.members.filter(m=>m.instanceId==='peer')){
    assert.equal(peer.localProject,undefined);assert.equal(peer.localConversation,undefined);
  }
  assert.deepEqual(requests,[['older']]);
  assert.doesNotMatch(JSON.stringify(list),/private-home|private-error|messageSeqs/);
  assert.deepEqual(await readFile(a.store.statePath),original);
  assert.doesNotMatch(JSON.stringify(await a.perform('team_find',{action:'list'},{agent})),/本机项目|本机对话|历史标题/);
  services.sessionQuery.readTitleSnapshots=async()=>{throw new Error('private-error');};
  assert.equal((await panel('team_find',{action:'profile',memberId:'lead:older'})).value.member.localProject,'本机项目');
});

test('public or already-local panel titles skip cold logs without hiding other titles or admitting sessions', async t => {
  const { a, agent, opts, send, panel } = await fixture(t);
  agent.session = { id: agent.id };
  await a.touch('older');
  const requests = [];
  const services = {
    sessionTitle: { get: () => ({ title: 'live title' }) },
    sessionQuery: { readTitleSnapshots: ids => { requests.push(ids); return []; } }
  };
  opts.ctx.get = k => services[k];
  const read = (tool, args) => send({ action: 'perform', sessionId: 'shared', knownTitleIds: ['shared', 'older', 'injected'], tool, args });
  const list = (await read('team_find', { action: 'list' })).value;
  assert.equal(list.self.localConversation, 'live title');
  assert.ok(!list.members.some(row => row.agentId === 'injected'));
  await panel('team_task', { action: 'create', title: 'assigned', ownerAgentId: 'lead:older', operationId: 'assign' });
  const page = (await read('team_task', { action: 'list' })).value;
  assert.equal(page.labels[0].memberId, 'lead:older');
  assert.deepEqual(requests, []);
  await panel('team_find', { action: 'list' });
  assert.deepEqual(requests, [['older']]);
  await a.touch('older', { conversationName: 'public' });
  await panel('team_find', { action: 'list' });
  await panel('team_task', { action: 'list' });
  assert.deepEqual(requests, [['older']]);
});

test('owner task, discussion and lock pages resolve off-page member labels without extra tool fields', async t => {
  const { a,agent,panel,peer,memberId,edit }=await fixture(t);
  await edit({access:'collaborate',projectName:'协作项目',conversationName:'外部评审'});
  const {value:{task}}=await panel('team_task',{action:'create',operationId:'task',title:'Review',ownerAgentId:memberId});
  const thread=await peer('team_talk',{action:'start',topic:'Hello',message:'hello',operationId:'talk'});
  await peer('team_workspace',{action:'acquire',resource:'src',operationId:'lock'});
  const read=a.store.read.bind(a.store); let calls=0;
  a.store.read=(...args)=>{calls++;return read(...args);};
  for(const [tool,args] of [['team_task',{action:'list'}],['team_task',{action:'get',taskId:task.id}],['team_talk',{action:'read',threadId:thread.result.id}],['team_workspace',{action:'list'}]]){
    calls=0;
    const {value}=await panel(tool,args);
    assert.equal(calls,1,`${tool}.${args.action} must use one snapshot`);
    assert.equal(value.labels.length,1);
    assert.equal(value.labels[0].memberId,memberId);
    assert.equal(value.labels[0].conversationName,'外部评审');
    assert.equal((await a.perform(tool,args,{agent})).labels,undefined);
  }
});

test('panel ranks unfinished tasks before paging and keeps its place when the last task is completed',async t=>{
  const {a,panel,agent}=await fixture(t);
  const create=async title=>(await panel('team_task',{action:'create',operationId:title,title})).value.task;
  const first=await create('older'),second=await create('next'),done=await create('recent');
  const complete=task=>panel('team_task',{action:'complete',operationId:'done-'+task.id,taskId:task.id,expectedRevision:1});
  assert.equal((await complete(done)).ok,true);
  const args={action:'list',limit:1};
  const {value:page}=await panel('team_task',args);
  assert.equal(page.tasks[0].id,second.id);
  assert.equal((await a.perform('team_task',args,{agent})).tasks[0].id,done.id);
  assert.equal((await complete(second)).ok,true);
  const {value:more}=await panel('team_task',{...args,afterTaskId:page.nextAfterTaskId,afterPriority:page.nextPriority});
  assert.equal(more.tasks[0].id,first.id);
});

test('panel surfaces older requests across pages even if the previous anchor was answered',async t=>{
  const {a,agent,panel,peer}=await fixture(t);
  const request=async topic=>(await peer('team_talk',{action:'start',topic,message:topic,operationId:topic,
    toAgentId:'lead:shared',signal:{requestId:topic,status:'requested'}})).result;
  const older=await request('older'),next=await request('next');
  const ordinary=await peer('team_talk',{action:'start',topic:'new',operationId:'new'});
  const args={action:'threads',limit:1};
  const {value:page}=await panel('team_talk',args);
  assert.equal(page.threads[0].id,next.id);
  assert.equal((await a.perform('team_talk',args,{agent})).threads[0].id,ordinary.result.id);
  const reply=await panel('team_talk',{action:'reply',threadId:next.id,signal:{requestId:'next',status:'completed'},operationId:'answer'});
  assert.equal(reply.ok,true);
  const {value:more}=await panel('team_talk',{...args,afterThreadId:page.nextAfterThreadId,afterPriority:page.nextPriority});
  assert.equal(more.threads[0].id,older.id);
  assert.equal(more.threads[0].confirmation.needsReply,1);
});

test('review allows replies only; strict read also blocks replies, read markers, workspace and retries', async t => {
  const {b, peer,edit,panel,memberId} = await fixture(t);
  const {value:{result}} = await panel('team_talk',{action:'start',topic:'Test',participants:[memberId],operationId:'a'});
  const threadId = result.id;
  const task = {action:'create',title:'before',operationId:'before'};
  await peer('team_task',task);
  await edit({access:'review'});
  const reply = {action:'reply',threadId,message:'review note',operationId:'note'};
  await peer('team_talk',reply);
  const denied = [ ['team_task',task],['team_task',{action:'create',title:'after'}],['team_find',{action:'set_profile',role:'owner'}],
    ['team_find',{action:'set_architecture',template:'game'}],['team_talk',{action:'start',topic:'No'}],['team_talk',{action:'close',threadId}],
    ['team_talk',{action:'mark_read',threadId,messageId:result.messages[0].id}],['team_workspace',{action:'acquire',resource:'src'}],
    ['team_workspace',{action:'create_session'}],['team_workspace',{action:'map'}] ];
  for (const mode of ['review','read']) {
    if (mode==='read') {
      await edit({access:'read',expectedRevision:1,operationId:'p2'});
      denied.push(['team_talk',reply],['team_talk',{...reply,operationId:'again'}]);
    }
    const before = await readFile(b.store.statePath);
    for(const [tool,args] of denied) await assert.rejects(peer(tool,{operationId:'deny',...args}),{code:'READ_ONLY'});
    assert.equal((await peer('team_talk',{action:'read',threadId})).messages.length,2);
    assert.equal((await peer('team_workspace',{action:'list'})).total,0);
    assert.deepEqual(await readFile(b.store.statePath),before);
  }
});

test('invalid or conflicting policy changes do not grant permission and damaged policies fail validation', async t => {
  const {a,edit,memberId}=await fixture(t);
  for(const invalid of [{access:'root'},{role:{name:' '}},{expectedRevision:null},{role:{name:'bad',deliverables:Array(9).fill('x')}}]) {
    assert.equal((await edit(invalid)).code,'INVALID_INPUT');
  }
  assert.equal((await edit({memberId:'missing'})).code,'NOT_FOUND');
  const outcomes=await Promise.all([edit({}),edit({operationId:'other',access:'review'})]);
  assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,409]);
  const state=await a.store.read();
  state.policies[memberId].access='invalid';
  const bytes=JSON.stringify(state);
  await writeFile(a.store.statePath,bytes);
  await assert.rejects(a.store.read(),{code:'CORRUPT_STORE'});
  assert.equal(await readFile(a.store.statePath,'utf8'),bytes);
});

test('uncommitted policy changes never reach the guard, including failed writes of older snapshots', async t => {
  const {a,edit,memberId}=await fixture(t);
  assert.equal((await edit({access:'read'})).ok,true);
  const state=await a.store.read();
  const legacy=JSON.stringify(state,null,2);
  await writeFile(a.store.statePath,legacy);
  let observed;
  a.store.onPolicies=published=>{observed=published;};
  await assert.rejects(a.store.update({actor:'owner/lead',type:'owner.member'},draft=>{
    draft.policies[memberId].access='collaborate';
    assert.equal(observed.policies[memberId].access,'read');
    // Trigger serialization failure after the mutation has returned.
    draft.invalid=1n;
  }),TypeError);
  assert.equal(observed.policies[memberId].access,'read');
  assert.equal(observed.revision,state.revision);
  assert.equal(await readFile(a.store.statePath,'utf8'),legacy);
  assert.equal((await edit({access:'review',expectedRevision:1,operationId:'commit'})).ok,true);
  assert.equal(observed.policies[memberId].access,'review');
  assert.equal(observed.revision,state.revision+1);
});

test('Host guard refreshes external permissions before tools and unregisters together with route', async t => {
  const {config,edit,agent}=await fixture(t);
  const events=new Map(); let guard,route;
  const dispose=apply({
    get:key=>key==='connection'?{fetch:{register(r){route=r;return ()=>{route=null;};}}}:undefined,
    tools:{register:()=>()=>{},guard(fn){guard=fn;return ()=>{guard=null;};}},
    on(name,fn){events.set(name,fn);return ()=>events.delete(name);}
  },selected({...config,instanceId:'peer'},'shared'));
  const pre=events.get('tools/pre-execute');
  const exec={name:'pwsh',agent,signal:new AbortController().signal};
  const allow=async()=>({kind:'allow'});
  try {
    assert.equal(route.path,'/api/dsh-collab/panel');
    assert.equal((await pre(exec,allow)).kind,'allow');
    await edit({access:'review'});
    assert.equal((await pre(exec,allow)).kind,'deny');
    for (const name of ['pwsh','edit','write','apply_patch','subagent','mcp__anything','browser_eval']) assert.match(guard({...exec,name}),/review-only/);
    for (const name of ['read','read_image','glob','grep','team_find','team_talk']) assert.equal(guard({...exec,name}),undefined);
    assert.equal(guard({...exec,agent:{id:'another'}}),undefined);
    assert.equal((await pre({...exec,signal:AbortSignal.abort()},allow)).kind,'cancel');
    await edit({access:'collaborate',operationId:'release',expectedRevision:1});
    assert.equal((await pre(exec,allow)).kind,'allow');
    assert.equal(guard(exec),undefined);
  } finally {dispose();}
  assert.equal(events.size,0); assert.equal(guard,null); assert.equal(route,null);
});

test('owner wizard route handles legacy implicit team ID and redacts diagnostics', async t => {
  const {opts,config}=await fixture(t);
  const legacy={teamDir:config.teamDir,instanceId:'host'};
  let saved;
  const ctx={fiber:{entry:{}},get:()=>({async edit(_,fn){saved=fn(legacy);}})};
  const route=teamRoute({...opts,config:legacy,ctx});
  const {value}=await request(route,{action:'status'});
  assert.equal(value.teamId,'default');
  assert.deepEqual(value.issue,{code:'INCOMPATIBLE_STORE'});
  const body={action:'disconnect',teamId:'default',instanceId:'host',generation:value.generation};
  assert.equal((await request(route,body)).ok,true);
  assert.equal(saved.teamId,'');
  const broken=teamRoute({...opts,config:legacy,ctx:{...ctx,get:()=>({edit(){throw new Error('private path');}})}});
  const status=await request(broken,{action:'status'});
  const res=await request(broken,{...body,generation:status.value.generation});
  assert.deepEqual(res,{ok:false,code:'SETUP_FAILED',status:400});
});

test('owner session enrollment lists candidates and persists an explicit allowlist', async t => {
  const {config, agent} = await fixture(t);
  let saved;
  const agents = { list: () => [agent, { id: 'other' }].map(item => ({...item,session:{header:{id:item.id}}})), get: id => id === agent.id ? agent : undefined };
  const ctx = { fiber:{entry:{}}, get:key => key === 'agents' ? agents : { async edit(_, fn) { saved = fn(config); } } };
  const collab = createCollaboration({ ...config, enrolledSessionIds: [] });
  const route = teamRoute({ config, ctx, agents, collab, root: path.join(config.teamDir, 'root') });
  const status = await request(route, { action:'status' });
  assert.deepEqual(status.value.enrolledSessionIds, []);
  const listed = await request(route, { action:'list_sessions',generation:status.value.generation });
  assert.equal(listed.value.sessions.length, 2);
  const selected = await request(route, { action:'set_sessions', sessionIds:['shared'],generation:status.value.generation });
  assert.deepEqual(selected.value.enrolledSessionIds, ['shared']);
  assert.deepEqual(saved.enrolledSessionIds, ['shared']);
  assert.deepEqual(saved.enrollmentScope, config);
  assert.deepEqual(collab.enrolledSessionIds, ['shared']);
});

test('owner listener validates the local catalog and recipient without invoking a model or sharing settings',async t=>{
  const {opts,config,a}=await fixture(t);
  let current={...selected(config,'shared','older'),dispatcherWakeOn:['direct','triage'],keep:true},writes=0,calls=0;
  const llm={listProviders:()=>[{id:'local',name:'Local',token:'secret'}],
    listModels:async id=>{assert.equal(id,'local');return [{id:'tiny',name:'Tiny',endpoint:'private'}];},stream(){calls++;}};
  const ctx={fiber:{entry:{}},get:key=>key==='llm'?llm:key==='configEditor'?{async edit(_,fn){current=fn(current);writes++;}}:undefined};
  const mount=async()=>{
    const route=teamRoute({...opts,config:current,ctx});
    const {value}=await request(route,{action:'status'});
    return {value,send:body=>request(route,{generation:value.generation,...body})};
  };
  const first=await mount();
  assert.equal(first.value.triage,null);assert.equal(first.value.triageAllowed,true);
  assert.deepEqual((await first.send({action:'list_sessions'})).value.providers,[{id:'local',name:'Local'}]);
  assert.deepEqual((await first.send({action:'list_models',provider:'local'})).value.models,[{id:'tiny',name:'Tiny'}]);
  const triage={sessionId:'shared',provider:'local',model:'tiny'};
  const change={action:'set_sessions',sessionIds:['shared','older'],triage};
  for(const bad of [{sessionId:'peer:shared'},{model:'other'},{provider:'missing'}])assert.equal((await first.send({...change,triage:{...triage,...bad}})).ok,false);
  assert.equal(writes,0);
  assert.equal((await first.send(change)).ok,true);
  assert.equal(current.keep,true);assert.deepEqual(current.dispatcherWakeOn,['direct','triage']);
  assert.ok(!(await readFile(a.store.statePath,'utf8')).includes('tiny'));
  const next=await mount();assert.deepEqual(next.value.triage,triage);
  assert.equal((await next.send({...change,triage:null})).ok,true);
  assert.equal((await mount()).value.triage,null);
  assert.equal((await (await mount()).send(change)).ok,true);
  assert.equal((await (await mount()).send({action:'set_sessions',sessionIds:['older']})).ok,true);
  assert.equal(current.dispatcherMainAgentId,'');assert.equal(current.dispatcherModel,'');assert.equal(calls,0);
});

test('listener settings respect existing wake policies and concurrent changes',async t=>{
  const {opts,config}=await fixture(t);
  const base={...selected(config,'shared','older'),dispatcherWakeOn:['direct']};
  let current=base;
  const ctx={fiber:{entry:{}},get:key=>key==='configEditor'?{async edit(_,fn){current=fn(current);}}:undefined};
  const route=teamRoute({...opts,ctx,config:base});
  const {value}=await request(route,{action:'status'});
  assert.equal(value.triageAllowed,false);
  const change={action:'set_sessions',generation:value.generation,sessionIds:['shared'],triage:{sessionId:'shared',provider:'test',model:'test'}};
  assert.equal((await request(route,change)).code,'INVALID_INPUT');
  current={...base,dispatcherModel:'other'};
  assert.equal((await request(route,{...change,triage:null})).code,'SETUP_BUSY');
  assert.equal(current.dispatcherModel,'other');
});

test('Host remount honors only this team selection and never auto-adds existing or newly opened sessions', async t => {
  let route, close, current;
  const { config, a, peer } = await fixture(t,()=>close?.());
  const live = ['shared','unrelated'].map(id=>({id,session:{header:{id}}}));
  const agents = {list:()=>live,get:id=>live.find(agent=>agent.id===id)};
  const tools = new Map(), hooks = new Map();
  const ctx = {
    fiber:{entry:{}},
    get(name){
      if(name==='agents')return agents;
      if(name==='connection')return {fetch:{register(r){route=r;return ()=>{};}}};
      if(name==='configEditor')return {async edit(_,change){await mount(change(current));}};
    },
    tools:{register(tool){tools.set(tool.name,tool);return ()=>tools.delete(tool.name);}},
    on(name,fn){hooks.set(name,fn);return ()=>hooks.delete(name);}
  };
  async function mount(options){await close?.();current=options;close=apply(ctx,current);}
  const status=async()=> (await request(route,{action:'status'})).value;
  const list=agent=>tools.get('team_find').execute({action:'list'},{agent});
  const state=await a.store.read();
  delete state.members['lead:shared'].enrolled;
  await writeFile(a.store.statePath,JSON.stringify(state));
  for(const options of [config,{...config,enrolledSessionIds:['shared']},
      {...selected(config,'shared'),enrollmentScope:{...config,teamId:'other'}}]){
    await mount(options);
    assert.deepEqual((await status()).enrolledSessionIds,[]);
    assert.equal((await list(live[0])).error.code,'NOT_ENROLLED');
    await hooks.get('agent/created')({agent:live[1]});
    assert.equal((await peer('team_find',{action:'list'})).total,1);
  }
  const before=await status();
  const save=await request(route,{action:'set_sessions',generation:before.generation,sessionIds:['shared']});
  assert.equal(save.ok,true);
  assert.notEqual((await status()).generation,before.generation);
  assert.equal((await list(live[0])).self.memberId,'lead:shared');
  await mount(structuredClone(current));
  assert.deepEqual((await status()).enrolledSessionIds,['shared']);
  const extra={id:'new',session:{header:{id:'new'}}};
  live.push(extra);
  await hooks.get('agent/created')({agent:extra});
  assert.equal((await list(extra)).error.code,'NOT_ENROLLED');
  assert.deepEqual((await list(live[0])).members.map(m=>m.memberId),['lead:shared','peer:shared']);
  const generation=(await status()).generation;
  assert.equal((await request(route,{action:'perform',generation,sessionId:'unrelated',tool:'team_find',args:{action:'list'}})).code,'NOT_ENROLLED');
  assert.equal((await request(route,{action:'set_sessions',generation,sessionIds:[]})).ok,true);
  assert.equal((await list(live[0])).error.code,'NOT_ENROLLED');
  assert.deepEqual((await status()).enrolledSessionIds,[]);
});

test('owner can restore access from a restricted session without delegating that power to its Agent', async t => {
  const {a,agent,edit,panel}=await fixture(t);
  const memberId='lead:shared';
  assert.equal((await edit({memberId})).value.member.access,'read');
  const before=await readFile(a.store.statePath);
  const args={action:'edit_member',memberId,access:'collaborate',operationId:'up',expectedRevision:1,role:null};
  assert.equal((await panel('team_find',args)).code,'INVALID_INPUT');
  await assert.rejects(a.perform('team_find',args,{agent}),{code:'INVALID_ACTION'});
  assert.equal((await panel('team_find',{...args,action:'set_profile',role:'admin',displayName:'admin'})).code,'READ_ONLY');
  assert.equal((await panel('team_task',{action:'create',title:'blocked',operationId:'task'})).code,'READ_ONLY');
  assert.deepEqual(await readFile(a.store.statePath),before);
  assert.equal((await edit(args)).value.member.access,'collaborate');
  assert.equal((await panel('team_task',{action:'create',title:'allowed',operationId:'task'})).ok,true);
});
