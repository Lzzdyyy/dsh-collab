import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';

// Exercise the shipped slot factory without a browser or a second React copy.
// The tiny hook driver checks data flow, not CSS, native focus or layout.
const nodes = tree => tree && typeof tree==='object'
  ? [tree,...tree.children.flat(Infinity).flatMap(nodes)] : [];
const text = tree => tree && typeof tree==='object'
  ? tree.children.flat(Infinity).map(text).join('') : String(tree||'');
const find = (tree,type,label) => {
  const match=nodes(tree).find(n=>n.type===type&&(!label||text(n)===label));
  assert.ok(match,`missing ${type} ${label||''}`);return match;
};
let imports=0;

async function mount(t,{respond,selfExtra={},peerExtra={}}={}) {
  let plugin,locale,slot,position,effects,states=[];
  const originalWindow=globalThis.window,originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;});
  globalThis.window={__ModuleLoader__:{load:p=>{plugin=p;}}};
  await import(`../client.js?test=${++imports}`);
  const react={
    createElement:(type,props,...children)=>({type,props:props||{},children}),
    useState(value){const i=position++;if(!(i in states))states[i]=value;return [states[i],x=>{states[i]=typeof x==='function'?x(states[i]):x;}];},
    useRef(value){return this.useState({current:value})[0];},
    useId:()=> 'test',useSyncExternalStore(){},
    useEffect(fn,deps){const i=position++;if(!states[i]||deps.some((v,j)=>v!==states[i][j]))effects.push(fn);states[i]=deps;}
  };
  plugin.factory(()=>react).apply({effect:fn=>fn(),locale:{register:(_,v)=>{locale=v.zh;},bind:()=>k=>{assert.ok(locale[k],`missing translation: ${k}`);return locale[k];}},
    slots:{inject:(_,fn)=>fn(),register:({name},render)=>{if(name==='conversation.view')slot=render;}}});
  const self={memberId:'lead:session-AAA',agentId:'session-AAA',instanceId:'lead',displayName:'主实例',localProject:'本地工程',localConversation:'私有标题',online:true,...selfExtra};
  const peer={memberId:'peer:session-BBB',agentId:'session-BBB',instanceId:'peer',displayName:'主实例',projectName:'游戏',conversationName:'关卡',online:false,access:'review',...peerExtra};
  const requests=[];
  globalThis.fetch=async(_,opt)=>{
    const request=JSON.parse(opt.body),args=request.args;
    requests.push(request);
    const custom=respond?.(request,{self,peer});
    if(custom?.error)return {status:200,json:async()=>({ok:false,code:custom.error})};
    const value=custom??(request.action==='status'?{configured:true,generation:'g',localTeams:[],instanceId:'lead',enrolledSessionIds:[self.agentId]}:
      request.action==='edit_member'?{member:{...self,displayName:args.displayName,localConversation:undefined,localProject:undefined}}:
      request.tool==='team_find'?{members:[peer,self],self,member:self,total:2,architecture:null}:
      request.tool==='team_task'?{tasks:[{id:'task1',title:'关卡审查',ownerAgentId:peer.agentId,ownerInstanceId:peer.instanceId,status:'pending'}],total:1}:
      {threads:[],total:0});
    return {status:200,json:async()=>({ok:true,value})};
  };
  async function render(component){
    let view;
    for(let pass=0;pass<3;pass++){
      position=0;effects=[];view=component.type(component.props);
      for(const effect of effects)effect();await tick();
    }
    return view;
  }
  const panel=await render(slot({sessionId:self.agentId}));
  const board=nodes(panel).find(n=>typeof n.type==='function');
  states=[];
  return {refresh:()=>render(board),requests,peer};
}

