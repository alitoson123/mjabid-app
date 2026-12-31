const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const web=process.env.MAJABEED_WEB_ROOT||path.resolve(__dirname,'../www');
function setup(name){
 const ids=['hPlayerLikes','hSubscriptionBtn','hSubscriptionStatus'];
 const nodes=new Map(ids.map(id=>[id,{textContent:'—',dataset:{}}]));
 const requests=[];
 const document={hidden:false,body:{classList:{remove(){},toggle(){}}},getElementById:id=>nodes.get(id)||null,querySelectorAll:()=>[],addEventListener(){}};
 const user=uid=>({uid,getIdToken:async()=>'offline:'+uid});
 const FB={user:user('alpha')},window={addEventListener(){}};
 const context={FB,window,document,GAME_SRV:'localhost.invalid',AbortController,setTimeout,clearTimeout,Date,fetch:(url,init)=>new Promise(resolve=>requests.push({url,init,send:value=>resolve({ok:true,json:async()=>value})}))};
 if(name==='ui-vip.js'){
  // Load the iOS environment and compiled shop in their normal order, with all requests intercepted.
  FB.auth={get currentUser(){return FB.user},app:{options:{projectId:'jops-e508d'}}};
  Object.assign(context,{window:context,webkit:{messageHandlers:{bridge:{}}},__mjStoreKit:'PRODUCTION',
   location:{protocol:'capacitor:',hostname:'localhost'},localStorage:{getItem:()=>null},
   setTimeout:(fn,ms)=>setTimeout(fn,ms).unref()});
  const run=file=>vm.runInNewContext(fs.readFileSync(path.join(web,file),'utf8'),context);
  run('store-environment.js');
  context.GAME_SRV=context.MajabeedGameEnvironment.host;
  const version=fs.readFileSync(path.join(web,'game-core.js'),'utf8').match(/const APP_VERSION='[^']+';/);
  assert.ok(version);vm.runInNewContext(version[0],context);
  const pending=context.fetch;
  context.fetch=(url,init)=>{
   const endpoint=new URL(url);
   assert.equal(endpoint.origin,'https://waggif-baloot.samisalimhdmaol.workers.dev');
   if(init.method==='GET'){
    assert.equal(endpoint.pathname,'/ios-store/v1/readiness');
    assert.equal(endpoint.search,'?appVersion=3.4.5');
    return Promise.resolve({ok:true,json:async()=>({ok:true,environment:'PRODUCTION',enabled:false,canRestore:true,stores:{ios:false,android:false}})});
   }
   assert.equal(init.method,'POST');assert.equal(endpoint.pathname,'/ios-store/v1/vip-status');
   assert.equal(endpoint.search,'');assert.equal(init.headers.authorization,'Bearer offline:'+FB.user.uid);
   return pending(url,init);
  };
  run('plus-period.js');run('native-shop.js');
 }
 vm.runInNewContext(fs.readFileSync(path.join(web,name),'utf8'),context);
 return {FB,user,nodes,requests,api:context.window.MajabeedTicket||context.window.VipClient};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('home likes deduplicate reads, preserve confirmed zero and discard delayed previous-account results',async()=>{
 const {FB,user,nodes,requests,api}=setup('ui-match-ticket.js'),label=nodes.get('hPlayerLikes');
 api.refreshHomeFeedback();api.refreshHomeFeedback();await flush();
 assert.equal(requests.length,1);assert.equal(label.textContent,'—');
 assert.equal(new URL(requests[0].url).searchParams.get('uid'),'alpha');assert.equal(requests[0].init.headers.authorization,'Bearer offline:alpha');
 api.resetHomeFeedback();FB.user=user('beta');api.refreshHomeFeedback();await flush();
 requests[1].send({ok:true,up:0,down:3});await flush();assert.equal(label.textContent,'0');
 requests[0].send({ok:true,up:341,down:0});await flush();assert.equal(label.textContent,'0');
 api.refreshHomeFeedback();await flush();assert.equal(requests.length,2);
 api.resetHomeFeedback();FB.user=null;api.refreshHomeFeedback();assert.equal(label.textContent,'—');
});
test('home likes display unknown when offline or when feedback is malformed',async()=>{
 const {nodes,requests,api}=setup('ui-match-ticket.js');
 for(const response of [{ok:false,code:'OFFLINE'},{ok:true,up:null,down:0}]){
  api.resetHomeFeedback();api.refreshHomeFeedback();await flush();
  requests.at(-1).send(response);await flush();assert.equal(nodes.get('hPlayerLikes').textContent,'—');
 }
});
test('home subscription uses server status, respects expiry and invalidates on account changes',async()=>{
 const {FB,user,nodes,requests,api}=setup('ui-vip.js'),b=nodes.get('hSubscriptionBtn');
 const membership=active=>({ok:true,ready:true,active,iosStoreV1:active,serverTime:Date.now(),
  store:'app_store',plan:'monthly',expiresAt:Date.now()+(active?60000:-10)});
 assert.equal(b.onclick,api.open);
 let work=api.refresh();await flush();requests[0].send(membership(true));await work;
 assert.equal(new URL(requests[0].url).pathname,'/ios-store/v1/vip-status');
 assert.match(api.summary(),/متبقي في اشتراكك/);
 assert.equal(b.dataset.subscribed,'true');
 work=api.refresh(true);await flush();requests[1].send(membership(false));await work;assert.equal(b.dataset.subscribed,'false');
 work=api.refresh(true);await flush();api.reset();FB.user=user('beta');requests[2].send(membership(true));await assert.rejects(work,/تعذّر التحقق من الحساب والمتجر/);assert.equal(b.dataset.subscribed,'unknown');
 work=api.refresh();await flush();requests[3].send({ok:false,error:'offline'});await assert.rejects(work);assert.equal(nodes.get('hSubscriptionStatus').textContent,'—');
 work=api.refresh();await flush();requests[4].send(membership(false));await work;assert.equal(b.dataset.subscribed,'false');
 work=api.refresh(true);await flush();requests[5].send({...membership(true),expiresAt:Date.now()-10});
 await assert.rejects(work,/التحقق من العضوية/);assert.equal(api.active(),false);assert.equal(b.dataset.subscribed,'unknown');
 api.reset();
});
function directoryFixture(){
 const core=fs.readFileSync(path.join(web,'game-core.js'),'utf8'),source=core.slice(core.indexOf('let ACTIVE_SESSIONS='),core.indexOf('function uiWatchIcon()'));
 const events={},requests=[],count={textContent:'—'},label={},home={classList:{contains:()=>false}},modal={classList:{contains:()=>true}};
 const query={where(key,op,value){assert.equal(key,'updatedAt');assert.equal(op,'>');assert.ok(Math.abs(value-(Date.now()-1200000))<1000);return this;},orderBy(key,order){assert.equal(key,'updatedAt');assert.equal(order,'desc');return this;},get(options){assert.equal(options.source,'server');return new Promise(resolve=>requests.push(docs=>resolve({docs,metadata:{fromCache:false}})));}};
 const ctx={FB:{ready:true,db:{collection(name){assert.equal(name,'active_rooms');return query;}}},UI_COST:{generation:0},window:{addEventListener:(k,f)=>events[k]=f},document:{hidden:false},navigator:{onLine:true},console,$:id=>({'#sessCountNum':count,'#sessCountLbl':label,'#sessionsModal':modal,'#home':home})[id],toH:String,renderSessionsList(){}};
 vm.runInNewContext(source,ctx);
 const room=(n,overrides={})=>({id:String(n),data:()=>({status:'lobby',updatedAt:Date.now(),seats:[{name:'human'}],...overrides})});
 return {ctx,events,requests,count,room};
}
test('home and catalog count all eligible rooms including those beyond 30; offline and reconnect never resurrect an old snapshot',async()=>{
 const {ctx,events,requests,count,room}=directoryFixture();
 const original=ctx.startActiveSessionsListener();
 ctx.navigator.onLine=false;events.offline();assert.equal(count.textContent,'—');
 ctx.navigator.onLine=true;events.online();assert.equal(requests.length,2);
 const newer=ctx.startActiveSessionsListener();
 requests[1]([...Array.from({length:36},(_,i)=>room(i)),room('f6-abc'),room('stale',{updatedAt:Date.now()-1200001}),room('closed',{status:'closed'}),room('bots',{seats:[{bot:true}]}),room('legacy',{maxPlayers:6})]);
 await newer;assert.equal(count.textContent,'36');assert.equal(vm.runInNewContext('ACTIVE_SESSIONS.length',ctx),36);
 requests[0]([]);await original;assert.equal(count.textContent,'36');
 ctx.navigator.onLine=false;events.offline();ctx.navigator.onLine=true;events.online();
 const empty=ctx.startActiveSessionsListener();requests[2]([]);await empty;assert.equal(count.textContent,'0');
});
