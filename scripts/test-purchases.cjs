'use strict';
// Exercise the native shop source without loading an SDK, making network requests or spending money.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),app=path.resolve(process.argv[2]||root);
const {JSDOM}=require(require.resolve('jsdom',{paths:[app]}));
async function suite(env){
const live=env!=='SANDBOX',flight=env==='FLIGHT',wrong=live?'SANDBOX':'PRODUCTION';
const main='waggif-baloot.samisalimhdmaol.workers.dev';
const hosts={PRODUCTION:main,FLIGHT:main,SANDBOX:'majabeed-sandbox.samisalimhdmaol.workers.dev'};
const projects={PRODUCTION:'jops-e508d',FLIGHT:'jops-e508d',SANDBOX:'majabeed-sandbox'};
const host=hosts[env],projectId=projects[env];
const identity='/ios-store/v1/flight/identity';
const customer=uid=>flight?'tf345_'+(uid==='test-1'?'a':'b').repeat(64):uid;
const [readiness,catalog,purchase,membershipPath]=flight?
 ['/ios-store/v1/flight/readiness','/ios-store/v1/flight/commerce','/ios-store/v1/flight/purchase-status','/ios-store/v1/flight/vip-status']:live?
 ['/ios-store/v1/readiness','/ios-store/v1/commerce','/ios-store/v1/purchase-status','/ios-store/v1/vip-status']:
 ['/native/readiness','/commerce','/native/purchase-status','/vip-status'];
const vipSource=fs.readFileSync(path.join(root,'www','ui-vip.js'),'utf8');
const period=fs.readFileSync(path.join(app,'www','plus-period.js'),'utf8');
// Riyadh January 31 tests the 28/29 and 30 day month boundaries.
const now=Date.parse('2032-01-30T22:00:00Z'),expiresAt=Date.parse('2032-02-28T22:00:00Z');
const plans=['monthly','quarterly','yearly'];
const receiptKey=environment=>'mjabid-ios-'+environment.toLowerCase()+'-pending-test-1';
const pendingKey=receiptKey(env);
const source=name=>fs.readFileSync(path.join(root,'native',name+'.js'),'utf8').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
const code='(function(){\n'+source('purchases-adapter')+'\n'+source('shop-entry')+'\n})();';
const quantities=[1500,3300,7500,21000,45000],prices=[4.99,9.99,19.99,49.99,99.99];
const gold=quantities.map(n=>'mjabid.gold.'+n);
const plus=plans.map(p=>'com.mjabid.play.plus.'+p);
const skus=[...gold,...plus],amounts=[...prices,17.99,34.99,99.99];
const account=uid=>({uid,isAnonymous:false,getIdToken:async()=>'mock-'+uid});
const routes=[readiness,catalog,purchase,membershipPath];
if(flight)routes.push(identity);
let count=0;
function setup(){
 const dom=new JSDOM('<button id="home">Home</button><div id="goldPkgList"></div><span id="hSubscriptionStatus"></span>',{url:'https://localhost',runScripts:'outside-only'});
 const w=dom.window,doc=w.document,uid=account('test-1');
 if(flight){
  // jsdom restricts localStorage on custom schemes. Keep only this test's empty in-memory store.
  Object.defineProperty(w,'localStorage',{value:w.localStorage});
  dom.reconfigure({url:'capacitor://localhost/'});
 }
 w.__mjStoreKit=flight?'SANDBOX':env;
 const s={enabled:true,canRestore:true,environment:env,android:false,clock:0,store:'app_store',status:'awaiting_confirmation',active:false,
  calls:[],errors:[],queries:[],accounts:[],bought:[],wallet:0,restored:0,prices:{},catalog:quantities.map((n,i)=>({key:'tier'+(i+1),baseGold:n,gold:n,sar:prices[i],offer:null}))};
 function check(valid,message){if(!valid){s.errors.push(message);throw Error(message);}}
 w.Capacitor={getPlatform:()=>s.platform||'ios'};
 w.FB={user:uid,auth:{currentUser:uid,app:{options:{projectId}}}};
 w.MajabeedStoreEnvironment=env;w.GAME_SRV=host;w.APP_VERSION='3.4.5';w.AbortController=AbortController;
 w.freshGold=async()=>{s.wallet++;};w.refreshHome=()=>{};
 w.eval(period);
 w.Date.now=()=>now+s.clock;
 const membership=()=>({ok:true,ready:s.statusReady!==false,active:s.active,
   plan:s.active?s.plan||'monthly':null,
   expiresAt:s.active?s.endsAt??expiresAt:null,serverTime:now+s.clock,
   accessUntil:s.active?s.accessUntil??s.endsAt??expiresAt:null,
   gracePeriod:!!s.grace,...(live?{iosStoreV1:s.active&&s.store==='app_store',planChangePending:!!s.changePending}:{}),store:s.active?s.store:null,...(s.extra||{})});
 w.setTimeout=(fn,ms)=>{if(ms===4000)queueMicrotask(fn);else if(ms===s.captureDelay)s.expire=fn;return 1;};w.clearTimeout=()=>{};
 w.fetch=async(raw,opt={})=>{
  const {origin,pathname:p,search,hash}=new URL(raw);
  check(origin==='https://'+host&&routes.includes(p),'Unexpected route '+p);
  check(opt.redirect==='error'&&opt.cache==='no-store','No redirect or cache allowed');
  s.calls.push(p);
  const post=[purchase,membershipPath,identity].includes(p);
  check(opt.method===(post?'POST':'GET'),'Unexpected method '+p);
  const expected=live&&!post&&typeof w.APP_VERSION==='string'?'?appVersion='+encodeURIComponent(w.APP_VERSION):'';
  check(!hash&&search===expected,'Unexpected release query on '+p);
  const selected=!live||search==='?appVersion=3.4.5';
  const enabled=s.enabled&&selected;
  if(post){
   check(opt.headers.authorization==='Bearer mock-'+w.FB.user.uid,'Account mismatch on '+p);
   check(!opt.body.includes('tf345_'),'Billing identity leaked on '+p);
  }
  let data;
  if(p===identity){
   check(opt.body==='{}','Unexpected identity parameters');
   data={ok:true,customer:customer(w.FB.user.uid),...s.identityExtra};
   if(s.switchAtIdentity)w.FB.user=w.FB.auth.currentUser=account('test-2');
  }
  if(p===readiness)data={ok:true,enabled,environment:s.environment,stores:{ios:enabled,android:s.android},...(live&&selected?{canRestore:s.canRestore}:{})};
  if(p===catalog){check(enabled,'Catalog requested outside sales window');data={ok:true,packages:s.catalog};}
  if(p===membershipPath)data=JSON.parse(opt.body).uid?{ok:true,active:true,serverTime:now}:membership();
  if(p===purchase){
   const request=JSON.parse(opt.body);
   check(request.store==='APP_STORE'&&request.transactionId==='receipt-test-1'&&Object.keys(request).length===2,'Invalid receipt lookup');
   if(s.lostConfirmation){s.lostConfirmation=false;throw Error('offline');}
   const i=skus.indexOf(s.bought.at(-1)),vip=i>=gold.length;
   data=s.status==='awaiting_confirmation'?{ok:true,status:s.status}:{ok:true,orderId:'order-test',status:s.status,kind:vip?'vip':'gold',gold:vip?0:quantities[i],...(s.status==='completed'?{wallet:{gold:quantities[i]+100}}:{})};
   if(s.status==='test_confirmed')data={ok:true,environment:env,status:s.status,kind:'gold',gold:0,productId:skus[i],...s.testExtra};
  }
  if(flight)data={environment:env,...data};
  if(p===purchase&&s.wrongReceiptEnvironment)data.environment=wrong;
  if(s.switchOnResponse===p)w.GAME_SRV='other.invalid';
  return {ok:true,redirected:s.redirect===p,json:async()=>data};
 };
 w.Purchases={
  configure:async({appUserID})=>{
   check(appUserID===customer(w.FB.user.uid),'Incorrect SDK configure identity');
   s.accounts.push(appUserID);
   if(s.changeIdentityOnConfigure)w.FB.user=w.FB.auth.currentUser=account('test-2');
  },
  logIn:async({appUserID})=>{
   check(appUserID===customer(w.FB.user.uid),'Incorrect SDK login identity');
   s.accounts.push(appUserID);
   if(s.loginFailed)throw Error('offline');
  },
  getProducts:async({productIdentifiers,type})=>{
   const ids=Array.from(productIdentifiers);
   s.queries.push({ids,type});
   check(ids.length>0&&ids.every(id=>(gold.includes(id)&&type==='NON_SUBSCRIPTION')||(plus.includes(id)&&type==='SUBSCRIPTION')),'Unknown ID/category');
   return {products:ids.filter(id=>id!==s.missing).map(identifier=>({identifier,price:amounts[skus.indexOf(identifier)],currencyCode:s.codes?.[identifier]||'SAR',priceString:s.prices[identifier]||amounts[skus.indexOf(identifier)].toFixed(2)+' SAR'}))};
  },
  restorePurchases:async()=>{s.restored++;return {customerInfo:{entitlements:{active:{vip:{isActive:true}}}}};},
  purchaseStoreProduct:async({product})=>{
   s.bought.push(product.identifier);
   if(s.cancel)throw {userCancelled:true};
   if(s.defer)throw {code:'20'};
   if(s.swapFlag)w.MajabeedStoreEnvironment=wrong;
   if(s.schedule)s.changePending=true;
   if(s.activate){s.active=true;s.plan=s.activate;}
   if(s.switchDuring)w.FB.user=w.FB.auth.currentUser=account('test-2');
   return {transaction:{transactionIdentifier:'receipt-test-1'}};
  }
 };
 w.eval(code);w.eval(vipSource);
 const sheet=()=>doc.getElementById('nativePurchaseDialog');
 const buttons=()=>Array.from(sheet()?.querySelectorAll('button')||[]);
 const button=text=>buttons().find(b=>b.textContent.includes(text));
 const press=async text=>{const b=button(text);assert.ok(b&&!b.disabled,'No enabled action '+text);await b.onclick();};
 return {s,w,dom,shop:w.NativeShop,doc,sheet,button,press,text:()=>sheet()?.textContent||'',
  openGold:(i=0)=>w.NativeShop.openGold('tier'+(i+1)),
  payGold:()=>press('شراء'),
  plan:async i=>{await w.NativeShop.openVip();const b=sheet().querySelectorAll('.mjDuration.gcPrimary')[i];assert.ok(b&&!b.disabled);await b.onclick();},
  payPlus:()=>press('اشتراك ·')};
}
async function test(name,fn){
 const t=setup();
 try{await fn(t);assert.deepEqual(t.s.errors,[]);count++;console.log('PASS '+name);}
 finally{t.dom.window.close();}
}
 await test('native shop refuses other hosts, projects and platforms before network access',async t=>{
  for(const change of ['host','project','platform']){
   t.w.GAME_SRV=change==='host'?hosts[wrong]:host;
   t.w.FB.auth.app.options.projectId=change==='project'?projects[wrong]:projectId;
   t.s.platform=change==='platform'?'android':'ios';
   await t.openGold();assert.ok(!t.button('شراء'));
  }
  assert.deepEqual(t.s.calls,[]);assert.deepEqual(t.s.bought,[]);
 });
 if(live)await test('only the selected release may start checkout, while membership reads stay available',async t=>{
  for(const version of [undefined,'3.4.3','3.4.4','3.4.6','3.4.5&appVersion=3.4.4']){
   t.w.APP_VERSION=version;
   await t.openGold();assert.ok(!t.button('شراء'));
   await t.shop.openVip();assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);t.shop.close();
   assert.equal(await t.shop.launchOptions('test-1'),null);
  }
  assert.ok(t.s.calls.includes(membershipPath));assert.ok(!t.s.calls.includes(catalog));
  assert.deepEqual(t.s.queries,[]);assert.deepEqual(t.s.bought,[]);
  t.w.APP_VERSION='3.4.5';await t.openGold();assert.ok(t.button('شراء'));
  t.w.APP_VERSION='3.4.4';await t.payGold();assert.deepEqual(t.s.bought,[]);
 });
 if(live)await test('production fails closed if the server cannot confirm settlement',async t=>{
  for(const value of [false,undefined,'true',1]){
   t.s.canRestore=value;
   await t.openGold();assert.ok(!t.button('شراء'));
   await t.shop.openVip();assert.ok(!t.button('استعادة'));assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);
  }
  assert.deepEqual(t.s.accounts,[]);assert.deepEqual(t.s.bought,[]);
 });
 await test('launch offer uses the complete local price list and never starts a payment',async t=>{
  const offer=await t.shop.launchOptions('test-1');
  assert.equal(offer.at,now);
  assert.deepEqual(Array.from(offer.rows,r=>[r.months,r.price,r.saving]),[[1,'17.99 SAR',0],[3,'34.99 SAR',35],[12,'99.99 SAR',53]]);
  t.s.codes={[plus[1]]:'USD'};t.s.prices[plus[1]]='$9.99';
  const changed=await t.shop.launchOptions('test-1');
  assert.equal(changed.rows[1].saving,0);assert.equal(changed.rows[1].price,'$9.99');
  t.s.missing=plus[2];assert.equal(await t.shop.launchOptions('test-1'),null);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);assert.equal(t.s.restored,0);
 });
 await test('no launch offer for another player, membership, grace, closed sales or open checkout',async t=>{
  const offer=()=>t.shop.launchOptions('test-1');
  assert.equal(await t.shop.launchOptions('other'),null);
  t.s.active=true;assert.equal(await offer(),null);
  t.s.active=false;t.s.grace=true;assert.equal(await offer(),null);
  t.s.grace=false;t.s.enabled=false;assert.equal(await offer(),null);
  assert.deepEqual(t.s.queries,[]);
  t.s.enabled=true;await t.openGold();assert.equal(await offer(),null);
  assert.deepEqual(t.s.bought,[]);
 });
 for(const config of [{enabled:false},{android:true},{environment:wrong},{environment:null}]){
  await test('closed before checkout when '+JSON.stringify(config),async t=>{
   Object.assign(t.s,config);await t.openGold();assert.ok(!t.button('شراء'));assert.deepEqual(t.s.bought,[]);
   await t.shop.openVip();assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);
  });
 }
 for(const enabled of [false,true])await test('calendar estimate for each duration, checkout enabled='+enabled,async t=>{
  t.s.enabled=enabled;
  const titles=new Set();
  for(const [i,key] of plans.entries()){
   await t.shop.openVip();
   const options=t.sheet().querySelectorAll('.mjDuration');
   assert.equal(options.length,3);
   assert.equal(t.sheet().querySelectorAll('.mjDuration.gcPrimary').length,enabled?3:0);
   const pick=options[i];
   assert.equal(pick.disabled,false);
   await pick.onclick();
   assert.doesNotMatch(t.text(),/TestFlight|معاينة|اختبار|تجريبي/);
   const expected=t.w.PlusPeriod.preview(key,{active:false},now);
   assert.ok(expected&&t.text().includes(expected),'Missing calendar estimate '+key+' in '+t.text());
   titles.add(t.sheet().querySelector('h2').textContent);
   if(enabled)assert.ok(t.button('اشتراك ·'));
   else{
    assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);
    assert.ok(!t.button('اشتراك ·'));
    assert.ok(!t.button('تغيير المدة ·'));
   }
  }
  assert.equal(titles.size,3);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);assert.equal(t.s.restored,0);
  if(!enabled){assert.deepEqual(t.s.queries,[]);assert.deepEqual(t.s.accounts,[]);}
 });
 for(const cfg of [
  {store:'gold',plan:'daily'},
  {store:'app_store',plan:'monthly',extra:{iosStoreV1:!live}},
  {store:'app_store',plan:'unknown'},
  {store:'play_store',plan:'monthly'}
 ])await test('preserves existing entitlement and blocks overlapping purchases '+cfg.store,async t=>{
  Object.assign(t.s,{active:true,...cfg});
  await t.shop.openVip();
  assert.equal(t.sheet().querySelectorAll('.mjDuration.gcPrimary:not(:disabled)').length,0);
  for(const b of t.sheet().querySelectorAll('.mjDuration:not(:disabled)')){
   if(!b.isConnected)continue;
   await b.onclick();
   assert.ok(!t.button('اشتراك ·')&&!t.button('تغيير المدة ·'));
  }
  assert.equal(t.s.active,true);assert.equal(t.s.plan,cfg.plan);assert.equal(t.s.store,cfg.store);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);
 });
 await test('membership unavailable cannot start subscription checkout',async t=>{
  t.s.statusReady=false;await t.shop.openVip();
  assert.equal(t.sheet().querySelectorAll('.mjDuration.gcPrimary:not(:disabled)').length,0);
  assert.deepEqual(t.s.bought,[]);
 });
 await test('switching to disabled mode after selecting duration stops payment',async t=>{
  await t.plan(0);t.s.enabled=false;await t.payPlus();
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);
 });
 await test('unrelated pending receipts stay isolated',async t=>{
  const foreign=Object.keys(hosts).filter(key=>key!==env).map(receiptKey);
  for(const old of foreign)t.w.localStorage.setItem(old,'["other-order"]');
  await t.shop.resume();
  for(const old of foreign)assert.equal(t.w.localStorage.getItem(old),'["other-order"]');
  assert.ok(!t.s.calls.includes(purchase));
  assert.deepEqual(t.s.bought,[]);
 });
 await test('lists the exact five consumables and three subscriptions with localized prices',async t=>{
  await t.shop.renderGold(t.doc.getElementById('goldPkgList'));
  const items=[...t.doc.querySelectorAll('.uiGoldPackagePrice')];
  assert.deepEqual(items.map(b=>b.textContent),prices.map(x=>x.toFixed(2)+' SAR'));
  await t.shop.openVip();assert.deepEqual(t.s.queries,[{ids:gold,type:'NON_SUBSCRIPTION'},{ids:plus,type:'SUBSCRIPTION'}]);
  for(const value of amounts.slice(5))assert.ok(t.text().includes(value.toFixed(2)+' SAR'));
  assert.deepEqual(t.s.accounts,[customer('test-1')]);assert.deepEqual(t.s.bought,[]);
 });
 await test('uses SDK price and stops if it changes during confirmation',async t=>{
  t.s.prices[gold[0]]='€1.49';await t.openGold();assert.match(t.text(),/€1.49/);assert.doesNotMatch(t.text(),/4\.99/);
  t.s.prices[gold[0]]='€1.99';await t.payGold();assert.deepEqual(t.s.bought,[]);
 });
 await test('readiness checked again immediately before payment',async t=>{
  await t.openGold();t.s.enabled=false;await t.payGold();assert.deepEqual(t.s.bought,[]);
 });
 await test('legacy catalog cannot be used before or after preview',async t=>{
  await t.openGold();t.s.catalog[0].baseGold=500;t.s.catalog[0].gold=500;await t.payGold();assert.deepEqual(t.s.bought,[]);
  await t.openGold();assert.ok(!t.button('شراء'));
 });
 await test('pending transactions retry only status and recover on confirmation',async t=>{
  await t.openGold();await t.payGold();assert.match(t.text(),/قيد التحقق/);assert.equal(t.s.wallet,0);
  t.s.status='completed';await t.press('تحقق مجددًا');assert.match(t.text(),/وصل ذهبك/);
  assert.deepEqual(t.s.bought,[gold[0]]);assert.equal(t.s.wallet,1);
 });
 for(const [i,id]of gold.entries())await test('confirmed wallet grant for '+id,async t=>{
  t.s.status='completed';await t.openGold(i);await t.payGold();
  assert.match(t.text(),/وصل ذهبك/);assert.deepEqual(t.s.bought,[id]);assert.equal(t.s.wallet,1);
  assert.equal(t.sheet().dataset.mode,'received');
  assert.equal(t.sheet().querySelector('.mjAmount').textContent,'+'+quantities[i].toLocaleString('en-US'));
  await t.shop.resume();assert.equal(t.s.wallet,1);
 });
 await test('only flight may finish a test receipt without changing the wallet',async t=>{
  t.s.status='test_confirmed';await t.openGold();
  if(flight){
   assert.match(t.text(),/عملية اختبار بلا خصم مالي/);
   assert.match(t.text(),/يتغيّر الرصيد الحقيقي لحساب الاختبار المعتمد فقط/);
   assert.doesNotMatch(t.text(),/تُضاف كمية الباقة/);
  }else assert.doesNotMatch(t.text(),/اختبار|تجريبي/);
  await t.payGold();
  assert.equal(t.s.wallet,0);assert.deepEqual(t.s.bought,[gold[0]]);assert.doesNotMatch(t.text(),/وصل ذهبك|أُضيف إلى حسابك/);
  assert.equal(t.sheet().querySelector('.mjAmount'),null);
  if(flight){
   assert.equal(t.sheet().querySelector('h2').textContent,'نجحت عملية الاختبار');
   assert.equal(t.sheet().querySelector('.nativeStatus').textContent,'تأكّد الإيصال التجريبي. لم يتغيّر رصيدك الحقيقي.');
   assert.equal(t.w.localStorage.getItem(pendingKey),'[]');
   assert.equal(t.sheet().querySelectorAll('.nativeActions button').length,1);
   await t.press('إغلاق');assert.ok(!t.sheet());await t.shop.resume();
   assert.equal(t.s.calls.filter(p=>p===purchase).length,1);
  }else{
   assert.doesNotMatch(t.text(),/اختبار|تجريبي|نجحت/);
   assert.equal(t.w.localStorage.getItem(pendingKey),'["receipt-test-1"]');
   t.s.testExtra={environment:'FLIGHT'};await t.shop.resume();
   assert.equal(t.w.localStorage.getItem(pendingKey),'["receipt-test-1"]');
  }
  assert.deepEqual(t.s.bought,[gold[0]]);assert.equal(t.s.wallet,0);
 });
 if(flight){
  await test('delayed test receipt clears only its order and never charges again',async t=>{
   t.w.localStorage.setItem(pendingKey,'["unrelated"]');
   await t.openGold(4);await t.payGold();t.s.status='test_confirmed';await t.press('تحقق مجددًا');
   assert.match(t.text(),/نجحت عملية الاختبار/);assert.equal(t.w.localStorage.getItem(pendingKey),'["unrelated"]');
   assert.deepEqual(t.s.bought,[gold[4]]);assert.equal(t.s.wallet,0);
  });
  for(const testExtra of [{kind:'vip'},{gold:1},{gold:'0'},{productId:undefined},{productId:plus[0]},{productId:gold[2]},{environment:'PRODUCTION'}]){
   await test('malformed or unrelated test confirmation remains pending '+JSON.stringify(testExtra),async t=>{
    Object.assign(t.s,{status:'test_confirmed',testExtra});await t.openGold();await t.payGold();
    assert.doesNotMatch(t.text(),/نجحت|وصل ذهبك/);assert.equal(t.s.wallet,0);
    assert.equal(t.w.localStorage.getItem(pendingKey),'["receipt-test-1"]');
   });
  }
 }
 await test('cancelled sheet does not submit a receipt or grant currency',async t=>{
  t.s.cancel=true;await t.openGold();await t.payGold();
  assert.match(t.text(),/أُلغيت/);assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes(purchase));
 });
 await test('account changes keep the receipt only with the original account',async t=>{
  t.s.switchDuring=true;t.s.status='completed';await t.openGold();await t.payGold();
  assert.doesNotMatch(t.text(),/وصل ذهبك/);assert.equal(t.s.wallet,0);
  assert.match(t.w.localStorage.getItem(pendingKey),/receipt-test-1/);
  await t.shop.resume();assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes(purchase));
  t.w.FB.user=t.w.FB.auth.currentUser=account('test-1');await t.shop.resume();assert.equal(t.s.wallet,1);
 });
 await test('subscription ledger alone cannot grant access',async t=>{
  t.s.status='subscription_recorded';await t.plan(0);assert.match(t.text(),/يتجدد تلقائيًا/);
  assert.equal(t.doc.querySelectorAll('.nativeLegal a').length,2);await t.payPlus();
  assert.match(t.text(),/قيد التحقق/);assert.doesNotMatch(t.text(),/عضويتك مفعّلة/);assert.equal(t.s.wallet,0);
 });
 for(const [i,id]of plus.entries())await test('active server subscription for '+id,async t=>{
  t.s.status='subscription_recorded';await t.plan(i);t.s.activate=id.split('.').pop();await t.payPlus();
  assert.match(t.text(),/عضويتك مفعّلة/);assert.deepEqual(t.s.bought,[id]);assert.equal(t.s.wallet,0);
 });
 for(const value of [false,true])await test('restore follows server active='+value+' and never grants gold',async t=>{
  await t.shop.openVip();t.s.active=value;await t.press('استعادة');
  assert.match(t.text(),value?/عضويتك مفعّلة/:/لا يظهر اشتراك نشط/);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.restored,1);assert.equal(t.s.wallet,0);assert.ok(t.s.calls.includes(membershipPath));
 });
 await test('paused checkout allows only explicitly authorized production restoration',async t=>{
  t.s.enabled=false;t.s.canRestore=true;
  await t.shop.openVip();
  assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);
  assert.equal(!!t.button('استعادة'),live);
  if(live){
   t.s.active=true;await t.press('استعادة');
   assert.equal(t.w.VipClient.active(),true);assert.match(t.text(),/عضويتك مفعّلة/);
  }
  assert.equal(t.s.restored,live?1:0);assert.deepEqual(t.s.queries,[]);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes(catalog));
 });
 await test('restore permission is checked again at the tap before using the SDK',async t=>{
  await t.shop.openVip();t.s.enabled=false;t.s.canRestore=false;
  await t.press('استعادة');assert.equal(t.s.restored,0);assert.deepEqual(t.s.bought,[]);
  assert.match(t.text(),/استعادة المشتريات غير متاحة/);
 });
 await test('active duration and latest seven perks, no change assumed from ledger',async t=>{
  Object.assign(t.s,{active:true,plan:'monthly',status:'awaiting_confirmation'});
  await t.shop.openVip();
  const options=t.sheet().querySelectorAll('.mjDuration');
  assert.ok(options[0].disabled&&options[0].getAttribute('aria-current')==='true');
  const perks=[...t.sheet().querySelectorAll('.mjPerks li')];
  assert.equal(perks.length,7);
  assert.ok(perks.every(item=>item.querySelector('svg[aria-hidden="true"] path')));
  assert.deepEqual(perks.slice(0,2).map(item=>item.querySelector('b').textContent),['3 تذاكر يوميًا','3 تذاكر يوميًا']);
  assert.match(perks[0].textContent,/لدخول الكأس/);
  assert.match(perks[1].textContent,/لإنشاء جلسات ودية/);
  for(const label of ['خيارات الجلسة الخاصة','جوائز الدخول اليومية','تفاعلات مجانية','دون إعلانات بينية','شارة بلس على صورتك الشخصية']){
   assert.equal(perks.filter(item=>item.textContent===label).length,1);
  }
  await options[2].onclick();
  const expected=t.w.PlusPeriod.preview('yearly',await t.w.VipClient.refresh(),now);
  assert.ok(expected&&t.text().includes(expected),'Change estimate should use current expiration date');
  await t.press('تغيير المدة ·');
  assert.match(t.text(),/قيد التحقق/);assert.notEqual(t.sheet().dataset.mode,'activated');
  assert.deepEqual(t.s.bought,[plus[2]]);assert.equal(t.s.wallet,0);
 });
 await test('an old active plan cannot confirm a different product',async t=>{
  Object.assign(t.s,{active:true,plan:'monthly',status:'subscription_recorded'});
  await t.plan(2);await t.press('تغيير المدة ·');assert.match(t.text(),/قيد التحقق/);
  t.s.plan='yearly';await t.press('تحقق مجددًا');assert.equal(t.sheet().dataset.mode,'activated');
  assert.deepEqual(t.s.bought,[plus[2]]);
 });
 await test('no success or second charge on pending approval',async t=>{
  t.s.defer=true;await t.openGold();await t.payGold();
  assert.match(t.text(),/قيد التحقق/);assert.equal(t.s.wallet,0);assert.equal(t.s.bought.length,1);
 });
 await test('same button twice and refund review do not award gold',async t=>{
  t.s.status='refund_review';await t.openGold();
  const b=t.button('شراء');await Promise.all([b.onclick(),b.onclick()]);
  assert.deepEqual(t.s.bought,[gold[0]]);assert.equal(t.s.wallet,0);assert.match(t.text(),/راجع حالة/);
 });
 await test('receipt retry after dropped connection checks only this order',async t=>{
  t.w.localStorage.setItem(pendingKey,'["older-pending-order"]');
  t.s.status='completed';t.s.lostConfirmation=true;
  await t.openGold(2);await t.payGold();assert.equal(t.s.wallet,0);
  await t.press('تحقق من المشتريات');assert.equal(t.s.wallet,1);
  assert.equal(t.w.localStorage.getItem(pendingKey),'["older-pending-order"]');
  assert.equal(t.sheet().dataset.mode,'received');assert.deepEqual(t.s.bought,[gold[2]]);
 });
 await test('cancelling the subscription dialog keeps the existing membership',async t=>{
  Object.assign(t.s,{active:true,plan:'monthly',cancel:true});
  await t.plan(2);await t.press('تغيير المدة ·');
  assert.match(t.text(),/أُلغيت/);assert.equal(t.s.plan,'monthly');assert.equal(t.s.wallet,0);
  assert.equal(t.s.calls.includes(purchase),false);
 });
 await test('server expiry clears perks before a cached response can be reused',async t=>{
  Object.assign(t.s,{active:true,endsAt:now+1800,captureDelay:1800});
  const vip=t.w.VipClient,home=t.doc.getElementById('hSubscriptionStatus');
  await vip.refresh(true);
  assert.equal(vip.active(),true);assert.match(home.textContent,/بلس مفعّل/);
  assert.equal(t.doc.body.classList.contains('vipNoAds'),true);
  assert.equal(typeof t.s.expire,'function');
  t.s.clock=1799;assert.equal(vip.active(),true);
  t.s.clock=1800;t.s.active=false;assert.equal(vip.active(),false);
  t.s.expire();await vip.refresh();
  assert.equal(vip.active(),false);assert.match(home.textContent,/غير مشترك/);
  assert.equal(t.doc.body.classList.contains('vipNoAds'),false);
  assert.equal(t.s.calls.filter(p=>p===membershipPath).length,2);
  assert.deepEqual(t.s.bought,[]);
 });
 await test('grace period permits temporary access but no second purchase',async t=>{
  Object.assign(t.s,{active:true,endsAt:now-500,grace:true,accessUntil:now+60000});
  await t.shop.openVip();
  assert.equal(t.w.VipClient.active(),true);
  assert.match(t.text(),/مهلة التجديد/);
  assert.equal(t.sheet().querySelectorAll('.mjDuration').length,0);
  t.s.clock=60000;assert.equal(t.w.VipClient.active(),false);
  assert.deepEqual(t.s.bought,[]);
 });
 for(const extra of [{expiresAt:now,accessUntil:now},{accessUntil:expiresAt+1},{expiresAt:null},
  {serverTime:null},{environment:wrong},{sandbox:env==='PRODUCTION'},{iosStoreV1:live?undefined:true}])await test('rejects invalid membership '+JSON.stringify(extra),async t=>{
  Object.assign(t.s,{active:true,extra});
  await t.shop.openVip();assert.equal(t.w.VipClient.active(),false);
  assert.equal(t.sheet().querySelectorAll('.mjDuration').length,0);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);
 });
 await test('a read from another profile cannot grant current player access',async t=>{
  await t.w.VipClient.refresh(true);
  const other=await t.shop.readMembership('test-1','other');
  assert.equal(other.active,true);assert.equal(t.w.VipClient.active(),false);
 });
 await test('mixed server readiness blocks credentials, retries and active benefits',async t=>{
  t.s.active=true;
  await t.w.VipClient.refresh(true);assert.equal(t.w.VipClient.active(),true);
  t.s.environment=wrong;t.s.calls.length=0;
  t.w.localStorage.setItem(pendingKey,'["receipt-test-1"]');
  await t.shop.resume();await assert.rejects(t.w.VipClient.refresh(true));
  assert.equal(t.w.VipClient.active(),false);assert.ok(t.s.calls.every(p=>p===readiness));
  assert.deepEqual(t.s.accounts,[]);assert.deepEqual(t.s.bought,[]);
  assert.match(t.w.localStorage.getItem(pendingKey),/receipt-test-1/);
 });
 await test('reject a host swap while preparing a bearer token',async t=>{
  t.w.FB.user.getIdToken=async()=>{t.w.GAME_SRV='other.invalid';return 'mock-test-1';};
  await assert.rejects(t.w.VipClient.refresh(true));assert.deepEqual(t.s.calls,[readiness]);
  assert.equal(t.w.VipClient.active(),false);
 });
 await test('reject a host swap while receiving the VIP response',async t=>{
  Object.assign(t.s,{active:true,switchOnResponse:membershipPath});
  await assert.rejects(t.w.VipClient.refresh(true));
  assert.equal(t.w.VipClient.active(),false);
 });
 await test('bind cached membership to Firebase and exact profile identity',async t=>{
  t.s.active=true;await t.w.VipClient.refresh(true);assert.equal(t.w.VipClient.active(),true);
  t.w.FB.auth.currentUser=account('other');
  assert.equal(t.w.VipClient.active(),false);await t.w.VipClient.refresh();
  assert.equal(t.doc.body.classList.contains('vipNoAds'),false);
  t.w.FB.auth.currentUser=t.w.FB.user;t.w.FB.auth.app.options.projectId=projects[wrong];
  assert.equal(t.w.VipClient.active(),false);assert.equal(await t.w.VipClient.refresh(true),null);
  assert.equal(t.s.calls.filter(p=>p===membershipPath).length,1);
 });
 await test('redirected commerce responses cannot authorize a payment',async t=>{
  await t.openGold();t.s.redirect=catalog;await t.payGold();
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);
 });
 if(live)await test('production legacy membership and scheduled change remain protected',async t=>{
  Object.assign(t.s,{active:true,plan:'daily',store:'gold'});
  await t.shop.openVip();assert.equal(t.w.VipClient.active(),true);assert.match(t.text(),/بالذهب/);
  assert.equal(t.sheet().querySelectorAll('.mjDuration').length,0);
  Object.assign(t.s,{store:'app_store',plan:'monthly',schedule:true});
  await t.plan(2);await t.press('تغيير المدة ·');
  assert.match(t.text(),/عند التجديد/);assert.notEqual(t.sheet().dataset.mode,'activated');
  assert.deepEqual(t.s.bought,[plus[2]]);assert.equal(t.s.wallet,0);
 });
 await test('unbound, wrong, or malformed environment cannot reach store, wallet or profiles',async t=>{
  for(const flag of [undefined,null,'',true,wrong,env.toLowerCase(),'constructor']){
   t.w.MajabeedStoreEnvironment=flag;
   t.w.localStorage.setItem(pendingKey,'["receipt-test-1"]');
   await t.openGold();await t.shop.openVip();await t.shop.resume();
   assert.equal(await t.w.VipClient.refresh(true),null);
   assert.equal(t.w.VipClient.active(),false);
   assert.ok(!t.button('شراء')&&!t.button('استعادة'));
  }
  assert.deepEqual(t.s.calls,[]);assert.deepEqual(t.s.accounts,[]);
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.wallet,0);
 });
 await test('all three configuration values cannot be switched mid-session',async t=>{
  t.s.active=true;await t.w.VipClient.refresh(true);assert.equal(t.w.VipClient.active(),true);
  await t.openGold();t.s.calls.length=0;
  t.w.MajabeedStoreEnvironment=wrong;t.w.GAME_SRV=hosts[wrong];t.w.FB.auth.app.options.projectId=projects[wrong];
  await t.payGold();await t.shop.resume();assert.equal(t.w.VipClient.active(),false);
  await t.w.VipClient.refresh(true);assert.deepEqual(t.s.calls,[]);assert.deepEqual(t.s.bought,[]);
 });
 await test('receipt stays in its original namespace if the flag changes during purchase',async t=>{
  Object.assign(t.s,{swapFlag:true,status:'completed'});
  await t.openGold();await t.payGold();await t.shop.resume();
  assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes(purchase));
  assert.match(t.w.localStorage.getItem(pendingKey),/receipt-test-1/);
  assert.equal(t.w.localStorage.getItem(receiptKey(wrong)),null);
  t.w.MajabeedStoreEnvironment=env;await t.shop.resume();assert.equal(t.s.wallet,1);
 });
 await test('paused new sales preserve production reconciliation policy',async t=>{
  Object.assign(t.s,{enabled:false,status:'completed'});t.s.bought.push(gold[0]);
  t.w.localStorage.setItem(pendingKey,'["receipt-test-1"]');
  await t.shop.resume();assert.equal(t.s.wallet,live?1:0);
  assert.equal(t.s.calls.includes(purchase),live);
 });
 await test('wrong flag before restore prevents SDK calls',async t=>{
  await t.shop.openVip();t.s.calls.length=0;t.w.MajabeedStoreEnvironment=wrong;
  await t.press('استعادة');assert.equal(t.s.restored,0);assert.deepEqual(t.s.calls,[]);
 });
 await test('mismatched receipt response retains the original pending order for recovery',async t=>{
  Object.assign(t.s,{wrongReceiptEnvironment:true,status:'completed'});
  await t.openGold();await t.payGold();
  assert.equal(t.s.wallet,0);assert.match(t.w.localStorage.getItem(pendingKey),/receipt-test-1/);
  t.s.wrongReceiptEnvironment=false;await t.press('تحقق من المشتريات');
  assert.equal(t.s.wallet,1);assert.deepEqual(t.s.bought,[gold[0]]);
 });
 await test('identity change while the SDK initializes stops pending order verification',async t=>{
  Object.assign(t.s,{changeIdentityOnConfigure:true,status:'completed'});
  t.w.localStorage.setItem(pendingKey,'["receipt-test-1"]');
  await t.shop.resume();
  assert.deepEqual(t.s.accounts,[customer('test-1')]);assert.equal(t.s.wallet,0);
  assert.ok(!t.s.calls.includes(purchase));assert.match(t.w.localStorage.getItem(pendingKey),/receipt-test-1/);
 });
 await test('subscription cache matches the selected billing environment',async t=>{
  assert.equal(t.shop.statusTtl(),env==='PRODUCTION'?45000:3000);
  await t.w.VipClient.refresh(true);
  t.s.clock=2999;await t.w.VipClient.refresh();assert.equal(t.s.calls.filter(p=>p===membershipPath).length,1);
  t.s.clock=3000;await t.w.VipClient.refresh();assert.equal(t.s.calls.filter(p=>p===membershipPath).length,env==='PRODUCTION'?1:2);
 });
 if(live)await test('same game host cannot be used to change billing or recover another store order',async t=>{
  const foreign=flight?'PRODUCTION':'FLIGHT';
  t.w.localStorage.setItem(receiptKey(foreign),'["not-this-store"]');
  await t.openGold();assert.ok(t.button('شراء'));t.s.calls.length=0;
  t.w.MajabeedStoreEnvironment=foreign;
  t.w.__mjStoreKit=flight?'PRODUCTION':'SANDBOX';
  await t.payGold();await t.shop.resume();
  assert.deepEqual(t.s.bought,[]);assert.deepEqual(t.s.calls,[]);
  assert.equal(t.w.localStorage.getItem(receiptKey(foreign)),'["not-this-store"]');
 });
 if(flight){
  await test('flight uses only the authenticated billing identity in the SDK, with game UID receipt keys',async t=>{
   await t.openGold();await t.payGold();
   assert.equal(t.s.calls.filter(p=>p===identity).length,1);
   assert.equal(t.w.localStorage.getItem(pendingKey),'["receipt-test-1"]');
   assert.equal(t.w.localStorage.length,1);
   assert.deepEqual(t.s.accounts,[customer('test-1')]);
   t.w.FB.user=t.w.FB.auth.currentUser=account('test-2');
   await t.shop.openVip();assert.ok(t.button('استعادة'));await t.press('استعادة');
   assert.equal(t.s.restored,1);assert.equal(t.s.calls.filter(p=>p===identity).length,2);
   t.w.FB.user=t.w.FB.auth.currentUser=account('test-1');
   t.s.status='completed';await t.shop.resume();
   assert.deepEqual(t.s.accounts,['test-1','test-2','test-1'].map(customer));
   assert.equal(t.s.calls.filter(p=>p===identity).length,3);assert.equal(t.s.wallet,1);
   assert.equal(t.w.localStorage.getItem(pendingKey),'[]');
  });
  await test('invalid flight identities never reach configure, restore or verification',async t=>{
   for(const identityExtra of [{ok:false},{environment:'PRODUCTION'},{environment:undefined},{sandbox:false},
    {customer:'test-1'},{customer:null},{customer:{}},{customer:'tf345_'+'A'.repeat(64)},
    {customer:'tf345_'+'1'.repeat(63)},{customer:'tf345_'+'1'.repeat(65)},{customer:'tf345_'+'1'.repeat(64)+'\n'}]){
    t.s.identityExtra=identityExtra;await t.openGold();
    assert.equal(!!t.button('شراء'),false);assert.deepEqual(t.s.accounts,[]);assert.deepEqual(t.s.queries,[]);
   }
   t.w.localStorage.setItem(pendingKey,'["receipt-test-1"]');t.s.status='completed';await t.shop.resume();
   assert.equal(t.w.localStorage.getItem(pendingKey),'["receipt-test-1"]');assert.ok(!t.s.calls.includes(purchase));
   t.s.enabled=false;await t.shop.openVip();await t.press('استعادة');
   assert.deepEqual(t.s.accounts,[]);assert.equal(t.s.restored,0);assert.equal(t.s.wallet,0);
  });
  await test('identity response cannot configure a signed-out or newly selected user',async t=>{
   t.s.switchAtIdentity=true;await t.openGold();
   assert.ok(t.s.calls.includes(identity));assert.deepEqual(t.s.accounts,[]);assert.deepEqual(t.s.queries,[]);
  });
  await test('identity redirects and host changes never start the SDK',async t=>{
   t.s.redirect=identity;await t.openGold();t.s.redirect=null;
   t.s.switchOnResponse=identity;await t.openGold();
   assert.deepEqual(t.s.accounts,[]);assert.deepEqual(t.s.queries,[]);
  });
  await test('two game users cannot use one flight identity or change a known identity',async t=>{
   await t.openGold();assert.ok(t.button('شراء'));
   t.w.FB.user=t.w.FB.auth.currentUser=account('test-2');
   t.s.identityExtra={customer:customer('test-1')};await t.openGold();assert.ok(!t.button('شراء'));
   t.s.identityExtra={};await t.openGold();assert.ok(t.button('شراء'));
   t.w.FB.user=t.w.FB.auth.currentUser=account('test-1');
   t.s.identityExtra={customer:'tf345_'+'c'.repeat(64)};await t.openGold();assert.ok(!t.button('شراء'));
   assert.deepEqual(t.s.accounts,['test-1','test-2'].map(customer));
  });
  await test('failed SDK login requires a verified login before returning to the previous user',async t=>{
   await t.openGold();t.w.FB.user=t.w.FB.auth.currentUser=account('test-2');
   t.s.loginFailed=true;await t.openGold();assert.ok(!t.button('شراء'));
   t.w.FB.user=t.w.FB.auth.currentUser=account('test-1');
   t.s.loginFailed=false;await t.openGold();assert.ok(t.button('شراء'));
   assert.deepEqual(t.s.accounts,['test-1','test-2','test-1'].map(customer));
  });
  await test('flight rejects invalid web origins and mismatched native flags before requesting credentials',async t=>{
   for(const url of ['capacitor://majabeed-review-344.localhost/','https://localhost/','capacitor://localhost:1234/']){
    t.dom.reconfigure({url});await t.openGold();assert.ok(!t.button('شراء'));
   }
   t.dom.reconfigure({url:'capacitor://localhost/'});
   for(const flag of ['PRODUCTION','FLIGHT','UNAVAILABLE',undefined]){
    t.w.__mjStoreKit=flag;await t.openGold();assert.ok(!t.button('شراء'));
   }
   assert.deepEqual(t.s.calls,[]);assert.deepEqual(t.s.accounts,[]);
  });
 }
 console.log(env+' '+count+' isolated iOS purchase cases passed');
}
(async()=>{await suite('PRODUCTION');await suite('SANDBOX');await suite('FLIGHT');})().catch(e=>{console.error(e);process.exitCode=1;});
