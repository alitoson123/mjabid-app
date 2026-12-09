import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource,coreSource} from './helpers/source.mjs';
const source=webSource('ui-ranked.js'),defer=()=>{let resolve;return {promise:new Promise(r=>resolve=r),resolve};};
const flush=async()=>{for(let i=0;i<40;i++)await Promise.resolve();};
const data=(extra={})=>({ok:true,protocol:1,mode:'ranked',enabled:true,serverNow:Date.now(),profile:{uid:'alice',name:'سامي',rank:2450,gold:4800},tier:{index:2,min:2000,next:3000,name:'صاعد',fee:300,win:500,rankWin:61,rankLoss:36},entry:{price:300},progress:{status:'idle',stage:0,wins:0,losses:0},search:null,assignment:null,...extra});
const cupData=(extra={})=>({ok:true,profile:{uid:'alice',gold:4800},rules:{rankWin:80,rankLoss:30,lossesPerStage:3},progress:{attemptId:null,status:'idle',stage:0,wins:0,losses:0},entry:{price:0},serverNow:Date.now(),search:null,assignment:null,...extra});
function fixture({bootHome=false,initialStorage=[]}={}){
 const elements=new Map(),timers=new Map(),storage=new Map(initialStorage);let serial=0,legacyCalls=0,entered=0;
 const element=()=>({dataset:{},classList:{add(){},remove(){},toggle(){}},setAttribute(k,v){this[k]=v;},querySelector:()=>element(),querySelectorAll:()=>[],focus(){},remove(){},innerHTML:'',textContent:''});
 for(const id of ['mjRanked','mjBody','mjGold','mjSubtitle','mjMessage'])elements.set(id,element());
 const document={hidden:false,documentElement:element(),body:element(),getElementById:id=>elements.get(id)||null,addEventListener(){},querySelector:()=>null};
 const context={window:{addEventListener(){},uiCupOpen:()=>legacyCalls++,MajabeedBaloot:{state:{selected:'majabeed'}},MajabeedCup:{openLegacy:()=>legacyCalls++}},document,FB:{user:{uid:'alice',getIdToken:async()=>'token'}},ONL:{active:false},GAME_SRV:'fixture',localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},crypto:{randomUUID:()=>String(++serial).padStart(12,'0')},AbortController,URL,location:{href:'https://fixture/'},history:{replaceState(){}},fetch:async()=>({ok:true,json:async()=>data()}),setTimeout:(fn,ms)=>{const id=++serial;timers.set(id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>0,clearInterval(){},enterOnline(){entered++;return true;},leaveOnline(){context.ONL.active=false;}};
 const bootCalls=[];
 if(bootHome){
  const home=element();home.classList.contains=()=>false;elements.set('home',home);
  Object.assign(context,{QUICK_SEARCH:{wanted:true,assigned:false,ws:{readyState:1}},TIER_ENTRY:{busy:false},MATCH:{on:false},quickConnect:()=>bootCalls.push('legacy-connect'),quickClose:()=>{context.QUICK_SEARCH.ws=null;bootCalls.push('legacy-close');}});
  context.window.MajabeedAds={preload:()=>bootCalls.push(context.QUICK_SEARCH.wanted?'blocked-preload':'safe-preload')};
 }
 vm.createContext(context);
 if(bootHome){const core=coreSource(),start=core.indexOf('function quickScreen('),end=core.indexOf('function quickConnect(',start);vm.runInContext(core.slice(start,end),context);}
 vm.runInContext(source.replace(' window.MajabeedRanked={',' window.__ranked={R,L,H,api,reconcileCup,legacyPresentation,action,accept,join,hide,render,rankedLobby,cupLobby,lobby,search,found,enter,state,account,loadLeaders,leadersView,fetchResult,resultView,beginExit,confirmExit,exitReleased};window.MajabeedRanked={'),context);
 const h=context.window.__ranked;h.R.open=true;h.R.data=data();
 return {context,h,elements,timers,storage,bootCalls,legacyCalls:()=>legacyCalls,entered:()=>entered,fire:async ms=>{for(const [id,t]of [...timers])if(t.ms===ms){timers.delete(id);t.fn();}await flush();}};
}

test('opening deal intent is sent only for this page new search and never by resume',async()=>{
 for(const mode of ['ranked','cup']){
  const assignment={room:'cm-new-match',playerId:'cp-alice',requestId:'new-search',mode,status:'waiting',players:[]};
  const make=()=>{const f=fixture(),calls=[];f.h.R.mode=mode;f.context.enterOnline=options=>{calls.push(options);return true;};f.context.fetch=async url=>({ok:true,json:async()=>url.includes('/cup/state')?cupData():data({mode,assignment})});return {f,calls};};
  const fresh=make();fresh.f.h.R.autoEnterRequest='new-search';await fresh.f.context.window.MajabeedRanked.refresh();assert.equal(fresh.calls.length,1);assert.equal(fresh.calls[0].freshMatch,true);
  const restored=make();await restored.f.context.window.MajabeedRanked.refresh();assert.equal(restored.calls.length,0);await restored.f.h.action('resume');assert.equal(restored.calls.length,1);assert.equal(restored.calls[0].freshMatch,false);
  const stale=make();stale.f.h.R.autoEnterRequest='another-search';await stale.f.context.window.MajabeedRanked.refresh();assert.equal(stale.calls.length,0);
 }
});
test('ranked uses real rank assets and the approved copy; cup has attempt-wide remaining chances',()=>{
 const f=fixture(),rank=f.h.rankedLobby(data()),cup=f.h.cupLobby(data({mode:'cup',progress:{status:'active',stage:2,wins:1,losses:2}}));
 assert.match(rank,/صافي ربح الفوز/);assert.match(rank,/rank-2.svg/);assert.match(cup,/الفرص المتبقية/);assert.match(cup,/1 من 3 فرص متبقية/);assert.doesNotMatch(source,/قلوب المحاولة|منافسة واحدة للجميع|أربعة لاعبين · قوانين واحدة/);
 assert.doesNotMatch(f.h.found(data({assignment:{playerId:'p0',players:[0,1,2,3].map(i=>({pid:'p'+i,name:'اسم',rankName:'صاعد',mode:i%2?'cup':'ranked'}))}})),/cup|ranked|بطولة|أربعة لاعبين/);
});
test('entry uses the shared ad gate and creates no request until admission',async()=>{
 const f=fixture(),hold=defer();let admit,calls=0;f.context.window.MajabeedEntryGate={run:fn=>{admit=fn;return hold.promise;}};f.context.fetch=async()=>{calls++;return {ok:true,json:async()=>data()};};
 const pending=f.h.join();await flush();assert.equal(calls,0);assert.equal(f.h.R.requestId,null);f.h.hide();assert.equal(await admit(),false);hold.resolve(false);await pending;assert.equal(calls,0);
});
test('an uncertain join retains its request and cannot start another charged request',async()=>{
 const f=fixture();let calls=0;f.context.window.MajabeedEntryGate={run:fn=>fn()};f.context.fetch=async()=>{calls++;throw Error('offline');};await f.h.join();const id=f.h.R.requestId;assert.ok(id);assert.equal(f.storage.get('majabeed-ranked-request:alice'),id);await f.h.join();assert.equal(calls,1);assert.ok(f.h.R.error);
});
test('stalled tokens have a bounded deadline and late resolution cannot fetch',async()=>{
 const f=fixture(),token=defer();let requests=0;f.context.FB.user.getIdToken=()=>token.promise;f.context.fetch=async()=>{requests++;return {ok:true,json:async()=>data()};};
 const pending=f.context.window.MajabeedRanked.refresh();await f.fire(12000);await pending;assert.equal(f.h.R.loading,false);assert.ok(f.h.R.error);token.resolve('late');await flush();assert.equal(requests,0);
});
test('switching account or closing ignores a late lobby response',async()=>{
 const f=fixture(),body=defer();f.context.fetch=async()=>({ok:true,json:()=>body.promise});const pending=f.context.window.MajabeedRanked.refresh();await flush();f.context.FB.user={uid:'bob',getIdToken:async()=>'b'};f.h.account('bob');body.resolve(data());await pending;assert.equal(f.h.R.data,null);assert.equal(f.h.R.open,false);assert.equal(f.h.R.uid,'bob');
});
test('legacy active cup continues its owned attempt with modern presentation and no new admission',async()=>{
 const f=fixture(),urls=[];f.context.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>url.includes('/cup/state')?cupData({progress:{status:'active',attemptId:'old-attempt',stage:1,wins:2,losses:1}}):data({mode:'cup',legacyCup:true})};};f.h.R.mode='cup';await f.context.window.MajabeedRanked.refresh();assert.equal(f.legacyCalls(),1);assert.equal(f.h.R.open,false);assert.equal(f.entered(),0);assert.equal(urls.filter(u=>u.includes('/join')).length,0);
});
test('fresh or terminal cup always shows new rules, including stale ranked legacy flag',async()=>{
 for(const status of ['idle','lost','won']){
  const f=fixture(),urls=[];f.h.R.mode='cup';f.context.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>url.includes('/cup/state')?cupData({progress:{status,attemptId:status==='idle'?null:'finished-attempt',stage:2,wins:0,losses:3},entry:{price:500}}):data({mode:'cup',legacyCup:true})};};
  await f.context.window.MajabeedRanked.refresh();assert.equal(f.legacyCalls(),0);assert.equal(f.h.R.open,true);assert.equal(f.h.R.data.entry.price,500);assert.equal(f.h.R.data.legacyCup,false);assert.match(f.elements.get('mjBody').innerHTML,/الفرص الثلاث لا تتجدد/);assert.match(f.elements.get('mjBody').innerHTML,/لا تُضاف أو تُخصم نقاط التصنيف/);assert.ok(urls.every(u=>!u.includes('/join')));
 }
});
test('an old reservation is retained even before its attempt is active',async()=>{
 for(const owned of [{search:{requestId:'legacy-owned',humanCount:7}},{assignment:{room:'cup-owned',playerId:'own-seat',status:'waiting'}}]){
  const f=fixture();f.h.R.mode='cup';f.context.fetch=async url=>({ok:true,json:async()=>url.includes('/cup/state')?cupData(owned):data({mode:'cup',legacyCup:false})});await f.context.window.MajabeedRanked.refresh();assert.equal(f.legacyCalls(),1);assert.equal(f.h.R.open,false);assert.equal(f.entered(),0);
 }
});
test('confirmed terminal attempt cannot bounce back through either profile cache',()=>{
 const f=fixture(),terminal=cupData({progress:{status:'won',attemptId:'a',stage:2,wins:4,losses:1}}),stale=cupData({progress:{status:'active',attemptId:'a',stage:2,wins:3,losses:1}}),rank=data({mode:'cup',legacyCup:true});
 f.h.reconcileCup(rank,terminal);assert.equal(f.h.reconcileCup(rank,stale).progress.status,'won');assert.equal(f.legacyCalls(),0);
 f.h.reconcileCup(rank,cupData({progress:{status:'active',attemptId:'b'}}));assert.equal(f.legacyCalls(),1);f.h.account('bob');assert.equal(f.h.R.legacyResolved,null);
});
test('a new active attempt is not confused with its historical completed result',()=>{
 const f=fixture(),d=data({mode:'cup',legacyCup:false,progress:{status:'active',attemptId:'new',stage:1,losses:1},lastResult:{status:'won',attemptId:'previous'}}),legacy=cupData({progress:{status:'active',attemptId:'new'}});
 assert.equal(f.h.reconcileCup(d,legacy),d);assert.equal(f.legacyCalls(),0);
});
test('fresh attempt version resolves cached ranked state in both directions',()=>{
 const old=fixture(),active=cupData({progress:{status:'active',rulesVersion:1,attemptId:'old'}});
 assert.equal(old.h.reconcileCup(data({mode:'cup',legacyCup:false}),active),null);assert.equal(old.legacyCalls(),1);
 const current=fixture(),v2=cupData({progress:{status:'active',rulesVersion:2,attemptId:'new',stage:2,wins:1,losses:2}});
 const resolved=current.h.reconcileCup(data({mode:'cup',legacyCup:true}),v2);assert.equal(current.legacyCalls(),0);assert.equal(resolved.progress.rulesVersion,2);assert.equal(resolved.progress.losses,2);assert.equal(resolved.legacyCup,false);
});
test('paused entry or failed ownership refresh cannot post a stale join',async()=>{
 for(const blocked of [{enabled:false},{error:'لم تصل حالة الكأس'}]){
  const f=fixture();f.h.R.mode='cup';f.h.R.data=data({mode:'cup',enabled:blocked.enabled??true});f.h.R.error=blocked.error||'';let posts=0;f.context.window.MajabeedEntryGate={run:fn=>fn()};f.context.fetch=async()=>{posts++;throw Error('unexpected admission');};await f.h.join();assert.equal(posts,0);assert.equal(f.h.R.requestId,null);
 }
});
test('unconfirmed cup ownership blocks new entry instead of hiding a failed lookup',async()=>{
 const f=fixture();f.h.R.mode='cup';f.h.R.data=null;f.context.fetch=async url=>{if(url.includes('/cup/state'))throw Error('offline');return {ok:true,json:async()=>data({mode:'cup'})};};await f.context.window.MajabeedRanked.refresh();assert.equal(f.h.R.data,null);assert.ok(f.h.R.error);assert.equal(f.legacyCalls(),0);
});
test('continuation presentation preserves actual rules and never fabricates a roster or countdown',()=>{
 const f=fixture(),active=cupData({progress:{status:'active',stage:1,wins:2,losses:1,attemptId:'a'}}),before=JSON.stringify(active),view=f.h.legacyPresentation({data:active});
 assert.match(view.body,/قواعد المحاولة القائمة/);assert.match(view.body,/الفوز \+80 والخسارة −30/);assert.doesNotMatch(view.body,/الفرص الثلاث لا تتجدد/);assert.equal(JSON.stringify(active),before);assert.match(view.footer,/data-mc="start"/);
 const queue=f.h.legacyPresentation({data:{...active,search:{humanCount:9,joinedAt:1,requestId:'q'}}});assert.match(queue.body,/>9<\/bdi> في قائمة البحث/);assert.doesNotMatch(queue.body,/قريبين من رتبتك|9 \/ 4|فريقك جاهز|mjCountdown/);
 const found=f.h.legacyPresentation({data:{...active,assignment:{room:'cup-a',playerId:'p',status:'settling'}}});assert.match(found.body,/تأكيد النتيجة/);assert.doesNotMatch(found.footer,/data-mc="resume"/);
});
test('own assignment restores cancellation identity; roster never chooses another player seat',async()=>{
 const f=fixture(),assignment={room:'cm-abc',playerId:'cp-alice',requestId:'request-alice',mode:'cup',status:'waiting',players:[]};f.h.accept(data({mode:'cup',assignment}));assert.equal(f.h.R.requestId,'request-alice');f.h.enter(assignment);assert.deepEqual({...f.context.ONL.assignmentPid},{room:'cm-abc',pid:'cp-alice'});assert.equal(f.entered(),1);
 f.context.ONL.active=true;f.context.ONL.room='cm-abc';f.context.ONL.cup={rankedProtocol:1,room:'cm-abc'};f.h.state({cup:{rankedProtocol:1,room:'cm-abc',startAt:Date.now()+3000},status:'lobby'});assert.equal(f.h.R.open,true);f.h.state({cup:{rankedProtocol:1,room:'cm-abc'},status:'playing'});assert.equal(f.h.R.open,false);
});
test('cancel failure preserves the reservation and never reports a successful refund',async()=>{
 const f=fixture();f.h.R.requestId='request-alice';f.context.fetch=async()=>({ok:false,json:async()=>({ok:false,code:'MATCH_STARTED'})});const result=await f.h.action('cancel');assert.equal(result,false);assert.equal(f.h.R.requestId,'request-alice');assert.match(f.h.R.error,/المباراة/);
});
test('all game join transports and reauthentication carry the new capability; old result hooks ignore it',()=>{
 const core=coreSource();const joins=[...core.matchAll(/\{type:'join',([^\n]+)/g)].filter(j=>j[1].includes('features:'));assert.ok(joins.length>=4);for(const j of joins)assert.match(j[1],/rankedProtocol:1/);assert.match(core,/type:'auth',rankedProtocol:1/);assert.match(core,/MajabeedRanked\?\.returnMode/);assert.match(webSource('ui-cup.js'),/if\(msg.cup\?\.rankedProtocol===1\)return/);
});
const champions=(start,count)=>Array.from({length:count},(_,i)=>({uid:'champ-'+(start+i),position:start+i,name:'بطل '+(start+i),avatar:'',titles:200-start-i}));
test('cup champions are accessible and continue beyond50 and100 without admission',async()=>{
 const f=fixture(),calls=[];f.h.R.mode='cup';f.h.R.data=data({mode:'cup'});assert.match(f.h.lobby(f.h.R.data),/data-rk="leaders"/);
 f.context.fetch=async url=>{calls.push(url);const cursor=new URL(url).searchParams.get('cursor'),start=cursor==='page3'?101:cursor==='page2'?51:1;return {ok:true,json:async()=>({ok:true,pagination:1,leaders:champions(start,start===101?13:50),hasMore:start<101,nextCursor:start===1?'page2':start===51?'page3':null})};};
 await f.h.action('leaders');assert.equal(f.h.L.rows.length,50);assert.match(f.h.leadersView(),/الزعيم/);await f.h.action('leaders-more');assert.equal(f.h.L.rows.length,100);await f.h.action('leaders-more');assert.equal(f.h.L.rows.length,113);assert.equal(f.h.L.cursor,null);assert.equal(new Set(f.h.L.rows.map(p=>p.uid)).size,113);assert.ok(calls.every(url=>url.includes('/cup/leaders?pageSize=50')));assert.equal(f.entered(),0);assert.equal(f.h.R.requestId,null);
 await f.h.action('journey');assert.equal(f.h.R.tab,'journey');assert.equal(f.h.R.open,true);
});
test('old server top100 response remains browsable50 at a time without claiming all champions',async()=>{
 const f=fixture();f.h.R.mode='cup';let calls=0;f.context.fetch=async()=>{calls++;return {ok:true,json:async()=>({ok:true,leaders:champions(1,100)})};};
 await f.h.action('leaders');assert.equal(f.h.L.rows.length,50);await f.h.action('leaders-more');assert.equal(f.h.L.rows.length,100);assert.equal(calls,1);assert.match(f.h.leadersView(),/المتاح حاليًا: أول 100 بطل/);assert.doesNotMatch(f.h.leadersView(),/تم عرض جميع الأبطال/);
});
test('champion page failure preserves loaded rows and account changes discard late data',async()=>{
 const f=fixture();f.h.R.mode='cup';let fail=false;f.context.fetch=async()=>fail?{ok:false,json:async()=>({ok:false,code:'LEADERS_EXPIRED'})}:{ok:true,json:async()=>({ok:true,pagination:1,leaders:champions(1,50),hasMore:true,nextCursor:'next'})};
 await f.h.action('leaders');fail=true;await f.h.action('leaders-more');assert.equal(f.h.L.rows.length,50);assert.equal(f.h.L.expired,true);assert.match(f.h.leadersView(),/تحديث الترتيب/);
 const late=defer();f.context.fetch=async()=>({ok:true,json:()=>late.promise});const pending=f.h.loadLeaders();await flush();f.context.FB.user={uid:'bob',getIdToken:async()=>'b'};f.h.account('bob');late.resolve({ok:true,pagination:1,leaders:champions(1,50),hasMore:false,nextCursor:null});await pending;assert.equal(f.h.L.rows,null);assert.equal(f.h.R.open,false);
});
test('legacy cup opens shared champions directly and returns without a ranked request',async()=>{
 const f=fixture();let back=0;const urls=[];f.context.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>({ok:true,pagination:1,leaders:[],hasMore:false,nextCursor:null})};};
 f.context.window.MajabeedRanked.openChampions(()=>back++);await flush();assert.equal(f.h.R.tab,'leaders');assert.equal(urls.length,1);assert.match(urls[0],/\/cup\/leaders/);await f.h.action('close');assert.equal(back,1);assert.equal(f.h.R.open,false);assert.match(webSource('ui-cup.js'),/name==='leaders'&&window\.MajabeedRanked\?\.openChampions/);
});
test('cup spectators never fetch a personal result or acquire a participant return mode',async()=>{
 const f=fixture();let calls=0;f.context.fetch=async()=>{calls++;return {ok:true,json:async()=>data()};};Object.assign(f.context.ONL,{active:true,room:'cm-watch',status:'over',spectateOnly:true,cup:{rankedProtocol:1,room:'cm-watch',match:'cm-watch'},view:{viewerStatus:'spectator'}});
 f.h.state({status:'over',cup:f.context.ONL.cup,view:f.context.ONL.view});await f.h.fetchResult();assert.equal(calls,0);assert.equal(f.context.window.MajabeedRanked.returnMode(),null);assert.equal(f.h.R.result,null);
 f.h.R.open=false;f.h.state({status:'closed',cup:f.context.ONL.cup,view:f.context.ONL.view});assert.equal(f.context.ONL.active,false);assert.equal(f.h.R.open,false);assert.equal(calls,0);
});

