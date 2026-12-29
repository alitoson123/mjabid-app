'use strict';
// Exercise the native shop source without loading an SDK, making network requests or spending money.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..'),host='majabeed-sandbox.samisalimhdmaol.workers.dev';
const source=name=>fs.readFileSync(path.join(root,'native',name+'.js'),'utf8').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
const code='(function(){\n'+source('purchases-adapter')+'\n'+source('shop-entry')+'\n})();';
const quantities=[1500,3300,7500,21000,45000],prices=[4.99,9.99,19.99,49.99,99.99];
const gold=quantities.map(n=>'mjabid.gold.'+n);
const plus=['monthly','quarterly','yearly'].map(p=>'com.mjabid.play.plus.'+p);
const skus=[...gold,...plus],amounts=[...prices,17.99,34.99,99.99];
const account=uid=>({uid,isAnonymous:false,getIdToken:async()=>'mock-'+uid});
const routes=['/native/readiness','/commerce','/native/purchase-status','/vip-status'];
let count=0;
function setup(){
 const dom=new JSDOM('<button id="home">Home</button><div id="goldPkgList"></div>',{url:'https://localhost',runScripts:'outside-only'});
 const w=dom.window,doc=w.document,uid=account('test-1');
 const s={enabled:true,environment:'SANDBOX',android:false,status:'awaiting_confirmation',active:false,
  calls:[],errors:[],queries:[],accounts:[],bought:[],wallet:0,restored:0,prices:{},catalog:quantities.map((n,i)=>({key:'tier'+(i+1),baseGold:n,gold:n,sar:prices[i],offer:null}))};
 function check(valid,message){if(!valid){s.errors.push(message);throw Error(message);}}
 w.Capacitor={getPlatform:()=>s.platform||'ios'};
 w.FB={user:uid,auth:{currentUser:uid,app:{options:{projectId:'majabeed-sandbox'}}}};
 w.GAME_SRV=host;w.AbortController=AbortController;
 w.freshGold=async()=>{s.wallet++;};w.refreshHome=()=>{};
 w.VipClient={active:()=>s.active,refresh:async()=>({active:s.active,plan:s.plan,planChangePending:s.changePending})};
 w.setTimeout=(fn,ms)=>{if(ms===4000)queueMicrotask(fn);return 1;};w.clearTimeout=()=>{};
 w.fetch=async(raw,opt={})=>{
  const {origin,pathname:p}=new URL(raw);
  check(origin==='https://'+host&&routes.includes(p),'Unexpected route '+p);
  s.calls.push(p);
  const post=['/native/purchase-status','/vip-status'].includes(p);
  check(opt.method===(post?'POST':'GET'),'Unexpected method '+p);
  if(post)check(opt.headers.authorization==='Bearer mock-'+w.FB.user.uid,'Account mismatch on '+p);
  let data;
  if(p==='/native/readiness')data={ok:true,enabled:s.enabled,environment:s.environment,stores:{ios:s.enabled,android:s.android}};
  if(p==='/commerce')data={ok:true,packages:s.catalog};
  if(p==='/vip-status')data={ok:true,active:s.active,ready:true};
  if(p==='/native/purchase-status'){
   const request=JSON.parse(opt.body);
   check(request.store==='APP_STORE'&&request.transactionId==='receipt-test-1','Invalid receipt lookup');
   if(s.lostConfirmation){s.lostConfirmation=false;throw Error('offline');}
   const i=skus.indexOf(s.bought.at(-1)),vip=i>=gold.length;
   data={ok:true,status:s.status,kind:vip?'vip':'gold',gold:vip?0:quantities[i],wallet:{gold:vip?100:quantities[i]+100}};
  }
  return {ok:true,json:async()=>data};
 };
 w.Purchases={
  configure:async({appUserID})=>s.accounts.push(appUserID),
  logIn:async({appUserID})=>s.accounts.push(appUserID),
  getProducts:async({productIdentifiers,type})=>{
   const ids=Array.from(productIdentifiers);
   s.queries.push({ids,type});
   check(ids.length>0&&ids.every(id=>(gold.includes(id)&&type==='NON_SUBSCRIPTION')||(plus.includes(id)&&type==='SUBSCRIPTION')),'Unknown ID/category');
   return {products:ids.filter(id=>id!==s.missing).map(identifier=>({identifier,priceString:s.prices[identifier]||amounts[skus.indexOf(identifier)].toFixed(2)+' SAR'}))};
  },
  restorePurchases:async()=>{s.restored++;return {customerInfo:{entitlements:{active:{vip:{isActive:true}}}}};},
  purchaseStoreProduct:async({product})=>{
   s.bought.push(product.identifier);
   if(s.cancel)throw {userCancelled:true};
   if(s.defer)throw {code:'20'};
   if(s.activate){s.active=true;s.plan=s.activate;}
   if(s.schedule)s.changePending=true;
   if(s.switchDuring)w.FB.user=w.FB.auth.currentUser=account('test-2');
   return {transaction:{transactionIdentifier:'receipt-test-1'}};
  }
 };
 w.eval(code);
 const sheet=()=>doc.getElementById('nativePurchaseDialog');
 const buttons=()=>Array.from(sheet()?.querySelectorAll('button')||[]);
 const button=text=>buttons().find(b=>b.textContent.includes(text));
 const press=async text=>{const b=button(text);assert.ok(b&&!b.disabled,'No enabled action '+text);await b.onclick();};
 return {s,w,dom,shop:w.NativeShop,doc,sheet,button,press,text:()=>sheet()?.textContent||'',
  openGold:(i=0)=>w.NativeShop.openGold('tier'+(i+1)),
  payGold:()=>press('شراء'),
  plan:async i=>{await w.NativeShop.openVip();const b=sheet().querySelectorAll('.gcPrimary')[i];assert.ok(b&&!b.disabled);await b.onclick();},
  payPlus:()=>press('اشتراك ·')};
}
async function test(name,fn){
 const t=setup();
 try{await fn(t);assert.deepEqual(t.s.errors,[]);count++;console.log('PASS '+name);}
 finally{t.dom.window.close();}
}
(async()=>{
 await test('native shop only contacts the selected iOS sandbox',async t=>{
  for(const change of ['host','project','platform']){
   t.w.GAME_SRV=change==='host'?'prod.invalid':host;
   t.w.FB.auth.app.options.projectId=change==='project'?'production':'majabeed-sandbox';
   t.s.platform=change==='platform'?'android':'ios';
   await t.openGold();assert.ok(!t.button('شراء'));
  }
  assert.deepEqual(t.s.calls,[]);assert.deepEqual(t.s.bought,[]);
 });
 for(const config of [{enabled:false},{android:true},{environment:'PRODUCTION'}]){
  await test('closed before checkout when '+JSON.stringify(config),async t=>{
   Object.assign(t.s,config);await t.openGold();assert.ok(!t.button('شراء'));assert.deepEqual(t.s.bought,[]);
   await t.shop.openVip();assert.equal(t.sheet().querySelectorAll('.gcPrimary').length,0);
  });
 }
 await test('lists the exact five consumables and three subscriptions with localized prices',async t=>{
  await t.shop.renderGold(t.doc.getElementById('goldPkgList'));
  const items=[...t.doc.querySelectorAll('.uiGoldPackagePrice')];
  assert.deepEqual(items.map(b=>b.textContent),prices.map(x=>x.toFixed(2)+' SAR'));
  await t.shop.openVip();assert.deepEqual(t.s.queries,[{ids:gold,type:'NON_SUBSCRIPTION'},{ids:plus,type:'SUBSCRIPTION'}]);
  for(const value of amounts.slice(5))assert.ok(t.text().includes(value.toFixed(2)+' SAR'));
  assert.deepEqual(t.s.accounts,['test-1']);assert.deepEqual(t.s.bought,[]);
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
  assert.equal(t.sheet().querySelector('.mjAmount').textContent,'+'+quantities[i].toLocaleString('ar-SA'));
  await t.shop.resume();assert.equal(t.s.wallet,1);
 });
 await test('cancelled sheet does not submit a receipt or grant currency',async t=>{
  t.s.cancel=true;await t.openGold();await t.payGold();
  assert.match(t.text(),/أُلغيت/);assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes('/native/purchase-status'));
 });
 await test('account changes keep the receipt only with the original account',async t=>{
  t.s.switchDuring=true;t.s.status='completed';await t.openGold();await t.payGold();
  assert.doesNotMatch(t.text(),/وصل ذهبك/);assert.equal(t.s.wallet,0);
  assert.match(t.w.localStorage.getItem('mjabid-native-pending-test-1'),/receipt-test-1/);
  await t.shop.resume();assert.equal(t.s.wallet,0);assert.ok(!t.s.calls.includes('/native/purchase-status'));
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
  assert.deepEqual(t.s.bought,[]);assert.equal(t.s.restored,1);assert.equal(t.s.wallet,0);assert.ok(t.s.calls.includes('/vip-status'));
 });
 await test('active duration is not a new purchase and a scheduled change is not activation',async t=>{
  Object.assign(t.s,{active:true,plan:'monthly',schedule:true,status:'awaiting_confirmation'});
  await t.shop.openVip();
  const options=t.sheet().querySelectorAll('.mjDuration');
  assert.ok(options[0].disabled&&options[0].getAttribute('aria-current')==='true');
  assert.equal(t.sheet().querySelectorAll('.mjPerks li').length,3);
  await options[2].onclick();await t.press('تغيير المدة ·');
  assert.match(t.text(),/عند التجديد/);assert.notEqual(t.sheet().dataset.mode,'activated');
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
  t.w.localStorage.setItem('mjabid-native-pending-test-1','["older-pending-order"]');
  t.s.status='completed';t.s.lostConfirmation=true;
  await t.openGold(2);await t.payGold();assert.equal(t.s.wallet,0);
  await t.press('تحقق من المشتريات');assert.equal(t.s.wallet,1);
  assert.equal(t.w.localStorage.getItem('mjabid-native-pending-test-1'),'["older-pending-order"]');
  assert.equal(t.sheet().dataset.mode,'received');assert.deepEqual(t.s.bought,[gold[2]]);
 });
 await test('cancelling the subscription dialog keeps the existing membership',async t=>{
  Object.assign(t.s,{active:true,plan:'monthly',cancel:true});
  await t.plan(2);await t.press('تغيير المدة ·');
  assert.match(t.text(),/أُلغيت/);assert.equal(t.s.plan,'monthly');assert.equal(t.s.wallet,0);
  assert.equal(t.s.calls.includes('/native/purchase-status'),false);
 });
 console.log(count+' isolated iOS purchase cases passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
