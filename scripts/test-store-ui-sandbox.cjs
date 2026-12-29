'use strict';
// Offline DOM checks. Don't execute inline code from the game, initialize the SDK or call a real endpoint.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {JSDOM,VirtualConsole}=require(require.resolve('jsdom',{paths:[root]}));
// The overlay supplies the commerce files. Use the actual trial app for HTML and its non-store scripts.
const overlay=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(fs.existsSync(path.join(overlay,file))?overlay:root,file),'utf8');
const html=read('www/index.html'),errors=[],calls=[],attempts=[];
const vc=new VirtualConsole();
vc.on('jsdomError',e=>errors.push(e.message));
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://offline.invalid/',pretendToBeVisual:true,virtualConsole:vc});
const w=dom.window,q=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)];
const step=async()=>{await new Promise(r=>setImmediate(r));};
const now=Date.parse('2032-01-30T22:30:00Z'),expiry=Date.parse('2032-02-28T22:30:00Z');
const user={uid:'mock-member',getIdToken:async()=>'simulated',isAnonymous:false};
let status={active:false,ready:true},changeWhileReading=false;
w.Date.now=()=>now;
const blocked=msg=>{attempts.push(msg);throw Error(msg);};
const callsTo=path=>calls.filter(c=>c===path).length;
Object.assign(w,{
 FB:{user,auth:{currentUser:user,app:{options:{projectId:'majabeed-sandbox'}}}},GAME_SRV:'majabeed-sandbox.samisalimhdmaol.workers.dev',
 SHOW_STORE:true,ST:{n:()=>12345},toH:String,Capacitor:{getPlatform:()=>'ios'},toast2:t=>errors.push(t),
 Purchases:new Proxy({},{get(_,key){return blocked('SDK call '+String(key));}}),
 fetch:async (url,o)=>{
  const p=new URL(url);
  if(p.origin!=='https://'+w.GAME_SRV||p.search||p.hash)return blocked('unexpected URL');
  const route=p.pathname;calls.push(route);
  let data;
  if(route==='/native/readiness'&&o.method==='GET')data={ok:true,environment:'SANDBOX',enabled:false,stores:{ios:false,android:false}};
  else if(route==='/vip-status'&&o.method==='POST'&&o.headers.authorization==='Bearer simulated'){
    const target=JSON.parse(o.body).uid;
    data={ok:true,serverTime:now,...(target&&target!==user.uid?{active:status.active}:status)};
    if(changeWhileReading){changeWhileReading=false;w.FB.user=w.FB.auth.currentUser=null;w.VipClient.reset();}
  }else return blocked('unexpected route '+route);
  return {ok:true,json:async()=>data};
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
 const titles=[];
 for(const [i,plan] of ['monthly','quarterly','yearly'].entries()){
  noBuy();assert.equal(opts().length,3);
  assert(!opts()[i].disabled);opts()[i].click();await step();
  const displayed=q('#nativePurchaseDialog .mjPreview').textContent;
  assert.match(displayed,/TestFlight/);
  assert.match(displayed,/بوتيرة أسرع/);
  titles.push(modal().querySelector("h2").textContent);noBuy();
  assert.equal(all('#nativePurchaseDialog .nativeLegal a').length,2);
  q('#nativePurchaseDialog .nativeActions .gcSecondary').click();await step();
 }
 assert.equal(new Set(titles).size,3);
 close();console.log('PASS closed store previews all durations and returns to picker',titles.join(' | '));
 q('#uiGoldTab').click();await step();assert.match(q('#goldPkgList').textContent,/قريبًا/);
 assert.equal(all('#goldPkgList button').length,0);
 console.log('PASS gold has no checkout when disabled');
 q('#shop').classList.add('hidden');q('#profile').classList.remove('hidden');q('#pfPanelAccount').hidden=false;
 for(const [plan,name] of [['monthly','شهري'],['quarterly','3 أشهر'],['yearly','سنوي']]){
  status={active:true,ready:true,expiresAt:expiry,plan,store:'app_store',accessUntil:expiry};
  await w.VipClient.profile(user.uid);
  assert(!q('#pfMembership').hidden);
  assert(profile().includes(name),profile());assert(profile().includes('متبقي'));
  assert(profile().includes('فبراير'));assert.equal(profile(),w.PlusPeriod.summary(status,now));
  assert.equal(q('#uiPlusStoreStatus').textContent,profile());
  assert.equal(q('#hSubscriptionStatus').textContent,'بلس مفعّل');
  assert(q('#pfAva [data-vip-badge]'));assert(w.VipClient.active());
  q('#pfMembership').click();await step();noBuy();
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
 await w.VipClient.profile(user.uid);assert.doesNotMatch(profile(),/تغيير الباقة/);
 q('#hSubscriptionBtn').click();await step();noBuy();opts()[0].click();await step();
 assert.match(q('#nativePurchaseDialog .mjPreview').textContent,/TestFlight/);noBuy();close();
 await w.VipClient.profile('someone-else');assert(q('#pfMembership').hidden);assert.equal(q('#vipProfile p').textContent,'عضو بلس');
 status.active=false;await w.VipClient.refresh(true);
 assert(q('#pfAva [data-vip-badge]'),'Own subscription replaced another member badge');
 status={active:true,ready:true,store:'gold',plan:'daily',expiresAt:expiry,iosStoreV1:false};
 await w.VipClient.profile(user.uid);assert.match(profile(),/تعذّر التحقق/);assert(!w.VipClient.active());
 q('#pfMembership').click();await step();noBuy();assert.equal(opts().length,0);close();
 console.log('PASS sandbox notice, other member privacy and rejected legacy response');
 status={active:false,ready:true};await w.VipClient.profile(user.uid);assert(!w.VipClient.active());
 assert.match(profile(),/لا يوجد اشتراك نشط/);assert(!q('#pfAva [data-vip-badge]'));
 status={active:true,ready:true,store:'app_store',plan:'monthly',expiresAt:expiry,accessUntil:expiry};
 changeWhileReading=true;await w.VipClient.profile(user.uid);
 assert(!w.VipClient.active());assert(q('#pfMembership').hidden);assert.equal(profile(),'');assert(!modal());
 assert.deepEqual(errors,[]);assert.deepEqual(attempts,[]);
 console.log('PASS disabled status and sign-out while reading, no SDK. Mock reads',callsTo('/vip-status'),callsTo('/native/readiness'));
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>w.close());