test('conversation slot: rename, filter, assign and invite keep labels separate from selectors',async t=>{
  const {refresh,requests,peer}=await mount(t);
  let view=await refresh();
  const first=find(view,'article');
  assert.match(text(first),/本地工程 \/ 私有标题/);
  assert.doesNotMatch(text(view),/session-AAA|session-BBB/);
  const pencil=nodes(first).find(n=>n.props.title==='编辑名称');
  pencil.props.onClick();await tick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.props.type==='radio'),false);
  find(view,'input').props.onChange({target:{value:'技术负责人'}});view=await refresh();
  find(view,'form').props.onSubmit({preventDefault(){}});await tick();view=await refresh();
  const edit=requests.find(r=>r.action==='edit_member');
  assert.equal(edit.args.displayName,'技术负责人');
  assert.equal(edit.args.namesOnly,true);
  assert.doesNotMatch(JSON.stringify(edit),/本地工程|私有标题|role|access/);
  assert.match(text(view),/技术负责人/);
  assert.match(text(view),/本地工程 \/ 私有标题/);
  nodes(view).find(n=>n.props.type==='search').props.onChange({target:{value:'关卡'}});view=await refresh();
  assert.equal(nodes(view).filter(n=>n.type==='article').length,1);
  find(view,'button','分派任务').props.onClick();view=await refresh();
  const select=find(view,'select');
  assert.equal(select.props.value,peer.memberId);
  assert.match(text(select),/游戏 \/ 关卡/);
  find(view,'button','取消').props.onClick();view=await refresh();
  assert.match(text(view),/负责人 · 游戏 \/ 关卡/);
  assert.doesNotMatch(text(view),/session-BBB/);
  find(view,'button','成员与角色').props.onClick();view=await refresh();
  find(view,'button','邀请讨论').props.onClick();view=await refresh();
  assert.match(text(view),/游戏 \/ 关卡/);
  assert.equal(requests.filter(r=>r.args?.operationId).length,1);
  assert.equal(requests.filter(r=>r.action==='list_sessions').length,0,'board must not enumerate local conversations');
});

const labelled=(view,label,type)=>find(nodes(view).find(n=>n.type==='label'&&text(n).startsWith(label)),type);

test('member activity distinguishes generating, idle, offline and unknown',async t=>{
  const {refresh}=await mount(t,{selfExtra:{activity:'generating'},peerExtra:{online:true,activity:'idle'}});
  const view=await refresh();
  assert.deepEqual(nodes(view).filter(n=>n.props['data-runtime-status']).map(text),['生成中','空闲']);
});

test('legacy online members remain unknown and offline overrides stale activity',async t=>{
  const {refresh}=await mount(t,{peerExtra:{activity:'generating'}});
  const view=await refresh();
  assert.deepEqual(nodes(view).filter(n=>n.props['data-runtime-status']).map(text),['运行状态未知','离线']);
});

test('task create defaults to append and sends explicit interrupt without changing recipient',async t=>{
  const {refresh,requests,peer}=await mount(t,{respond:r=>r.tool==='team_task'&&r.args.action==='create'?{task:{id:'new',...r.args,status:'pending'}}:undefined});
  let view=await refresh();find(view,'button','分派任务').props.onClick();view=await refresh();
  assert.equal(labelled(view,'任务投递模式','select').props.value,'append');
  labelled(view,'任务标题','input').props.onChange({target:{value:'检查'}});view=await refresh();
  labelled(view,'任务投递模式','select').props.onChange({target:{value:'interrupt'}});view=await refresh();
  await find(view,'button','创建任务').props.onClick();view=await refresh();
  const request=requests.find(r=>r.args?.action==='create');
  assert.equal(request.args.deliveryMode,'interrupt');assert.equal(request.args.ownerAgentId,'lead:session-AAA');
  assert.ok(request.args.operationId);assert.match(text(view),/插话 · 立即送达/);
  assert.ok(peer.memberId);
});

