import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { ARCHITECTURE_TEMPLATES } from '../collaboration.js';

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

async function mount(t,{respond,selfExtra={},peerExtra={},sessions,openSetup}={}) {
  let plugin,locale,slot,position,effects,states=[],cleanups=new Map();
  const timers=new Map(),listeners=new Map();let nextTimer=0,intersection;
  t.mock.method(globalThis,'setInterval',(fn,ms)=>{assert.equal(ms,5000);timers.set(++nextTimer,fn);return nextTimer;});
  t.mock.method(globalThis,'clearInterval',id=>timers.delete(id));
  const originalDocument=globalThis.document,originalObserver=globalThis.IntersectionObserver;
  const doc={hidden:false,addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:(key,fn)=>{if(listeners.get(key)===fn)listeners.delete(key);}};
  globalThis.document=doc;
  globalThis.IntersectionObserver=class {constructor(fn){intersection=fn;}observe(){}disconnect(){intersection=null;}};
  const dispose=()=>{for(const cleanup of cleanups.values())cleanup?.();cleanups.clear();};
  t.after(()=>{dispose();if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;if(originalObserver===undefined)delete globalThis.IntersectionObserver;else globalThis.IntersectionObserver=originalObserver;});
  const originalWindow=globalThis.window,originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;});
  globalThis.window={__ModuleLoader__:{load:p=>{plugin=p;}}};
  await import(`../client.js?test=${++imports}`);
  const react={
    createElement:(type,props,...children)=>({type,props:props||{},children}),
    useState(value){const i=position++;if(!(i in states))states[i]=value;return [states[i],x=>{states[i]=typeof x==='function'?x(states[i]):x;}];},
    useRef(value){return this.useState({current:value})[0];},
    useId:()=> 'test',useSyncExternalStore(){},
    useEffect(fn,deps){const i=position++;if(!states[i]||deps.some((v,j)=>v!==states[i][j]))effects.push(()=>{cleanups.get(i)?.();cleanups.set(i,fn());});states[i]=deps;}
  };
  plugin.factory(()=>react).apply({get:key=>key==='sessions'?sessions:undefined,effect:fn=>fn(),locale:{register:(_,v)=>{locale=v.zh;},bind:()=>k=>{assert.ok(locale[k],`missing translation: ${k}`);return locale[k];}},
    slots:{inject:(_,fn)=>fn(),register:({name},render)=>{if(name==='conversation.view')slot=render;}}});
  const self={memberId:'lead:session-AAA',agentId:'session-AAA',instanceId:'lead',displayName:'主实例',localProject:'本地工程',localConversation:'私有标题',online:true,...selfExtra};
  const peer={memberId:'peer:session-BBB',agentId:'session-BBB',instanceId:'peer',displayName:'主实例',projectName:'游戏',conversationName:'关卡',online:false,access:'review',...peerExtra};
  const requests=[];
  globalThis.fetch=async(_,opt)=>{
    const request=JSON.parse(opt.body),args=request.args;
    requests.push(request);
    const custom=await respond?.(request,{self,peer,signal:opt.signal});
    if(custom?.error)return {status:200,json:async()=>({ok:false,code:custom.error})};
    const value=custom??(request.action==='status'?{configured:true,generation:'g',localTeams:[],instanceId:'lead',enrolledSessionIds:[self.agentId]}:
      request.action==='edit_member'?{member:{...self,displayName:args.displayName,localConversation:undefined,localProject:undefined}}:
      request.tool==='team_find'?{members:[peer,self],self,member:self,total:2,architecture:null}:
      request.tool==='team_task'?{tasks:[{id:'task1',title:'关卡审查',ownerAgentId:peer.agentId,ownerInstanceId:peer.instanceId,status:'pending'}],total:1}:
      request.tool==='team_workspace'?{locks:[],total:0}:
      {threads:[],total:0});
    return {status:200,json:async()=>({ok:true,value:structuredClone(value)})};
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
  if(openSetup)board.props.openSetup=openSetup;
  dispose();states=[];
  return {refresh:()=>render(board),requests,peer,dispose,timers,listeners,
    pulse:async()=>{for(const fn of timers.values())fn();await tick();},
    hide:value=>{doc.hidden=value;listeners.get('visibilitychange')?.();},
    showPanel:value=>intersection?.([{isIntersecting:value}])};
}

const syncToggle = view => nodes(view).find(n=>n.type==='input'&&n.props['aria-label']==='自动更新');
function changeClock(t){
  const pending=new Map();let serial=0;
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{assert.equal(ms,150);pending.set(++serial,fn);return serial;});
  t.mock.method(globalThis,'clearTimeout',id=>pending.delete(id));
  return async(count=1)=>{
    assert.equal(pending.size,count);
    for(const [id,fn] of pending){pending.delete(id);void fn();}
    await tick();
  };
}

test('conditional reads resume from the last applied page and cancel on hide, switch, edit and unmount',async t=>{
  const advance=changeClock(t), waits=[];
  const {refresh,requests,timers,hide,dispose}=await mount(t,{respond:(r,{self,peer,signal})=>{
    if(!r.tool)return;
    if(r.afterChange!==undefined){
      const wait=Promise.withResolvers();waits.push({...wait,signal});return wait.promise;
    }
    if(r.tool==='team_find')return {members:[peer,self],self,total:2,architecture:null,changeToken:0};
    if(r.tool==='team_task')return {tasks:[],total:0,changeToken:7};
    if(r.tool==='team_talk')return {threads:[],total:0,changeToken:8};
  }});
  let view=await refresh();assert.match(text(view),/自动更新 · 有变化时/);assert.equal(timers.size,0);
  await advance();assert.equal(requests.at(-1).afterChange,0);await advance(0);
  hide(true);await refresh();assert.ok(waits[0].signal.aborted);await advance(0);
  hide(false);view=await refresh();await advance();assert.equal(requests.at(-1).afterChange,0);
  waits[0].resolve({error:'STALE_TEAM'});await tick();view=await refresh();assert.equal(syncToggle(view).props.checked,true);
  find(view,'button','任务看板').props.onClick();view=await refresh();assert.ok(waits[1].signal.aborted);
  await advance();assert.equal(requests.at(-1).afterChange,7);
  waits[2].resolve({tasks:[{id:'1',title:'新任务',status:'pending'}],total:1,changeToken:9});await tick();view=await refresh();
  assert.match(text(view),/新任务/);await advance();assert.equal(requests.at(-1).afterChange,9);
  find(view,'button','创建任务').props.onClick();view=await refresh();assert.ok(waits[3].signal.aborted);
  labelled(view,'任务标题','input').props.onChange({target:{value:'保留草稿'}});
  waits[3].resolve({tasks:[],total:0,changeToken:10});await tick();view=await refresh();await advance(0);
  assert.equal(labelled(view,'任务标题','input').props.value,'保留草稿');
  find(view,'button','取消').props.onClick();view=await refresh();await advance(0);
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();await advance();assert.equal(requests.at(-1).afterChange,9);
  find(view,'button','讨论').props.onClick();await refresh();assert.ok(waits[4].signal.aborted);
  await advance();assert.equal(requests.at(-1).args.action,'threads');assert.equal(requests.at(-1).afterChange,8);
  dispose();assert.ok(waits[5].signal.aborted);await advance(0);
  assert.ok(requests.every(r=>!r.args?.operationId));
});

test('conditional reads fall back on error, recover, and never delay a manual refresh',async t=>{
  const advance=changeClock(t);let active, token=3;
  const {refresh,requests,pulse,timers}=await mount(t,{respond:(r,{self,signal})=>{
    if(!r.tool)return;
    if(r.afterChange===3)return {error:'OFFLINE'};
    if(r.afterChange!==undefined){active={signal,...Promise.withResolvers()};return active.promise;}
    return {members:[self],self,total:1,architecture:null,changeToken:token++};
  }});
  await refresh();await advance();let view=await refresh();assert.match(text(view),/自动更新失败/);assert.equal(timers.size,1);
  await advance(0);await pulse();assert.equal(requests.at(-1).afterChange,undefined);
  view=await refresh();await advance();assert.equal(timers.size,0);assert.equal(requests.at(-1).afterChange,4);
  await find(view,'button','刷新').props.onClick();view=await refresh();assert.ok(active.signal.aborted);
  assert.equal(requests.at(-1).afterChange,undefined);await advance();assert.equal(requests.at(-1).afterChange,5);
  syncToggle(view).props.onChange({target:{checked:false}});await refresh();assert.ok(active.signal.aborted);await advance(0);
});

test('auto-update polls only the open panel, remains silent, and cleans up on exit',async t=>{
  const {refresh,requests,pulse,dispose,timers,listeners}=await mount(t);
  let view=await refresh();
  assert.equal(syncToggle(view).props.checked,true);
  assert.match(text(view),/自动更新 · 约 5 秒/);
  for(const [label,tool] of [['成员与角色','team_find'],['任务看板','team_task'],['讨论','team_talk'],['建议锁','team_workspace']]){
    find(view,'button',label).props.onClick();view=await refresh();const before=requests.length;
    await pulse();view=await refresh();
    assert.equal(requests.length,before+1);assert.equal(requests.at(-1).tool,tool);
    assert.equal(requests.at(-1).action,'perform');
    assert.equal(nodes(view).some(n=>n.type==='button'&&n.props.disabled),false);
  }
  assert.equal(requests.some(r=>r.args?.operationId||r.action==='list_sessions'),false);
  dispose();assert.equal(timers.size,0);assert.equal(listeners.size,0);
  const count=requests.length;await pulse();assert.equal(requests.length,count);
});

