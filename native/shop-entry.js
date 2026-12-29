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
const platform=()=>window.Capacitor?.getPlatform?.();
const native=()=>platform()==='ios'&&typeof GAME_SRV!=='undefined'&&
 GAME_SRV==='waggif-baloot.samisalimhdmaol.workers.dev'&&typeof FB!=='undefined'&&
 FB.auth?.app?.options?.projectId==='jops-e508d';
// Firebase auth changes before profile loading. Both identities must match.
const user=()=>typeof FB!=='undefined'&&FB.user&&FB.auth?.currentUser?.uid===FB.user.uid?FB.user:null;
const number=n=>Number(n).toLocaleString('ar-SA');
let adapter=null,dialog=null,epoch=0,renderEpoch=0,previousFocus=null;
async function api(path,body){
 if(!native())throw Error('متجر Apple غير متاح على هذا الجهاز');
 const u=user();if(body&&(!u||u.isAnonymous))throw Error('سجّل الدخول بحساب محفوظ أولًا');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const headers={'content-type':'application/json'};
  if(body)headers.authorization='Bearer '+await u.getIdToken();
  const r=await fetch('https://'+GAME_SRV+'/ios-store/v1'+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,signal:controller.signal});
  const d=await r.json();if(body&&user()?.uid!==u.uid)throw Error('تغير الحساب؛ عُد بالحساب الذي بدأ الشراء');
  if(!r.ok||!d.ok)throw Error('تعذّر الاتصال بخدمة المشتريات. حاول لاحقًا.');if(path==='/commerce')validateAppleTiers(d);
  return d;
 }finally{clearTimeout(timer);}
}
function validateAppleTiers(d){
 const expected=Object.values(PRODUCTS).filter(x=>x.kind==='gold');
 if(!Array.isArray(d.packages)||d.packages.length!==expected.length||expected.some(x=>!d.packages.some(p=>p.key===x.tierKey&&p.baseGold===x.baseGold&&p.gold===x.baseGold)))throw Error('باقات الذهب غير متطابقة. الشراء متوقف.');
}
async function availability(){
 if(!native()||!KEYS[platform()])throw Error('المشتريات غير متاحة على هذا الجهاز بعد.');
 const d=await api('/readiness');
 if(d.environment!=='PRODUCTION'||typeof d.enabled!=='boolean'||d.stores?.ios!==d.enabled||d.stores?.android!==false)throw Error('المتجر غير متاح حاليًا.');
 return d.enabled;
}
async function ready(){
 if(!await availability())throw Error('المتجر قيد التجهيز. حاول لاحقًا.');
}
function client(){
 if(!native())throw Error('متجر Apple غير متاح على هذا الجهاز');
 if(adapter)return adapter;
 adapter=createNativePurchases({getUser:user,platform:platform(),publicApiKey:KEYS[platform()],products:PRODUCTS,api,beforePurchase:async()=>{await ready();await api('/commerce');},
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
 for(const label of ['تفاعلات مجانية على الطاولة','اللعب دون فواصل إعلانية','شارة بلس على صورتك الشخصية','٣ تذاكر للكأس و٣ لإنشاء الجلسات يوميًا','خيارات الجلسة الخاصة وجوائز الدخول اليومية']){
  const item=document.createElement('li');item.textContent=label;list.append(item);
 }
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
   const name=document.createElement('strong'),price=document.createElement('span');name.textContent=number(p.gold)+' ذهب';price.className='uiGoldPackagePrice';price.textContent=hasPrice(store)?store.priceString:'غير متاح حاليًا';b.append(name,price);b.onclick=()=>openGold(p.key);wrap.append(b);}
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
  state(number(pkg.gold)+' ذهب','استخدم ذهبك في الجلسات والجواكر والخلفيات.','gold',tierIndex(pkg.gold));
  detail('نوع الشراء','دفعة واحدة');detail('الإجمالي',p.priceString);
  action('شراء · '+p.priceString,()=>buy(p,ctx));action('رجوع',close,true);
  foot('تُضاف كمية الباقة بعد التأكيد.');
 }catch(e){if(live(ctx))unavailable(e);}
}
function protectedMembership(data){
 return data.active&&(data.store!=='app_store'||data.iosStoreV1!==true||data.gracePeriod===true);
}
function showPlan(p,info,ctx,active,enabled){
 if(!live(ctx))return;
 const changing=!!active.active;
 const preview=window.PlusPeriod.preview(info.plan,active,window.VipClient.now());
 state(info.title+' من بلس',changing?'تستمر باقتك الحالية حتى يحين التجديد.':'مزايا عضويتك في بلس','plus');
 const note=document.createElement('p');note.className='mjPreview';
 note.textContent=preview||'تحدّد Apple تاريخ الانتهاء عند تأكيد الاشتراك.';
 dialog.querySelector('.nativeDetails').append(note);
 benefits();
 if(enabled&&hasPrice(p)&&preview){
  detail('سعر التجديد',p.priceString+' / '+info.period);
  action((changing?'تغيير المدة':'اشتراك')+' · '+p.priceString,()=>buy(p,ctx,active));
  foot('اشتراك يتجدد تلقائيًا كل '+info.period+' حتى تلغيه في إعدادات Apple. يظهر تاريخ الانتهاء المؤكد في ملفك الشخصي.');
 }else foot('هذه معاينة للمدة فقط. الشراء غير متاح حاليًا.');
 action('رجوع',openVip,true);legal();
}
async function openVip(){
 const ctx=shell();state('مجابيد بلس','نتحقق من حالة عضويتك…','wait');
 try{
  const [enabled,active]=await Promise.all([availability(),window.VipClient.refresh(true)]);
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
   price.textContent=!enabled?'معاينة':hasPrice(p)?p.priceString:'غير متاح حاليًا';
   const period=document.createElement('strong');period.textContent=info.title+(selected?' · الحالية':'');
   b.replaceChildren(period,price);
  }
  if(enabled)action('استعادة المشتريات',()=>restore(ctx),true);
  foot(!enabled?'معاينة المدد متاحة الآن. الشراء قريبًا.':active.active?'تُدار الاشتراكات من إعدادات Apple.':'راجع السعر قبل الدفع. يتجدد الاشتراك تلقائيًا حتى تلغيه من إعدادات Apple.');legal();
 }catch(e){if(live(ctx))unavailable(e);}
}

async function showResult(results,ctx){
 if(!live(ctx))return true;
 const match=results.find(r=>r.transactionId===ctx.tx&&r.status!=='awaiting_confirmation');
 if(match&&['refund_review','subscription_cancelled'].includes(match.status)){
  state('راجع حالة العملية','العملية مسجّلة للمراجعة أو الإلغاء. ما تحتاج تدفع مرة ثانية.');action('إغلاق',close);return true;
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
   state('طلبك قيد التحقق','ننتظر إيصال Apple. بعد الموافقة يُضاف الذهب تلقائيًا. تقدر تحدّث الرصيد بدون إعادة الدفع.');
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
    const results=i===0&&initial.length?initial:ctx.tx&&!ctx.recorded?await client().resume(ctx.tx):[];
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
 const product=PRODUCTS[p.identifier];ctx.kind=product.kind;ctx.plan=product.plan;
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
  await ready();if(!live(ctx))return;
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
 try{if(!JSON.parse(localStorage.getItem('mjabid-ios-production-pending-'+user().uid)||'[]')?.length)return;}catch{return;}
 if(dialog&&dialog.dataset.mode==='wait')return;
 try{await client().resume();}catch(_){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
window.NativeShop={renderGold,openGold,openVip,resume,close};
