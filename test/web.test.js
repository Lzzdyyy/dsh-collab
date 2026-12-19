import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCollaboration } from '../collaboration.js';
import { teamRoute } from '../web.js';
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

async function fixture(t) {
  const dir = await mkdtemp(path.resolve(import.meta.dirname, '../.tmp-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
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

test('owner task, discussion and lock pages resolve off-page member labels without extra tool fields', async t => {
  const { a,agent,panel,peer,memberId,edit }=await fixture(t);
  await edit({access:'collaborate',projectName:'协作项目',conversationName:'外部评审'});
  await panel('team_task',{action:'create',operationId:'task',title:'Review',ownerAgentId:memberId});
  const thread=await peer('team_talk',{action:'start',topic:'Hello',message:'hello',operationId:'talk'});
  await peer('team_workspace',{action:'acquire',resource:'src',operationId:'lock'});
  for(const [tool,args] of [['team_task',{action:'list'}],['team_talk',{action:'read',threadId:thread.result.id}],['team_workspace',{action:'list'}]]){
    const {value}=await panel(tool,args);
    assert.equal(value.labels.length,1);
    assert.equal(value.labels[0].memberId,memberId);
    assert.equal(value.labels[0].conversationName,'外部评审');
    assert.equal((await a.perform(tool,args,{agent})).labels,undefined);
  }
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

test('Host remount honors only this team selection and never auto-adds existing or newly opened sessions', async t => {
  const { config, a, peer } = await fixture(t);
  const live = ['shared','unrelated'].map(id=>({id,session:{header:{id}}}));
  const agents = {list:()=>live,get:id=>live.find(agent=>agent.id===id)};
  const tools = new Map(), hooks = new Map();
  let route, close, current;
  const ctx = {
    fiber:{entry:{}},
    get(name){
      if(name==='agents')return agents;
      if(name==='connection')return {fetch:{register(r){route=r;return ()=>{};}}};
      if(name==='configEditor')return {async edit(_,change){mount(change(current));}};
    },
    tools:{register(tool){tools.set(tool.name,tool);return ()=>tools.delete(tool.name);}},
    on(name,fn){hooks.set(name,fn);return ()=>hooks.delete(name);}
  };
  function mount(options){close?.();current=options;close=apply(ctx,current);}
  t.after(()=>close?.());
  const status=async()=> (await request(route,{action:'status'})).value;
  const list=agent=>tools.get('team_find').execute({action:'list'},{agent});
  const state=await a.store.read();
  delete state.members['lead:shared'].enrolled;
  await writeFile(a.store.statePath,JSON.stringify(state));
  for(const options of [config,{...config,enrolledSessionIds:['shared']},
      {...selected(config,'shared'),enrollmentScope:{...config,teamId:'other'}}]){
    mount(options);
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
  mount(structuredClone(current));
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