test('auto-update pauses by choice, document visibility and panel visibility, then resumes',async t=>{
  const {refresh,requests,pulse,hide,showPanel}=await mount(t);let view=await refresh();
  const count=requests.length;
  syncToggle(view).props.onChange({target:{checked:false}});view=await refresh();await pulse();
  assert.equal(requests.length,count);assert.equal(syncToggle(view).props.checked,false);
  syncToggle(view).props.onChange({target:{checked:true}});view=await refresh();
  hide(true);view=await refresh();await pulse();assert.equal(requests.length,count);
  assert.match(text(view),/面板不可见/);
  hide(false);view=await refresh();await pulse();view=await refresh();assert.equal(requests.length,count+1);
  showPanel(false);view=await refresh();await pulse();assert.equal(requests.length,count+1);
  showPanel(true);view=await refresh();await pulse();assert.equal(requests.length,count+2);
});

test('automatic reads never stack, disable controls, or replace the successful timestamp on failure',async t=>{
  let release,delayed=false,fail=false,clock='10:00:00';
  t.mock.method(Date.prototype,'toLocaleTimeString',()=>clock);
  const {refresh,requests,pulse}=await mount(t,{respond:r=>{
    if(r.tool==='team_find'&&r.args.action==='list'){
      if(delayed)return new Promise(resolve=>{release=resolve;});
      if(fail)return {error:'OFFLINE'};
    }
  }});
  let view=await refresh();delayed=true;await pulse();view=await refresh();const count=requests.length;
  assert.equal(find(view,'button','刷新').props.disabled,false);
  await pulse();await pulse();assert.equal(requests.length,count);
  release({error:'OFFLINE'});await tick();view=await refresh();
  assert.match(text(view),/自动更新失败/);assert.match(text(view),/10:00:00/);
  assert.equal(nodes(view).some(n=>n.props.role==='alert'),false);
  delayed=false;fail=true;await pulse();view=await refresh();assert.match(text(view),/10:00:00/);
  fail=false;clock='10:00:20';await pulse();view=await refresh();
  assert.doesNotMatch(text(view),/自动更新失败/);assert.match(text(view),/10:00:20/);
});

test('stale team stops background reads across tabs instead of switching teams or retrying writes',async t=>{
  let stale=false;
  const {refresh,pulse,requests}=await mount(t,{respond:r=>stale&&r.tool?{error:'STALE_TEAM'}:undefined});
  let view=await refresh();
  find(view,'button','任务看板').props.onClick();view=await refresh();
  stale=true;await pulse();view=await refresh();const last=requests.length;
  assert.match(text(view),/连接已变更，请重新打开团队页/);
  assert.match(text(view),/关卡审查/);
  assert.equal(syncToggle(view).props.disabled,true);
  find(view,'button','成员与角色').props.onClick();view=await refresh();
  await pulse();await pulse();assert.equal(requests.length,last);
  assert.equal(requests.filter(r=>r.action==='status').length,1);
  assert.equal(requests.some(r=>r.args?.operationId),false);
  assert.match(text(view),/连接已变更/);
});

test('silent refresh excludes cold title reads, preserves local labels and never forwards private titles',async t=>{
  const {refresh,pulse,requests}=await mount(t,{respond:(r,{self,peer})=>{
    if(r.tool!=='team_find')return;
    const local={...self,localConversation:r.knownTitleIds?undefined:'只在本机可见'};
    return {members:[local,{...peer,agentId:self.agentId,memberId:'peer:'+self.agentId,conversationName:''}],self:local,architecture:null,total:2};
  }});
  let view=await refresh();assert.equal(requests.at(-1).knownTitleIds,undefined);
  await pulse();view=await refresh();
  assert.deepEqual(requests.at(-1).knownTitleIds,['session-AAA']);
  const cards=nodes(view).filter(n=>n.type==='article');
  assert.match(text(cards[0]),/只在本机可见/);
  assert.doesNotMatch(text(cards[1]),/只在本机可见/);
  await find(view,'button','刷新').props.onClick();
  assert.equal(requests.at(-1).knownTitleIds,undefined);
  assert.doesNotMatch(JSON.stringify(requests),/只在本机可见/);
});

test('late automatic results cannot overwrite a subsequent manual refresh or survive unmount',async t=>{
  let release,delay=false;
  const {refresh,requests,pulse,dispose}=await mount(t,{respond:(r,{self,peer})=>{
    if(r.tool==='team_find'&&r.args.action==='list')return delay
      ?new Promise(resolve=>{release=resolve;})
      :{members:[{...self,displayName:'最新手动读取'},peer],self:{...self,displayName:'最新手动读取'},architecture:null,total:2};
  }});
  let view=await refresh();delay=true;await pulse();delay=false;
  await find(view,'button','刷新').props.onClick();view=await refresh();
  release({members:[],self:null,architecture:null,total:0});await tick();view=await refresh();
  assert.match(text(view),/最新手动读取/);
  delay=true;await pulse();dispose();const count=requests.length;
  release({members:[],self:null,architecture:null,total:0});await tick();
  await pulse();assert.equal(requests.length,count);
});

test('pending automatic reads cannot undo later writes and successful background refresh keeps notices',async t=>{
  let delay=false,release,saved;
  const {refresh,pulse}=await mount(t,{respond:r=>{
    if(r.tool!=='team_task')return;
    if(r.args.action==='create'){saved={id:'created',title:r.args.title,status:'pending'};return {task:saved};}
    if(delay)return new Promise(resolve=>{release=resolve;});
    if(saved)return {tasks:[saved],total:1};
  }});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();delay=true;await pulse();
  find(view,'button','创建任务').props.onClick();view=await refresh();
  labelled(view,'任务标题','input').props.onChange({target:{value:'保留创建'}});view=await refresh();
  await find(view,'button','创建任务').props.onClick();view=await refresh();
  release({tasks:[],total:0});await tick();view=await refresh();assert.match(text(view),/保留创建/);
  assert.match(text(view),/任务已保存/);delay=false;await pulse();view=await refresh();
  assert.match(text(view),/任务已保存.*最近一次读取/);
});

test('automatic responses from an old tab are ignored and manual errors remain visible',async t=>{
  let delay=false,release,fail=false;
  const {refresh,requests,pulse}=await mount(t,{respond:r=>{
    if(r.tool==='team_find'&&r.args.action==='list'&&delay)return new Promise(resolve=>{release=resolve;});
    if(r.tool==='team_task'&&fail)return {error:'OFFLINE'};
  }});
  let view=await refresh();delay=true;await pulse();find(view,'button','任务看板').props.onClick();view=await refresh();
  release({members:[],self:null,architecture:null,total:0});await tick();view=await refresh();
  delay=false;find(view,'button','成员与角色').props.onClick();view=await refresh();
  assert.equal(nodes(view).filter(n=>n.type==='article').length,2);
  find(view,'button','任务看板').props.onClick();view=await refresh();fail=true;
  await find(view,'button','刷新').props.onClick();view=await refresh();const error=text(nodes(view).find(n=>n.props.role==='alert'));
  assert.match(error,/OFFLINE/);fail=false;await pulse();view=await refresh();
  assert.equal(text(nodes(view).find(n=>n.props.role==='alert')),error);
  assert.equal(requests.at(-1).tool,'team_task');
});

test('automatic updates protect task drafts and multi-page browsing until an explicit refresh',async t=>{
  const {refresh,requests,pulse}=await mount(t,{respond:r=>r.tool==='team_task'&&r.args.action==='list'?
    {tasks:[{id:r.args.afterTaskId?'b':'a',title:'待处理',status:'pending'}],total:2,truncated:!r.args.afterTaskId,nextAfterTaskId:'a'}:undefined});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  find(view,'button','创建任务').props.onClick();view=await refresh();
  labelled(view,'任务标题','input').props.onChange({target:{value:'保留草稿'}});view=await refresh();const before=requests.length;
  await pulse();view=await refresh();assert.equal(requests.length,before);
  assert.equal(labelled(view,'任务标题','input').props.value,'保留草稿');assert.match(text(view),/编辑中，已暂停/);
  find(view,'button','成员与角色').props.onClick();view=await refresh();await pulse();
  assert.equal(requests.length,before+1);assert.equal(requests.at(-1).tool,'team_find');
  find(view,'button','任务看板').props.onClick();view=await refresh();
  assert.equal(labelled(view,'任务标题','input').props.value,'保留草稿');
  find(view,'button','取消').props.onClick();view=await refresh();
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  await find(view,'button','加载更多').props.onClick();view=await refresh();const paged=requests.length;
  await pulse();view=await refresh();assert.equal(requests.length,paged);
  assert.equal(nodes(view).filter(n=>n.type==='article').length,2);
  await find(view,'button','刷新').props.onClick();view=await refresh();await pulse();
  assert.equal(requests.length,paged+2);
});