test('Cup search quotes free, continuing and paid attempts without changing entry economics',()=>{
 const f=fixture();f.h.R.mode='cup';
 for(const [entry,progress,expected] of [
  [{price:0},{status:'idle'},'المشاركة مجانية · بطولة مجابيد'],
  [{price:0,continuation:true},{status:'active'},'متابعة المحاولة مجانية · بطولة مجابيد'],
  [{price:500},{status:'lost'},'500 ذهب للمحاولة الجديدة · لم تُخصم بعد']
 ]){
  const d=data({mode:'cup',entry,progress,search:{players:[]}}),before=JSON.stringify(d),markup=f.h.search(d);
  assert.ok(markup.includes(expected));assert.doesNotMatch(markup,/لم تُخصم رسوم الدخول بعد/);assert.match(markup,/data-rk="cancel"/);assert.match(markup,/بطولة مجابيد/);assert.equal(JSON.stringify(d),before);
  if(entry.price>0)assert.doesNotMatch(markup,/المشاركة مجانية|متابعة المحاولة مجانية/);
 }
 const unknown=f.h.search(data({mode:'cup',entry:{},search:{players:[]}}));assert.doesNotMatch(unknown,/المشاركة مجانية|0 ذهب/);assert.match(unknown,/جارٍ تأكيد المشاركة/);
});
test('committed Cup participation never claims a paid attempt was free from its new continuation quote',()=>{
 const f=fixture();f.h.R.mode='cup';
 const markup=f.h.found(data({mode:'cup',entry:{price:0,continuation:true},progress:{status:'active'},assignment:{startAt:Date.now(),status:'starting',players:[]}}));
 assert.match(markup,/تم تأكيد المشاركة في بطولة مجابيد/);assert.doesNotMatch(markup,/رسوم الدخول|المشاركة مجانية|متابعة المحاولة مجانية/);assert.match(markup,/data-rk="resume"/);
});
test('ranked admission copy and layout remain separate from the fixed Cup content',()=>{
 const f=fixture();f.h.R.mode='ranked';const queue=f.h.search(data({search:{players:[]}}));
 assert.match(queue,/لم تُخصم رسوم الدخول بعد/);assert.doesNotMatch(queue,/mj-cup-content|بطولة مجابيد|المشاركة مجانية/);
 const found=f.h.found(data({assignment:{startAt:Date.now(),status:'starting',players:[]}}));assert.match(found,/تم تأكيد رسوم الدخول/);assert.doesNotMatch(found,/mj-cup-content/);
});
test('legacy Cup queue uses its own truthful participation quote',()=>{
 const f=fixture();
 for(const [entry,progress,expected] of [[{price:0},{status:'idle'},'المشاركة مجانية'],[{price:500},{status:'active'},'متابعة المحاولة مجانية'],[{price:500},{status:'lost'},'500 ذهب للمحاولة الجديدة · لم تُخصم بعد']]){
  const result=f.h.legacyPresentation({data:cupData({entry,progress,search:{humanCount:1}})});
  assert.ok(result.footer.includes(expected));assert.doesNotMatch(result.footer,/لم تُخصم رسوم الدخول بعد/);assert.match(result.footer,/data-mc="cancel"/);
 }
});


