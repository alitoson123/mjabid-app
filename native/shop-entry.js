import {createNativePurchases} from './purchases-adapter.js';

// This is an SDK public key, not an App Store/private API key.
const KEYS={ios:'appl_DaFDRgTQyjQCUPyelvtRtyklBBC',android:''};
const PRODUCTS={
  "mjabid.gold.1500": {
    "kind": "gold",
    "tierKey": "tier1",
    "baseGold": 1500
  },
  "mjabid.gold.3300": {
    "kind": "gold",
    "tierKey": "tier2",
    "baseGold": 3300
  },
  "mjabid.gold.7500": {
    "kind": "gold",
    "tierKey": "tier3",
    "baseGold": 7500
  },
  "mjabid.gold.21000": {
    "kind": "gold",
    "tierKey": "tier4",
    "baseGold": 21000
  },
  "mjabid.gold.45000": {
    "kind": "gold",
    "tierKey": "tier5",
    "baseGold": 45000
  },
  "com.mjabid.play.plus.monthly": {
    "kind": "vip",
    "plan": "monthly",
    "title": "شهر واحد",
    "period": "شهر"
  },
  "com.mjabid.play.plus.quarterly": {
    "kind": "vip",
    "plan": "quarterly",
    "title": "ثلاثة أشهر",
    "period": "3 أشهر"
  },
  "com.mjabid.play.plus.yearly": {
    "kind": "vip",
    "plan": "yearly",
    "title": "سنة كاملة",
    "period": "سنة"
  }
};
// The game bootstrap selects one identity and service pair. This module never chooses a fallback.
const routes={
 PRODUCTION:{host:'waggif-baloot.samisalimhdmaol.workers.dev',project:'jops-e508d',
  pending:'mjabid-ios-production-pending-',ttl:45000,
  paths:{'/readiness':'/ios-store/v1/readiness','/commerce':'/ios-store/v1/commerce',
   '/purchase-status':'/ios-store/v1/purchase-status','/vip-status':'/ios-store/v1/vip-status'}},
 FLIGHT:{host:'waggif-baloot.samisalimhdmaol.workers.dev',project:'jops-e508d',
  pending:'mjabid-ios-flight-pending-',ttl:3000,
  paths:{'/readiness':'/ios-store/v1/flight/readiness','/commerce':'/ios-store/v1/flight/commerce',
   '/purchase-status':'/ios-store/v1/flight/purchase-status','/vip-status':'/ios-store/v1/flight/vip-status',
   '/identity':'/ios-store/v1/flight/identity'}},
 SANDBOX:{host:'majabeed-sandbox.samisalimhdmaol.workers.dev',project:'majabeed-sandbox',
  pending:'mjabid-ios-sandbox-pending-',ttl:3000,
  paths:{'/readiness':'/native/readiness','/commerce':'/commerce',
   '/purchase-status':'/native/purchase-status','/vip-status':'/vip-status'}}
};
const platform=()=>window.Capacitor?.getPlatform?.();
let bound=null;
function route(){
 const name=window.MajabeedStoreEnvironment;
 if(name!=='PRODUCTION'&&name!=='SANDBOX'&&name!=='FLIGHT')return null;
 if(name==='FLIGHT'&&(window.__mjStoreKit!=='SANDBOX'||window.location.protocol!=='capacitor:'||
    window.location.hostname!=='localhost'||window.location.port))return null;
 if(name==='PRODUCTION'&&window.__mjStoreKit==='SANDBOX')return null;
 const selected=routes[name];
 if((bound&&bound!==selected)||platform()!=='ios'||typeof GAME_SRV==='undefined'||GAME_SRV!==selected.host||
    typeof FB==='undefined'||FB?.auth?.app?.options?.projectId!==selected.project)return null;
 // A page cannot switch app identities after binding, even if all three inputs are replaced.
 bound=selected;return selected;
}
const native=()=>!!route();
const user=()=>native()&&FB.user?.uid&&FB.auth?.currentUser?.uid===FB.user.uid?FB.user:null;
const accountMatches=uid=>{const u=user();return !!uid&&u?.uid===uid&&!u.isAnonymous;};
const statusTtl=()=>route()?.ttl||0;
const number=n=>Number(n).toLocaleString('en-US');
const displayPrice=p=>p.priceString.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,c=>String(c.charCodeAt(0)&15)).replace(/\u066b/g,'.').replace(/\u066c/g,',');
let adapter=null,dialog=null,epoch=0,renderEpoch=0,previousFocus=null;
async function api(path,body){
 const service=route(),endpoint=service?.paths[path];
 if(!endpoint)throw Error('متجر Apple غير متاح على هذا الجهاز');
 // The release selects the production catalog. It never authenticates a customer or a receipt.
 const versioned=service!==routes.SANDBOX&&(path==='/readiness'||path==='/commerce');
 const query=versioned&&typeof APP_VERSION==='string'?'?appVersion='+encodeURIComponent(APP_VERSION):'';
 const u=user();
 if(body){
  if(!accountMatches(u?.uid))throw Error('سجّل الدخول بحساب محفوظ أولًا');
  // Existing production orders and membership remain readable when new sales are paused.
  const enabled=await availability();
  if((service===routes.SANDBOX&&!enabled&&path==='/purchase-status')||
     route()!==service||!accountMatches(u.uid))throw Error('المتجر غير متاح حاليًا.');
 }
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const headers={'content-type':'application/json'};
  if(body){
   const cancelled=new Promise((_,reject)=>controller.signal.addEventListener('abort',
    ()=>reject(Error('تعذّر تأكيد الاتصال؛ أعد التحقق')),{once:true}));
   headers.authorization='Bearer '+await Promise.race([u.getIdToken(),cancelled]);
  }
  const check=()=>{
   if(controller.signal.aborted||route()!==service||(body&&!accountMatches(u.uid)))throw Error('تعذّر التحقق من الحساب والمتجر.');
  };
  check();
  const r=await fetch('https://'+service.host+endpoint+query,{method:body?'POST':'GET',headers,redirect:'error',cache:'no-store',
   body:body?JSON.stringify(body):undefined,signal:controller.signal});
  const d=await r.json();check();
  if(!r.ok||r.redirected||d?.ok!==true||((service===routes.FLIGHT||d.environment!=null)&&d.environment!==window.MajabeedStoreEnvironment)||
     (d.sandbox!=null&&d.sandbox!==(service!==routes.PRODUCTION)))throw Error('تعذّر الاتصال بخدمة المشتريات. حاول لاحقًا.');
  if(path==='/commerce')validateAppleTiers(d);
  if(path==='/vip-status')validateMembership(d,!!body.uid&&body.uid!==u.uid,service);
  return d;
 }finally{clearTimeout(timer);}
}
function validateMembership(d,other,service){
 const fail=()=>{throw Error('تعذّر التحقق من العضوية. حاول من جديد.');};
 if(typeof d.active!=='boolean'||!Number.isSafeInteger(d.serverTime)||d.serverTime<=0)fail();
 // Another player's public status has no private plan or expiration.
 if(other)return;
 const production=service!==routes.SANDBOX;
 if(d.ready!==true||(production?typeof d.iosStoreV1!=='boolean':d.iosStoreV1!==undefined))fail();
 if(!d.active)return;
 const end=d.accessUntil??d.expiresAt;
 if(!Number.isSafeInteger(d.expiresAt)||d.expiresAt<=0||!Number.isSafeInteger(end)||end<=d.serverTime||
    (d.gracePeriod!==true&&end>d.expiresAt))fail();
 // Live legacy entitlements remain visible and protected against overlapping purchases.
 if((!production||d.iosStoreV1)&&(d.store!=='app_store'||!applePlan(d.plan)))fail();
}
const applePlan=plan=>Object.values(PRODUCTS).some(p=>p.kind==='vip'&&p.plan===plan);
async function readMembership(uid,target){
 if(!accountMatches(uid))throw Error('تغيّر الحساب.');
 return api('/vip-status',target&&target!==uid?{uid:target}:{});
}
function validateAppleTiers(d){
 const expected=Object.values(PRODUCTS).filter(x=>x.kind==='gold');
 if(!Array.isArray(d.packages)||d.packages.length!==expected.length||expected.some(x=>!d.packages.some(p=>p.key===x.tierKey&&p.baseGold===x.baseGold&&p.gold===x.baseGold)))throw Error('باقات الذهب غير متطابقة. الشراء متوقف.');
}
async function readiness(){
 if(!native()||!KEYS[platform()])throw Error('المشتريات غير متاحة على هذا الجهاز بعد.');
 const d=await api('/readiness');
 if(!native()||d.environment!==window.MajabeedStoreEnvironment||typeof d.enabled!=='boolean'||d.stores?.ios!==d.enabled||d.stores?.android!==false)throw Error('المتجر غير متاح حاليًا.');
 // Production can keep restoring settled subscriptions during a pause in new sales.
 const canRestore=route()!==routes.SANDBOX?d.canRestore===true:d.enabled;
 return {enabled:d.enabled&&canRestore,canRestore};
}
async function availability(){
 return (await readiness()).enabled;
}
async function ready(){
 if(!await availability())throw Error('المتجر قيد التجهيز. حاول لاحقًا.');
}
function client(){
 if(!native())throw Error('متجر Apple غير متاح على هذا الجهاز');
 if(adapter)return adapter;
 adapter=createNativePurchases({pendingPrefix:route().pending,getUser:user,platform:platform(),publicApiKey:KEYS[platform()],products:PRODUCTS,api,beforePurchase:async()=>{await ready();await api('/commerce');},
  onConfirmed:async r=>{
   if(r.kind==='gold'){await freshGold();refreshHome();}
   if(r.kind==='vip')await window.VipClient?.refresh(true);
  }});return adapter;
}
// The purchase UI never grants gold or extends a subscription.
function close(){
 epoch++;const previous=previousFocus;previousFocus=null;
 dialog?.remove();dialog=null;previous?.focus?.({preventScroll:true});
}
function shell(){
 close();previousFocus=document.activeElement;
 dialog=document.createElement('div');dialog.className='gcOverlay';dialog.id='nativePurchaseDialog';
 dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-labelledby','nativePurchaseTitle');
 dialog.innerHTML='<section class="gcDialog"><button class="gcClose" type="button" aria-label="إغلاق">×</button><div class="gcMedallion" aria-hidden="true"></div><small class="gcEyebrow">متجر مجابيد</small><h2 id="nativePurchaseTitle" tabindex="-1"></h2><p class="nativeStatus" role="status" aria-live="polite"></p><div class="nativeDetails"></div><div class="nativeActions"></div><small class="nativeFootnote"></small></section>';
 dialog.querySelector('.gcEyebrow').textContent='متجر مجابيد';
 document.body.append(dialog);dialog.querySelector('.gcClose').onclick=close;
 dialog.onkeydown=e=>{
  if(e.key==='Escape'){close();return;}
  if(e.key!=='Tab')return;
  const items=[...dialog.querySelectorAll('button:not(:disabled),a[href]')],i=items.indexOf(document.activeElement);
  if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===items.length-1){e.preventDefault();items[e.shiftKey?items.length-1:0].focus();}
 };
 return {generation:epoch,uid:user()?.uid};
}
const live=c=>dialog&&epoch===c.generation&&user()?.uid===c.uid;
const crest={
 plus:'<path d="m6 14 11 7 7-14 7 14 11-7-5 21H11Z" fill="currentColor"/><path d="M12 40h24" stroke-width="3"/><path d="m24 20 4 5-4 5-4-5Z" fill="#ffec99" stroke="none"/>',
 wait:'<circle cx="24" cy="24" r="15" opacity=".22"/><path d="M24 9a15 15 0 0 1 15 15" stroke-width="5"/>',
 ok:'<path d="m10 24 9 10 20-21" stroke-width="5"/>',
 info:'<circle cx="24" cy="24" r="17"/><path d="M24 21v12m0-19v1" stroke-width="4"/>',
 gold:'<ellipse cx="24" cy="24" rx="15" ry="17"/><path d="m24 14 6 10-6 10-6-10Z" fill="currentColor"/>'
};
function state(title,message,mode='info',art=0){
 if(!dialog)return;
 const q=s=>dialog.querySelector(s),icon=q('.gcMedallion'),done=mode==='received'||mode==='activated';
 dialog.dataset.mode=mode;
 q('.nativeLegal')?.remove();
 const gold=mode==='gold'||mode==='received';
 const mark=gold?'gold':mode==='activated'?'ok':mode==='plans'?'plus':mode;
 icon.innerHTML=gold&&typeof window.uiGoldArt==='function'?window.uiGoldArt(art):
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5">'+(crest[mark]||crest.info)+'</svg>';
 icon.classList.toggle('gcLoading',mode==='wait');
 if(done)for(let i=0;i<12;i++){
  const fleck=document.createElement('i');
  fleck.style.setProperty('--angle',String(i*30)+'deg');fleck.style.setProperty('--reach',(i%2?52:65)+'px');
  icon.append(fleck);
 }
 q('h2').textContent=title;q('.nativeStatus').textContent=message;
 q('.nativeDetails').replaceChildren();q('.nativeActions').replaceChildren();q('.nativeFootnote').textContent='';
 q('h2').focus({preventScroll:true});q('.gcDialog').scrollTop=0;
}
function action(label,fn,secondary=false){
 const b=document.createElement('button');b.type='button';b.className=secondary?'gcSecondary':'gcPrimary';
 b.textContent=label;b.onclick=()=>{if(b.isConnected&&!b.disabled)return fn();};
 dialog.querySelector('.nativeActions').append(b);return b;
}
function detail(label,value){
 const row=document.createElement('div');row.className='gcDetail';
 const a=document.createElement('span'),b=document.createElement('strong');a.textContent=label;b.textContent=value;
 row.append(a,b);dialog.querySelector('.nativeDetails').append(row);
}
function foot(text){dialog.querySelector('.nativeFootnote').textContent=text;}
function unavailable(e){
 state('تعذّر فتح المتجر',e?.message||'تحقق من اتصالك وحاول مرة أخرى.');action('إغلاق',close,true);
}
function benefits(){
 const list=document.createElement('ul');list.className='mjPerks';
 list.setAttribute('aria-label','مزايا بلس');
 list.innerHTML='<li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 15v5m-4 0h8"/></svg><span><b>3 تذاكر يوميًا</b>لدخول الكأس</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v2m0 4v2m0 4v2M9 10v4m-2-2h4"/></svg><span><b>3 تذاكر يوميًا</b>لإنشاء جلسات ودية</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 3Q11 11 18 12Q11 13 10 21Q9 13 2 12Q9 11 10 3zM19 3v5m-2.5-2.5h5M18 16v4m-2-2h4"/></svg><span>تفاعلات مجانية</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 17H3V5h13m3 0h2v12H10m-2 4h8M3 21 21 3M10 8v4l4-2z"/></svg><span>دون إعلانات بينية</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16v4H4zM5 11v10h14V11M12 7v14M12 7C4 7 5 2 8 2q3 0 4 5M12 7c8 0 7-5 4-5q-3 0-4 5"/></svg><span>جوائز الدخول اليومية</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M8 4a2 2 0 1 0 .01 0M16 10a2 2 0 1 0 .01 0M10 16a2 2 0 1 0 .01 0"/></svg><span>خيارات الجلسة الخاصة</span></li><li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6l5 4 4-6 4 6 5-4-2 10H5zM6 20h12"/></svg><span>شارة بلس على صورتك الشخصية</span></li>';
 dialog.querySelector('.nativeDetails').append(list);
}
function legal(){
 const row=document.createElement('p');row.className='nativeLegal';
 for(const [title,href]of [['سياسة الخصوصية','privacy.html'],['شروط الاستخدام','terms.html']]){
  const a=document.createElement('a');a.textContent=title;a.href=href;a.target='_blank';a.rel='noopener';row.append(a);
 }
 dialog.querySelector('.nativeFootnote').after(row);
}
function statusText(data){
 if(!data?.active)return '';
 if(typeof window.VipClient?.summary==='function')return window.VipClient.summary(data);
 return 'بلس مفعّل';
}
function hasPrice(p){return !!p&&typeof p.priceString==='string'&&p.priceString.trim().length>0;}
function tierIndex(amount){return Math.max(0,Object.values(PRODUCTS).filter(p=>p.kind==='gold').findIndex(p=>p.baseGold===amount));}
async function renderGold(wrap){
 const gen=++renderEpoch,uid=user()?.uid;wrap.textContent='جارٍ تحميل أسعار متجر جهازك…';
 try{
  if(!await availability()){
   if(gen===renderEpoch&&uid===user()?.uid&&wrap.isConnected)wrap.textContent='باقات الذهب قريبًا';
   return;
  }
  const [catalog,products]=await Promise.all([api('/commerce'),client().list('gold')]);
  if(gen!==renderEpoch||uid!==user()?.uid||!wrap.isConnected)return;wrap.replaceChildren();
  for(const p of catalog.packages){const id=Object.keys(PRODUCTS).find(id=>PRODUCTS[id].tierKey===p.key),store=products.find(x=>x.identifier===id);const b=document.createElement('button');b.type='button';b.className='uiGoldPackage gcPackage';b.disabled=!hasPrice(store);
   const name=document.createElement('strong'),price=document.createElement('span');name.textContent=number(p.gold)+' ذهب';price.className='uiGoldPackagePrice';price.textContent=hasPrice(store)?displayPrice(store):'غير متاح حاليًا';b.append(name,price);b.onclick=()=>openGold(p.key);wrap.append(b);}
 }catch(e){if(gen!==renderEpoch||uid!==user()?.uid||!wrap.isConnected)return;wrap.textContent=e.message;const retry=document.createElement('button');retry.className='btn';retry.textContent='إعادة المحاولة';retry.onclick=()=>renderGold(wrap);wrap.append(retry);}
}
async function openGold(key){
 const ctx=shell();state('نجهّز باقتك','نحمّل السعر من متجر Apple…','wait');
 try{
  await ready();
  const [catalog,products]=await Promise.all([api('/commerce'),client().list('gold')]);
  if(!live(ctx))return;
  const pkg=catalog.packages.find(x=>x.key===key);
  const id=Object.keys(PRODUCTS).find(id=>PRODUCTS[id].tierKey===key),p=products.find(x=>x.identifier===id);
  if(!pkg||!hasPrice(p))throw Error('الباقة غير متاحة في متجر جهازك.');
  const flight=route()===routes.FLIGHT;
  state(number(pkg.gold)+' ذهب',flight?'عملية اختبار بلا خصم مالي. يتغيّر الرصيد الحقيقي لحساب الاختبار المعتمد فقط.':'استخدم ذهبك في الجلسات والجواكر والخلفيات.','gold',tierIndex(pkg.gold));
  detail('نوع الشراء','دفعة واحدة');detail(flight?'السعر المعروض':'الإجمالي',displayPrice(p));
  action('شراء · '+displayPrice(p),()=>buy(p,ctx));action('رجوع',close,true);
  if(!flight)foot('تُضاف كمية الباقة بعد التأكيد.');
 }catch(e){if(live(ctx))unavailable(e);}
}
function protectedMembership(data){
 const service=route();
 if(!service)return true;
 const verified=service!==routes.SANDBOX?data.iosStoreV1===true:data.iosStoreV1===undefined&&applePlan(data.plan);
 return data.active&&(data.store!=='app_store'||!verified||data.gracePeriod===true);
}
function showPlan(p,info,ctx,active,enabled){
 if(!live(ctx))return;
 const changing=!!active.active;
 const now=window.VipClient.now();
 const estimate=window.PlusPeriod.preview(info.plan,active,now);
 const eligible=route()!==routes.SANDBOX?!!estimate:
  !changing||(!protectedMembership(active)&&active.plan!==info.plan&&(active.accessUntil??active.expiresAt)>now);
 state(info.title+' من بلس',changing?'تستمر باقتك الحالية حتى يحين التجديد.':'مزايا عضويتك في بلس','plus');
 const note=document.createElement('p');note.className='mjPreview';
 note.textContent=estimate||'تحدّد Apple تاريخ الانتهاء عند تأكيد الاشتراك.';
 dialog.querySelector('.nativeDetails').append(note);
 benefits();
 if(enabled&&hasPrice(p)&&eligible){
  detail('سعر التجديد',displayPrice(p)+' / '+info.period);
  action((changing?'تغيير المدة':'اشتراك')+' · '+displayPrice(p),()=>buy(p,ctx,active));
  foot('اشتراك يتجدد تلقائيًا كل '+info.period+' حتى تلغيه في إعدادات Apple. يظهر تاريخ الانتهاء المؤكد في ملفك الشخصي.');
 }else foot('الشراء غير متاح حاليًا.');
 action('رجوع',openVip,true);legal();
}
async function openVip(){
 const ctx=shell();state('مجابيد بلس','نتحقق من حالة عضويتك…','wait');
 try{
  const [{enabled,canRestore},active]=await Promise.all([readiness(),window.VipClient.refresh(true)]);
  if(!live(ctx))return;
  if(!active||active.ready===false||typeof active.active!=='boolean')throw Error('تعذّر التحقق من العضوية. حاول من جديد.');
  if(protectedMembership(active)){
   state('عضويتك في بلس',statusText(active),'plans');benefits();
   foot(active.gracePeriod?'راجع وسيلة الدفع في حساب Apple.':'تستمر عضويتك الحالية بمزاياها ومدتها. لا تحتاج إلى اشتراك إضافي.');
   action('إغلاق',close,true);return;
  }
  const products=enabled?await client().list('vip'):[];
  if(!live(ctx))return;
  state(active.active?'عضويتك في بلس':'اختر مدة بلس',active.active?statusText(active):'اختر المدة لترى تاريخ الانتهاء المتوقع','plans');
  benefits();
  for(const [id,info]of Object.entries(PRODUCTS).filter(([,p])=>p.kind==='vip')){
   const p=products.find(p=>p.identifier===id);
   const selected=active.active&&active.plan===info.plan;
   const b=action(info.title,()=>showPlan(p,info,ctx,active,enabled),!enabled);
   b.classList.add('mjDuration');b.disabled=selected||(enabled&&!hasPrice(p));
   if(selected)b.setAttribute('aria-current','true');
   const price=document.createElement('bdi');
   price.textContent=enabled&&hasPrice(p)?displayPrice(p):'غير متاح حاليًا';
   const period=document.createElement('strong');period.textContent=info.title+(selected?' · الحالية':'');
   b.replaceChildren(period,price);
  }
  if(canRestore)action('استعادة المشتريات',()=>restore(ctx),true);
  foot(!enabled?'الشراء غير متاح حاليًا.':active.active?'تُدار الاشتراكات من إعدادات Apple.':'راجع السعر قبل الدفع. يتجدد الاشتراك تلقائيًا حتى تلغيه من إعدادات Apple.');legal();
 }catch(e){if(live(ctx))unavailable(e);}
}