test('automatic updates pause for member edits, folded dirty profile and open discussions',async t=>{
  const {refresh,requests,pulse}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads:[{id:'thread',topic:'长讨论'}],total:1}:r.args?.action==='read'?{threadId:'thread',messages:[],truncated:true}:undefined});
  let view=await refresh();const pencil=nodes(view).find(n=>n.props.title==='编辑名称');
  await pencil.props.onClick();view=await refresh();let before=requests.length;
  await pulse();assert.equal(requests.length,before);
  find(view,'button','取消').props.onClick();view=await toggleSection(refresh,'当前会话的团队名片');
  labelled(view,'公开介绍','textarea').props.onChange({target:{value:'名片草稿'}});view=await toggleSection(refresh,'当前会话的团队名片');before=requests.length;
  await pulse();assert.equal(requests.length,before);
  view=await toggleSection(refresh,'当前会话的团队名片');assert.equal(labelled(view,'公开介绍','textarea').props.value,'名片草稿');
  await find(view,'button','保存').props.onClick();view=await toggleSection(refresh,'当前会话的团队名片');
  find(view,'button','讨论').props.onClick();view=await refresh();await find(view,'button','阅读回复').props.onClick();view=await refresh();before=requests.length;
  await pulse();assert.equal(requests.length,before);assert.ok(find(view,'button','加载更多'));
});

test('all finished tasks stay folded, keep explicit expansion on refresh, and do not overclaim truncated results',async t=>{
  let truncated=false;
  const {refresh,pulse}=await mount(t,{respond:r=>r.tool==='team_task'?{tasks:[{id:'done',title:'已结束',status:'completed'}],total:15,truncated,nextAfterTaskId:'done'}:undefined});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  assert.match(text(view),/当前没有待处理任务/);let history=find(view,'details');assert.equal(history.props.open,false);
  history.props.onToggle({currentTarget:{open:true}});view=await refresh();await pulse();view=await refresh();
  assert.equal(find(view,'details').props.open,true);
  await find(view,'button','刷新').props.onClick();view=await refresh();assert.equal(find(view,'details').props.open,true);
  truncated=true;await find(view,'button','刷新').props.onClick();view=await refresh();
  assert.doesNotMatch(text(view),/当前没有待处理任务/);assert.match(text(view),/已加载的记录中没有待处理任务/);
});

test('only needs-my-response confirmation badges use the brand emphasis',async t=>{
  const {refresh}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads:[{id:'needs',topic:'确认',confirmation:{needsReply:1}},{id:'wait',topic:'等待',confirmation:{awaitingReply:1}}],total:2}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  const badges=nodes(view).filter(n=>n.type==='span'&&n.props.className==='dc-board-badge');
  assert.equal(badges.find(n=>text(n).includes('待我确认')).props.style.color,'var(--dsw-alias-brand-primary)');
  assert.equal(badges.find(n=>text(n).includes('等对方确认')).props.style,undefined);
});

test('conversation slot: rename, filter, assign and invite keep labels separate from selectors',async t=>{
  const {refresh,requests,peer}=await mount(t);
  let view=await refresh();
  const first=find(view,'article');
  assert.match(text(first),/本地工程 \/ 私有标题/);
  assert.doesNotMatch(text(view),/session-AAA|session-BBB/);
  const pencil=nodes(first).find(n=>n.props.title==='编辑名称');
  pencil.props.onClick();await tick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.props.type==='radio'),false);
  labelled(view,'显示名称','input').props.onChange({target:{value:'技术负责人'}});view=await refresh();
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
  assert.equal(find(view,'select').props.value,peer.memberId);
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  assert.match(text(view),/负责人 · 游戏 \/ 关卡/);
  assert.doesNotMatch(text(view),/session-BBB/);
  find(view,'button','成员与角色').props.onClick();view=await refresh();
  find(view,'button','邀请讨论').props.onClick();view=await refresh();
  assert.match(text(view),/游戏 \/ 关卡/);
  assert.equal(requests.filter(r=>r.args?.operationId).length,1);
  assert.equal(requests.filter(r=>r.action==='list_sessions').length,0,'board must not enumerate local conversations');
});

const labelled=(view,label,type)=>find(nodes(view).find(n=>n.type==='label'&&text(n).startsWith(label)),type);
async function toggleSection(refresh,key='团队架构与职责分配'){
  const summary=nodes(await refresh()).find(n=>n.type==='summary'&&text(n).startsWith(key));
  assert.ok(summary,key);summary.props.onClick({preventDefault(){}});return refresh();
}

test('board fills local sidebar titles only for this instance, without sending titles or unrelated IDs', async t => {
  let title = '本机\n标题';
  const sessions = { list: { getSnapshot: () => ({ phase:'ready', byId: {
    'session-AAA': { title }, other: { title: 'secret' }
  } }) } };
  const { refresh, requests } = await mount(t, { sessions, selfExtra: { localConversation: undefined },
    peerExtra: { agentId: 'session-AAA', memberId: 'peer:session-AAA', conversationName: undefined } });
  let view = await refresh();
  const cards = () => nodes(view).filter(n => n.type === 'article');
  assert.match(text(cards()[0]), /本机 标题/);
  assert.doesNotMatch(text(cards()[1]), /本机 标题/);
  assert.deepEqual(requests.at(-1).knownTitleIds, ['session-AAA']);
  title = '改名后';
  find(view, 'button', '刷新').props.onClick(); await tick(); view = await refresh();
  assert.match(text(cards()[0]), /改名后/);
  assert.doesNotMatch(JSON.stringify(requests), /本机|标题|other|secret|改名后/);
});

test('roster separates profile labels, duties, permissions and activity',async t=>{
  const {refresh}=await mount(t,{selfExtra:{role:'名片标签测试',activity:'idle'},peerExtra:{access:'read',personalRole:{name:'个人审校'}}});
  const view=await refresh();
  const [self,peer]=nodes(view).filter(n=>n.type==='article');
  assert.match(text(self),/空闲.*未分配职责\(使用默认\)协作模式/);
  assert.doesNotMatch(text(self),/名片标签测试|成员权限/);
  assert.match(text(peer),/个人审校只读模式/);
  assert.match(text(await toggleSection(refresh,'当前会话的团队名片')),/当前会话的团队名片.*不是项目介绍/);
  await find(self,'button','编辑角色与权限').props.onClick();
  assert.match(text(await refresh()),/协作模式/);
});

for(const template of ['software','game'])test(`preview and submitted ${template} cards match Host templates`,async t=>{
  const {refresh,requests}=await mount(t,{respond:r=>r.args?.action==='set_architecture'?{architecture:{...r.args,revision:1}}:undefined});
  let view=await toggleSection(refresh);
  labelled(view,'选择方案','select').props.onChange({target:{value:template}});view=await refresh();
  for(const role of ARCHITECTURE_TEMPLATES[template]){
    const preview=nodes(view).find(n=>n.props.className==='dc-role-row'&&text(n).startsWith(role.name));
    assert.ok(preview&&text(preview).includes(role.goal)&&role.deliverables.every(s=>text(preview).includes(s)));
  }
  assert.deepEqual(requests.filter(r=>r.tool).map(r=>r.args.action),['list']);
  await find(view,'button','保存职责清单').props.onClick();
  assert.deepEqual(requests.at(-1).args.roles,ARCHITECTURE_TEMPLATES[template]);
  assert.equal(requests.at(-1).args.template,template);
});

test('blank role drafts validate, preview and save before an explicit member assignment',async t=>{
  const {refresh,requests,peer}=await mount(t,{respond:(r,{peer})=>{
    if(r.args?.action==='set_architecture')return {architecture:{...r.args,revision:1}};
    if(r.args?.action==='assign_role')return {architectureRevision:2,member:{...peer,assignedRoleId:r.args.role}};
  }});
  let view=await toggleSection(refresh);
  const click=async name=>{const b=find(view,'button',name);assert.ok(!b.props.disabled,name);await b.props.onClick();view=await refresh();};
  const input=async (key,tag,value)=>{labelled(view,key,tag).props.onChange({target:{value}});view=await refresh();};
  await input('选择方案','select','blank');await click('添加职责');
  assert.ok(find(view,'button','保存职责清单').props.disabled);
  await input('角色名称','input','灯光设计');await input('职责与目标','textarea','设计光照');
  await input('交付物','textarea','a\n'.repeat(9));assert.ok(find(view,'button','保存职责清单').props.disabled);
  await input('交付物','textarea','灯光方案\n\n色卡');await click('预览职责');
  assert.match(text(view),/灯光设计设计光照交付物 · 灯光方案、色卡/);
  await click('编辑职责');await click('添加职责');
  nodes(view).filter(n=>n.type==='input'&&n.props.maxLength===100).at(-1).props.onChange({target:{value:'灯光设计'}});view=await refresh();
  assert.match(text(view),/职责名称重复/);assert.ok(find(view,'button','保存职责清单').props.disabled);
  nodes(view).filter(n=>n.type==='button'&&text(n)==='移除职责').at(-1).props.onClick();view=await refresh();
  assert.equal(requests.filter(r=>r.args?.operationId).length,0);
  await click('保存职责清单');const saved=requests.at(-1).args;
  assert.equal(saved.expectedRevision,0);assert.equal(saved.template,'blank');
  const id=saved.roles[0].id;assert.ok(id);assert.deepEqual(saved.roles,[{id,name:'灯光设计',goal:'设计光照',deliverables:['灯光方案','色卡']}]);
  await input('成员','select',peer.memberId);await input('团队角色','select',id);await click('分配团队职责');
  assert.equal(requests.at(-1).args.expectedRevision,1);assert.equal(requests.at(-1).args.role,id);
  assert.equal(requests.at(-1).args.memberId,peer.memberId);
  assert.match(text(view),/灯光设计审查模式（可回帖）/);
});