test('task edit preserves existing mode and uses the read revision',async t=>{
  const stored={id:'task1',title:'关卡审查',description:'',ownerAgentId:'session-BBB',ownerInstanceId:'peer',status:'pending',revision:7,blockedBy:[],writeScopes:[],deliveryMode:'interrupt'};
  const {refresh,requests}=await mount(t,{respond:r=>r.tool==='team_task'&&r.args.action==='get'?stored:r.tool==='team_task'&&r.args.action==='update'?{task:{...stored,...r.args}}:undefined});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();find(view,'button','查看与编辑').props.onClick();await tick();view=await refresh();
  assert.equal(labelled(view,'任务投递模式','select').props.value,'interrupt');
  await find(view,'button','保存任务').props.onClick();
  const request=requests.find(r=>r.args?.action==='update');
  assert.equal(request.args.deliveryMode,'interrupt');assert.equal(request.args.expectedRevision,7);assert.equal(request.args.ownerAgentId,undefined);
});

test('confirmation request requires a recipient and emits a stable structured request',async t=>{
  const {refresh,requests,peer}=await mount(t,{respond:r=>r.tool==='team_talk'&&r.args.action==='start'?{result:{id:'thread',topic:r.args.topic,messages:[{text:'',signal:r.args.signal}]}}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();find(view,'button','新建讨论').props.onClick();view=await refresh();
  labelled(view,'讨论主题','input').props.onChange({target:{value:'确认验收'}});view=await refresh();
  labelled(view,'请求成员明确确认','input').props.onChange({target:{checked:true}});view=await refresh();
  assert.equal(find(view,'button','发起讨论').props.disabled,true);
  labelled(view,'确认接收人','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  await find(view,'button','发起讨论').props.onClick();
  const args=requests.find(r=>r.args?.action==='start').args;
  assert.equal(args.toAgentId,peer.memberId);assert.equal(args.signal.status,'requested');assert.ok(args.signal.requestId);assert.ok(args.operationId);
});

test('confirmation response is explicit, targeted and never completes a task',async t=>{
  const original={id:'msg1',senderId:'peer:session-BBB',to:'lead:session-AAA',createdAt:'2026-12-20T00:00:00Z',text:'请确认',signal:{requestId:'req1',status:'requested'}};
  const {refresh,requests}=await mount(t,{respond:r=>r.tool!=='team_talk'?undefined:r.args.action==='threads'?{threads:[{id:'thread',topic:'验收',messageCount:1}],total:1}:r.args.action==='read'?{threadId:'thread',topic:'验收',status:'open',messages:[original]}:r.args.action==='reply'?{result:{id:'msg2',senderId:'lead:session-AAA',createdAt:original.createdAt,text:'',signal:r.args.signal}}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();find(view,'button','阅读回复').props.onClick();await tick();view=await refresh();
  assert.equal(requests.some(r=>r.args?.signal),false);
  labelled(view,'确认说明','textarea').props.onChange({target:{value:'开始检查'}});view=await refresh();
  await find(view,'button','接受请求').props.onClick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.args?.signal).args.signal,{requestId:'req1',status:'accepted',response:'开始检查'});
  assert.ok(find(view,'button','报告完成'));assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='接受请求'),false);
  assert.equal(requests.some(r=>r.tool==='team_task'&&r.args.action==='complete'),false);
});

async function selection(t,{settings=false,writable=true,saved=[],sessions,partial=false,failSave=false,failStatus=false,unchangedGeneration=false,statusExtra={},pick=null}={}){
  const originalWindow=globalThis.window,originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;});
  let plugin,locale,slot,position=0,effects=[],states=[],generation='g1',savedIds=[...saved],didSave=false;
  const requests=[];
  globalThis.window={__ModuleLoader__:{load:p=>{plugin=p;}}};
  await import(`../client.js?test=${++imports}`);
  const react={
    createElement:(type,props,...children)=>({type,props:props||{},children}),
    useState(value){const i=position++;if(!(i in states))states[i]=value;return[states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value;}];},
    useRef(value){return this.useState({current:value})[0];},useId:()=> 'selection-test',useSyncExternalStore(){},
    useEffect(fn,deps){const i=position++;if(!states[i]||deps.some((v,j)=>v!==states[i][j]))effects.push(fn);states[i]=deps;}
  };
  plugin.factory(()=>react).apply({effect:fn=>fn(),locale:{register:(_,value)=>{locale=value.zh;},bind:()=>key=>{assert.ok(locale[key],`missing translation: ${key}`);return locale[key];}},
    slots:{inject:(_,fn)=>fn(),register:({name},render)=>{if(name===(settings?'settings.section':'conversation.view'))slot=render;}}});
  globalThis.fetch=async(_,options)=>{
    const request=JSON.parse(options.body);requests.push(request);
    if(request.action==='pick_directory')return {status:200,json:async()=>({ok:true,value:{path:pick}})};
    if(['migrate','follow_move','resume_move'].includes(request.action)){
      statusExtra={...statusExtra,teamDir:request.teamDir,issue:undefined};generation='g2';
      return {status:200,json:async()=>({ok:true,value:{saved:true,teamDir:request.teamDir}})};
    }
    if(request.action==='set_sessions'){
      if(failSave)return {status:200,json:async()=>({ok:false,code:'SAVE_FAILED'})};
      savedIds=[...request.sessionIds];didSave=true;if(!unchangedGeneration)generation='g2';
      return {status:200,json:async()=>({ok:true,value:{saved:true,enrolledSessionIds:savedIds}})};
    }
    if(request.action==='status'&&didSave&&failStatus)throw new Error('offline');
    const value=request.action==='status'?{configured:true,generation,localTeams:[],instanceId:'local',teamId:'team',teamDir:'C:\\team',writable,enrolledSessionIds:savedIds,...statusExtra}:
      request.action==='list_sessions'?{sessions:sessions||[{id:'current',live:true,projectName:'Project A',conversationName:'Same title'},{id:'other',live:true,projectName:'Project B',conversationName:'Same title'}],enrolledSessionIds:savedIds,partial}:{};
    return {status:200,json:async()=>({ok:true,value})};
  };
  const component=slot({sessionId:'current'});
  const refresh=async()=>{
    let view;
    for(let pass=0;pass<4;pass++){position=0;effects=[];view=component.type(component.props);for(const fn of effects)fn();await tick();}
    return view;
  };
  const check=(view,id,value)=>{
    const label=nodes(view).find(n=>n.type==='label'&&n.props.className==='dc-session-check'&&text(n).includes(id));
    assert.ok(label,`missing session ${id}`);
    find(label,'input').props.onChange({target:{checked:value}});
  };
  return {refresh,requests,check};
}