test('ranked presentation uses the two new crests and actual server quotes, with accurate next-tier text',()=>{
 const f=fixture();
 for(const tier of [{index:8,min:15000,next:20000,name:'سيد اللعبة',fee:1100,win:1650,rankWin:107,rankLoss:64},{index:9,min:20000,next:null,name:'شيخ المجابيد',fee:1210,win:1815,rankWin:118,rankLoss:71}]){
  const html=f.h.rankedLobby(data({tier,profile:{uid:'alice',name:'سامي',gold:9000,rank:tier.min}}));
  assert.match(html,new RegExp('rank-'+tier.index+'\\.svg'));assert.ok(html.includes(tier.name));assert.ok(html.includes('>'+tier.fee+'</bdi>'));assert.ok(html.includes('>+'+(tier.win-tier.fee)+'</bdi>'));assert.ok(html.includes('>'+tier.rankWin+'</bdi>')||html.includes('>+'+tier.rankWin+'</bdi>'));
  if(tier.next)assert.match(html,/طريقك إلى <b>شيخ المجابيد<\/b>/);else assert.match(html,/أعلى رتبة/);assert.doesNotMatch(html,/undefined|NaN/);
 }
 const legacy=f.h.rankedLobby(data({tier:{index:7,min:10000,next:null,name:'نابغة',fee:1000,win:1500,rankWin:97,rankLoss:58},profile:{uid:'alice',name:'سامي',gold:9000,rank:20000}}));
 assert.match(legacy,/rank-7\.svg/);assert.match(legacy,/>1000<\/bdi>/);assert.match(legacy,/>\+500<\/bdi>/);assert.doesNotMatch(legacy,/شيخ المجابيد/);
});