test('role rename keeps IDs, switch and removal require confirmation, stale drafts cannot overwrite teammates',async t=>{
  let revision=3;
  const {refresh,requests}=await mount(t,{selfExtra:{assignedRoleId:'lead'},respond:(r,{self,peer})=>{
    if(r.args?.action==='list')return {self,members:[self,peer],architecture:{template:'software',roles:ARCHITECTURE_TEMPLATES.software,revision}};
    if(r.args?.action==='set_architecture')return {architecture:{...r.args,revision:++revision}};
  }});
  let view=await toggleSection(refresh);
  const click=async key=>{await find(view,'button',key).props.onClick();view=await refresh();};
  await click('编辑职责');labelled(view,'角色名称','input').props.onChange({target:{value:'负责人'}});view=await refresh();
  await click('保存职责清单');assert.equal(requests.at(-1).args.roles[0].id,'lead');assert.equal(requests.at(-1).args.expectedRevision,3);
  assert.match(text(find(view,'article')),/负责人协作模式/);
  labelled(view,'选择方案','select').props.onChange({target:{value:'game'}});view=await refresh();
  assert.match(text(view),/清空所有团队职责分配/);assert.ok(find(view,'button','保存职责清单').props.disabled);
  await click('取消修改');await click('编辑职责');await click('移除职责');
  assert.match(text(view),/将被撤销： 负责人/);assert.ok(find(view,'button','保存职责清单').props.disabled);
  labelled(view,'我确认撤销','input').props.onChange({target:{checked:true}});view=await refresh();
  assert.equal(find(view,'button','保存职责清单').props.disabled,false);
  revision++;await click('刷新');assert.match(text(view),/团队分工已更新/);assert.ok(find(view,'button','保存职责清单').props.disabled);
  await click('放弃修改');await click('确定放弃修改？');assert.equal(requests.filter(r=>r.args?.operationId).length,1);
});

test('30 roles use one editor; folding, switching and previewing keep drafts without extra calls',async t=>{
  const roles=Array.from({length:30},(_,i)=>({id:`id-${i}`,name:`岗位 ${i+1}`,goal:'',deliverables:[]}));
  const {refresh,requests}=await mount(t,{respond:(r,{self,peer})=>r.args?.action==='list'?{self,members:[self,peer],architecture:{roles,revision:1,template:'blank'}}:undefined});
  let view=await refresh();
  const count=type=>nodes(view).filter(n=>n.type===type).length;
  assert.equal(count('textarea'),0);assert.equal(count('select'),0);
  assert.equal(nodes(view).filter(n=>n.props.className==='dc-role-row').length,0);
  view=await toggleSection(refresh);
  const click=async key=>{find(view,'button',key).props.onClick();view=await refresh();};
  const input=async (key,tag,value)=>{labelled(view,key,tag).props.onChange({target:{value}});view=await refresh();};
  await click('编辑职责');assert.equal(count('textarea'),2);
  assert.equal(nodes(view).filter(n=>n.props.maxLength===100).length,1);
  assert.ok(find(view,'button','保存职责清单').props.disabled);
  assert.equal(nodes(labelled(view,'正在编辑的职责','select')).filter(n=>n.type==='option').length,30);
  await input('正在编辑的职责','select','29');await input('角色名称','input','');
  await input('正在编辑的职责','select','0');assert.match(text(view),/30\. 新职责 · 需修改/);
  assert.ok(find(view,'button','保存职责清单').props.disabled);
  await click('定位到首个错误');assert.equal(labelled(view,'正在编辑的职责','select').props.value,'29');
  await input('角色名称','input','本地化');view=await toggleSection(refresh);
  assert.match(text(view),/团队架构与职责分配 · 尚未保存/);assert.equal(count('textarea'),0);
  view=await toggleSection(refresh);assert.equal(labelled(view,'角色名称','input').props.value,'本地化');
  await click('预览职责');assert.equal(count('textarea'),0);assert.match(text(view),/本地化/);
  await click('编辑职责');assert.equal(labelled(view,'角色名称','input').props.value,'本地化');
  await input('角色名称','input','岗位 30');assert.ok(find(view,'button','保存职责清单').props.disabled);
  assert.deepEqual(requests.filter(r=>r.tool).map(r=>r.args.action),['list']);
});

test('profile validates labels, protects edits on reload and clears dirty state after saving',async t=>{
  const {refresh,requests}=await mount(t,{respond:(r,{self})=>r.args?.action==='set_profile'?{self:{...self,...r.args}}:undefined});
  const card='当前会话的团队名片';let view=await toggleSection(refresh,card);
  const click=async key=>{await find(view,'button',key).props.onClick();view=await refresh();};
  const type=async value=>{labelled(view,'公开能力','input').props.onChange({target:{value}});view=await refresh();};
  assert.ok(find(view,'button','保存').props.disabled);
  await type('a,'.repeat(21));assert.match(text(view),/最多 20 项/);assert.ok(find(view,'button','保存').props.disabled);
  await type('测试，审查');await click('重新读取');assert.ok(find(view,'button','放弃修改并重新读取？'));
  assert.equal(requests.filter(r=>r.args?.action==='profile').length,0);
  view=await toggleSection(refresh,card);assert.match(text(view),/当前会话的团队名片 · 尚未保存/);
  view=await toggleSection(refresh,card);assert.equal(labelled(view,'公开能力','input').props.value,'测试，审查');
  await click('保存');assert.deepEqual(requests.at(-1).args.capabilities,['测试','审查']);
  assert.ok(find(view,'button','保存').props.disabled);assert.ok(find(view,'button','重新读取'));
  assert.equal(labelled(view,'公开能力','input').props.value,'测试, 审查');
});

test('old Host fallback reads truncated profiles only once and keeps unsaved profile edits',async t=>{
  const {refresh,requests}=await mount(t,{respond:(r,{self,peer})=>{
    if(r.tool!=='team_find')return;
    if(r.args.action==='list')return {members:[self,peer],self:{...self,profileTruncated:true},total:2};
    if(r.args.action==='profile')return {member:{...self,introduction:'full'.repeat(30)}};
  }});
  let view=await toggleSection(refresh,'当前会话的团队名片');
  assert.equal(labelled(view,'公开介绍','textarea').props.value.length,120);
  labelled(view,'公开介绍','textarea').props.onChange({target:{value:'draft'}});view=await refresh();
  await find(view,'button','刷新').props.onClick();view=await refresh();
  assert.equal(labelled(view,'公开介绍','textarea').props.value,'draft');
  assert.deepEqual(requests.filter(r=>r.tool==='team_find').map(r=>r.args.action),['list','architecture','profile','list','architecture']);
});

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
  let view=await refresh();find(nodes(view).filter(n=>n.type==='article')[1],'button','分派任务').props.onClick();view=await refresh();
  assert.match(text(view),/对方离线/);
  assert.equal(labelled(view,'任务投递模式','select').props.value,'append');
  labelled(view,'任务标题','input').props.onChange({target:{value:'检查'}});view=await refresh();
  labelled(view,'任务投递模式','select').props.onChange({target:{value:'interrupt'}});view=await refresh();
  peer.online=true;peer.activity='generating';
  await find(view,'button','刷新成员状态').props.onClick();view=await refresh();
  assert.deepEqual(requests.filter(r=>r.tool==='team_find').map(r=>r.args.action),['list','list']);
  assert.doesNotMatch(text(view),/对方离线/);
  assert.match(text(labelled(view,'委派给','select')),/关卡 · 主实例 · 生成中/);
  assert.equal(labelled(view,'任务标题','input').props.value,'检查');
  await find(view,'button','创建任务').props.onClick();view=await refresh();
  const request=requests.find(r=>r.args?.action==='create');
  assert.equal(request.args.deliveryMode,'interrupt');assert.equal(request.args.ownerAgentId,peer.memberId);
  assert.ok(request.args.operationId);assert.match(text(view),/插话 · 下一步处理/);
  assert.ok(peer.memberId);
});