test('first install or upgrade: explicit multi-select saves before board is enabled',async t=>{
  const {refresh,requests,check}=await selection(t);
  let view=await refresh();
  assert.deepEqual(requests.map(r=>r.action),['status','list_sessions']);
  assert.equal(requests[1].generation,'g1');
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox').every(n=>!n.props.checked),true);
  assert.match(text(view),/首次安装、升级/);
  assert.match(text(view),/当前会话/);
  assert.deepEqual(nodes(view).filter(n=>n.type==='legend').map(text),['Project A','Project B']);
  assert.equal(find(view,'button','进入团队').props.disabled,true);
  check(view,'current',true);view=await refresh();
  check(view,'other',true);view=await refresh();
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false,'checking current session must not mount Board');
  assert.equal(find(view,'button','进入团队').props.disabled,true);
  assert.match(text(view),/选择尚未保存/);
  find(view,'button','保存参与会话').props.onClick();await tick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions'),{action:'set_sessions',generation:'g1',sessionIds:['current','other']});
  const saveIndex=requests.findIndex(r=>r.action==='set_sessions');
  assert.equal(requests[saveIndex+1].action,'status');
  assert.equal(find(view,'button','进入团队').props.disabled,false);
  find(view,'button','进入团队').props.onClick();view=await refresh();
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),true);
});

test('read-only connections block selection and submission before any edits',async t=>{
  const {refresh,requests}=await selection(t,{writable:false});
  const view=await refresh();
  assert.match(text(view),/未提供可写/);
  assert.ok(nodes(view).filter(n=>n.props.type==='checkbox').every(n=>n.props.disabled));
  const save=find(view,'button','保存参与会话');
  assert.equal(save.props.disabled,true);
  await save.props.onClick();
  assert.deepEqual(requests.map(r=>r.action),['status','list_sessions']);
});

