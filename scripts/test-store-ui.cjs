'use strict';
// Offline DOM checks. Don't execute inline code from the game, initialize the SDK or call a real endpoint.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {JSDOM,VirtualConsole}=require(require.resolve('jsdom',{paths:[root]}));
const overlay=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(fs.existsSync(path.join(overlay,file))?overlay:root,file),'utf8');
async function suite(environment){
const live=environment!=='SANDBOX',flight=environment==='FLIGHT',screens=[];
const prefix=flight?'/ios-store/v1/flight/':'/ios-store/v1/';
const readiness=live?prefix+'readiness':'/native/readiness';
const membership=live?prefix+'vip-status':'/vip-status';
const html=read('www/index.html'),errors=[],calls=[],attempts=[];
const vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(html,{runScripts:'outside-only',url:flight?'capacitor://localhost/':'https://offline.invalid/',pretendToBeVisual:true,virtualConsole:vc});
const w=dom.window,q=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)];
const step=async()=>{await new Promise(r=>setImmediate(r));};
const now=Date.parse('2032-01-30T22:30:00Z'),expiry=Date.parse('2032-02-28T22:30:00Z');
const user={uid:'mock-member',getIdToken:async()=>'simulated',isAnonymous:false};
let status={active:false,ready:true},changeWhileReading=false,canRestore=false;
w.Date.now=()=>now;
const blocked=msg=>{attempts.push(msg);throw Error(msg);};
const callsTo=path=>calls.filter(c=>c===path).length;
Object.assign(w,{
 MajabeedStoreEnvironment:environment,__mjStoreKit:flight?'SANDBOX':environment,APP_VERSION:'3.4.5',
 FB:{user,auth:{currentUser:user,app:{options:{projectId:live?'jops-e508d':'majabeed-sandbox'}}}},
 GAME_SRV:live?'waggif-baloot.samisalimhdmaol.workers.dev':'majabeed-sandbox.samisalimhdmaol.workers.dev',
 SHOW_STORE:true,ST:{n:()=>12345},toH:String,Capacitor:{getPlatform:()=>'ios'},toast2:t=>errors.push(t),
 Purchases:new Proxy({},{get(_,key){return blocked('SDK call '+String(key));}}),
 fetch:async (url,o)=>{
  const p=new URL(url);
  const expected=live&&p.pathname===readiness?'?appVersion=3.4.5':'';
  if(p.origin!=='https://'+w.GAME_SRV||p.search!==expected||p.hash)return blocked('unexpected URL');
  const route=p.pathname;calls.push(route);
  let data;
  if(route===readiness&&o.method==='GET')data={ok:true,environment,enabled:false,stores:{ios:false,android:false},...(live?{canRestore}:{})};
  else if(route===membership&&o.method==='POST'&&o.headers.authorization==='Bearer simulated'){
    const target=JSON.parse(o.body).uid;
    const own=live?{...status,iosStoreV1:!!(status.active&&status.iosStoreV1)}:{...status};
    if(!live)delete own.iosStoreV1;
    data={ok:true,serverTime:now,...(target&&target!==user.uid?{active:status.active}:own)};
    if(changeWhileReading){changeWhileReading=false;w.FB.user=w.FB.auth.currentUser=null;w.VipClient.reset();}
  }else return blocked('unexpected route '+route);
  return {ok:true,json:async()=>flight?{environment,...data}:data};
 }
});
const strip=name=>read('native/'+name+'.js').replace(/^import .*;$/gm,'').replace(/^export /gm,'').replace(/appl_[A-Za-z0-9]+/g,'appl_test');
const inputs=['plus-period.js','native-shop.js','ui-results-store.js','ui-vip.js'];
const scripts=all('script[src]').map(s=>s.getAttribute('src').split('?')[0]).filter(name=>inputs.includes(name));
assert.deepEqual(scripts,inputs);
for(const file of scripts){
 if(file==='native-shop.js')w.eval('(()=>{'+strip('purchases-adapter')+'\n'+strip('shop-entry')+'\n})();');
 else if(file==='ui-results-store.js'){
  const bridge=read('www/game-core.js').match(/function renderGoldPackages\(\)\{[^}]+\}/);
  assert(bridge);w.eval(read('www/'+file)+'\nwindow.renderGoldPackages='+bridge[0]);
 }else w.eval(read('www/'+file));
}
const profile=()=>q('#pfMemberStatus').textContent;
const modal=()=>q('#nativePurchaseDialog');
const opts=()=>all('#nativePurchaseDialog .mjDuration');
const close=()=>{modal().querySelector('.gcClose').click();assert(!modal());};
const noBuy=()=>{
 assert(!q('#nativePurchaseDialog .gcPrimary'));
 assert.doesNotMatch(modal().textContent,/استعادة المشتريات|اشتراك ·|شراء ·|تغيير المدة ·/);
};
async function run(){
 q('#shop').classList.remove('hidden');
 q('#uiPlusTab').click();await step();
 assert(!q('#uiPlusPanel').classList.contains('hidden'));
 const trigger=q('#mjStorePlans button');
 assert(!trigger.disabled);trigger.click();await step();
 const dates=[];
 for(const [i,plan] of ['monthly','quarterly','yearly'].entries()){
  noBuy();assert.equal(opts().length,3);
  assert(!opts()[i].disabled);opts()[i].click();await step();
  const displayed=q('#nativePurchaseDialog .mjPreview').textContent;
  assert.equal(displayed,w.PlusPeriod.preview(plan,status,now));
  assert.match(displayed,[/فبراير/,/أبريل/,/يناير/][i]);
  dates.push(displayed);noBuy();
  assert.deepEqual(all('#nativePurchaseDialog .nativeLegal a').map(a=>a.getAttribute('href')),['privacy.html','terms.html']);
  assert.doesNotMatch(modal().textContent,/TestFlight|معاينة|اختبار|تجريبي/);
  screens.push(modal().innerHTML);
  q('#nativePurchaseDialog .nativeActions .gcSecondary').click();await step();
 }
 assert.equal(new Set(dates).size,3);
 close();console.log('PASS closed store previews all durations and returns to picker',dates.join(' | '));
 canRestore=true;trigger.click();await step();
 assert.equal(all('#nativePurchaseDialog .nativeActions button').filter(b=>b.textContent==='استعادة المشتريات').length,live?1:0);
 assert(!q('#nativePurchaseDialog .gcPrimary'));assert.equal(opts().length,3);
 assert.doesNotMatch(modal().textContent,/اشتراك ·|شراء ·|تغيير المدة ·/);
 close();canRestore=false;
 console.log('PASS recovery visibility during a sales pause, no checkout and no automatic restore');
 q('#uiGoldTab').click();await step();assert.match(q('#goldPkgList').textContent,/قريبًا/);
 assert.equal(all('#goldPkgList button').length,0);
 console.log('PASS gold has no checkout when disabled');
 q('#shop').classList.add('hidden');q('#profile').classList.remove('hidden');q('#pfPanelAccount').hidden=false;
 for(const [plan,name] of [['monthly','شهري'],['quarterly','3 أشهر'],['yearly','سنوي']]){
  status={active:true,ready:true,expiresAt:expiry,plan,store:'app_store',iosStoreV1:true};
  await w.VipClient.profile(user.uid);
  assert(!q('#pfMembership').hidden);
  assert(profile().includes(name),profile());assert(profile().includes('متبقي'));
  assert(profile().includes('فبراير'));assert.equal(profile(),w.PlusPeriod.summary(status,now));
  assert.equal(q('#uiPlusStoreStatus').textContent,profile());
  assert.equal(q('#hSubscriptionStatus').textContent,'بلس مفعّل');
  assert(q('#pfAva [data-vip-badge]'));assert(w.VipClient.active());
  q('#pfMembership').click();await step();noBuy();
  screens.push(modal().innerHTML);
  assert.equal(opts().filter(b=>b.disabled).length,1);
  assert.equal(opts()[['monthly','quarterly','yearly'].indexOf(plan)].getAttribute('aria-current'),'true');
  close();
 }
 console.log('PASS exact profile, home, shop and selected duration for three active plans');
 status.active=false;await w.VipClient.refresh(true);
 assert.match(profile(),/لا يوجد اشتراك نشط/);
 assert(!q('#pfAva [data-vip-badge]'),'Expired member still shows badge');
 await w.VipClient.profile(user.uid);
 status.active=true;await w.VipClient.refresh(true);
 assert.match(profile(),/سنوي/);
 assert(q('#pfAva [data-vip-badge]'),'Activation in open account did not show badge');
 console.log('PASS open profile updates badge on expiration and activation');
 if(live){status.planChangePending=true;await w.VipClient.profile(user.uid);assert.match(profile(),/تغيير الباقة/);}
 q('#hSubscriptionBtn').click();await step();noBuy();opts()[0].click();await step();
 assert.equal(q('#nativePurchaseDialog .mjPreview').textContent,w.PlusPeriod.preview('monthly',status,now));noBuy();close();
 await w.VipClient.profile('someone-else');assert(q('#pfMembership').hidden);assert.equal(q('#vipProfile p').textContent,'عضو بلس');
 status.active=false;await w.VipClient.refresh(true);
 assert(q('#pfAva [data-vip-badge]'),'Own subscription replaced another member badge');
 status={active:true,ready:true,store:'gold',plan:'daily',expiresAt:expiry,iosStoreV1:false};
 await w.VipClient.profile(user.uid);
 if(live)assert.match(profile(),/يومي.*بالذهب/);
 else{assert.match(profile(),/تعذّر التحقق/);assert(!w.VipClient.active());}
 q('#pfMembership').click();await step();noBuy();assert.equal(opts().length,0);close();
 console.log('PASS pending dates, other member privacy and legacy protection');
 status={active:false,ready:true};await w.VipClient.profile(user.uid);assert(!w.VipClient.active());
 assert.match(profile(),/لا يوجد اشتراك نشط/);assert(!q('#pfAva [data-vip-badge]'));
 status={active:true,ready:true,store:'app_store',plan:'monthly',expiresAt:expiry,iosStoreV1:true};
 changeWhileReading=true;await w.VipClient.profile(user.uid);
 assert(!w.VipClient.active());assert(q('#pfMembership').hidden);assert.equal(profile(),'');assert(!modal());
 assert.deepEqual(errors,[]);assert.deepEqual(attempts,[]);
 console.log('PASS disabled status and sign-out while reading, no SDK. Mock reads',callsTo(membership),callsTo(readiness));
}
try{await run();return screens;}finally{w.close();}
}
(async()=>{
 const live=await suite('PRODUCTION'),sandbox=await suite('SANDBOX'),flight=await suite('FLIGHT');
 assert.equal(live.length,6);
 assert.ok(live.every((v,i)=>v===sandbox[i]&&v===flight[i]),'Visible plans must use identical markup');
 console.log('PASS identical production, flight and sandbox markup for 6 duration and profile screens');
})().catch(e=>{console.error(e);process.exitCode=1;});