test('invite exposes the folder without opening session settings; a single invite preselects the confirmation recipient',async t=>{
  const {refresh,requests,peer}=await mount(t,{respond:r=>r.action==='status'?{configured:true,generation:'g',localTeams:[],teamDir:'local-folder',enrolledSessionIds:['session-AAA']}:undefined});
  let view=await refresh();find(view,'button','邀请其他实例').props.onClick();view=await refresh();
  assert.match(text(view),/local-folder/);
  assert.equal(requests.some(r=>r.action==='list_sessions'),false);
  find(view,'button','邀请讨论').props.onClick();view=await refresh();
  labelled(view,'请求成员明确确认','input').props.onChange({target:{checked:true}});view=await refresh();
  assert.equal(labelled(view,'确认接收人','select').props.value,peer.memberId);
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

test('dirty task cannot be finished or discarded in one click',async t=>{
  const stored={id:'task1',title:'检查',description:'',status:'pending',revision:1,blockedBy:[],writeScopes:[]};
  const {refresh,requests}=await mount(t,{respond:r=>r.tool==='team_task'&&r.args.action==='get'?stored:undefined});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  find(view,'button','查看与编辑').props.onClick();await tick();view=await refresh();
  labelled(view,'任务标题','input').props.onChange({target:{value:'更新'}});view=await refresh();
  assert.equal(find(view,'button','完成任务').props.disabled,true);
  find(view,'button','放弃修改').props.onClick();view=await refresh();
  assert.equal(labelled(view,'任务标题','input').props.value,'更新');
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  assert.ok(find(view,'button','查看与编辑'));assert.equal(requests.some(r=>r.args?.operationId),false);
});

test('active tasks come first; cancelling an interrupt draft clears recipient and mode',async t=>{
  const {refresh,peer}=await mount(t,{respond:r=>r.tool==='team_task'?{tasks:[{id:'done',title:'旧事项',status:'completed'},{id:'new',title:'当前事项',status:'pending'}],total:2}:undefined});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  assert.match(text(find(view,'article')),/当前事项/);
  assert.equal(text(find(view,'details')),'已结束的任务 · 1');
  find(view,'details').props.onToggle({currentTarget:{open:true}});view=await refresh();
  assert.match(text(find(view,'details')),/已结束的任务 · 1.*旧事项/);
  find(view,'button','创建任务').props.onClick();view=await refresh();
  labelled(view,'委派给','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  labelled(view,'任务投递模式','select').props.onChange({target:{value:'interrupt'}});view=await refresh();
  find(view,'button','取消').props.onClick();view=await refresh();
  assert.equal(labelled(view,'任务投递模式','select').props.value,'interrupt');
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  find(view,'button','创建任务').props.onClick();view=await refresh();
  assert.equal(labelled(view,'委派给','select').props.value,'');
  labelled(view,'委派给','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  assert.equal(labelled(view,'任务投递模式','select').props.value,'append');
});

test('load more preserves the original priority and merges rows without duplicates',async t=>{
  const item={id:'a',title:'待办',status:'pending'};
  const {refresh,requests}=await mount(t,{respond:r=>r.tool!=='team_task'?undefined:r.args.afterTaskId?
    {tasks:[{...item,status:'completed'},{id:'b',title:'第二页',status:'pending'}],total:2}:
    {tasks:[item],total:2,truncated:true,nextAfterTaskId:'a',nextPriority:0}});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  await find(view,'button','加载更多').props.onClick();view=await refresh();
  assert.equal(requests.at(-1).args.afterPriority,0);
  assert.equal(nodes(view).filter(n=>n.type==='article').length,1);
  find(view,'details').props.onToggle({currentTarget:{open:true}});view=await refresh();
  assert.equal(nodes(view).filter(n=>n.type==='article').length,2);
  assert.match(text(find(view,'article')),/第二页/);
  assert.match(text(find(view,'details')),/待办.*已完成/);
});

test('confirmation is restricted to chosen participants and cancelling clears the invite',async t=>{
  const {refresh,peer}=await mount(t,{respond:(r,{self,peer})=>r.args?.action==='list'?{self,architecture:null,members:[self,peer,{...peer,memberId:'other:abc',agentId:'abc',instanceId:'other',displayName:'另一位'}]}:undefined});
  let view=await refresh();find(view,'button','邀请讨论').props.onClick();view=await refresh();
  labelled(view,'请求成员明确确认','input').props.onChange({target:{checked:true}});view=await refresh();
  assert.deepEqual(labelled(view,'确认接收人','select').children.flat().map(x=>x.props.value),['',peer.memberId]);
  find(view,'button','取消').props.onClick();view=await refresh();
  assert.equal(labelled(view,'请求成员明确确认','input').props.checked,true);
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  find(view,'button','新建讨论').props.onClick();view=await refresh();
  assert.equal(labelled(view,'请求成员明确确认','input').props.checked,false);
  assert.equal(nodes(view).some(n=>n.props.title?.startsWith('移除')),false);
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

test('thread refresh stamps only the successful read, not the discussion list or a failed retry',async t=>{
  let clock='18:07:05',fail=false;
  t.mock.method(Date.prototype,'toLocaleTimeString',()=>clock);
  const {refresh,requests}=await mount(t,{respond:r=>{
    if(r.args?.action==='threads')return {threads:[{id:'test',topic:'快照'}],total:1};
    if(r.args?.action==='read')return fail?{error:'OFFLINE'}:{threadId:'test',topic:'快照',status:'open',messages:[]};
  }});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  const stamp=()=>text(find(view,'time'));
  clock='18:07:10';find(view,'button','阅读回复').props.onClick();await tick();view=await refresh();
  assert.match(stamp(),/18:07:10/);
  clock='18:07:35';find(view,'button','刷新讨论').props.onClick();await tick();view=await refresh();
  assert.match(stamp(),/18:07:35/);
  fail=true;clock='18:08:01';find(view,'button','刷新讨论').props.onClick();await tick();view=await refresh();
  assert.match(stamp(),/18:07:35/);
  find(view,'button','收起').props.onClick();view=await refresh();
  assert.match(stamp(),/18:07:05/);
  assert.deepEqual(requests.filter(r=>r.tool==='team_talk').map(r=>r.args.action),['threads','read','read','read']);
});

test('prioritize pending threads; request in-place with stable retries, then reset direct routing',async t=>{
  let writes=0;
  const {refresh,requests,peer}=await mount(t,{respond:r=>{
    if(r.tool!=='team_talk')return;
    const args=r.args;
    if(args.action==='threads')return {threads:[{id:'ordinary',topic:'普通'},{id:'needs',topic:'审批',confirmation:{needsReply:1}}],total:2};
    if(args.action==='read')return {threadId:args.threadId,topic:'审批',status:'open',messages:[]};
    if(args.action==='reply')return ++writes===1?{error:'OFFLINE'}:{result:{id:'posted',senderId:'lead:session-AAA',text:args.message,signal:args.signal,to:args.toAgentId}};
  }});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  assert.match(text(find(view,'article')),/审批/);
  find(view,'button','阅读回复').props.onClick();await tick();view=await refresh();
  const recipient=labelled(view,'定向通知','select');
  assert.deepEqual(recipient.children.flat().map(x=>x.props.value),['',peer.memberId]);
  recipient.props.onChange({target:{value:peer.memberId}});view=await refresh();
  labelled(view,'请求成员明确确认','input').props.onChange({target:{checked:true}});view=await refresh();
  labelled(view,'消息正文','textarea').props.onChange({target:{value:'请确认'}});view=await refresh();
  for(let i=0;i<2;i++){await find(view,'button','发送确认请求').props.onClick();view=await refresh();}
  const [first,retry]=requests.filter(r=>r.args?.action==='reply').map(r=>r.args);
  assert.deepEqual(first,retry);assert.equal(first.toAgentId,peer.memberId);assert.equal(first.threadId,'needs');
  assert.ok(first.signal.requestId);assert.equal(first.signal.status,'requested');
  assert.equal(labelled(view,'定向通知','select').props.value,'');assert.ok(find(view,'button','发送回复'));
});

test('confirmation response is explicit, targeted and never completes a task',async t=>{
  const original={id:'msg1',senderId:'peer:session-BBB',to:'lead:session-AAA',createdAt:'2026-12-20T00:00:00Z',text:'请确认',signal:{requestId:'constructor',status:'requested'}};
  const {refresh,requests}=await mount(t,{respond:r=>r.tool!=='team_talk'?undefined:r.args.action==='threads'?{threads:[{id:'thread',topic:'验收',messageCount:1,confirmation:{needsReply:1}}],total:1}:r.args.action==='read'?{threadId:'thread',topic:'验收',status:'open',messages:[original]}:r.args.action==='reply'?{confirmation:{status:'accepted'},result:{id:'msg2',senderId:'lead:session-AAA',createdAt:original.createdAt,text:'',signal:r.args.signal}}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  assert.match(text(view),/待我确认 · 1/);
  find(view,'button','阅读回复').props.onClick();await tick();view=await refresh();
  assert.equal(requests.some(r=>r.args?.signal),false);
  assert.equal(labelled(view,'确认说明','textarea').props.value,'');
  labelled(view,'确认说明','textarea').props.onChange({target:{value:'开始检查'}});view=await refresh();
  await find(view,'button','接受请求').props.onClick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.args?.signal).args.signal,{requestId:'constructor',status:'accepted',response:'开始检查'});
  assert.ok(find(view,'button','报告完成'));assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='接受请求'),false);
  assert.doesNotMatch(text(view),/等待确认/);
  assert.equal(requests.some(r=>r.tool==='team_task'&&r.args.action==='complete'),false);
  find(view,'button','收起').props.onClick();view=await refresh();
  assert.match(text(find(view,'article')),/已接受/);assert.doesNotMatch(text(find(view,'article')),/待我确认/);
  assert.ok(find(view,'button','待我确认0'));
});

test('discussion filters count loaded threads, combine with local case-insensitive search and clear without writes',async t=>{
  const threads=[
    {id:'ordinary',topic:'普通',lastMessage:'Alpha preview',unreadCount:4},
    {id:'needs',topic:'待确认',lastMessage:'beta',unreadCount:1,confirmation:{needsReply:2}},
    {id:'wait',topic:'等回执',lastMessage:'ALPHA',unreadCount:0,confirmation:{awaitingReply:1}},
    {id:'read',topic:'已读',lastMessage:'gamma',unreadCount:0}
  ];
  const {refresh,requests}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads,total:99,truncated:true,nextAfterThreadId:'read'}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  const before=requests.length;
  const topics=()=>nodes(view).filter(n=>n.type==='article').map(n=>text(find(n,'strong')));
  assert.deepEqual(topics(),['待确认','等回执','普通','已读']);
  for(const label of ['全部4','未读2','待我确认1','等对方确认1'])assert.ok(find(view,'button',label));
  assert.match(text(view),/4 \/ 99/);
  find(view,'button','未读2').props.onClick();view=await refresh();
  assert.equal(find(view,'button','未读2').props['aria-pressed'],true);
  assert.equal(nodes(view).filter(n=>n.type==='article').length,2);
  const search=()=>nodes(view).find(n=>n.props['aria-label']==='搜索已加载的主题和最新消息');
  search().props.onChange({target:{value:'  aLpHa  '}});view=await refresh();
  assert.deepEqual(topics(),['普通']);
  assert.ok(find(view,'button','未读2'),'counts describe loaded threads, not current search results');
  find(view,'button','等对方确认1').props.onClick();view=await refresh();
  assert.deepEqual(topics(),['等回执']);
  find(view,'button','待我确认1').props.onClick();view=await refresh();
  search().props.onChange({target:{value:'待确认'}});view=await refresh();assert.deepEqual(topics(),['待确认']);
  search().props.onChange({target:{value:'不存在'}});view=await refresh();assert.match(text(view),/已加载的讨论中没有匹配项/);
  find(view,'button','清除筛选').props.onClick();view=await refresh();
  assert.equal(search().props.value,'');assert.equal(find(view,'button','全部4').props['aria-pressed'],true);
  assert.equal(nodes(view).filter(n=>n.type==='article').length,4);assert.equal(requests.length,before);
});

test('explicit mark-read acknowledges only the last loaded unread message and preserves unseen unread count',async t=>{
  const message=(id,unread,senderId='peer:session-BBB')=>({id,unread,senderId,text:id,createdAt:'2026-12-20T00:00:00Z'});
  let marks=0;
  const {refresh,requests,pulse}=await mount(t,{respond:r=>{
    if(r.args?.action==='threads')return {threads:[{id:'thread',topic:'分页未读',unreadCount:5}],total:1};
    if(r.args?.action==='read')return {threadId:'thread',topic:'分页未读',status:'open',canMarkRead:true,unreadCount:5,truncated:true,nextAfterMessageId:'outgoing',
      messages:[message('already',false),message('first',true),message('incoming',true),message('outgoing',false,'lead:session-AAA')]};
    if(r.args?.action==='mark_read')return ++marks===1?{error:'OFFLINE'}:{unreadCount:3};
  }});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  await find(view,'button','阅读回复').props.onClick();view=await refresh();
  await pulse();view=await refresh();assert.equal(requests.some(r=>r.args?.action==='mark_read'),false);
  assert.ok(find(view,'button','加载更多'));assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='发送回复'),false);
  await find(view,'button','将已加载的消息标为已读').props.onClick();view=await refresh();
  assert.ok(find(view,'button','将已加载的消息标为已读'),'failed write must leave unread snapshot intact');
  await find(view,'button','将已加载的消息标为已读').props.onClick();view=await refresh();
  const writes=requests.filter(r=>r.args?.operationId);
  assert.equal(writes.length,2);assert.deepEqual(writes[0],writes[1]);
  assert.deepEqual(writes[0].args,{action:'mark_read',threadId:'thread',messageId:'incoming',operationId:writes[0].args.operationId});
  assert.ok(writes[0].args.operationId);
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='将已加载的消息标为已读'),false);
  find(view,'button','收起').props.onClick();view=await refresh();assert.match(text(find(view,'article')),/未读 3/);
  assert.ok(find(view,'button','未读1'));assert.equal(requests.some(r=>r.args?.signal||r.tool==='team_task'),false);
});