test('refreshing the local catalog does not discard or commit the draft',async t=>{
  const {refresh,requests,check}=await selection(t);
  let view=await refresh();
  assert.equal(find(view,'button','保存参与会话').props.disabled,true);
  check(view,'current',true);view=await refresh();
  await find(view,'button','重新读取会话').props.onClick();view=await refresh();
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox'&&n.props.checked).length,1);
  assert.equal(find(view,'button','进入团队').props.disabled,true);
  assert.equal(find(view,'button','保存参与会话').props.disabled,false);
  assert.deepEqual(requests.map(r=>r.action),['status','list_sessions','list_sessions']);
});

test('settings selector preserves saved offline IDs, supports search, undo and empty save',async t=>{
  const {refresh,requests,check}=await selection(t,{settings:true,saved:['old-offline'],partial:true});
  let view=await refresh();
  assert.match(text(view),/old-offline/);
  assert.match(text(view),/不可用 \/ 已保存/);
  assert.match(text(view),/部分会话未能读取/);
  check(view,'current',true);view=await refresh();
  find(view,'button','撤销未保存的更改').props.onClick();view=await refresh();
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox'&&n.props.checked).length,1);
  find(view,'input').props.onChange({target:{value:'Project B'}});view=await refresh();
  assert.deepEqual(nodes(view).filter(n=>n.type==='legend').map(text),['Project B']);
  find(view,'input').props.onChange({target:{value:''}});view=await refresh();
  check(view,'old-offline',false);view=await refresh();
  find(view,'button','保存参与会话').props.onClick();await tick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,[]);
  assert.match(text(view),/参与会话已保存/);
});

test('an enrolled conversation can return from board to settings and revoke sessions',async t=>{
  const {refresh,requests,check}=await selection(t,{saved:['current','old-offline']});
  let view=await refresh();
  const board=nodes(view).find(n=>typeof n.type==='function');
  assert.ok(board);
  assert.deepEqual(requests.map(r=>r.action),['status']);
  board.props.openSetup();view=await refresh();
  assert.equal(requests.at(-1).action,'list_sessions');
  assert.match(text(view),/old-offline/);
  check(view,'current',false);view=await refresh();
  assert.equal(find(view,'button','进入团队').props.disabled,true);
  check(view,'old-offline',false);view=await refresh();
  find(view,'button','保存参与会话').props.onClick();await tick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,[]);
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
});

for(const failure of ['failSave','failStatus','unchangedGeneration'])test(`save failure stays on selection and retains draft: ${failure}`,async t=>{
  const {refresh,check}=await selection(t,{[failure]:true});
  let view=await refresh();check(view,'current',true);view=await refresh();
  find(view,'button','保存参与会话').props.onClick();await tick();view=await refresh();
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox'&&n.props.checked).length,1);
  assert.equal(find(view,'button','进入团队').props.disabled,true);
  assert.ok(nodes(view).some(n=>n.props.role==='alert'));
});

test('selector enforces 200 sessions without blocking removal',async t=>{
  const sessions=Array.from({length:201},(_,i)=>({id:`session-${i}`,live:true}));
  const {refresh}=await selection(t,{settings:true,saved:sessions.slice(0,200).map(s=>s.id),sessions});
  const view=await refresh();
  const boxes=nodes(view).filter(n=>n.props.type==='checkbox');
  assert.equal(boxes.filter(n=>n.props.checked&&!n.props.disabled).length,200);
  assert.equal(boxes.filter(n=>!n.props.checked&&n.props.disabled).length,1);
});

