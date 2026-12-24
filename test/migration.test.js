import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, realpath, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createSetup } from '../setup.js';
import { TeamStore } from '../store.js';
import { teamRoute } from '../web.js';
import { createCollaboration } from '../collaboration.js';
import { createInboxDispatcher } from '../dispatcher.js';

async function fixture(t) {
  const base = await mkdtemp(path.resolve(import.meta.dirname, '../.tmp-move-'));
  t.after(() => rm(base, {recursive:true, force:true}));
  const dir = await realpath(base);
  const project = path.join(dir, '项目 A');
  const dest = path.join(dir, 'new team');
  await mkdir(project);
  await writeFile(path.join(project, 'source.js'), 'untouched');
  function host(id) {
    const local = { value:{ instanceId:id, unrelated:'retain' }, fail:false };
    const ctx = {fiber:{entry:{}},get(key) {
      if(key === 'configEditor') return {async edit(_, change) {
        if(local.fail) throw new Error('Profile unavailable');
        local.value=change(local.value);
      }};
      if(key === 'directoryPicker') return {capability:()=>({kind:'native',pick:async signal=>signal.aborted?null:project})};
    }};
    local.opts=()=>({ctx,root:path.join(dir,'teams'),config:local.value});
    local.run=(action,fields={})=>createSetup(local.opts())({action,instanceId:id,teamId:local.value.teamId,...fields});
    local.store=()=>new TeamStore(local.value.teamDir,local.value.teamId);
    return local;
  }
  const a=host('host-a'), b=host('host-b');
  return {dir,project,dest,a,b};
}

test('new teams keep storage and native project separate, including both defaults',async t=>{
  const {a,b,project}=await fixture(t);
  const handler=createSetup(a.opts());
  const before=await handler({action:'status'});
  await handler({action:'create'});
  const current=await a.run('status');
  assert.equal(current.defaultLocation,true);
  assert.equal(current.workDir,before.defaultWorkDir);
  assert.notEqual(current.teamDir,current.workDir);
  assert.deepEqual(await readdir(current.workDir),[]);
  await b.run('join',{teamDir:current.teamDir});
  await a.run('set_workdir',{workDir:project,previousWorkDir:current.workDir});
  assert.equal((await b.run('status')).workDir,project);
  await assert.rejects(b.run('set_workdir',{workDir:current.workDir,previousWorkDir:current.workDir}),{code:'STALE_TEAM'});
  const service={workspaceRegistry:{resolveByPath:async p=>({path:p,id:'local'})},agentLoop:{async create(id,_,meta){assert.equal(meta.cwd,project);return {id};}}};
  const c=createCollaboration({...b.value,enrolledSessionIds:['agent']},service);
  for(const action of ['map','create_session']){
    const result=await c.perform('team_workspace',{action},{agent:{id:'agent'}});
    assert.equal(result.nativeWorkspace.path,project);
  }
  assert.deepEqual(await readdir(project),['source.js']);
});

test('move retains history, cursors, permissions, consent and exact backup; old writers cannot fork',async t=>{
  const {a,b,project,dest,dir}=await fixture(t);
  await a.run('create',{teamName:'游戏团队',teamDir:path.join(dir,'团队'),workDir:project});
  const old=a.store();
  await b.run('join',{teamDir:old.dir});
  for(const h of [a,b])h.value.enrolledSessionIds=['agent'];
  const c=createCollaboration(a.value);
  await c.touch('agent');
  const who={agent:{id:'agent'}};
  await c.perform('team_task',{action:'create',title:'Test',operationId:'task'},who);
  await c.perform('team_talk',{action:'start',topic:'Project',message:'Message',operationId:'chat'},who);
  await old.updateSnapshot(state=>{
    state.policies={'host-a:agent':{access:'review',revision:1}};
    state.delivery.messageCursors['host-a:agent']=2;
    return {changed:true};
  });
  await writeFile(path.join(old.dir,'other.txt'),'not plugin data');
  const raw=await readFile(old.statePath);
  const previous=JSON.parse(raw);
  await mkdir(dest);
  await a.run('migrate',{teamDir:dest});
  const state=await a.store().read();
  assert.match(state.moveId,/^[a-f0-9-]{36}$/);
  const backup=path.join(old.dir,`state.before-${state.moveId}.json`);
  assert.deepEqual(await readFile(backup),raw);
  delete state.moveId;
  assert.deepEqual(state,previous);
  assert.deepEqual(await readdir(dest),['state.json']);
  assert.equal((await a.run('status')).teamName,'游戏团队');
  assert.equal(await readFile(path.join(old.dir,'other.txt'),'utf8'),'not plugin data');
  assert.equal(await readFile(path.join(project,'source.js'),'utf8'),'untouched');
  await assert.rejects(old.updateSnapshot(()=>({changed:true})),{code:'TEAM_MOVED'});
  await assert.rejects(old.update({actor:'other',type:'other'},()=>{}),{code:'TEAM_MOVED'});
  await assert.rejects(TeamStore.openExisting(old.dir),{code:'TEAM_MOVED'});
  assert.equal(b.value.teamDir,old.dir);
  const status=await b.run('status');
  assert.equal(status.issue.code,'TEAM_MOVED');assert.equal(status.movedTo,dest);
  await assert.rejects(b.run('follow_move',{teamDir:project}),{code:'MIGRATION_CHECK_FAILED'});
  await b.run('follow_move',{teamDir:dest});
  for(const h of [a,b]){
    assert.equal(h.value.teamId,old.teamId);assert.equal(h.value.teamDir,dest);
    assert.deepEqual(h.value.enrolledSessionIds,['agent']);
    assert.deepEqual(h.value.enrollmentScope,{teamDir:dest,teamId:old.teamId,instanceId:h.value.instanceId});
    assert.equal(h.value.unrelated,'retain');
  }
  assert.notEqual(a.value.instanceId,b.value.instanceId);
});