test('reopening a previous assignment never forces navigation and Close returns to home',async()=>{
 const f=fixture(),assignment={room:'cm-previous',playerId:'cp-alice',requestId:'request-before-restart',mode:'ranked',status:'playing',players:[]};
 f.h.account('alice');f.h.R.open=true;f.context.fetch=async()=>({ok:true,json:async()=>data({assignment})});
 await f.context.window.MajabeedRanked.refresh();assert.equal(f.entered(),0);assert.equal(f.h.R.requestId,assignment.requestId);assert.equal(f.h.R.open,true);
 await f.h.action('close');assert.equal(f.entered(),0);assert.equal(f.h.R.open,false);
});
test('only the search explicitly started in this foreground session auto-enters its assignment',async()=>{
 const f=fixture(),assignment={room:'cm-current',playerId:'cp-alice',requestId:'current-request',mode:'ranked',status:'waiting',players:[]};
 f.h.account('alice');f.h.R.open=true;f.h.R.autoEnterRequest='current-request';f.context.fetch=async()=>({ok:true,json:async()=>data({assignment})});
 await f.context.window.MajabeedRanked.refresh();assert.equal(f.entered(),1);assert.equal(f.context.ONL.assignmentPid.room,'cm-current');
});
test('authoritative absence of search and assignment clears the old local request immediately',async()=>{
 const f=fixture();f.h.account('alice');f.h.R.requestId='old-request';f.storage.set('majabeed-ranked-request:alice','old-request');
 f.h.accept(data());assert.equal(f.h.R.requestId,null);assert.equal(f.storage.has('majabeed-ranked-request:alice'),false);
});
test('closing a pending match stops any later automatic navigation',()=>{
 const f=fixture();f.h.R.autoEnterRequest='old-request';f.h.hide();assert.equal(f.h.R.autoEnterRequest,null);
});