test('unseen unread pages cannot be marked until loaded; marking preserves the reply target, draft and pending confirmation',async t=>{
  const header={threadId:'paged',topic:'待接收',status:'open',unreadCount:1,canMarkRead:true,confirmation:{needsReply:1}};
  const base={senderId:'peer:session-BBB',createdAt:'2026-12-20T00:00:00Z'};
  const {refresh,requests,peer}=await mount(t,{respond:r=>{
    if(r.args?.action==='threads')return {threads:[{...header,id:'paged'}],total:1};
    if(r.args?.action==='read')return r.args.afterMessageId==='cursor'
      ?{...header,messages:[{...base,id:'new',text:'请确认',unread:true,to:'lead:session-AAA',signal:{requestId:'pending',status:'requested'}}]}
      :{...header,messages:[{...base,id:'cursor',text:'已查看',unread:false}],truncated:true,nextAfterMessageId:'cursor'};
    if(r.args?.action==='mark_read')return {threadId:'paged',readThroughMessageId:'new',changed:true,unreadCount:0};
  }});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  find(view,'button','未读1').props.onClick();view=await refresh();
  await find(view,'button','阅读回复').props.onClick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='将已加载的消息标为已读'),false);
  await find(view,'button','加载更多').props.onClick();view=await refresh();
  assert.equal(requests.at(-1).args.afterMessageId,'cursor');assert.equal(requests.some(r=>r.args?.operationId),false);
  labelled(view,'定向通知','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  labelled(view,'消息正文','textarea').props.onChange({target:{value:'稍后回复'}});view=await refresh();
  assert.match(text(view),/定向通知不是私聊，团队成员仍可查看/);
  await find(view,'button','将已加载的消息标为已读').props.onClick();view=await refresh();
  assert.equal(requests.at(-1).args.messageId,'new');assert.equal(requests.at(-1).args.action,'mark_read');
  assert.equal(labelled(view,'定向通知','select').props.value,peer.memberId);
  assert.equal(labelled(view,'消息正文','textarea').props.value,'稍后回复');assert.ok(find(view,'button','接受请求'));
  find(view,'button','收起').props.onClick();view=await refresh();find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  assert.equal(find(view,'button','未读0').props['aria-pressed'],true);assert.ok(find(view,'button','待我确认1'));
  assert.match(text(view),/已加载的讨论中没有匹配项/);assert.equal(requests.filter(r=>r.args?.operationId).length,1);
});

for(const access of ['read','review'])test(`${access} discussion access cannot create or mark read; only review may reply`,async t=>{
  const original={id:'msg',unread:true,senderId:'peer:session-BBB',to:'lead:session-AAA',text:'确认',createdAt:'2026-12-20T00:00:00Z',signal:{requestId:'req',status:'requested'}};
  const {refresh,requests}=await mount(t,{selfExtra:{access},respond:r=>{
    if(r.args?.action==='threads')return {threads:[{id:'thread',topic:'受限',unreadCount:1}],total:1};
    if(r.args?.action==='read')return {threadId:'thread',topic:'受限',status:'open',canMarkRead:true,messages:[original]};
    if(r.args?.action==='get')return {id:'task1',title:'只供查阅',description:'正文',status:'pending',revision:1,blockedBy:[],writeScopes:[]};
  }});
  let view=await refresh();find(view,'button','任务看板').props.onClick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='创建任务'),false);
  await find(view,'button','查看任务').props.onClick();view=await refresh();
  assert.match(text(view),/只供查阅/);assert.equal(nodes(view).some(n=>n.type==='button'&&['保存任务','完成任务'].includes(text(n))),false);
  find(view,'button','讨论').props.onClick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='新建讨论'),false);
  await find(view,'button','阅读回复').props.onClick();view=await refresh();
  const buttons=nodes(view).filter(n=>n.type==='button').map(text);
  assert.ok(!buttons.includes('将已加载的消息标为已读'));
  assert.equal(buttons.includes('发送回复'),access==='review');assert.equal(buttons.includes('接受请求'),access==='review');
  if(access==='review'){
    labelled(view,'定向通知','select').props.onChange({target:{value:'peer:session-BBB'}});view=await refresh();
    assert.equal(labelled(view,'定向通知','select').props.value,'peer:session-BBB');
  }
  assert.equal(nodes(view).some(n=>n.type==='label'&&text(n).includes('请求成员明确确认')),false);
  assert.equal(requests.some(r=>r.args?.operationId),false);
});

test('old Host without explicit mark-read capability never exposes a write from unread metadata',async t=>{
  const {refresh,requests}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads:[{id:'old',topic:'旧宿主',unreadCount:1}],total:1}:r.args?.action==='read'?{threadId:'old',topic:'旧宿主',status:'open',messages:[{id:'m',text:'仍未读',unread:true,senderId:'peer:session-BBB',createdAt:'2026-12-20T00:00:00Z'}]}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();await find(view,'button','阅读回复').props.onClick();view=await refresh();
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='将已加载的消息标为已读'),false);
  assert.equal(requests.some(r=>r.args?.operationId),false);
});