test('invalid, nested, occupied, unauthorized and actively leased destinations leave the team writable',async t=>{
  const {a,project,dest,dir}=await fixture(t);
  await assert.rejects(a.run('create',{workDir:path.join(project,'source.js')}),{code:'WORKDIR_INVALID'});
  await assert.rejects(a.run('create',{workDir:project,teamDir:path.join(project,'data')}),{code:'DIRECTORY_OVERLAP'});
  await a.run('create',{workDir:project});
  const old=a.store(), raw=await readFile(old.statePath);
  await assert.rejects(a.run('migrate',{instanceId:'wrong',teamDir:dest}),{code:'STALE_TEAM'});
  for(const teamDir of [old.dir,path.join(old.dir,'nested'),dir,path.join(project,'nested')]){
    await assert.rejects(a.run('migrate',{teamDir}),{code:'DIRECTORY_OVERLAP'});
  }
  await assert.rejects(a.run('migrate',{teamDir:project}),{code:'TEAM_EXISTS'});
  await assert.rejects(a.run('set_workdir',{workDir:old.dir,previousWorkDir:project}),{code:'DIRECTORY_OVERLAP'});
  assert.deepEqual(await readdir(project),['source.js']);assert.deepEqual(await readFile(old.statePath),raw);
  await old.updateSnapshot(s=>{s.locks.push({id:'l',generation:1,resource:'file',owner:'a',leaseUntil:Date.now()+60000});return {changed:true};});
  await assert.rejects(a.run('migrate',{teamDir:dest}),{code:'ACTIVE_LEASES'});
  await mkdir(dest);
  await assert.rejects(a.run('set_workdir',{previousWorkDir:project,workDir:dest}),{code:'ACTIVE_LEASES'});
  assert.equal((await old.read()).locks.length,1);
});

test('legacy migration leaves project in place; config failure recovers by confirmation without restoring unbound consent',async t=>{
  const {a,project,dest}=await fixture(t);
  a.value={instanceId:'host-a',teamId:'legacy',teamDir:project,enrolledSessionIds:['stale']};
  const old=a.store();await old.updateSnapshot(()=>({changed:true}));
  assert.equal((await a.run('status')).legacyWorkDir,true);
  a.fail=true;
  await assert.rejects(a.run('migrate',{teamDir:dest}),{code:'SETUP_FAILED'});
  assert.equal(a.value.teamDir,project);
  assert.equal((await a.run('status')).movedTo,dest);
  a.fail=false;
  await a.run('follow_move',{teamDir:dest});
  assert.deepEqual(a.value.enrolledSessionIds,[]);
  assert.equal((await a.run('status')).workDir,project);
  assert.deepEqual(await readdir(dest),['state.json']);
});

for(const published of [true,false])test(`resume after interruption, published=${published}, never overwrite subsequent changes`,async t=>{
  const {a,b,project,dest}=await fixture(t);
  await a.run('create',{workDir:project});const old=a.store();await b.run('join',{teamDir:old.dir});
  await a.run('migrate',{teamDir:dest});
  const marker=JSON.parse(await readFile(old.statePath));marker.phase='pending';
  await writeFile(old.statePath,JSON.stringify(marker));
  if(!published)await rm(a.store().statePath);
  else await a.store().updateSnapshot(state=>{state.teamName='newer';return {changed:true};});
  assert.equal((await b.run('status')).pendingTo,dest);
  await assert.rejects(b.run('resume_move',{teamDir:project}),{code:'MIGRATION_CHECK_FAILED'});
  await assert.rejects(old.read(),{code:'MIGRATION_PENDING'});
  if(published)await assert.rejects(b.run('cancel_move',{teamDir:dest}),{code:'ROLLBACK_UNSAFE'});
  await b.run('resume_move',{teamDir:dest});
  const actual=await b.store().read();assert.equal(actual.workDir,project);assert.equal(actual.moveId,marker.id);
  if(published)assert.equal(actual.teamName,'newer');
});