test('ranked counts are removed and the home observer makes no count request',async()=>{
 const f=fixture(),requests=[];let removed=0;f.h.R.open=false;f.elements.set('uiQuickTotal',{remove(){removed++;}});
 f.context.fetch=async url=>{requests.push(url);return {ok:true,json:async()=>data()};};
 f.context.window.MajabeedRanked.searchCountScreen('home');await f.context.window.MajabeedRanked.refreshCount();await flush();assert.equal(requests.length,0);assert.ok(removed>=1);assert.equal(f.h.H.active,false);
 const core=coreSource(),start=core.indexOf('function quickCounts(){'),end=core.indexOf('// v346:',start),ctx={document:{querySelectorAll:()=>[{remove(){removed++;}}]}};vm.createContext(ctx);vm.runInContext(core.slice(start,end),ctx);ctx.quickCounts();assert.ok(removed>=2);
 assert.doesNotMatch(webSource('index.html'),/id="uiQuickTotal"/);assert.doesNotMatch(core,/يبحثون الآن|data-quick-tier="/);
});
test('ranked search removes its numeric count while Cup preserves its current count',()=>{
 const f=fixture(),d=data({search:{players:[{name:'سامي'}],joinedAt:Date.now()}});
 f.h.R.mode='ranked';assert.doesNotMatch(f.h.search(d),/mj-search-count|لاعبين في البحث/);
 f.h.R.mode='cup';assert.match(f.h.search({...d,mode:'cup'}),/mj-search-count/);assert.match(f.h.search({...d,mode:'cup'}),/1 \/ 4/);
});

test('initial home closes the legacy count observer before the first modern ad preload',()=>{
 const f=fixture({bootHome:true});assert.equal(f.context.QUICK_SEARCH.wanted,false);assert.equal(f.context.QUICK_SEARCH.ws,null);
 assert.deepEqual(f.bootCalls,['legacy-close','safe-preload']);assert.equal(f.entered(),0);assert.equal(f.h.R.requestId,null);
});

function activeRanked(f,extra={}){
 const assignment={room:'cm-old',playerId:'cp-alice',requestId:'rk-old',mode:'ranked',status:'playing',players:[],...extra};
 Object.assign(f.context.ONL,{active:true,status:'playing',room:assignment.room,pid:assignment.playerId,you:assignment.playerId,transport:'ws',cup:{rankedProtocol:1,match:assignment.room,room:assignment.room},view:{seats:[assignment.playerId]},ws:{readyState:1}});
 f.h.accept(data({mode:assignment.mode,assignment,lastResult:{match:'cm-previous'}}));f.h.R.match={room:assignment.room,mode:assignment.mode};f.h.R.autoEnterRequest=assignment.requestId;return assignment;
}
test('explicit ranked exit persists old identity and blocks stale state until authoritative ownership is released',async()=>{
 const f=fixture(),assignment=activeRanked(f),requests=[];let released=false;
 f.context.fetch=async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>url.includes('/ws/')?{ok:true}:data(released?{lastResult:{match:'cm-old',forfeited:true}}:{assignment})};};
 assert.equal(f.h.beginExit(),true);assert.equal(f.h.R.autoEnterRequest,null);assert.ok(f.storage.has('majabeed-ranked-exit:alice'));
 Object.assign(f.context.ONL,{active:false,room:null,cup:null});await flush();
 assert.equal(requests.filter(x=>x.url.includes('/ws/cm-old?send=1&pid=cp-alice')).length,1);assert.equal(JSON.parse(requests[0].options.body).type,'leave');assert.equal(JSON.parse(requests[0].options.body).idToken,'token');assert.equal(requests[0].options.headers.authorization,'Bearer token');
 assert.equal(f.h.R.exit.acknowledged,false);assert.equal(f.h.R.requestId,'rk-old');f.h.enter(assignment);await f.h.action('resume');assert.equal(f.entered(),0);
 let ads=0;f.context.window.MajabeedEntryGate={run:fn=>{ads++;return fn();}};await f.h.join();assert.equal(ads,0);
 released=true;await f.h.confirmExit();assert.equal(f.h.R.exit,null);assert.equal(f.h.R.requestId,null);assert.equal(f.storage.has('majabeed-ranked-exit:alice'),false);assert.equal(f.storage.has('majabeed-ranked-request:alice'),false);
 f.context.fetch=async(url,options)=>({ok:true,json:async()=>url.includes('/join')?data({search:{requestId:JSON.parse(options.body).requestId,players:[]}}):data()});await f.h.join();assert.equal(ads,1);assert.notEqual(f.h.R.requestId,'rk-old');
});
test('failed departure and state requests retain intent across close and never silently unlock searching',async()=>{
 const f=fixture(),assignment=activeRanked(f);f.context.fetch=async()=>{throw Error('offline');};f.h.beginExit();Object.assign(f.context.ONL,{active:false,room:null});await flush();
 assert.ok(f.h.R.exit);assert.match(f.h.R.error,/تأكيد الانسحاب/);assert.ok(f.storage.has('majabeed-ranked-exit:alice'));await f.h.action('close');assert.equal(f.h.R.open,false);assert.ok(f.h.R.exit);f.h.enter(assignment);assert.equal(f.entered(),0);
});
test('restored intent clears on authoritative absence even when HTTP reply failed and lastResult was overwritten or missing',async()=>{
 for(const lastResult of [null,{match:'cm-newer'},{match:'cm-previous'}]){
  const e={uid:'alice',match:'cm-old',room:'cm-old',pid:'cp-alice',mode:'ranked',requestId:'rk-old',previousResult:'cm-previous',acknowledged:false};
  const f=fixture({initialStorage:[['majabeed-ranked-exit:alice',JSON.stringify(e)],['majabeed-ranked-request:alice','rk-old']]});
  f.context.fetch=async url=>{if(url.includes('/ws/'))throw Error('old room unavailable');return {ok:true,json:async()=>data({lastResult})};};await flush();
  assert.equal(f.h.R.exit,null);assert.equal(f.h.R.requestId,null);assert.equal(f.entered(),0);
 }
});
test('a newer assignment is preserved and never receives the old departure or automatic resume',async()=>{
 const f=fixture();activeRanked(f);const newer={room:'cm-new',playerId:'cp-new',requestId:'rk-new',mode:'ranked',status:'playing',players:[]},urls=[];
 f.context.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>url.includes('/ws/')?{ok:true}:data({assignment:newer,lastResult:{match:'cm-newer-result'}})};};
 f.h.beginExit();Object.assign(f.context.ONL,{active:false,room:'cm-new',pid:'cp-new'});await flush();
 assert.equal(f.h.R.exit,null);assert.equal(f.h.R.requestId,'rk-new');assert.equal(f.h.R.data.assignment.room,'cm-new');assert.equal(f.entered(),0);assert.ok(urls.some(x=>x.includes('/ws/cm-old?')));assert.ok(urls.every(x=>!x.includes('/ws/cm-new')));
});
test('account change aborts an exit before its token resolves and keeps only the old account intent',async()=>{
 const f=fixture(),token=defer();activeRanked(f);let requests=0;f.context.FB.user.getIdToken=()=>token.promise;f.context.fetch=async()=>{requests++;return {ok:true,json:async()=>data()};};f.h.beginExit();await flush();
 f.context.FB.user={uid:'bob',getIdToken:async()=> 'bob-token'};f.h.account('bob');token.resolve('alice-token');await flush();assert.equal(requests,0);assert.equal(f.h.R.exit,null);assert.ok(f.storage.has('majabeed-ranked-exit:alice'));assert.equal(f.storage.has('majabeed-ranked-exit:bob'),false);
});
test('wrong-account, invalid protocol and partial ownership snapshots cannot confirm an exit',async()=>{
 const absent=data();delete absent.assignment;delete absent.search;
 for(const bad of [data({profile:{uid:'bob'}}),data({protocol:9}),absent,data({assignment:undefined}),data({search:undefined}),data({assignment:{}}),data({search:{}}),data({assignment:'none'}),data({search:[]})]){const f=fixture();activeRanked(f);f.context.fetch=async url=>({ok:true,json:async()=>url.includes('/ws/')?{ok:true}:bad});f.h.beginExit();await flush();assert.ok(f.h.R.exit);assert.equal(f.h.R.requestId,'rk-old');assert.equal(f.entered(),0);}
});
test('a normal finish winning the leave race releases intent without inventing a second loss',async()=>{
 const f=fixture();activeRanked(f);const result={match:'cm-old',won:true,forfeited:false,rankDelta:61};f.context.fetch=async url=>({ok:true,json:async()=>url.includes('/ws/')?{ok:true}:data({lastResult:result})});
 f.h.beginExit();await flush();assert.equal(f.h.R.exit,null);assert.equal(f.h.R.data.lastResult.won,true);assert.equal(f.h.R.data.lastResult.forfeited,false);
});
test('repeated explicit exit uses one pending request and late old-room frames cannot reopen it',async()=>{
 const f=fixture(),response=defer();activeRanked(f);let departures=0;f.context.fetch=async url=>{if(url.includes('/ws/')){departures++;return {ok:true,json:()=>response.promise};}return {ok:true,json:async()=>data()};};
 assert.equal(f.h.beginExit(),true);assert.equal(f.h.beginExit(),true);await flush();assert.equal(departures,1);f.h.state({cup:{rankedProtocol:1,room:'cm-old',match:'cm-old'},status:'closed'});assert.equal(f.entered(),0);assert.ok(f.h.R.exit);response.resolve({ok:true});await flush();assert.equal(f.h.R.exit,null);
});
test('temporary disconnect, spectators and completed matches never create an explicit-exit intent',()=>{
 const f=fixture();activeRanked(f);f.context.ONL.status='over';assert.equal(f.h.beginExit(),false);f.context.ONL.status='playing';f.context.ONL.spectateOnly=true;assert.equal(f.h.beginExit(),false);f.context.ONL.spectateOnly=false;f.context.ONL.active=false;assert.equal(f.h.beginExit(),false);assert.equal(f.h.R.exit,null);
});
test('core explicit leave clears room, return lease and matchmaking flags before returning home',async()=>{
 const f=fixture();activeRanked(f);let reset=0,home=0,departures=0,closed=0;Object.assign(f.context.ONL,{sessionMatch:'old-match',sessionToken:'old-token',queue:[{type:'action'}],ws:{readyState:1,send(){departures++;},close(){closed++;}}});
 f.context.window.UISessionReturn={reset(){reset++;}};const loader={dataset:{scene:'diwaniya'},style:{},classList:{add(){},remove(){}}};f.context.$=()=>loader;
 for(const name of ['uiRememberRoom','uiFriendlyEntryCancel','uiHomeWalletTrackLeave','uiSessionStartReset','quickClose'])f.context[name]=()=>{};
 f.context.uiOnlineLeaveMessage=()=>({type:'leave'});f.context.uiOnlineLeaveFallback=()=>{throw Error('ranked exit owns its durable HTTP departure');};f.context.oDisconnectTransport=()=>{f.context.ONL.ws=null;};f.context.goHome=()=>home++;f.context.MATCH={on:true};f.context.QUICK_SEARCH={wanted:true,assigned:true};f.context.FB.ready=false;f.context.location.pathname='/';
 f.context.fetch=async url=>({ok:true,json:async()=>url.includes('/ws/')?{ok:true}:data()});const core=coreSource(),start=core.indexOf('function leaveOnline(){'),end=core.indexOf('function uiSessionReturnIdentity()',start);vm.runInContext(core.slice(start,end),f.context);f.context.leaveOnline();
 assert.equal(loader.dataset.scene,'signature');assert.equal(reset,1);assert.equal(home,1);assert.equal(departures,1);assert.equal(closed,1);assert.equal(f.context.ONL.active,false);assert.equal(f.context.ONL.room,null);assert.equal(f.context.ONL.sessionMatch,null);assert.equal(f.context.ONL.sessionToken,null);assert.equal(f.context.MATCH.on,false);assert.equal(f.context.QUICK_SEARCH.wanted,false);assert.equal(f.context.QUICK_SEARCH.assigned,false);assert.equal(f.h.R.autoEnterRequest,null);await flush();assert.equal(f.h.R.exit,null);
});