test('task and discussion drafts remain independent and member-card shortcuts never overwrite recipients',async t=>{
  const {refresh,requests,peer}=await mount(t);let view=await refresh();
  find(view,'button','分派任务').props.onClick();view=await refresh();
  labelled(view,'任务标题','input').props.onChange({target:{value:'任务草稿'}});view=await refresh();
  labelled(view,'委派给','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  find(view,'button','讨论').props.onClick();view=await refresh();find(view,'button','新建讨论').props.onClick();view=await refresh();
  labelled(view,'讨论主题','input').props.onChange({target:{value:'讨论草稿'}});view=await refresh();
  labelled(view,'消息正文','textarea').props.onChange({target:{value:'未发送正文'}});view=await refresh();
  const before=requests.length;
  find(view,'button','成员与角色').props.onClick();view=await refresh();
  find(nodes(view).filter(n=>n.type==='article')[0],'button','分派任务').props.onClick();view=await refresh();
  assert.equal(labelled(view,'任务标题','input').props.value,'任务草稿');assert.equal(labelled(view,'委派给','select').props.value,peer.memberId);
  assert.match(text(view),/已返回原草稿，未更改收件人/);
  find(view,'button','成员与角色').props.onClick();view=await refresh();find(view,'button','邀请讨论').props.onClick();view=await refresh();
  assert.equal(labelled(view,'讨论主题','input').props.value,'讨论草稿');assert.equal(labelled(view,'消息正文','textarea').props.value,'未发送正文');
  assert.equal(nodes(view).some(n=>n.props.title?.startsWith('移除')),false,'new invite must not be added to existing draft');
  assert.equal(requests.length,before);assert.equal(requests.some(r=>r.args?.operationId),false);
  find(view,'button','取消').props.onClick();view=await refresh();assert.equal(labelled(view,'讨论主题','input').props.value,'讨论草稿');
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  find(view,'button','任务看板').props.onClick();view=await refresh();assert.equal(labelled(view,'任务标题','input').props.value,'任务草稿');
});

test('reply drafts survive thread refresh and switching tabs, and closing requires a resettable confirmation',async t=>{
  const {refresh,requests}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads:[{id:'t',topic:'回复草稿'}],total:1}:r.args?.action==='read'?{threadId:'t',topic:'回复草稿',status:'open',messages:[]}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();await find(view,'button','阅读回复').props.onClick();view=await refresh();
  labelled(view,'消息正文','textarea').props.onChange({target:{value:'保留回复'}});view=await refresh();
  await find(view,'button','刷新讨论').props.onClick();view=await refresh();assert.equal(labelled(view,'消息正文','textarea').props.value,'保留回复');
  find(view,'button','任务看板').props.onClick();view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();
  assert.equal(labelled(view,'消息正文','textarea').props.value,'保留回复');
  find(view,'button','收起').props.onClick();view=await refresh();assert.ok(find(view,'button','确定放弃修改？'));
  view.props.onChangeCapture();labelled(view,'消息正文','textarea').props.onChange({target:{value:'继续编辑'}});view=await refresh();
  assert.ok(find(view,'button','收起'));assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='确定放弃修改？'),false);
  find(view,'button','收起').props.onClick();view=await refresh();find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  assert.ok(find(view,'button','阅读回复'));assert.equal(requests.some(r=>r.args?.operationId),false);
});

test('recipient-only invitation protects settings navigation even on another tab and disarms on switch',async t=>{
  const openSetup=t.mock.fn();
  const {refresh,requests}=await mount(t,{openSetup});let view=await refresh();
  find(view,'button','邀请讨论').props.onClick();view=await refresh();
  assert.equal(labelled(view,'讨论主题','input').props.value,'');assert.equal(labelled(view,'消息正文','textarea').props.value,'');
  assert.equal(find(view,'button','讨论').props.title,'有未保存的草稿');
  find(view,'button','参与会话与连接').props.onClick();view=await refresh();
  assert.ok(find(view,'button','放弃草稿并进入设置？'));assert.equal(openSetup.mock.callCount(),0);
  find(view,'button','成员与角色').props.onClick();view=await refresh();
  find(view,'button','参与会话与连接').props.onClick();view=await refresh();assert.equal(openSetup.mock.callCount(),0);
  find(view,'button','放弃草稿并进入设置？').props.onClick();assert.equal(openSetup.mock.callCount(),1);
  assert.equal(requests.some(r=>r.args?.operationId),false);
});

test('direct reply routing alone blocks accidental replacement and closing a thread',async t=>{
  const {refresh,requests,peer}=await mount(t,{respond:r=>r.args?.action==='threads'?{threads:[{id:'t',topic:'定向'}],total:1}:r.args?.action==='read'?{threadId:'t',topic:'定向',status:'open',messages:[]}:undefined});
  let view=await refresh();find(view,'button','讨论').props.onClick();view=await refresh();await find(view,'button','阅读回复').props.onClick();view=await refresh();
  labelled(view,'定向通知','select').props.onChange({target:{value:peer.memberId}});view=await refresh();
  find(view,'button','成员与角色').props.onClick();view=await refresh();find(view,'button','邀请讨论').props.onClick();view=await refresh();
  assert.equal(labelled(view,'定向通知','select').props.value,peer.memberId);
  assert.match(text(view),/已返回原草稿，未更改收件人/);
  find(view,'button','收起').props.onClick();view=await refresh();assert.ok(find(view,'button','确定放弃修改？'));
  find(view,'button','确定放弃修改？').props.onClick();view=await refresh();
  await find(view,'button','阅读回复').props.onClick();view=await refresh();
  assert.equal(labelled(view,'定向通知','select').props.value,'');assert.equal(requests.some(r=>r.args?.operationId),false);
});

async function selection(t,{settings=false,writable=true,saved=[],sessions,partial=false,failSave=false,failStatus=false,unchangedGeneration=false,statusExtra={},pick=null,providers=[],ignoreRoute=false,archives,archivedEnrolledSessionIds,local}={}){
  const originalWindow=globalThis.window,originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;if(originalWindow===undefined)delete globalThis.window;else globalThis.window=originalWindow;});
  let plugin,locale,slot,position=0,effects=[],states=[],generation='g1',savedIds=[...saved],didSave=false;
  const requests=[];
  globalThis.window={__ModuleLoader__:{load:p=>{plugin=p;}}};
  await import(`../client.js?test=${++imports}`);
  const react={
    createElement:(type,props,...children)=>({type,props:props||{},children}),
    useState(value){const i=position++;if(!(i in states))states[i]=value;return[states[i],value=>{states[i]=typeof value==='function'?value(states[i]):value;}];},
    useRef(value){return this.useState({current:value})[0];},useId:()=> 'selection-test',useSyncExternalStore(subscribe,read){if(archives&&read.name==='readArchives')return read();},
    useEffect(fn,deps){const i=position++;if(!states[i]||deps.some((v,j)=>v!==states[i][j]))effects.push(fn);states[i]=deps;}
  };
  plugin.factory(()=>react).apply({effect:fn=>fn(),get:key=>({list:{getSnapshot:()=>key==='sessions'?local:{archivedSessionIds:archives}}}),locale:{register:(_,value)=>{locale=value.zh;},bind:()=>key=>{assert.ok(locale[key],`missing translation: ${key}`);return locale[key];}},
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
      if(!ignoreRoute&&Object.hasOwn(request,'triage'))statusExtra={...statusExtra,triage:request.triage};
      savedIds=[...request.sessionIds];didSave=true;if(!unchangedGeneration)generation='g2';
      return {status:200,json:async()=>({ok:true,value:{saved:true,enrolledSessionIds:savedIds}})};
    }
    if(request.action==='status'&&didSave&&failStatus)throw new Error('offline');
    const value=request.action==='status'?{configured:true,generation,localTeams:[],instanceId:'local',teamId:'team',teamDir:'C:\\team',writable,enrolledSessionIds:savedIds,...statusExtra}:
      request.action==='list_sessions'?{sessions:sessions||[{id:'current',live:true,projectName:'Project A',conversationName:'Same title'},{id:'other',live:true,projectName:'Project B',conversationName:'Same title'}],enrolledSessionIds:savedIds,partial,providers,archivedEnrolledSessionIds}:
      request.action==='list_models'?{models:[{id:'tiny',name:'Tiny'}]}:{};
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

async function expandListener(refresh){
  const view=await refresh();
  const details=nodes(view).find(n=>n.props.className==='dc-triage');
  assert.equal(details.props.open,false);
  details.props.onToggle({currentTarget:{open:true}});
  return refresh();
}

test('old Host: archive filter is reactive, independent of offline status and never submits a hidden new draft',async t=>{
  const archives=['former'];
  const sessions=[{id:'current',live:true},{id:'other',live:false},{id:'former',live:true,conversationName:'Hidden title'}];
  const local={ids:['former','other'],byId:{former:{title:'Hidden title'},other:{title:'Local title'}}};
  const {refresh,requests,check}=await selection(t,{settings:true,archives,sessions,local});
  let view=await refresh();
  assert.doesNotMatch(text(view),/Hidden title|former/);
  assert.match(text(view),/Local title/);assert.match(text(view),/离线/);
  assert.deepEqual(requests[1].knownTitleIds,['other']);assert.doesNotMatch(JSON.stringify(requests),/Local title/);
  check(view,'other',true);view=await refresh();check(view,'current',true);archives.push('other');view=await refresh();
  assert.doesNotMatch(text(view),/Local title/);
  find(view,'button','只看已选').props.onClick();view=await refresh();
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox').length,1);
  await find(view,'button','保存参与会话').props.onClick();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,['current']);
});