test('only a pending move with an empty target can restore its original bytes',async t=>{
  const {a,b,dest}=await fixture(t);
  await a.run('create');const old=a.store();await b.run('join',{teamDir:old.dir});
  const original=await readFile(old.statePath);
  await a.run('migrate',{teamDir:dest});
  await assert.rejects(b.run('cancel_move',{teamDir:dest}),{code:'MIGRATION_CHECK_FAILED'});
  const marker=JSON.parse(await readFile(old.statePath));marker.phase='pending';
  await writeFile(old.statePath,JSON.stringify(marker));
  assert.equal(a.store().statePath,path.join(dest,'state.json'));
  await rm(a.store().statePath);
  assert.equal((await b.run('cancel_move',{teamDir:dest})).restored,true);
  assert.deepEqual(await readFile(old.statePath),original);
  assert.equal((await b.run('status')).issue,undefined);
  assert.deepEqual(await readdir(dest),[]);
});

test('a late peer confirms each move and rejects an unrelated same-ID folder',async t=>{
  const {a,b,dir,dest}=await fixture(t);
  await a.run('create');await b.run('join',{teamDir:a.value.teamDir});
  await a.run('migrate',{teamDir:dest});
  const next=path.join(dir,'next');await a.run('migrate',{teamDir:next});
  await b.run('follow_move',{teamDir:dest});
  assert.equal((await b.run('status')).movedTo,next);
  await a.store().updateSnapshot(s=>{delete s.moveId;return {changed:true};});
  await assert.rejects(b.run('follow_move',{teamDir:next}),{code:'MIGRATION_CHECK_FAILED'});
  assert.equal(b.value.teamDir,dest);
});

test('owner route checks generation, receives native selection and forwards creation and migration fields',async t=>{
  const {a,project,dest}=await fixture(t);
  let route=teamRoute(a.opts());
  const post=async body=>(await route.fetch(new Request('http://localhost/',{method:'POST',headers:{'x-dsh-collab':'1','content-type':'application/json'},body:JSON.stringify(body)}))).json();
  const generation=(await post({action:'status'})).value.generation;
  assert.equal((await post({action:'pick_directory'})).code,'STALE_TEAM');
  assert.equal((await post({action:'pick_directory',generation})).value.path,project);
  assert.equal((await post({action:'create',generation,workDir:project,teamName:'Test'})).ok,true);
  route=teamRoute(a.opts());
  const s=(await post({action:'status'})).value;
  assert.equal(s.teamName,'Test');assert.equal(s.workDir,project);
  const body={action:'migrate',instanceId:s.instanceId,teamId:s.teamId,teamDir:dest};
  assert.equal((await post({...body,generation})).code,'STALE_TEAM');
  assert.equal((await post({...body,generation:s.generation})).value.teamDir,dest);
});

test('move waits for a pending writer, includes its commit and fences subsequent snapshots',async t=>{
  const {a,dest}=await fixture(t);
  await a.run('create');
  const old=a.store();
  await old.read({existingOnly:true,readOnly:true});
  const locked=Promise.withResolvers(), release=Promise.withResolvers();
  const writer=old.updateSnapshot(async state=>{locked.resolve();await release.promise;state.teamName='just committed';return {changed:true};});
  await locked.promise;
  const migration=a.run('migrate',{teamDir:dest});
  release.resolve();await Promise.all([writer,migration]);
  assert.equal((await a.store().read()).teamName,'just committed');
  await assert.rejects(old.read({existingOnly:true,readOnly:true}),{code:'TEAM_MOVED'});
  await assert.rejects(old.updateSnapshot(()=>assert.fail('retired team must not run mutations')),{code:'TEAM_MOVED'});
});

test('a classifier returning after the move cannot wake an old Host or commit a stale enrollment',async t=>{
  const {a,b,dest}=await fixture(t);
  await a.run('create');await b.run('join',{teamDir:a.value.teamDir});
  a.value.enrolledSessionIds=['sender'];b.value.enrolledSessionIds=['lead'];
  const sender=createCollaboration(a.value), receiver=createCollaboration(b.value);
  await receiver.touch('lead');
  await sender.perform('team_talk',{action:'start',topic:'Public',message:'Any ideas?',operationId:'post'},{agent:{id:'sender'}});
  const config={dispatcherMainAgentId:'lead',dispatcherModelProvider:'local',dispatcherModel:'cheap'};
  const stalePanel=createSetup({...b.opts(),collab:receiver});
  const live={id:'lead',async followup(){wakes++;}};
  let wakes=0,calls=0;
  const reports=[];
  const d=createInboxDispatcher({store:receiver.store,identity:receiver.identity,config,report:error=>reports.push(error.code),
    agents:{list:()=>[live],get:()=>live},llm:{async *stream(){
      calls++;await a.run('migrate',{teamDir:dest});yield {type:'text-delta',text:'{"notify":true}'};
    }}});
  t.after(()=>d.stop());
  await d.scanNow().catch(error=>reports.push(error.code));
  assert.equal(calls,1);assert.equal(wakes,0);assert.ok(reports.includes('TEAM_MOVED'));
  await assert.rejects(stalePanel({action:'set_sessions',sessionIds:[]}),{code:'TEAM_MOVED'});
  assert.deepEqual(b.value.enrolledSessionIds,['lead']);
});