async function showResult(results,ctx){
 if(!live(ctx))return true;
 const match=results.find(r=>r.transactionId===ctx.tx&&r.status!=='awaiting_confirmation');
 if(match&&['refund_review','subscription_cancelled'].includes(match.status)){
  state('راجع حالة العملية','العملية مسجّلة للمراجعة أو الإلغاء. ما تحتاج تدفع مرة ثانية.');action('إغلاق',close);return true;
 }
 if(ctx.kind==='gold'&&ctx.tx&&match?.status==='test_confirmed'&&match.productId===ctx.productId&&route()===routes.FLIGHT){
  state('نجحت عملية الاختبار','تأكّد الإيصال التجريبي. لم يتغيّر رصيدك الحقيقي.');
  action('إغلاق',close);return true;
 }
 if(ctx.kind==='gold'&&ctx.tx&&match?.status==='completed'&&match.kind==='gold'&&Number.isSafeInteger(match.gold)&&match.gold>0){
  state('وصل ذهبك!','أُضيف إلى حسابك','received',tierIndex(match.gold));
  const amount=document.createElement('bdi');amount.className='mjAmount';amount.textContent='+'+number(match.gold);
  amount.setAttribute('aria-label',number(match.gold)+' ذهب');
  dialog.querySelector('.nativeDetails').append(amount);
  if(Number.isSafeInteger(match.wallet?.gold))detail('رصيد الذهب',number(match.wallet.gold));
  action('العودة للمجلس',close);return true;
 }
 if(ctx.kind==='vip'){
  const data=await window.VipClient.refresh(true);
  if(!live(ctx))return true;
  if(!data?.active||data.ready===false)return false;
  if(data.plan===ctx.plan){
   state('عضويتك مفعّلة',statusText(data),'activated');benefits();action('العودة للمجلس',close);return true;
  }
  if(data.planChangePending===true){
   state('تغيير المدة عند التجديد',statusText(data),'plus');
   action('تم',close);foot('تستمر مزايا باقتك الحالية إلى موعد التجديد. راجع المدة المقبلة لدى Apple.');return true;
  }
 }
 return false;
}
async function confirm(ctx,initial=[]){
 if(!live(ctx)||ctx.checking)return;
 ctx.checking=true;
 try{
  if(!ctx.tx&&ctx.kind==='gold'){
   state('طلبك قيد التحقق',route()===routes.FLIGHT?'ننتظر إيصال الاختبار من Apple. لا تحتاج إلى إعادة العملية.':'ننتظر إيصال Apple. بعد الموافقة يُضاف الذهب تلقائيًا. تقدر تحدّث الرصيد بدون إعادة الدفع.');
   action('تحديث الرصيد',async()=>{
    if(!live(ctx))return;
    state('نراجع رصيدك','نتحقق من آخر رصيد محفوظ…','wait');
    try{
     await freshGold();
     if(!live(ctx))return;
     refreshHome();state('رصيد الذهب','إذا كانت موافقة Apple معلّقة، انتظر تأكيدها قبل تكرار الشراء.');
     if(typeof ST!=='undefined')detail('الرصيد الحالي',number(ST.n('gold')));
    }catch{if(!live(ctx))return;state('تعذّر تحديث الرصيد','راجع رصيدك عند عودة الاتصال.');}
    action('إغلاق',close);
   });
   action('لاحقًا',close,true);return;
  }
  state('نتحقق من عملية الشراء','تقدر تغلق النافذة. لا تعِد الدفع لنفس العملية.','wait');
  for(let i=0;i<6&&live(ctx);i++){
   try{
    const results=i===0&&initial.length?initial:ctx.tx&&!ctx.recorded?await client().resume(ctx.tx,ctx.productId):[];
    if(results.some(r=>r.transactionId===ctx.tx&&r.status==='subscription_recorded'))ctx.recorded=true;
    if(await showResult(results,ctx))return;
   }catch(_){/* Verification can be retried without buying again. */}
   if(i<5&&live(ctx))await new Promise(r=>setTimeout(r,4000));
  }
  if(live(ctx)){
   state('طلبك قيد التحقق',ctx.kind==='vip'?'تظهر المدة عند تأكيدها. إذا غيّرت الباقة فقد يبدأ التغيير عند التجديد. لا تكرر الدفع.':'لم يصل تأكيد الشحنة بعد. ما تحتاج تدفع مرة ثانية.');
   action('تحقق مجددًا',()=>confirm(ctx));action('لاحقًا',close,true);
  }
 }finally{ctx.checking=false;}
}
async function buy(p,ctx,prior){
 if(!live(ctx)||ctx.submitted||client().isBusy())return;
 ctx.submitted=true;
 const product=PRODUCTS[p.identifier];ctx.kind=product.kind;ctx.plan=product.plan;ctx.productId=p.identifier;
 state('جارٍ فتح الدفع','راجع التفاصيل في نافذة Apple…','wait');
 try{
  if(ctx.kind==='vip'){
   const current=await window.VipClient.refresh(true);
   if(!live(ctx))return;
   if(!current||current.ready===false||typeof current.active!=='boolean')throw Error('تعذّر التحقق من عضويتك.');
   if(protectedMembership(current)||current.active!==prior?.active||(current.active&&(current.plan===ctx.plan||current.plan!==prior.plan)))return openVip();
  }
  const r=await client().purchase(p,tx=>{ctx.tx=tx;});
  if(!live(ctx))return;
  if(r.status==='cancelled'){state('أُلغيت العملية','لم يكتمل الشراء.');action('إغلاق',close);return;}
  await confirm(ctx,[r]);
 }catch(e){
  if(!live(ctx)){
   if(ctx.generation===epoch)close();
   return;
  }
  if(ctx.tx){
   state('طلبك قيد التحقق','نتحقق من إيصالك. لا تحتاج إلى إعادة الدفع.');
   action('تحقق من المشتريات',()=>confirm(ctx));action('إغلاق',close,true);
  }else{
   state('تعذّر إكمال الشراء',e?.message||'تأكد من الاتصال ثم راجع الباقة.');
   action('إغلاق',close,true);
  }
 }
}
async function restore(ctx){
 if(!live(ctx))return;
 state('نستعيد اشتراكك','نتحقق من حالة بلس لدى Apple…','wait');
 try{
  const {canRestore}=await readiness();if(!live(ctx))return;
  if(!canRestore)throw Error('استعادة المشتريات غير متاحة حاليًا. حاول لاحقًا.');
  const status=await client().restore();if(!live(ctx))return;
  const current=await window.VipClient.refresh(true);if(!live(ctx))return;
  if(!current||current.ready===false||status.active!==current.active)throw Error('حالة الاشتراك تتحدّث الآن. أعد التحقق بعد قليل.');
  state(current.active?'عضويتك مفعّلة':'اكتملت مراجعة الاستعادة',current.active?statusText(current):'لا يظهر اشتراك نشط حاليًا. إذا اشتريت للتو، أعد التحقق بعد قليل.',current.active?'activated':'info');
  action('تم',close);action('تحقق مجددًا',()=>restore(ctx),true);
  foot('استعادة بلس لا تضيف الذهب مرة ثانية.');
 }catch(e){if(live(ctx))unavailable(e);}
}
async function resume(){
 if(!native()||!user()||user().isAnonymous||!KEYS[platform()]||adapter?.isBusy())return;
 try{if(!JSON.parse(localStorage.getItem(route().pending+user().uid)||'[]')?.length)return;}catch{return;}
 if(dialog&&dialog.dataset.mode==='wait')return;
 const uid=user()?.uid,service=route();
 try{
  const enabled=await availability();
  if(service===route()&&accountMatches(uid)&&(enabled||service!==routes.SANDBOX))await client().resume();
 }catch(_){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
async function launchOptions(uid){
 if(platform()!=='ios'||!accountMatches(uid)||dialog||!await availability()||!accountMatches(uid))return null;
 const status=await readMembership(uid);
 if(!accountMatches(uid)||status?.active!==false||!status.ready||status.gracePeriod||!Number.isSafeInteger(status.serverTime))return null;
 const items=await client().list('vip');
 if(!accountMatches(uid)||dialog)return null;
 const plans=['monthly','quarterly','yearly'].map(plan=>items.find(p=>PRODUCTS[p.identifier]?.kind==='vip'&&PRODUCTS[p.identifier].plan===plan));
 if(!plans.every(hasPrice))return null;
 const base=plans[0];
 return {at:status.serverTime,rows:plans.map((p,i)=>{
  const months=[1,3,12][i],saving=i>0&&base.currencyCode&&p.currencyCode===base.currencyCode&&Number.isFinite(base.price)&&base.price>0&&Number.isFinite(p.price)&&p.price>0?
   Math.floor(100*(1-p.price/(base.price*months))+1e-8):0;
  return {months,price:displayPrice(p),saving:saving>0&&saving<100?saving:0};
 })};
}

window.NativeShop={launchOptions,renderGold,openGold,openVip,resume,close,readMembership,accountMatches,statusTtl};