test('directory migration uses explicit target and protects dirty enrollment',async t=>{
  const {refresh,requests,check}=await selection(t,{statusExtra:{teamDir:'C:\\team',canPick:true,canOpen:true,defaultWorkDir:'C:\\workspace'}});
  let view=await refresh();
  const targetLabel=nodes(view).find(n=>n.type==='label'&&text(n).includes('新的团队目录'));
  const target=targetLabel&&nodes(targetLabel).find(n=>n.type==='input');
  assert.ok(target);
  target.props.onChange({target:{value:'C:\\new-team'}}); view=await refresh();
  assert.equal(find(view,'button','确认迁移').props.disabled,true);
  const consent=nodes(view).find(n=>n.type==='label'&&text(n).includes('升级并暂停'));
  find(consent,'input').props.onChange({target:{checked:true}});view=await refresh();
  check(view,'current',true);view=await refresh();
  assert.equal(find(view,'button','确认迁移').props.disabled,true);
  check(view,'current',false);view=await refresh();
  assert.equal(find(view,'button','确认迁移').props.disabled,false);
  await find(view,'button','确认迁移').props.onClick(); view=await refresh();
  assert.match(text(view),/已连接新目录/);
  const move=requests.find(r=>r.action==='migrate');
  assert.equal(move.teamDir,'C:\\new-team');
  assert.equal(move.generation,'g1');
  assert.equal(move.teamId,'team');
  assert.equal(move.instanceId,'local');
});

test('moved status offers read-only follow target and hides enrollment controls',async t=>{
  const {refresh,requests}=await selection(t,{statusExtra:{issue:{code:'TEAM_MOVED'},movedTo:'C:\\moved',canPick:false}});
  const view=await refresh();
  assert.match(text(view),/C:\\moved/);
  assert.equal(nodes(view).some(n=>n.props.type==='checkbox'),false);
  assert.equal(nodes(view).some(n=>n.type==='input'&&n.props.placeholder==='新的团队目录'),false);
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='保存项目目录'),false);
  await find(view,'button','确认连接新目录').props.onClick();
  assert.equal(requests.find(r=>r.action==='follow_move').teamDir,'C:\\moved');
});

test('creation shows both defaults and routes a native pick only to the chosen project field',async t=>{
  const {refresh,requests}=await selection(t,{settings:true,pick:'C:\\game',statusExtra:{configured:false,teamId:'',teamDir:'',canPick:true,defaultDir:'data-default',defaultWorkDir:'project-default'}});
  let view=await refresh();
  assert.match(text(view),/data-default/);assert.match(text(view),/project-default/);
  const pick=nodes(view).find(n=>n.type==='button'&&n.props['aria-label']?.includes('共享项目目录'));
  await pick.props.onClick();view=await refresh();
  find(view,'form').props.onSubmit({preventDefault(){}});await tick();
  const request=requests.find(r=>r.action==='create');
  assert.equal(request.workDir,'C:\\game');assert.equal(request.teamDir,'');
});

test('local discovery suggests join without sending a mutation and preserves a manually pasted path on refresh',async t=>{
  const {refresh,requests}=await selection(t,{settings:true,statusExtra:{configured:false,teamId:'',teamDir:'',localTeams:[{teamDir:'C:\\known-team',teamId:'known',teamName:'Known team'}]}});
  let view=await refresh();
  assert.equal(find(view,'select').props.value,'C:\\known-team');
  assert.deepEqual(requests.map(r=>r.action),['status']);
  const input=nodes(view).find(n=>n.type==='input'&&n.props.placeholder==='粘贴另一个实例复制的团队目录');
  input.props.onChange({target:{value:'D:\\manually-pasted'}});
  view=await refresh();
  await find(view,'button','重新检查').props.onClick();view=await refresh();
  assert.equal(nodes(view).find(n=>n.type==='input'&&n.props.placeholder==='粘贴另一个实例复制的团队目录').props.value,'D:\\manually-pasted');
  find(view,'form').props.onSubmit({preventDefault(){}});await tick();
  assert.equal(requests.find(r=>r.action==='join').teamDir,'D:\\manually-pasted');
  assert.equal(requests.some(r=>r.action==='set_sessions'),false);
});