test('a ready native list skips cold title reads on entry; manual reload fills gaps without sending titles',async t=>{
  const local={phase:'ready',ids:['current','other'],byId:{current:{title:'Local title'},other:{}}};
  const {refresh,requests}=await selection(t,{settings:true,local,sessions:[{id:'current'},{id:'other'}]});
  const view=await refresh();
  assert.equal(requests[1].localTitlesOnly,true);
  assert.equal(requests[1].knownTitleIds,undefined);
  assert.match(text(view),/Local title/);
  await find(view,'button','重新读取会话').props.onClick();
  assert.deepEqual(requests.at(-1),{action:'list_sessions',generation:'g1',knownTitleIds:['current']});
  assert.doesNotMatch(JSON.stringify(requests),/Local title/);
});

test('removing a tentative listener target does not silently disable the saved listener',async t=>{
  const triage={sessionId:'current',provider:'local',model:'tiny'};
  const {refresh,requests,check}=await selection(t,{settings:true,saved:['current','other'],providers:[{id:'local'}],statusExtra:{triageAllowed:true,triage}});
  const closed=await refresh();
  assert.match(text(closed),/监听模型） · tiny/);
  assert.ok(!requests.some(r=>r.action==='list_models'));
  let view=await expandListener(refresh);
  assert.equal(requests.filter(r=>r.action==='list_models').length,1);
  find(view,'select').props.onChange({target:{value:'other'}});view=await refresh();
  check(view,'other',false);view=await refresh();
  assert.equal(find(view,'select').props.value,'current');
  await find(view,'button','保存参与会话').props.onClick();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions'),{action:'set_sessions',generation:'g1',sessionIds:['current']});
});

test('saved archived IDs cannot leak back into search or listener options, but can be revoked explicitly',async t=>{
  const {refresh,requests,check}=await selection(t,{settings:true,saved:['current','gone'],archivedEnrolledSessionIds:['gone'],statusExtra:{triageAllowed:true,triage:{sessionId:'gone',provider:'local',model:'old'}}});
  let view=await expandListener(refresh);
  assert.match(text(view),/已归档的参与记录/);assert.doesNotMatch(text(find(view,'select')),/gone/);
  assert.equal(find(view,'button','保存参与会话').props.disabled,true);
  find(view,'input').props.onChange({target:{value:'gone'}});view=await refresh();
  assert.match(text(view),/没有匹配/);assert.doesNotMatch(text(view),/不可用 \/ 已保存/);
  check(view,'gone',false);view=await refresh();
  assert.match(text(view),/保存后将关闭监听/);
  await find(view,'button','保存会话与分流设置').props.onClick();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,['current']);
  assert.equal(requests.find(r=>r.action==='set_sessions').triage,null);
});

test('an archived listener can be cleared explicitly without revoking membership or loading models',async t=>{
  const {refresh,requests}=await selection(t,{settings:true,saved:['gone'],archivedEnrolledSessionIds:['gone'],statusExtra:{triageAllowed:true,triage:{sessionId:'gone',provider:'local',model:'old'}}});
  let view=await expandListener(refresh);
  find(view,'button','清除监听设置').props.onClick();view=await refresh();
  await find(view,'button','保存会话与分流设置').props.onClick();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions'),{action:'set_sessions',generation:'g1',sessionIds:['gone'],triage:null});
  assert.ok(!requests.some(r=>r.action==='list_models'));
});

test('listener is opt-in, restricted to checked sessions and committed together with enrollment',async t=>{
  const {refresh,requests,check}=await selection(t,{settings:true,saved:['current'],statusExtra:{triage:null,triageAllowed:true},providers:[{id:'local',name:'Local'}]});
  let view=await expandListener(refresh);
  const choose=async(i,value)=>{nodes(view).filter(n=>n.type==='select')[i].props.onChange({target:{value}});view=await refresh();};
  assert.equal(find(view,'select').props.value,'');
  assert.equal(nodes(find(view,'select')).filter(n=>n.type==='option').length,2);
  check(view,'other',true);view=await refresh();await choose(0,'other');
  assert.match(text(view),/产生费用/);
  assert.equal(find(view,'button','保存会话与分流设置').props.disabled,true);
  assert.ok(!requests.some(r=>r.action==='list_models'));
  await choose(1,'local');await choose(2,'tiny');
  assert.deepEqual(requests.at(-1),{action:'list_models',generation:'g1',provider:'local'});
  await find(view,'button','重新读取会话').props.onClick();view=await refresh();
  assert.equal(find(view,'button','保存会话与分流设置').props.disabled,false);
  await find(view,'button','保存会话与分流设置').props.onClick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions'),{action:'set_sessions',generation:'g1',sessionIds:['current','other'],triage:{sessionId:'other',provider:'local',model:'tiny'}});
  assert.match(text(view),/会话与分流设置已保存/);
  check(view,'other',false);view=await refresh();assert.equal(find(view,'select').props.value,'');
  find(view,'button','撤销未保存的更改').props.onClick();view=await refresh();assert.equal(find(view,'select').props.value,'other');
});

test('turning off a listener needs no model service and verifies the reloaded Host settings',async t=>{
  const {refresh,requests}=await selection(t,{settings:true,saved:['current'],ignoreRoute:true,statusExtra:{triageAllowed:true,triage:{sessionId:'current',provider:'gone',model:'gone'}}});
  let view=await expandListener(refresh);find(view,'select').props.onChange({target:{value:''}});view=await refresh();
  await find(view,'button','保存会话与分流设置').props.onClick();view=await refresh();
  assert.equal(requests.find(r=>r.action==='set_sessions').triage,null);
  assert.match(text(view),/未能确认/);assert.equal(find(view,'select').props.value,'');
});

test('first install or upgrade: explicit multi-select saves before board is enabled',async t=>{
  const {refresh,requests,check}=await selection(t);
  let view=await refresh();
  assert.deepEqual(requests.map(r=>r.action),['status','list_sessions']);
  assert.equal(requests[1].generation,'g1');
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox').every(n=>!n.props.checked),true);
  assert.match(text(view),/首次安装、升级/);
  assert.match(text(view),/当前会话/);
  assert.deepEqual(nodes(view).filter(n=>n.type==='legend').map(text),['Project A','Project B']);
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
  check(view,'current',true);view=await refresh();
  check(view,'other',true);view=await refresh();
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false,'checking current session must not mount Board');
  assert.match(text(view),/选择尚未保存/);
  find(view,'button','保存并进入团队').props.onClick();await tick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions'),{action:'set_sessions',generation:'g1',sessionIds:['current','other']});
  const saveIndex=requests.findIndex(r=>r.action==='set_sessions');
  assert.equal(requests[saveIndex+1].action,'status');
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
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
  assert.equal(find(view,'button','保存并进入团队').props.disabled,false);
  assert.deepEqual(requests.map(r=>r.action),['status','list_sessions','list_sessions']);
});

test('a partial refresh keeps unverifiable additions visible and removable but never submits them',async t=>{
  const sessions=[{id:'current',live:true},{id:'other',live:false}];
  const {refresh,requests,check}=await selection(t,{settings:true,sessions,partial:true});
  let view=await refresh();check(view,'other',true);check(view,'current',true);view=await refresh();
  sessions.pop();await find(view,'button','重新读取会话').props.onClick();view=await refresh();
  assert.match(text(view),/新增会话暂时无法核实/);
  const save=find(view,'button','保存参与会话');assert.equal(save.props.disabled,true);
  await save.props.onClick();assert.ok(!requests.some(r=>r.action==='set_sessions'));
  check(view,'other',false);view=await refresh();
  await find(view,'button','保存参与会话').props.onClick();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,['current']);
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
  assert.equal(find(view,'button','返回团队').props.disabled,true);
  check(view,'old-offline',false);view=await refresh();
  find(view,'button','保存参与会话').props.onClick();await tick();view=await refresh();
  assert.deepEqual(requests.find(r=>r.action==='set_sessions').sessionIds,[]);
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
});

for(const failure of ['failSave','failStatus','unchangedGeneration'])test(`save failure stays on selection and retains draft: ${failure}`,async t=>{
  const {refresh,check}=await selection(t,{[failure]:true});
  let view=await refresh();check(view,'current',true);view=await refresh();
  find(view,'button','保存并进入团队').props.onClick();await tick();view=await refresh();
  assert.equal(nodes(view).some(n=>typeof n.type==='function'),false);
  assert.equal(nodes(view).filter(n=>n.props.type==='checkbox'&&n.props.checked).length,1);
  assert.equal(nodes(view).some(n=>n.type==='button'&&text(n)==='返回团队'),false);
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
