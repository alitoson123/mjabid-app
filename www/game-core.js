
"use strict";
/* ================= مصيدة أخطاء مرئية (تشخيص الجوّال) ================= */
/* تعرض أي خطأ فعلي على الشاشة بدل أن يتعطّل كل شيء بصمت.
   للإخفاء لاحقاً: احذف هذا المقطع أو اضبط WB_DEBUG=false. */
var WB_DEBUG=false;
(function(){
  function box(){
    var b=document.getElementById('wbErr');
    if(!b){
      b=document.createElement('div');b.id='wbErr';
      b.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;max-height:45%;overflow:auto;'+
        'background:rgba(120,20,20,.96);color:#ffe;font:12px/1.5 monospace;padding:10px 12px 14px;'+
        'white-space:pre-wrap;direction:ltr;text-align:left;box-shadow:0 -4px 20px rgba(0,0,0,.5)';
      var x=document.createElement('div');
      x.textContent='✕ إخفاء';
      x.style.cssText='position:sticky;top:0;float:right;cursor:pointer;font-weight:bold;background:#000;padding:2px 8px;border-radius:6px';
      x.onclick=function(){b.style.display='none'};
      b.appendChild(x);
      (document.body||document.documentElement).appendChild(b);
    }
    return b;
  }
  window.wbLog=function(msg){ if(!WB_DEBUG)return; try{var b=box();var l=document.createElement('div');l.textContent=msg;b.appendChild(l);}catch(e){} };
  window.addEventListener('error',function(ev){
    var m=ev.message||'';var src=(ev.filename||'').split('/').pop();
    window.wbLog('❌ '+m+'  @'+src+':'+ev.lineno+':'+ev.colno);
  });
  window.addEventListener('unhandledrejection',function(ev){
    var r=ev.reason; window.wbLog('❌ Promise: '+(r&&r.message?r.message:String(r)));
  });
})();
/* ================= أدوات ================= */
const $=s=>document.querySelector(s);

/* ================= Firebase — الحسابات والاقتصاد ================= */
// ⚠️ الصق مفاتيح مشروعك هنا (من إعدادات Firebase → تطبيق الويب).
// هذه المفاتيح آمنة للنشر في كود الواجهة (مصمّمة لذلك).
// رقم إصدار التطبيق — يُحدَّث يدويًا مع كل نسخة تُرفع للمتاجر (مو نفس رقم كاش الـSW)
const APP_VERSION='3.0.5';
for(const label of document.querySelectorAll('[data-loading-version]'))label.textContent=APP_VERSION; // V435: result ticket and authenticated match feedback.
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCZZrU2tip4efYEfYhUi9F_DNfuRZ22adU",
  authDomain: "jops-e508d.firebaseapp.com",
  projectId: "jops-e508d",
  storageBucket: "jops-e508d.firebasestorage.app",
  messagingSenderId: "918859951453",
  appId: "1:918859951453:web:4985d5ebfa6428ee51ccb4"
};
let FB={ready:false,auth:null,db:null,user:null,_booted:false};
// وعد "حالة المصادقة استقرّت" — يُحل مرة واحدة أول ما يردّ onAuthStateChanged فعليًا (بمستخدم أو null)،
// أو فورًا لو تعذّر تحميل Firebase أصلاً. أي كود يحتاج يعرف "هل معنا مستخدم حقيقي أم لا؟" بثقة (لا مجرد
// لقطة لحظية عبر FB.user قد تسبق وصول الردّ) ينتظر هذا الوعد — نقطة DRY وحيدة لحل سباق التوقيت.
FB.authReadyPromise=new Promise(res=>{ FB._resolveAuthReady=res; });
function fbInit(){
  try{
    if(FIREBASE_CONFIG.apiKey==="REPLACE_ME"){ FB.ready=false; return false; }
    if(!window.firebase){ FB.ready=false; return false; }
    if(!firebase.apps||!firebase.apps.length){ firebase.initializeApp(FIREBASE_CONFIG); }
    FB.auth=firebase.auth();
    // احفظ الجلسة محلياً حتى يبقى اللاعب مسجّلاً بين الفتحات (خصوصاً في PWA المثبّت)
    try{ FB.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL); }catch(e){}
    FB.db=firebase.firestore();
    try{ FB.storage=firebase.storage(); }catch(e){ FB.storage=null; }
    FB.ready=true;
    return true;
  }catch(e){ console.warn('Firebase init failed',e); FB.ready=false; return false; }
}
// حمّل سكربتاً ديناميكياً وانتظره
function loadScript(src){
  return new Promise((res,rej)=>{
    const sc=document.createElement('script');sc.src=src;sc.async=true;
    sc.onload=()=>res(true); sc.onerror=()=>rej(new Error('load fail '+src));
    document.head.appendChild(sc);
  });
}
let _fbFallbackTried=false;
async function loadFirebaseFallback(){
  if(_fbFallbackTried)return; _fbFallbackTried=true;
  // جرّب عدة مصادر احتياطية (لو حُجب gstatic)
  const bases=['https://cdn.jsdelivr.net/npm/firebase@10.12.2/','https://unpkg.com/firebase@10.12.2/'];
  for(const base of bases){
    try{
      await loadScript(base+'firebase-app-compat.js');
      await loadScript(base+'firebase-auth-compat.js');
      await loadScript(base+'firebase-firestore-compat.js');
      await loadScript(base+'firebase-storage-compat.js');
      if(typeof firebase!=='undefined')return;
    }catch(e){ /* جرّب المصدر التالي */ }
  }
}
// تنتظر تحميل Firebase SDK ثم تهيّئه — تُرجع true عند الجهوزية
async function ensureFB(){
  if(FB.ready)return true;
  window.wbLog&&window.wbLog('⏳ ensureFB: أنتظر Firebase (gstatic)...');
  // انتظر السكربتات الأصلية (gstatic) حتى ٣ ثوانٍ
  for(let i=0;i<15;i++){
    if(typeof firebase!=='undefined'){ if(fbInit()){window.wbLog&&window.wbLog('✅ Firebase جاهز (gstatic)');return true;} }
    await new Promise(r=>setTimeout(r,200));
  }
  window.wbLog&&window.wbLog('⚠️ gstatic لم يصل — أجرّب مصادر احتياطية...');
  // لم يصل gstatic — جرّب المصادر الاحتياطية
  await loadFirebaseFallback();
  for(let i=0;i<20;i++){
    if(typeof firebase!=='undefined'){ if(fbInit()){window.wbLog&&window.wbLog('✅ Firebase جاهز (احتياطي)');return true;} }
    await new Promise(r=>setTimeout(r,200));
  }
  window.wbLog&&window.wbLog('❌ فشل تحميل Firebase تماماً — الشبكة قد تحجبه (typeof firebase='+(typeof firebase)+')');
  return FB.ready;
}
// خريطة الحقول المحفوظة سحابياً ↔ localStorage
const CLOUD_KEYS=['gold','level','games','wins','best','avatar','av-owned','owned','eq-theme','eq-back','daily-last','daily-streak','username','rank','dayPts','weekPts','monthPts','achievement','achievementDate','lastAdRewardTime']; // NEW CODE — أضفنا achievement/achievementDate: كانا يعتمدان فقط على pullServerStats اللاحقة (غير مضمونة التوقيت)، صارا يُحمَّلان فورًا وقت تسجيل الدخول مثل rank تمامًا. FIX — أضفنا lastAdRewardTime لعرض حالة تبريد إعلان المكافأة الصحيحة فور فتح المتجر
// حمّل بيانات اللاعب من Firestore إلى localStorage
async function fbLoadProfile(uid){
  FB.profileReadyUid=null;
  const accountGeneration=UI_COST.generation;
  const walletRevision=uiWalletForAccount(uid),readStartedAt=Date.now();
  try{
    // A failed/offline read must never authorize creating or overwriting a profile.
    const doc=await uiReadPlayerProfile(uid);
    if(FB.user?.uid!==uid||accountGeneration!==UI_COST.generation)return undefined;
    FB.profileReadyUid=uid;
    if(doc.exists){
      const d=doc.data();
      if(!d['eq-theme'])localStorage.setItem('wb-eq-theme','theme-persian');
      for(const k of CLOUD_KEYS){
        if(['gold','rank'].includes(k)&&(walletRevision!==UI_WALLET.revision||doc.metadata?.fromCache))continue;
        if(d[k]!==undefined&&d[k]!==null){
          localStorage.setItem('wb-'+k, typeof d[k]==='object'?JSON.stringify(d[k]):String(d[k]));
        }
      }
      if(walletRevision===UI_WALLET.revision&&!doc.metadata?.fromCache)uiWalletRememberProfile(readStartedAt);
      if(d.name)localStorage.setItem('wb-name',d.name);
      if(typeof uiPlayerPanelsProfileLoaded==='function')uiPlayerPanelsProfileLoaded(uid,d);
      return d;
    }
  }catch(e){ console.warn('load profile failed',e?.code||'unavailable');return undefined; }
  return null;
}
// احفظ بيانات اللاعب من localStorage إلى Firestore
let _fbSaveTimer=null;
// v369 — نتذكر الحفظ المؤكد لهذه الجلسة فقط؛ لا نغيّر حفظ الاقتصاد أو الحضور بالسيرفر.
// عند فشل الحمولة الكاملة تبقى محاولة حفظ الاسم/الصورة/الثيم/الخلفية مستقلة.
const PROFILE_COSMETIC_KEYS=['avatar','eq-theme','eq-back']; // FIX
let _fbProfileSaveSession=null;
const _fbProfileSavePending=new Map(); // Client RAM only; pending writes stay ordered for the same UID across auth generations.
function _fbProfileSaveCurrent(session){
  return !!session&&FB.ready&&FB.db===session.db&&FB.user===session.user&&FB.user?.uid===session.uid
    &&(!FB.auth||FB.auth.currentUser?.uid===session.uid)&&FB.profileReadyUid===session.uid&&UI_COST.generation===session.generation;
}
function _fbProfileSaveAccount(){
  if(!FB.ready||!FB.user?.uid||!FB.db||(FB.auth&&FB.auth.currentUser?.uid!==FB.user.uid)){
    _fbProfileSaveSession=null;return null;
  }
  if(!_fbProfileSaveCurrent(_fbProfileSaveSession)){
    _fbProfileSaveSession={user:FB.user,uid:FB.user.uid,db:FB.db,generation:UI_COST.generation,
      fullKey:null,cosmeticKey:null};
  }
  return _fbProfileSaveSession;
}
function _fbProfileSaveKey(data){
  const stable={};
  for(const key of Object.keys(data).sort())if(key!=='updated')stable[key]=data[key];
  return JSON.stringify(stable);
}
function _buildProfileData(){ // FIX — بناء البيانات مرة واحدة (DRY) — تُستعمل للكتابتين
  const data={name:localStorage.getItem('wb-name')||'لاعب', updated:Date.now(), email:FB.user.email||''};
  data.name_lc=data.name.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim(); // NEW CODE — أساس بحث الأصدقاء بالاسم (جنب username_lc الموجود)
  const _un=localStorage.getItem('wb-username'); if(_un)data.username_lc=_un.toLowerCase();
  for(const k of CLOUD_KEYS){
    const v=localStorage.getItem('wb-'+k);
    if(v!==null){
      if(k==='friends'||k==='av-owned'||k==='owned'){ try{data[k]=JSON.parse(v)}catch(e){data[k]=[]} }
      else if(['gold','level','games','wins','best','daily-streak','rank','dayPts','weekPts','monthPts'].includes(k)){ data[k]=parseInt(v||'0',10)||0; }
      else data[k]=v;
    }
  }
  return data;
}
async function _fbSaveProfileNow(session=_fbProfileSaveAccount()){ // Immediate saves also wait for preceding changes before sign-out.
  if(!_fbProfileSaveCurrent(session))return false;
  const data=_buildProfileData();
  // These fields are server-owned under the supplied production Firestore rules.
  for(const key of ['gold','weekPts','dayPts','monthPts','rank','level','daily-last','daily-streak','lastAdRewardTime','games','wins','best','owned'])delete data[key];
  const ref=session.db.collection('players').doc(session.uid);
  const cosmetic={name:data.name, updated:data.updated}; // FIX
  for(const k of PROFILE_COSMETIC_KEYS)if(data[k]!==undefined)cosmetic[k]=data[k]; // FIX
  const fullKey=_fbProfileSaveKey(data),cosmeticKey=_fbProfileSaveKey(cosmetic);
  // Share only the last queued payload: A → B → A must still end with A.
  const pending=_fbProfileSavePending.get(session.uid);
  if(pending?.session===session&&pending.fullKey===fullKey)return pending.task;
  const previous=pending?.task||Promise.resolve();
  const task=previous.then(async()=>{
    if(!_fbProfileSaveCurrent(session))return false;
    if(session.fullKey===fullKey)return true;
    session.fullKey=null; // A rejected write may have an uncertain remote outcome; allow retry.
    if(session.cosmeticKey!==cosmeticKey)session.cosmeticKey=null;
    try{
      await ref.set(data,{merge:true});
      if(_fbProfileSaveCurrent(session)){session.fullKey=fullKey;session.cosmeticKey=cosmeticKey;return true;}
      return false;
    }catch(e){
      if(!_fbProfileSaveCurrent(session))return false;
      if(session.cosmeticKey===cosmeticKey)return true;
      try{
        await ref.set(cosmetic,{merge:true});
        if(_fbProfileSaveCurrent(session)){session.cosmeticKey=cosmeticKey;return true;}
        return false;
      }catch(err){console.warn('save profile failed',err?.code||'unavailable');return false;}
    }
  });
  const entry={session,fullKey,task};_fbProfileSavePending.set(session.uid,entry);
  try{return await task;}
  finally{if(_fbProfileSavePending.get(session.uid)===entry)_fbProfileSavePending.delete(session.uid);}
}
function fbSaveProfile(immediate){ // FIX — immediate=true: تنفيذ فوري وإرجاع Promise (لا انتظار ٨٠٠مل) — يُستخدم قبل تسجيل الخروج
  clearTimeout(_fbSaveTimer);
  _fbSaveTimer=null;
  const session=_fbProfileSaveAccount();
  if(!session)return Promise.resolve(false);
  if(immediate)return _fbSaveProfileNow(session);
  _fbSaveTimer=setTimeout(()=>{_fbSaveTimer=null;_fbSaveProfileNow(session);},800);
  return Promise.resolve();
}

/* v339: UI-only read budgets; nothing here belongs to the JSON-cloned game state. */
const UI_COST={uid:null,generation:0,statsAt:0,badgeAt:0,chatOffset:0,docs:new Map(),pages:{},replyStops:new Set(),deleting:new Set()};
function uiCostChatVisible(){const el=document.getElementById('chat');return !!el&&!el.classList.contains('hidden');}
function uiCostStop(){
  for(const key of ['pubUnsub','prvUnsub','invUnsub','freqUnsub','frUnsub']){if(WBMsg[key])WBMsg[key]();WBMsg[key]=null;}
  for(const stop of UI_COST.replyStops)stop();UI_COST.replyStops.clear();
  if(typeof INV_WATCHERS!=='undefined')INV_WATCHERS.splice(0).forEach(stop=>stop());
  _inviteListening=false;_freqListening=false;_friendsListening=false;
}
function uiCostReset(uid){
  window.MajabeedTrophies?.accountChanged(uid);
  FB.profileReadyUid=null;
  document.getElementById('uiProfileRetry')?.remove();
  UI_FRIEND_PROFILES.clear();
  window.VipClient?.reset();
  if(document.getElementById('uiFriendlyEntry'))uiFriendlyEntryCancel(true);
  if(typeof UI_HOME_WALLET!=='undefined')uiHomeWalletAccount(uid);
  window.MajabeedCup?.accountChanged(uid);
  if(typeof uiPlayerPanelsReset==='function')uiPlayerPanelsReset(uid);
  if(typeof uiNavReset==='function')uiNavReset();
  uiCostStop();UI_COST.uid=uid;UI_COST.generation++;UI_COST.docs.clear();UI_COST.pages={};UI_COST.deleting.clear();
  UI_COST.chatOffset=0;UI_COST.statsAt=0;UI_COST.badgeAt=0;
  window.MajabeedFriendPresence?.reset();
  FB_FRIENDS=[];FB_FREQS=[];WBMsg._pubCallback=null;WBMsg._prvCallback=null;
  startActiveSessionsListener._at=0;startActiveSessionsListener._pending=null;
  syncSystemMessages._at=0;syncSystemMessages._pending=null;
}
function uiCostResume(){
  if(document.hidden||!FB.user)return;
  if(typeof ONL==='undefined'||!ONL.active)startInviteListener();
  if(uiCostChatVisible()){
    if(CHAT_MODE==='public'&&WBMsg._pubCallback)WBMsg.listenPublic(WBMsg._pubCallback);
    if(CHAT_MODE==='dm'&&CHAT_DM&&WBMsg._prvCallback)WBMsg.listenPrivate(CHAT_DM.uid,WBMsg._prvCallback);
  }
  if(!document.getElementById('home')?.classList.contains('hidden')){startActiveSessionsListener();syncSystemMessages();}
}
function uiCostRoute(id){
  if(['game','onl','setup','match','results'].includes(id)){
    for(const key of ['invUnsub','freqUnsub','frUnsub']){if(WBMsg[key])WBMsg[key]();WBMsg[key]=null;}
    _inviteListening=false;_freqListening=false;_friendsListening=false;
  }else if(FB.user&&!document.hidden){startInviteListener();}
  if(id!=='chat'){
    if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;}
    WBMsg.stopPrivate();
  }
  if(id==='home'){startActiveSessionsListener();syncSystemMessages();}
}
document.addEventListener('visibilitychange',()=>document.hidden?uiCostStop():uiCostResume());
window.addEventListener('pagehide',uiCostStop);
window.addEventListener('pageshow',()=>uiCostResume());
async function uiCostDoc(path){
  const key=(FB.user?.uid||'')+':'+path,entry=UI_COST.docs.get(key),now=Date.now();
  if(entry&&now-entry.at<60000)return entry.promise;
  const promise=FB.db.doc(path).get().catch(error=>{if(UI_COST.docs.get(key)?.promise===promise)UI_COST.docs.delete(key);throw error;});
  UI_COST.docs.set(key,{at:now,promise});
  while(UI_COST.docs.size>200)UI_COST.docs.delete(UI_COST.docs.keys().next().value);
  return promise;
}
function uiCostPageSnapshot(kind,snap,onChange){
  const page=UI_COST.pages[kind]||(UI_COST.pages[kind]={extra:[],busy:false});
  page.first=snap.docs;page.onChange=onChange;
  if(!page.extra.length){page.cursor=snap.docs[snap.docs.length-1];page.more=snap.docs.length===50;}
  uiCostEmitPage(kind);
}
function uiCostEmitPage(kind){
  const page=UI_COST.pages[kind];if(!page)return;
  const rows=new Map();for(const d of [...page.first,...page.extra])if(!rows.has(d.id))rows.set(d.id,d.data());
  page.onChange([...rows.values()]);
}
async function uiCostMore(kind){
  const page=UI_COST.pages[kind];if(!page||page.busy||!page.more||!page.cursor||!FB.user)return;
  page.busy=true;const generation=UI_COST.generation;
  try{
    const root=kind==='friends'?'friends':'friend_reqs',sub=kind==='friends'?'list':'items';
    const snap=await FB.db.collection(root).doc(FB.user.uid).collection(sub).orderBy('ts','desc').startAfter(page.cursor).limit(50).get();
    if(generation!==UI_COST.generation)return;
    page.extra.push(...snap.docs);page.cursor=snap.docs[snap.docs.length-1]||page.cursor;page.more=snap.docs.length===50;
    uiCostEmitPage(kind);
  }catch(e){toast2('تعذّر تحميل المزيد — حاول مجددًا');}
  finally{page.busy=false;}
}
function uiCostMoreButton(el,kind){
  if(!UI_COST.pages[kind]?.more)return;
  const b=document.createElement('button');b.className='frBtn';b.dataset.costMore=kind;
  b.textContent=kind==='friends'?'تحميل أصدقاء أقدم':'تحميل طلبات أقدم';
  b.onclick=async()=>{b.disabled=true;await uiCostMore(kind);if(b.isConnected)b.disabled=false;};el.appendChild(b);
}
function uiCostChatPages(el,total){
  const label=document.createElement('div');label.textContent='المحادثات — صفحة '+(1+Math.floor(UI_COST.chatOffset/20));el.appendChild(label);
  for(const [text,delta] of [['السابق',-20],['التالي',20]]){
    if(delta<0&&UI_COST.chatOffset===0||delta>0&&UI_COST.chatOffset+20>=total)continue;
    const b=document.createElement('button');b.className='frBtn';b.textContent=text;b.dataset.costPage=String(delta);
    b.onclick=()=>{UI_COST.chatOffset+=delta;UI_COST.badgeAt=0;setChatTab('friends');updateDmBadge();};el.appendChild(b);
  }
  if(UI_COST.pages.friends?.more){const b=document.createElement('button');b.className='frBtn';b.textContent='تحميل أصدقاء أقدم';
    b.onclick=async()=>{b.disabled=true;await uiCostMore('friends');if(uiCostChatVisible()&&CHAT_MODE==='friends')setChatTab('friends');};el.appendChild(b);}
}

/* ================= الرسائل والدعوات عبر Firebase ================= */
const WBMsg={
  pubUnsub:null, prvUnsub:null, invUnsub:null, freqUnsub:null, frUnsub:null,
  curChat:null,           // معرّف المحادثة الخاصة المفتوحة حالياً
  myUid(){ return FB.user?FB.user.uid:null; },
  myName(){ return localStorage.getItem('wb-name')||'لاعب'; },
  myAva(){ return localStorage.getItem('wb-avatar')||'😎'; },
  myUser(){ return localStorage.getItem('wb-username')||''; },
  // معرّف محادثة خاصة ثابت بين طرفين (مرتّب أبجدياً)
  dmId(a,b){ return [a,b].sort().join('__'); },

  // ===== الدردشة العامة =====
  async sendReport(kind, payload){
    if(!FB.ready||!FB.user)return false;
    try{
      await FB.db.collection('reports').add({
        kind, reporterUid:FB.user.uid, reporterName:this.myName(),
        ...payload, ts:Date.now(), status:'open'
      });
      return true;
    }catch(e){ return false; }
  },
  async sendPublicInvite(room, mode){
    if(!FB.ready||!FB.user)return false;
    const user=FB.user,generation=ONL.generation;
    try{
      const voice=await uiPublicInviteVoice(room,user.uid);
      if(FB.user?.uid!==user.uid||ONL.generation!==generation||ONL.room!==room||ONL.status!=='lobby')return false;
      const lb=ONL.lobby;
      if(!lb)return false;
      const order=lb.deckOrder;
      const basras=order?.basraCount??(order?32:null);
      const jokers=order?.jokerCount;
      const settings={};
      if(Number.isInteger(basras)&&basras>=5&&basras<=32)settings.basras=basras;
      if(Number.isInteger(jokers)&&jokers>=0&&jokers<=100)settings.jokers=jokers;
      if(typeof voice==='boolean')settings.voice=voice;
      await FB.db.collection('public_chat').add({
        uid:user.uid, name:this.myName(), ava:this.myAva(), user:this.myUser(), rank:ST.n('rank'),
        type:'invite', room, mode:lb.mode||mode||'solo', settings, text:'', ts:Date.now()
      });
      return true;
    }catch(e){ return false; }
  },
  async sendPublic(text){
    if(!FB.ready||!FB.user||!text.trim())return;
    if(!window.MajabeedContentFilter.allow(text,'chat',toast2))return;
    try{
      await FB.db.collection('public_chat').add({
        uid:FB.user.uid, name:this.myName(), ava:this.myAva(), user:this.myUser(), rank:ST.n('rank'),
        text:text.trim().slice(0,300), ts:Date.now()
      });
    }catch(e){ toast2('تعذّر الإرسال'); }
  },
  listenPublic(onMsg){
    this._pubCallback=onMsg;
    if(!FB.ready||document.hidden||!uiCostChatVisible()||CHAT_MODE!=='public')return;
    if(this.pubUnsub){this.pubUnsub();this.pubUnsub=null;}
    let messages=null,roles=new Set(),active=true;
    const redraw=()=>{if(active&&messages)onMsg(messages,roles);};
    const stopRoles=window.PublicChatModeration?.listen(value=>{roles=value;redraw();});
    const stopMessages=FB.db.collection('public_chat').orderBy('ts','desc').limit(50)
      .onSnapshot(snap=>{
        const msgs=[]; snap.forEach(d=>msgs.push({...d.data(),documentId:d.id})); msgs.reverse();
        messages=msgs;redraw();
      },err=>console.warn('public chat listen',err));
    this.pubUnsub=()=>{active=false;stopRoles?.();stopMessages();};
  },

  // ===== الرسائل الخاصة =====
  async sendPrivate(toUid, toName, text){
    if(!FB.ready||!FB.user||!text.trim())return;
    if(!window.MajabeedContentFilter.allow(text,'chat',toast2))return;
    const id=this.dmId(FB.user.uid,toUid);
    try{
      await FB.db.collection('dms').doc(id).collection('msgs').add({
        from:FB.user.uid, fromName:this.myName(), rank:ST.n('rank'), text:text.trim().slice(0,300), ts:Date.now()
      });
      // حدّث ملخّص المحادثة للطرفين
      await FB.db.collection('dms').doc(id).set({
        members:[FB.user.uid,toUid], last:window.MajabeedContentFilter.preview(text,60), lastTs:Date.now(), lastFrom:FB.user.uid,
        names:{[FB.user.uid]:this.myName(),[toUid]:toName||'صديق'}
      },{merge:true});
    }catch(e){ toast2('تعذّر الإرسال'); }
  },
  async clearDM(otherUid){
    if(!FB.ready||!FB.user)return false;
    const id=this.dmId(FB.user.uid,otherUid);
    try{
      const snap=await FB.db.collection('dms').doc(id).collection('msgs').orderBy('ts','desc').limit(499).get();
      const batch=FB.db.batch();
      snap.forEach(doc=>batch.delete(doc.ref));
      batch.set(FB.db.collection('dms').doc(id), {last:'',lastTs:0}, {merge:true});
      await batch.commit();
      if(snap.size===499)toast2('تم مسح أحدث 499 رسالة؛ يمكن مسح الدفعة الأقدم بطلب جديد');
      UI_COST.docs.clear();return true;
    }catch(e){ console.warn('clearDM failed:',e.message||e); return false; } // NEW CODE — تسجيل السبب الفعلي (مثل رفض صلاحية) بدل ابتلاعه بصمت
  },
  listenPrivate(otherUid, onMsg){
    this._prvCallback=onMsg;
    if(!FB.ready||!FB.user||document.hidden||!uiCostChatVisible()||CHAT_MODE!=='dm'||CHAT_DM?.uid!==otherUid)return;
    const id=this.dmId(FB.user.uid,otherUid);
    if(this.prvUnsub){this.prvUnsub();this.prvUnsub=null;}
    this.curChat=otherUid;
    this.prvUnsub=FB.db.collection('dms').doc(id).collection('msgs').orderBy('ts','desc').limit(80)
      .onSnapshot(snap=>{
        const msgs=[]; snap.forEach(d=>msgs.push(d.data())); msgs.reverse();
        onMsg(msgs);
      },err=>console.warn('dm listen',err));
  },
  stopPrivate(){ if(this.prvUnsub){this.prvUnsub();this.prvUnsub=null;} this.curChat=null; },

  // ===== الدعوات =====
  async sendInvite(toUid, room, mode){
    if(!FB.ready||!FB.user)return false;
    try{
      await FB.db.collection('invites').doc(toUid).collection('items').doc(FB.user.uid).set({
        fromUid:FB.user.uid, fromName:this.myName(), fromAva:this.myAva(), fromUser:this.myUser(),
        room, mode:mode||'solo', ts:Date.now(), status:'pending'
      });
      return true;
    }catch(e){ return false; }
  },
  // يستمع لدعواتي الواردة
  listenInvites(onInvite){
    if(!FB.ready||!FB.user)return;
    if(this.invUnsub){this.invUnsub();this.invUnsub=null;}
    this._invStart=Date.now();
    this.invUnsub=FB.db.collection('invites').doc(FB.user.uid).collection('items').orderBy('ts','desc').limit(20)
      .onSnapshot(snap=>{
        snap.docChanges().forEach(ch=>{
          if(ch.type==='added'||ch.type==='modified'){
            const d=ch.doc.data();
            // اعرض أي دعوة معلّقة حديثة (خلال ٥ دقائق) — بلا فلتر زمني صارم
            if(d && d.status==='pending' && d.ts && (Date.now()-d.ts < 300000)) onInvite(d);
          }
        });
      },err=>{ if(window.wbLog)window.wbLog('استماع الدعوات: '+(err&&err.code||err)); });
  },
  // يراقب ردّ المدعوّ (للداعي)
  watchInviteReply(inviteeUid, onReply){
    if(!FB.ready||!FB.user)return null;
    let unsub=null,timer=null,closed=false;
    const close=()=>{closed=true;if(unsub)unsub();clearTimeout(timer);UI_COST.replyStops.delete(close);};
    unsub=FB.db.collection('invites').doc(inviteeUid).collection('items').doc(FB.user.uid)
      .onSnapshot(doc=>{if(closed)return;if(doc.exists){const d=doc.data();if(d.status&&d.status!=='pending'){close();onReply(d.status);}}},close);
    if(closed){unsub();return close;}
    timer=setTimeout(close,300000);UI_COST.replyStops.add(close);return close;
  },
  async replyInvite(fromUid, accept){
    if(!FB.ready||!FB.user)return;
    try{
      await FB.db.collection('invites').doc(FB.user.uid).collection('items').doc(fromUid)
        .set({status:accept?'accepted':'declined', replyTs:Date.now()},{merge:true});
    }catch(e){}
  },
  async clearInvite(fromUid){
    if(!FB.ready||!FB.user)return;
    try{ await FB.db.collection('invites').doc(FB.user.uid).collection('items').doc(fromUid).delete(); }catch(e){}
  },

  // ===== طلبات الصداقة =====
  async sendFriendReq(toUid){
    if(!FB.ready||!FB.user||toUid===FB.user.uid)return false;
    try{
      await FB.db.collection('friend_reqs').doc(toUid).collection('items').doc(FB.user.uid).set({
        fromUid:FB.user.uid, fromName:this.myName(), fromAva:this.myAva(), fromUser:this.myUser(), ts:Date.now()
      });
      return true;
    }catch(e){ return false; }
  },
  listenFriendReqs(onChange){
    if(!FB.ready||!FB.user)return;
    if(this.freqUnsub){this.freqUnsub();this.freqUnsub=null;}
    this.freqUnsub=FB.db.collection('friend_reqs').doc(FB.user.uid).collection('items').orderBy('ts','desc').limit(50)
      .onSnapshot(snap=>{
        uiCostPageSnapshot('requests',snap,onChange);
      },err=>{ if(window.wbLog)window.wbLog('طلبات الصداقة: '+(err&&err.code||err)); });
  },
  async clearFriendReq(fromUid){
    if(!FB.ready||!FB.user)return;
    const uid=FB.user.uid,key=uid+':'+fromUid,generation=UI_COST.generation;
    if(UI_COST.deleting.has(key))return;UI_COST.deleting.add(key);
    try{await FB.db.collection('friend_reqs').doc(uid).collection('items').doc(fromUid).delete();
      if(generation!==UI_COST.generation)return;
      const page=UI_COST.pages.requests;if(page){page.extra=page.extra.filter(d=>d.id!==fromUid);page.first=page.first.filter(d=>d.id!==fromUid);uiCostEmitPage('requests');}
    }catch(e){}finally{UI_COST.deleting.delete(key);}
  },

  // ===== الصداقة المركزية (تُخزَّن للطرفين في Firestore) =====
  // عند القبول: أكتب الصداقة في قائمتي وقائمة الطرف الآخر
  async addFriendship(otherUid, otherName, otherUser, otherAva){
    if(!FB.ready||!FB.user)return;
    const me=FB.user.uid;
    const meData={uid:me, name:this.myName(), user:this.myUser(), ava:this.myAva(), ts:Date.now()};
    const otherData={uid:otherUid, name:otherName||'لاعب', user:otherUser||'', ava:otherAva||'🎭', ts:Date.now()};
    try{
      // في قائمتي: الطرف الآخر
      await FB.db.collection('friends').doc(me).collection('list').doc(otherUid).set(otherData);
      // في قائمته: أنا
      await FB.db.collection('friends').doc(otherUid).collection('list').doc(me).set(meData);
    }catch(e){ if(window.wbLog)window.wbLog('addFriendship: '+(e&&e.code||e)); }
  },
  // استمع لقائمة أصدقائي لحظياً
  listenFriends(onChange){
    if(!FB.ready||!FB.user)return;
    if(this.frUnsub){this.frUnsub();this.frUnsub=null;}
    this.frUnsub=FB.db.collection('friends').doc(FB.user.uid).collection('list').orderBy('ts','desc').limit(50)
      .onSnapshot(snap=>{
        uiCostPageSnapshot('friends',snap,onChange);
      },err=>{ if(window.wbLog)window.wbLog('listenFriends: '+(err&&err.code||err)); });
  },
  async removeFriend(otherUid){
    if(!FB.ready||!FB.user)throw Error('سجّل الدخول أولًا');
    const me=FB.user.uid,generation=UI_COST.generation;
    if(typeof otherUid!=='string'||!otherUid||otherUid.includes('/')||otherUid===me)throw Error('تعذّر تحديد الصديق');
    if(navigator.onLine===false)throw Error('اتصل بالإنترنت ثم أعد المحاولة');
    // Both lists change together: a denied write must never remove only one side.
    const batch=FB.db.batch();
    batch.delete(FB.db.collection('friends').doc(me).collection('list').doc(otherUid));
    batch.delete(FB.db.collection('friends').doc(otherUid).collection('list').doc(me));
    await batch.commit();
    if(FB.user?.uid!==me||UI_COST.generation!==generation)return;
    const page=UI_COST.pages.friends;
    if(page){page.first=page.first.filter(d=>d.id!==otherUid);page.extra=page.extra.filter(d=>d.id!==otherUid);uiCostEmitPage('friends');}
    FB_FRIENDS=FB_FRIENDS.filter(f=>f.uid!==otherUid);
    return true;
  }
};


const toH=n=>String(n); // أرقام إنجليزية
const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); // تعقيم أي نص قادم من مستخدم آخر قبل إدخاله كـHTML
const SUITS=['♠','♥','♦','♣'];
const JOKER=99;
const RANKS=[2,3,4,5,6,7,8,9,10,11,12,13,14]; // 13 رتبة من 2 حتى الإكّة
const RNAME={11:'J',12:'Q',13:'K',14:'A'};
const rankTxt=r=>r===JOKER?'★':(r<=10?toH(r):RNAME[r]);
const cardVal=c=>c.rank===JOKER?50:(c.rank>=10?10:0);
function sortHandPriority(cards){
  const counts={};
  for(const c of cards)counts[c.rank]=(counts[c.rank]||0)+1;
  const tier=c=>c.rank===JOKER?0:(counts[c.rank]>=2?1:2); // 0=جوكر (أولوية مطلقة)، 1=رتبة مكررة، 2=فريدة
  return [...cards].sort((a,b)=>{
    const ta=tier(a),tb=tier(b);
    if(ta!==tb)return ta-tb; // المجموعة الأعلى أولوية أولاً بصرف النظر عن قيمة الرتبة
    return b.rank-a.rank;    // ضمن نفس المجموعة: تنازلي بالرتبة كالمعتاد
  });
}
const rankAr=r=>r===JOKER?'الجوكر':(r===14?'الإكّة':r===13?'الشايب':r===12?'البنت':r===11?'الولد':toH(r));
const sleep=ms=>new Promise(r=>G.timers.push(setTimeout(r,ms)));
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};

/* ================= الأصوات (مولّدة — بلا ملفات) ================= */
let AC=null, muted=false;
// V401 IOS AUDIO: common lifecycle, bounded recovery, no stale effect backlog.
const UI_AUDIO={generation:0,paused:false,gestured:false,batch:0,activeBatch:0,latestFx:0,sources:new Set(),resuming:new WeakMap(),probes:new WeakMap(),stalled:new WeakMap()};
function uiAudioBlocked(){return muted||UI_AUDIO.paused||document.hidden;}
function uiResumeAudioContext(context,gesture=false){
  if(!context||uiAudioBlocked()||context.state==='closed')return Promise.resolve(false);
  if(context.state==='running')return Promise.resolve(true);
  const existing=UI_AUDIO.resuming.get(context);if(existing&&!gesture)return existing;
  let resume;try{resume=context.resume();}catch(_){return Promise.resolve(false);}
  let timer;
  const task=Promise.race([Promise.resolve(resume).then(()=>context.state==='running',()=>false),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),600);})])
    .finally(()=>{clearTimeout(timer);if(UI_AUDIO.resuming.get(context)===task)UI_AUDIO.resuming.delete(context);});
  UI_AUDIO.resuming.set(context,task);return task;
}
function uiTrackAudioSource(source,nodes=[]){
  const entry={source,nodes};UI_AUDIO.sources.add(entry);
  source.onended=()=>{UI_AUDIO.sources.delete(entry);for(const node of [source,...nodes])try{node.disconnect();}catch(_){}};
  return source;
}
function uiCancelAudioEffects(){
  UI_AUDIO.generation++;UI_AUDIO.latestFx=++UI_AUDIO.batch;
  for(const entry of UI_AUDIO.sources){try{entry.source.stop();}catch(_){}for(const node of [entry.source,...entry.nodes])try{node.disconnect();}catch(_){}}
  UI_AUDIO.sources.clear();window.GameSoundManager?.stopAll();
}
function uiPlayFreshEffect(context,play){
  if(!context||uiAudioBlocked())return;
  const generation=UI_AUDIO.generation,at=Date.now(),batch=UI_AUDIO.activeBatch||++UI_AUDIO.batch;
  UI_AUDIO.latestFx=batch;
  if(context.state==='running'){try{play();}catch(_){}return;}
  uiResumeAudioContext(context).then(ok=>{
    if(ok&&!uiAudioBlocked()&&context===AC&&generation===UI_AUDIO.generation&&batch===UI_AUDIO.latestFx&&Date.now()-at<=300){try{play();}catch(_){}}
  });
}
function uiAudioNeedsReplacement(context,gesture=false){
  if(!context||context.state==='closed')return true;
  const stalledAt=UI_AUDIO.stalled.get(context);
  if(stalledAt===undefined)return false;
  if(context.currentTime>stalledAt+0.005){UI_AUDIO.stalled.delete(context);return false;}
  return gesture;
}
function uiRetireAudioContext(context){try{Promise.resolve(context?.close()).catch(()=>{});}catch(_){}}
function ac(gesture=false){
  try{
    if(uiAudioBlocked()||!UI_AUDIO.gestured)return null;
    if(uiAudioNeedsReplacement(AC,gesture)){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;uiCancelAudioEffects();uiRetireAudioContext(AC);AC=new C();}
    uiResumeAudioContext(AC,gesture);return AC;
  }catch(_){return null;}
}
function tone(f0,f1,dur,type,vol,when){
  const a=ac();if(!a)return;
  uiPlayFreshEffect(a,()=>{
    const t=a.currentTime+(when||0),o=a.createOscillator(),g=a.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f0,t);
    if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||0.12,t+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g).connect(a.destination);uiTrackAudioSource(o,[g]);o.start(t);o.stop(t+dur+0.02);
  });
}
function swish(dur,freq,vol,when){
  const a=ac();if(!a)return;
  uiPlayFreshEffect(a,()=>{
    const t=a.currentTime+(when||0),n=Math.floor(a.sampleRate*dur),buf=a.createBuffer(1,n,a.sampleRate),d=buf.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const src=a.createBufferSource();src.buffer=buf;
    const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=freq||1400;f.Q.value=0.8;
    const g=a.createGain();g.gain.value=vol||0.22;
    src.connect(f).connect(g).connect(a.destination);uiTrackAudioSource(src,[f,g]);src.start(t);
  });
}

const SFX={
  tick(){tone(1750,1750,0.035,'square',0.06)},                       // اختيار ورقة
  throw(){swish(0.09,900,0.2);tone(240,180,0.06,'sine',0.08,0.02)},  // رمي بالميدان
  eat(){swish(0.08,1600,0.22);swish(0.1,1100,0.2,0.07);tone(520,760,0.09,'triangle',0.1,0.05)}, // أكلة
  steal(){swish(0.07,2000,0.2);tone(880,520,0.12,'triangle',0.1,0.04)}, // سرقة
  draw(n){const k=Math.min(n||1,7);for(let i=0;i<k;i++)swish(0.05,1800,0.14,i*0.055)}, // سحب من الرزمة
  settleSweep(){swish(0.16,1400,0.24);swish(0.20,900,0.20,0.10);swish(0.24,600,0.14,0.22)}, // NEW CODE — كشط ورق ممتد يرافق طيران أوراق الأكلة واستقرارها عند الفائز (٣ حفيفات متتالية تنخفض)
  waqfOpen(){tone(300,720,0.22,'sawtooth',0.09);tone(300,720,0.22,'square',0.04,0.02)}, // فتح النافذة
  bid(){tone(950,950,0.06,'square',0.1);tone(1350,1350,0.08,'square',0.1,0.07)},        // «وقّف!»
  turnWarning(){tone(880,880,0.075,'triangle',0.028)},              // تحذير أخف لآخر خمس ثوانٍ من الدور
  tickdown(){tone(1200,1200,0.05,'square',0.07)},                    // آخر ثوانٍ العدّ
  settle(){tone(660,660,0.09,'triangle',0.1);tone(880,880,0.12,'triangle',0.1,0.09)},   // استقرار الأكلة
  win(){[523,659,784,1047].forEach((f,i)=>tone(f,f,0.16,'triangle',0.12,i*0.13))},      // فوز
  lose(){tone(392,392,0.2,'triangle',0.1);tone(311,311,0.3,'triangle',0.1,0.2)}         // خسارة
};

// Group a multi-part effect; a newer pending effect supersedes an older one.
for(const key of Object.keys(SFX)){const play=SFX[key];SFX[key]=function(...args){const previous=UI_AUDIO.activeBatch;UI_AUDIO.activeBatch=++UI_AUDIO.batch;try{return play.apply(this,args);}finally{UI_AUDIO.activeBatch=previous;}};}

/* ================= أصوات المقاطع الحقيقية (دردشة اللاعبين + مؤثرات) ================= */
const VOICE_FILES={
  janb:'sfx/janb-warak.wav',        // جنب وراك
  matakhoz:'sfx/ma-takhoza.wav',    // ما تاخذها وأنا موجود
  sar3:'sfx/sar3.wav',              // سرّع اللعب يا غالي
  dahek:'sfx/dahek.wav',            // ضحك
  salam:'sfx/salam.wav',            // السلام عليكم
  alaykum:'sfx/alaykum-salam.wav',  // NEW CODE — وعليكم السلام (ردّاً على السابقة)
  bayyad:'sfx/bayyad-el-thib.wav',  // NEW CODE — بيّض الله وجهك يا الذيب
  atahadak:'sfx/atahadak-takhoz-ha.wav', // NEW CODE — أتحداك تاخذها
  sahsah:'sfx/sahsah-yakhoy.wav',   // NEW CODE — صحصح يا خوي
  waqfTaunt:'sfx/waqf-taunt.wav',   // وقّف! هالأكلة ما تروح عليّ
  joker:'sfx/joker.wav',            // إذا أحد أكل أو زايد بالجوكر
  eatSound:'sfx/bigmac.wav',        // NEW CODE — صوت "كسب الورقة" — يتأخر ليتزامن مع وصول الورقة فعلياً (الأكل العادي من الميدان بس)
  dragSound:'sfx/drag.ogg',         // NEW CODE — صوت حقيقي: بداية سحب الورقة (ميزة السحب والإفلات)
  throwSound:'sfx/throw.wav',       // NEW CODE — صوت حقيقي: رمي ورقة بالميدان بلا تطابق (يستبدل SFX.throw الاصطناعي)
  dropSound:'sfx/slap.wav',         // NEW CODE — صوت فوري: المزايدة + إنزال ورقة بالميدان + أكل كومة أحد
};
// ===== NEW CODE — مدير الصوتيات الاحترافي (Web Audio API) — يستبدل drop/eat بالكامل، مصدره سامي =====
// يسمح بتراكب الأصوات (BufferSource جديد كل استدعاء) بدل ما يقطع صوت سابق لم ينتهِ — مهم بالأونلاين لحدثين متقاربين.
// tick/fastTick معرَّفة بالبنية لمستقبل ميزة عداد صوتي، بس غير مفعَّلة الآن (لا ملفات، لا استدعاء) حتى تأكيد سامي.
// Capacitor iOS serves bundled media with URLResponse: status 0 can carry valid bytes.
// Limit this exception to readable media in this app's own local asset directory.
async function uiAudioResponseBytes(response,src){
  let bundled=false;
  if(response.status===0&&(response.type==='basic'||response.type==='default')&&!response.redirected){
    try{
      const cap=window.Capacitor,base=new URL(location.href),requested=new URL(src,base);
      const received=response.url?new URL(response.url,base):requested;
      bundled=cap?.isNativePlatform?.()===true&&cap?.getPlatform?.()==='ios'&&base.protocol==='capacitor:'&&
        requested.protocol===base.protocol&&requested.host===base.host&&requested.pathname.startsWith('/sfx/')&&
        received.protocol===base.protocol&&received.host===base.host&&received.pathname===requested.pathname;
    }catch(_){}
  }
  if(!response.ok&&!bundled)throw Error('audio missing');
  const bytes=await response.arrayBuffer();
  if(!bytes||!bytes.byteLength)throw Error('audio empty');
  return bytes;
}

class SoundManager {
  constructor(){
    this.ctx=null;this.buffers={};this.sounds={drop1:'sfx/drop1.wav',drop2:'sfx/drop2.wav',arrive:'sfx/arrive.wav',joker:'sfx/joker.wav',deckSingle:'sfx/deck-fast-single-v447.wav',deckRefill:'sfx/deck-fast-refill-v447.wav',deckDeal:'sfx/deck-fast-deal-v447.wav'};
    for(let rank=2;rank<=14;rank++){
      this.sounds['rank'+rank]='sfx/rank-calls/'+rank+'.mp3?v=471';
    }
    this._dropToggle=0;this.activeSources=[];this.timerInterval=null;this._loading={};this._retryAfter={};this._generation=0;this._requests={};this._captureUntil=0;
  }
  init(gesture=false){
    if(uiAudioBlocked()||!UI_AUDIO.gestured)return Promise.resolve();
    const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return Promise.resolve();
    try{if(uiAudioNeedsReplacement(this.ctx,gesture)){this.stopAll();uiRetireAudioContext(this.ctx);this.ctx=new Context();this._loading={};}}
    catch(_){return Promise.resolve();}
    // Invoke resume synchronously while still inside a trusted gesture.
    uiResumeAudioContext(this.ctx,gesture);
    return Promise.all(Object.keys(this.sounds).map(key=>this._load(key)));
  }
  _load(key){
    if(this.buffers[key])return Promise.resolve(this.buffers[key]);
    if(this._loading[key])return this._loading[key];
    if(!this.ctx||!this.sounds[key]||Date.now()<(this._retryAfter[key]||0))return Promise.resolve(null);
    const context=this.ctx;
    const task=Promise.resolve().then(async()=>{
      try{
        const response=await fetch(this.sounds[key]);
        const decoded=await context.decodeAudioData(await uiAudioResponseBytes(response,this.sounds[key]));
        if(this.ctx!==context)return null;
        this.buffers[key]=decoded;delete this._retryAfter[key];return decoded;
      }catch(_){this._retryAfter[key]=Date.now()+1000;return null;}
      finally{if(this._loading[key]===task)delete this._loading[key];}
    });this._loading[key]=task;return task;
  }
  _playSound(bufferKey,options={}){
    if(uiAudioBlocked()||!UI_AUDIO.gestured)return null;
    if(!this.ctx||this.ctx.state==='closed')this.init();
    const context=this.ctx;if(!context)return null;
    const generation=this._generation,epoch=UI_AUDIO.generation,at=Date.now(),channel=options.channel||(bufferKey.startsWith('deck')?'deck':bufferKey==='joker'?'joker':bufferKey==='arrive'?'arrive':'action');
    const request=this._requests[channel]=(this._requests[channel]||0)+1;
    if(options.capture){
      const seconds=this.buffers[bufferKey]?.duration;
      this._captureUntil=Math.max(this._captureUntil,Date.now()+(Number.isFinite(seconds)?seconds*1000/(options.randomPitch ? .9 : 1):200)+24);
    }
    const start=()=>{
      if(uiAudioBlocked()||this.ctx!==context||context.state!=='running'||!this.buffers[bufferKey]||generation!==this._generation||epoch!==UI_AUDIO.generation||Date.now()-at>(options.maxAge||600)||options.isCurrent&&!options.isCurrent())return null;
      // A two/three-card refill is one fresh request with distinct scheduled paper sounds.
      const repeat=Math.max(1,Math.min(3,Math.trunc(options.repeat)||1)),when=context.currentTime;
      let first=null;
      for(let i=0;i<repeat;i++){
        const source=context.createBufferSource();source.buffer=this.buffers[bufferKey];
        if(options.randomPitch)source.playbackRate.value=0.9+Math.random()*0.2;
        else if(options.playbackRate)source.playbackRate.value=options.playbackRate;
        if(options.loop)source.loop=true;
        source.connect(context.destination);this.activeSources.push(source);
        if(options.capture&&Number.isFinite(source.buffer.duration))this._captureUntil=Math.max(this._captureUntil,Date.now()+source.buffer.duration*1000/source.playbackRate.value+24);
        source.onended=()=>{this.activeSources=this.activeSources.filter(s=>s!==source);try{source.disconnect();}catch(_){}};
        try{source.start(repeat>1?when+i*.110:0);options.onStart?.(source);if(!first)first=source;}catch(_){source.onended();}
      }
      return first;
    };
    if(context.state==='running'&&this.buffers[bufferKey])return start();
    if(options.loop)return null;
    // Keep only the newest pending action/arrival; never burst old actions on resume.
    Promise.all([uiResumeAudioContext(context),this._load(bufferKey)]).then(([ok])=>{if(ok&&this._requests[channel]===request)start();});
    return null;
  }
  stopAll(){
    this.rankSource=null;this._generation++;this._requests={};this._captureUntil=0;this.stopTimerTick();
    for(const source of this.activeSources){try{source.stop();}catch(_){}try{source.disconnect();}catch(_){}}
    this.activeSources=[];
  }
  playActionSound(options={}){const key=this._dropToggle===0?'drop1':'drop2';this._dropToggle=1-this._dropToggle;return this._playSound(key,{randomPitch:true,capture:options.capture===true,maxAge:options.capture?200:600});}
  playRankCall(rank){
    if(!Number.isInteger(rank)||rank<2||rank>14)return;
    this._playSound('rank'+rank,{channel:'rank',maxAge:500,onStart:source=>{
      if(this.rankSource){try{this.rankSource.stop();}catch(_){}}
      this.rankSource=source;
      const ended=source.onended;
      source.onended=()=>{
        ended();
        if(this.rankSource!==source)return;
        this.rankSource=null;
      };
    }});
  }
  playCardArrive(){return this._playSound('arrive',{randomPitch:false,capture:true,maxAge:200});}
  captureSoundDelay(){return Math.max(0,this._captureUntil-Date.now());}
  playDeckSound(kind,options={}){
    const count=Math.max(1,Math.trunc(options.count)||1),repeat=kind==='refill'&&count<=3?count:1;
    const key=kind==='deal'?'deckDeal':kind==='refill'&&count>3?'deckRefill':'deckSingle';
    return this._playSound(key,{randomPitch:false,maxAge:200,repeat,isCurrent:options.isCurrent,onStart:options.onStart});
  }
  startTimerTick(isUrgent=false){
    this.stopTimerTick();const key=isUrgent&&this.buffers.fastTick?'fastTick':'tick';
    this.currentTimerSource=this._playSound(key,{loop:true});
    if(!this.currentTimerSource)this.timerInterval=setInterval(()=>this._playSound(key),isUrgent?500:1000);
  }
  stopTimerTick(){if(this.currentTimerSource){try{this.currentTimerSource.stop();}catch(_){}this.currentTimerSource=null;}if(this.timerInterval){clearInterval(this.timerInterval);this.timerInterval=null;}}
}
window.GameSoundManager=new SoundManager();


const _voiceCache={};
const _voicePlayback=new Map(),_voiceEvents=new Map();
// NEW CODE — فتح نظام الصوت عند أول لمسة حقيقية للصفحة. المتصفح يمنع أي صوت برمجي غير مرتبط
// مباشرة بلمسة المستخدم بنفس اللحظة — وأحداث لاعبين آخرين (سرقة، استقرار مزايدة) تصل عبر الشبكة
// بلا أي لمسة من هذا المستخدم بالذات، فيُمنع صوتها بصمت. تشغيل صامت خفيف مرة واحدة يفتح الصوت لبقية الجلسة كاملة.
let _audioUnlocked=false;
function uiAudioClockProbe(context){
  if(!context||context.state!=='running'||uiAudioBlocked())return;
  const generation=UI_AUDIO.generation;if(UI_AUDIO.probes.get(context)===generation)return;UI_AUDIO.probes.set(context,generation);
  const started=context.currentTime;
  setTimeout(()=>{
    if(uiAudioBlocked()||generation!==UI_AUDIO.generation||context.state!=='running'||context.currentTime>started+0.005)return;
    // WebKit can report running while the audio clock is stopped after an interruption.
    // One recovery attempt, then mark only a persistently frozen clock for a
    // replacement on the next trusted gesture. Healthy contexts stay intact.
    const mark=()=>{if(!uiAudioBlocked()&&generation===UI_AUDIO.generation&&context.currentTime<=started+0.005)UI_AUDIO.stalled.set(context,context.currentTime);};
    let suspend;
    try{suspend=context.suspend();}catch(_){mark();return;}
    let timeout;
    Promise.race([Promise.resolve(suspend).then(()=>true,()=>false),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),600);})]).then(ok=>{
      clearTimeout(timeout);
      if(uiAudioBlocked()||generation!==UI_AUDIO.generation)return;
      if(!ok){mark();return;}
      uiResumeAudioContext(context).then(()=>{setTimeout(mark,250);});
    });
  },250);
}
function unlockAudioOnce(event){
  if(event&&event.isTrusted===false)return;
  if(event?.type==='keydown'&&(event.repeat||event.metaKey||event.ctrlKey||event.altKey))return;
  if(document.hidden)return;
  UI_AUDIO.paused=false;
  UI_AUDIO.gestured=true;
  if(muted)return;
  try{const context=ac(true);_audioUnlocked=context?.state==='running';}catch(_){}
  try{GameSoundManager.init(true);}catch(_){}
  // Keep the existing HTMLAudio quick-phrase path. Prime only until it succeeds.
  if(!unlockAudioOnce.mediaReady&&!unlockAudioOnce.mediaPending){
    try{const a=new Audio(GameSoundManager.sounds.drop1);a.volume=0;unlockAudioOnce.mediaPending=true;
      let timer;const play=Promise.resolve(a.play()).then(()=>{unlockAudioOnce.mediaReady=true;a.pause();a.currentTime=0;},()=>{});
      Promise.race([play,new Promise(resolve=>{timer=setTimeout(resolve,600);})]).finally(()=>{clearTimeout(timer);unlockAudioOnce.mediaPending=false;});
    }catch(_){unlockAudioOnce.mediaPending=false;}
  }
}
function uiAudioPause(){
  UI_AUDIO.paused=true;uiCancelAudioEffects();
  uiStopVoices();
}
function uiAudioForeground(){
  if(document.hidden)return;UI_AUDIO.paused=false;uiCancelAudioEffects();
  if(!UI_AUDIO.gestured||muted)return;
  for(const context of [AC,GameSoundManager.ctx]){uiResumeAudioContext(context).then(ok=>{if(ok)uiAudioClockProbe(context);});}
}
['pointerdown','touchend','click','keydown'].forEach(ev=>document.addEventListener(ev,unlockAudioOnce,{capture:true,passive:true}));
document.addEventListener('visibilitychange',()=>document.hidden?uiAudioPause():uiAudioForeground());
document.addEventListener('pause',uiAudioPause);document.addEventListener('resume',uiAudioForeground);
window.addEventListener('pagehide',uiAudioPause);window.addEventListener('pageshow',uiAudioForeground);

// NEW CODE — صوت "كسب الأكلة" يتأخر 320ms ليتزامن مع نهاية أنيميشن طيران الورقة فعلياً (مدة ghost.animate الحقيقية بـrenderScatterField)، بدل ما ينطلق فوراً مع بداية الحركة
function uiStopVoices(){
  for(const state of _voicePlayback.values()){state.current=null;state.pending=[];}
  for(const a of Object.values(_voiceCache))try{a.onended=null;a.onerror=null;a.pause();a.currentTime=0;}catch(_){}
}
let uiJokerSequence=0,uiJokerSource=null;
function uiStopJoker(){uiJokerSequence++;if(uiJokerSource){try{uiJokerSource.stop();}catch(_){}uiJokerSource=null;}}
function uiPlayJoker(isCurrent=()=>true){
  uiStopJoker();const sequence=uiJokerSequence;
  return GameSoundManager._playSound('joker',{maxAge:450,isCurrent:()=>sequence===uiJokerSequence&&isCurrent(),onStart:source=>{uiJokerSource=source;}});
}
function playVoice(key,{eventId}={}){
  if(key==='joker')return uiPlayJoker();
  if(!VOICE_FILES[key])return;
  // Identify deliveries, never phrase text: two distinct sends may use the same clip.
  if(eventId!=null){
    const id=key+'|'+String(eventId);if(_voiceEvents.has(id))return;
    _voiceEvents.set(id,true);if(_voiceEvents.size>512)_voiceEvents.delete(_voiceEvents.keys().next().value);
  }
  if(uiAudioBlocked())return;
  let state=_voicePlayback.get(key);
  if(!state){state={current:null,pending:[]};_voicePlayback.set(key,state);}
  const request={at:Date.now()};state.pending.push(request);
  if(state.pending.length>8)state.pending.shift();
  const next=()=>{
    if(state.current||!state.pending.length)return;
    if(uiAudioBlocked()){state.pending=[];return;}
    state.pending=state.pending.filter(item=>Date.now()-item.at<=8000);
    if(!state.pending.length)return;
    const current=state.current=state.pending.shift();
    const finish=()=>{if(state.current!==current)return;state.current=null;next();};
    try{
      let a=_voiceCache[key];
      if(!a){a=new Audio(VOICE_FILES[key]);a.volume=0.85;_voiceCache[key]=a;}
      a.onended=finish;a.onerror=finish;a.currentTime=0;
      Promise.resolve(a.play()).catch(finish);
    }catch(_){finish();}
  };
  // A busy clip finishes naturally before the next distinct send; no retry timer.
  next();
}

// عبارات الدردشة السريعة المتاحة للاعب — كل عبارة نص + مقطع صوتي
const QUICK_PHRASES=[
  {id:'salam',     t:'السلام عليكم!',           v:'salam'},
  {id:'alaykum',   t:'وعليكم السلام!',           v:'alaykum'}, // NEW CODE — يلي "السلام عليكم" مباشرة كما طلبت
  {id:'janb',      t:'جنب وراك!',              v:'janb'},
  {id:'matakhoz',  t:'ما تاخذها وأنا موجود!',   v:'matakhoz'},
  {id:'sar3',      t:'سرّع اللعب يا غالي!',      v:'sar3'},
  {id:'bayyad',    t:'بيّض الله وجهك يا الذيب!', v:'bayyad'}, // NEW CODE
  {id:'atahadak',  t:'أتحداك تاخذها!',           v:'atahadak'}, // NEW CODE
  {id:'sahsah',    t:'صحصح يا خوي!',             v:'sahsah'}, // NEW CODE
  {id:'dahek',     t:'😂😂😂',                    v:'dahek'},
];
// يبني لوحة عبارات الدردشة السريعة داخل حاوية معيّنة
function buildChatPanel(panelId, onSend){
  const p=$('#'+panelId); if(!p)return;
  p.innerHTML='';
  for(const ph of QUICK_PHRASES){
    const b=document.createElement('button');
    b.className='qpBtn'; b.textContent=ph.t;
    b.onclick=()=>onSend(ph);
    p.appendChild(b);
  }
}
// يعرض فقاعة كلام مؤقتة فوق أفاتار اللاعب ويشغّل الصوت المرافق
function sendQuickPhrase(ph, bubbleId, panelId){
  if(bubbleId==='oChatBubble'&&!uiOnlineCanPlay())return;
  if(bubbleId==='oChatBubble'&&window.MajabeedSessionChat?.maySendMajabeed()===false)return;
  playVoice(ph.v);
  const bub=$('#'+bubbleId);
  if(bub){
    bub.textContent=ph.t; bub.classList.remove('hidden');
    clearTimeout(bub._t); bub._t=setTimeout(()=>bub.classList.add('hidden'),4000); // FIX — 4 ثوانٍ بدل 2.6 كما طُلب
  }
  if(bubbleId==='oChatBubble')appendChatHistory({name:localStorage.getItem('wb-name')||'أنت', avatar:myAvatar(), text:ph.t, me:true}); // FIX — أي رسالة تظهر بسجل الصندوق أيضاً، اختصاراً كانت أو نصاً حراً
  $('#'+panelId).classList.add('hidden');
  if(ONL.active&&ONL.ws&&ONL.ws.readyState===1)oSend({type:'chat',phraseId:ph.v});
}
function toggleChatPanel(panelId){ if(panelId==='oChatPanel'&&(!uiOnlineCanPlay()||ONL.cup))return;$('#'+panelId).classList.toggle('hidden'); }
// NEW CODE — إغلاق تلقائي لصندوقي المحادثة معاً (الفردي والأونلاين، أيهما مفتوح فعلاً). دالة مساعدة واحدة
// تُستدعى من ٤ مواضع: فتح نافذة وقّف (الفردي والأونلاين)، وتحديد ورقة بدور عادي (الفردي والأونلاين) —
// تحل تعارض z-index بين الكروت المضيئة (.waqfPlayable ٢٠٠، .sel ٩٩) وصندوق المحادثة (٦٠) بلا لمس أي منهما.
function closeChatPanels(){
  $('#chatPanel').classList.add('hidden');
  $('#oChatPanel').classList.add('hidden');
}
// تأثير بصري عند الأكل: نقاط طائرة + توهج حلقي في مركز الميدان (لكل الأطوار)
const UI_REDUCED_MOTION=window.matchMedia('(prefers-reduced-motion: reduce)');
function uiCardMotion(el,frames,options,removeAfter){
  const cleanup=()=>{if(removeAfter)el.remove()};
  if(UI_REDUCED_MOTION.matches||document.hidden||typeof el.animate!=='function'){cleanup();return null}
  try{
    const animation=el.animate(frames,options);
    animation.onfinish=cleanup;
    animation.oncancel=cleanup;
    if(removeAfter)setTimeout(cleanup,(options.delay||0)+(options.duration||400)+150);
    return animation;
  }catch(_){cleanup();return null}
}
function uiSoundButtons(){
  if(muted)window.MajabeedTicket?.stopSound();
  if(muted){uiCancelAudioEffects();uiStopVoices();}
  for(const id of ['sndBtn','oSnd']){
    const el=document.getElementById(id);if(!el)continue;
    el.innerHTML='<svg class="uiIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4V4Z"/>'+(muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')+'</svg>';
    el.setAttribute('aria-label',muted?'تشغيل الصوت':'كتم الصوت');
    el.setAttribute('aria-pressed',String(!muted));
  }
}
const UI_HAND_IDS=new WeakMap();
function uiPresentHand(hand){
  if(!hand)return;
  const previous=UI_HAND_IDS.get(hand);
  const cards=[...hand.querySelectorAll(':scope > .card[data-id]')];
  let entering=0;
  cards.forEach(el=>{
    el.setAttribute('role','button');
    el.setAttribute('aria-pressed',String(el.classList.contains('sel')));
    const disabled=el.classList.contains('dimmed-card');
    el.setAttribute('aria-disabled',String(disabled));el.tabIndex=disabled?-1:0;
    if(previous&&previous.has(el.dataset.id)||el.classList.contains('sel')||el.classList.contains('waqfPlayable'))return;
    const animation=uiCardMotion(el,[
      {opacity:0,transform:'translate(36px,-90px) rotate(12deg) scale(.78)'},
      {opacity:1,transform:'translate(5px,-10px) rotate(2deg) scale(1.015)',offset:.76},
      {opacity:1,transform:'translate(0,0) rotate(0deg) scale(1)'}
    ],{duration:360,delay:Math.min(entering++*32,224),easing:'cubic-bezier(.2,.7,.25,1)',fill:'backwards'});
    if(animation)el.addEventListener('pointerdown',()=>animation.cancel(),{once:true});
  });
  UI_HAND_IDS.set(hand,new Set(cards.map(el=>el.dataset.id)));
}
function showEatFx(fieldSelId,points){
  const fld=$(fieldSelId);if(!fld||document.hidden)return;
  // A sibling layer survives the next field redraw and never intercepts a card.
  const host=fld.parentElement||fld;
  let layer=host.querySelector(':scope > .uiEatLayer');
  if(!layer){layer=document.createElement('div');layer.className='uiEatLayer';layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:310';host.appendChild(layer)}
  layer.replaceChildren();
  const pts=document.createElement('div');pts.className='eatFxPts';pts.textContent='+'+toH(points)+' نقطة';
  layer.appendChild(pts);
  if(!UI_REDUCED_MOTION.matches){const ring=document.createElement('div');ring.className='eatFxRing';layer.appendChild(ring)}
  setTimeout(()=>layer.replaceChildren(),950);
}
buildChatPanel('chatPanel', ph=>sendQuickPhrase(ph,'chatBubble','chatPanel'));
buildChatPanel('oChatQuickTab', ph=>sendQuickPhrase(ph,'oChatBubble','oChatPanel')); // FIX — الحاوية المستهدفة صارت التبويب تحديداً، لا الصندوق كاملاً
// FIX — تبديل تبويبي صندوق الدردشة (محادثة حرة / اختصارات)
document.querySelectorAll('.oChatTab').forEach(tb=>{ // FIX
  tb.onclick=()=>{ // FIX
    document.querySelectorAll('.oChatTab').forEach(x=>x.classList.remove('on')); tb.classList.add('on'); // FIX
    $('#oChatFreeTab').classList.toggle('hidden',tb.dataset.oct!=='free'); // FIX
    $('#oChatQuickTab').classList.toggle('hidden',tb.dataset.oct!=='quick'); // FIX
  }; // FIX
}); // FIX
// FIX — إرسال نص حر: زر الإرسال أو مفتاح Enter — متاحة فقط بالجلسات الودية (يتحقق السيرفر نفسه أيضاً، هذا فقط لتجربة استخدام أوضح)
function sendFreeChatText(){ // FIX
  if(!uiOnlineCanPlay())return;
  if(window.MajabeedSessionChat?.maySendMajabeed()===false)return;
  const inp=$('#oChatInput'); const text=(inp.value||'').trim(); if(!text)return;
  if(!window.MajabeedContentFilter.allow(text,'chat',toast2))return; // FIX
  if(!(ONL.active&&ONL.ws&&ONL.ws.readyState===1)){ toast2('الدردشة متاحة أونلاين فقط'); return; } // FIX
  oSend({type:'chat',text}); // FIX
  const bub=$('#oChatBubble'); // FIX — نفس فقاعتي الشخصية اللي تستخدمها الاختصارات الجاهزة بالضبط
  if(bub){ SFX.tick(); bub.textContent=text; bub.classList.remove('hidden'); clearTimeout(bub._t); bub._t=setTimeout(()=>bub.classList.add('hidden'),4000); } // FIX — صوت نقرة عند ظهور الفقاعة
  appendChatHistory({name:localStorage.getItem('wb-name')||'أنت', avatar:myAvatar(), text, me:true}); // FIX — عرض متفائل فوري لصاحب الرسالة، بلا انتظار البث الراجع (لا تكلفة هنا تستدعي انتظار تأكيد كالتفاعلات)
  inp.value=''; // FIX
  $('#oChatPanel').classList.add('hidden'); // FIX — إغلاق الصندوق بعد الإرسال، نفس سلوك الاختصارات الجاهزة بالضبط
} // FIX
$('#oChatSendBtn').onclick=sendFreeChatText; // FIX
$('#oChatInput').onkeydown=(e)=>{ if(e.key==='Enter')sendFreeChatText(); }; // FIX
// FIX — يضيف سطراً لسجل صندوق الدردشة (لا الفقاعة المؤقتة فوق المقعد — تلك منفصلة، تُدار بمكان آخر)
// FIX — إضافة ميزة الإبلاغ عن رسالة: يسجّل بلاغاً فعلياً بفايرستور (مجموعة chat_reports)، يشمل النص
// والمُرسِل والمُبلِّغ ووقت البلاغ — كتابة عميل مباشرة، مقبولة أمنياً هنا لأنها إضافة بلاغ فقط، لا صلاحية حساسة
// FIX — الإصلاح الجذري: كانت هذي الدالة تكتب لمجموعة chat_reports جديدة بلا أي قاعدة أمان فايرستور مضبوطة
// لها، فتُرفَض كل محاولة كتابة صامتاً (خطأ صلاحيات يُمسَك بـcatch، يظهر "تعذّر الإبلاغ" دائماً). الحل: إعادة
// استخدام WBMsg.sendReport الموجودة أصلاً (تكتب لمجموعة reports، ولها قواعد أمان صحيحة فعلاً ومُختبَرة —
// نفس الآلية المستخدمة بإبلاغ الشات العام) بدل اختراع مجموعة منفصلة — يخالف DRY وسبب العطل معاً بضربة واحدة
// Capture the authenticated table identity when receiving the message; never infer it from a name or a runtime pid.
function uiChatReportIdentity(fromPid){
  const uid=ONL.view?.uids?.[fromPid];
  return Object.freeze({uid:typeof uid==='string'&&uid.length>0&&uid.length<=128&&![...uid].some(c=>c==='/'||c.charCodeAt(0)<32||c.charCodeAt(0)===127)?uid:null,
    pid:typeof fromPid==='string'?fromPid.slice(0,128):null,room:typeof ONL.room==='string'?ONL.room.slice(0,160):null,
    reporterUid:FB.user?.uid||null});
}
async function reportChatMessage(fromPid,fromName,text,identity){
  if(!identity?.reporterUid||FB.user?.uid!==identity.reporterUid){toast2('تغيّر الحساب؛ افتح المحادثة من جديد');return;}
  if(!confirm('تبلغ عن هذي الرسالة؟'))return;
  if(FB.user?.uid!==identity.reporterUid)return;
  const ok=await WBMsg.sendReport('message',{reportedUid:identity.uid,reportedPid:identity.pid,room:identity.room,
    reportedName:fromName||'لاعب',messageText:String(text||'').slice(0,300)});
  toast2(ok?'تم إرسال البلاغ، شكراً 🙏':'تعذّر إرسال البلاغ');
}
function appendChatHistory({name,avatar,text,me,fromPid,reportIdentity}){ // Identity is captured from the server view at receipt.
  const hist=$('#oChatHistory'); if(!hist)return; // FIX
  const empty=$('#oChatEmpty'); if(empty)empty.remove(); // FIX
  const row=document.createElement('div'); row.className='oChatMsgRow'; // FIX
  const avaWrap=document.createElement('div'); avaWrap.className='oChatMsgAva'; avaWrap.innerHTML=avatarHTML(avatar,22); // FIX
  const body=document.createElement('div'); body.className='oChatMsgBody'; body.style.cssText='flex:1;min-width:0;display:flex;align-items:flex-start;gap:5px'; // FIX
  const textWrap=document.createElement('div'); textWrap.style.cssText='flex:1;min-width:0'; // FIX
  textWrap.innerHTML=`<div class="oChatMsgName">${esc(name||'لاعب')}${me?' (أنت)':''}</div><span class="oChatMsgText">${esc(text)}</span>`; // FIX
  body.appendChild(textWrap); // FIX
  if(!me){ // FIX — لا يمكن الإبلاغ عن رسالتك أنت
    const reportBtn=document.createElement('button'); // FIX
    reportBtn.textContent='🚩'; reportBtn.title='إبلاغ'; // FIX
    reportBtn.style.cssText='flex:none;background:none;border:0;font-size:11px;opacity:.45;cursor:pointer;padding:2px 4px'; // FIX
    reportBtn.onclick=()=>reportChatMessage(fromPid,name,text,reportIdentity); // FIX
    body.appendChild(reportBtn); // FIX
  } // FIX
  row.appendChild(avaWrap); row.appendChild(body); hist.appendChild(row); // FIX
  hist.scrollTop=hist.scrollHeight; // FIX — التمرير التلقائي لآخر رسالة
} // FIX
document.getElementById('chatBtn').onclick=()=>toggleChatPanel('chatPanel');
document.getElementById('oChatBtn').onclick=()=>toggleChatPanel('oChatPanel');
document.getElementById('oReactBtn').onclick=()=>openReactionsPanel();
document.addEventListener('click',e=>{
  if(!e.target.closest('#chatWrap'))$('#chatPanel').classList.add('hidden');
  if(!e.target.closest('#oChatWrap'))$('#oChatPanel').classList.add('hidden');
});

const PIPS={
  2:[[50,20],[50,80,1]],
  3:[[50,20],[50,50],[50,80,1]],
  4:[[29,20],[71,20],[29,80,1],[71,80,1]],
  5:[[29,20],[71,20],[50,50],[29,80,1],[71,80,1]],
  6:[[29,20],[71,20],[29,50],[71,50],[29,80,1],[71,80,1]],
  7:[[29,20],[71,20],[50,35],[29,50],[71,50],[29,80,1],[71,80,1]],
  8:[[29,20],[71,20],[50,35],[29,50],[71,50],[50,65,1],[29,80,1],[71,80,1]],
  9:[[29,18],[71,18],[29,39],[71,39],[50,50],[29,61,1],[71,61,1],[29,82,1],[71,82,1]],
  10:[[29,18],[71,18],[50,28],[29,39],[71,39],[29,61,1],[71,61,1],[50,72,1],[29,82,1],[71,82,1]],
  14:[[50,50,0,1]]
};
const SUIT_CODE={'♠':'S','♥':'H','♦':'D','♣':'C'};
function cardEl(c,cls){
  const d=document.createElement('div');
  if(c===null){d.className='card back '+(cls||'');d.setAttribute('aria-hidden','true');return d}
  const red=(c.suit==='♥'||c.suit==='♦');
  d.className='card '+(c.rank===JOKER?'jok':(red?'rd':'bk'))+' '+(cls||'');
  d.setAttribute('aria-label',c.rank===JOKER?'جوكر':rankAr(c.rank)+' '+({'♠':'بستوني','♥':'قلوب','♦':'ديناري','♣':'سباتي'}[c.suit]||''));
  d.dataset.id=c.id;d.dataset.rank=c.rank; // NEW CODE — يخدم اكتشاف هدف السحب والإفلات لاحقاً بلا أي تكرار منطق
  const img=c.rank===JOKER?(window.MajabeedJokers?.face(c)||'court_JOKER_v352.png'):`cards/${rankTxt(c.rank)}${SUIT_CODE[c.suit]}.png`;
  d.style.backgroundImage=`url('${img}')`;
  if(c.rank===JOKER&&img!=='court_JOKER_v352.png'){d.classList.add('mjCustomJoker');d.style.setProperty('background-color','transparent','important');d.style.setProperty('border-color','transparent','important');}
  return d;
}

/* ================= الحالة ================= */
let G={timers:[]};
const BOT_NAMES=['سلطان','أبو فهد','نورة','مشعل','راجح','صقر نجد','فهد','خالد','عبدالله','تركي','بندر','ناصر','عبدالعزيز','راكان','نايف','سعد','ماجد','وليد','طلال','ريان','عبدالرحمن','أبو تركي','أبو راكان','سارة','لطيفة','منيرة','هيا','دانة','فيصل','سعود'];
// حُذفت BOT_AVAS (إيموجي بوتات قديمة) — استُبدلت بالكامل بالمجموعة الاحترافية الجديدة AV_NEW
const SEAT_IDS=['','seatR','seatT','seatL']; // 0=أنت أسفل، الدور يسار: 0→1→2→3
const HAND=10; // يد ثابتة تُجدَّد إلى 10 — الموزّع يبدأ بها كاملة (10) والبقية بواحدة أقل (9)

const PER_RANK=32; // 32 نسخة من كل رتبة
const JOKERS=27;   // 27 جوكر
function buildDeck(blocksOverride){
  // New offline games only. Online hands and draw piles remain server-owned.
  return MajabeedDeckCore.buildDeck({blocks:blocksOverride==null?8:blocksOverride,reserveField:true});
}

function newGame(opts){
  G.timers.forEach(clearTimeout); 
  const preparedDeck=buildDeck();
  G={timers:[],opts,phase:'turn',turn:0,lastEater:null,sel:null,busy:false,
     deck:preparedDeck.deck,field:preparedDeck.field,log:'',tierGoal:opts.tierGoal||null};
  applyEquippedTheme();
  G.players=[];
  const humanName=opts.name||'أنت';
  const bots=shuffle(BOT_NAMES.map((n,i)=>({n,a:AV_NEW[i%AV_NEW.length]}))).slice(0,3); // الإصلاح الجوهري: AV_NEW بدل BOT_AVAS القديمة (إيموجي)
  for(let i=0;i<4;i++){
    G.players.push({
      i, isBot:i!==0,
      name:i===0?humanName:bots[i-1].n,
      ava:i===0?myAvatar():bots[i-1].a, // الإصلاح الجوهري: myAvatar() بدل '😎' ثابتة — أفاتار اللاعب الفعلي
      hand:[],pile:[],team:opts.mode==='team'?(i%2):null
    });
  }
  // الموزّع بالقرعة يبدأ بـ13 ويلعب أولاً، والبقية 12
  const dealer=Math.floor(Math.random()*4);
  for(const p of G.players)p.hand=G.deck.splice(0,p.i===dealer?HAND:HAND-1);
  G.turn=dealer;
  show('game'); render();
  toast(dealer===0?'توزيع جديد — أنت الموزّع، تبدأ أنت':`توزيع جديد — الموزّع ${G.players[dealer].name} يبدأ`);
  scheduleTurn();
}

const partnerOf=i=>G.opts.mode==='team'?(i+2)%4:null;
const isOpp=(a,b)=>a!==b&&partnerOf(a)!==b;
const pileTop=p=>p.pile.length?p.pile[p.pile.length-1]:null;
const pilePts=p=>p.pile.reduce((s,c)=>s+cardVal(c),0);
function goalPct(pts,goal){ return goal?Math.max(0,Math.min(100,Math.round(pts/goal*100))):0; } // NEW CODE — نسبة الاقتراب من هدف النقاط، ٠ لو ما فيه هدف
function teamPts(p){ return p.team==null?pilePts(p):G.players.filter(q=>q.team===p.team).reduce((s,q)=>s+pilePts(q),0); } // NEW CODE — بالجماعي: مجموع نقاط الفريق كامل (نفس معادلة انتهاء الجولة)؛ بالفردي: نقطتي لحالي

/* ================= الحركات القانونية ================= */
function matchesField(rank){ // أرقام الميدان التي تطابق ورقة بهذا الرقم
  return G.field.some(f=>f.rank===rank);
}
function canFieldEat(c){return c.rank!==JOKER&&matchesField(c.rank)}
function canEatAnything(pIdx,c){ // تأكل من الميدان أو من كومة خصم مكشوفة
  if(c.rank===JOKER)return G.field.length>0||stealTargets(pIdx,c,false).length>0;
  return matchesField(c.rank)||stealTargets(pIdx,c,false).length>0;
}
function topRunLen(pile){ // طول سلسلة الرتبة المكشوفة أعلى الكومة
  if(!pile.length)return 0;
  const r=pile[pile.length-1].rank;let n=0;
  for(let i=pile.length-1;i>=0&&pile[i].rank===r;i--)n++;
  return n;
}
function topRunCards(pile){ // السلسلة المكشوفة + الجوكرات المدفونة المستخدمة فيها
  if(!pile.length)return[];
  const r=pile[pile.length-1].rank;const out=[];
  for(let i=pile.length-1;i>=0&&(pile[i].rank===r||pile[i].rank===JOKER);i--)out.push(pile[i]);
  return out;
}
function takeTopRun(pile){ // يسحب السلسلة ومعها جوكراتها المدفونة — والمغطّى المختلف يبقى
  const out=[];if(!pile.length)return out;
  const r=pile[pile.length-1].rank;
  while(pile.length&&(pile[pile.length-1].rank===r||pile[pile.length-1].rank===JOKER))out.push(pile.pop());
  return out;
}
function stealTargets(pIdx,card,allowPartner){ // كومات يمكن سرقة مكشوفها بهذه الورقة
  const out=[];
  for(const q of G.players){
    if(q.i===pIdx)continue;
    if(!allowPartner&&G.opts.mode==='team'&&!isOpp(pIdx,q.i))continue;
    const t=pileTop(q);
    if(!t)continue;
    if(card.rank===JOKER||t.rank===card.rank)out.push(q.i);
  }
  return out;
}
function anyEnemyCapture(pIdx){ // هل يملك أكلاً من الميدان أو سرقة من خصم (غير الشريك)؟
  const p=G.players[pIdx];
  return p.hand.some(c=>c.rank===JOKER
    ? (G.field.length>0||stealTargets(pIdx,c,false).length>0)
    : (canFieldEat(c)||stealTargets(pIdx,c,false).length>0));
}
function throwableCards(pIdx){ // ما يجوز رميه: لا جوكر ولا ورقة تاكل من الميدان (وقيد الشريك ما دام هناك بديل)
  const p=G.players[pIdx];
  const base=p.hand.filter(c=>c.rank!==JOKER&&!canEatAnything(pIdx,c));
  if(G.opts.mode==='team'){
    const pt=pileTop(G.players[partnerOf(pIdx)]);
    if(pt){const strict=base.filter(c=>c.rank!==pt.rank);if(strict.length)return strict;}
  }
  return base;
}
function turnState(pIdx){ // الأكل إجباري فقط عندما كل ورقك ياكل ولا شيء يُرمى
  const throwable=throwableCards(pIdx);
  const forced=throwable.length===0;
  const allowPartner=G.opts.mode==='team'; // كومة شريكك مفتوحة دايمًا بوضع الفريق
  return {throwable,forced,allowPartner};
}
function throwAllowed(pIdx,card){
  if(card.rank===JOKER)return {ok:false,why:'الجوكر لا يُرمى بالميدان'};
  if(canFieldEat(card))return {ok:false,why:'هذه الورقة تاكل من الميدان — كِل بها أو ارمِ غيرها'};
  if(stealTargets(pIdx,card,false).length)return {ok:false,why:'هذه الورقة تاكل كومة خصمك — كِل بها أو ارمِ غيرها'};
  if(G.opts.mode==='team'){
    const pt=pileTop(G.players[partnerOf(pIdx)]);
    if(pt&&card.rank===pt.rank){
      const alt=G.players[pIdx].hand.some(c=>c.id!==card.id&&c.rank!==JOKER&&!canEatAnything(pIdx,c)&&c.rank!==pt.rank);
      if(alt)return {ok:false,why:'تطابق أعلى ورقة شريكك — ارمِ غيرها'};
    }
  }
  return {ok:true};
}

/* ================= تنفيذ الحركات ================= */
async function doEat(pIdx,card,targetRank,stealFrom){
  const p=G.players[pIdx]; G.busy=true; G.passStreak=0; stopTurnTimer(); const pileVictims=[];
  const capturePiles=[]; // v357: keep the public pile source available through the existing pre-auction delay.
  G.lastEater=pIdx; // لتحديد اتجاه طيران الورق المأكول بالأنيميشن (نحو مقعد الآكل)
  p.hand=p.hand.filter(c=>c.id!==card.id);
  GameSoundManager.playActionSound({capture:true}); // NEW CODE — أكل الميدان أو سرقة الكومة (فردي) — صوت الحركة المتبادل، فوري
  if(card.rank===JOKER)playVoice('joker');
  else GameSoundManager.playRankCall(card.rank);
  let taken=[],fromField=0;
  if(stealFrom!=null){ // سرقة كل المكشوف المتتالي أعلى الكومة
    const q=G.players[stealFrom];
    taken=takeTopRun(q.pile);
    capturePiles.push({pid:q.i,ids:taken.map(c=>c.id)});
    targetRank=taken[0].rank;
    pileVictims.push(q.name);
  }
  // الكنسة الشاملة: كل مطابق بالميدان + كل مكشوف مطابق أعلى كومات الخصوم — أياً كان مصدر الأكلة
  {
    const keep=[],got=[];
    for(const f of G.field)(f.rank===targetRank?got:keep).push(f);
    G.field=keep; fromField=got.length; taken.push(...got);
    for(const q of G.players){
      if(q.i===pIdx||q.i===stealFrom)continue;
      if(G.opts.mode==='team'&&!isOpp(pIdx,q.i))continue;
      const t=pileTop(q);
      if(t&&t.rank===targetRank){
        const run=takeTopRun(q.pile);
        capturePiles.push({pid:q.i,ids:run.map(c=>c.id)});
        pileVictims.push(q.name);taken.push(...run);
      }
    }
  }
  if(stealFrom!=null)toast(`${p.name} أكل كومة ${G.players[stealFrom].name}${fromField?' ومعها ورق الميدان':''}`);
  const contested=[...taken,card];
  contested.forEach(c=>{ if(c.by==null)c.by=pIdx; }); // لتحديد اتجاه الدخول بعرض كومة الوقف (نفس فكرة by بالأونلاين)
  const v=contested.reduce((s,c)=>s+cardVal(c),0);
  G._captureView={contested,capturePiles};
  render();
  showEatFx('#field',v);
  toast(`أكلة ${p.name} — ${toH(v)} نقطة`);
  await sleep(650);
  // نافذة وقّف — مع توضيح المصدر: مين أكل مين
  let src;
  if(stealFrom!=null)src=`أكل كومة ${pileVictims.join(' و')}`+(fromField?' ومعها ورق الميدان':'');
  else src=pileVictims.length?`أكل من الميدان وكومة ${pileVictims.join(' و')}`:'أكل من الميدان';
  await runWaqf(contested,targetRank,pIdx,src,capturePiles);
  afterMove(false); // الآكل يواصل دوره حتى يرمي
}
function doThrow(pIdx,card){
  const p=G.players[pIdx]; G.busy=true; G.passStreak=0; stopTurnTimer();
  p.hand=p.hand.filter(c=>c.id!==card.id);
  card.by=pIdx; // لتحديد اتجاه دخولها للميدان بالأنيميشن (من مقعد صاحبها)
  G.field.push(card);G._lastThrowAt=Date.now();
  afterMove(true); // render() تصير هنا وحدها — نداء منفصل قبلها كان يُعاد فورًا فيقطع أنيميشن الدخول
}
function passTurn(pIdx){
  G.busy=true; stopTurnTimer();
  G.passStreak=(G.passStreak||0)+1;
  toast(`${G.players[pIdx].name} ما عنده حركة — تجاوز`);
  if(G.passStreak>=4){ // الكل محبوس (جوكرات بلا هدف)
    G.passStreak=0;
    if(G.deck.length){
      let guard=G.deck.length;
      while(guard-->0&&G.deck[0].rank===JOKER)G.deck.push(G.deck.shift()); // الجوكر لا يُقلب للميدان
      if(G.deck[0]&&G.deck[0].rank!==JOKER){const c=G.deck.shift();G.field.push(c);toast('انقلبت ورقة من الرزمة للميدان')}
    }
    else{endRound();return}
  }
  afterMove(true);
}
function drawFromDeck(pIdx){
  if(!G.deck.length)return false;
  G.players[pIdx].hand.push(G.deck.shift());
  if(!window.UICardFlow?.ownsDeckAudio)SFX.draw(1);
  const ds=$('#deckStack');ds.classList.remove('pop');void ds.offsetWidth;ds.classList.add('pop');
  return true;
}
function refill(i){ // تكملة يد اللاعب إلى 13 من الرزمة
  const p=G.players[i];
  let drew=0;
  while(p.hand.length<HAND&&G.deck.length){p.hand.push(G.deck.shift());drew++}
  if(drew){if(!window.UICardFlow?.ownsDeckAudio)SFX.draw(Math.min(4,drew));
    const ds=$('#deckStack');ds.classList.remove('pop');void ds.offsetWidth;ds.classList.add('pop');
    return true;}
  return false;
}
function refillAll(){for(const p of G.players)refill(p.i)}
function afterMove(passTurnFlag){
  G.sel=null;
  // هدف النقاط التنافسي: أول من يبلغه ينهي الجولة فوراً
  if(G.tierGoal&&G.players.some(p=>pilePts(p)>=G.tierGoal)){ endRound(); return; }
  // نهاية الجولة: نفدت الرزمة وفرغت كل الأيدي
  if(G.deck.length===0&&G.players.every(p=>p.hand.length===0)){ endRound(); return; }
  if(passTurnFlag||G.players[G.turn].hand.length===0)G.turn=(G.turn+1)%4;
  // يد فاضية والرزمة خلصت = تجاوز
  let guard=0;
  while(G.players[G.turn].hand.length===0&&guard++<4)G.turn=(G.turn+1)%4;
  refill(G.turn); // من جاء دوره يكمّل إلى 13 قبل أن يلعب
  G.busy=false;
  render();
  scheduleTurn();
}
function scheduleTurn(){
  if(G.phase!=='turn')return;
  const p=G.players[G.turn];
  if(p.isBot){G.timers.push(setTimeout(()=>botPlay(p.i),900+Math.random()*900))}
}

/* ================= وقّف — المزايدة ================= */
function isEndgame(){ return G.deck.length===0; } // نفدت الرزمة → الطور الختامي
function eligibleBidders(rank,holder){
  const endgame=isEndgame();
  const only=endgame?(holder+1)%4:null; // الختام: فقط اللاعب التالي
  return G.players.filter(q=>{
    if(q.i===holder)return false;
    if(endgame&&q.i!==only)return false;
    return q.hand.some(c=>c.rank===rank||c.rank===JOKER);
  }).map(q=>q.i);
}
function runWaqf(contested,rank,holder,src,capturePiles=[]){
  return new Promise(resolve=>{
    const st={contested,rank,holder,capturePiles,src:src||'',lastGrab:'',t:5.0,done:false,endgame:isEndgame(),onlyBidder:isEndgame()?(holder+1)%4:null};
    G.phase='waqf'; G.waqf=st; G._captureView=null;
    show('waqf',true); renderWaqf(); // نافذة وقّف تفتح بعد كل أكلة — دائماً
    closeChatPanels(); // NEW CODE — تعارض z-index بين الكروت وصندوق المحادثة المفتوح
    SFX.waqfOpen();
    planBots();
    const iv=setInterval(()=>{
      if(st.done)return;
      const before=Math.ceil(st.t); st.t-=0.1; const after=Math.ceil(st.t);
      if(after<before&&after>=1&&after<=3)SFX.turnWarning();
      if(st.t<=0){st.done=true;clearInterval(iv);finish()}
      renderWaqfTimer();
    },100);
    G.timers.push(iv);

    function planBots(){
      for(const q of G.players){
        if(!q.isBot||q.i===st.holder)continue;
        if(st.endgame&&q.i!==st.onlyBidder)continue; // الختام: فقط اللاعب التالي
        // البوت الذكي يتمهّل للحظة الحرجة: يخطف عندما يتبقّى ثانية إلى ثانيتين من العدّ (من 5ث)
        const delay=3000+Math.random()*1000;
        G.timers.push(setTimeout(()=>tryBotBid(q.i),delay));
      }
    }
    function tryBotBid(qi){
      if(st.done||qi===st.holder)return;
      if(st.endgame&&qi!==st.onlyBidder)return; // الختام: فقط اللاعب التالي يخطف
      const q=G.players[qi];
      const nat=q.hand.find(c=>c.rank===st.rank);
      const jok=q.hand.find(c=>c.rank===JOKER);
      const v=st.contested.reduce((s,c)=>s+cardVal(c),0);
      const isPartner=G.opts.mode==='team'&&!isOpp(qi,st.holder);
      if(isPartner){
        // ما يزاود على شريكه غالبًا (الأكلة أصلًا للفريق) — إلا لو عنده "مشروع" قوي على هذا الرقم (٥+ أوراق)
        const rankCount=q.hand.filter(c=>c.rank===st.rank).length;
        if(rankCount<5)return; // بدون مشروع واضح، يخلّيها لشريكه دايمًا
      }
      let use=null;
      // بورقة عادية: كلما زادت النقاط زادت رغبته — وأكثر ثقة لو معه ورقة احتياط من نفس الرقم، وأولوية لو "مشروعه"
      if(nat){
        const rankCount=q.hand.filter(c=>c.rank===st.rank).length;
        const covered=rankCount>=2, isProject=rankCount>=3;
        let p=isPartner?0.35:(v>=20?0.97:v>=10?0.8:v>0?0.45:0.12);
        if(!isPartner&&covered)p=Math.min(0.97,p+0.15);
        if(!isPartner&&isProject)p=Math.max(p,0.7);
        if(Math.random()<p)use=nat;
      }
      // بالجوكر: لا يهدره إلا لأكلة تستحق (تفوق قيمته)، وما يستخدمه ضد شريكه أبداً
      if(!use&&jok&&!isPartner){
        const th=45;
        if(v>=th&&Math.random()<0.85)use=jok;
      }
      if(use)placeBid(qi,use);
    }
    st.tryBotBid=tryBotBid;

    function placeBid(qi,card){
      if(st.done)return;
      const q=G.players[qi];
      const prev=G.players[st.holder].name;
      q.hand=q.hand.filter(c=>c.id!==card.id);
      // لا سحب الآن — من زايد بآخر ورقة يسحب بعد نهاية الأكلة (afterMove)
      GameSoundManager.playActionSound(); // NEW CODE — نظام الصوت الجديد
      if(card.rank===JOKER)playVoice('joker');
      else if(qi===0)playVoice('waqfTaunt');
      card.by=qi;
      st.contested.push(card);
      const prevTxt=st.holder===0?'منك':`من <b style="color:var(--peach2);font-size:22px">${prev}</b>`;
      st.lastGrab=`«وقّف!» <b style="color:var(--peach2);font-size:22px">${qi===0?'أنت':q.name}</b> ${qi===0?'خطفتها':'خطفها'} ${prevTxt}${card.rank===JOKER?' بالجوكر':''}`;
      st.holder=qi; st.t=5.0;
      toast(`«وقّف!» — ${qi===0?'خطفتها':q.name+' خطفها'} ${prevTxt}${card.rank===JOKER?' بالجوكر':''}`);
      renderWaqf();
      if(st.endgame){
        st.endgameGrabbed=true; st.done=true;
        clearInterval(iv); // خلاص محسومة — لا داعي لعدّاد يستمر يشتغل بالخلفية
        renderWaqf(); // يحدّث الشاشة فورًا: يخفي زر المزايدة والعداد، ويُبقي رسالة الخطف واضحة
        G.timers.push(setTimeout(()=>{ finish(); },2200)); // مهلة كافية لقراءة "من خطفها من مين" قبل الانتقال
        return;
      } // الختام: خطفة واحدة تحسم
      // المرحلة العادية: البوتات الأخرى قد تزايد من جديد
      for(const b of G.players){
        if(!b.isBot||b.i===qi)continue;
        G.timers.push(setTimeout(()=>tryBotBid(b.i),500+Math.random()*3000));
      }
    }
    st.placeBid=placeBid;

    function finish(){
      const w=G.players[st.holder];
      // الكومة المتنازع عليها إلى الحائز الأخير
      // الجوكرات تُدفن أولاً والورقة الأصلية تبقى المكشوفة — لتظل الكومة قابلة للأكل
      const arr=[...st.contested].sort((a,b)=>(a.rank===JOKER?0:1)-(b.rank===JOKER?0:1));
      w.pile.push(...arr);
      G.lastEater=st.holder;
      if(st.endgame){ G.turn=(st.holder+1)%4; } // الختام: الدور ينتقل لمن بعد الخاطف
      else{ G.turn=st.holder; } // العادي: الآكل يواصل حتى يرمي
      refill(G.turn); // من جاء دوره فقط يكمّل إلى 13 — الخاسر يبقى ناقصاً حتى يأتيه الدور
      G.phase='turn'; G.waqf=null;
      GameSoundManager.playCardArrive(); // NEW CODE — صوت حقيقي بدل الكشط المبرمج: استقرار المزايدة عند انتهاء الوقت (الفردي)
      show('game'); render();
      const v=st.contested.reduce((s,c)=>s+cardVal(c),0);
      toast(st.endgame?`خطفة ختامية — الدور ينتقل`:`الأكلة استقرّت عند ${w.name} — ${toH(v)} نقطة`);
      resolve();
    }
    function settle(){ // لا مزايدين أصلاً
      const w=G.players[st.holder];
      const arr=[...st.contested].sort((a,b)=>(a.rank===st.rank?1:0)-(b.rank===st.rank?1:0));
      w.pile.push(...arr);
      G.lastEater=st.holder;
      G.turn=st.endgame?(st.holder+1)%4:st.holder; // الختام: الدور ينتقل للتالي
      refill(G.turn); // من جاء دوره فقط يكمّل إلى 13
      show('game'); render(); resolve();
    }
  });
}
function humanBid(card){
  const st=G.waqf; if(!st||st.done)return;
  if(st.holder===0)return;
  const me=G.players[0];
  const nat=me.hand.find(c=>c.rank===st.rank);
  const jok=me.hand.find(c=>c.rank===JOKER);
  const use=card||nat||jok;
  if(!use)return;
  st.placeBid(0,use);
}


/* ================= مؤقت الدور ================= */
const TURN_SECONDS=30;
let turnIv=null;
function startTurnTimer(){
  stopTurnTimer();
  G.turnDL=Date.now()+TURN_SECONDS*1000;
  const el=$('#turnTimer');el.classList.add('on');el.classList.remove('low');
  turnIv=setInterval(()=>{
    if(!G.turnDL){stopTurnTimer();return}
    const left=G.turnDL-Date.now();
    const pct=Math.max(0,left/(TURN_SECONDS*1000)*100);
    el.querySelector('.fill').style.width=pct+'%';
    if(left<=5000)el.classList.add('low');
    if(left<=5200&&left>0&&Math.ceil(left/1000)!==el._lastTick){el._lastTick=Math.ceil(left/1000);SFX.turnWarning()}
    if(left<=0){stopTurnTimer();autoPlayTurn()}
  },150);
  G.timers.push(turnIv);
}
function stopTurnTimer(){
  if(turnIv){clearInterval(turnIv);turnIv=null}
  G.turnDL=null;
  const el=$('#turnTimer');el.classList.remove('on','low');
}
function autoPlayTurn(){ // انتهى وقتك — تُلعب لك أفضل حركة قانونية
  if(G.phase!=='turn'||G.turn!==0||G.busy)return;
  toast('انتهى وقتك — لُعبت لك حركة تلقائية');
  botPlay(0);
}

/* ================= البوتات ================= */
function botPlay(pIdx){
  if(G.phase!=='turn'||G.turn!==pIdx||G.busy)return;
  const p=G.players[pIdx];
  if(!p.hand.length){G.busy=true;afterMove(true);return}
  const ts=turnState(pIdx);
  const runVal=q=>topRunCards(q.pile).reduce((s,c)=>s+cardVal(c),0);
  // خيارات الالتقاط ومكاسبها (السلاسل المكشوفة كاملة)
  const options=[];
  for(const c of p.hand){
    if(canFieldEat(c)){
      const gain=G.field.filter(f=>f.rank===c.rank).reduce((s,f)=>s+cardVal(f),0)
        +G.players.filter(q=>q.i!==pIdx&&(G.opts.mode!=='team'||isOpp(pIdx,q.i))&&pileTop(q)&&pileTop(q).rank===c.rank)
          .reduce((s,q)=>s+runVal(q),0)
        +cardVal(c)
        +topRunLen(G.field)*0; // (وضوح فقط)
      options.push({type:'field',card:c,rank:c.rank,gain,cards:G.field.filter(f=>f.rank===c.rank).length});
    }
    if(c.rank!==JOKER)for(const qi of stealTargets(pIdx,c,ts.allowPartner)){
      options.push({type:'steal',card:c,from:qi,gain:runVal(G.players[qi])+cardVal(c),cards:topRunLen(G.players[qi].pile)});
    }
  }
  // الجوكر: لا يُهدر إلا لمكسب كبير — أو إن لم يبقَ غيره
  const jok=p.hand.find(c=>c.rank===JOKER);
  if(jok){
    let best=null;
    for(const r of new Set(G.field.map(f=>f.rank).filter(r=>r!==JOKER))){
      const gain=G.field.filter(f=>f.rank===r).reduce((s,f)=>s+cardVal(f),0)+50;
      if(!best||gain>best.gain)best={type:'field',card:jok,rank:r,gain};
    }
    for(const qi of stealTargets(pIdx,jok,ts.allowPartner)){
      const g=runVal(G.players[qi])+50;
      if(!best||g>best.gain)best={type:'steal',card:jok,from:qi,gain:g};
    }
    // عتبة الجوكر: كم نقطة صافية يجنيها فوق أي التقاط عادي متاح؟ لا يُهدر على القليل
    const bestPlain=options.filter(o=>o.card.rank!==JOKER).reduce((m,o)=>Math.max(m,o.gain),0);
    const jokThresh=70; // النقاط الصافية المطلوبة (عدا قيمة الجوكر 50)
    const netGain=best?best.gain-50-bestPlain:0; // ما يضيفه الجوكر فوق أفضل بديل
    const onlyJokers=p.hand.every(c=>c.rank===JOKER);
    const deckLow=G.deck.length<=8; // قرب النهاية: استعمله قبل ما يضيع
    if(best&&(netGain>=jokThresh||onlyJokers||(deckLow&&best.gain>=60)))options.push(best);
  }
  // استراتيجية "المشروع": لو عندي 5+ أوراق من نفس الرتبة باليد، تجميع المزيد منها له أولوية أعلى
  // (يقلّل الأوراق العالقة بدون فائدة، ويهيّئ لأكلات متتالية لاحقاً بنفس الرقم)
  const rankCounts={}; for(const c of p.hand)rankCounts[c.rank]=(rankCounts[c.rank]||0)+1;
  for(const o of options){
    if(o.card.rank!==JOKER&&rankCounts[o.rank!=null?o.rank:o.card.rank]>=5)o.gain+=15;
  }
  const exec=o=>{if(o.type==='field')doEat(pIdx,o.card,o.rank,null);else doEat(pIdx,o.card,null,o.from)};
  if(ts.forced){ // كل ورقه ياكل — لا بد أن يلتقط
    if(options.length){
      const real=options.filter(o=>o.card.rank!==JOKER);
      const pool=real.length?real:options;
      exec(pool.sort((a,b)=>b.gain-a.gain)[0]);
      return;
    }
    passTurn(pIdx);return; // جوكرات بلا هدف
  }
  // حر: يختار بين الالتقاط والرمي
  if(options.length){
    const sorted=[...options].sort((a,b)=>b.gain-a.gain);
    const best=sorted[0];
    let go;
    if(best.card.rank===JOKER)go=true; // تجاوز العتبة أصلاً
    else go=best.gain>=10||Math.random()<0.75; // الالتقاط يزيد الكومة ويسحب ورقة
    if(go){
      exec(best);
      return;
    }
  }
  // رمي — من المسموح فقط
  let legal=ts.throwable;
  if(!legal.length){passTurn(pIdx);return}
  let card;
  {
    legal=[...legal].sort((a,b)=>cardVal(a)-cardVal(b)||a.rank-b.rank);
    const risky=new Set(G.players.filter(q=>q.i!==pIdx&&(G.opts.mode!=='team'||isOpp(pIdx,q.i))).map(q=>pileTop(q)&&pileTop(q).rank).filter(Boolean));
    // الطُّعم: رقم أحمله منه ورقتين فأكثر ولا نقاط له (صغير) وأملك عليه جوكر أو نظيره —
    // أرميه فإن أكله خصم استرجعته بـ«وقّف» ومعه ورقه، وإن ماكله بقي لي
    const counts={}; for(const c of p.hand)counts[c.rank]=(counts[c.rank]||0)+1;
    const hasJoker=p.hand.some(c=>c.rank===JOKER);
    const baitPref=2; // يطعّم بورقتين
    const baits=legal.filter(c=>cardVal(c)===0&&counts[c.rank]>=baitPref&&(hasJoker||counts[c.rank]>=baitPref+1)&&!risky.has(c.rank)&&counts[c.rank]<5);
    if(baits.length&&Math.random()<0.7){
      card=baits[0]; // ينزل طُعماً من نوعٍ كثير معه
    }else{
      // يتجنّب تسهيل السرقة، ويؤثر إبقاء الأرقام التي يحمل منها أكثر (ليطعّم بها لاحقاً أو يجمّعها كـ«مشروع»)،
      // ويفضّل رمي رقم لا يملك خصمٌ ورقةً ظاهرة منه أصلاً
      const enemyRanks=new Set(G.players.filter(q=>q.i!==pIdx&&(G.opts.mode!=='team'||isOpp(pIdx,q.i)))
        .flatMap(q=>q.pile.length?[pileTop(q).rank]:[]));
      const safe=legal.filter(c=>!risky.has(c.rank));
      const pool=safe.length?safe:legal;
      // رتّب: الأقل قيمة، ثم الذي أحمل منه أقل (أتخلّص من الفرد ويحافظ على «المشاريع» الكبيرة)، ثم الذي لا يظهر عند خصم
      card=[...pool].sort((a,b)=>cardVal(a)-cardVal(b)
        || counts[a.rank]-counts[b.rank]
        || (enemyRanks.has(a.rank)?1:0)-(enemyRanks.has(b.rank)?1:0)
        || a.rank-b.rank)[0];
    }
  }
  doThrow(pIdx,card);
}

/* ================= نهاية الجولة ================= */
function endRound(){
  if(window.MajabeedFinale?.deferLocalEnd(G,endRound))return;
  // الطور الختامي: ما يبقى بالميدان لا يُحسب لأحد — يُهمَل
  G.discarded=(G.discarded||0)+G.field.length;
  G.field=[];
  G.phase='end';
  // إحصاءات الملف الشخصي (مرة لكل جولة)
  if(!G._scored){G._uiRewardBase=uiRewardSnapshot();G._scored=true;
    try{
      const myPts=pilePts(G.players[0]);
      let won=false, draw=false;
      if(G.opts.mode==='team'){
        const t0=G.players.filter(p=>p.team===0).reduce((a,p)=>a+pilePts(p),0);
        const t1=G.players.filter(p=>p.team===1).reduce((a,p)=>a+pilePts(p),0);
        draw=(t0===t1);
        won=draw?false:(G.players[0].team===0?t0>t1:t1>t0);
      }else{
        won=G.players.every((p,i)=>i===0||pilePts(G.players[0])>pilePts(p)||(pilePts(G.players[0])===pilePts(p)&&G.players[0].pile.length>=p.pile.length));
      }
      if(G_TIER){
        ST.set('games',ST.n('games')+1);
        if(won){ST.set('wins',ST.n('wins')+1); ST.set('gold',ST.n('gold')+G_TIER.win);}
        else if(draw){ ST.set('gold',ST.n('gold')+G_TIER.fee); G._consolG=G_TIER.fee; G._rankG=0; } // تعادل: يرجّع دخوله كامل، مو خسارة
        else{
          const myRankPts=pilePts(G.players[0]);
          const better=G.players.filter((p,idx)=>idx!==0 && pilePts(p)>myRankPts).length;
          const myRank=better+1;
          const consol=([0,0,Math.round(G_TIER.fee*0.6),Math.round(G_TIER.fee*0.3),Math.round(G_TIER.fee*0.1)])[myRank]||0;
          if(consol>0)ST.set('gold',ST.n('gold')+consol);
          G._consolG=consol; G._rankG=myRank;
        }
        if(myPts>ST.n('best'))ST.set('best',myPts);
        // ملاحظة: النقاط التنافسية (rank) لا تُحتسب هنا — تُحسب فقط بنهاية مباراة أونلاين حقيقية (انظر renderOver)
        G._tierResult={won,draw,win:G_TIER.win,fee:G_TIER.fee,name:G_TIER.name,consol:G._consolG||0,rank:G._rankG||1};
        G_TIER=null;
      }else{
        ST.game(won,myPts);
        try{
          const sc=G.players.map(p=>({i:p.i,pts:pilePts(p),cards:p.pile.length})).sort((a,b)=>b.pts-a.pts||b.cards-a.cards);
          const myRank=sc.findIndex(x=>x.i===0);
          const posGold=([100,60,30,10][myRank]||0)+pilePts(G.players[0]);
          ST.set('gold',ST.n('gold')+posGold);
        }catch(e){}
      }
      refreshHome();
    }catch(e){}
  }
  const scored=G.players.map(p=>({p,pts:pilePts(p),cards:p.pile.length}))
    .sort((a,b)=>b.pts-a.pts||b.cards-a.cards);
  const goldBy=[100,60,30,10];
  scored.forEach((s,i)=>{s.rank=i+1;s.gold=goldBy[i]+s.pts});
  const rows=$('#resRows');rows.innerHTML='';
  const teamLine=$('#teamLine');teamLine.classList.add('hidden');
  let title='نهاية الجولة',sub='';
  if(G.opts.mode==='team'){
    const t0=scored.filter(s=>s.p.team===0).reduce((a,s)=>a+s.pts,0);
    const t1=scored.filter(s=>s.p.team===1).reduce((a,s)=>a+s.pts,0);
    const myTeam=G.players[0].team;
    const win=t0===t1?null:(t0>t1?0:1);
    teamLine.classList.remove('hidden');
    teamLine.textContent=`فريقك ${toH(myTeam===0?t0:t1)} — ${toH(myTeam===0?t1:t0)} خصومكم`;
    sub= win===null?'تعادل الفريقان': win===myTeam?'فاز فريقك — مبروك!':'فاز الخصوم — عوّضوها الجاية';
  }else{
    const w=scored[0];
    sub= w.p.i===0?`فزت يا ${w.p.name} — مبروك!`:`فاز ${w.p.name} بالجولة`;
  }
  if(G._tierResult){
    const tr=G._tierResult;
    title=tr.name;
    if(tr.won) sub=`فزت! +${toH(tr.win)} ذهب (رجّعت دخولك مضاعفاً)`;
    else if(tr.draw) sub=`تعادل — رجّعنا لك دخولك ${toH(tr.fee)} ذهب كامل`;
    else if(tr.consol>0) sub=`المركز ${toH(tr.rank)} — استرجعت ${toH(tr.consol)} ذهب من دخولك`;
    else sub=`خسرت دخول ${toH(tr.fee)} ذهب — عوّضها الجاية`;
  }
  $('#resTtl').textContent=title; $('#resSub').textContent=sub;
  // عرض تغيّر نقاط الرتبة التنافسية (إن وُجدت)
  let rankLine=$('#resRankLine');
  if(G._rankDelta){
    if(!rankLine){rankLine=document.createElement('div');rankLine.id='resRankLine';
      rankLine.style.cssText='margin-top:6px;font-size:12.5px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px';
      $('#resSub').insertAdjacentElement('afterend',rankLine);}
    const rd=G._rankDelta, r=rankFor(rd.after);
    rankLine.innerHTML=`${rankBadgeHTML(rd.after,11)}<span style="color:${rd.delta>=0?'#5e6b40':'#c0392b'}">${rd.delta>=0?'+':''}${toH(rd.delta)} نقطة تنافسية</span>${rd.rankUp?' <span style="color:'+r.color+'">🎉 ترقّيت!</span>':''}`;
    rankLine.style.display='flex';
  }else if(rankLine){rankLine.style.display='none';}
  if(G.opts.mode==='team'){
    // صفان: مجموع كل فريق كاملاً — والفائز أولاً بالمركز الأول
    const sum=t=>({pts:scored.filter(x=>x.p.team===t).reduce((a,x)=>a+x.pts,0),
      cards:scored.filter(x=>x.p.team===t).reduce((a,x)=>a+x.cards,0),
      gold:scored.filter(x=>x.p.team===t).reduce((a,x)=>a+x.gold,0),
      names:G.players.filter(p=>p.team===t).map(p=>esc(p.name)).join(' و'),
      avas:G.players.filter(p=>p.team===t).map(p=>'<span>'+avatarHTML(p.ava,26)+'</span>').join('')});
    const A=sum(0),B=sum(1);
    let order=[[0,A],[1,B]].sort((x,y)=>y[1].pts-x[1].pts||y[1].cards-x[1].cards);
    order.forEach(([t,d],i)=>{
      const win=i===0&&!(order[0][1].pts===order[1][1].pts&&order[0][1].cards===order[1][1].cards);
      const mine=t===G.players[0].team;
      const r=document.createElement('div');
      r.className='resRow'+(win?' win':'');
      r.innerHTML=`<div class="rk">${toH(i+1)}</div><div class="ava avaDuo">${d.avas}</div>
        <div class="nm">${d.names}<small>${mine?'فريقك':'فريق الخصوم'}</small></div>
        <div class="pt">${toH(d.pts)} <span style="font-size:11px;font-family:var(--fb)">نقطة</span></div>
        <div class="gold">${toH(d.cards)}<small>ورقة</small></div>`;
      rows.appendChild(r);
    });
  }else for(const s of scored){
    const r=document.createElement('div');
    r.className='resRow'+(s.rank===1?' win':'');
    const showGold = !G._tierResult; // في الساحات: الذهب الفعلي في العنوان، لا نعرض ذهباً وهمياً للصفوف
    r.innerHTML=`<div class="rk">${toH(s.rank)}</div><div class="ava">${avatarHTML(s.p.ava,34)}</div>
      <div class="nm">${esc(s.p.name)}${s.p.i===0?' <small>أنت</small>':''}</div>
      <div class="pt">${toH(s.pts)} <span style="font-size:11px;font-family:var(--fb)">نقطة</span></div>
      <div class="gold">${toH(s.cards)}<small>ورقة</small></div>`;
    rows.appendChild(r);
  }
  const totals=[0,1].map(t=>scored.filter(x=>x.p.team===t).reduce((sum,x)=>sum+x.pts,0));
  const resultDraw=G.opts.mode==='team'&&totals[0]===totals[1];
  const resultWon=G.opts.mode==='team'?!resultDraw&&totals[G.players[0].team]>totals[1-G.players[0].team]:scored[0].p.i===0;
  show('results',true);
  uiPresentLocalResult(resultWon,resultDraw);
  // احتفال
  const winMe=resultWon;
  if(!window.MajabeedTicket){if(winMe){SFX.win();confetti()}else SFX.lose();}
}
function confetti(){
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const cols=['#d67f48','#ccdbb2','#f9f4ed','#b2622d','#8fa073'];
  for(let i=0;i<44;i++){
    const c=document.createElement('div');c.className='confetti';
    c.style.left=Math.random()*100+'%';
    c.style.background=cols[i%cols.length];
    c.style.animationDelay=(Math.random()*0.9)+'s';
    $('#results').appendChild(c);
    setTimeout(()=>c.remove(),3600);
  }
}

/* ================= الواجهة ================= */
function show(id,overlay){
  window.MajabeedTicket?.route(id);
  window.MajabeedRewardedAd?.cancelPending();
  if(!overlay&&document.getElementById('uiFriendlyEntry'))uiFriendlyEntryCancel(true);
  if(!overlay)uiCostRoute(id);
  if(!overlay){for(const s of['setup','game','waqf','results','onl','login','signup','gcomplete','home','match','welcome','profile','chat','friends','addfr','tiers','shop','lboard'])$('#'+s).classList.add('hidden')}
  else{$('#waqf').classList.add('hidden');$('#results').classList.add('hidden')}
  $('#'+id).classList.remove('hidden');
  if(!overlay&&typeof uiCommunityRoute==='function')uiCommunityRoute(id);
  if(!overlay&&typeof uiThemeRoute==='function')uiThemeRoute(id);
  if(!overlay)window.MajabeedJokers?.route(id);
  if(typeof uiNavRoute==='function')uiNavRoute(id,overlay);
  window.MajabeedScreenAwake?.sync();
  window.MajabeedFriendPresence?.route(id,overlay);
  quickScreen(id,overlay); // QUICK-MATCH — فتح/غلق مراقبة العدد عند التنقل فقط
  if(id==='home'||id==='shop'||id==='rewardScr')window.MajabeedAds?.preload();
  if(typeof lgAutoWake==='function')lgAutoWake(); // v331: navigation explicitly wakes/stops home admission.
}
let toastT;
function toast(txt){
  const el=$('#toastGTxt');
  if(!el){ window.wbLog&&window.wbLog('⚠️ toastGTxt مفقود، النص: '+txt); return; }
  el.textContent=txt;el.classList.add('show');
  clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2200);
}
function avaRingHTML(){
  return `<div class="avaRing"></div><span class="avaSec"></span>`; // NEW CODE — بدون SVG، الحلقة نفسها conic-gradient بالكامل عبر CSS
}
function setAvaRing(avaEl,pct,secs,urgent){
  // pct: 0-100 (المتبقي)، secs: النص بالرقم، urgent: تلوين أحمر بالثواني الأخيرة
  if(!avaEl)return;
  let ring=avaEl.querySelector('.avaRing'), badge=avaEl.querySelector('.avaSec');
  if(!ring){avaEl.insertAdjacentHTML('beforeend',avaRingHTML());ring=avaEl.querySelector('.avaRing');badge=avaEl.querySelector('.avaSec')}
  if(pct==null){ring.classList.remove('on');badge.classList.remove('on');return}
  ring.classList.add('on');badge.classList.add('on');
  ring.style.setProperty('--timerPct',Math.max(0,Math.min(100,pct))+'%'); // NEW CODE — بدل strokeDashoffset
  ring.style.setProperty('--timerColor',urgent?'#e2604a':'#f6c14d'); // NEW CODE — بدل stroke
  badge.textContent=secs;
  badge.style.color=urgent?'#c0392b':'#33302c';
}
/**
 * يرسم بطاقة مقعد لاعب واحد (الاسم، الأفاتار، توهج الدور، شارة "ماسك وقّف"، وكومته) — مشترك بين الفردي (كان seatHTML) والأونلاين.
 * القطع اللي تختلف فعليًا بين الوضعين (نظام الأفاتار، تسمية الشريك، ومعنى شارة الكومة) تُمرَّر جاهزة من المستدعي:
 * الأونلاين مثلاً ما يوصله كامل مصفوفة كومة الخصم من السيرفر (فقط أعلى ورقة + عددها الكلي)، فما يقدر يحسب "طول سلسلة الرتبة" مثل الفردي —
 * لذا شارة الكومة تُمرَّر HTML جاهز بدل ما تُفرض بمنطق واحد على الوضعين.
 * @param {HTMLElement} el عنصر المقعد
 * @param {Object} opts
 * @param {boolean} opts.turn هل دوره الآن
 * @param {string} opts.holderBadgeHtml HTML شارة قيمة "الماسك" لوقّف الحالية (فارغ لو ما يمسك شي)
 * @param {string} opts.avaHtml HTML الأفاتار الجاهز
 * @param {string} opts.nameHtml HTML الاسم (يتضمن شارة الشريك إن وجدت)
 * @param {number|string} opts.handCount عدد أوراق يده
 * @param {number|string} opts.pts نقاط كومته
 * @param {Object|null} opts.pileTopCard أعلى ورقة بكومته (أو null/undefined لو فاضية)
 * @param {string} [opts.pileBadgeHtml] HTML شارة/شارات الكومة الاختيارية — تُدرج فقط لو فيه ورقة أعلى الكومة
 * @returns {HTMLElement} عنصر .pileBox — يستخدمه المستدعي لأي تفاعل إضافي (مثل السرقة بالأونلاين)
 */
// أظهر كروت الخصم المصغّرة: تاج نصف دائري فوق رأس الأفاتار (بنفس تصميم ظهر الكرت الرسمي .card.back
// مصغّراً)، متمركز تماماً (top:-14px;left:50%)، الحواف العلوية فقط ظاهرة (clip-path). يعرض العدد الحقيقي
// الكامل (حتى 10، أقصى يد باللعبة) لا سقفاً ثابتاً — FIX: سقف 6 القديم كان يخلي المروحة تبين ثابتة تماماً
// أول أربع رميات (10→9→8→7 كلها تُعرَض كـ6 نفسها)، عكس المطلوب "ينقص حسب ما يتبقى" من أول ورقة تُرمى.
// التباعد/الميلان يضيقان تلقائياً كل ما زاد العدد فيبقى العرض الكلي ثابتاً تقريباً (±17.5px/±22.5° كحد أقصى
// دائماً)، فلا تقترب من الاسم أو شارة النقاط مهما كانت يد الخصم كاملة.
function oppHandFanHTML(handCount){ // FIX
  const n=Math.max(0,parseInt(handCount,10)||0); // FIX
  if(!n)return ''; // FIX
  const shown=Math.min(n,10); // FIX — كانت Math.min(n,6) — العدد الحقيقي كاملاً الآن، لا سقف مصطنع
  const mid=(shown-1)/2; // FIX
  const dxStep=shown>1?35/(shown-1):0; // FIX — يضبط نفسه: بستة كروت ×7 كالسابق بالضبط؛ بعشرة كروت أضيق تلقائياً (~3.9)، نفس الاتساع الكلي ±17.5px
  const rotStep=shown>1?45/(shown-1):0; // FIX — نفس المبدأ للميلان — أقصاه ±22.5° ثابت دائماً بغض النظر عن العدد
  let html=''; // FIX
  for(let i=0;i<shown;i++){ // FIX
    const diff=i-mid; // FIX
    const dx=diff*dxStep; // FIX
    const rot=diff*rotStep; // FIX
    const z=10-Math.abs(diff*2); // FIX — الأوسط يعلو، الأطراف تتوارى خلفه قليلاً — كتاج حقيقي
    html+=`<div class="mb" style="z-index:${z.toFixed(0)};transform:translate(-50%,0) translate(${dx.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg)"></div>`; // FIX
  } // FIX
  return html; // FIX
}
function uiMatchLabels(v){
  const tiers={beginner:'مبتدئ',amateur:'هاوي',pro:'محترف',elite:'نخبة',legend:'أسطورة'};
  const raw=String(v.tierName||'').trim(), key=String(v.tierKey||'').replace(/^session-/,'');
  const fallback=Object.keys(tiers).find(k=>raw===tiers[k]||raw.includes(tiers[k])||raw.toLowerCase().split(/[^a-z-]+/).includes(k)||raw.toLowerCase()==='session-'+k);
  const level=tiers[key]||tiers[fallback]||'';
  const friendly=v.isFriendlySession===true||(v.isFriendlySession==null&&v.isFriendly===true);
  const session=v.isSession||String(v.tierKey||'').startsWith('session-')||raw.includes('جلسة كاملة')||raw.toLowerCase().startsWith('session-');
  const title=v.local?'تدريب':friendly?'جلسة ودية':session?'جلسة كاملة':'لعب تنافسي';
  const mode=v.mode==='team'?'2 ضد 2':'فردي';
  const cards=(Number.isInteger(v.handCards)&&v.handCards>=7&&v.handCards<=15?v.handCards:9)+1;
  const goal=Number(v.tierGoal);
  return {title,detail:mode+(level?' · '+level:'')+' · عدد الورق '+String(cards),goal:Number.isFinite(goal)&&goal>0?'الهدف '+toH(goal):''};
}
function uiRenderMatchHeader(v,online){
  const labels=uiMatchLabels(v);
  $(online?'#uiOnlineTitle':'#modeTtl').textContent=labels.title;
  $(online?'#uiOnlineMode':'#uiLocalMode').textContent=labels.detail;
  const goal=$(online?'#oHeaderGoal':'#uiLocalGoal');
  goal.textContent=labels.goal;
  goal.setAttribute('aria-label',labels.goal?labels.goal+' نقطة للفوز':'');
  goal.classList.toggle('hidden',!labels.goal);
}
function uiPlayerName(v,pid){
  const name=String(v.names[pid]||'لاعب');
  return v.autoControlled&&v.autoControlled[pid]?name.replace(/ · تحكم تلقائي$/,''):name;
}
// v357 — presentation of disputed piles; authoritative ownership and scoring stay in game state.
function uiAuctionSources(w){
  const available=new Set((w?.contested||[]).map(c=>String(c.id))),seen=new Set();
  return (Array.isArray(w?.capturePiles)?w.capturePiles:[]).flatMap(source=>{
    if(source?.pid==null||!Array.isArray(source.ids))return [];
    const ids=source.ids.filter(id=>{const key=String(id);if(!available.has(key)||seen.has(key))return false;seen.add(key);return true;});
    return ids.length?[{pid:source.pid,ids}]:[];
  });
}
function uiAuctionCards(w){
  const held=new Set(uiAuctionSources(w).flatMap(source=>source.ids.map(String)));
  return (w?.contested||[]).filter(c=>!held.has(String(c.id)));
}
function uiAuctionPile(w,pid,pile){
  const source=uiAuctionSources(w).find(source=>String(source.pid)===String(pid));
  if(!source)return {...pile,pendingCount:0};
  const top=(w.contested||[]).find(c=>String(c.id)===String(source.ids[0]));
  return {...pile,count:(pile.count||0)+source.ids.length,top,pendingCount:source.ids.length};
}
function uiMarkAuctionPile(el,pile){
  el.classList.toggle('uiPileTarget',pile.pendingCount>0);
  if(pile.pendingCount>0){
    const label=document.createElement('span');label.className='uiAuctionTargetLabel';label.textContent='قيد المزايدة';
    label.setAttribute('title',String(pile.pendingCount)+' ورقة محل المزايدة');el.appendChild(label);
  }
}

// v352 — presentation metrics derived from the authoritative count; never written to game state.
function uiPileMetrics(total){
  const value=Number(total),count=Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
  const depth=count<2?0:Math.min(5,.8+.8*Math.log2(count));
  const edges=Math.min(5,Math.max(0,count-1)),shadows=[];
  for(let i=1;i<=edges;i++)shadows.push(`0 ${+(depth*i/edges).toFixed(2)}px 0 ${i%2?'#c8c4b7':'#f5f1e6'}`);
  shadows.push(`0 ${+(depth+2).toFixed(2)}px 5px rgba(25,20,12,.22)`);
  return {count,depth:+depth.toFixed(2),shadow:shadows.join(',')};
}
function uiPileCountHTML(total,cls='pileCntX'){
  const {count}=uiPileMetrics(total);
  return `<span class="${cls} uiPileCount" aria-label="عدد أوراق الكومة: ${count}" title="${count} ورقة"><svg viewBox="0 0 18 20" aria-hidden="true"><path d="M5 2h9a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/><path d="M1 7v9a3 3 0 0 0 3 3h8M9.5 6 12 9.5l-2.5 3.5L7 9.5Z"/></svg><bdi dir="ltr">${toH(count)}</bdi></span>`;
}
function uiPileCard(card,total){
  const el=cardEl(card,'sm'),metrics=uiPileMetrics(total);
  el.classList.add('uiPileTop');el.dataset.pileCount=String(metrics.count);
  el.style.setProperty('--ui-pile-shadow',metrics.shadow);
  return el;
}

function renderSeatCard(el,opts){
  const {turn,holderBadgeHtml,avaHtml,nameHtml,handCount,pts,pct,pileTopCard,pileBadgeHtml,onAvaClick}=opts; // NEW CODE — أضفنا onAvaClick اختياري. FIX — أضفنا pct (نسبة التعبئة نحو هدف النقاط، ٠ لو ما فيه هدف)
  el.classList.toggle('turnGlow',turn);
  el.innerHTML=`
    ${turn?'<div class="bubble">دوره</div>':''}
    <div class="avaWrap"><div class="oppHandFan">${oppHandFanHTML(handCount)}</div><div class="ava"${onAvaClick?' style="cursor:pointer"':''}>${avaHtml}</div><div class="handCountBadge">${handCount}</div>${opts.autoControlled?'<span class="uiAutoBadge">تحكم تلقائي</span>':''}</div>
    <div class="nm">${nameHtml}</div>
    <div class="inf"><span class="pts" aria-label="${pts} نقطة${opts.teamScore?' للفريق':''}"><i class="ptsFill" style="width:${pct||0}%"></i><b>${pts} <small>${opts.teamScore?'للفريق':'نقطة'}</small></b></span></div>
    <div class="pileBox"></div>`;
  el.querySelector('.ava').onclick=onAvaClick||null; // NEW CODE — الفردي لا يمرر هذا المعامل إطلاقاً، فسلوكه يبقى كما هو تماماً
  const pb=el.querySelector('.pileBox');
  if(pileTopCard){pb.appendChild(uiPileCard(pileTopCard,opts.pileCount)); // REVERT — رجع لقياس .sm الطبيعي (44×62)، بنفس مكان/حجم النسخة المرفقة
    if(pileBadgeHtml)pb.insertAdjacentHTML('beforeend',pileBadgeHtml);}
  else pb.innerHTML='<div style="font-size:10px;color:rgba(204,219,178,.5);font-weight:700">كومة فاضية</div>';
  return pb;
}
// NEW CODE — طبقة عرض علوية بحتة فوق المباراة: لا تستدعي show()، لا تُخفي #onl، فحركة الورق والعدّاد يكملون خلفها تلقائياً
const MiniProfile={
  el:null, current:null, // {uid} — للتحقق من عدم عرض رد متأخر للاعب سابق بعد ما فُتح لاعب آخر
  ensureDom(){
    if(this.el)return this.el;
    const ov=document.createElement('div');
    ov.id='miniProfileOverlay'; ov.className='hidden';
    ov.innerHTML=`<div id="miniProfileCard" role="dialog" aria-modal="true" aria-labelledby="mpName">
      <button id="mpClose" aria-label="إغلاق">✕</button>
      <div id="mpAva"></div><div id="mpName"></div><div id="mpBadge"></div>
      <div id="mpStats">
        <div><b id="mpWins">—</b><span>فوز</span></div>
        <div><b id="mpLoss">—</b><span>خسارة</span></div>
        <div><b id="mpRate">—</b><span>نسبة الفوز</span></div>
      </div>
      <div id="mpRankLine"></div>
      <button id="mpFriendBtn"></button><div id="mpVoiceActions"></div>
    </div>`;
    $('#frame').appendChild(ov); // داخل #frame لا document.body — يبقى محصوراً بإطار التطبيق نفسه، لا بعرض المتصفح الكامل
    ov.addEventListener('click',e=>{ if(e.target===ov)this.close(); }); // نقرة بمكان فاضٍ خارج البطاقة = إغلاق
    ov.querySelector('#mpClose').onclick=()=>this.close();
    this.el=ov; return ov;
  },
  open(uid,name,ava,game='majabeed'){
    if(!uid)return; // بلا uid موثّق ما فيه شي حقيقي نعرضه
    this.current={uid,account:FB.user?.uid,game};
    const ov=this.ensureDom();
    ov.querySelector('#mpAva').innerHTML=avatarHTML(ava||'😎',72);
    ov.querySelector('#mpName').textContent=name||'لاعب';
    ov.querySelector('#mpBadge').innerHTML='';
    ov.querySelector('#mpWins').textContent='—'; ov.querySelector('#mpLoss').textContent='—'; ov.querySelector('#mpRate').textContent='—';
    ov.querySelector('#mpRankLine').textContent='...جارِ التحميل';
    const fb=ov.querySelector('#mpFriendBtn'); fb.style.display='none'; fb.onclick=null;
    ov.classList.remove('hidden');
    window.MajabeedFriendlyVoice?.mountPlayerActions(uid,ov.querySelector('#mpVoiceActions'));
    this._fetchAndFill(uid,this.current);
  },
  close(){ if(this.el)this.el.classList.add('hidden'); this.current=null; },
  async _fetchAndFill(uid,request=this.current){
    let d;
    try{
      const {idToken}=await withIdToken({});
      const res=await fetch('https://'+GAME_SRV+'/user-mini-profile?uid='+encodeURIComponent(uid),
        {headers:idToken?{authorization:'Bearer '+idToken}:{}});
      d=await res.json().catch(()=>({ok:false}));
      // Keep the authenticated friendship state, with the selected game's record.
    }catch(e){ d={ok:false}; }
    if(this.current!==request||request.account!==FB.user?.uid)return; // أُغلقت النافذة أو فُتح لاعب آخر قبل ما يوصل الرد — نتجاهله
    const ov=this.el;
    if(!d||!d.ok){ ov.querySelector('#mpRankLine').textContent='تعذّر تحميل البيانات'; return; }
    ov.querySelector('#mpBadge').innerHTML=d.badgeHTML||rankBadgeHTML(d.rank||0,11);
    applyRankColor(ov.querySelector('#mpAva'),d.rank||0); // NEW CODE — لون الحلقة حسب رتبة اللاعب الحقيقية (بعد وصولها، لا وقت العرض الأولي)
    ov.querySelector('#mpWins').textContent=toH(d.wins||0);
    ov.querySelector('#mpLoss').textContent=toH(d.losses||0);
    const rate=d.games?Math.round((d.wins||0)/d.games*100):0;
    ov.querySelector('#mpRate').textContent=rate+'%';
    ov.querySelector('#mpRankLine').textContent='🏅 '+toH(d.rank||0)+' نقطة تصنيف';
    const fb=ov.querySelector('#mpFriendBtn'); fb.style.display=uid===FB.user?.uid?'none':'';
    if(d.isFriend){ fb.textContent='صديقك ✓'; fb.disabled=true; }
    else if(hasSentReq(uid)){ fb.textContent='طلب مُرسل ✓'; fb.disabled=true; } // hasSentReq نفس الدالة الموجودة أصلاً — DRY
    else{
      fb.textContent='➕ إضافة صديق'; fb.disabled=false;
      fb.onclick=async()=>{ fb.disabled=true; await WBMsg.sendFriendReq(uid); fb.textContent='طلب مُرسل ✓'; markReqSent(uid); };
    }
  }
};
function renderDeck(){
  const ds=$('#deckStack');
  const n=G.deck.length;
  ds.classList.toggle('empty',n===0);
  ds.querySelectorAll('.card,.cnt,.lbl').forEach(e=>e.remove());
  const layers=n===0?0:Math.min(3,Math.ceil(n/34));
  for(let i=0;i<layers;i++){
    const b=cardEl(null,'sm');
    b.style.top=(-i*2.5)+'px'; b.style.right=(i*2)+'px';
    ds.appendChild(b);
  }
  if(!layers){const ph=document.createElement('div');ph.className='card sm';ph.style.opacity='.25';ds.appendChild(ph)}
  ds.insertAdjacentHTML('beforeend',`<div class="cnt">${toH(n)}</div>`);
  if(typeof uiScheduleDrawStock==='function')uiScheduleDrawStock(false);
}
function renderBoard(){
  const b=$('#board');
  if(b.classList.contains('hidden'))return;
  const goal=G.tierGoal||0;
  const rows=G.players.map(p=>({p,pts:pilePts(p)})).sort((a,b2)=>b2.pts-a.pts);
  let h=goal?`<h4>السباق نحو ${toH(goal)} نقطة 🏁</h4>`:'<h4>الصدارة الآن</h4>';
  rows.forEach((r,i)=>{
    const pct=goal?Math.min(100,Math.round(r.pts/goal*100)):0;
    const lead=i===0&&r.pts>0; // المتصدّر = الأقرب للفوز
    const barColor=lead?'var(--peach2)':'rgba(204,219,178,.5)';
    h+=`<div class="bRow${r.p.i===0?' me':''}${lead?' lead':''}"><div class="rk">${lead?'👑':toH(i+1)}</div><div class="ava">${r.p.ava}</div>
        <div class="nm" style="flex:1">${r.p.name}${r.p.team!=null&&r.p.team===G.players[0].team?' 🤝':''}${lead?' <span style="font-size:10px;color:var(--peach2);font-weight:800">الأقرب للفوز</span>':''}
          ${goal?`<div style="height:5px;border-radius:99px;background:rgba(249,244,237,.12);margin-top:4px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${barColor};border-radius:99px;transition:width .4s"></div></div>`:''}</div>
        <div class="pt">${toH(r.pts)}${goal?`<span style="display:block;font-size:9px;color:var(--mut);font-weight:700">من ${toH(goal)}</span>`:''}</div></div>`;
  });
  if(G.opts.mode==='team'){
    const t0=rows.filter(r=>r.p.team===0).reduce((a,r)=>a+r.pts,0);
    const t1=rows.filter(r=>r.p.team===1).reduce((a,r)=>a+r.pts,0);
    const my=G.players[0].team;
    h+=`<div class="tLine">فريقك ${toH(my===0?t0:t1)} — ${toH(my===0?t1:t0)} خصومكم</div>`;
  }
  b.innerHTML=h;
}
// v350 — flat, centered rows inside the existing field container. Presentation only.
// Up to 6 cards per row; 9 stays 5+4 and 12 stays 6+6 at the normal 286px width.
// More rows / smaller measured containers adapt without moving the field or player seats.
function fieldLayout(total,availableWidth=286,availableHeight=234){
  if(total<=0)return [];
  const width=Math.max(1,Number(availableWidth)||286),height=Math.max(1,(Number(availableHeight)||234)-20);
  const columns=Math.max(1,Math.min(6,Math.floor((width+2)/48))),rows=Math.ceil(total/columns);
  const gapY=Math.min(12,height/(rows*5)),lift=Math.max(0,Math.min(10,gapY-2));
  const scale=Math.min(1,width/46,(height-(rows-1)*gapY)/(rows*66));
  const w=46*scale,h=66*scale,base=Math.floor(total/rows),extra=total%rows,out=[];
  for(let row=0;row<rows;row++){
    const count=base+(row<extra?1:0),step=count>1?Math.min(w+8,(width-w)/(count-1)):0;
    for(let col=0;col<count;col++)out.push({x:(col-(count-1)/2)*step,y:(row-(rows-1)/2)*(h+gapY),r:0,scale:1,w,h,lift});
  }
  return out;
}
// اتجاهات دخول/خروج ورقة الميدان حسب المقعد (0=أنا،1=يمين،2=فوق،3=يسار) — تحاكي "نزولها" من صاحبها و"طيرانها" لمن أكلها.
// مشتركة بين الفردي والأونلاين (نفس القيم بالضبط) — الفردي يمرر رقم المقعد كما هو، والأونلاين يمرره بعد تدويره بدالة kOf ليصير نسبيًا لمقعد اللاعب.
const FIELD_DIR_XY={0:{x:0,y:210},1:{x:120,y:-150},2:{x:0,y:-250},3:{x:-120,y:-150}};

/* ====== دوال عرض مشتركة بين الفردي والأونلاين ======
   وُحّدت هنا بعد ما كانت مكرَّرة حرفيًا بين render()/renderWaqf() (الفردي) و renderOnl() (الأونلاين)،
   وهو التكرار (DRY violation) اللي كان يسبب أخطاء عند تحديث الأنيميشن أو حجم الميدان في نسخة وتُنسى الثانية.
   كل فرق سلوك فعلي بين الوضعين يُمرَّر كمعامل (callback) بدل ما يتكرر الكود نفسه. */

/**
 * يرسم أوراق الميدان المبعثرة داخل حاوية (#field أو #oField)، مع أنيميشن دخول (من جهة راميها)
 * وخروج شبَحي (نحو مقعد من أكلها). مطابق تمامًا للسلوك السابق في كلا الوضعين.
 * @param {HTMLElement} container حاوية الميدان
 * @param {Array} fieldArr أوراق الميدان الحالية
 * @param {Object} opts
 * @param {Map|null} opts.prevMap آخر Map محفوظة من نداء سابق (null/undefined بأول رسم)
 * @param {Object|null} opts.sel الورقة المختارة حاليًا
 * @param {boolean} opts.myTurn هل الدور لي الآن
 * @param {(seat:number)=>{x:number,y:number}} opts.dirFor يحوّل رقم مقعد (خام كما وصل بـ by) إلى اتجاه دخول/خروج
 * @param {number|null} opts.lastEaterSeat مقعد آخر لاعب أكل من الميدان (لاتجاه حركة الخروج)
 * @param {(fieldCard:Object)=>void} opts.onMatchClick يُستدعى عند الضغط على ورقة ميدان مطابقة والدور لي
 * @param {string} opts.emptyHtml HTML الميدان الفاضي
 * @returns {Map} خريطة جديدة يجب على المستدعي حفظها لاستخدامها بالنداء القادم
 */
function renderScatterField(container,fieldArr,opts){
  const {prevMap,sel,myTurn,dirFor,lastEaterSeat,onMatchClick,emptyHtml}=opts;
  const curIds=new Set(fieldArr.map(f=>f.id));
  const existing=new Map([...container.children].filter(el=>el.classList.contains('card')).map(el=>[el.dataset.id,el]));
  for(const child of [...container.children])if(!child.classList.contains('card')||!curIds.has(Number(child.dataset.id)))child.remove();
  const newMap=new Map(),counts={};
  for(const f of fieldArr)counts[f.rank]=(counts[f.rank]||0)+1;
  const layout=fieldLayout(fieldArr.length,container.clientWidth||286,container.clientHeight||234);
  fieldArr.forEach((f,i)=>{
    const el=existing.get(String(f.id))||cardEl(f,'sm');
    const p=layout[i],match=!!(sel&&(sel.rank===f.rank||sel.rank===JOKER)&&myTurn);
    uiTableRestingAngles(container).set(String(f.id),p.r);
    const x=p.x,y=p.y-(match?p.lift:0);
    el.style.width=p.w+'px';el.style.height=p.h+'px';
    el.style.position='absolute';el.style.left='50%';el.style.top='50%';
    el.style.zIndex=match?200:(counts[f.rank]>=2?100+i:i+1);
    el.classList.toggle('match',match);
    el.onclick=match?()=>onMatchClick(f):null;
    const finalT=`translate(-50%,-50%) translate(${x}px,${y}px) rotate(${p.r}deg) scale(${p.scale||1})`;
    el.style.transform=finalT;
    if(el.parentElement!==container)container.appendChild(el);
    newMap.set(f.id,{x,y,r:p.r,w:p.w,h:p.h,card:f});
    if(!window.UICardFlow&&prevMap&&!prevMap.has(f.id)){
      const d=dirFor(f.by)||{x:0,y:160};
      uiCardMotion(el,[
        {transform:`translate(-50%,-50%) translate(${x+d.x*.6}px,${y+d.y*.6}px) rotate(${p.r-16}deg) scale(.9)`,opacity:.25},
        {transform:`translate(-50%,-50%) translate(${x+d.x*.18}px,${y+d.y*.18-12}px) rotate(${p.r-3}deg) scale(1.07)`,opacity:1,offset:.66},
        {transform:finalT,opacity:1}
      ],{duration:390,easing:'cubic-bezier(.18,.7,.22,1)'});
    }
  });
  if(!fieldArr.length)container.innerHTML=emptyHtml;
  if(!window.UICardFlow&&prevMap&&!UI_REDUCED_MOTION.matches&&!document.hidden){
    const parent=container.parentElement;
    let layer=parent&&parent.querySelector(':scope > .fieldGhostLayer');
    if(parent&&!layer){layer=document.createElement('div');layer.className='fieldGhostLayer';layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:visible;z-index:300';parent.appendChild(layer)}
    const removed=[...prevMap].filter(([id])=>!curIds.has(id));
    removed.forEach(([id,info],i)=>{
      const d=dirFor(lastEaterSeat)||{x:0,y:160};
      const ghost=cardEl(info.card,'sm');
      ghost.style.cssText+=';position:absolute;left:50%;top:50%;width:'+(info.w||46)+'px;height:'+(info.h||66)+'px;pointer-events:none;z-index:300';
      (layer||container).appendChild(ghost);
      uiCardMotion(ghost,[
        {transform:`translate(-50%,-50%) translate(${info.x}px,${info.y}px) rotate(${info.r}deg)`,opacity:1},
        {transform:`translate(-50%,-50%) translate(${(i%4)*2}px,${-18+(i%4)*2}px) rotate(${info.r}deg) scale(1.04)`,opacity:1,offset:.38},
        {transform:`translate(-50%,-50%) translate(${d.x}px,${d.y}px) rotate(${info.r}deg) scale(.45)`,opacity:0}
      ],{duration:480,delay:Math.min(i*14,84),easing:'cubic-bezier(.35,0,.5,1)',fill:'both'},true);
    });
  }
  return newMap;
}

// اتجاه دخول كومة "وقّف" حسب مقعد صاحب كل ورقة (وحدة اتجاه فقط) — مشترك بين الفردي والأونلاين
const STACK_DIR_UNIT={0:{x:0,y:1},1:{x:1,y:0},2:{x:0,y:-1},3:{x:-1,y:0}};
const STACK_ENTER_DIST=42; // مسافة انطلاق الورقة من جهة صاحبها قبل ما تصل مركز الكومة

/** V416 TABLE 2: each card retains its own resting angle throughout the auction.
 * Only the next two real table cards contribute a small retained contact shift.
 * Rebuilding the same auction reconstructs the same overlap without stored offsets.
 */
function uiBidPoseHash(card,index){
  const text=String(card&&card.id!=null?card.id:'')+'|'+Math.max(0,Math.floor(Number(index)||0));
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)>>>0;
  hash=Math.imul(hash^(hash>>>16),2246822507)>>>0;
  return (hash^(hash>>>13))>>>0;
}
function uiBidCardPose(card,index,direction={x:0,y:1},cards=[],directionForCard=null){
  const n=Math.max(0,Math.floor(Number(index)||0)),hash=uiBidPoseHash(card,n);
  const dx=Number(direction?.x)||0,dy=Number(direction?.y)||0;
  const side=Math.abs(dx)>Math.abs(dy),sign=(side?dx:dy)<0?-1:1;
  const tilt=(hash&1?-1:1)*(5+(hash>>>4)%10);
  const pose=side?{x:sign*3+(hash>>>9)%3-1,y:(hash>>>12)%7-3,angle:(sign<0?90:-90)+tilt}
    :{x:(hash>>>9)%9-4,y:sign*20+(hash>>>12)%7-3,angle:(sign<0?180:0)+tilt};
  for(let step=1;step<=2;step++){
    const next=cards[n+step];if(!next)break;
    const h=uiBidPoseHash(next,n+step),weight=step===1?1:.45;
    const axis=(typeof directionForCard==='function'?directionForCard(next):null)||direction||{x:0,y:1};
    const ax=Number(axis.x)||0,ay=Number(axis.y)||0,length=Math.hypot(ax,ay)||1;
    const push=1.5+(h>>>5)%5*.12,cross=((h>>>11)%5-2)*.15;
    pose.x+=(-ax/length*push-ay/length*cross)*weight;
    pose.y+=(-ay/length*push+ax/length*cross)*weight;
  }
  return pose;
}

// Resting angles are presentation state, scoped to a match rather than its current holder.
const uiRestingAngles={online:{identity:null,angles:new Map()},local:{identity:null,angles:new Map()}};
function uiTableRestingAngles(container){
  const online=container.id==='oField'||container.id==='oWaqfStack';
  const state=uiRestingAngles[online?'online':'local'];
  const identity=online?ONL.room+'|'+ONL.you+'|'+(ONL.sessionMatch||''):G;
  if(state.identity!==identity){state.identity=identity;state.angles.clear();}
  return state.angles;
}
function uiBidRestingPose(container,card,index,direction,cards,directionForCard){
  const pose=uiBidCardPose(card,index,direction,cards,directionForCard),angles=uiTableRestingAngles(container),id=String(card.id);
  if(!angles.has(id)){
    // A cold online snapshot identifies captured field faces before the initial played card.
    const view=container.id==='oWaqfStack'?(window.MajabeedFinale?.presentation()?.view||ONL.view):null;
    const grabs=view?.waqf?.grabs,fromField=Number.isInteger(grabs)&&grabs>=0&&index<cards.length-1-grabs;
    const dx=Number(direction?.x)||0,dy=Number(direction?.y)||0;
    angles.set(id,fromField||card?.rank===99&&dy<0&&Math.abs(dx)<=Math.abs(dy)?0:pose.angle);
  }
  pose.angle=angles.get(id);return pose;
}

function renderBidStack(container,cards,opts){
  const {prevIds,dirForCard,size={w:54,h:77}}=opts;
  const shown=cards.slice(-8),metrics=uiPileMetrics(cards.length),start=cards.length-shown.length;
  container.classList.add('uiBidStackFlat','uiBidStackPaper','uiBidStackNatural');
  container.dataset.pileCount=String(metrics.count);
  container.style.setProperty('--ui-bid-card-w',size.w+'px');
  container.style.setProperty('--ui-bid-card-h',size.h+'px');
  container.style.setProperty('--ui-bid-stack-x','0px');
  container.style.setProperty('--ui-bid-stack-y','0px');
  container.style.setProperty('--ui-bid-stack-depth','0px');
  shown.forEach((c,i)=>{
    const ax=dirForCard(c)||{x:0,y:1},el=cardEl(c,'sm'),pose=uiBidRestingPose(container,c,start+i,ax,cards,dirForCard),dx=pose.x,dy=pose.y;
    el.style.width=size.w+'px';el.style.height=size.h+'px';
    el.style.position='absolute';el.style.zIndex=i+1;
    el.style.transformOrigin='center center';el.style.left='50%';el.style.top='50%';
    const finalT=`translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${pose.angle}deg)`;
    el.style.transform=finalT;el.style.transition='none';
    if(!window.UICardFlow&&!prevIds.has(c.id)){
      uiCardMotion(el,[
        {transform:`translate(-50%,-50%) translate(${dx+ax.x*STACK_ENTER_DIST}px,${dy+ax.y*STACK_ENTER_DIST}px) rotate(${pose.angle}deg) scale(1.06)`,opacity:1},
        {transform:finalT,opacity:1}
      ],{duration:300,easing:'cubic-bezier(.22,.7,.26,1)'});
    }
    container.appendChild(el);
  });
  return new Set(shown.map(c=>c.id));
}

/** يحسب ويطبّق التباعد الديناميكي بين أوراق اليد بحيث تملأ عرض الشاشة بالكامل (نفس المنطق بين الفردي والأونلاين) */
// REVERT — رجعنا للتخطيط المسطّح الأصلي بطلب صريح؛ الكرت 72px (كان 64px، صار 76px بجولة سابقة، الآن -5% من الحالي)
function applyHandSpacing(handEl,count){
  const cardW=72, avail=(handEl.clientWidth||Math.min(430,window.innerWidth||390))-12;
  let step=count>1?(avail-cardW)/(count-1):cardW;
  step=Math.max(26,Math.min(cardW+12,step));
  handEl.style.setProperty('--ov',((step-cardW)/2)+'px');
}

function render(){
  window.MajabeedScreenAwake?.sync();
  if(!G.players)return;
  if(typeof uiPlayerPanelsRoom==='function')uiPlayerPanelsRoom('local');
  renderDeck(); renderBoard();
  if(!G.waqf)$('#meWaqfBtn').disabled=true;
  $('#meWaqfBtn').classList.toggle('hidden',G.opts.mode==='solo');
  uiRenderMatchHeader({local:true,mode:G.opts.mode,tierKey:G.opts.tierKey,tierGoal:G.tierGoal},false);
  // المقاعد 1,2,3 (منطق مشترك مع الأونلاين عبر renderSeatCard)
  for(let i=1;i<4;i++){
    const p=G.players[i], el=$('#'+SEAT_IDS[i]), turn=G.turn===i&&G.phase==='turn';
    const isHolder=G.waqf&&!G.waqf.done&&G.waqf.holder===p.i;
    const holderVal=isHolder?G.waqf.contested.reduce((s,c)=>s+cardVal(c),0):0;
    const shown=uiAuctionPile(G.waqf||G._captureView,p.i,{top:pileTop(p),count:p.pile.length});
    const run=shown.pendingCount||topRunLen(p.pile);
    const pb=renderSeatCard(el,{
      turn,
      holderBadgeHtml:isHolder?`<div class="holderVal">${toH(holderVal)}</div>`:'',
      avaHtml:p.ava,
      nameHtml:`${p.name}${p.team!=null&&p.team===G.players[0].team?' 🤝':''}`,
      handCount:toH(p.hand.length),
      pts:toH(teamPts(p)), // FIX — كان pilePts(p): بالجماعي يعرض الآن مجموع الفريق (يطابق نسبة التعبئة)
      pct:goalPct(teamPts(p),G.tierGoal), teamScore:G.opts.mode==='team',
      pileTopCard:shown.top,pileCount:shown.count,
      pileBadgeHtml:(run>1?`<div class="runB">×${toH(run)}</div>`:'')+uiPileCountHTML(shown.count,'cnt')
    });
    uiMarkAuctionPile(pb,shown);
    if(typeof uiPaintPlayerPanel==='function')uiPaintPlayerPanel(el,{tone:i,bot:true});
  }
  // أنا
  const me=G.players[0],myTurn=G.turn===0&&G.phase==='turn'&&!G.busy;
  const id=$('#meIdent');
  id.classList.toggle('turnGlow',myTurn);
  const _av=myAvatar();const _avTxt=AV_PRO.find(a=>a.id===_av)?'🛡️':_av;
  id.innerHTML=`${myTurn?'<div class="bubble">دورك</div>':''}<div class="nm">${me.name}${me.team!=null?' 🤝':''}</div><div class="ava">${_avTxt}</div>`;
  if(typeof uiPaintPlayerPanel==='function')uiPaintPlayerPanel(id,{tone:0,uid:FB.user?.uid,self:true});
  const mp=$('#myPile');mp.innerHTML=`<span class="pts"><i class="ptsFill" style="width:${goalPct(teamPts(me),G.tierGoal)}%"></i><b>${toH(teamPts(me))} <small>${G.opts.mode==='team'?'للفريق':'نقطة'}</small></b></span>`; // FIX — كان pilePts(me) بلا تعبئة
  const shownMine=uiAuctionPile(G.waqf||G._captureView,0,{top:pileTop(me),count:me.pile.length});
  const mt=shownMine.top;
  if(mt){const w=document.createElement('div');w.style.position='relative';w.appendChild(uiPileCard(mt,shownMine.count));
    const myRun=shownMine.pendingCount||topRunLen(me.pile);
    if(myRun>1)w.insertAdjacentHTML('beforeend',`<div class="runB">×${toH(myRun)}</div>`);
    w.insertAdjacentHTML('beforeend',uiPileCountHTML(shownMine.count,'cnt'));
    uiMarkAuctionPile(w,shownMine);mp.appendChild(w)}
  // الميدان — تدخل الورقة من اتجاه من رماها وتطير بتجاه من أكلها (منطق مشترك مع الأونلاين عبر renderScatterField)
  const fld=$('#field');
  const flbl=$('#fieldLbl'); if(flbl)flbl.textContent=G.field.length?`الميدان · ${toH(G.field.length)} ورقة`:'الميدان فاضي';
  const sel=G.sel;
  G._lastFieldMap=renderScatterField(fld,G.field,{
    prevMap:G._lastFieldMap, sel, myTurn,
    dirFor:seat=>FIELD_DIR_XY[seat!=null?seat:0],
    lastEaterSeat:G.lastEater,
    onMatchClick:f=>humanEatField(sel.rank===JOKER?f.rank:sel.rank),
    emptyHtml:'<div id="fieldEmpty"></div>'
  });
  // حالة الدور: متى الأكل إجباري ومتى تُفتح كومة الشريك
  const ts=myTurn?turnState(0):{throwable:[],forced:false,allowPartner:false};
  // كومات قابلة للسرقة تتوهج، والباقي يخفت (اختبار الثانيتين)
  for(let i=1;i<4;i++){
    const pb=$('#'+SEAT_IDS[i]).querySelector('.pileBox');
    pb.classList.remove('stealable');pb.onclick=null;
    $('#'+SEAT_IDS[i]).classList.remove('dimmed');
  }
  if(sel&&myTurn){
    const tg=stealTargets(0,sel,ts.allowPartner);
    for(let i=1;i<4;i++){
      const seat=$('#'+SEAT_IDS[i]);
      if(tg.includes(i)){
        const pb=seat.querySelector('.pileBox');
        pb.classList.add('stealable');
        pb.onclick=()=>humanSteal(i);
      }else if(tg.length) seat.classList.add('dimmed');
    }
  }
  // اليد
  const hd=$('#hand');hd.innerHTML='';
  const must=myTurn&&ts.forced;
  // تباعد ديناميكي: توزيع الأوراق على كامل عرض الشاشة (منطق مشترك مع الأونلاين عبر applyHandSpacing) — REVERT
  applyHandSpacing(hd,me.hand.length);
  const handArr=sortHandPriority(me.hand); // جوكر، ثم المتكرر كمجموعة، ثم الفريد تنازليًا — الأكبر يمين (RTL)
  handArr.forEach((c,i)=>{
    const el=cardEl(c);
    el.style.zIndex=handArr.length-i; // البطاقة اليمنى تعلو، فيبين رقمها المقروء لا المقلوب
    if(sel&&sel.id===c.id)el.classList.add('sel');
    const canEat=c.rank!==JOKER&&(matchesField(c.rank)||stealTargets(0,c,ts.allowPartner).length)
              || c.rank===JOKER&&(G.field.length||stealTargets(0,c,ts.allowPartner).length);
    if(myTurn&&canEat)el.classList.add('eatable');
    el.onclick=()=>{if(!myTurn)return;SFX.tick();const wasSel=sel&&sel.id===c.id;G.sel=wasSel?null:c;if(!wasSel)closeChatPanels();render()}; // NEW CODE — إغلاق المحادثة عند تحديد ورقة جديدة فقط (.sel يتعارض z-index مع المحادثة المفتوحة)
    hd.appendChild(el);
  });
  uiPresentHand(hd);
  // مؤقت الدور: يعمل فقط في دور الإنسان
  if(myTurn){ if(!G.turnDL)startTurnTimer(); }
  else stopTurnTimer();
  // التلميح والأزرار
  const hint=$('#hint'),tb=$('#throwBtn'),cb=$('#cancelBtn');
  cb.disabled=!sel;
  if(myTurn){ // محبوس تماماً (جوكرات بلا أي هدف)؟ تجاوز تلقائي
    const anyCap=me.hand.some(c=>canFieldEat(c)||stealTargets(0,c,ts.allowPartner).length||(c.rank===JOKER&&G.field.length));
    const stuck=me.hand.length&&ts.forced&&!anyCap;
    if(stuck&&!G.autoPass){G.autoPass=true;G.timers.push(setTimeout(()=>{G.autoPass=false;passTurn(0)},1300))}
  }
  if(!myTurn){hint.innerHTML=G.phase==='turn'?`دور <b>${G.players[G.turn].name}</b>...`:'';tb.disabled=true}
  else if(!sel){
    hint.innerHTML=must?'<b>الأكل إجباري</b> — كل ورقك ياكل، ما عندك شيء ترميه'+(ts.allowPartner?' <b>(حتى كومة شريكك مفتوحة)</b>':''):'اختر ورقة من يدك';
    tb.disabled=true;
  }else{
    const fMatch=G.field.some(f=>f.rank===sel.rank)||(sel.rank===JOKER&&G.field.length>0);
    const sMatch=stealTargets(0,sel,ts.allowPartner).length;
    if(fMatch&&sMatch)hint.innerHTML=`اخترت <b>${rankAr(sel.rank)}</b> — المس الميدان لتاكل أو كومة متوهجة لتسرق كل مكشوفها`;
    else if(fMatch)hint.innerHTML=`اخترت <b>${rankAr(sel.rank)}</b> — المس المطابقة في الميدان لتاكلها`;
    else if(sMatch)hint.innerHTML=`اخترت <b>${rankAr(sel.rank)}</b> — المس الكومة المتوهجة لتسرق كل مكشوفها، أو ارمِها`;
    else if(sel.rank===JOKER)hint.innerHTML=`<b>الجوكر لا يُرمى</b> — يأكل ويوقّف فقط`;
    else hint.innerHTML=`<b>${rankAr(sel.rank)}</b> ما تطابق شيئاً — تقدر ترميها`;
    const ta=throwAllowed(0,sel);
    tb.disabled=!ta.ok;
    if(!ta.ok&&!fMatch&&!sMatch&&sel.rank!==JOKER)hint.innerHTML=`<b>${ta.why}</b>`;
    else if(!ta.ok&&fMatch)hint.innerHTML+=` · <b>الرمي مقفول لهذه الورقة</b>`;
  }
}
function humanEatField(rank){
  const sel=G.sel;if(!sel||G.busy)return;
  if(sel.rank===JOKER&&rank==null){ // جوكر على جوكر فقط
    const r=G.field.find(f=>f.rank!==JOKER); rank=r?r.rank:JOKER;
  }
  doEat(0,sel,rank??sel.rank,null);
}
function humanSteal(qi){
  const sel=G.sel;if(!sel||G.busy)return;
  doEat(0,sel,null,qi);
}

/* ---- واجهة وقّف ---- */
function renderWaqf(){
  const st=G.waqf;if(!st)return;
  $('#waqf').classList.add('uiAuctionOverlay');
  const nmStyle='color:var(--peach2);font-size:22px';
  const verb=st.holder===0?(st.src||'أكل').replace(/^أكل/,'أكلت'):(st.src||'أكل');
  const srcLine=st.lastGrab?st.lastGrab:`<b style="${nmStyle}">${G.players[st.holder].name}</b> ${verb}`;
  const endgameBadge=st.endgame?`<div style="display:inline-block;background:#c0392b;color:#fff7ef;font-weight:800;font-size:13px;border-radius:999px;padding:3px 14px;margin-bottom:6px;box-shadow:0 3px 8px rgba(0,0,0,.4)">⚡ جولة ختامية — فرصة أخيرة</div><br>`:'';
  $('#waqfWho').innerHTML=`${endgameBadge}${srcLine} — ${rankAr(st.rank)}<br><span style="font-size:14px;opacity:.85">آخر من يقول «وقّف» قبل نهاية العدّ يفوز بها</span>`;
  const ct=$('#contested');ct.innerHTML='';
  G._stackJitter=G._stackJitter||new Map(); // إزاحة/ميلان عشوائي ثابت لكل ورقة — يُحسب مرة واحدة فقط عشان الكومة ما تهتز بإعادة الرسم
  G._lastContestedIds=renderBidStack(ct,uiAuctionCards(st),{
    jitterMap:G._stackJitter,
    prevIds:G._lastContestedIds||new Set(),
    dirForCard:c=>STACK_DIR_UNIT[c.by!=null?c.by:0]
  });
  const v=st.contested.reduce((s,c)=>s+cardVal(c),0);
  $('#waqfVal').innerHTML='<span class="uiBidTotals">'+uiPileCountHTML(st.contested.length)+'<span><bdi>'+toH(v)+'</bdi> نقطة</span></span>';
  // (شارة خطفة حُذفت بناءً على طلب المستخدم)
  // زر الإنسان
  const me=G.players[0];
  const nat=me.hand.find(c=>c.rank===st.rank),jok=me.hand.find(c=>c.rank===JOKER);
  const haveCard=(nat||jok);
  // الطور الختامي: المؤهّل الوحيد هو اللاعب التالي (onlyBidder)
  const endgameBlocked=st.endgame&&st.onlyBidder!=null&&st.onlyBidder!==0;
  const can=!st.endgameGrabbed&&st.holder!==0&&haveCard&&!endgameBlocked;
  $('#waqfBtn').classList.toggle('hidden',!can);
  $('#waqfNo').classList.add('hidden');
  $('#waqfNo').textContent='';
  if(can){
    const mkCard=c=>{const ce=cardEl(c,'sm');ce.style.width='38px';ce.style.height='54px';ce.style.boxShadow='0 3px 8px rgba(0,0,0,.5)';return ce};
    const jokSlot=$('#waqfCardJok'),natSlot=$('#waqfCardNat'),box=$('#waqfBtn');
    jokSlot.innerHTML='';natSlot.innerHTML='';
    jokSlot.classList.toggle('hidden',!jok);
    natSlot.classList.toggle('hidden',!nat);
    if(jok){jokSlot.appendChild(mkCard(jok));jokSlot.onclick=()=>humanBid(jok)}
    if(nat){natSlot.appendChild(mkCard(nat));natSlot.onclick=()=>humanBid(nat)}
    $('#waqfBidCnt').textContent=toH(st.contested.length)+' ورقة';
    const only=(jok&&!nat)?jok:((nat&&!jok)?nat:null);
    box.style.cursor=only?'pointer':'default';
    box.onclick=only?(()=>humanBid(only)):null;
  }
  $('#meWaqfBtn').disabled=!can;
  $('#cdWrap').classList.toggle('hidden',!!st.endgameGrabbed);
  $('#cdNum').classList.toggle('hidden',!!st.endgameGrabbed);
  if(!st.endgameGrabbed)renderWaqfTimer();
}
function renderWaqfTimer(){
  const st=G.waqf;if(!st)return;
  const pct=Math.max(0,st.t/5*100);
  $('#cdBar').style.width=pct+'%';
  const bar=$('#cdBar'),num=$('#cdNum');
  if(st.t>3){bar.style.background='linear-gradient(90deg,#3a9d5c,#7bc47f)';num.style.color='#a8e6b8'}
  else if(st.t>1.5){bar.style.background='linear-gradient(90deg,#d67f48,#f6c14d)';num.style.color='#ffd98f'}
  else{bar.style.background='linear-gradient(90deg,#c0392b,#e2604a)';num.style.color='#ff8a70'}
  num.classList.toggle('crit',st.t<=2);
  $('#cdNum').textContent=toH(Math.max(0,Math.ceil(st.t)))+' ث';
}

/* ================= الإعداد والتشغيل ================= */
const opts={mode:'solo',diff:'med',name:''};
function segWire(id,key,cast){
  $('#'+id).addEventListener('click',e=>{
    const b=e.target.closest('.seg');if(!b)return;
    for(const s of $('#'+id).children)s.classList.remove('on');
    b.classList.add('on');opts[key]=cast?cast(b.dataset.v):b.dataset.v;
  });
}
segWire('modeSeg','mode');
$('#startBtn').onclick=()=>{if(!window.MajabeedContentFilter.allow($('#nameIn').value,'name',toast2))return;ac();opts.name=$('#nameIn').value.trim()||'أنت';try{localStorage.setItem('wb-opts',JSON.stringify(opts))}catch(e){};newGame({...opts})};
$('#sndBtn').onclick=()=>{muted=!muted;uiSoundButtons();if(!muted){ac();SFX.tick()}};
$('#throwBtn').onclick=()=>{if(G.sel&&!G.busy&&G.turn===0&&G.phase==='turn'){const ta=throwAllowed(0,G.sel);if(ta.ok)doThrow(0,G.sel)}};
$('#cancelBtn').onclick=()=>{G.sel=null;render()};
$('#meWaqfBtn').onclick=()=>{if(!$('#meWaqfBtn').disabled)humanBid()};
$('#boardBtn').onclick=()=>{const b=$('#board');b.classList.toggle('hidden');renderBoard()};
$('#rankCard').onclick=()=>{SFX.tick();openRanksModal()};
$('#ranksClose').onclick=closeRanksModal;
$('#ranksModal').addEventListener('keydown',ranksModalKeydown);
let HELP_KIND='bug';
$('#hHelp').onclick=()=>{ $('#helpText').value=''; $('#helpModal').classList.remove('hidden'); };
$('#helpClose').onclick=()=>$('#helpModal').classList.add('hidden');
document.querySelectorAll('#helpKindTabs .helpTab').forEach(b=>{
  b.onclick=()=>{
    HELP_KIND=b.dataset.hk;
    document.querySelectorAll('#helpKindTabs .helpTab').forEach(x=>{
      const on=x===b; x.style.background=on?'#5e2f0e':'#f0e3cc'; x.style.color=on?'#fff7ef':'#8a6a4a';
    });
  };
});
$('#helpSubmit').onclick=async()=>{
  const text=$('#helpText').value.trim();
  if(!text){toast2('اكتب رسالتك أول');return}
  if(!(await ensureFB())||!FB.user){toast2('سجّل دخولك أول');return}
  const btn=$('#helpSubmit'); btn.disabled=true; btn.textContent='...جارٍ الإرسال';
  const ok=await WBMsg.sendReport('feedback',{category:HELP_KIND, text:text.slice(0,500)});
  btn.disabled=false; btn.textContent='إرسال';
  if(ok){ toast2('وصلتنا رسالتك، شكرًا لك 🙏'); $('#helpModal').classList.add('hidden'); }
  else toast2('تعذّر الإرسال، حاول مرة ثانية');
};
$('#againBtn').onclick=()=>newGame({...G.opts});
$('#menuBtn').onclick=()=>{G.timers.forEach(clearTimeout);stopTurnTimer&&stopTurnTimer();goHome()};
$('#exitBtn').onclick=()=>{G.timers.forEach(clearTimeout);stopTurnTimer();goHome()};


/* ================= الأونلاين — مبارزة 1v1 ================= */
function uiFriendlyEconomy(value){
  return value&&value.version===369&&value.ranked===false&&value.chargeUnit==='session'&&value.rewardUnit==='round'&&['creatorFee','entryFee','winGold'].every(key=>Number.isSafeInteger(value[key])&&value[key]>=0)?value:null;
}
// A read-only quote precedes every new paid participation intent, including invitation links.
const UI_FRIENDLY_ENTRY={serial:0,controller:null,approval:null,room:null,viewerReturn:null};
// V381: account-bound resume preference; never an authorization or fee receipt.
function uiRoomPreference(room,{allowExpired=false}={}){
  try{const value=JSON.parse(localStorage.getItem('wb-room-resume-v381-'+FB.user?.uid)||'null');
    return value&&value.room===room&&(allowExpired||Date.now()-value.at<3*60*60*1000)?value:null;
  }catch(_){return null;}
}
function uiRememberRoom(room,mode){
  if(!FB.user?.uid||!room)return;
  try{localStorage.setItem('wb-room-resume-v381-'+FB.user.uid,JSON.stringify({room,mode,at:Date.now()}));}catch(_){}
}
function uiClearRoomRoute(){
  const params=new URLSearchParams(location.search);
  if(!params.has('room')&&!params.has('spectate'))return;
  params.delete('room');params.delete('spectate');
  history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():'')+location.hash);
}
function uiFreshLinkedRoom(cloud){
  const room=new URLSearchParams(location.search).get('room');
  if(!room)return null;
  // A fresh invitation can still be opened; a saved last-table URL is not a new invitation.
  if(uiRoomPreference(room,{allowExpired:true})||cloud?.activeRoom===room){uiClearRoomRoute();return null;}
  return room;
}
function uiFriendlyEntryCancel(clearRoom=false){
  const state=UI_FRIENDLY_ENTRY,room=state.room;
  state.serial++;state.controller?.abort();state.controller=null;state.approval=null;state.room=null;state.viewerReturn=null;
  document.getElementById('uiFriendlyEntry')?.remove();
  if(clearRoom&&room){
    uiRememberRoom(room,'dismissed');
    const params=new URLSearchParams(location.search);
    if(params.get('room')===room){params.delete('room');params.delete('spectate');history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():'')+location.hash);}
  }
}
function uiFriendlyEntryExit(){
  const viewer=UI_FRIENDLY_ENTRY.viewerReturn;
  const returnToViewer=!!(viewer&&FB.user?.uid===viewer.uid&&ONL.active&&ONL.spectateOnly&&ONL.room===viewer.room&&ONL.generation===viewer.generation);
  uiFriendlyEntryCancel(!returnToViewer);
  if(returnToViewer){
    const params=new URLSearchParams(location.search);params.set('room',viewer.room);params.set('spectate','1');
    history.replaceState(null,'',location.pathname+'?'+params.toString()+location.hash);
    show('onl');uiRenderSpectatorJoin(ONL.view,false);return;
  }
  if(!ONL.active&&!MATCH.on){
    document.getElementById('pageLoader')?.classList.add('hidden');
    if(FB.user)goHome();else show('welcome');
  }
}
// An unfinished choice is not a joined table. Discard it when leaving the app.
function uiFriendlyEntryBackground(){if(document.getElementById('uiFriendlyEntry'))uiFriendlyEntryExit();}
document.addEventListener('visibilitychange',()=>{if(document.hidden)uiFriendlyEntryBackground();});
window.addEventListener('pagehide',uiFriendlyEntryBackground);
window.addEventListener('pageshow',()=>{if(document.getElementById('uiFriendlyEntry')&&new URLSearchParams(location.search).get('room')!==UI_FRIENDLY_ENTRY.room)uiFriendlyEntryExit();});
window.addEventListener('popstate',()=>{if(document.getElementById('uiFriendlyEntry'))uiFriendlyEntryExit();});
function uiFriendlyEntryAllowed(room,spectate){
  if(spectate||UIFriendlyDuel.room(room)||/^(pub-|lg-|cup-|cm-)/.test(room)){UI_FRIENDLY_ENTRY.approval=null;ONL.friendlyEconomyVersion=null;ONL.friendlyJoinIntent=null;return true;}
  const approval=UI_FRIENDLY_ENTRY.approval;
  if(approval?.room===room&&approval.uid===FB.user?.uid&&approval.playerId===localStorage.getItem('wb-player-id')){ONL.friendlyEconomyVersion=approval.version||null;ONL.friendlyJoinIntent=approval.policy?{...approval,sent:false}:null;UI_FRIENDLY_ENTRY.approval=null;return true;}
  return false;
}
async function uiFriendlyEntryOpen(room,{restore=false,fromSpectator=false}={}){
  if(fromSpectator&&(room!==ONL.room||!uiSpectatorCanJoin()))return;
  uiFriendlyEntryCancel();
  const user=FB.user;if(!user){toast2('سجّل الدخول للانضمام إلى الجلسة');return;}
  const viewerGeneration=ONL.generation;
  if(fromSpectator)UI_FRIENDLY_ENTRY.viewerReturn={room,uid:user.uid,generation:viewerGeneration};else goHome();
  UI_FRIENDLY_ENTRY.room=room;
  let playerId=localStorage.getItem('wb-player-id')||sessionStorage.getItem('wb-player-id');
  if(!playerId)playerId='p-'+Math.random().toString(36).slice(2,10);
  localStorage.setItem('wb-player-id',playerId);
  const serial=UI_FRIENDLY_ENTRY.serial,uid=user.uid,controller=new AbortController();UI_FRIENDLY_ENTRY.controller=controller;
  const modal=document.createElement('div');modal.id='uiFriendlyEntry';modal.dataset.room=room;modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label','المشاركة في الجلسة');
  modal.style.cssText='position:fixed;inset:0;z-index:9998;background:rgba(5,22,17,.82);display:flex;align-items:center;justify-content:center;padding:24px;direction:rtl';
  modal.innerHTML='<div style="width:min(100%,360px);border:1px solid #d8bf7b;border-radius:24px;background:#123a2d;color:#f8edcf;padding:24px;text-align:center;box-shadow:0 18px 60px #0005"><h3 style="margin:0 0 14px">طاولة الأصدقاء</h3><p id="uiFriendlyEntryText" role="status" style="line-height:1.9;margin:0 0 18px">جارٍ فتح الجلسة…</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button id="uiFriendlyEntryPlay" class="btn primary" hidden>المشاركة</button><button id="uiFriendlyEntryRetry" class="btn" hidden>إعادة التحقق</button><button id="uiFriendlyEntryWatch" class="btn" hidden>مشاهدة مجانًا</button><button id="uiFriendlyEntryBack" class="btn">رجوع</button></div></div>';
  document.body.appendChild(modal);
  if(fromSpectator)uiRenderSpectatorJoin(ONL.view,false);
  document.getElementById('uiFriendlyEntryBack').onclick=uiFriendlyEntryExit;
  const current=()=>UI_FRIENDLY_ENTRY.serial===serial&&FB.user?.uid===uid&&new URLSearchParams(location.search).get('room')===room&&!controller.signal.aborted&&(!fromSpectator||(ONL.active&&ONL.spectateOnly&&ONL.room===room&&ONL.generation===viewerGeneration));
  let quotedPolicy=null,quotedMatchId=null,quotedParticipationId=null,participationAllowed=false;
  document.getElementById('uiFriendlyEntryRetry').onclick=()=>{if(current())uiFriendlyEntryOpen(room,{restore,fromSpectator});};
  const enter=spectate=>{
    if(!current()){if(UI_FRIENDLY_ENTRY.serial===serial)uiFriendlyEntryExit();return;}
    if(!spectate&&!participationAllowed)return;
    if(fromSpectator&&!spectate&&!uiSpectatorCanJoin()){uiFriendlyEntryExit();toast2('المقعد غير متاح الآن؛ يمكنك متابعة المشاهدة والمحاولة عند توفره');return;}
    if(fromSpectator){
      if(spectate){uiFriendlyEntryExit();return;}
      const approval={uid,room,playerId,version:quotedPolicy?.version,policy:quotedPolicy,matchId:quotedMatchId,participationId:quotedParticipationId};
      uiFriendlyEntryCancel();uiRequestSpectatorSeat(approval);return;
    }
    uiFriendlyEntryCancel();
    const params=new URLSearchParams(location.search);if(spectate)params.set('spectate','1');else params.delete('spectate');
    history.replaceState(null,'',location.pathname+'?'+params.toString());
    UI_FRIENDLY_ENTRY.approval=spectate?null:{uid,room,playerId,version:quotedPolicy?.version,policy:quotedPolicy,matchId:quotedMatchId,participationId:quotedParticipationId};
    if(fromSpectator)uiRenderSpectatorJoin(ONL.view,false);
    enterOnline();
  };
  let timer,abort;
  try{
    const operation=(async()=>{const idToken=await user.getIdToken();if(!current())return null;const response=await fetch('https://'+GAME_SRV+'/friendly-entry-info',{method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,body:JSON.stringify({idToken,room,playerId,freeFriendly:1})});const data=await response.json();if(data.error==='FRIENDLY_KICKED'){if(current()){uiFriendlyEntryExit();toast2('تم طردك من هذه الجلسة، ولا يمكنك الانضمام إليها مجددًا');}return null;}if(!response.ok)throw Error('entry info failed');return data;})();
    const info=await Promise.race([operation,new Promise((_,reject)=>{abort=()=>reject(Error('entry info aborted'));controller.signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>controller.abort(),15000);})]);
    if(!current())return;
    if(!info?.ok||info.room!==room||typeof info.exists!=='boolean'||!Number.isSafeInteger(info.entryAmount)||info.entryAmount<0)throw Error('invalid entry info');
    if(!info.exists||info.status==='closed'){uiFriendlyEntryExit();toast2('هذه الجلسة غير متاحة الآن؛ اختر جلسة جديدة');return;}
    const policy=uiFriendlyEconomy(info.friendlyEconomy);if(info.friendlyEconomy&&(!policy||typeof info.friendlyMatchId!=='string'||!info.friendlyMatchId||info.friendlyMatchId.length>240||typeof info.friendlyParticipationId!=='string'||!/^[-A-Za-z0-9_]{1,160}$/.test(info.friendlyParticipationId)))throw Error('unsupported session policy');quotedPolicy=policy;quotedMatchId=policy?info.friendlyMatchId:null;quotedParticipationId=policy?info.friendlyParticipationId:null;
    const admission=info.admission;
    if(admission!==undefined&&(!admission||typeof admission.allowed!=='boolean'||admission.amount!==info.entryAmount||!['allowed','insufficient_gold','wallet_pending','room_changed'].includes(admission.code)||admission.allowed!==(admission.code==='allowed')))throw Error('invalid admission quote');
    const watch=document.getElementById('uiFriendlyEntryWatch');watch.hidden=false;watch.onclick=()=>enter(true);
    if(admission?.allowed===false){
      const text=document.getElementById('uiFriendlyEntryText'),play=document.getElementById('uiFriendlyEntryPlay');play.hidden=true;play.disabled=true;play.onclick=null;
      text.textContent=admission.code==='insufficient_gold'?'رصيدك لا يكفي لدخول الجلسة. رسوم الدخول '+toH(admission.amount)+' ذهب'+(Number.isSafeInteger(admission.balance)?'، ورصيدك '+toH(admission.balance)+' ذهب.':'.'):admission.code==='room_changed'?'تغيّرت الجلسة؛ أعد التحقق قبل المشاركة.':'تعذّر التحقق من رصيدك الآن؛ أعد التحقق قبل المشاركة.';
      document.getElementById('uiFriendlyEntryRetry').hidden=false;return;
    }
    participationAllowed=true;
    if(restore&&policy&&info.paid!==true){uiFriendlyEntryExit();return;}
    if(!policy||info.paid===true||policy.freeParticipation===true){enter(false);return;}
    document.getElementById('uiFriendlyEntryText').innerHTML=(info.entryAmount===0?(info.creator?'إنشاء الجلسة مجاني.':'الانضمام مجاني.'):'رسوم '+(info.creator?'إنشاء الجلسة':'مشاركتك')+' <bdi dir="ltr" style="font-weight:900">'+toH(info.entryAmount)+'</bdi> ذهب، مرة واحدة للجلسة.')+'<br><small>'+(info.entryAmount===0?'':'تُخصم عند أول مشاركة. ')+'مكافأة كل فائز <bdi dir="ltr">'+toH(policy.winGold)+'</bdi> ذهب لكل جولة، دون نقاط تنافسية.</small>';
    const play=document.getElementById('uiFriendlyEntryPlay');play.hidden=false;play.textContent=info.entryAmount===0?'الانضمام مجانًا':'المشاركة · '+toH(info.entryAmount)+' ذهب';play.onclick=()=>enter(false);
  }catch(_){if(UI_FRIENDLY_ENTRY.serial===serial&&FB.user?.uid===uid){if(restore){uiFriendlyEntryExit();toast2('تعذّرت استعادة الجلسة؛ يمكنك فتحها من الجلسات النشطة');}else{const text=document.getElementById('uiFriendlyEntryText');if(text)text.textContent='تعذّر التحقق من توفر الجلسة؛ حاول مجددًا.';const retry=document.getElementById('uiFriendlyEntryRetry');if(retry)retry.hidden=false;}}}
  finally{clearTimeout(timer);if(abort)controller.signal.removeEventListener('abort',abort);if(UI_FRIENDLY_ENTRY.serial===serial)UI_FRIENDLY_ENTRY.controller=null;}
}
const ONL={ws:null,room:null,view:null,status:null,you:null,seats:[],result:null,transport:'ws',wsFails:0,queue:[],pollSeq:0,pollGen:0,
           offset:0,sel:null,iv:null,active:false,joined:false,namedSent:false,generation:0,paymentPending:false,
           lastAuto:{settle:0,timeout:0},lastLog:''};
// v367: only the currently selected room/transport may change the online UI.
const UI_WALLET={uid:null,version:'',revision:0,lastSnapshot:null,refreshKey:null,profileStartedAt:0,expectedGold:null,expectedRank:null};
const UI_WALLET_SYNC={key:null,timer:null,attempt:0,sentAt:0};
function uiWalletTimestamp(value){
  const m=typeof value==='string'&&value.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,9}))?Z$/);
  return m&&Number.isFinite(Date.parse(value))?m[1]+'.'+(m[2]||'').padEnd(9,'0')+'Z':'';
}
function uiWalletForAccount(uid){
  if(UI_WALLET.uid!==uid){UI_WALLET.uid=uid;UI_WALLET.version='';UI_WALLET.revision++;UI_WALLET.lastSnapshot=null;UI_WALLET.refreshKey=null;UI_WALLET.profileStartedAt=0;UI_WALLET.expectedGold=null;UI_WALLET.expectedRank=null;}
  return UI_WALLET.revision;
}
function uiWalletRememberProfile(startedAt){UI_WALLET.profileStartedAt=startedAt;UI_WALLET.expectedGold=ST.n('gold');UI_WALLET.expectedRank=ST.n('rank');UI_WALLET.lastSnapshot=null;}
function uiWalletRender(){
  for(const id of ['hGold','shopGold','tiersGold']){const el=document.getElementById(id);if(el)el.textContent=ST.n('gold').toLocaleString('en');}
  const rank=document.getElementById('hRankBadge');if(rank)rank.innerHTML=rankBadgeHTML(ST.n('rank'),12);
  refreshRankCard();
}
function uiReceiveWallet(wallet,freshRead){
  const uid=FB.user?.uid,version=uiWalletTimestamp(wallet?.updatedAt);
  if(!uid||wallet?.uid!==uid||!version||!Number.isSafeInteger(wallet.gold)||wallet.gold<0||!Number.isSafeInteger(wallet.rank)||wallet.rank<0)return false;
  uiWalletForAccount(uid);
  const fresh=!!(freshRead&&wallet.source==='server-read'&&freshRead.uid===uid);
  if(fresh&&(freshRead.revision!==UI_WALLET.revision||freshRead.gold!==ST.n('gold')||freshRead.rank!==ST.n('rank')))return false;
  if(version<UI_WALLET.version||(!fresh&&version===UI_WALLET.version))return false;
  UI_WALLET.version=version;UI_WALLET.revision++;
  // Durable receipt replays may predate unrelated purchases. Refresh once instead of painting an old total.
  const age=Number(wallet.serverNow)-Date.parse(wallet.updatedAt);
  const newerProfile=UI_WALLET.profileStartedAt>0&&age>=Math.max(0,Date.now()-UI_WALLET.profileStartedAt);
  const externalChange=UI_WALLET.expectedGold!==null&&(UI_WALLET.expectedGold!==ST.n('gold')||UI_WALLET.expectedRank!==ST.n('rank'));
  if(!fresh&&(!Number.isFinite(age)||age>10000||age< -1000||newerProfile||externalChange)){
    UI_WALLET.lastSnapshot=null;
    if(UI_WALLET.refreshKey!==version){UI_WALLET.refreshKey=version;queueMicrotask(()=>{if(FB.user?.uid===uid)pullServerStats(0);});}
    return false;
  }
  UI_WALLET.lastSnapshot=wallet;
  localStorage.setItem('wb-gold',String(wallet.gold));localStorage.setItem('wb-rank',String(wallet.rank));
  UI_WALLET.expectedGold=wallet.gold;UI_WALLET.expectedRank=wallet.rank;
  if(fresh)UI_WALLET.profileStartedAt=freshRead.startedAt;
  uiWalletRender();
  if(typeof uiResultWallet==='function')uiResultWallet(wallet);
  return true;
}
// v368: an explicit departure leaves a small, account-bound financial follow-up, never a game connection.
const UI_HOME_WALLET={uid:null,generation:0,items:[],timer:null,controller:null,inflight:null,paused:false};
function uiHomeWalletValid(item,uid){
  const roomPattern=item?.kind==='friendly'?/^(?!pub-)[A-Za-z0-9_-]{1,160}$/:/^pub-[A-Za-z0-9_-]{1,160}$/;
  if(item?.kind==='friendly'&&(typeof item.participationId!=='string'||!/^[-A-Za-z0-9_]{1,160}$/.test(item.participationId)))return false;
  return !!(item&&(!item.kind||item.kind==='competitive'||item.kind==='friendly')&&item.uid===uid&&typeof item.room==='string'&&roomPattern.test(item.room)&&typeof item.playerId==='string'&&/^p-[A-Za-z0-9_-]{1,60}$/.test(item.playerId)&&typeof item.matchId==='string'&&item.matchId.length>0&&item.matchId.length<=240&&Number.isFinite(item.at));
}
function uiHomeWalletSave(){
  const h=UI_HOME_WALLET;if(!h.uid)return;
  try{
    const key='wb-competitive-wallet-pending-'+h.uid;
    if(h.items.length)localStorage.setItem(key,JSON.stringify(h.items.map(({uid,room,playerId,matchId,at,kind,participationId})=>({uid,room,playerId,matchId,at,...(kind?{kind}:{}),...(participationId?{participationId}:{})}))));
    else localStorage.removeItem(key);
  }catch(_){}
}
function uiHomeWalletPause(){
  const h=UI_HOME_WALLET;clearTimeout(h.timer);h.timer=null;h.generation++;h.paused=true;
  if(h.controller)h.controller.abort();h.controller=null;h.inflight=null;
  uiHomeWalletRender();
}
function uiHomeWalletAccount(uid){
  const h=UI_HOME_WALLET;if(h.uid===uid)return;
  uiHomeWalletPause();h.uid=uid||null;h.items=[];h.paused=false;
  if(uid){try{const saved=JSON.parse(localStorage.getItem('wb-competitive-wallet-pending-'+uid)||'[]');if(Array.isArray(saved))h.items=saved.filter(x=>uiHomeWalletValid(x,uid)).map(x=>({...x,attempt:0,nextAt:0}));}catch(_){}}
  uiHomeWalletRender();
}
function uiHomeWalletLeavingRoom(room){return !!(FB.user?.uid&&UI_HOME_WALLET.uid===FB.user.uid&&UI_HOME_WALLET.items.some(item=>item.room===room));}
function uiHomeWalletHasPending(){return !!(FB.user?.uid&&UI_HOME_WALLET.uid===FB.user.uid&&UI_HOME_WALLET.items.length);}
function uiHomeWalletRender(){
  const status=document.getElementById('hWalletPending'),button=document.getElementById('hGoldBtn');if(!status||!button)return;
  const pending=uiHomeWalletHasPending();status.hidden=!pending;
  if(pending){
    status.textContent=UI_HOME_WALLET.inflight?'جارٍ التحقق من تسوية سابقة…':UI_HOME_WALLET.items.every(x=>x.attempt>=4)?'تسوية سابقة معلّقة · إعادة المحاولة':'تسوية سابقة قيد التحقق · تحديث';
    button.setAttribute('aria-label','رصيد الذهب؛ توجد تسوية مباراة سابقة قيد التحقق، اضغط لتحديث الرصيد وإعادة المحاولة');
  }else button.removeAttribute('aria-label');
}
function uiHomeWalletTrackLeave(){
  const uid=FB.user?.uid;
  const friendly=!!uiFriendlyEconomy(ONL.friendlyEconomy),matchId=friendly?ONL.friendlyMatchId:ONL.competitiveMatchId;
  const admission=uiSpectatorAdmissionContext(),joiningSpectator=!!admission;
  if(!ONL.active||!uid||ONL.cup||ONL.league||ONL.tournament||ONL.spectateOnly&&!joiningSpectator||!matchId)return false;
  const shown=typeof UI_RESULT!=='undefined'?UI_RESULT.online:null,snapshot=UI_WALLET.lastSnapshot;
  const displayed=!!ONL.reward?.key&&((snapshot&&snapshot.resultKey===ONL.reward.key&&snapshot.uid===uid&&snapshot.gold===ST.n('gold')&&snapshot.rank===ST.n('rank'))||
    (shown?.synced&&shown.uid===uid&&shown.rewardKey===ONL.reward?.key&&shown.current.gold===ST.n('gold')&&shown.current.rank===ST.n('rank')));
  if(ONL.status==='over'&&ONL.reward?.status==='confirmed'&&!ONL.paymentPending&&displayed)return false;
  const localStart=friendly&&ONL.status==='lobby'&&typeof UI_SESSION_START!=='undefined'&&(UI_SESSION_START.pending===true||UI_SESSION_START.requested===true);
  const joining=friendly&&(joiningSpectator||ONL.status===null&&ONL.friendlyJoinIntent?.sent===true&&ONL.friendlyJoinIntent.uid===uid&&ONL.friendlyJoinIntent.room===ONL.room);
  const own=joining||localStart||ONL.paymentPending||ONL.seats?.includes(ONL.you)||ONL.result?.scores?.[ONL.you]||ONL.reward?.entry||ONL.room?.startsWith('pub-live-');
  if(!own||(!joining&&!['playing','over','closed'].includes(ONL.status)&&!(friendly&&ONL.status==='lobby'&&(ONL.paymentPending||localStart))))return false;
  const item={uid,room:ONL.room,playerId:ONL.pid,matchId:admission?.matchId||matchId,kind:friendly?'friendly':'competitive',...(friendly?{participationId:admission?.participationId||ONL.friendlyParticipationId}:{}),at:Date.now(),attempt:0,nextAt:0};
  if(!uiHomeWalletValid(item,uid))return false;
  uiHomeWalletAccount(uid);
  if(!UI_HOME_WALLET.items.some(x=>x.room===item.room&&x.matchId===item.matchId&&x.participationId===item.participationId))UI_HOME_WALLET.items.push(item);
  uiHomeWalletSave();uiHomeWalletRender();return true;
}
function uiHomeWalletResume(retry=false){
  const h=UI_HOME_WALLET;uiHomeWalletAccount(FB.user?.uid||null);
  if(!h.uid||!h.items.length||document.hidden||navigator.onLine===false){uiHomeWalletRender();return;}
  const restart=retry||h.paused;h.paused=false;
  if(restart){clearTimeout(h.timer);h.timer=null;for(const item of h.items){item.attempt=0;item.nextAt=0;}}
  if(h.inflight||h.timer)return;
  const item=h.items.filter(x=>x.attempt<4).sort((a,b)=>a.nextAt-b.nextAt||a.at-b.at)[0];
  if(!item){uiHomeWalletRender();return;}
  const wait=Math.max(0,item.nextAt-Date.now());
  if(wait){h.timer=setTimeout(()=>{h.timer=null;uiHomeWalletResume();},wait);return;}
  uiHomeWalletRequest(item);
}
async function uiHomeWalletRequest(item){
  const h=UI_HOME_WALLET,user=FB.user;
  if(h.inflight||!user||h.uid!==user.uid||!h.items.includes(item)||document.hidden||navigator.onLine===false)return;
  const generation=h.generation,uid=user.uid,revision=uiWalletForAccount(uid),startedAt=Date.now();
  const read={uid,revision,startedAt,gold:ST.n('gold'),rank:ST.n('rank')};
  const controller=new AbortController();h.controller=controller;h.inflight=item;item.attempt++;uiHomeWalletRender();
  const current=()=>h.generation===generation&&h.uid===uid&&FB.user?.uid===uid&&h.items.includes(item)&&h.inflight===item;
  let timer,abort;
  try{
    const operation=(async()=>{
      const idToken=await uiBoundedIdToken(user);
      if(!current()||controller.signal.aborted)return null;
      const response=await fetch('https://'+GAME_SRV+(item.kind==='friendly'?'/friendly-wallet-sync':'/competitive-wallet-sync'),{method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,body:JSON.stringify({idToken,room:item.room,playerId:item.playerId,matchId:item.matchId,leave:true,...(item.kind==='friendly'?{friendlyParticipationId:item.participationId}:{})})});
      const data=await response.json();if(!response.ok)throw Error('wallet follow-up failed');return data;
    })();
    const data=await Promise.race([operation,new Promise((_,reject)=>{abort=()=>reject(Error('wallet follow-up aborted'));controller.signal.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>controller.abort(),20000);})]);
    if(!current()||controller.signal.aborted)return;
    if(!data?.ok||typeof data.pending!=='boolean'||data.room!==item.room||data.matchId!==item.matchId||(item.kind==='friendly'&&data.friendlyParticipationId!==item.participationId)||data.wallet?.uid!==uid||data.wallet.source!=='server-read'||!uiWalletTimestamp(data.wallet.updatedAt)||!Number.isSafeInteger(data.wallet.gold)||data.wallet.gold<0||!Number.isSafeInteger(data.wallet.rank)||data.wallet.rank<0)throw Error('invalid wallet follow-up');
    const applied=uiReceiveWallet(data.wallet,read),accepted=UI_WALLET.lastSnapshot;
    const newerAccepted=accepted?.uid===uid&&uiWalletTimestamp(accepted.updatedAt)>=uiWalletTimestamp(data.wallet.updatedAt)&&accepted.gold===ST.n('gold')&&accepted.rank===ST.n('rank');
    // A finance ACK alone is not proof that the displayed total is current; retry a rejected stale read.
    if(!data.pending&&(applied||newerAccepted)){h.items=h.items.filter(x=>x!==item);uiHomeWalletSave();}
  }catch(_){/* Keep the persisted intent and the visible retry; never invent a completed balance. */}
  finally{
    clearTimeout(timer);if(abort)controller.signal.removeEventListener('abort',abort);
    if(h.generation===generation&&h.inflight===item){
      h.inflight=null;h.controller=null;
      if(h.items.includes(item)&&item.attempt<4)item.nextAt=Date.now()+[2000,5000,10000][item.attempt-1];
      uiHomeWalletRender();uiHomeWalletResume();
    }
  }
}
window.addEventListener('online',()=>uiHomeWalletResume());
window.addEventListener('offline',()=>uiHomeWalletPause());
window.addEventListener('pagehide',()=>uiHomeWalletPause());
window.addEventListener('pageshow',()=>uiHomeWalletResume());
document.addEventListener('visibilitychange',()=>document.hidden?uiHomeWalletPause():uiHomeWalletResume());
function uiWalletSyncStop(){clearTimeout(UI_WALLET_SYNC.timer);UI_WALLET_SYNC.timer=null;UI_WALLET_SYNC.key=null;UI_WALLET_SYNC.attempt=0;}
function uiRequestWalletSync(){
  if(!ONL.active||Date.now()-UI_WALLET_SYNC.sentAt<1000)return;
  UI_WALLET_SYNC.sentAt=Date.now();oSend({type:'wallet-sync'});
}
function uiWalletSyncPlan(){
  const pending=ONL.paymentPending||ONL.reward?.status==='pending';
  if(!ONL.active||!pending){uiWalletSyncStop();return;}
  const key=ONL.generation+'|'+ONL.room+'|'+(ONL.reward?.key||'entry');
  if(UI_WALLET_SYNC.key!==key){uiWalletSyncStop();UI_WALLET_SYNC.key=key;}
  if(UI_WALLET_SYNC.timer||UI_WALLET_SYNC.attempt>=3)return;
  const generation=ONL.generation,room=ONL.room;
  UI_WALLET_SYNC.timer=setTimeout(()=>{
    UI_WALLET_SYNC.timer=null;
    if(!oSessionCurrent(generation,room)||UI_WALLET_SYNC.key!==key)return;
    UI_WALLET_SYNC.attempt++;uiRequestWalletSync();uiWalletSyncPlan();
  },[2000,5000,10000][UI_WALLET_SYNC.attempt]);
}
function oSessionCurrent(generation,room){return ONL.active&&ONL.generation===generation&&ONL.room===room;}
function oReconnectClear(){
  clearTimeout(ONL.joinTimer);clearTimeout(ONL.reconnectTimer);ONL.joinTimer=null;ONL.reconnectTimer=null;
  ONL.reconnectAttempts=0;ONL.reconnectUntil=0;
  document.getElementById('uiOnlineReconnect')?.remove();
}
function oArmJoinDeadline(current){
  clearTimeout(ONL.joinTimer);clearTimeout(ONL.reconnectTimer);ONL.reconnectTimer=null;
  if(ONL.status===null)return;
  if(!ONL.reconnectUntil)ONL.reconnectUntil=Date.now()+40000;
  ONL.joinTimer=setTimeout(()=>{if(current()&&!ONL.stateReady)oReconnectJoinFailed('تعذّر تأكيد الاتصال. تحقق من الشبكة ثم أعد المحاولة.');},Math.max(0,Math.min(15000,ONL.reconnectUntil-Date.now())));
}
function oReconnectJoinFailed(message,automatic=true){
  if(!ONL.active)return;
  if(ONL.status===null){uiOnlineEntryFailed(message);return;}
  const generation=ONL.generation,room=ONL.room,uid=FB.user?.uid;
  const current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&!ONL.stateReady;
  clearTimeout(ONL.joinTimer);clearTimeout(ONL.reconnectTimer);ONL.joinTimer=null;ONL.reconnectTimer=null;
  ONL.joinEpoch=(ONL.joinEpoch||0)+1;ONL.pollGen++;ONL.stateReady=false;
  if(ONL.transport==='ws')ONL.wsFails++;
  const ws=ONL.ws;ONL.ws=null;
  if(ws){ws.onopen=null;ws.onmessage=null;ws.onclose=null;ws.onerror=null;try{ws.close();}catch(_){}}
  clearInterval(ONL.connectionTimer);ONL.connectionTimer=null;
  window.UISessionReturn?.disconnected('majabeed');window.MajabeedFriendlyVoice?.disconnect('majabeed');
  $('#connDot').classList.add('off');
  if(!ONL.reconnectUntil)ONL.reconnectUntil=Date.now()+40000;
  const attempt=ONL.reconnectAttempts=(ONL.reconnectAttempts||0)+1,delay=[1200,2500,5000][attempt-1];
  const retry=automatic&&delay!=null&&Date.now()+delay<ONL.reconnectUntil;
  let panel=document.getElementById('uiOnlineReconnect');
  if(!panel){panel=document.createElement('section');panel.id='uiOnlineReconnect';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');panel.style.cssText='position:absolute;top:24%;left:50%;transform:translateX(-50%);width:300px;max-width:calc(100% - 32px);z-index:75;background:#123a2df5;border:1px solid #d8bf7b;border-radius:18px;padding:16px;text-align:center;direction:rtl;color:#f8edcf;box-sizing:border-box';panel.innerHTML='<p style="margin:0 0 12px;line-height:1.7"></p><button type="button" class="btn sm" style="min-height:44px;min-width:150px;padding:10px 18px;border:1px solid #d8bf7b;border-radius:12px;background:#dbc589;color:#14392d;font:inherit;font-weight:800;cursor:pointer">إعادة الاتصال</button>';document.getElementById('onl').appendChild(panel);}
  panel.querySelector('p').textContent=retry?'جارٍ إعادة الاتصال…':(message||'تعذّر الاتصال. تحقق من الشبكة ثم أعد المحاولة.');
  panel.querySelector('button').hidden=retry;
  const reconnect=()=>{if(!current()||document.hidden&&window.UISessionReturn?.blocked('majabeed'))return;ONL.transport='ws';if(ONL.wsFails>=2)switchToPoll();else oConnect();};
  panel.querySelector('button').onclick=()=>{if(!current())return;ONL.reconnectAttempts=0;ONL.reconnectUntil=0;panel.querySelector('button').hidden=true;panel.querySelector('p').textContent='جارٍ إعادة الاتصال…';reconnect();};
  if(retry)ONL.reconnectTimer=setTimeout(()=>{ONL.reconnectTimer=null;reconnect();},delay);
}
function oDisconnectTransport(){
  if(!ONL.active)window.MajabeedSessionChat?.resetMajabeed?.();
  oReconnectClear();ONL.joinEpoch=(ONL.joinEpoch||0)+1;
  window.MajabeedFriendlyVoice?.disconnect('majabeed');
  uiOnlineEntryClear();
  document.getElementById('uiOnlineFeePending')?.remove();
  uiStopVoices();uiFinishSpectatorJoin('',{cancel:false});
  ONL.stateReady=false;ONL._returnPollStarting=false;clearInterval(ONL.connectionTimer);ONL.connectionTimer=null;
  ONL.generation++;ONL.pollGen++;
  if(ONL._pollWake){ONL._pollWake();ONL._pollWake=null;}
  clearTimeout(ONL.reconnectTimer);ONL.reconnectTimer=null;
  const ws=ONL.ws;ONL.ws=null;
  if(ws){ws.onopen=null;ws.onmessage=null;ws.onclose=null;ws.onerror=null;try{ws.close();}catch(_){}}
  uiWalletSyncStop();
}
function oToast(txt){
  const el=$('#oToastTxt');el.textContent=txt;el.classList.add('show');
  clearTimeout(oToast._t);oToast._t=setTimeout(()=>el.classList.remove('show'),2400);
}
function oSend(obj){
  if(obj.type==='chat'&&window.MajabeedSessionChat?.maySendMajabeed()===false)return false;
  if(obj.type==='react'&&window.MajabeedSessionChat?.mayReactMajabeed()===false)return false;
  if(window.UISessionReturn?.blocked('majabeed')&&!['sessionAway','sessionReturn','leave','sync','ping','connectionAck'].includes(obj.type))return;
  window.MajabeedSessionPreferences?.noteMajabeed(ONL,obj); if(ONL.stateReady===false&&ONL.status!==null&&!['leave','sessionAway'].includes(obj.type)){ONL.queue.push(obj);return;}
  if(ONL.transport==='poll'){ oPost(obj); return; }
  if(ONL.ws&&ONL.ws.readyState===1)ONL.ws.send(JSON.stringify(obj));
  else ONL.queue.push(obj);
}
// يرفق idToken حقيقي موقّع من Firebase (إن توفّر تسجيل دخول) بحمولة أي رسالة قبل إرسالها — بديل موحّد
// وDRY لقراءة uid خام مباشرة؛ نقطة واحدة يستخدمها كل موضع يحتاج تعريف هوية موثّقة (join/config/ws.onopen معاً).
// ينتظر أولاً استقرار حالة المصادقة الفعلية (لا يكتفي بلقطة FB.user اللحظية — راجع FB.authReadyPromise) بمهلة
// قصوى 4 ثوانٍ كي ما نعلّق الاتصال للأبد لو تعطّل مستمع المصادقة لأي سبب، ثم يحاول جلب التوكن مع محاولة ثانية
// بإجبار التحديث إن فشلت الأولى (شبكة الجوال تتعثر لحظيًا أحيانًا) بدل الاستسلام الصامت بـidToken:null.
async function uiBoundedIdToken(user,force=false,timeoutMs=6000){
  let timer;
  try{
    const token=await Promise.race([Promise.resolve().then(()=>user.getIdToken(force)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('auth-timeout')),timeoutMs);})]);
    if(FB.user!==user||!token)throw Error('auth-changed');
    return token;
  }finally{clearTimeout(timer);}
}
async function withIdToken(payload){
  await Promise.race([FB.authReadyPromise,new Promise(r=>setTimeout(r,4000))]);
  let idToken=null,authError=null;
  const user=FB.user;
  if(user){
    try{ idToken=await uiBoundedIdToken(user,false,4000); }
    catch(e){ authError=e;if(FB.user===user)try{ idToken=await uiBoundedIdToken(user,true,4000); }catch(e2){authError=e2;} }
  }
  const result=Object.assign({},payload,{idToken});
  // Local retry advice is not serialized or sent to the game server.
  Object.defineProperty(result,'authRetryable',{value:!/^auth\/(user-disabled|user-token-expired|invalid-user-token|user-not-found|invalid-credential)$/.test(authError?.code||'')});
  return result;
}
// ===== إعداد خادم الطاولات =====
// للتبديل لخادم Cloudflare: ضع رابط الـWorker هنا (مثل 'waggif-baloot.اسمك.workers.dev')
// اتركه على Higgsfield حالياً حتى يجهز نشر Cloudflare.
const GAME_SRV='waggif-baloot.samisalimhdmaol.workers.dev';
// ============ إعلانات AdMob — التكامل الفعلي منقول لكتلة <script type="module"> منفصلة تماماً (ابحث عن
// "تكامل AdMob الفعلي" بأسفل الصفحة) — لا يمكن وضع import داخل هذا السكربت الكلاسيكي، يكسر الملف كاملاً فوراً
// FIX — استدعاء نقطة إعلان المكافأة سيرفرياً — يُستدعى بعد نجاح showRewardedAd فعلياً فقط، لا قبله أبداً
async function claimAdRewardClient(user){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
    const idToken=await user.getIdToken();
    // A verified native reward belongs to the captured account, even if auth changed while it showed.
    const res=await fetch('https://'+GAME_SRV+'/claim-ad-reward',{
      method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,
      body:JSON.stringify({idToken})
    });
    return await res.json().catch(()=>({ok:false,error:'server-error'}));
  }catch(e){return {ok:false,error:'network-error'};}
  finally{clearTimeout(timeout);}
}
// V398: one shared, account-scoped allowance across the five entry choices.
async function enterMatchWithInterstitial(tierKey,mode,intent){
  const uid=FB.user?.uid;
  const current=()=>!!uid&&FB.user?.uid===uid&&(intent===undefined||intent===TIER_ENTRY.generation)&&!MATCH.on&&!QUICK_SEARCH.assigned&&!ONL.active&&document.getElementById('frame').dataset.majabeedGame!=='baloot';
  if(!current()||mode!=='team'||!['beginner','amateur','pro','elite','legend'].includes(tierKey))return false;
  return window.MajabeedEntryGate.run(()=>{
    if(!current())return false;
    TIER_ENTRY.admission={uid,tier:tierKey,mode,generation:TIER_ENTRY.generation};
    enterMatch(tierKey,mode);return MATCH.on;
  },{isCurrent:current});
}
// v377: one reward flow and one live timer for both shop and home reward dialog.
const AD_REWARD_GOLD=200;
const AD_REWARD_COOLDOWN_MS=15*60*1000;
let _adRewardTimer=null, _adRewardBusy=false;
function adRewardRemainingMs(){
  const lastTime=Number(localStorage.getItem('wb-lastAdRewardTime'))||0;
  return lastTime>0?Math.max(0,Math.min(AD_REWARD_COOLDOWN_MS,AD_REWARD_COOLDOWN_MS-(Date.now()-lastTime))):0;
}
function updateAdRewardDisplay(){
  const ad=window.MajabeedAds?.getState('rewarded');
  const ready=ad?.ready===true,showing=ad?.status==='presenting';
  const collect='اجمع '+AD_REWARD_GOLD+' ذهب';
  const remaining=adRewardRemainingMs(),seconds=Math.ceil(remaining/1000);
  const countdown=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const collectible=ready&&!_adRewardBusy&&remaining===0;
  for(const id of ['adRewardBtn','rwAd']){
    const button=document.getElementById(id);if(!button)continue;
    button.disabled=_adRewardBusy||remaining>0;
    button.setAttribute('aria-busy',String(_adRewardBusy));
  }
  for(const id of ['adRewardBtnTxt','rwAdSub']){
    const el=document.getElementById(id);if(el)el.textContent=collectible?collect:showing?'الإعلان قيد العرض':'إعلان المكافأة';
  }
  for(const id of ['adRewardStatus','rwAdStatus']){
    const el=document.getElementById(id);if(el)el.textContent=remaining>0?'إعادة المشاهدة بعد':collectible?'بمشاهدة إعلان':'';
  }
  for(const id of ['adRewardCountdown','rwAdCountdown']){
    const el=document.getElementById(id);if(!el)continue;
    el.hidden=_adRewardBusy||remaining<=0;
    el.textContent=remaining>0?countdown:'';
    el.setAttribute('aria-label','إعادة مشاهدة الإعلان بعد '+Math.floor(seconds/60)+' دقيقة و'+seconds%60+' ثانية');
  }
  const homeClock=document.getElementById('hAdCountdown');
  if(homeClock){
    homeClock.parentElement.hidden=!collectible&&remaining===0;
    homeClock.previousElementSibling.textContent=collectible?'اجمع':'إعلان';
    homeClock.textContent=collectible?AD_REWARD_GOLD+' ذهب':countdown;
    homeClock.dir=collectible?'rtl':'ltr';
  }
  const gift=document.getElementById('hDaily');
  if(gift)gift.setAttribute('aria-label',collectible?'الهدايا، '+collect+' بمشاهدة إعلان':remaining>0?'الهدايا، إعلان المكافأة بعد '+countdown:'الهدايا');
  const badge=document.getElementById('hDailyBadge');
  if(badge)badge.classList.toggle('hidden',!(checkDaily().due||collectible));
  if(remaining<=0&&!_adRewardBusy){clearInterval(_adRewardTimer);_adRewardTimer=null;}
}
function renderAdRewardBtn(){
  clearInterval(_adRewardTimer);_adRewardTimer=null;
  updateAdRewardDisplay();
  window.MajabeedAds?.preload();
  if(adRewardRemainingMs()>0||_adRewardBusy)_adRewardTimer=setInterval(updateAdRewardDisplay,1000);
}
// Load in advance only on idle menu screens; showing still needs a current user intent.
window.uiAdsCanPreload=function(){
  const visible=id=>{const el=document.getElementById(id);return !!el&&!el.hidden&&!el.classList.contains('hidden');};
  const b=window.MajabeedBaloot?.state;
  return !document.hidden&&!ONL.active&&!MATCH.on&&!QUICK_SEARCH.wanted&&!b?.room&&!b?.queue&&!b?.loading&&!UI_FRIENDLY_ENTRY.room&&
    !document.documentElement.classList.contains('mjRankedLocked')&&!document.documentElement.classList.contains('mcPageLocked')&&
    !visible('sessionsModal')&&!visible('blModal')&&(visible('home')||visible('shop'));
};
function uiRewardAdCanPresent(user,origin){
  const visible=id=>{const el=document.getElementById(id);return !!el&&!el.hidden&&!el.classList.contains('hidden');};
  const b=window.MajabeedBaloot?.state;
  return FB.user===user&&!document.hidden&&!ONL.active&&!MATCH.on&&!QUICK_SEARCH.wanted&&!b?.room&&!b?.queue&&!b?.loading&&!UI_FRIENDLY_ENTRY.room&&!window.MajabeedEntryGate?.busy&&
    !document.documentElement.classList.contains('mjRankedLocked')&&!document.documentElement.classList.contains('mcPageLocked')&&
    !visible('sessionsModal')&&!visible('blModal')&&(origin==='reward'?visible('rewardScr')&&visible('home'):origin==='shop'&&visible('shop'));
}
async function watchAdForGold(){
  if(_adRewardBusy||adRewardRemainingMs()>0)return;
  const user=FB.user;
  if(!FB.ready||!user){toast2('سجّل دخولك أولاً لاستلام ذهب الإعلان');return;}
  const origin=document.getElementById('shop')?.classList.contains('hidden')===false?'shop':'reward';
  if(!uiRewardAdCanPresent(user,origin))return;
  _adRewardBusy=true;renderAdRewardBtn();
  try{
    const watched=await showRewardedAd({isCurrent:()=>uiRewardAdCanPresent(user,origin)});
    if(!watched){if(uiRewardAdCanPresent(user,origin))toast2('لم تكتمل مشاهدة الإعلان؛ حاول مرة أخرى');return;}
    const r=await claimAdRewardClient(user);
    if(FB.user!==user)return;
    if(r.ok&&Number.isSafeInteger(r.goldAfter)&&Number.isSafeInteger(r.amount)){
      localStorage.setItem('wb-gold',String(r.goldAfter));
      localStorage.setItem('wb-lastAdRewardTime',String(Date.now()));
      const balance=document.getElementById('shopGold');if(balance)balance.textContent=toH(r.goldAfter);
      refreshHome();toast2('🎉 حصلت على '+r.amount+' ذهب!');
    }else if(r.error==='cooldown'&&Number.isFinite(r.remainingMs)){
      localStorage.setItem('wb-lastAdRewardTime',String(Date.now()-(AD_REWARD_COOLDOWN_MS-Math.max(0,r.remainingMs))));
      toast2('المكافأة غير جاهزة بعد؛ تابع العداد');
    }else{
      toast2(r.error==='unauthorized'?'سجّل دخولك مجدداً لاستلام المكافأة':'تعذّر تأكيد المكافأة؛ تحقق من اتصالك');
    }
  }catch(e){toast2('تعذّر عرض الإعلان؛ حاول مرة أخرى');}
  finally{_adRewardBusy=false;renderAdRewardBtn();}
}
$('#adRewardBtn').onclick=watchAdForGold;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderAdRewardBtn();else{clearInterval(_adRewardTimer);_adRewardTimer=null;}});
window.addEventListener('pageshow',renderAdRewardBtn);
window.addEventListener('majabeed-ads-ready',()=>window.MajabeedAds?.subscribe(updateAdRewardDisplay));
window.addEventListener('storage',event=>{if(event.key==='wb-lastAdRewardTime')renderAdRewardBtn();});
// حين ننشر على Cloudflare، الخادم منفصل عن الواجهة دائماً (نطاق مختلف)، فلا onSrvHost.
// إن كانت الواجهة على نفس نطاق الـWorker (نادر) نكتشفه؛ وإلا نتصل بالعنوان المطلق.
function onSrvHost(){ return location.host===GAME_SRV; }
function oBase(){ return (onSrvHost()?location.pathname.replace(/\/+$/,''):'https://'+GAME_SRV)+'/ws/'+ONL.room; }
function oWatchQuery(){return ONL.spectateOnly&&ONL.room?.startsWith('cm-')?'&spectate=1':'';}
async function oMatchHeaders(){return /^(lg-|cm-)/.test(ONL.room||'')&&FB.user?{authorization:'Bearer '+await uiBoundedIdToken(FB.user)}:{};}
async function uiOnlineJSON(url,options={}){
  const controller=new AbortController();let timer;
  try{return await Promise.race([(async()=>{const response=await fetch(url,{...options,signal:controller.signal});if(!response.ok)throw Error('table-http-'+response.status);return response.json();})(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('table-timeout'));},12000);})]);}
  finally{clearTimeout(timer);}
}
function uiOnlineEntryClear(){
  clearTimeout(ONL.entryTimer);clearTimeout(ONL.entryFallbackTimer);ONL.entryTimer=null;ONL.entryFallbackTimer=null;
  document.getElementById('uiOnlineEntryError')?.remove();
}
function uiRenderOnlineFeePending(){
  let card=document.getElementById('uiOnlineFeePending');
  if(!ONL.active||!ONL.paymentPending||ONL.friendlyEconomy?.freeParticipation===true){card?.remove();return;}
  if(!card){
    card=document.createElement('section');card.id='uiOnlineFeePending';card.setAttribute('role','status');card.setAttribute('aria-live','polite');
    card.style.cssText='position:absolute;top:42%;left:50%;transform:translate(-50%,-50%);max-width:calc(100% - 32px);width:320px;z-index:60;background:#123a2df5;border:1px solid #d8bf7b;border-radius:18px;padding:16px;text-align:center;direction:rtl;color:#f8edcf;box-sizing:border-box;box-shadow:0 8px 24px #0004';
    card.innerHTML='<p style="margin:0 0 12px;line-height:1.7">جارٍ تأكيد رسوم الدخول… لا تبدأ مهلة اللعب حتى اكتمال التأكيد.</p><button type="button" class="btn sm">إعادة التحقق</button>';
    card.querySelector('button').onclick=uiRequestWalletSync;document.getElementById('onl').appendChild(card);
  }
  $('#oThrow').disabled=true;
}
function uiOnlineEntryFailed(message){
  if(!ONL.active||ONL.stateReady||ONL.status!==null)return false;
  oDisconnectTransport();
  const generation=ONL.generation,room=ONL.room;
  ONL._loaderHiddenOnce=true;$('#pageLoader').classList.add('hidden');$('#onlWait').classList.add('hidden');
  const panel=document.createElement('div');panel.id='uiOnlineEntryError';panel.setAttribute('role','alert');
  panel.style.cssText='position:absolute;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:24px;background:#102e25;direction:rtl';
  panel.innerHTML='<section style="width:min(100%,360px);text-align:center;color:#f8edcf"><h2>تعذّر الدخول للطاولة</h2><p style="line-height:1.8"></p><div style="display:flex;gap:12px;justify-content:center"><button type="button" class="btn primary" data-entry-retry>إعادة المحاولة</button><button type="button" class="btn" data-entry-back>الرئيسية</button></div></section>';
  panel.querySelector('p').textContent=message||'لم يصل تأكيد من الطاولة. تحقق من الاتصال ثم حاول مجددًا.';
  panel.querySelector('[data-entry-retry]').onclick=()=>{if(!oSessionCurrent(generation,room))return;ONL.transport='ws';ONL.wsFails=0;ONL._loaderHiddenOnce=false;$('#pageLoaderTxt').textContent='جارٍ الدخول للطاولة…';$('#pageLoader').classList.remove('hidden');$('#pageLoader').style.opacity='1';uiOnlineEntryBegin(generation,room);oConnect();};
  panel.querySelector('[data-entry-back]').onclick=()=>{if(oSessionCurrent(generation,room))leaveOnline();};
  document.getElementById('onl').appendChild(panel);return true;
}
function uiOnlineEntryBegin(generation,room){
  $('#pageLoader').dataset.scene=room&&!/^(pub-|lg-|cup-|cm-)/.test(room)&&!ONL.pendingTier?'diwaniya':'signature';
  uiOnlineEntryClear();
  ONL.entryFallbackTimer=setTimeout(()=>{if(oSessionCurrent(generation,room)&&!ONL.stateReady&&ONL.status===null&&ONL.transport==='ws')switchToPoll().catch(()=>{if(oSessionCurrent(generation,room))uiOnlineEntryFailed();});},7000);
  ONL.entryTimer=setTimeout(()=>{if(oSessionCurrent(generation,room)&&!ONL.stateReady&&ONL.status===null)uiOnlineEntryFailed();},18000);
}
async function oPost(obj){
  const generation=ONL.generation,room=ONL.room,url=oBase()+'?send=1&pid='+encodeURIComponent(ONL.pid)+oWatchQuery();
  const uid=FB.user?.uid,joinEpoch=ONL.joinEpoch,current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&ONL.joinEpoch===joinEpoch;
  try{
    if(obj.type==='sessionReturn'||obj.type==='sessionAway')obj=await withIdToken(obj);
    const headers=await oMatchHeaders();if(!current())return;
    if(obj.type==='join'&&!obj.spectate&&ONL.friendlyJoinIntent)ONL.friendlyJoinIntent.sent=true;
    const d=await uiOnlineJSON(url,{method:'POST',headers,body:JSON.stringify(obj)});if(!current())return;
    if(d?.type&&d.type!=='error'){if(d.type==='state')oHandle(d);else uiConnectionMessage(d);}
    if(d&&d.type==='error'){
      if(window.MajabeedFriendlyLobby?.receive(d))return;
      if(obj.type==='join'&&uiOnlineEntryFailed(d.error))return;
      if(uiSpectatorJoinPending()){uiFinishSpectatorJoin(d.error);return {ok:false,retry:false,error:d.error};}
      if(obj.type==='join')return {ok:false,retry:false,error:d.error};
      if(obj.type==='sessionReturn')window.UISessionReturn?.disconnected('majabeed');
      if(obj.type==='start')uiSessionStartFailed();
      if(ONL.lastSent==='settle'||ONL.lastSent==='timeout'){ONL.lastSent=null;return}
      oToast(d.error);
    }
    return {ok:(d?.ok===true||!!d?.type)&&d.type!=='error'&&d.type!=='sessionReturnRejected',retry:d?.type==='sessionReturnRejected'?false:undefined};
  }catch(e){if(current()&&obj.type==='join'&&uiSpectatorJoinPending())uiFinishSpectatorJoin('تعذّر تأكيد المقعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');if(current()&&obj.type==='sessionReturn')window.UISessionReturn?.disconnected('majabeed');if(current()&&obj.type==='start'){uiSessionStartFailed();oToast('تعذّر تأكيد البدء؛ تحقق من الاتصال');}return {ok:false,retry:!/^table-http-(401|403)$/.test(e?.message||'')};}
}
async function oPollLoop(){
  const my=++ONL.pollGen,generation=ONL.generation,room=ONL.room;
  const uid=FB.user?.uid,current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid;
  // FIX — استطلاع بلا إمساك: كل طلب يُرَدّ عليه فوراً (nowait=1) والإيقاع صار عندنا هنا — 2.5ث والتبويب
  // ظاهر، 15ث وهو مخفي (أقل من مهلة الحضور 20ث بهامش)، و250مل أثناء تدفق تحديثات متتابعة (سلاسة داخل
  // اللعب)، مع استطلاع فوري لحظة رجوع التبويب للواجهة — يقص "مدة بقاء الكائن نشطاً" المحاسَبة جذرياً.
  if(!oPollLoop._visHooked){ oPollLoop._visHooked=1; // FIX — مستمع واحد للأبد
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible'&&ONL._pollWake)ONL._pollWake(); }); // FIX
  } // FIX
  while(ONL.active&&ONL.transport==='poll'&&ONL.pollGen===my){
    let gotMsg=false; // FIX
    try{
      const headers=await oMatchHeaders();
      if(!current()||ONL.transport!=='poll'||ONL.pollGen!==my)break;
      const d=await uiOnlineJSON(oBase()+'?poll=1&nowait=1&since='+ONL.pollSeq+'&pid='+encodeURIComponent(ONL.pid)+oWatchQuery(),{headers}); // FIX — أضفنا nowait=1
      if(!current()||ONL.transport!=='poll'||ONL.pollGen!==my)break;
      $('#connDot').classList.remove('off');
      if(typeof d.seq==='number')ONL.pollSeq=d.seq;
      if(d.msg){oHandle(d.msg);gotMsg=true;} // FIX
    }catch(e){
      if(!current()||ONL.pollGen!==my)break;
      $('#connDot').classList.add('off');
    }
    if(!(ONL.active&&ONL.transport==='poll'&&ONL.pollGen===my))break; // FIX
    const delay=gotMsg?250:(document.hidden?15000:2500); // FIX
    await new Promise(res=>{ ONL._pollWake=res; setTimeout(res,delay); }); // FIX — قابل للإيقاظ الفوري عند عودة التبويب
    ONL._pollWake=null; // FIX
  }
}
async function switchToPoll(){
  if(!ONL.active||ONL.transport==='poll')return;
  const generation=ONL.generation,room=ONL.room;
  const uid=FB.user?.uid,joinEpoch=ONL.joinEpoch=(ONL.joinEpoch||0)+1,current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&ONL.joinEpoch===joinEpoch;
  ONL.transport='poll';
  window.MajabeedFriendPresence?.bindMajabeed(uid,room,generation);
  ONL.stateReady=false;oArmJoinDeadline(current);
  if(ONL.ws){ONL.ws.onopen=null;ONL.ws.onmessage=null;ONL.ws.onclose=null;try{ONL.ws.close();}catch(_){}ONL.ws=null;}
  const join=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,features:{sessionReturn:1,connectionQuality:1,freeFriendly:1},sessionToken:ONL.sessionToken,sessionResume:window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch),playerId:ONL.pid,name:(($('#lobbyName')&&$('#lobbyName').value)||$('#nameIn').value||localStorage.getItem('wb-name')||'').trim(),avatar:myAvatar(),tier:ONL.pendingTier||undefined,mode:ONL.pendingTier?(ONL.pendingMode||'solo'):undefined,spectate:ONL.spectateOnly||undefined,friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined});
  if(!current()||ONL.transport!=='poll')return;
  if(FB.user&&!join.idToken){oReconnectJoinFailed('تعذّر تأكيد تسجيل الدخول. تحقق من الاتصال ثم أعد المحاولة.',join.authRetryable!==false);return;}
  const joined=await oPost(join);
  if(!current()||ONL.transport!=='poll')return;
  if(!joined?.ok){oReconnectJoinFailed(joined?.error,joined?.retry!==false);return;}
  while(ONL.queue.length)oPost(ONL.queue.shift());
  oPollLoop();
}
function oAction(a){
  if(['eat','steal','throw','bid','pass'].includes(a.t)&&(ONL.stateReady===false||ONL.paymentPending||!uiOnlineCanPlay()))return;
  ONL.lastSent=a.t;oSend({type:'action',action:a});
}
function enterOnline({restore=false}={}){
  if(window.MajabeedAdSafety?.beforeEntry()===false)return false;
  ac();
  // ملاحظة: تصفير pendingTier لا يتم هنا — هذي الدالة مشتركة ويستدعيها مسار البحث عن مباراة نفسه بعد ضبط الطبقة مباشرة.
  // التصفير يتم عند نقاط الدخول التي تبدأ حرة فعلاً (إنشاء مجموعة، رابط غرفة، دعوة).
  const params=new URLSearchParams(location.search);
  let room=params.get('room');const existingRoom=!!room;if(!existingRoom){ONL.friendlyEconomyVersion=null;ONL.friendlyJoinIntent=null;}
  if(room?.startsWith('f6-')){uiClearRoomRoute();goHome();toast2('هذه الجلسة لم تعد متاحة');return false;}
  if(!room){room=Math.random().toString(36).slice(2,8);params.set('room',room);
    history.replaceState(null,'',location.pathname+'?'+params.toString());}
  if(room.startsWith('cm-')&&params.get('spectate')!=='1'&&ONL.assignmentPid?.room!==room){params.delete('room');params.delete('spectate');history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():''));goHome();if(typeof uiCupOpen==='function')uiCupOpen();return false;}
  if(ONL.active&&ONL.room===room&&ONL.spectateOnly===(params.get('spectate')==='1')){show('onl');return true;}
  if(ONL.active&&ONL.room!==room&&!['over','closed'].includes(ONL.status)){
    const activeParams=new URLSearchParams();activeParams.set('room',ONL.room);
    if(ONL.spectateOnly)activeParams.set('spectate','1');
    history.replaceState(null,'',location.pathname+'?'+activeParams.toString());
    toast2('أنت متصل بطاولة بالفعل؛ اخرج منها قبل دخول طاولة أخرى');show('onl');return false;
  }
  if(existingRoom&&params.get('spectate')!=='1'&&!/^(pub-|lg-|cup-|cm-)/.test(room)&&uiHomeWalletLeavingRoom(room)){
    uiFriendlyEntryCancel();uiHomeWalletResume(true);toast2('جارٍ تأكيد رصيد الجلسة السابقة؛ بعد اكتماله يمكنك الانضمام مجددًا');return false;
  }
  if(existingRoom&&!uiFriendlyEntryAllowed(room,params.get('spectate')==='1')){uiFriendlyEntryOpen(room,{restore});return false;}
  if(ONL.active&&ONL.room!==room)window.MajabeedSessionChat?.resetMajabeed?.();
  oDisconnectTransport();
  const generation=ONL.generation;
  ONL.spectatorAdmission=null;
  ONL.paymentPending=false;ONL.reward=null;ONL.wallet=null;ONL.competitiveMatchId=null;ONL.friendlyMatchId=ONL.friendlyJoinIntent?.matchId||null;ONL.friendlyEconomy=ONL.friendlyJoinIntent?.policy||null;ONL.friendlyParticipationId=ONL.friendlyJoinIntent?.participationId||null;
  window.UISessionReturn?.reset('majabeed');ONL.sessionToken=window.UISessionReturn?.token();ONL.sessionMatch=null;ONL.connections={};
  ONL.room=room; ONL.active=true; ONL.sel=null; ONL.namedSent=false; ONL.transport='ws'; ONL.wsFails=0; ONL.queue=[]; ONL.pollSeq=0; ONL.status=null; ONL.view=null; ONL.sessionTheme=null; ONL.friendlyChatEnabled=true; ONL.you=null; if(!existingRoom&&!restore&&!ONL.pendingTier)window.MajabeedSessionPreferences?.beginMajabeed(room);
  if(typeof uiPlayerPanelsRoom==='function')uiPlayerPanelsRoom('online:'+room);
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  uiSessionStartReset();
  ONL.spectateOnly=params.get('spectate')==='1';
  uiRememberRoom(room,ONL.spectateOnly?'watch':'play'); // NEW CODE — نقرأها طازجة بكل دخول (لا نعتمد على حالة سابقة قد تكون باقية من زيارة تانية)
  let pid=localStorage.getItem('wb-player-id')||sessionStorage.getItem('wb-player-id');
  if(!pid){pid='p-'+Math.random().toString(36).slice(2,10);}
  localStorage.setItem('wb-player-id',pid);
  ONL.pid=ONL.spectateOnly&&room.startsWith('cm-')?'cv-'+crypto.randomUUID():ONL.assignmentPid?.room===room?ONL.assignmentPid.pid:room.startsWith('lg-')&&FB.user?'lp-'+FB.user.uid:pid;
  // FIX — كان هنا $('#inviteLink').value=location.href؛ العنصر أُزيل من اللوبي (رابط غير محتاج)، فحذفنا هذا السطر معه
  // اسم اللاعب: من الإعداد أو المحفوظ سابقاً
  const savedNm=($('#nameIn').value||'').trim()||localStorage.getItem('wb-name')||'';
  $('#lobbyName').value=savedNm;
  ONL._loaderHiddenOnce=false; // NEW CODE — نصفّرها لكل محاولة دخول جديدة (تُخفى مرة وحدة فقط عند أول حالة حقيقية بـoHandle)
  $('#pageLoaderTxt').textContent='جارٍ الدخول للطاولة…'; // NEW CODE
  $('#pageLoader').classList.remove('hidden'); $('#pageLoader').style.opacity='1'; // NEW CODE
  uiOnlineEntryBegin(generation,room);
  show('onl');
  uiLobbySetTab('seats');$('#onlWait').classList.add('uiLobbyCompact');
  applyEquippedTheme();
  $('#onlWait').classList.add('hidden'); // A lobby is shown only after an authoritative state arrives.
  $('#oWaqf').classList.add('hidden');$('#oOver').classList.add('hidden');
  oConnect();
  if(ONL.iv)clearInterval(ONL.iv);
  ONL.iv=setInterval(oTick,180);
  if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync();
  else if(FB.ready&&FB.user){ try{ FB.db.collection('players').doc(FB.user.uid).set({activeRoom:room,activeSince:Date.now(),activeGame:'majabeed'},{merge:true}); }catch(e){} }
  if(ONL.hbIv)clearInterval(ONL.hbIv); // NEW CODE — نبضة دورية: تحدّث activeSince كل 60 ثانية طول الاتصال الفعلي، عشان "النشاط الحالي" بلوحة التحكم يعكس الواقع لا وقت الانضمام فقط
  ONL.hbIv=setInterval(()=>{
    if(FB.ready&&FB.user&&ONL.active){if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync({refresh:true});else try{ FB.db.collection('players').doc(FB.user.uid).set({activeSince:Date.now()},{merge:true}); }catch(e){} }
  },60000);
  return true;
}
// NEW CODE ================= قائمة الجلسات النشطة =================
// استماع حي واحد طوال عمر الصفحة (لا يُعاد كل فتح نافذة) — يحدّث شارة الزر بالرئيسية دائمًا، ويحدّث
// محتوى النافذة فقط وقت فتحها فعليًا. يقرأ العميل مجموعة active_rooms مباشرة عبر Firebase SDK (يكتبها
// السيرفر فقط عبر REST بحساب خدمة يتجاوز قواعد الأمان أصلاً — راجع db.js: publishRoomStatus/removeRoomStatus).
let ACTIVE_SESSIONS=[]; let ACTIVE_SESSIONS_STATUS="idle"; // NEW CODE
// Ignore legacy directory records with no participant, even before their room wakes to delete them.
function uiActiveSessionVisible(d,now=Date.now()){
  if(d?.id?.startsWith('f6-')||d?.maxPlayers>4||d?.seats?.length>4)return false;
 return !!d&&['lobby','playing'].includes(d.status)&&Number.isFinite(d.updatedAt)&&now-d.updatedAt<20*60*1000&&Array.isArray(d.seats)&&d.seats.some(p=>p&&!p.isBot&&!p.bot);
}
function uiActiveSessionsGame(){return 'majabeed';}
async function startActiveSessionsListener(force){ // NEW CODE
  if(!FB.ready||!FB.db||document.hidden||uiActiveSessionsGame()==='baloot')return;
  if(startActiveSessionsListener._pending)return startActiveSessionsListener._pending;
  if(!force&&Date.now()-(startActiveSessionsListener._at||0)<60000)return;
  const generation=UI_COST.generation;ACTIVE_SESSIONS_STATUS='loading';if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList();
  return startActiveSessionsListener._pending=FB.db.collection('active_rooms').orderBy('updatedAt','desc').limit(30).get().then(snap=>{
    if(generation!==UI_COST.generation||uiActiveSessionsGame()==='baloot')return;
    startActiveSessionsListener._at=Date.now();ACTIVE_SESSIONS_STATUS="ready";

      const STALE_MS=20*60*1000; // NEW CODE — طبقة حماية إضافية بالعميل: نتجاهل أي جلسة ما تحدّثت من ٢٠ دقيقة (احتياطي لو removeRoomStatus فاتها لأي سبب بالسيرفر)
      ACTIVE_SESSIONS=snap.docs.map(d=>({id:d.id,...d.data()})).filter(d=>uiActiveSessionVisible(d)); // NEW CODE
      const n=ACTIVE_SESSIONS.length; // NEW CODE
      const numEl=$('#sessCountNum'); if(numEl)numEl.textContent=toH(n); // NEW CODE
      const lblEl=$('#sessCountLbl'); if(lblEl)lblEl.textContent=n===1?'جلسة مباشرة':'جلسات مباشرة'; // NEW CODE
      if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList(); // NEW CODE — النافذة مفتوحة أصلاً؟ حدّث محتواها فورًا كمان
    }).catch(e=>{if(generation===UI_COST.generation&&uiActiveSessionsGame()!=='baloot'){ACTIVE_SESSIONS_STATUS='error';if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList();}console.warn('active_rooms read failed',e);}).finally(()=>{if(generation===UI_COST.generation)startActiveSessionsListener._pending=null;});
} // NEW CODE
function uiWatchIcon(){return '<svg class="uiWatchIcon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';}
function sessionCardHTML(roomId,d){return window.MajabeedSessionsCatalog.card({...d,id:roomId},'majabeed',FB.user?.uid);}
function renderSessionsList(){
  window.MajabeedSessionsCatalog?.render({game:'majabeed',rows:ACTIVE_SESSIONS_STATUS==='loading'?null:ACTIVE_SESSIONS,error:ACTIVE_SESSIONS_STATUS==='error',uid:FB.user?.uid,
    onJoin:joinActiveSession,onRefresh:()=>startActiveSessionsListener(true),
    onCreate:()=>{document.getElementById('sessionsClose').click();document.getElementById('hGroup').click();}});
}
function joinActiveSession(roomId,spectate){ // NEW CODE — spectate=true تحديداً لزر "تفرج" — يمنع drop-in كليًا (راجع الشرط الجديد بـserver.js)
  SFX.tick(); // NEW CODE
  const params=new URLSearchParams(location.search); params.set('room',roomId); // NEW CODE
  if(spectate)params.set('spectate','1'); else params.delete('spectate'); // NEW CODE — يبقى بالرابط حتى لو انعاد تحميل الصفحة أثناء المشاهدة، فما ينقلب "لاعب" بالغلط بعد أي تحديث
  history.replaceState(null,'',location.pathname+'?'+params.toString()); // NEW CODE
  ONL.pendingTier=null; ONL.pendingMode=null; // NEW CODE — مو مباراة جديدة، ننضم لموجودة فعلاً
  $('#sessionsModal').classList.add('hidden'); // NEW CODE
  enterOnline(); // NEW CODE
} // NEW CODE
// The list consumes one shared entry only when it actually opens.
$('#hSessions').onclick=async()=>{
  const current=()=>!!FB.user&&!window.MajabeedEntryGate.busy&&$('#frame').dataset.majabeedGame!=='baloot'&&$('#sessionsModal').classList.contains('hidden')&&!ONL.active&&!MATCH.on&&$('#game').classList.contains('hidden');
  if(!current())return false;
  const uid=FB.user.uid,button=$('#hSessions');button.disabled=true;button.setAttribute('aria-busy','true');
  const eligible=()=>FB.user?.uid===uid&&$('#frame').dataset.majabeedGame!=='baloot'&&$('#sessionsModal').classList.contains('hidden')&&!ONL.active&&!MATCH.on&&$('#game').classList.contains('hidden');
  try{return await window.MajabeedEntryGate.run(()=>{if(!eligible())return false;startActiveSessionsListener(true);SFX.tick();$('#sessionsModal').classList.remove('hidden');renderSessionsList();return true;},{isCurrent:eligible});}
  finally{button.disabled=false;button.removeAttribute('aria-busy');}
};
$('#sessionsClose').onclick=()=>$('#sessionsModal').classList.add('hidden'); // NEW CODE
function uiOnlineLeaveMessage(){
  const admission=uiSpectatorAdmissionContext(),matchId=admission?.matchId||ONL.friendlyMatchId,participationId=admission?.participationId||ONL.friendlyParticipationId;
  return {type:'leave',...(globalThis.UIFriendlyDuel?.room(ONL.room)?{duelMatch:ONL.sessionMatch}:{}),...(ONL.competitiveMatchId?{competitiveMatchId:ONL.competitiveMatchId}:{}),...(matchId?{friendlyMatchId:matchId,friendlyParticipationId:participationId}:{})};
}
// Capture the departing room/account before local cleanup invalidates the transport.
function uiOnlineLeaveFallback(message){
  if(!ONL.active||ONL.transport!=='poll'&&ONL.ws?.readyState===1||!FB.user)return;
  const user=FB.user,url=oBase()+'?send=1&pid='+encodeURIComponent(ONL.pid)+oWatchQuery();
  return uiBoundedIdToken(user,false,4000).then(idToken=>fetch(url,{method:'POST',headers:{authorization:'Bearer '+idToken,'content-type':'application/json'},body:JSON.stringify({...message,idToken}),keepalive:true})).catch(()=>{});
}
function leaveOnline(){
window.MajabeedFriendlyVoice?.disconnect('majabeed');
  window.UISessionReturn?.reset('majabeed');
  uiRememberRoom(ONL.room,'dismissed');
  uiFriendlyEntryCancel();
  const leaveMessage=uiOnlineLeaveMessage();
  const rankedExit=window.MajabeedRanked?.beginExit?.(leaveMessage)===true;
  uiHomeWalletTrackLeave();
  uiSessionStartReset();
  if(typeof uiCancelResultPreparation==='function')uiCancelResultPreparation();
  $('#pageLoader').dataset.scene='signature';
  $('#pageLoaderTxt').textContent='جارٍ الخروج…'; // NEW CODE
  $('#pageLoader').classList.remove('hidden'); $('#pageLoader').style.opacity='1'; // NEW CODE
  $('#quitConfirm').classList.add('hidden');
  $('#specNotice').classList.add('hidden');
  ONL._specNoticeKey=null;ONL._specDismissedKey=null;
  if(!rankedExit)uiOnlineLeaveFallback(leaveMessage);
  ONL.active=false;
  if(ONL.iv){clearInterval(ONL.iv);ONL.iv=null}
  if(ONL.ws){try{if(ONL.ws.readyState===1)ONL.ws.send(JSON.stringify(leaveMessage));}catch(e){} try{ONL.ws.onclose=null;ONL.ws.close()}catch(e){}} // NEW CODE — أضفنا إرسال leave قبل الإغلاق: يفعّل عقوبة السيرفر الفورية بدل انتظار مهلة الحضور
  oDisconnectTransport();
  ONL.assignmentPid=null;ONL.cup=null;ONL.paymentPending=false;ONL.friendlyJoinIntent=null;ONL.view=null;ONL.status=null;ONL.transport='ws';
  ONL.room=null;ONL.you=null;ONL.queue=[];ONL.sessionMatch=null;ONL.sessionToken=null;
  MATCH.on=false;QUICK_SEARCH.wanted=false;QUICK_SEARCH.tier=null;QUICK_SEARCH.assigned=false;QUICK_SEARCH.botAssigned=false;quickClose();
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  if(typeof uiPlayerPanelsRoom==='function')uiPlayerPanelsRoom('');
  if(ONL.hbIv){clearInterval(ONL.hbIv);ONL.hbIv=null} // NEW CODE — إيقاف النبضة عند مغادرة الطاولة فعلياً
  if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync();
  else if(FB.ready&&FB.user){ try{ FB.db.collection('players').doc(FB.user.uid).set({activeRoom:null},{merge:true}); }catch(e){} }
  history.replaceState(null,'',location.pathname);
  goHome();
  const exitGeneration=ONL.generation;
  setTimeout(()=>{
    if(ONL.active||ONL.generation!==exitGeneration)return;
    const pl=$('#pageLoader');
    pl.style.opacity='0';
    setTimeout(()=>{if(!ONL.active&&ONL.generation===exitGeneration)pl.classList.add('hidden');},260);
  },500); // NEW CODE
}

function uiSessionReturnIdentity(){return ONL.active&&FB.user?.uid&&ONL.room&&ONL.sessionMatch&&ONL.sessionToken?{uid:FB.user.uid,room:ONL.room,match:ONL.sessionMatch,token:ONL.sessionToken}:null;}
function uiSessionReturnConfigure(){
  window.UISessionReturn?.configure('majabeed',{
    identity:uiSessionReturnIdentity,
    eligible:()=>ONL.status==='playing'&&!ONL.spectateOnly&&ONL.view?.seats?.includes(ONL.you),
    away:message=>{
      if(ONL.ws?.readyState===1){try{ONL.ws.send(JSON.stringify(message));}catch(_){}return;}
      if(ONL.transport==='poll'){
        const url=oBase()+'?send=1&pid='+encodeURIComponent(ONL.pid),deadline=Date.now()+60000;
        Promise.all([oMatchHeaders(),withIdToken(message)]).then(([headers,payload])=>fetch(url,{method:'POST',headers,body:JSON.stringify({...payload,remainingMs:Math.max(0,deadline-Date.now())}),keepalive:true})).catch(()=>{});
      }
    },
    suspend:()=>{ONL.sel=null;ONL.queue=[];oDisconnectTransport();clearInterval(ONL.iv);ONL.iv=null;clearInterval(ONL.hbIv);ONL.hbIv=null;document.getElementById('uiSessionFeeToast')?.remove();},
    reconnect:()=>{if(document.hidden||!ONL.active)return;if(!ONL.stateReady&&ONL.reconnectAttempts&&!ONL.reconnectTimer&&!ONL.joinTimer){ONL.reconnectAttempts=0;ONL.reconnectUntil=0;}if(ONL.transport==='poll'){if(!ONL._returnPollStarting&&!ONL.stateReady){ONL._returnPollStarting=true;ONL.transport='ws';switchToPoll().finally(()=>{ONL._returnPollStarting=false;});}return;}if(!ONL.ws||ONL.ws.readyState>1)oConnect();},
    sendReturn:message=>{if(!ONL.stateReady)return false;if(ONL.transport==='poll'){oPost(message);return true;}if(ONL.ws?.readyState!==1)return false;ONL.ws.send(JSON.stringify(message));return true;},
    resumed:()=>{ONL.sel=null;ONL.queue=[];if(!ONL.iv)ONL.iv=setInterval(oTick,180);if(!ONL.hbIv)ONL.hbIv=setInterval(()=>{if(FB.ready&&FB.user&&ONL.active&&!document.hidden){if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync({refresh:true});else FB.db.collection('players').doc(FB.user.uid).set({activeSince:Date.now()},{merge:true}).catch(()=>{});}},60000);show('onl');renderOnl();},
    expire:reason=>{leaveOnline();toast2(reason);},
    invalidated:()=>{ONL.active=false;oDisconnectTransport();ONL.room=null;ONL.view=null;ONL.status=null;uiClearRoomRoute();if(FB.user)goHome();else show('welcome');}
  });
}
function uiConnectionMessage(msg){
  if(window.MajabeedFriendlyLobby?.receive(msg))return true;
  if(msg.type==='connectionProbe'){
    if(!document.hidden&&ONL.ws?.readyState===1)ONL.ws.send(JSON.stringify({type:'connectionAck',id:msg.id}));
    if(msg.connections){ONL.connections=msg.connections;window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,msg.now);}
    return true;
  }
  if(msg.type==='connectionStatus'){ONL.connections=msg.connections||{};window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,msg.now);return true;}
  return msg.type!=='state'&&window.UISessionReturn?.handle('majabeed',msg)===true;
}
function uiConnectionPaint(){if(!ONL.active)return;window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,Date.now()+(ONL.offset||0));}
function uiConnectionStart(){clearInterval(ONL.connectionTimer);const generation=ONL.generation,ws=ONL.ws;const ping=()=>{if(oSessionCurrent(generation,ONL.room)&&ONL.ws===ws&&ws?.readyState===1&&!document.hidden)ws.send(JSON.stringify({type:'connectionPing'}));};ping();ONL.connectionTimer=setInterval(ping,25000);}

let UI_SESSION_RETURN_HOME=false;
function uiSessionBackground(source){
if(window.MajabeedFriendlyVoice?.deferLifecycle(source))return;
window.MajabeedFriendlyVoice?.suspend();
  uiSessionReturnConfigure();if(window.UISessionReturn?.background('majabeed'))return;
  // Native ads may hide the app before admission. There is no seat to detach then.
  if(!ONL.active&&!MATCH.on)return;
  UI_SESSION_RETURN_HOME=true;
  uiRememberRoom(ONL.room,'dismissed');uiFriendlyEntryCancel(true);uiClearRoomRoute();
  TIER_ENTRY.generation++;TIER_ENTRY.busy=false;TIER_ENTRY.admission=null;
  MATCH.on=false;QUICK_SEARCH.wanted=false;QUICK_SEARCH.tier=null;quickClose();
  QUICK_SEARCH.assigned=false;QUICK_SEARCH.botAssigned=false;
  ONL.active=false;oDisconnectTransport();
  clearInterval(ONL.iv);ONL.iv=null;clearInterval(ONL.hbIv);ONL.hbIv=null;
  uiSessionStartReset();if(typeof uiCancelResultPreparation==='function')uiCancelResultPreparation();
  ONL.assignmentPid=null;ONL.cup=null;ONL.paymentPending=false;ONL.friendlyJoinIntent=null;
  ONL.pendingTier=null;ONL.pendingMode=null;ONL.queue=[];ONL.room=null;ONL.view=null;ONL.status=null;
  ONL.you=null;ONL.transport='ws';
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  if(typeof uiPlayerPanelsRoom==='function')uiPlayerPanelsRoom('');
  for(const id of ['onl','match','quitConfirm','specNotice','pageLoader'])document.getElementById(id)?.classList.add('hidden');
}
function uiSessionForeground(){
  uiSessionReturnConfigure();if(window.UISessionReturn?.foreground('majabeed'))return;
  if(document.hidden||!UI_SESSION_RETURN_HOME)return;
  UI_SESSION_RETURN_HOME=false;
  if(FB.user)goHome();else show('welcome');
}
document.addEventListener('visibilitychange',()=>document.hidden?uiSessionBackground('hidden'):uiSessionForeground());
document.addEventListener('pause',()=>uiSessionBackground('pause'));
document.addEventListener('resume',uiSessionForeground);
window.addEventListener('pagehide',()=>uiSessionBackground('pagehide'));
window.addEventListener('pageshow',uiSessionForeground);
window.addEventListener('mj-voice-background',event=>{const c=event.detail;if(c?.game==='majabeed'&&c.roomId===ONL.room&&c.accountId===FB.user?.uid)uiSessionBackground('native-background');});
// The opening capture ends with the card from the player's hand. Later grabs are bids.
function uiNewCaptureCard(previous,current){
  if(!previous||!current||current.now<previous.now)return null;
  const capture=current.waqf||current.lastSettle;
  if(!capture||capture.grabs>0||capture.grabbed)return null;
  if(!current.waqf&&capture.seq===previous.lastSettle?.seq)return null;
  const card=(current.waqf?capture.contested:capture.cards)?.at(-1);
  if(card?.id==null||!current.seats?.includes(card.by))return null;
  // Older views can omit grabs. A longer copy of the same stack is still a bid.
  const priorStack=previous.waqf?.contested;
  const stack=current.waqf?capture.contested:capture.cards;
  if(priorStack?.some(old=>old.id===card.id))return null;
  if(capture.grabs==null&&priorStack?.length&&priorStack[0].id===stack[0].id)return null;
  if(previous.lastSettle?.cards?.some(old=>old.id===card.id))return null;
  return card;
}
function oHandle(msg){
  if(msg.type!=='state'){uiConnectionMessage(msg);return;}
  if(ONL.status===null&&['lobby','waiting'].includes(msg.status)&&(!Array.isArray(msg.seats)||!msg.seats.length)){uiOnlineEntryFailed('هذه الطاولة لم تعد متاحة. ارجع إلى الجلسات واختر طاولة أخرى.');return;}
  uiOnlineEntryClear();
  oReconnectClear();ONL.wsFails=0;
  window.MajabeedFinale?.receive(msg);
  const firstConnection=!ONL.stateReady;ONL.stateReady=true;if(firstConnection&&ONL.transport==='ws')uiConnectionStart();
  if(!firstConnection&&ONL.active&&ONL.status==='playing'&&msg.status==='playing'&&
    (!msg.sessionMatch||msg.sessionMatch===ONL.sessionMatch)){
    const played=uiNewCaptureCard(ONL.view,msg.view);
    if(played)GameSoundManager.playRankCall(played.rank);
  }
  ONL.sessionMatch=msg.sessionMatch||ONL.sessionMatch;ONL.connections=msg.connections||ONL.connections||{};
  if(msg.type==='state'){let note=document.getElementById('cupTableNotice');if(!note){note=document.createElement('div');note.id='cupTableNotice';document.getElementById('onl').appendChild(note);}note.textContent=msg.tournament?.paused?'مقعد شاغر · ننتظر دخول البديل':'';note.classList.toggle('hidden',!msg.tournament?.paused);}
  if(!ONL._loaderHiddenOnce){ // NEW CODE — أول حالة حقيقية توصل من السيرفر (عبر WebSocket أو الاستطلاع البديل، الدالة مشتركة بينهما) — الاتصال اكتمل فعليًا الآن
    ONL._loaderHiddenOnce=true; // NEW CODE
    const pl=$('#pageLoader'),generation=ONL.generation,room=ONL.room;
    if(pl){pl.style.opacity='0';setTimeout(()=>{if(oSessionCurrent(generation,room)&&ONL.stateReady)pl.classList.add('hidden');},260);}
  } // NEW CODE
  ONL.cup=msg.cup||null;ONL.league=msg.league||null;ONL.reward=msg.reward||null;ONL.paymentPending=msg.paymentPending===true;ONL.wallet=msg.wallet||null;ONL.competitiveMatchId=typeof msg.competitiveMatchId==='string'?msg.competitiveMatchId:null;
  uiFriendlyStateContext(msg);
  ONL.friendlyJoinIntent=null;
  if(msg.wallet)uiReceiveWallet(msg.wallet);
  ONL.jokerCosmetics=msg.jokerCosmetics===1;ONL.jokerStyle=msg.jokerStyle||null;if(window.MajabeedJokers)queueMicrotask(()=>window.MajabeedJokers?.publish());
  document.getElementById('onl').dataset.tournament=msg.tournament?'true':'false';ONL.tournament=msg.tournament||null;ONL.status=msg.status;ONL.seats=msg.seats||[];ONL.you=msg.you;ONL.view=msg.view;ONL.result=msg.result;ONL.lobby=msg.lobby||null;ONL.sessionTheme=typeof msg.sessionTheme==='string'?msg.sessionTheme:null;ONL.friendlyChatEnabled=msg.friendlyChatEnabled!==false;ONL.spectators=msg.spectators||0;
  window.MajabeedFriendPresence?.acceptMajabeed();
  ONL.uids=msg.uids||{}; window.MajabeedSessionPreferences?.syncMajabeed(ONL,message=>oSend(message));
  uiSyncSpectatorJoin();
  // FIX — إصلاح جذري: السيرفر يرسل uids كحقل شقيق لـview (server.js: uids:this._safeUidsMap())، لكن هنا كنا
  // نسند ONL.view=msg.view مباشرة بلا دمج uids فيها إطلاقاً — يعني ONL.view.uids كانت undefined دائماً بكل
  // الأوضاع (جماعي وودي سواء)، لا علاقة لنوع الجلسة بالمشكلة. هذا كان يعطّل fetchAndShowOtherRanks() وزر
  // "إضافة صديق" بشاشة النتيجة بصمت من قبل حتى ميزة النافذة المصغّرة الجديدة على الأفاتار.
  if(ONL.view)ONL.view.uids=msg.uids||{}; // FIX
  if(ONL.view&&ONL.view.names){for(const k in ONL.view.names)ONL.view.names[k]=esc(ONL.view.names[k]);}
  if(ONL.lobby&&ONL.lobby.names){for(const k in ONL.lobby.names)ONL.lobby.names[k]=esc(ONL.lobby.names[k]);}
  if(ONL.result&&ONL.result.scores){for(const k in ONL.result.scores)if(ONL.result.scores[k])ONL.result.scores[k].name=esc(ONL.result.scores[k].name);}
  if(msg.view&&typeof msg.view.now==='number')ONL.offset=msg.view.now-Date.now();
  if(msg.status==='playing'&&!ONL.namedSent){
    ONL.namedSent=true;
    const nm=($('#nameIn').value||'').trim();
    if(nm)oAction({t:'setName',name:nm});
  }
  uiSessionHandleReceipt(msg);
  uiSessionReturnConfigure();if(window.UISessionReturn?.handle('majabeed',msg)===true)return;
  renderOnl();window.MajabeedFriendlyVoice?.syncMajabeed(ONL);window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,msg.now||msg.view?.now);
  if(typeof uiCupState==='function')uiCupState(msg);
  if(MATCH.on)renderMatch(); // QUICK-MATCH — تحديث البحث عند وصول حالة فعلية، بلا interval
  uiWalletSyncPlan();
  uiRenderOnlineFeePending();
}
function oConnect(){
  if(!ONL.active||document.hidden&&window.UISessionReturn?.blocked('majabeed'))return;
  if(ONL.transport==='poll'){oPollLoop();return;}
  const generation=ONL.generation,room=ONL.room,uid=FB.user?.uid;
  const url=onSrvHost()?((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/\/+$/,'')+'/ws/'+room):('wss://'+GAME_SRV+'/ws/'+room);
  ONL.stateReady=false;clearInterval(ONL.connectionTimer);const ws=new WebSocket(url);ONL.ws=ws;
  const current=()=>oSessionCurrent(generation,room)&&ONL.transport==='ws'&&ONL.ws===ws&&FB.user?.uid===uid;
  window.MajabeedFriendPresence?.bindMajabeed(uid,room,generation);
  oArmJoinDeadline(current);
  ws.onopen=async()=>{
    if(!current())return;
    $('#connDot').classList.remove('off');
    const joinMsg=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,features:{sessionReturn:1,connectionQuality:1,freeFriendly:1},sessionToken:ONL.sessionToken,sessionResume:window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch),playerId:ONL.pid,name:(($('#lobbyName')&&$('#lobbyName').value)||$('#nameIn').value||localStorage.getItem('wb-name')||'').trim(),avatar:myAvatar(),tier:ONL.pendingTier||undefined,mode:ONL.pendingTier?(ONL.pendingMode||'solo'):undefined,spectate:ONL.spectateOnly||undefined,friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined});
    if(!current()||ws.readyState!==1)return;
    if(FB.user&&!joinMsg.idToken){oReconnectJoinFailed('تعذّر تأكيد تسجيل الدخول. تحقق من الاتصال ثم أعد المحاولة.',joinMsg.authRetryable!==false);return;}
    ws.send(JSON.stringify(joinMsg));if(!joinMsg.spectate&&ONL.friendlyJoinIntent)ONL.friendlyJoinIntent.sent=true;
    while(ONL.queue.length&&current())ws.send(JSON.stringify(ONL.queue.shift()));
  };
  ws.onclose=()=>{
    if(!current())return;
    if(ONL.status!==null){uiFinishSpectatorJoin('انقطع الاتصال؛ نعيد المشاهدة ويمكنك المحاولة مجددًا',{cancel:false});uiSessionStartFailed();oReconnectJoinFailed();return;}
    uiFinishSpectatorJoin('انقطع الاتصال؛ نعيد المشاهدة ويمكنك المحاولة مجددًا',{cancel:false});
    ONL.stateReady=false;clearInterval(ONL.connectionTimer);window.UISessionReturn?.disconnected('majabeed');window.MajabeedFriendlyVoice?.disconnect('majabeed');if(ONL.you){ONL.connections={...ONL.connections,[ONL.you]:{quality:'offline',updatedAt:Date.now()+(ONL.offset||0)}};uiConnectionPaint();}uiSessionStartFailed();$('#connDot').classList.add('off');ONL.wsFails++;
    if(ONL.wsFails>=2&&ONL.status===null){switchToPoll();return;}
    $('#oHint').innerHTML=ONL.status?'انقطع الاتصال — إعادة المحاولة...':'';
    clearTimeout(ONL.reconnectTimer);
    ONL.reconnectTimer=setTimeout(()=>{if(current())oConnect();},1200);
  };
  ws.onmessage=e=>{
    if(!current())return;
    let msg;try{msg=JSON.parse(e.data);}catch(_){return;}
    if(uiConnectionMessage(msg))return;
    if(msg.type==='error'){
      if(uiOnlineEntryFailed(msg.error))return;
      if(!ONL.stateReady){oReconnectJoinFailed(msg.error,false);return;}
      if(uiSpectatorJoinPending()){uiFinishSpectatorJoin(msg.error);return;}
      window.UISessionReturn?.disconnected('majabeed');uiSessionStartFailed();
      if(ONL.lastSent==='settle'||ONL.lastSent==='timeout'){ONL.lastSent=null;return;}
      oToast(msg.error);return;
    }
    if(msg.type==='wallet'){uiReceiveWallet(msg.wallet||msg);return;}
    if(msg.type==='chat'){oReceiveChat(msg);return;}
    if(msg.type==='react'){oReceiveReact(msg);return;}
    if(msg.type==='state')oHandle(msg);
  };
}
function oReceiveChat(msg){
  if(window.MajabeedSessionChat?.allows('majabeed',ONL)===false)return;
  const v=ONL.view; if(!v)return;
  const isText=typeof msg.text==='string'&&!!msg.text; // FIX — رسالة نص حر
  const ph=isText?null:QUICK_PHRASES.find(p=>p.v===msg.phraseId); // FIX
  if(!isText&&!ph)return;
  // Local quick-send already played once; its authoritative echo is not a preview.
  if(msg.from===ONL.you)return;
  const displayText=isText?msg.text:ph.t; // FIX
  if(!isText){
    const stamp=msg.id??msg.ts;
    playVoice(ph.v,{eventId:stamp==null?undefined:'majabeed:'+ONL.room+':'+msg.from+':'+stamp});
  }
  // FIX — النص الحر يُسجَّل بسجل الصندوق حتى لو وصل من لاعب آخر (رسالتي أنا سُجِّلت محلياً فوراً وقت الإرسال، لا تُكرَّر هنا)
  if(isText&&msg.from!==ONL.you)appendChatHistory({name:msg.name||'لاعب', avatar:msg.avatar, text:msg.text, me:false, fromPid:msg.from,reportIdentity:uiChatReportIdentity(msg.from)}); // FIX — أضفنا fromPid لزر الإبلاغ
  if(msg.from===ONL.you)return; // صوتك وفقاعتك عندك بالفعل انعرضوا وقت الإرسال
  const myIdx=v.seats.indexOf(ONL.you)>=0?v.seats.indexOf(ONL.you):0;
  const seatAt=k=>(v.seats.length===2?UIFriendlyDuel.at(v.seats,myIdx,k):v.seats[(myIdx+k)%4]);
  let bubbleId=null;
  if(seatAt(1)===msg.from)bubbleId='oChatBubbleR';
  else if(seatAt(2)===msg.from)bubbleId='oChatBubbleT';
  else if(seatAt(3)===msg.from)bubbleId='oChatBubbleL';
  if(!bubbleId)return;
  const bub=$('#'+bubbleId);
  if(bub){
    if(isText)SFX.tick(); // FIX — صوت نقرة عند ظهور فقاعة نص حر (الاختصارات الجاهزة لها صوتها الصوتي الخاص أصلاً أعلاه)
    bub.classList.remove('reactBubble');
    bub.textContent=displayText; bub.classList.remove('hidden');
    clearTimeout(bub._t); bub._t=setTimeout(()=>bub.classList.add('hidden'),4000); // FIX — 4 ثوانٍ بدل 2.6 كما طُلب
  }
}
// نظام التفاعلات (صورة شخصية + نص) — يكلّف 50 ذهب، يتحقق منه السيرفر حصرياً قبل البث لبقية اللاعبين
const REACTIONS=[
  {id:'welcome',t:'هلا والله',img:'reactions/react-welcome.png'},
  {id:'wait',t:'لحظة...',img:'reactions/react-wait.png'},
  {id:'ok',t:'تمام',img:'reactions/react-ok.png'},
  {id:'sure',t:'أكيد!',img:'reactions/react-sure.png'},
  {id:'noway',t:'مستحيل!',img:'reactions/react-noway.png'},
  {id:'serious',t:'جدية',img:'reactions/react-serious.png'},
  {id:'howso',t:'كيف كذا؟',img:'reactions/react-howso.png'},
  {id:'enough',t:'خلاص',img:'reactions/react-enough.png'},
  {id:'wewon',t:'فزنا!',img:'reactions/react-wewon.png'},
  {id:'thanks',t:'شكراً',img:'reactions/react-thanks.png'},
];
const EXPRESSIONS=[
  {id:'expr-donkey',t:'غشييم',sprite:0},
  {id:'expr-cheer',t:'كفو عليك',sprite:1},
  {id:'expr-angry',t:'قهرتني',sprite:2},
  {id:'expr-laugh',t:'ههههه',sprite:3},
  {id:'expr-shock',t:'وش ذا؟',sprite:4},
  {id:'expr-smart',t:'العبها صح',sprite:5},
  {id:'expr-clap',t:'يا سلام',sprite:6},
  {id:'expr-calm',t:'هديها',sprite:7}
];
const REACT_COST=50; // عرض فقط؛ الخصم والتحقق من السيرفر
function expressionArt(r){
  return `<i class="expressionArt" aria-hidden="true" style="background-position:${(r.sprite%4)*100/3}% ${Math.floor(r.sprite/4)*100}%"></i>`;
}
function openReactionsPanel(){
  if(!uiOnlineCanPlay())return;
  if(window.MajabeedSessionChat?.mayReactMajabeed()===false)return;
  if(document.getElementById('reactBackdrop'))return;
  const sc=$('#onl');
  const wrap=document.createElement('div');wrap.id='reactBackdrop';
  wrap.innerHTML=`<div id="reactSheet" role="dialog" aria-modal="true" aria-labelledby="expressionTitle" dir="rtl">
    <header class="expressionHeader"><div><h3 id="expressionTitle">التعبيرات</h3><p>مزح وتشجيع على الطاولة</p></div><button class="expressionClose" aria-label="إغلاق">×</button></header>
    <div id="reactGrid">${EXPRESSIONS.map(r=>`<button class="reactBtn" data-id="${r.id}" aria-pressed="false">${expressionArt(r)}<span>${r.t}</span></button>`).join('')}</div>
    <footer class="expressionFooter"><p class="expressionPreview" aria-live="polite">اختر التعبير ثم اسم اللاعب</p><button class="expressionSend" disabled>إرسال <span class="expressionCost"><bdi>${window.VipClient?.active()?'بلس · مجانًا':toH(REACT_COST)}</bdi><span>ذهب</span>${uiGoldCoin()}</span></button></footer>
  </div>`;
  sc.appendChild(wrap);
  const close=()=>{wrap.remove();document.getElementById('oReactBtn')?.focus();};
  wrap.querySelector('.expressionClose').onclick=close;
  wrap.onclick=e=>{if(e.target===wrap)close();};
  wrap.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab'){
      const list=Array.from(wrap.querySelectorAll('button:not(:disabled)'));
      const first=list[0],last=list[list.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  };
  let selected=null,targetPid=null;
  const send=wrap.querySelector('.expressionSend');
  wrap.querySelectorAll('.reactBtn').forEach(b=>{b.onclick=()=>{
    selected=EXPRESSIONS.find(r=>r.id===b.dataset.id);
    wrap.querySelectorAll('.reactBtn').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    wrap.querySelector('.expressionPreview').innerHTML=expressionArt(selected)+`<span>${selected.t}</span>`;
    targetPid=null;send.disabled=true;
    let targets=wrap.querySelector('.expressionTargets');
    if(!targets){targets=document.createElement('div');targets.className='expressionTargets';wrap.querySelector('.expressionFooter').before(targets);}
    targets.innerHTML='<p>اختر اسم اللاعب</p>'+ONL.view.seats.filter(pid=>pid!==ONL.you).map(pid=>`<button data-target="${esc(pid)}" aria-pressed="false"><span class="expressionTargetName" dir="auto">${esc(uiPlayerName(ONL.view,pid))}</span></button>`).join('');
    targets.querySelectorAll('button').forEach(btn=>{btn.onclick=()=>{targetPid=btn.dataset.target;targets.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));wrap.querySelector('.expressionPreview').innerHTML=expressionArt(selected)+`<span>${selected.t}<small>إلى: ${esc(uiPlayerName(ONL.view,targetPid))}</small></span>`;send.disabled=false;};});
  };});
  send.onclick=()=>{if(!selected||send.disabled)return;send.disabled=true;sendReaction(selected.id,targetPid);close();};
  wrap.querySelector('.expressionClose').focus();
}
function sendReaction(reactId,targetPid){
  if(!uiOnlineCanPlay())return;
  if(window.MajabeedSessionChat?.mayReactMajabeed()===false)return;
  if(!ONL.view||!ONL.view.seats.includes(targetPid)||targetPid===ONL.you)return;
  if(!EXPRESSIONS.some(r=>r.id===reactId))return;
  if(!(ONL.active&&ONL.ws&&ONL.ws.readyState===1)){oToast('التعبيرات متاحة أثناء الاتصال بالطاولة');return;}
  oSend({type:'react',reactId,targetPid});
}
// استقبال تفاعل — بنفس منطق استقبال الدردشة بالضبط، لكن نعرضه حتى لصاحبه (بانتظار تأكيد السيرفر الفعلي،
// بعكس الدردشة المجانية اللي تنعرض محلياً فوراً بلا انتظار — هنا فيه تكلفة ذهب حقيقية، فالعرض دليل النجاح)
function oReceiveReact(msg){
  if(window.MajabeedSessionChat?.allowsReactions('majabeed',ONL)===false)return;
  const r=EXPRESSIONS.find(x=>x.id===msg.reactId)||REACTIONS.find(x=>x.id===msg.reactId); if(!r)return;
  const v=ONL.view; if(!v)return;
  if(msg.targetPid&&Number.isInteger(r.sprite)){receiveTargetExpression(msg,r);return;}
  const myIdx=v.seats.indexOf(ONL.you)>=0?v.seats.indexOf(ONL.you):0;
  const seatAt=k=>(v.seats.length===2?UIFriendlyDuel.at(v.seats,myIdx,k):v.seats[(myIdx+k)%4]);
  let bubbleId=null;
  if(msg.from===ONL.you)bubbleId='oChatBubble';
  else if(seatAt(1)===msg.from)bubbleId='oChatBubbleR';
  else if(seatAt(2)===msg.from)bubbleId='oChatBubbleT';
  else if(seatAt(3)===msg.from)bubbleId='oChatBubbleL';
  if(!bubbleId)return;
  const bub=$('#'+bubbleId);
  if(bub){
    bub.classList.add('reactBubble');
    bub.innerHTML=Number.isInteger(r.sprite)?expressionArt(r)+`<span class="expressionCaption">${r.t}</span>`:`<img src="${r.img}" alt="">${r.t}`;
    bub.classList.remove('hidden');
    clearTimeout(bub._t); bub._t=setTimeout(()=>{bub.classList.add('hidden');bub.classList.remove('reactBubble');},2600);
  }
}
// Expressions persist through seat redraws, using one bounded expiry per recipient.
const TARGET_EXPRESSIONS=new Map();
function expressionAvatar(pid){
  const v=ONL.view;if(!v)return null;
  const idx=v.seats.indexOf(pid);if(idx<0)return null;
  const mine=Math.max(0,v.seats.indexOf(ONL.you));
  return document.querySelector(['#oIdent .ava','#oSeatR .ava','#oSeat .ava','#oSeatL .ava'][UIFriendlyDuel.pos(v.seats,mine,idx)]);
}
function syncTargetExpressions(){
  for(const [pid,e] of TARGET_EXPRESSIONS){
    if(e.room!==ONL.room||Date.now()>=e.until){clearTimeout(e.timer);TARGET_EXPRESSIONS.delete(pid);}
  }
  document.querySelectorAll('.targetExpression').forEach(el=>el.remove());
  document.querySelectorAll('.expressionAvatarActive').forEach(el=>el.classList.remove('expressionAvatarActive'));
  for(const [pid,e] of TARGET_EXPRESSIONS){
    const ava=expressionAvatar(pid);if(!ava)continue;
    ava.classList.add('expressionAvatarActive');
    const sticker=document.createElement('span');sticker.className='targetExpression';sticker.setAttribute('aria-label',e.r.t);
    sticker.innerHTML=expressionArt(e.r)+`<span>${e.r.t}</span>`;ava.appendChild(sticker);
  }
}
function receiveTargetExpression(msg,r){
  if(!ONL.view.seats.includes(msg.targetPid))return;
  const old=TARGET_EXPRESSIONS.get(msg.targetPid);if(old)clearTimeout(old.timer);
  const e={r,room:ONL.room,until:Date.now()+20000};
  TARGET_EXPRESSIONS.set(msg.targetPid,e);
  e.timer=setTimeout(()=>{if(TARGET_EXPRESSIONS.get(msg.targetPid)===e){TARGET_EXPRESSIONS.delete(msg.targetPid);syncTargetExpressions();}},20000);
  const from=expressionAvatar(msg.from),to=expressionAvatar(msg.targetPid);
  if(from&&to&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const fly=document.createElement('span');fly.className='expressionFlight';fly.innerHTML=expressionArt(r);
    fly.style.left=a.left+'px';fly.style.top=a.top+'px';document.body.appendChild(fly);
    if(fly.animate){const motion=fly.animate([{transform:'translate(0,0) scale(.7)',opacity:1},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px) scale(1)`,opacity:1}],{duration:650,easing:'ease-in-out'});motion.onfinish=()=>{fly.remove();};motion.oncancel=()=>fly.remove();}else fly.remove();
  }
  syncTargetExpressions();
}
function oNow(){return Date.now()+ONL.offset}
function oNameOf(pid){
  const v=ONL.view;if(!v)return 'لاعب';
  if(pid===ONL.you)return (v.names&&v.names[pid])||'أنت';
  return (v.names&&v.names[pid])||'صديقك';
}
function oToastFromLog(log){ // NEW CODE — إشعار مرئي بالأعلى لأحداث الدخول/المغادرة تحديداً؛ منع التكرار مكفول أصلاً من المستدعي (oSfxFromLog)
  if(log.includes('دخل الطاولة')||log.includes('غادر'))toast2(log); // NEW CODE — نفس آلية التوست العامة الموجودة أصلاً بالتطبيق (تظهر بالأعلى تلقائيًا)
} // NEW CODE
function oSfxFromLog(log){
  if(!log||log===ONL.lastLog)return;ONL.lastLog=log;
  oToastFromLog(log); // NEW CODE — إشعار مرئي بارز لأحداث الدخول/المغادرة تحديداً (باقي الأحداث لها أصلاً تأثيراتها الخاصة أسفل)
  if(log.includes('استقرّت')||log.includes('الأكلة عند'))return; // الاستقرار له مساره الموثوق (lastSettle.seq) — لا نكرر الصوت هنا
  if(log.startsWith('أكلة')){GameSoundManager.playActionSound({capture:true}); const m=log.match(/(\d+)\s*نقطة/); if(m)showEatFx('#oField',parseInt(m[1],10));} // NEW CODE — الأكل العادي من الميدان: صوت الحركة المتبادل، فوري
  else if(log.includes('«وقّف!»'))GameSoundManager.playActionSound(); // NEW CODE — المزايدة: فورية (نظام الصوت الجديد)
  else if(log.includes('أكل'))GameSoundManager.playActionSound({capture:true}); // NEW CODE — سرقة كومة أحد: صوت الحركة المتبادل، فوري
  else if(log.includes('سحب')){if(!window.UICardFlow?.ownsDeckAudio)SFX.draw(3);}
  else if(log.includes('انقلبت'))SFX.draw(1);
}
// حُذفت botAvatarFor بالكامل — كل نقاط استخدامها استُبدلت بـavatarHTML(v.avatars&&v.avatars[pid]) الموحّدة
// === NEW CODE — سحب وإفلات أوراق اليد (Pointer Events: يغطي اللمس والفأرة معاً)، يعمل جنب النقر التقليدي ولا يلغيه ===
// المبدأ: نكتشف هدف الإفلات فقط، ثم نُطلق click() على نفس عنصر الميدان/الكومة/زر الرمي الموجود أصلاً —
// صفر تكرار لمنطق الأكل أو السرقة أو الرمي. لمسة/ضغطة سريعة بلا حركة (<10px) لا تُعدّ سحباً وتُترك لمعالج onclick المعتاد.
const CardDrag={pid:null,started:false,card:null,el:null,ox:0,oy:0,origT:'',hoverEl:null};
const DRAG_START_PX=4;   // NEW CODE — كانت 10: استجابة أسرع لبدء السحب
const DROP_SNAP_PX=34;   // NEW CODE — نصف قطر التقاط الهدف حول الإصبع: الورقة "تروح" للهدف القريب بدل اشتراط الإصبع فوقه بالضبط
// NEW CODE — يجد أقرب هدف صالح (.match/.stealable) ضمن نصف القطر، وإلا العنصر تحت الإصبع مباشرة
function findDropTarget(x,y,dragEl){
  dragEl.style.pointerEvents='none';
  let under=document.elementFromPoint(x,y);
  let tgt=under&&under.closest('.match,.stealable');
  if(!tgt){
    let bestD=DROP_SNAP_PX+1;
    for(const el of document.querySelectorAll('#oField .match,#onl .stealable')){
      const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
      const d=Math.hypot(cx-x,cy-y)-Math.max(r.width,r.height)/2;
      if(d<bestD){bestD=d;tgt=el;}
    }
  }
  dragEl.style.pointerEvents='';
  return {under,tgt};
}
// NEW CODE — سحب وإفلات مقعدك بشاشة اللوبي الجماعي: يحرّك كل لاعب مقعده هو بس، والإفلات فوق لاعب آخر يبدّل مكانيهما
function attachSeatDrag(container){
  const mine=container.querySelector('.lobbyRow.draggableRow');
  if(!mine)return; // لست بمقعد بهذي الطاولة (متفرج) — لا سحب
  const fromSeat=Number(mine.dataset.seat);
  const st={pid:null,started:false,ghost:null,hoverZone:null};
  mine.addEventListener('pointerdown',e=>{
    st.pid=e.pointerId;st.started=false;st.ox=e.clientX;st.oy=e.clientY;
    try{mine.setPointerCapture(e.pointerId)}catch(_){}
  });
  mine.addEventListener('pointermove',e=>{
    if(st.pid!==e.pointerId)return;
    const dx=e.clientX-st.ox,dy=e.clientY-st.oy;
    if(!st.started){
      if(Math.hypot(dx,dy)<10)return;
      st.started=true;
      const r=mine.getBoundingClientRect();
      st.ghost=mine.cloneNode(true); st.ghost.classList.add('ghostDrag');
      st.ghost.style.left=r.left+'px'; st.ghost.style.top=r.top+'px'; st.ghost.style.width=r.width+'px';
      document.body.appendChild(st.ghost);
      mine.classList.add('dragging');
    }
    e.preventDefault();
    const r0=mine.getBoundingClientRect();
    st.ghost.style.transform=`translate3d(${dx}px,${dy}px,0)`;
    st.ghost.style.left=r0.left+'px'; st.ghost.style.top=r0.top+'px';
    st.ghost.style.pointerEvents='none';
    const under=document.elementFromPoint(e.clientX,e.clientY);
    const zone=under&&under.closest('.teamZone');
    if(zone!==st.hoverZone){
      if(st.hoverZone)st.hoverZone.classList.remove('dropTarget');
      if(zone)zone.classList.add('dropTarget');
      st.hoverZone=zone;
    }
  });
  const finish=e=>{
    if(st.pid!==e.pointerId)return;
    const wasStarted=st.started; st.pid=null;st.started=false;
    if(st.hoverZone){st.hoverZone.classList.remove('dropTarget');st.hoverZone=null}
    mine.classList.remove('dragging');
    if(st.ghost){st.ghost.remove();st.ghost=null}
    if(!wasStarted)return;
    const under=document.elementFromPoint(e.clientX,e.clientY);
    const targetRow=under&&under.closest('.lobbyRow[data-seat]');
    if(targetRow){
      const toSeat=Number(targetRow.dataset.seat);
      if(toSeat!==fromSeat)oSend({type:'moveSeat',toIndex:toSeat}); // إفلات فوق مقعد آخر مشغول = تبديل — السيرفر يرفض بصمت لو المقعد فارغ (بوت احتياطي بعد)
    }
  };
  mine.addEventListener('pointerup',finish);
  mine.addEventListener('pointercancel',finish);
}
function attachHandCardDrag(el,c,isMyTurnNow,opts){
  const waqfBid=!!(opts&&opts.waqfBid);
  el.addEventListener('pointerdown',e=>{
    if(!isMyTurnNow()||e.button>0)return;
    CardDrag.pid=e.pointerId;CardDrag.card=c;CardDrag.el=el;CardDrag.started=false;
    CardDrag.ox=e.clientX;CardDrag.oy=e.clientY;
    try{el.setPointerCapture(e.pointerId)}catch(_){}
  });
  el.addEventListener('pointermove',e=>{
    if(CardDrag.pid!==e.pointerId||CardDrag.card!==c)return;
    const dx=e.clientX-CardDrag.ox,dy=e.clientY-CardDrag.oy;
    if(!CardDrag.started){
      if(Math.hypot(dx,dy)<DRAG_START_PX)return; // NEW CODE
      CardDrag.started=true;
      playVoice('dragSound');
      // نحدد الورقة الآن (نفس أثر الضغط) لتنكشف علامات match/stealable الحقيقية بالميدان والكوم — إلا بوضع وقّف (لا تحديد، الهدف واحد: الميدان)
      if(!waqfBid&&(!ONL.sel||ONL.sel.id!==c.id)){ONL.sel=c;closeChatPanels();renderOnl(); // NEW CODE — نفس إغلاق المحادثة، مسار التحديد ببدء السحب
        const fresh=document.querySelector('#oHand [data-id="'+c.id+'"]');
        if(fresh){try{fresh.setPointerCapture(e.pointerId)}catch(_){} CardDrag.el=fresh;}
      }
      CardDrag.el.classList.add('dragging');
      CardDrag.origT=CardDrag.el.style.transform||'';
    }
    e.preventDefault();
    const drEl=CardDrag.el;
    const tilt=Math.max(-10,Math.min(10,dx/10));
    drEl.style.transform=`translate3d(${dx}px,${dy}px,0) scale(1.12) rotate(${tilt}deg)`;
    const {tgt}=findDropTarget(e.clientX,e.clientY,drEl); // NEW CODE — التقاط بنصف قطر
    if(tgt!==CardDrag.hoverEl){
      if(CardDrag.hoverEl)CardDrag.hoverEl.classList.remove('dropHighlight');
      if(tgt)tgt.classList.add('dropHighlight');
      CardDrag.hoverEl=tgt;
    }
  });
  const finish=e=>{
    if(CardDrag.pid!==e.pointerId)return;
    const wasStarted=CardDrag.started;
    CardDrag.pid=null;CardDrag.started=false;
    if(!wasStarted)return; // نقرة/لمسة سريعة بلا حركة — onclick يتكفّل بها
    const drEl=CardDrag.el;
    drEl.classList.remove('dragging');
    if(CardDrag.hoverEl)CardDrag.hoverEl.classList.remove('dropHighlight');
    const {under,tgt}=findDropTarget(e.clientX,e.clientY,drEl); // NEW CODE — التقاط بنصف قطر
    CardDrag.hoverEl=null;
    const inField=under&&under.closest('#oField,#oWaqf,#oWaqfStack');
    if(waqfBid){ // NEW CODE — وضع وقّف: الإفلات فوق الميدان أو أوراق الأكلة = مزايدة بهذه الورقة
      // FIX — كانت تشترط وقوع الإصبع بالضبط داخل هالحاويات الثلاث (inField)، فأي إفلات قريب لكن خارجها
      // بدقّة (حرف واحد فوق حافة الصندوق مثلاً) يُرفَض وترجع الورقة — رغم إنه بوضع وقّف ما فيه أصلاً أي هدف
      // ثانٍ ممكن (السحب نحو المزايدة = مزايدة، نقطة واحدة لا اختيار)، فلا داعي لدقة بكسل. صار يتساهل بمسافة
      // ٦٠px عن أقرب حافة لأي من الحاويات ذات الصلة (تضمنّت #oBidBtn نفسه أيضاً)، نفس فلسفة findDropTarget
      // بالأعلى (أقرب هدف صالح ضمن نصف قطر) لكن مطبَّقة هنا صراحة لأن وقّف ما تمر أصلاً بـfindDropTarget.
      let ok=!!inField; // FIX
      if(!ok){ // FIX
        for(const sel of ['#oField','#oWaqf','#oWaqfStack','#oBidBtn']){ // FIX
          const zEl=document.querySelector(sel); if(!zEl)continue; // FIX
          const r=zEl.getBoundingClientRect(); // FIX
          const cx=Math.max(r.left,Math.min(e.clientX,r.right)), cy=Math.max(r.top,Math.min(e.clientY,r.bottom)); // FIX — أقرب نقطة داخل المستطيل للإصبع (صفر لو الإصبع أصلاً بداخله)
          if(Math.hypot(cx-e.clientX,cy-e.clientY)<=60){ok=true;break;} // FIX
        } // FIX
      } // FIX
      if(ok&&e.type==='pointerup'){SFX.tick();oAction({t:'bid',cardId:c.id});return} // FIX — ok بدل inField مباشرة
    }else{
      if(tgt&&e.type==='pointerup'){tgt.click();return}
      const tb=$('#oThrow');
      // FIX — نفس علّة وقّف بالضبط، بالفرع الثاني هذا: رمي ورقة لا تطابق شي (لا tgt) كان يشترط inField
      // بالضبط أيضاً — سحبها للميدان وإفلاتها قريباً منه لكن خارج حدوده بدقّة كان يُرفَض بصمت، فتبين
      // "الورقة ما تنزل". نفس التساهل بمسافة 60px عن #oField تحديداً (الهدف الوحيد هنا، بخلاف وقّف ما فيه
      // زر مقابل نرجع له، فقط الميدان نفسه).
      let okThrow=!!inField; // FIX
      if(!okThrow){ // FIX
        const fEl=document.querySelector('#oField'); // FIX
        if(fEl){ // FIX
          const r=fEl.getBoundingClientRect(); // FIX
          const cx=Math.max(r.left,Math.min(e.clientX,r.right)), cy=Math.max(r.top,Math.min(e.clientY,r.bottom)); // FIX
          if(Math.hypot(cx-e.clientX,cy-e.clientY)<=60)okThrow=true; // FIX
        } // FIX
      } // FIX
      if(okThrow&&tb&&!tb.disabled&&e.type==='pointerup'){tb.click();return} // FIX — okThrow بدل inField مباشرة
    }
    // إفلات غير صالح أو إلغاء — تراجع مرن لمكانها الأصلي
    drEl.style.transition='transform .3s cubic-bezier(.34,1.56,.64,1)';
    drEl.style.transform=CardDrag.origT;
    drEl.addEventListener('transitionend',()=>{drEl.style.transition=''},{once:true});
  };
  el.addEventListener('pointerup',finish);
  el.addEventListener('pointercancel',finish);
}
function renderOnl(){
  window.MajabeedScreenAwake?.sync();
  window.MajabeedSessionTheme?.syncMajabeed(ONL);
  window.MajabeedSessionChat?.syncMajabeed(ONL);window.MajabeedFriendlyVoice?.syncMajabeed(ONL);
  window.MajabeedSessionTheme?.applyMajabeed(ONL);
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  if(!ONL.active)return;
  if(typeof uiPlayerPanelsRoom==='function')uiPlayerPanelsRoom('online:'+ONL.room);
  const finale=window.MajabeedFinale?.presentation();
  const st=finale?'playing':ONL.status;
  if(st==='lobby'||st==='waiting'){renderLobby();return}
  $('#onlWait').classList.add('hidden');
  if(st==='over'){renderOver();return} // النتيجة تحاول تظهر حتى لو الـview ما وصل كامل بعد
  let v=finale?.view||ONL.view; if(!v)return;
  // NEW CODE — إغلاق تلقائي للمحادثة عند دخول مرحلة وقّف تحديداً (كشف انتقال حالة، نفس نمط ONL._lastSettleSeq
  // بالأسفل): الكروت المضيئة (.waqfPlayable) تتعارض z-index مع صندوق المحادثة المفتوح لو تُرك مفتوحاً
  // Keep an open composer in place when another player starts a bid.
  ONL._lastPhase=v.phase;
  // FIX — المحادثة (حرة + اختصارات معاً، بنفس الصندوق الآن) تظهر فقط بالجلسات الودية، تُخفى كلياً بالمنافسات الرسمية
  // FIX — المحادثة (حرة + اختصارات معاً، بنفس الصندوق الآن) تظهر فقط لمن هو مقعود فعلياً بجلسة ودية — المتفرج
  // (v.me فارغة تحديداً لغير المقعودين حسب viewFor بالسيرفر) لا يراها إطلاقاً، بغض النظر عن نوع الجلسة —
  // كان الصندوق يظهر له بالخطأ رغم إن السيرفر يرفض أي رسالة منه أصلاً ("المتفرج لا يتكلم")، فيكتب ويرسل بلا أي نتيجة ظاهرة له
  const chatWrapEl=$('#oChatWrap'); if(chatWrapEl)chatWrapEl.style.display=(v.isFriendly&&!!v.me)?'':'none'; // FIX
  // أي استقرار وقّف: مسكة قصيرة جدًا بس عشان حركة "استقامة الورق بتجاه الفائز" تكمل، بدون تعليق طويل
  // نعتمد على lastSettle من السيرفر مباشرة (مو استنتاج من تتابع اللقطات) — لأن التسوية بالجولة الختامية تصير لحظيًا ضمن نفس حركة المزايدة، فما يوصل العميل أي لقطة وسيطة تُظهر آخر حائز قبل التسوية
  if(v.lastSettle&&v.lastSettle.seq!==ONL._lastSettleSeq){
    const firstSighting=ONL._lastSettleSeq===undefined; // FIX — أول ما نشوف أي seq بعد دخول/إعادة اتصال/جولة جديدة: نتبنّاه بصمت بلا أي صوت أو طيران — كان غياب هذا الحارس يجعل أول رسالة تحمل استقراراً قديماً (بعد انضمام أو بداية جولة) تُشغّل الكتلة كاملة زوراً — غالباً فور رمية اللاعب نفسه غير المرتبطة، بكروت قديمة وباتجاه حائز قديم — هذا بالضبط "يتطاير له وهو ما أكل، فقط لأنه لعب"
    ONL._lastSettleSeq=v.lastSettle.seq;
    if(!firstSighting&&!window.UICardFlow){ // v329: the measured visual layer owns settlement; no synthetic phase hold.
    ONL._holdUntil=Date.now()+380;
    GameSoundManager.playCardArrive(); // NEW CODE — صوت حقيقي بدل الكشط المبرمج: استقرار المزايدة (الأونلاين، عبر lastSettle.seq الموثوق)
    const holder=v.lastSettle.holder;
    // FIX — أُعيد بناء الطيران من *بيانات* الاستقرار (v.lastSettle.cards) لا من استنساخ DOM الكومة:
    // (١) الاستنساخ كان يلتقط كومة الإطار السابق — والخطفة الختامية تُحسم ضمن نفس الحركة، فالمستنسخ يعرض
    // الكومة *قبل* ورقة الخاطف — "ليست نفس آخر أكلة". البيانات تحمل الكروت النهائية الفعلية دائماً.
    // (٢) cssText كانت تمسح background-image (وجه الورقة inline) — "الورقة فارغة". cardEl يبنيها بوجهها الصحيح.
    // (٣) fill:'forwards' + صمام حذف احتياطي — يستحيل يبقى شبح عالق بالطاولة مهما صار (كالورقة البيضاء بلقطتك).
    try{ // FIX
      const myI=Math.max(0,v.seats.indexOf(ONL.you)); // FIX
      const rel=UIFriendlyDuel.pos(v.seats,myI,v.seats.indexOf(holder)); // FIX — نفس حساب kOf (يُعرَّف لاحقاً بالدالة، فنحسبه محلياً)
      const u=STACK_DIR_UNIT[rel]||{x:0,y:1}; // FIX
      const wrap=$('#oWaqfStack')||$('#oField'); // FIX — مركز الانطلاق: موضع الكومة الفعلي على الشاشة
      const wr=wrap?wrap.getBoundingClientRect():{left:innerWidth/2-40,top:innerHeight/2-60,width:80,height:120}; // FIX
      const cx=wr.left+wr.width/2, cy=wr.top+wr.height/2-18; // FIX — رُفعت ١٨px إضافية بطلبك: تطابق مكان الكومة المرئي بدقة أكبر
      const cardsArr=(v.lastSettle.cards||[]).slice(-6); // FIX — آخر ٦ تكفي بصرياً لأكبر كومة
      cardsArr.forEach((c,i)=>{ // FIX
        const j=i-(cardsArr.length-1)/2; // FIX — تروّس خفيف حول المركز
        const g=cardEl(c,'sm'); // FIX — وجه الورقة الحقيقي (background-image من cardEl نفسها)
        g.style.position='fixed'; g.style.left=(cx-25+j*7)+'px'; g.style.top=(cy-36)+'px'; // FIX
        g.style.width='51px'; g.style.height='72px'; g.style.zIndex='400'; g.style.pointerEvents='none'; // FIX — نفس قياس ورق الكومة
        g.style.transform='rotate('+(j*4)+'deg)'; // FIX
        document.body.appendChild(g); // FIX — مثبّتة على مستوى الصفحة: محصّنة من أي إعادة رسم
        const anim=uiCardMotion(g,[ // FIX
          {transform:'translate(0,0) rotate('+(j*4)+'deg) scale(1)',opacity:1}, // FIX
          {transform:'translate('+(u.x*240)+'px,'+(u.y*240)+'px) rotate('+(j*4)+'deg) scale(.55)',opacity:0} // FIX
        ],{duration:360,easing:'cubic-bezier(.4,0,.7,1)',fill:'forwards'},true); // FIX — forwards: تبقى مختفية حتى الحذف، بلا ومضة رجوع
        if(anim)anim.onfinish=()=>{try{g.remove()}catch(_){}}; // FIX
        setTimeout(()=>{try{g.remove()}catch(_){}} ,800); // FIX — صمام الأمان
      }); // FIX
    }catch(e){} // FIX
    ONL._settleInfo={holder,name:v.names[holder]||'لاعب',pts:v.lastSettle.pts};
    ONL._settleWaqf={contested:v.lastSettle.cards||[],rank:v.lastSettle.rank,holder:v.lastSettle.holder,endgame:v.lastSettle.endgame};
    setTimeout(()=>{ if(ONL._holdUntil&&Date.now()>=ONL._holdUntil){ONL._holdUntil=0;ONL._settleInfo=null;ONL._settleWaqf=null;renderOnl();} },400);
    } // FIX — إغلاق حارس firstSighting
  }
  if(ONL._holdUntil&&Date.now()<ONL._holdUntil){
    v={...v,phase:'waqf',waqf:ONL._settleWaqf}; // لسه بفترة المسك — نعرض شكل الكومة النهائي الموثوق وهو "يستقر"
  }else if(ONL._holdUntil){
    ONL._holdUntil=0; // خلصت المهلة، ارجع للحالة الحقيقية الحالية
  }
  const seated=uiOnlineCanPlay();
  uiRenderSpectatorStatus(v,seated);
  ONL.viaInviteJoin=false;
  oSfxFromLog(v.log);
  uiRenderMatchHeader(v,true);
  const specEl=$('#oSpecCount');
  if(ONL.spectators>0){ $('#oSpecN').textContent=ONL.spectators; specEl.classList.remove('hidden'); }
  else specEl.classList.add('hidden');
  $('#oGoalBanner').classList.add('hidden'); // الهدف صار شارة بجانب العنوان فوق، ما نحتاج شريط منفصل تحته
  const me=ONL.you;
  const myTurn=!ONL.paymentPending&&seated&&v.phase==='turn'&&v.turn===me&&st==='playing';
  const myIdx=v.seats.indexOf(me)>=0?v.seats.indexOf(me):0;
  const seatAt=k=>(v.seats.length===2?UIFriendlyDuel.at(v.seats,myIdx,k):v.seats[(myIdx+k)%4]); // 1=يمين 2=أعلى 3=يسار (عكس عقارب الساعة)
  const seatEls={1:$('#oSeatR'),2:$('#oSeat'),3:$('#oSeatL')};
  const isBot=pid=>v.humans.indexOf(pid)<0;
  const teamOf=pid=>v.seats.indexOf(pid)%2;
  const teamCombinedPts=pid=>v.mode==='team'?v.seats.filter(q=>teamOf(q)===teamOf(pid)).reduce((s,q)=>s+(v.piles[q]?v.piles[q].points:0),0):v.piles[pid].points; // NEW CODE — بالجماعي: مجموع نقاط الفريق كامل (نفس معادلة انتهاء الجولة بـgameLogic.js)؛ بالفردي: نقطتي لحالي
  // مقاعد الخصوم الثلاثة (منطق مشترك مع الفردي عبر renderSeatCard)
  for(const k of [1,2,3]){
    const pid=seatAt(k), el=seatEls[k];
    if(!pid)continue;
    const p=uiAuctionPile(v.waqf,pid,v.piles[pid]);
    const hisTurn=v.phase==='turn'&&v.turn===pid;
    const mate=seated&&(v.mode==='team'&&teamOf(pid)===teamOf(me));
    const isHolder=v.phase==='waqf'&&v.waqf&&v.waqf.holder===pid;
    const holderVal=isHolder?v.waqf.contested.reduce((s,c)=>s+cardVal(c),0):0;
    const seatUid=isBot(pid)?null:(v.uids&&v.uids[pid]); // NEW CODE — نحلّه وقت البناء، لا وقت النقر لاحقاً (نفس نمط addFriendBtnHTML الحالي)
    const seatName=uiPlayerName(v,pid), seatAva=v.avatars&&v.avatars[pid];
    const pb=renderSeatCard(el,{
      turn:hisTurn,
      holderBadgeHtml:isHolder?`<div class="holderVal">${toH(holderVal)}</div>`:'',
      avaHtml:avatarHTML(v.avatars&&v.avatars[pid],52), // الإصلاح الجوهري: كانت isBot(pid)?botAvatarFor(pid):... — botAvatarFor دالة منفصلة قديمة تتجاهل v.avatars كلياً (تعتمد فقط على رقم البوت)، فصور البوتات الجديدة من السيرفر ما كانت تظهر إطلاقاً
      nameHtml:`${esc(seatName)}${mate?' <span style="color:var(--peach2)">(شريكك)</span>':''}`,
      autoControlled:!!(v.autoControlled&&v.autoControlled[pid]),teamScore:!window.UITableHUD?.active()&&v.mode==='team',
      handCount:v.handCounts[pid],
      pts:toH(window.UITableHUD?.active()?(v.piles[pid]?.points||0):teamCombinedPts(pid)), // Individual pile points beside each player.
      pct:goalPct(window.UITableHUD?.active()?(v.piles[pid]?.points||0):teamCombinedPts(pid),v.tierGoal),
      pileTopCard:p.top,pileCount:p.count,
      pileBadgeHtml:uiPileCountHTML(p.count),
      onAvaClick:seatUid?(()=>MiniProfile.open(seatUid,seatName,seatAva)):null // NEW CODE — بوت أو بلا uid موثّق = بلا تفاعل إطلاقاً
    });
    uiMarkAuctionPile(pb,p);
    if(typeof uiPaintPlayerPanel==='function')uiPaintPlayerPanel(el,{tone:v.seats.indexOf(pid),uid:seatUid,bot:isBot(pid),self:pid===ONL.you});
    // سرقة هذه الكومة؟
    pb.classList.remove('stealable');pb.onclick=null;
    if(myTurn&&ONL.sel&&p.top){
      const t=p.top, opp=(v.mode!=='team')||teamOf(pid)!==teamOf(me);
      const match=(ONL.sel.rank===JOKER||t.rank===ONL.sel.rank);
      if(match&&(opp||v.allowPartner)){
        pb.classList.add('stealable');
        pb.onclick=()=>{oAction({t:'steal',cardId:ONL.sel.id,from:pid});ONL.sel=null};
      }
    }
  }
  // الرزمة
  const ds=$('#oDeckStack');ds.classList.toggle('empty',v.deckCount===0);
  ds.querySelectorAll('.card,.cnt,.lbl').forEach(e=>e.remove());
  const layers=v.deckCount===0?0:Math.min(3,Math.ceil(v.deckCount/34));
  for(let i=0;i<layers;i++){const bk=cardEl(null,'sm');bk.style.position='absolute';bk.style.top=(-i*2.5)+'px';bk.style.right=(i*2)+'px';ds.appendChild(bk)}
  if(!layers){const ph=document.createElement('div');ph.className='card sm';ph.style.opacity='.25';ds.appendChild(ph)}
  ds.insertAdjacentHTML('beforeend',`<div class="cnt">${v.deckCount}</div>`);
  if(typeof uiScheduleDrawStock==='function')uiScheduleDrawStock(true);
  // الميدان — أثناء معركة وقّف نعرض التكديس بدل الأوراق المبعثرة العادية
  const fld=$('#oField');
  const waqfActive=v.phase==='waqf'&&v.waqf;
  $('#oWaqfStack').classList.toggle('hidden',!waqfActive);
  $('#oWaqfValR').classList.add('hidden'); // ما نحتاج رقم القيمة تحت الورق نهائيًا
  $('#oWaqfCntL').classList.toggle('hidden',!waqfActive);
  $('#oWaqfBanner').classList.toggle('hidden',!waqfActive);
  if(!waqfActive)ONL._lastWaqfBannerTxt=null; // NEW CODE — نصفّرها عند الإخفاء، يضمن الحدث التالي يُعامل كجديد حتى لو نصه مطابق لحدث سابق
  $('#oWaqfActionWrap').classList.add('hidden'); // NEW CODE — صندوق "وقّف" أُلغي كلياً: الورقة الصالحة نفسها بيد اللاعب هي أداة المزايدة (نقرة أو سحب للميدان)
  const kOf=pid=>{const idx=v.seats.indexOf(pid);return idx<0?0:UIFriendlyDuel.pos(v.seats,myIdx,idx)}; // 0=أنا 1=يمين 2=أعلى 3=يسار
  if(waqfActive){
    // FIX — هذا بالضبط سبب "الورقة تتجه لمن أكلها والمزاد ما انتهى": كان لسا يستدعي renderScatterField هنا
    // بمعلومة lastEaterSeat، فيطلق شبحاً طائراً نحو صاحب الكومة الحالي *لحظة كل أكلة* (حتى لو النافذة لسا
    // مفتوحة وممكن تُخطَف). هذا خطأ تصميمي: ما فيه أي داعٍ لحركة "نحو لاعب" هنا إطلاقاً — الحركة الوحيدة
    // المطلوبة نحو لاعب معيّن هي حركة الاستقرار النهائي (مربوطة حصراً بـv.lastSettle.seq أعلى الدالة، تنتظر
    // تأكيد السيرفر الفعلي إن النافذة انتهت). الميدان هنا يُفرَّغ ببساطة — أوراقه تظهر كومة وقّف بحركة دخولها
    // الخاصة (من جهة كل لاعب رمى/أكل، لا نحو أحد) عبر renderBidStack أدناه، بلا أي طيران مسبق لغير مكانه.
    fld.innerHTML=''; // FIX
    fld.style.visibility='hidden'; // FIX
    clearTimeout(ONL._fieldHideTimeout); // FIX
    ONL._lastFieldMap=new Map(); // FIX
    const stk=$('#oWaqfStack');stk.innerHTML='';
    const all=uiAuctionCards(v.waqf); // v357 — targeted pile cards remain at their owners until settlement.
    ONL._stackJitter=ONL._stackJitter||new Map(); // إزاحة/ميلان عشوائي لكل ورقة يُحسب مرة واحدة فقط ويُحفظ — بدونه كانت الكومة ستهتز بعشوائية جديدة بكل رسم
    // v350 — نفس حجم الكومة المسطحة في المحلي والأونلاين، مع حفظ اتجاه المزايدة والحسم.
    ONL._lastStackIds=renderBidStack(stk,all,{
      jitterMap:ONL._stackJitter,
      prevIds:ONL._lastStackIds||new Set(),
      size:{w:54,h:77}, // v350 — حجم الكومة المعتمد في المعاينة
      dirForCard:c=>{
        const targetPid=c.by!=null?c.by:v.waqf.holder;
        return STACK_DIR_UNIT[kOf(targetPid)];
      }
    });
  }else{
  fld.style.visibility='visible';
  // الميدان — مواقع دخول/خروج الورقة حسب اتجاه صاحبها (منطق مشترك مع الفردي عبر renderScatterField)
  ONL._lastFieldMap=renderScatterField(fld,v.field,{
    prevMap:ONL._lastFieldMap, sel:ONL.sel, myTurn,
    dirFor:seat=>FIELD_DIR_XY[kOf(seat)]||FIELD_DIR_XY[0],
    lastEaterSeat:v.lastEater,
    onMatchClick:f=>{const r=ONL.sel.rank===JOKER?(f.rank!==JOKER?f.rank:((v.field.find(x=>x.rank!==JOKER)||{rank:JOKER}).rank)):ONL.sel.rank;
      oAction({t:'eat',cardId:ONL.sel.id,rank:r});ONL.sel=null},
    emptyHtml:'<div id="fieldEmpty"></div>'
  });
  }
  // أنا (أو، لو أنا مشاهد، أعرض أول لاعب فعلي بدل بيانات فارغة باسم "أنت")
  const bottomPid=seatAt(0); // v365 — preserve the same perspective as card motion, expressions and timer rings.
  const id=$('#oIdent');
  const bottomTurn=v.phase==='turn'&&v.turn===bottomPid;
  id.classList.toggle('turnGlow',bottomTurn);
  const auto=!!(v.autoControlled&&v.autoControlled[bottomPid]);
  const resume=seated&&auto&&v.canResumeControl===true;
  id.innerHTML=`${bottomTurn?'<div class="bubble">'+(seated?'دورك':'دوره')+'</div>':''}<div class="uiSelfName"><div class="nm">${esc(uiPlayerName(v,bottomPid))}</div>${resume?'<button id="uiResumeControl" type="button" title="إلغاء التحكم التلقائي والعودة للعب اليدوي">أستعيد التحكم</button>':auto?'<span class="uiAutoText">تحكم تلقائي</span>':''}</div><div class="ava">${seated?avatarHTML(myAvatar(),52):avatarHTML(v.avatars&&v.avatars[bottomPid],52)}</div>`;
  if(typeof uiPaintPlayerPanel==='function')uiPaintPlayerPanel(id,{tone:v.seats.indexOf(bottomPid),uid:v.uids&&v.uids[bottomPid],bot:isBot(bottomPid),self:seated});
  syncTargetExpressions();
  if(resume)$('#uiResumeControl').onclick=()=>{
    if(ONL.transport!=='poll'&&(!ONL.ws||ONL.ws.readyState!==1)){oToast('انتظر عودة الاتصال لاستعادة التحكم');return;}
    oSend({type:'resume-control'});
    $('#uiResumeControl').textContent='جارٍ الاستعادة…';
  };
  const myPile=uiAuctionPile(v.waqf,bottomPid,v.piles[bottomPid]||{points:0,count:0,top:null});
  const myDisplayPts=window.UITableHUD?.active()?(v.piles[bottomPid]?.points||0):(v.piles[bottomPid]?teamCombinedPts(bottomPid):0);
  const mp=$('#oMyPile');mp.innerHTML=`<span class="pts"><i class="ptsFill" style="width:${goalPct(myDisplayPts,v.tierGoal)}%"></i><b>${toH(myDisplayPts)} <small>${v.mode==='team'&&!window.UITableHUD?.active()?'للفريق':'نقطة'}</small></b></span>`;
  if(myPile.top){const w2=document.createElement('div');w2.style.cssText='display:flex;align-items:center;gap:4px';w2.appendChild(uiPileCard(myPile.top,myPile.count));
    w2.insertAdjacentHTML('beforeend',uiPileCountHTML(myPile.count));uiMarkAuctionPile(w2,myPile);mp.appendChild(w2)}
  // يدي — تباعد ديناميكي يملأ الشاشة (نفس الفردي)
  const hd=$('#oHand');
  const anyTop=k=>{const pid=seatAt(k);const t=v.piles[pid]?.top;if(!t)return false;
    const opp=(v.mode!=='team')||teamOf(pid)!==teamOf(me);return (opp||v.allowPartner)?t:false}; // FIX — نُقلت خارج الشرط أدناه: تُستخدم لاحقاً بقسم التلميح (سطر ~4030) اللي يكمل الاشتغال حتى أثناء السحب، فتعريفها لازم غير مشروط
  // FIX — الإصلاح الجذري لعلة "أسحب الورقة وأطقها وما تنزل": أي تحديث حالة يصل أثناء سحب فعلي جارٍ (حركة لاعب
  // آخر، نبضة حضور، أي شي يستدعي renderOnl) كان يعيد بناء #oHand بالكامل — العنصر الممسوك حالياً (وعليه
  // setPointerCapture) يُحذف من DOM ضمن hd.innerHTML=''، فيسحب المتصفح التقاط المؤشر عنه صامتاً. حدث
  // pointerup اللي يطلقه المستخدم فعلياً بعدها ما يصل لأي مستمع سحب مسجَّل — لا شيء يُنفَّذ، والورقة تبقى
  // بصرياً بمكانها (تبدو "ما نزلت"). الحل: تخطَّ إعادة بناء اليد بالكامل ما دام سحب جارٍ فعلاً — العنصر
  // الممسوك وكل مستمعاته يبقون سليمين حتى ينتهي السحب (نقرة/إفلات)، فيعاود الرسم الطبيعي بعدها مباشرة.
  if(!(CardDrag.started&&CardDrag.pid!=null)){ // FIX
  hd.innerHTML='';
  // NEW CODE — أهداف الورقة الفعلية: رتب مطابقة بالميدان + كوم قابلة للسرقة. لو هدف واحد فقط → النقرة الأولى تنفّذه مباشرة بلا خطوة تحديد
  const cardTargets=c=>{
    const out=[];
    if(c.rank!==JOKER){ if(v.field.some(f=>f.rank===c.rank))out.push({t:'eat',cardId:c.id,rank:c.rank}); }
    else{ const rs=[...new Set(v.field.filter(f=>f.rank!==JOKER).map(f=>f.rank))]; for(const r of rs)out.push({t:'eat',cardId:c.id,rank:r}); if(!rs.length&&v.field.length)out.push({t:'eat',cardId:c.id,rank:JOKER}); }
    for(let k=1;k<=3;k++){const t=anyTop(k);if(t&&(c.rank===JOKER||t.rank===c.rank))out.push({t:'steal',cardId:c.id,from:seatAt(k)});}
    return out;
  };
  if(seated){ // v365 — spectator has a dedicated viewing footer, never a participant hand.
  const mh=sortHandPriority(v.myHand||[]); // نفس منطق الفردي: جوكر، متكرر كمجموعة، ثم فريد
  applyHandSpacing(hd,mh.length); // REVERT
  for(const [i,c] of mh.entries()){
    const el=cardEl(c);
    el.style.zIndex=mh.length-i;
    if(ONL.sel&&ONL.sel.id===c.id)el.classList.add('sel');
    let canEat=false;
    if(c.rank===JOKER)canEat=v.field.length>0||[1,2,3].some(k=>anyTop(k));
    else{
      canEat=v.field.some(f=>f.rank===c.rank)
        ||[1,2,3].some(k=>{const t=anyTop(k);return t&&t.rank===c.rank});
    }
    if(myTurn&&canEat)el.classList.add('eatable');
    // NEW CODE — مرحلة وقّف: إبراز الأوراق الصالحة للمزايدة (الرقم المطلوب أو الجوكر) وتعتيم/تعطيل الباقي — فقط عندما يحق لي المزايدة
    if(v.phase==='waqf'&&v.waqf&&seated&&v.canBid){
      const ok=c.rank===v.waqf.rank||c.rank===JOKER;
      el.classList.add(ok?'waqfPlayable':'dimmed-card');
      if(ok){
        el.onclick=()=>{SFX.tick();oAction({t:'bid',cardId:c.id})}; // نقرة على الورقة الصالحة = مزايدة مباشرة
        attachHandCardDrag(el,c,()=>true,{waqfBid:true}); // NEW CODE — أو سحبها للميدان = نفس المزايدة
      }
      else{hd.appendChild(el);continue}
    }else{
      el.onclick=()=>{
        if(!myTurn)return;SFX.tick();
        const tg=cardTargets(c);
        if(tg.length===1&&!(ONL.sel&&ONL.sel.id===c.id)){ONL.sel=null;oAction(tg[0]);return} // NEW CODE — هدف وحيد: الورقة تروح لهدفها مباشرة بنقرة واحدة
        const wasSel=ONL.sel&&ONL.sel.id===c.id;
        ONL.sel=wasSel?null:c;
        if(!wasSel)closeChatPanels(); // NEW CODE — إغلاق المحادثة عند تحديد ورقة جديدة فقط (.sel يتعارض z-index مع المحادثة المفتوحة)
        renderOnl(); // أكثر من هدف (أو لا هدف): تحديد كالمعتاد ليختار اللاعب/يرمي
      };
      attachHandCardDrag(el,c,()=>myTurn); // سحب وإفلات، يعمل جنب النقر أعلاه دون أي تعارض
    }
    hd.appendChild(el);
  }
  }
  uiPresentHand(hd);
  } // FIX — إغلاق شرط "لا سحب جارٍ" — التلميح/الأزرار تحتها تكمل تحدّثها الطبيعي حتى أثناء السحب (لا تمس عناصر اليد)
  // التلميح والأزرار
  const hint=$('#oHint'),tb=$('#oThrow'),pb2=$('#oPass');
  pb2.style.display=(myTurn&&v.canPass)?'block':'none';
  pb2.onclick=()=>oAction({t:'pass'});
  $('#oOver').classList.add('hidden');
  if(!seated){hint.innerHTML='';tb.disabled=true}
  else if(!myTurn){hint.innerHTML=v.phase==='waqf'?'':'دور <b>'+(v.names[v.turn]||'لاعب')+'</b>...';tb.disabled=true}
  else if(!ONL.sel){
    hint.innerHTML=v.forced?'<b>الأكل إجباري</b> — كل ورقك ياكل':'اختر ورقة من يدك';
    tb.disabled=true;
  }else{
    const fM=v.field.some(f=>f.rank===ONL.sel.rank)||(ONL.sel.rank===JOKER&&v.field.length>0);
    const sM=[1,2,3].some(k=>{const t=anyTop(k);return t&&(ONL.sel.rank===JOKER||t.rank===ONL.sel.rank)});
    if(fM&&sM)hint.innerHTML='المس الميدان لتاكل أو كومة مضيئة لتسرق كل مكشوفها';
    else if(fM)hint.innerHTML='المس المطابقة في الميدان لتاكلها';
    else if(sM)hint.innerHTML='المس الكومة المضيئة لتسرق كل مكشوفها';
    else if(ONL.sel.rank===JOKER)hint.innerHTML='<b>الجوكر لا يُرمى</b> — يأكل ويوقّف فقط';
    else hint.innerHTML='ما تطابق شيئاً — تقدر ترميها';
    const canThrow=ONL.sel.rank!==JOKER&&!fM&&!sM;
    tb.disabled=!canThrow;
    if((fM||sM)&&ONL.sel.rank!==JOKER)hint.innerHTML+=' · <b>الرمي مقفول لهذه الورقة</b>';
  }
  tb.onclick=()=>{if(ONL.sel&&!tb.disabled){oAction({t:'throw',cardId:ONL.sel.id});ONL.sel=null}};
  // معركة وقّف على الطاولة — مين أكل مين
  const w=v.waqf;
  const settling=!!ONL._settleInfo;
  const bidAnchor=window.UITableHUD?.centeredFour()?'-50%':'-52%';
  $('#oSettleBanner').classList.add('hidden'); // ما نحتاج شارة "استقرت عند" نهائيًا
  if(v.phase==='waqf'&&w){
    $('#oWaqf').classList.remove('hidden');
    if(settling){
      $('#oWaqfBanner').classList.add('hidden');
      ONL._lastWaqfBannerTxt=null; // يضمن الحدث التالي يُعامل كجديد حتى لو نصه مطابق لحدث سابق
      $('#oWaqfActionWrap').classList.add('hidden');
      $('#oWaqfValR').classList.add('hidden');
      $('#oWaqfCntL').classList.add('hidden');
      $('#oWaqfStack').style.transition='opacity .2s,transform .35s';
      $('#oWaqfStack').style.opacity='0'; /* FIX — كانت .35: نسخة باهتة تبقى بمكانها تزامناً مع المستنسخات الطائرة للفائز = ازدواج بصري. صارت تختفي فوراً — الطيران وحده هو مشهد الاستقرار الآن */
      $('#oWaqfStack').style.transform=`translate(-50%,${bidAnchor}) scale(.82)`;
      return;
    }
    $('#oWaqfStack').style.opacity='1';
    $('#oWaqfStack').style.transform=`translate(-50%,${bidAnchor}) scale(1)`;
    const hn=v.names[w.holder]||'لاعب';
    const nmStyle='font-family:var(--fh);font-weight:400;font-size:19px;color:#ffe9b8;text-shadow:0 2px 0 rgba(0,0,0,.35);unicode-bidi:isolate'; // NEW CODE — أضفنا unicode-bidi:isolate لمنع تداخل اسم إنجليزي مع النص العربي المحيط
    let srcTxt;
    if(w.grabs>0&&w.prevHolder)srcTxt=`<b style="${nmStyle}">${hn}</b> خطفها من <b style="${nmStyle}">${v.names[w.prevHolder]||'لاعب'}</b>`;
    else if(w.src==='pile')srcTxt=`<b style="${nmStyle}">${hn}</b> أكل كومة <b style="${nmStyle}">${(w.fromPids||[]).map(p=>v.names[p]).join(' و')||'خصمه'}</b>`;
    else if(w.src==='both')srcTxt=`<b style="${nmStyle}">${hn}</b> أكل من الميدان ومعها كومة <b style="${nmStyle}">${(w.fromPids||[]).map(p=>v.names[p]).join(' و')}</b>`;
    else srcTxt=`<b style="${nmStyle}">${hn}</b> أكل من الميدان`;
    if(w.endgame)srcTxt=`<div style="display:inline-block;background:#c0392b;color:#fff7ef;font-weight:800;font-size:12px;border-radius:999px;padding:2px 12px;margin-left:8px;box-shadow:0 2px 6px rgba(0,0,0,.4)">⚡ جولة ختامية</div>${srcTxt}`;
    if(srcTxt!==ONL._lastWaqfBannerTxt){ // منع إعادة رسم بلا داعٍ لنفس النص بالضبط (renderOnl تُستدعى بكثرة)
      ONL._lastWaqfBannerTxt=srcTxt;
      $('#oWaqfBannerTxt').innerHTML=srcTxt;
    }
    $('#oWaqfCntL').innerHTML=uiPileCountHTML(w.contested.length);
    // NEW CODE — لا صندوق ولا رسالة تغطي اليد: التوجيه يظهر بشريط التلميح فقط، والورقة الصالحة نفسها تُنقَر أو تُسحب للميدان للمزايدة
    const canB=seated&&v.canBid;
    hint.innerHTML=canB?'<b>وقّف!</b> — انقر أو اسحب ورقتك المُضاءة للميدان':'';
  }else $('#oWaqf').classList.add('hidden');
}
// v351 — local presentation only: no game-state fields, storage or network requests.
function uiLobbySetTab(tab){
  const selected=tab==='settings'?'settings':'seats';
  $('#onlWait').dataset.lobbyTab=selected;
  document.querySelectorAll('#uiLobbyTabs [data-lobby-tab]').forEach(button=>{
    const on=button.dataset.lobbyTab===selected;
    button.setAttribute('aria-selected',String(on));button.tabIndex=on?0:-1;
  });
  $('#uiLobbySeatsPanel').hidden=selected!=='seats';
  $('#uiLobbySettingsPanel').hidden=selected!=='settings';
}
document.querySelectorAll('#uiLobbyTabs [data-lobby-tab]').forEach(button=>{
  button.onclick=()=>uiLobbySetTab(button.dataset.lobbyTab);
  button.onkeydown=event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();
    const tab=event.key==='Home'?'seats':event.key==='End'?'settings':button.dataset.lobbyTab==='seats'?'settings':'seats';
    uiLobbySetTab(tab);$('#uiLobby'+(tab==='seats'?'Seats':'Settings')+'Tab').focus();
  };
});
function uiLobbySeatsHTML(lb,seats,you){
  const seatRow=index=>{
    const pid=seats[index],mine=!!pid&&pid===you,bot=!!pid&&pid.startsWith('bot-');
    if(!pid)return `<div class="lobbyRow uiLobbyEmptySeat" data-seat="${index}"><div class="lr-ava" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div><div class="lr-nm">مقعد متاح</div><div class="lr-tag">بانتظار لاعب</div></div>`;
    // Names are escaped once by oHandle. Avatars use the same cached renderer as gameplay.
    const name=bot?'بوت':(lb.names&&lb.names[pid])||(mine?'أنت':'لاعب '+(index+1));
    const avatar=(lb.avatars&&lb.avatars[pid])||(mine?myAvatar():bot?'🤖':'🎭');
    return `<div class="lobbyRow${mine?' uiLobbyOwnSeat':''}${mine&&lb.mode==='team'?' draggableRow':''}" data-seat="${index}"><div class="lr-ava">${avatarHTML(avatar,52)}</div><div class="lr-nm">${name}${mine?'<small>أنت</small>':''}</div><div class="lr-tag">${pid===lb.creator?'منشئ الجلسة':bot?'بوت':'في الطاولة'}</div></div>`;
  };
  if(lb.mode!=='team')return `<div class="uiLobbySoloSeats">${(lb.tableFormat==="duel"?[0,1]:[0,1,2,3]).map(seatRow).join('')}</div>`;
  // Match _startGame exactly: when only two humans are present, they become partners.
  const pairs=seats.length===2?[[0,1],[2,3]]:[[0,2],[1,3]];
  const mine=pairs.findIndex(pair=>pair.some(index=>seats[index]&&seats[index]===you));
  return pairs.map((pair,team)=>`<div class="teamZone" data-team="${team}"><div class="teamZoneLabel">${mine<0?'شراكة':mine===team?'لنا':'لهم'}</div>${pair.map(seatRow).join('')}</div>`).join('<span class="uiLobbyVersus" aria-label="مواجهة">VS</span>');
}
// v353 — display a creation debit only after a matching, confirmed server receipt.
var UI_SESSION_START={room:null,pending:false,awaitingDebit:false,requested:false,seen:null};
// Confirmation is temporary even when the device disables or interrupts CSS animations.
var UI_SESSION_DEBIT={element:null,timer:null,until:0};
function uiSessionClearDebit(expected){
  if(expected&&UI_SESSION_DEBIT.element!==expected)return;
  clearTimeout(UI_SESSION_DEBIT.timer);
  UI_SESSION_DEBIT.element?.remove();
  UI_SESSION_DEBIT={element:null,timer:null,until:0};
  document.getElementById('uiSessionFeeToast')?.remove();
}
function uiSessionStartReset(){
  UI_SESSION_START={room:ONL.room||null,pending:false,awaitingDebit:false,requested:false,seen:null};
  uiSessionClearDebit();
}
function uiFriendlyLobbyFeeText(lb,policy){
  if(policy.freeParticipation===true)return '';
  const paid=lb?.creationFee?.paid===true;
  const item=(label,value)=>'<span><small>'+label+'</small><strong><bdi>'+toH(value)+'</bdi> <em>ذهب</em></strong></span>';
  return '<details class="uiLobbyFeeDetails"><summary aria-label="تفاصيل رسوم الجلسة"><span class="uiLobbyFeeGrid">'+item(paid?'الإنشاء · مدفوع':'الإنشاء',policy.creatorFee)+item('دخول اللاعب',policy.entryFee)+item('لكل فائز',policy.winGold)+'</span><span class="uiLobbyFeeMore" aria-hidden="true">ⓘ</span></summary><div class="uiLobbyFeeInfo"><b>رسوم الجلسة مرة واحدة</b><p>المنشئ <bdi>'+toH(policy.creatorFee)+'</bdi> ذهب وتشمل مقعده'+(paid?' · رسوم الإنشاء مدفوعة':'')+'. دخول كل لاعب آخر <bdi>'+toH(policy.entryFee)+'</bdi> ذهب عند أول مشاركة، لجميع اللاعبين.</p><p>'+(paid?'':'تُخصم رسوم الإنشاء عند بدء الجلسة. ')+'لكل فائز <bdi>'+toH(policy.winGold)+'</bdi> ذهب في كل جولة · بلا نقاط تنافسية</p></div></details>';
}
function uiSessionFeeModel(lb){
  if(UIFriendlyDuel.room(ONL.room))return null;
  if(!ONL.room||ONL.room.startsWith('pub-')||ONL.cup||ONL.league||ONL.tournament||lb?.tier?.fee)return null;
  if(lb?.friendlyEconomy?.freeParticipation===true)return null;
  const fee=lb?.creationFee;
  if(fee&&Number.isSafeInteger(fee.amount)&&fee.amount>=0)return {amount:fee.amount,paid:fee.paid===true};
  const policy=uiFriendlyEconomy(lb?.friendlyEconomy||ONL.friendlyEconomy);
  if(policy)return {amount:policy.creatorFee,paid:false};
  // Older servers use the same 800 creation fee but do not expose their paid flag.
  return {amount:800,paid:false};
}
function uiSessionRenderStart(lb){
  if(UI_SESSION_START.room!==ONL.room)uiSessionStartReset();
  const btn=document.getElementById('lobbyStart');if(!btn)return;
  const fee=uiSessionFeeModel(lb);
  btn.disabled=UI_SESSION_START.pending;
  btn.setAttribute('aria-busy',String(UI_SESSION_START.pending));
  btn.innerHTML='<span>'+(UI_SESSION_START.pending?'جارٍ بدء الجلسة…':'بدء الجلسة')+'</span>'+
    (fee?(fee.paid?'<span class="uiSessionFeePaid">رسوم الإنشاء مدفوعة</span>':'<span class="uiSessionStartCost"><small>رسوم الإنشاء</small><bdi dir="ltr">'+toH(fee.amount)+'</bdi>'+uiGoldCoin()+'</span>'):'');
  btn.onclick=uiSessionStart;
}
function uiSessionStart(){
  if(UIFriendlyDuel.room(ONL.room)&&ONL.lobby?.tableFormat!=='duel'){oToast('السيرفر لم يؤكد تفعيل المواجهة');return;}
  if(!ONL.active||ONL.status!=='lobby'||ONL.lobby?.creator!==ONL.you||UI_SESSION_START.pending)return;
  if(ONL.transport!=='poll'&&ONL.ws?.readyState!==1){oToast('انتظر عودة الاتصال لبدء الجلسة');return;}
  const fee=uiSessionFeeModel(ONL.lobby);
  UI_SESSION_START.pending=true;UI_SESSION_START.awaitingDebit=!!fee&&!fee.paid&&fee.amount>0;
  uiSessionRenderStart(ONL.lobby);
  const friendlyEconomyVersion=uiFriendlyEconomy(ONL.lobby?.friendlyEconomy||ONL.friendlyEconomy)?.version;
  if(friendlyEconomyVersion)ONL.friendlyEconomyVersion=friendlyEconomyVersion;
  try{oSend({type:'start',...(friendlyEconomyVersion?{friendlyEconomyVersion}:{})});UI_SESSION_START.requested=!!friendlyEconomyVersion;}catch(_){uiSessionStartFailed();oToast('تعذّر إرسال البدء؛ حاول مرة أخرى');}
}
function uiSessionStartFailed(){
  uiSessionClearDebit();
  UI_SESSION_START.pending=false;UI_SESSION_START.awaitingDebit=false;
  if(ONL.status==='lobby')uiSessionRenderStart(ONL.lobby);
}
function uiSessionShowDebit(receipt){
  uiSessionClearDebit();
  if(!ONL.active||document.hidden||!['lobby','playing'].includes(ONL.status)||receipt.room!==ONL.room||receipt.pid!==ONL.you)return;
  const host=document.getElementById('onl');if(!host)return;
  const el=document.createElement('div');el.id='uiSessionFeeToast';el.setAttribute('role','status');
  el.innerHTML='<p>تم إنشاء الجلسة</p><div class="uiSessionDebitAmount"><bdi dir="ltr">−'+toH(receipt.amount)+'</bdi>'+uiGoldCoin()+'</div><small>رسوم الإنشاء · الرصيد بعد الخصم <bdi dir="ltr">'+toH(receipt.after)+'</bdi></small>';
  const finish=event=>{if(!event||event.target===el)uiSessionClearDebit(el);};
  el.addEventListener('animationend',finish);
  el.addEventListener('animationcancel',finish);
  UI_SESSION_DEBIT={element:el,timer:null,until:Date.now()+2600};
  host.appendChild(el);
  UI_SESSION_DEBIT.timer=setTimeout(()=>uiSessionClearDebit(el),2600);
}
function uiSessionHandleReceipt(msg){
  if(!ONL.active){uiSessionClearDebit();return;}
  if(msg.type!=='state')return;
  if(!['lobby','playing'].includes(msg.status))uiSessionClearDebit();
  if(UI_SESSION_START.room!==ONL.room)uiSessionStartReset();
  const r=msg.creationReceipt;
  if(r&&typeof r.id==='string'&&r.id&&r.room===ONL.room&&r.pid===msg.you&&Number.isSafeInteger(r.amount)&&r.amount>0&&
    Number.isSafeInteger(r.before)&&Number.isSafeInteger(r.after)&&r.after>=0&&r.before-r.after===r.amount&&UI_SESSION_START.seen!==r.id){
    UI_SESSION_START.seen=r.id;
    if(UI_SESSION_START.pending&&UI_SESSION_START.awaitingDebit){
      // New friendly receipts animate the debit; only the ordered wallet snapshot changes the live total.
      if(!uiFriendlyEconomy(ONL.friendlyEconomy)){
        try{localStorage.setItem('wb-gold',String(r.after));}catch(_){}
        const gold=document.getElementById('hGold');if(gold)gold.textContent=toH(r.after);
      }
      if(!document.hidden)uiSessionShowDebit(r);
      UI_SESSION_START.awaitingDebit=false;
    }
  }
  if(msg.status!=='lobby'){UI_SESSION_START.pending=false;UI_SESSION_START.awaitingDebit=false;UI_SESSION_START.requested=false;}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden||Date.now()>=UI_SESSION_DEBIT.until)uiSessionClearDebit();});
document.addEventListener('pause',()=>uiSessionClearDebit());
window.addEventListener('pagehide',()=>uiSessionClearDebit());

function renderLobby(){
  window.MajabeedSessionTheme?.syncMajabeed(ONL);
  window.MajabeedSessionChat?.syncMajabeed(ONL);window.MajabeedFriendlyVoice?.syncMajabeed(ONL);
  $('#onlWait').classList.remove('hidden');
  $('#oOver').classList.add('hidden');$('#oWaqf').classList.add('hidden');
  const wait=$('#onlWait');wait.classList.toggle('uiLobbyCompact',!ONL.cup);
  const paidNotice=document.getElementById('uiFriendlyLobbyEconomy');if(paidNotice)paidNotice.hidden=true;
  if(ONL.cup&&typeof uiCupLobby==='function'){$('#lobbyPlayers')._uiSeatFingerprint='';uiLobbySetTab('seats');uiCupLobby(ONL);return;}
  if(wait.dataset.uiLobbyRoom!==ONL.room){wait.dataset.uiLobbyRoom=ONL.room||'';uiLobbySetTab('seats');}
  const lb=ONL.lobby||{mode:'solo',creator:null,names:{}};
  const seats=ONL.seats||[],isCreator=!!ONL.you&&lb.creator===ONL.you;
  wait.querySelector('h2').textContent=ONL.tournament?'انتظار المباراة':'طاولة ودية';
  wait.querySelector('.sub').textContent=(lb.mode==='team'?'جماعي 2×2':'فردي')+' · '+(lb.tier?.goal?'الهدف '+toH(lb.tier.goal)+' نقطة':'الرزمة كاملة');
  $('#uiLobbyCount').innerHTML='<bdi>'+seats.length+' / '+(lb.tableFormat==='duel'?2:4)+'</bdi><small>لاعبون</small>';
  $('#uiLobbySeatHelp').textContent=lb.mode==='team'
    ?(seats.includes(ONL.you)&&seats.length>2?'اسحب مقعدك فوق لاعب لتبديل مكانكما.':'كل شريكين يلعبان معًا.')
    :'كل لاعب ينافس منفردًا.';
  // أونلاين تنافسي: المنشئ يرسل إعداد الطبقة مرة واحدة
  if(isCreator&&ONL.pendingTier&&(!lb.tier||lb.tier.key!==ONL.pendingTier.key)){
    withIdToken({type:'config',mode:ONL.pendingMode||'solo',tier:ONL.pendingTier}).then(oSend);
  }
  // عرض الطبقة النشطة باللوبي — يفرّق بين طبقة مدفوعة (من لعب سريع) وهدف نقاط حر (من إنشاء مجموعة)
  if(lb.tier&&lb.tier.fee){
    let tb=$('#lobbyTierTag');
    if(!tb){tb=document.createElement('div');tb.id='lobbyTierTag';tb.style.cssText='margin-top:10px;background:var(--clay);color:#fff;border-radius:99px;padding:6px 16px;font-family:var(--fh);font-size:15px;display:flex;align-items:center;gap:8px';
      const anchor=$('#lobbyMode');if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(tb,anchor.nextSibling);}
    tb.innerHTML=`الساحة ${lb.tier.name} · دخول <bdi>${toH(lb.tier.fee)}</bdi> ${uiGoldCoin()} · صافي الربح عند الفوز <bdi dir="ltr">${tierNetLabel(lb.tier.fee,lb.tier.win)}</bdi> ${uiGoldCoin()} · يُضاف عند الفوز <bdi>${toH(lb.tier.win)}</bdi> ذهب إجمالًا`;
    tb.style.display='flex';
  }else if(lb.tier&&lb.tier.goal){
    let tb=$('#lobbyTierTag');
    if(!tb){tb=document.createElement('div');tb.id='lobbyTierTag';tb.style.cssText='margin-top:10px;background:var(--sage);color:#fff;border-radius:99px;padding:6px 16px;font-family:var(--fh);font-size:15px;display:flex;align-items:center;gap:8px';
      const anchor=$('#lobbyMode');if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(tb,anchor.nextSibling);}
    tb.innerHTML=`🎯 الهدف: ${toH(lb.tier.goal)} نقطة`;
    tb.style.display='flex';
  }else{const tb=$('#lobbyTierTag');if(tb)tb.style.display='none';}
  let economy=document.getElementById('uiFriendlyLobbyEconomy');
  const friendlyPolicy=!ONL.cup&&!ONL.league&&!ONL.tournament&&!lb.tier?.fee&&uiFriendlyEconomy(lb.friendlyEconomy||ONL.friendlyEconomy);
  if(friendlyPolicy&&!friendlyPolicy.freeParticipation){
    if(!economy){economy=document.createElement('div');economy.id='uiFriendlyLobbyEconomy';economy.style.cssText='padding:12px 14px;margin:10px 0;border:1px solid #d5ba7455;border-radius:16px;background:#082c24;color:#f7e7ba;font-size:12px;line-height:1.9;text-align:center';const start=document.getElementById('lobbyStart');start.parentNode.insertBefore(economy,start);}
    const feeHTML=uiFriendlyLobbyFeeText(lb,friendlyPolicy);if(economy._uiFeeMarkup!==feeHTML){economy.innerHTML=feeHTML;economy._uiFeeMarkup=feeHTML;}economy.hidden=false;
  }else if(economy)economy.hidden=true;
  // أزرار الوضع
  for(const b of document.querySelectorAll('#lobbyMode .lmBtn')){
    b.classList.toggle('on',b.dataset.m===lb.mode);
    b.disabled=!isCreator;
    b.onclick=()=>{if(isCreator)oSend({type:'config',mode:b.dataset.m})};
  }
  // أزرار هدف الفوز: بالنقاط أو حتى يخلص الورق — يتحكم فيها منشئ الغرفة بس
  const curGoalMode=(lb.tier&&lb.tier.goal)?'points':'deck';
  for(const b of document.querySelectorAll('#lobbyGoal .lmBtn')){
    b.classList.toggle('on',b.dataset.g===curGoalMode);
    b.disabled=!isCreator;
    b.onclick=()=>{
      if(!isCreator)return;
      if(b.dataset.g==='points') oSend({type:'config',tier:{key:'group-goal',name:'هدف نقاط',fee:0,win:0,goal:600}});
      else oSend({type:'config',tier:null});
    };
  }
  // NEW CODE — مفتاح "عامة/خاصة": يظهر فقط بطاولة الأصدقاء (أنشئ مجموعة) — غرف لعب سريع/جلسة كاملة عامة تلقائيًا أصلاً
  // NEW CODE — مفتاح "عامة/خاصة": يظهر فقط لطاولة الأصدقاء (أنشئ مجموعة) — غرف pub- (لعب سريع/جلسة كاملة) عامة تلقائيًا أصلاً، إظهاره لها مضلّل
  $('#lobbyPublic').style.display=(ONL.room&&ONL.room.startsWith('pub-'))?'none':'flex'; // NEW CODE
  for(const b of document.querySelectorAll('#lobbyPublic .lmBtn')){ // NEW CODE
    b.classList.toggle('on',(b.dataset.p==='1')===!!lb.isPublic); // NEW CODE
    b.disabled=!isCreator; // NEW CODE
    b.onclick=()=>{if(isCreator)oSend({type:'config',isPublic:b.dataset.p==='1'})}; // NEW CODE
  } // NEW CODE
  // v351 — real avatars and compact seat pairs, with the same server seat indices.
  const lp=$('#lobbyPlayers'),fingerprint=JSON.stringify([ONL.room,ONL.you,lb.mode,lb.creator,lb.names,lb.avatars,seats]);
  if(lp._uiSeatFingerprint!==fingerprint){
    lp.innerHTML=uiLobbySeatsHTML(lb,seats,ONL.you);lp._uiSeatFingerprint=fingerprint;
    if(lb.mode==='team')attachSeatDrag(lp);
  }
  $('#lobbyStart').classList.toggle('hidden',!isCreator);
  $('#lobbyHint').textContent=isCreator
    ?(seats.length<4?'يكمل الكمبيوتر المقاعد المتاحة عند البدء.':'اكتملت الطاولة. يمكنك بدء المباراة.')
    :'بانتظار بدء المباراة من منشئ الجلسة…';
  if(ONL.tournament)$('#lobbyStart').classList.add('hidden');
  if(ONL.tournament)$('#lobbyHint').textContent='مباراة البطولة تبدأ تلقائيًا عند اتصال اللاعبين الأربعة';
  uiSessionRenderStart(lb);
  window.MajabeedFriendlyLobby?.render();
  const pubBtn=$('#pubInviteBtn');
  pubBtn.onclick=async()=>{
    if(pubBtn.disabled)return;
    pubBtn.disabled=true; pubBtn.textContent='...جارٍ الإرسال';
    const ok=await WBMsg.sendPublicInvite(ONL.room, lb.mode||'solo');
    if(ok){ pubBtn.textContent='✓ تم إرسال الدعوة'; setTimeout(()=>{pubBtn.textContent='دعوة في العام';pubBtn.disabled=false;},20000); }
    else { pubBtn.textContent='دعوة في العام'; pubBtn.disabled=false; toast2('تعذّر الإرسال'); }
  };
  $('#onlineFriendsBtn').onclick=showOnlineFriendsPanel; // NEW CODE
}
// كتابة الاسم في اللوبي: حفظ + إرسال فوري للجميع
$('#lobbyName').addEventListener('input',()=>{
  clearTimeout($('#lobbyName')._t);
  $('#lobbyName')._t=setTimeout(()=>{
    const nm=$('#lobbyName').value.trim();
    if(!nm)return;
    if(!window.MajabeedContentFilter.allow(nm,'name',toast2))return;
    localStorage.setItem('wb-name',nm);
    try{fbSaveProfile()}catch(e){} // FIX — تغيير الاسم من اللوبي كان يوصل السيرفر (الطاولة) بس ما يوصل السحابة، فيرجع القديم بعد إعادة الدخول
    oSend({type:'join',duelProtocol:1,rankedProtocol:1,features:{sessionReturn:1,connectionQuality:1,freeFriendly:1},sessionToken:ONL.sessionToken,sessionResume:window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch),playerId:ONL.pid,name:nm,avatar:myAvatar(),friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined});
  },450);
});
function renderOver(){
  if(window.MajabeedFinale?.presentation())return;
  const v=ONL.view,r=ONL.result;if(!r)return;
  $('#oWaqf').classList.add('hidden');
  const me=ONL.you;
  const seated=!!(r.scores&&r.scores[me]);
  const competitive=!ONL.cup&&!ONL.league&&!ONL.tournament&&!!(r.tier&&r.tier.fee); // الطور التنافسي: أي طبقة عندها رسوم دخول فعلية
  // FIX — renderOver() تُستدعى من renderOnl() بلا أي شرط كل ما وصل أي تحديث حالة من السيرفر ولو تافه (نبضة
  // حضور للاعبين الباقين بالطاولة، إلخ) طالما status="over" لسا قائمة. كل نداء كان يعيد كل شي من الصفر:
  // يطلب إحصاءات السيرفر مرة ثانية، يمسح صفوف النتيجة ويبنيها من جديد (شارات الرتبة تولد فاضية ثم تُطلب من
  // فايرستور من جديد بتوقيت وصول مختلف لكل شارة)، ويكرر صوت الفوز — هذا هو "الترمش والتخبط" اللي وصفته بالضبط.
  // الحارس يقارن *محتوى* r لا مرجعه: كل رسالة WebSocket تُقرأ بـJSON.parse وتبني كائناً جديداً حتى لو نفس
  // المحتوى بالحرف، فمقارنة r!==r_قديم بالمرجع فقط كانت ستفشل صامتة (كل رسالة تُحسب "نتيجة جديدة" رغم تطابقها).
  const rFingerprint=ONL.room+'|'+me+'|'+(ONL.reward?.key||'')+'|'+JSON.stringify(r);
  uiBeginOnlineResult(r,seated,rFingerprint);
  uiPrepareOnlineResult();
  $('#oOver').classList.remove('hidden');
  window.MajabeedCup?.renderResult();
  if(UI_RESULT.online?.financial&&seated&&!UI_RESULT.online?.synced&&ONL._statsPulledForResult!==rFingerprint){ // Paid modes only; league and legacy friendly results keep their existing flow.
    ONL._statsPulledForResult=rFingerprint; // FIX
    pullServerStats(); // FIX
  } // FIX
  // FIX — زر الإعادة حُذف نهائياً
  if(ONL._lastRenderedOverFingerprint!==rFingerprint){ // FIX
  ONL._lastRenderedOverFingerprint=rFingerprint; // FIX
  const rows=$('#oResRows');rows.innerHTML='';
  const addFriendBtnHTML=(uid,name)=>`<button class="oAddFriendBtn" data-uid="${esc(uid)}" data-name="${esc(name)}" title="إضافة صديق" style="flex:none;width:26px;height:26px;border-radius:50%;border:0;background:var(--sageL);color:#fff;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center">➕</button>`; // NEW CODE — نضمّن uid مباشرة بدل pid؛ نتجنب إعادة بحث لاحقة عن ONL.view.uids وقت النقر قد تكون تغيّرت
  const nameLineHTML=(pid,name,isMe)=>{ // سطر اسم موحّد (اسم + شارة رتبة + زر صداقة) يُستخدم بالفردي والفريقي معاً — DRY
    const isBot=pid.startsWith('bot-');
    const uid=v&&v.uids&&v.uids[pid]; // NEW CODE — نحلّه هنا مرة واحدة وقت البناء
    const alreadyFriend=uid&&FB_FRIENDS.some(f=>f.uid===uid); // NEW CODE — مقارنة uid الحقيقي، لا pid الجلسة المؤقت (FR.list().pid مشتق من uid بصيغة مختلفة تمامًا، لن يتطابق أبدًا مع pid الجولة الحالي)
    const showBtn=!isMe&&!isBot&&uid&&!alreadyFriend; // NEW CODE — يُخفى تمامًا لو صديق بالفعل أو بلا uid موثّق
    return `<span style="display:inline-flex;flex-wrap:wrap;align-items:center;gap:5px">${esc(name)}${isMe?' (أنت)':''}${!isBot?`<span id="oRankBadge_${esc(pid)}" style="display:inline-block"><span class="uiResultRankPending">الرتبة غير متاحة</span></span>`:''}${showBtn?addFriendBtnHTML(uid,name):''}</span>`; // FIX — أضفنا flex-wrap:wrap: لو الاسم طويل + الشارة + زر الإضافة ما تسع بسطر واحد بعمود ضيق، تنزل الشارة/الزر لسطر تحتها بترتيب، بدل انضغاط أفقي عشوائي
  };
  if(r.mode==='team'){
    const myTeam=r.teams.findIndex(t=>t.includes(me));
    const wt=r.winnerTeam;
    $('#oResSub').textContent=!seated?(wt==='draw'?'تعادل الفريقان':'فاز فريق '+(r.teams[wt]||[]).map(p=>r.scores[p].name||'لاعب').join(' و')):
      (wt==='draw'?'تعادل الفريقان!':(wt===myTeam?'فريقك فاز — مبروك!':'فاز فريق الخصوم — عوّضوها'));
    const fBanner=$('#oForfeitBanner'); if(fBanner)fBanner.classList.toggle('hidden',!(r.forfeit&&wt===myTeam)); // NEW CODE — الفريق الخاسر أصلاً بلا أحد متصل ليراه، فيكفي شرط الفائز فقط
    const tOrder=(wt===1)?[1,0]:[0,1]; // الفائز أولاً بالمركز الأول
    tOrder.forEach((ti,pos)=>{
      const team=r.teams[ti];
      const memberLines=team.map(p=>nameLineHTML(p,r.scores[p].name||'لاعب',p===me)).join('<br>'); // NEW CODE — كل عضو بسطر مستقل بشارته وزره
      // FIX — الخلل الجذري: كان يعرض avatarHTML(...team[0]...) فقط — أفاتار أول عضو حصراً، بغض النظر عن حجم
      // الفريق، حتى لو الاسمان الاثنان مذكوران بعمود الاسم. العضو الثاني كان بلا أي صورة إطلاقاً. صار يعرض
      // صورتي الاثنين معاً جنباً لجنب (duo)، كل عضو بصورته الحقيقية (أو صورتي أنا تحديداً لو كنت أحدهما).
      const avaHTML=p=>p===me?avatarHTML(myAvatar(),26):avatarHTML(v.avatars&&v.avatars[p],26); // FIX — 26 يطابق حجم .avaDuo>span بالضبط
      const duoHTML=`<div class="ava avaDuo">${team.map(p=>`<span>${avaHTML(p)}</span>`).join('')}</div>`; // FIX
      rows.insertAdjacentHTML('beforeend',`<div class="resRow${wt===ti?' win':''}">
        <div class="rk">${pos+1}</div>${duoHTML}
        <div class="nm">${memberLines}<small style="display:block;font-size:10px;color:var(--sageL)">${!seated?(wt===ti?'الفريق الفائز':''):(team.includes(me)?'لنا':'لهم')}</small></div>
        <div class="pt">${r.teamPoints[ti]} <span style="font-size:11px;font-family:var(--fb)">نقطة</span></div>
        <div class="gold">🂠 ${team.reduce((x,p)=>x+r.scores[p].cards,0)}</div></div>`);
    });

  }else{
    const order=Object.entries(r.scores).sort((a,b)=>b[1].points-a[1].points||b[1].cards-a[1].cards);
    const win=r.draw?null:r.winner;
    $('#oForfeitBanner').classList.add('hidden');
    $('#oResSub').textContent=r.draw?'تعادل!':(!seated?'فاز '+(r.scores[win].name||'لاعب'):(win===me?'فزت — مبروك!':'فاز '+(r.scores[win].name||'لاعب')));
    order.forEach(([pid,sc],i)=>{
      rows.insertAdjacentHTML('beforeend',`<div class="resRow${pid===win?' win':''}">
        <div class="rk">${i+1}</div><div class="ava">${pid===me?avatarHTML(myAvatar(),34):avatarHTML(v.avatars&&v.avatars[pid],34)}</div>
        <div class="nm">${nameLineHTML(pid,sc.name||'لاعب',pid===me)}</div>
        <div class="pt">${sc.points} <span style="font-size:11px;font-family:var(--fb)">نقطة</span></div>
        <div class="gold">🂠 ${sc.cards}</div></div>`);
    });

  }
  rows.querySelectorAll('.oAddFriendBtn').forEach(b=>{ b.onclick=()=>sendFriendRequest(b.dataset.uid,b.dataset.name,b); }); // NEW CODE — data-uid بدل data-pid
  UI_RESULT.online.ranksReady=fetchAndShowOtherRanks(rFingerprint); // NEW CODE — يعبّي شارات كل اللاعبين (بما فيهم أنا) بشكل غير متزامن بعد الرسم
  } // FIX — إغلاق حارس "نتيجة جديدة فعلاً" — إحصاءات الذهب/الرتبة تحتها تكمل تحدّثها الطبيعي (لها حارسها المستقل عبر ONL._statsPulledForResult أعلاه أصلاً)
  uiPresentOnlineResult(r,seated);
  if(r.duel&&r.forfeit)$('#oResSub').textContent='فاز '+(r.scores[r.winner]?.name||'الخصم')+' بالانسحاب';
  if(uiResultNeedsRead())pullServerStats(0); // v330: a new confirmed receipt needs one fresh balance read.
  uiResultFeeLine(UI_RESULT.online);
  uiFinishOnlineResultContent(UI_RESULT.online.ranksReady);
  if(ONL.cup?.rankedProtocol===1)window.MajabeedCup?.renderResult();
  window.MajabeedTicket?.update('online');
}
// NEW CODE — يرسل طلب صداقة فعلي (لا مجرد توست وهمي) عبر آلية WBMsg.sendFriendReq الموجودة أصلاً، بعد حلّ
// uid الحقيقي للاعب من ONL.view.uids (السيرفر يصدّرها الآن للمقاعد الموثّقة فقط — راجع _stateFor)
async function sendFriendRequest(uid,name,btnEl){ // NEW CODE — تستقبل uid مباشرة الآن (كان pid يُعاد حلّه هنا بحث قد يفشل لو تغيّر ONL.view بين البناء والنقر)
  if(!uid){ toast2('لاعب افتراضي — الإضافة تعمل مع اللاعبين الحقيقيين'); return; }
  if(hasSentReq(uid)){ toast2('الطلب مُرسل بالفعل'); return; }
  if(btnEl)btnEl.disabled=true;
  const ok=await WBMsg.sendFriendReq(uid);
  toast2(ok?('أُرسل طلب صداقة إلى '+(name||'اللاعب')):'الطلب معلّق بالفعل');
  markReqSent(uid);
  if(btnEl){ btnEl.textContent='✓'; btnEl.style.opacity='.5'; }
}
// NEW CODE — يجلب رتبة كل لاعب حقيقي بشاشة النتيجة (بما فيّ أنا) عبر uid المصدَّر من السيرفر، ويعبّي شارته
async function fetchAndShowOtherRanks(key){
  const m=UI_RESULT.online,uids={...(ONL.view?.uids||{})};
  const current=()=>uiResultIsCurrent(m)&&m.key===key&&!m.revealed;
  if(!current()||!(await ensureFB())||!current())return;
  await Promise.all(Object.entries(uids).map(async([pid,uid])=>{
    try{
      const doc=await FB.db.collection('players').doc(uid).get();
      if(!current()||!doc.exists)return;
      const points=Number(doc.data().rank);if(!Number.isSafeInteger(points))return;
      const el=document.getElementById('oRankBadge_'+pid);if(el)el.innerHTML=rankBadgeHTML(points,10);
    }catch(e){} // A missing badge keeps its explicit fallback; no invented rank 0.
  }));
}
// NEW CODE — يحرّك عدّادي الذهب/الرتبة بشاشة النتيجة أمام عين اللاعب — يُستدعى من pullServerStats فور اكتشاف
// رقم جديد فعلي من السيرفر (لا حساب محلي هنا، فقط عرض/حركة لما وصل فعلاً)
function animateResultsScreenCounters(oldGold,newGold,oldRank,newRank,resultRead){
  uiResultServerStats(newGold,newRank,resultRead);
}
function oTick(){
  if(document.hidden||window.UISessionReturn?.blocked('majabeed'))return;
  if(Date.now()-(ONL._connectionPaintAt||0)>5000){ONL._connectionPaintAt=Date.now();uiConnectionPaint();}
  if(!ONL.active||!ONL.view||ONL.status!=='playing'||ONL.paymentPending)return;
  const v=ONL.view;
  // خريطة لاعب → عنصر الصورة الشخصية (لتحديث الحلقة الدائرية)
  const myIdxT=v.seats.indexOf(ONL.you)>=0?v.seats.indexOf(ONL.you):0;
  const avaElFor=pid=>{
    if(pid===ONL.you)return $('#oIdent .ava');
    const rel=(v.seats.length===2?UIFriendlyDuel.pos(v.seats,myIdxT,v.seats.indexOf(pid)):((v.seats.indexOf(pid)-myIdxT)%4+4)%4);
    return {1:$('#oSeatR .ava'),2:$('#oSeat .ava'),3:$('#oSeatL .ava')}[rel]||null;
  };
  const allAvas=[$('#oIdent .ava'),$('#oSeatR .ava'),$('#oSeat .ava'),$('#oSeatL .ava')];
  let activePid=null,activeDeadline=null,activeTotal=10000;
  if(v.phase==='waqf'&&v.waqf){activePid=v.waqf.holder;activeDeadline=v.waqf.deadline-1000;activeTotal=5000} // نعرض 5 ث بس والسيرفر فعليًا يمهل 6 — هامش أمان لآخر لحظة
  else if(v.phase==='turn'){activePid=v.turn;activeDeadline=v.turnDeadline;activeTotal=10000}
  const activeEl=activePid?avaElFor(activePid):null;
  for(const a of allAvas)if(a&&a!==activeEl)setAvaRing(a,null);
  if(activePid&&activeEl){
    const left=activeDeadline-oNow();
    const pct=Math.max(0,Math.min(100,left/activeTotal*100));
    const secs=Math.max(0,Math.ceil(left/1000));
    setAvaRing(activeEl,pct,secs,left<=activeTotal*0.3);
  }
  // عدّ وقّف — العدّاد المرئي صار على الصورة الشخصية للحائز مباشرة (الحلقة)، هذا فقط لتأثير الصوت
  if(v.phase==='waqf'&&v.waqf){
    const left=v.waqf.deadline-oNow();
    if(left<=3200&&left>0){const s2=Math.ceil(left/1000);if(oTick._w!==s2){oTick._w=s2;SFX.turnWarning()}}
    if(left<=-150&&ONL.lastAuto.settle!==v.waqf.deadline){
      ONL.lastAuto.settle=v.waqf.deadline;
      oAction({t:'settle'});
    }
  }
  // مؤقت الدور
  const myTurn=v.phase==='turn'&&v.turn===ONL.you;
  const tl=v.turnDeadline-oNow();
  const pct=Math.max(0,tl/10000*100);
  const bar=myTurn?$('#oTimer'):$('#oTimerTop');
  const off=myTurn?$('#oTimerTop'):$('#oTimer');
  off.classList.remove('on');off.style.opacity=0;
  if(v.phase==='turn'){
    bar.classList.add('on');bar.style.opacity=1;
    bar.querySelector('.fill').style.width=pct+'%';
    bar.querySelector('.fill').style.background=tl<=3000?'var(--red)':'var(--clay3)';
    if(myTurn&&tl<=5200&&tl>0){const s2=Math.ceil(tl/1000);if(oTick._t!==s2){oTick._t=s2;SFX.turnWarning()}}
    if(tl<=-250&&ONL.lastAuto.timeout!==v.turnDeadline){
      ONL.lastAuto.timeout=v.turnDeadline;
      oAction({t:'timeout'});
    }
  }else{bar.classList.remove('on');bar.style.opacity=0}
}
$('#onlBtn').onclick=enterOnline;
function showQuitConfirm(){
  const isTiered=!!G_TIER;
  const rankedMode=window.MajabeedRanked?.returnMode();
  $('#quitWarnTxt').innerHTML=ONL.cup?.face?'خروجك بعد بدء المواجهة يُحتسب خسارة ويأخذ خصمك الجائزة.':UIFriendlyDuel.room(ONL.room)?'خروجك ينهي المواجهة بفوز الطرف الثاني دون مكافأة.':rankedMode==='ranked'?'يُحتسب الانسحاب خسارة، ويكمل الكمبيوتر مكانك. يمكنك بدء بحث جديد بعد تأكيد النتيجة.':isTiered
    ?'لو خرجت الحين، البوت يكمّل مكانك، وتُحتسب مثل الخسارة — <b style="color:#ff8a70">−30 نقطة تنافسية</b>'
    :'لو خرجت الحين، البوت يكمّل مكانك لبقية هذي الجولة';
  $('#quitRankCard').style.display=isTiered?'':'none';
  if(isTiered){
    const pts=ST.n('rank');
    const info=rankProgressInfo(pts); // NEW CODE — دالة مشتركة بدل الحساب المكرر (كانت هنا مباشرة قبل)
    $('#quitRankBadgeInner').innerHTML=rankBadgeHTML(pts,12.5);
    $('#quitRankFill').style.width=info.pct+'%'; // NEW CODE
    $('#quitRankRemain').textContent=info.remainText; // NEW CODE
  }
  $('#quitConfirm').classList.remove('hidden');
}
$('#quitCancelBtn').onclick=()=>$('#quitConfirm').classList.add('hidden');
$('#quitConfirmBtn').onclick=()=>{
  $('#quitConfirm').classList.add('hidden');
  if(G_TIER){ // NEW CODE
    if(G_TIER.online){ G_TIER=null; } // NEW CODE — أونلاين: السيرفر يطبّق العقوبة فوريًا عبر رسالة leave (تُرسل بـleaveOnline أدناه) — التوست يظهر تلقائيًا عبر pullServerStats
    else{ G._pendingRankAnim=applyRankDelta(false); G_TIER=null; } // NEW CODE — أوفلاين: ما فيه سيرفر يطبّقها، يبقى حسابياً محليًا كالسابق
  } // NEW CODE
  leaveOnline();
};
$('#oExit').onclick=()=>{
  const isSeated=ONL.view&&ONL.view.me===ONL.you&&ONL.view.seats.includes(ONL.you);
  if(ONL.status==='playing'&&isSeated)showQuitConfirm(); else leaveOnline();
};
$('#oMenu').onclick=()=>{const watching=ONL.spectateOnly||ONL.view?.viewerStatus==='spectator',rankedMode=window.MajabeedRanked?.returnMode(),majabeedCup=!!ONL.cup&&!watching,dailyCup=!!ONL.tournament;leaveOnline();if(rankedMode)window.MajabeedRanked.open(rankedMode);else if(majabeedCup&&typeof uiCupOpen==='function')uiCupOpen();else if(dailyCup&&typeof cupOpen==='function')cupOpen();};
// FIX — معالج زر الإعادة حُذف مع الزر
// FIX — كان هنا معالج $('#copyBtn').onclick؛ الزر والعنصر أُزيلا من اللوبي معاً (رابط النسخ غير محتاج)
$('#oSnd').onclick=()=>{muted=!muted;uiSoundButtons();if(!muted){ac();SFX.tick()}};

/* ================= الدخول والرئيسية والقوانين والبحث ================= */

/* ================= المتجر ================= */
/* ================= المتجر ================= */
// طاولات: تغيّر تدرّج خلفية الطاولة. ظهر الورق: يغيّر تدرّج ظهر البطاقة.
const BGV='?v64'; // FIX — استبدلت صورة ثيم المجلس الشعبي بالصورة المتّفق عليها فعلياً (كانت الموقعة تعرض صورة أقدم من قبل هذا الاتفاق) // FIX — كسر كاش صورة المجلس الشعبي: أُعيدت بدقتها الأصلية بلا تكبير مصطنع (كان يسبب بكسلة/تنعيماً) // FIX — صورة المجلس الشعبي الجديدة (بالنوافذ الظاهرة) // كسر كاش الصور — حدّثه مع كل تغيير لملفات bg
const SHOP_THEMES=[
  {id:'theme-emerald',name:'ديوانية الرفاق',price:600,bg:'ui-art/rooms-v362/diwaniya-room.webp',preview:'ui-art/rooms-v362/diwaniya-room.webp',table:'ui-art/rooms-v362/diwaniya-table.webp'},
  {id:'theme-midnight',name:'قهوة الأولين',price:0,bg:'ui-art/rooms-v362/cafe-room.webp',preview:'ui-art/rooms-v362/cafe-room.webp',table:'ui-art/rooms-v362/cafe-table.webp'},
  {id:'theme-royal',name:'كشتة البر',price:600,bg:'ui-art/rooms-v362/camp-room.webp',preview:'ui-art/rooms-v362/camp-room.webp',table:'ui-art/rooms-v362/camp-table.webp'},
  {id:'theme-popular', name:'بيت الشعر', icon:'🏺', price:600, grad:'radial-gradient(130% 90% at 50% 30%, #6e3a20 0%, #3a2012 85%)', bg:'ui-art/rooms-v362/sadu-room.webp', preview:'ui-art/rooms-v362/sadu-room.webp', table:'ui-art/rooms-v362/sadu-table.webp'},
  {id:'theme-persian',name:'السجّاد الفارسي', icon:'🪆', price:0, grad:'radial-gradient(130% 90% at 50% 30%, #6b2a22 0%, #2a1010 85%)', bg:'bg/majlis-persian.jpg'+BGV, preview:'bg/majlis-persian-preview.jpg'+BGV, table:'ui-art/rooms-v362/cafe-table.webp'},
  {"id":"theme-hijaz","name":"حارة الحجاز","price":600,"bg":"ui-art/rooms-v409/hijaz-scene.webp","preview":"ui-art/rooms-v409/hijaz-scene.webp","surface":"scene"},
  {"id":"theme-flight","name":"رحلة السحاب","price":600,"bg":"ui-art/rooms-v409/flight-scene.webp","preview":"ui-art/rooms-v409/flight-scene.webp","surface":"scene"},
  {"id":"theme-oasis","name":"ظل النخيل","price":600,"bg":"ui-art/rooms-v409/oasis-scene.webp","preview":"ui-art/rooms-v409/oasis-scene.webp","surface":"scene"},
  {"id":"theme-najd","name":"مجلس نجد","price":600,"bg":"ui-art/rooms-v409/najd-scene.webp","preview":"ui-art/rooms-v409/najd-scene.webp","surface":"scene"},
];
// NEW CODE — حُذفت مصفوفة SHOP_BACKS بالكامل (كانت هنا) — قسم "ظهر الورق" أُلغي نهائياً من المتجر
// حُذفت مصفوفة SHOP_EFFECTS (كانت هنا) — نظام تأثيرات الإشعارات أُلغي بالكامل
function shopOwned(){
  return SHOP_THEMES.filter(t=>uiThemeAccess(t.id).active).map(t=>t.id);
}

function shopEquipped(kind){
  const dflt=kind==='theme'?'theme-persian':'back-default';
  try{return localStorage.getItem('wb-eq-'+kind)||dflt}catch(e){return dflt}
}
// NEW CODE (توحيد نسخة آيفون) — علم إظهار المتجر: كان ثابتاً يدوياً (SHOW_STORE=false) بنسخة آيفون فقط لإخفاء المتجر (باقات Paymob
// + الثيمات) عن App Store، لأن آبل تمنع أي دفع خارجي لعناصر داخل التطبيق وتشترط IAP الرسمي. بملف واحد للمنصات كلها يصير
// العلم بالمنصة: ظاهر على الويب/أندرويد، مخفي على iOS تلقائياً — بلا أي تعديل يدوي عند كل رفعة.
const SHOW_STORE=true; // V382: themes, Plus and rewards remain available.
const SHOW_GOLD_PURCHASES=false;
function openShop(tab){uiOpenShop(tab);}
function renderShop(){uiRenderShop();}
// ═══ NEW CODE — باقات شراء الذهب (Paymob): عرض فقط هنا (الأسعار الحقيقية والحاسمة تعيش بالسيرفر
// حصراً في payments.js — هذا الجدول للعرض المرئي لا أكثر، لا يُستخدم أبداً لحساب أي خصم فعلي) ═══
// Gold checkout is disabled in both native frontends.
const GOLD_PACKAGES_DISPLAY=[];
function renderGoldPackages(){uiRenderGoldPackages();}
function buyGoldPackage(){return false;}
function checkPaymentReturn(){return;}
// تطبيق الطاولة المفعّلة على شاشتي اللعب
function applyEquippedTheme(uiThemeOverride){
  try{
    uiMigrateThemeChoice();
    let th=SHOP_THEMES.find(t=>t.id===uiThemeResolve());
    if(!th){ th=SHOP_THEMES.find(t=>t.id==='theme-persian'); try{localStorage.setItem('wb-eq-theme','theme-persian');}catch(e){} }
    if(!th)return;
    const bgVal=th.bg?`url('${th.bg}') center/cover no-repeat`:th.grad;
    const g=$('#game'),o=$('#onl');
    const illustratedRoom=!!th.bg&&th.bg.startsWith('ui-art/rooms-v362/');
    for(const el of [g,o]){
      if(!el)continue;
      el.style.background=bgVal;
      // v362 — keep the selected room paired with its table during league matches too.
      if(illustratedRoom)el.style.setProperty('background-image',`url('${th.bg}')`,'important');
      window.MajabeedSessionTheme?.applySurface(el,th);
    }
    const tableUrl=th.table||'bg/table-center.png'+(typeof BGV!=='undefined'?BGV:''); // NEW CODE — طاولة الثيم الخاصة، أو الافتراضية
    document.querySelectorAll('.tableWood').forEach(el=>{el.style.backgroundImage=`url('${tableUrl}')`;el.classList.toggle('uiPersianTable',th.id==='theme-persian');});
    window.MajabeedSessionTheme?.applyMajabeed(typeof ONL!=='undefined'?ONL:null);
  }catch(e){}
}
/* ================= الصدارة ================= */
let viewedProfile=null;
let uiProfileReturn='home';
function uiRememberProfileOrigin(){
  const current=document.querySelector('.screen:not(.hidden):not(#profile)');
  if(current)uiProfileReturn=current.id;
}
// عرض ملف لاعب آخر (من الصدارة أو الطاولة) مع زر إضافته صديقاً
function sentReqsSet(){ try{return new Set(JSON.parse(localStorage.getItem('wb-sent-reqs')||'[]'))}catch(e){return new Set()} }
function markReqSent(uid){ if(!uid)return; const s=sentReqsSet(); s.add(uid); localStorage.setItem('wb-sent-reqs',JSON.stringify([...s])); }
function hasSentReq(uid){ return !!uid && sentReqsSet().has(uid); }
function viewProfile(player){
  if(typeof uiCupProfile==='function')uiCupProfile(player.uid);
  uiRememberProfileOrigin();
  $('#profile').classList.add('uiOtherProfile');
  viewedProfile=player;
  uiRenderProfileRecovery();
  $('#pfAva').innerHTML=avatarHTML(player.ava||'🎭',80);
  $('#pfAva').style.cursor='default';$('#pfAva').onclick=null;
  applyRankColor($('#pfAva'),player.rpts||0); // NEW CODE — لون الحلقة حسب رتبة اللاعب المعروض
  $('#pfName').textContent=player.name||'لاعب';
  window.VipClient?.profile(player.uid);window.PublicChatModeration?.profile(player.uid);
  $('#pfRankBadge').innerHTML=rankBadgeHTML(player.rpts||0,12); // NEW CODE — المعيار الوحيد الآن، رفعنا الحجم شوي (كان ١٠.٥)
  $('#pfCode').textContent=player.code?('#'+player.code):'';
  const hasRealStats=player.games!=null;
  $('#stGames').textContent=hasRealStats?toH(player.games):'—';
  $('#stWins').textContent=hasRealStats?toH(player.wins||0):'—';
  if(hasRealStats){
    $('#stBest').textContent=toH(player.best||0);
    const rate=player.games?Math.round((player.wins||0)/player.games*100):0;
    $('#stRate').textContent=rate+'%';
    $('#pfBar').querySelector('i').style.width=rate+'%';
  }else{
    // Unavailable statistics stay empty; gold is not a highest-score value.
    $('#stBest').textContent='—';
    $('#stRate').textContent='—';
    $('#pfBar').querySelector('i').style.width='0%';
  }
  // NEW CODE — الإصلاح الجوهري: تعبئة قسم تقدم الرتبة بنقاط اللاعب المعروض الصحيحة (لا نقاطي أنا) — كانت
  // هذي العناصر لا تُلمَس إطلاقًا هنا، فتبقى بأرقامي أنا من آخر مرة فتحت openProfile() الخاص بي تحديدًا
  { // NEW CODE
    const info=rankProgressInfo(player.rpts||0); // NEW CODE — نفس الدالة المشتركة، لكن بنقاط اللاعب المعروض لا ST.n('rank')
    $('#pfRankPtsNum').textContent=toH(player.rpts||0); // NEW CODE
    $('#pfRankFill').style.width=info.pct+'%'; // NEW CODE
    $('#pfRankFill').style.background=(info.next||info.cur).color; // NEW CODE — نفس لون رتبة اللاعب المعروض تحديدًا (نقطة ٤)
    $('#pfRankRemain').textContent=info.remainText; // NEW CODE
    const dEl=$('#pfRankDemote'); if(dEl)dEl.style.display='none'; // NEW CODE — تحذير الهبوط معلومة شخصية بحتة، لا تُعرض لغير صاحبها
  } // NEW CODE
  // الإنجازات معلومة شخصية أيضًا وغير متوفرة بموثوقية لكل مسارات فتح بروفايل لاعب آخر حاليًا — نخفيها بدل عرض بيانات خاطئة
  renderAchievements(player); // NEW CODE — تعرض إنجازات اللاعب المعروض فعليًا الآن (كانت تُخفى سابقًا)
  $('#pfEdit').style.display='none';
  $('#pfOut').style.display='none';
  // زر الإضافة (يُنشأ مرة)
  let ab=$('#pfAddFriend');
  if(!ab){ab=document.createElement('button');ab.id='pfAddFriend';
    ab.style.cssText='margin:12px auto 4px;padding:10px 26px;border-radius:12px;background:var(--sage);color:#fff;font-family:var(--fb);font-weight:800;font-size:14px;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;box-shadow:0 3px 0 #4a5a35;width:fit-content'; // NEW CODE — زر متوسط أنيق بدل الضخم القديم (كان padding:14px بخط ٢٠px وعرض شبه كامل)
    $('#pfOut').parentNode.insertBefore(ab,$('#pfOut'));}
  ab.style.display='';
  const isFr=player.pid&&FR.list().some(f=>f.pid===player.pid);
  const isMe=player.pid&&player.pid===ONL.pid;
  const alreadySent=hasSentReq(player.uid);
  if(isMe){ab.style.display='none';}
  else if(isFr){ab.textContent='صديقك ✓';ab.disabled=true;ab.style.opacity='.6';ab.onclick=null;}
  else if(alreadySent){ab.textContent='طلب مُرسل ✓';ab.disabled=true;ab.style.opacity='.6';ab.onclick=null;}
  else{ab.textContent='➕ إضافة صديق';ab.disabled=false;ab.style.opacity='1';
    ab.onclick=async()=>{ if(player.uid){ ab.disabled=true; const ok=await WBMsg.sendFriendReq(player.uid); if(ok){toast2('أُرسل طلب صداقة إلى '+player.name);ab.textContent='طلب مُرسل ✓';ab.style.opacity='.6';markReqSent(player.uid);} else {toast2('الطلب معلّق بالفعل');ab.textContent='طلب مُرسل ✓';ab.style.opacity='.6';markReqSent(player.uid);} }
      else toast2('لاعب افتراضي — الإضافة تعمل مع اللاعبين الحقيقيين'); };}
  let rb=$('#pfReport');
  if(!rb){rb=document.createElement('button');rb.id='pfReport';
    rb.style.cssText='margin:8px 16px 4px;padding:10px;border-radius:14px;background:none;color:#b3382b;font-family:var(--fb);font-weight:700;font-size:12.5px;border:none;cursor:pointer;text-align:center';
    $('#pfOut').parentNode.insertBefore(rb,$('#pfOut'));}
  const isMeForReport=player.pid&&player.pid===ONL.pid;
  rb.style.display=(isMeForReport||!player.uid)?'none':'';
  rb.textContent='🚩 إبلاغ عن هذا الحساب';
  rb.onclick=async()=>{
    if(!confirm('تبلّغ عن حساب '+(player.name||'هذا اللاعب')+'؟'))return;
    const ok=await WBMsg.sendReport('profile',{reportedUid:player.uid,reportedName:player.name||'لاعب'});
    toast2(ok?'تم إرسال البلاغ، شكرًا لك':'تعذّر إرسال البلاغ');
  };
  $('#pfDeleteAcc').style.display=isMeForReport?'':'none';
  show('profile');
  window.MajabeedTicket?.profile(player.uid);
}
const WEEKLY_PRIZES={1:5000,2:3000,3:2000};
const MONTHLY_PRIZES={1:20000,2:10000,3:5000};
let LB_ACTIVE_PERIOD='month',LB_COUNTDOWN_TIMER=null,LB_REQUEST=0,LB_END_AT=0,LB_CLOCK_OFFSET=0;
function leaderboardEnd(period,now=Date.now()){
  if(period==='month'){
    const d=new Date(now-4*3600000);
    return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1,4);
  }
  const d=new Date(now);d.setUTCHours(4,0,0,0);
  d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+3)%7));
  if(d.getTime()>now)d.setUTCDate(d.getUTCDate()-7);
  return d.getTime()+7*86400000;
}
function updateLbCountdown(){
  if($('#lboard').classList.contains('hidden')){clearInterval(LB_COUNTDOWN_TIMER);return;}
  const left=Math.max(0,LB_END_AT-(Date.now()+LB_CLOCK_OFFSET));
  const days=Math.floor(left/86400000),hrs=Math.floor(left%86400000/3600000),mins=Math.floor(left%3600000/60000),secs=Math.floor(left%60000/1000);
  $('#lbCountdown').textContent=days>0?`${toH(days)}ي ${toH(hrs)}س`:hrs>0?`${toH(hrs)}س ${toH(mins)}د`:`${toH(mins)}د ${toH(secs)}ث`;
  if(left===0){clearInterval(LB_COUNTDOWN_TIMER);openBoard(LB_ACTIVE_PERIOD);}
}
async function weeklyRankPosition(uid,points,current=()=>true){
  const user=FB.user,project=FIREBASE_CONFIG.projectId;
  if(!user||user.uid!==uid||typeof uid!=='string'||!uid||/[\/\x00-\x1f]/.test(uid)||!Number.isSafeInteger(points)||points<=0)throw Error('تعذّر حساب مركزك الحالي');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
    const token=await user.getIdToken();
    if(controller.signal.aborted||FB.user?.uid!==uid||!current())throw Error('انتهى طلب الترتيب');
    // Compat Query has no .count(); use the same server aggregation as the monthly board.
    const response=await fetch('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(project)+'/databases/(default)/documents:runAggregationQuery',{
      method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},signal:controller.signal,
      body:JSON.stringify({structuredAggregationQuery:{structuredQuery:{from:[{collectionId:'players'}],
        orderBy:[{field:{fieldPath:'weekPts'},direction:'DESCENDING'},{field:{fieldPath:'__name__'},direction:'DESCENDING'}],
        endAt:{values:[{integerValue:String(points)},{referenceValue:'projects/'+project+'/databases/(default)/documents/players/'+uid}],before:true}},
        aggregations:[{alias:'above',count:{}}]}})
    });
    if(!response.ok)throw Error('تعذّر حساب مركزك الحالي');
    const result=await response.json(),raw=Array.isArray(result)?result.find(x=>x.result)?.result?.aggregateFields?.above?.integerValue:null;
    const count=typeof raw==='string'&&/^\d+$/.test(raw)?Number(raw):NaN;
    if(!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(count+1))throw Error('تعذّر حساب مركزك الحالي');
    return count+1;
  }finally{clearTimeout(timer);}
}
async function openBoard(period){
  period=period==='week'?'week':period==='month'||period==='rank'?'month':LB_ACTIVE_PERIOD;
  LB_ACTIVE_PERIOD=period;const request=++LB_REQUEST,myUid=FB.user?.uid||null;
  show('lboard');mountNav('lboard','board');
  const list=$('#lbList'),pod=$('#lbPodium');pod.replaceChildren();
  list.innerHTML='<div style="text-align:center;color:#b9caa2;padding:30px">جارٍ تحميل الترتيب…</div>';
  document.querySelectorAll('.lbTab').forEach(b=>{
    const on=b.dataset.lbp===period;b.classList.toggle('on',on);
    b.style.background=on?'#f6c14d':'none';b.style.color=on?'#412402':'rgba(255,255,255,.55)';
  });
  const prizes=period==='week'?WEEKLY_PRIZES:MONTHLY_PRIZES;
  $('#lbPrizeBanner').classList.remove('hidden');
  $('#lbPeriodLabel').textContent=period==='week'?'جوائز الأسبوع خلال':'جوائز الشهر خلال';
  $('#lbPrizeSummary').textContent=`🥇 ${toH(prizes[1])}  ·  🥈 ${toH(prizes[2])}  ·  🥉 ${toH(prizes[3])} ذهب`;
  $('#lbResetNote').textContent=period==='week'?'كل خميس الساعة 7 صباحًا بتوقيت السعودية':'يبدأ شهر جديد يوم 1 الساعة 7 صباحًا بتوقيت السعودية';
  LB_END_AT=leaderboardEnd(period,Date.now()+LB_CLOCK_OFFSET);
  clearInterval(LB_COUNTDOWN_TIMER);updateLbCountdown();LB_COUNTDOWN_TIMER=setInterval(updateLbCountdown,1000);
  const stillCurrent=()=>request===LB_REQUEST&&LB_ACTIVE_PERIOD===period&&(FB.user?.uid||null)===myUid&&!$('#lboard').classList.contains('hidden');
  let all=[],me=null,rankUnavailable=false;
  try{
    if(period==='month'){
      if(!myUid)throw Error('سجّل دخولك لعرض الترتيب الشهري');
      const token=await FB.user.getIdToken(),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch('https://'+GAME_SRV+'/leaderboard/monthly',{headers:{authorization:'Bearer '+token},cache:'no-store',signal:controller.signal});
        const value=await response.json();
        if(!response.ok||!value.ok)throw Error(value.error||'تعذّر تحميل الترتيب الشهري');
        if(!stillCurrent())return;
        if(!Number.isFinite(value.period?.endAt)||!Number.isFinite(value.serverNow))throw Error('بيانات الترتيب غير مكتملة');
        LB_CLOCK_OFFSET=value.serverNow-Date.now();LB_END_AT=value.period.endAt;
        all=value.leaders||[];me=value.me||null;rankUnavailable=value.rankUnavailable===true;
        if(me&&!all.some(p=>p.pid===me.pid))all.push(me);
      }finally{clearTimeout(timer);}
    }else{
      if(!FB.ready||!FB.db)throw Error('تعذّر الاتصال؛ حاول مجددًا');
      const col=FB.db.collection('players'),key=firebase.firestore.FieldPath.documentId();
      const ordered=col.orderBy('weekPts','desc').orderBy(key,'desc');
      const [snap,mine]=await Promise.all([ordered.limit(50).get(),myUid?col.doc(myUid).get():null]);
      const row=(doc,rank)=>{const d=doc.data();return {name:d.name||'لاعب',ava:d.avatar||'😎',gold:d.gold||0,lv:d.level||1,rpts:d.weekPts||0,lifeRank:d.rank||0,pid:doc.id,me:doc.id===myUid,rank,games:d.games||0,wins:d.wins||0,best:d.best||0,achievement:d.achievement||null,achievementDate:d.achievementDate||null};};
      let place=0;snap.forEach(doc=>{if((doc.data().weekPts||0)>0)all.push(row(doc,++place));});
      me=all.find(p=>p.me)||null;
      if(!me&&mine?.exists&&(mine.data().weekPts||0)>0){
        try{
          const place=await weeklyRankPosition(myUid,mine.data().weekPts,stillCurrent);
          if(!stillCurrent())return;
          me=row(mine,place);all.push(me);
        }catch(_){if(!stillCurrent())return;rankUnavailable=true;}
      }
    }
    if(!stillCurrent())return;
  }catch(e){
    if(stillCurrent()){
      pod.replaceChildren();list.replaceChildren();
      const error=document.createElement('p');error.style.cssText='text-align:center;color:#f6d5b1;padding:20px';
      error.textContent=e.name==='AbortError'?'تأخر تحميل الترتيب؛ حاول مجددًا':e.message||'تعذّر تحميل الترتيب';list.appendChild(error);
      const retry=document.createElement('button');retry.className='qBtn uiBoardRetry';retry.textContent='إعادة المحاولة';retry.onclick=()=>openBoard(period);list.appendChild(retry);
    }
    return;
  }
  if(!all.length){
    list.innerHTML='<div style="text-align:center;color:#d6e1c3;padding:30px">لا توجد نقاط لهذه الفترة بعد. العب تنافسيًا لتدخل الترتيب.</div>';return;
  }
  // المنصة (أول ثلاثة)
  pod.innerHTML='';
  const order=[1,0,2]; // الثاني، الأول، الثالث (شكل منصة)
  const heights=[58,82,44];
  const blockBg=['linear-gradient(#d4d7dd,#b8bcc4)','linear-gradient(#ffd977,#e3a93c)','linear-gradient(#dda87c,#c98a5a)'];
  const blockTxt=['#5b606b','#7a4c07','#6b3d17'];
  const ringCol=['#b8bcc4','#f6c14d','#c98a5a'];
  order.forEach((idx,slot)=>{
    const p=all.find(p=>p.rank===idx+1);if(!p)return;
    const medal=['🥈','🥇','🥉'][slot];
    const sz=slot===1?68:56;
    const podEl=document.createElement('div');
    podEl.style.cssText='cursor:pointer';
    podEl.onclick=()=>{ if(p.me)openProfile(); else viewProfile({name:p.name,ava:p.ava,lv:p.lv,gold:p.gold,rpts:p.lifeRank,pid:p.pid||null,uid:p.pid||null,games:p.games,wins:p.wins,best:p.best,achievement:p.achievement,achievementDate:p.achievementDate}); }; // NEW CODE — أضفنا achievement/achievementDate
    podEl.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;gap:5px;width:${slot===1?92:80}px">
      <div style="font-size:${slot===1?22:19}px;${slot===1?'margin-bottom:-4px':''}">${medal}</div>
      <div style="width:${sz}px;height:${sz}px;border-radius:999px;background:#f0e3cc;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:${slot===1?'0 0 0 3.5px #f6c14d,0 0 22px 4px rgba(246,193,77,.55)':'0 0 0 3px '+ringCol[slot]}">${avatarHTML(p.ava,sz)}</div>
      <div style="font-size:${slot===1?'13.5px':'12.5px'};font-weight:800;color:#f9f4ed;max-width:${slot===1?92:80}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.name)}${p.me?' (أنت)':''}</div>
      <div>${rankBadgeHTML(p.lifeRank,8.5)}</div>
      <div style="display:flex;align-items:center;gap:4px;font-size:${slot===1?'12px':'11.5px'};font-weight:800;color:#ccdbb2"><span style="font-size:${slot===1?'13px':'12px'}">🏅</span>${toH(p.rpts)} نقطة</div>
      ${prizes[p.rank]?`<div style="display:flex;align-items:center;gap:3px;font-size:11px;font-weight:800;color:#f6c14d"><i style="width:10px;height:10px;border-radius:999px;background:url('icons/gold-coin.png') center/contain no-repeat;display:inline-block;flex:none"></i>+${toH(prizes[p.rank])}</div>`:''}
      <div style="width:100%;height:${heights[slot]}px;border-radius:14px 14px 0 0;background:${blockBg[slot]};display:flex;align-items:center;justify-content:center;font-family:var(--fh);font-size:${slot===1?30:24}px;color:${blockTxt[slot]}">${toH(p.rank)}</div>
    </div>`;
    pod.appendChild(podEl);
  });
  // البقية
  list.innerHTML='';
  all.filter(p=>p.rank>3).forEach(p=>{
    const row=document.createElement('div');
    row.className='uiRankRow'+(p.me?' uiSelf':'');
    row.style.cssText=`display:flex;align-items:center;gap:11px;background:${p.me?'#fbe9dc':'#fff'};border-radius:18px;padding:10px 14px;cursor:pointer${p.me?';box-shadow:0 0 0 2.5px #d67f48':';box-shadow:0 2px 8px rgba(0,0,0,.15)'}`;
    row.innerHTML=`<div style="font-family:var(--fh);font-size:17px;color:${p.me?'#b2622d':'#b39a78'};width:26px;text-align:center">${toH(p.rank)}</div>
      <div style="width:40px;height:40px;border-radius:999px;background:#f0e3cc;display:flex;align-items:center;justify-content:center;overflow:hidden">${avatarHTML(p.ava,40)}</div>
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:800;color:#201e1d">${esc(p.name)}${p.me?' (أنت)':''}</div>${rankBadgeHTML(p.lifeRank,9)}</div>
      <div style="display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:#8a6a4a"><span style="font-size:14px">🏅</span>${toH(p.rpts)} نقطة</div>
      ${prizes[p.rank]?`<div style="display:flex;align-items:center;gap:3px;font-size:12px;font-weight:800;color:#b2622d;flex:none"><i style="width:11px;height:11px;border-radius:999px;background:url('icons/gold-coin.png') center/contain no-repeat;display:inline-block;flex:none"></i>+${toH(prizes[p.rank])}</div>`:''}`;
    row.onclick=()=>{ if(p.me)openProfile(); else viewProfile({name:p.name,ava:p.ava,lv:p.lv,gold:p.gold,rpts:p.lifeRank,pid:p.pid||null,uid:p.pid||null,games:p.games,wins:p.wins,best:p.best,achievement:p.achievement,achievementDate:p.achievementDate}); }; // NEW CODE — أضفنا achievement/achievementDate
    list.appendChild(row);
  });
  if(rankUnavailable){
    const status=document.createElement('p');status.className='uiBoardRankNotice';status.setAttribute('role','status');status.textContent='تعذّر حساب مركزك الحالي. يمكنك متابعة الصدارة وإعادة المحاولة.';list.appendChild(status);
    const retry=document.createElement('button');retry.className='qBtn uiBoardRetry';retry.textContent='إعادة حساب مركزي';retry.onclick=()=>openBoard(period);list.appendChild(retry);
  }
  // FIX — show('lboard') صارت بأول الدالة (فتح فوري) — لا حاجة لتكرارها هنا
}

/* ================= شريط التنقّل الموحّد ================= */
// v364 — navigation lives in ui-navigation.js; destinations retain their existing data flows.

function refreshHome(){
  uiHomeWalletResume();
  window.MajabeedCup?.refreshHome();
  $('#hName').textContent=localStorage.getItem('wb-name')||'ضيف';
  const ha=document.querySelector('#hAvaContent');if(ha)ha.innerHTML=avatarHTML(myAvatar(),50);
  $('#hRankBadge').innerHTML=rankBadgeHTML(ST.n('rank'),12); // NEW CODE — المعيار الوحيد الآن؛ رفعنا الحجم شوي (كان ١٠.٥) بما إنه صار وحيداً بمكان شارة المستوى المحذوفة
  $('#hGold').textContent=ST.n('gold').toLocaleString('en');
  // v377 — شارة المكافأة تستخدم نفس عداد الخمس عشرة دقيقة في المتجر.
  renderAdRewardBtn();
  refreshInboxBadge(); // NEW CODE
  refreshRankCard();
  if(FB.user&&Date.now()-(UI_COST.statsAt||0)>30000){UI_COST.statsAt=Date.now();pullServerStats(0);} // Result confirmation retains its independent reads/retries.
}
// NEW CODE ================= صندوق الوارد =================
// يبدأ فارغاً فعليًا لكل لاعب. الرسائل الحقيقية تصل عبر syncSystemMessages (تقرأ من Firestore، تكتبها لوحة
// التحكم فقط). العداد الأحمر = عدد الرسائل المتبقية بالضبط (الحذف ينقصه، صفر يخفيه) — لا حالة "مقروء" منفصلة.
function getInbox(){ // NEW CODE
  try{ return JSON.parse(localStorage.getItem('wb-inbox')||'[]'); }catch(e){ return []; } // NEW CODE
} // NEW CODE
function saveInbox(list){ try{ localStorage.setItem('wb-inbox',JSON.stringify(list)); }catch(e){} } // NEW CODE
function refreshInboxBadge(){ // NEW CODE
  const n=getInbox().length; // NEW CODE
  if(typeof uiNavSetBadge==='function')uiNavSetBadge('inbox',n);
  const b=$('#hInboxBadge'); if(!b)return; // NEW CODE
  b.textContent=toH(n>99?99:n); // NEW CODE
  b.classList.toggle('hidden',n===0); // NEW CODE
} // NEW CODE
function renderInboxList(){
  const list=getInbox();
  const el=$('#inboxList'), empty=$('#inboxEmpty');
  if(!list.length){ el.innerHTML=''; empty.classList.remove('hidden'); return; }
  empty.classList.add('hidden');
  el.innerHTML=list.slice().reverse().map(m=>{
    if(m.type==='gift'){ // FIX — صف الهدية: مبلغ الذهب + زر استلام (أو ✕ لو استلمتها بالفعل — الهدية غير المُستلَمة لا تُحذف احتياطاً من فقدانها بالخطأ)
      return `<div class="inboxRow" data-id="${esc(m.id)}" style="align-items:center">
        <div style="flex:1;min-width:0">
          <b style="display:block;font-family:var(--fh);font-weight:400;font-size:15px;color:var(--ink);margin-bottom:2px">🎁 ${esc(m.title)}</b>
          <span style="font-size:12.5px;color:var(--mut);font-family:var(--fb);display:block">${esc(m.body)}</span>
          <span style="font-size:12px;color:#b2622d;font-weight:800;display:flex;align-items:center;gap:4px;margin-top:4px"><i style="width:12px;height:12px;border-radius:999px;background:url('icons/gold-coin.png') center/contain no-repeat;display:inline-block"></i>${toH(m.gold)}</span>
        </div>
        ${m.claimed
          ?`<button class="inboxDel" data-id="${esc(m.id)}" title="حذف">✕</button>`
          :`<button class="inboxClaim" data-id="${esc(m.id)}" style="background:var(--sage);color:#fff;font-weight:800;font-size:12.5px;border:0;border-radius:999px;padding:9px 18px;cursor:pointer;flex:none">استلام</button>`}
      </div>`;
    }
    return `<div class="inboxRow" data-id="${esc(m.id)}">
      <div style="flex:1;min-width:0">
        <b style="display:block;font-family:var(--fh);font-weight:400;font-size:15px;color:var(--ink);margin-bottom:2px">${esc(m.title)}</b>
        <span style="font-size:12.5px;color:var(--mut);font-family:var(--fb);display:block">${esc(m.body)}</span>
      </div>
      <button class="inboxDel" data-id="${esc(m.id)}" title="حذف">✕</button>
    </div>`;
  }).join('');
  el.querySelectorAll('.inboxDel').forEach(b=>{ b.onclick=()=>deleteInboxMsg(b.dataset.id); });
  el.querySelectorAll('.inboxClaim').forEach(b=>{ b.onclick=()=>claimGift(b.dataset.id,b); }); // FIX
}
function deleteInboxMsg(id){
  saveInbox(getInbox().filter(m=>String(m.id)!==String(id)));
  // FIX — نسجّلها بـwb-inbox-dismissed (لا wb-inbox-seen القديمة): تمنع رجوعها لهذا اللاعب تحديداً حتى لو
  // ظلّت موجودة بفايرستور لبقية اللاعبين — منفصلة تماماً عن حذف الإدمن المركزي
  let dismissed; try{ dismissed=JSON.parse(localStorage.getItem('wb-inbox-dismissed')||'[]'); }catch(e){ dismissed=[]; }
  if(!dismissed.includes(id)){ dismissed.push(id); try{localStorage.setItem('wb-inbox-dismissed',JSON.stringify(dismissed));}catch(e){} }
  renderInboxList();
  refreshInboxBadge();
}
// FIX — استلام هدية: يمر عبر السيرفر حصراً (لا كتابة مباشرة من العميل) — السيرفر يتحقق claimedBy فعلياً قبل إضافة الذهب
async function claimGift(id,btnEl){
  if(btnEl){ btnEl.disabled=true; btnEl.textContent='...'; }
  try{
    const payload=await withIdToken({giftId:id});
    if(!payload.idToken){ toast2('يلزم تسجيل الدخول لاستلام الهدايا'); if(btnEl){btnEl.disabled=false;btnEl.textContent='استلام';} return; }
    const res=await fetch('https://'+GAME_SRV+'/claim-gift',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
    const data=await res.json().catch(()=>({ok:false}));
    if(data.ok&&!data.alreadyClaimed){
      ST.set('gold',ST.n('gold')+data.gold);
      syncSystemMessages(true);
      toast2(`استلمت ${toH(data.gold)} ذهب — مبروك!`);
      refreshHome();
    }else if(data.ok&&data.alreadyClaimed){
      toast2('استلمتها من قبل بالفعل');
    }else{
      toast2('تعذّر الاستلام — حاول مرة ثانية');
    }
  }catch(e){ toast2('تعذّر الاتصال بالسيرفر'); }
}
$('#hInbox').onclick=()=>{ syncSystemMessages(true); SFX.tick(); $('#inboxModal').classList.remove('hidden'); renderInboxList(); }; // NEW CODE
$('#inboxClose').onclick=()=>$('#inboxModal').classList.add('hidden'); // NEW CODE
// FIX — إعادة تصميم جوهرية: كانت wb-inbox تتراكم للأبد بلا تحقق (wb-inbox-seen يمنع فقط إعادة الإضافة، لا
// يعكس حذف الإدمن للمستند من فايرستور إطلاقاً) — هذا سبب "الرسائل الشبحية": حذف الإدمن يوقف الوصول للاعبين
// الجدد فقط، لكن من استلمها فعلاً تبقى عنده للأبد بلا أي طريقة لإزالتها حتى لو حذفها الإدمن مركزياً.
// الآن: wb-inbox تُعاد بناؤها بالكامل من اللقطة الحيّة الحالية (رسائل + هدايا) في كل مزامنة، ناقص أي معرّف
// حذفه اللاعب بنفسه (wb-inbox-dismissed). حذف الإدمن للمستند = يختفي من اللقطة = يختفي للجميع تلقائياً.
async function syncSystemMessages(force){
  if(!FB.ready||!FB.db||document.hidden)return;
  if(syncSystemMessages._pending)return syncSystemMessages._pending;
  if(!force&&Date.now()-(syncSystemMessages._at||0)<300000)return;
  const generation=UI_COST.generation;
  let msgDocs=[], giftDocs=[];
  const rebuild=()=>{
    let dismissed; try{ dismissed=JSON.parse(localStorage.getItem('wb-inbox-dismissed')||'[]'); }catch(e){ dismissed=[]; }
    const dismissedSet=new Set(dismissed);
    const uid=(FB.user&&FB.user.uid)||null;
    const list=[];
    for(const d of msgDocs){ if(dismissedSet.has(d.id))continue; list.push({id:d.id,type:'msg',title:d.data.title||'',body:d.data.body||'',ts:d.data.ts||Date.now()}); }
    for(const d of giftDocs){
      if(dismissedSet.has(d.id))continue;
      const claimedBy=d.data.claimedBy||[];
      list.push({id:d.id,type:'gift',title:d.data.title||'هدية 🎁',body:d.data.body||'',ts:d.data.ts||Date.now(),
        gold:d.data.gold||0,claimed:!!(uid&&claimedBy.includes(uid))});
    }
    list.sort((a,b)=>a.ts-b.ts);
    saveInbox(list);
    refreshInboxBadge();
    if(!$('#inboxModal').classList.contains('hidden'))renderInboxList();
  };
  return syncSystemMessages._pending=Promise.all([
    FB.db.collection('system_messages').orderBy('ts','desc').limit(30).get(),
    FB.db.collection('global_gifts').orderBy('ts','desc').limit(20).get()
  ]).then(([messages,gifts])=>{
    if(generation!==UI_COST.generation)return;
    msgDocs=messages.docs.map(d=>({id:d.id,data:d.data()}));
    giftDocs=gifts.docs.map(d=>({id:d.id,data:d.data()}));
    syncSystemMessages._at=Date.now();rebuild();
  }).catch(e=>console.warn('inbox read failed',e)).finally(()=>{if(generation===UI_COST.generation)syncSystemMessages._pending=null;});
}
let _pullingStats=false,_statsQueued=false;
// FIX — الإصلاح الجذري لـ"إشعار الرتبة متأخر/لا يظهر" و"الذهب لا يتحدّث بالرئيسية إلا بإعادة تحميل الصفحة":
// معالجة نتيجة المباراة بالسيرفر صارت متعددة الخطوات المتتالية (رتبة + نقاط أسبوعية + games/wins/best، كل
// وحدة طلب شبكة منفصل)، وقد تستغرق أطول من المهلة القصيرة اللي كانت مضروبة سابقاً (فحص فوري + محاولة وحيدة
// بعد ١.٨ث من شاشة النتيجة فقط — العودة للرئيسية مباشرة كانت بلا أي إعادة محاولة إطلاقاً). الآن الدالة نفسها
// تعيد المحاولة داخلياً حتى تكتشف تغيّراً فعلياً أو تنفد محاولاتها — أي مستدعٍ (شاشة النتيجة أو الرئيسية)
// يستفيد من هذي الموثوقية تلقائياً بلا أي تنسيق يدوي من جهته
async function pullServerStats(retriesLeft){
  // A pending departure must not block a fresh balance read; only its own ACK clears it.
  if(uiHomeWalletHasPending())uiHomeWalletResume();
  if(retriesLeft===undefined)retriesLeft=3; // FIX — محاولة فورية + ٣ إعادات (تقريباً ١+٢+٤=٧ث تغطية إجمالية)
  if(_pullingStats){_statsQueued=true;return;} _pullingStats=true;
  const readStartedAt=Date.now(),statsUid=FB.user?.uid,walletRevision=uiWalletForAccount(statsUid),resultRead=typeof uiResultReadToken==='function'?uiResultReadToken():null;
  const oldRank=ST.n('rank'); // NEW CODE — نلتقطها قبل أي تحديث، عشان نقارن ونشغّل التوست لو تغيّرت فعلياً
  const oldGold=ST.n('gold'); // NEW CODE — نفس الفكرة، لتحريك عدّاد الذهب بشاشة النتيجة لو مفتوحة
  let changed=false,readAgain=false,profileTimer=null; // FIX
  try{
    const profileRead=(async()=>{if(!(await ensureFB())||!FB.user||FB.user.uid!==statsUid)return null;return FB.db.collection('players').doc(statsUid).get({source:'server'});})();
    const doc=await Promise.race([profileRead,new Promise((_,reject)=>{profileTimer=setTimeout(()=>reject(Error('profile timeout')),7000);})]);
    if(!doc)return;
    if(FB.user?.uid!==statsUid||walletRevision!==UI_WALLET.revision||doc.metadata?.fromCache)return;
    if(doc.exists){
      const d=doc.data();
      for(const k of ['gold','level','xp','rank','achievement','achievementDate']){ // NEW CODE — أضفنا achievement/achievementDate
        if(d[k]!==undefined&&d[k]!==null&&String(d[k])!==localStorage.getItem('wb-'+k)){
          localStorage.setItem('wb-'+k,String(d[k])); changed=true;
        }
      }
      if(typeof uiPlayerPanelsProfileLoaded==='function')uiPlayerPanelsProfileLoaded(statsUid,d);
      uiWalletRememberProfile(readStartedAt); // A fresh profile supersedes earlier transaction totals.
      if(changed){
        $('#hRankBadge').innerHTML=rankBadgeHTML(ST.n('rank'),12); // NEW CODE — نفس تنظيف refreshHome
        $('#hGold').textContent=ST.n('gold').toLocaleString('en');
        refreshRankCard();
        const newRank=ST.n('rank'), newGold=ST.n('gold'); // NEW CODE — أضفنا newGold
        if(newRank!==oldRank&&!(typeof uiDeferResultRankToast==='function'&&uiDeferResultRankToast(oldRank,newRank)))showRankChangeToast(oldRank,newRank); // NEW CODE — الرتبة تغيّرت فعليًا (فوز/خسارة/انسحاب، محسوبة بالسيرفر) — نوري اللاعب فورًا بتوست متحرك
      }
      if(d.gold!==undefined&&d.rank!==undefined&&!(doc.metadata&&doc.metadata.fromCache))animateResultsScreenCounters(oldGold,ST.n('gold'),oldRank,ST.n('rank'),resultRead);
    }
  }catch(e){}
  finally{clearTimeout(profileTimer);_pullingStats=false;if(typeof uiResultReadFinished==='function')uiResultReadFinished(resultRead);readAgain=_statsQueued||(typeof uiResultNeedsRead==='function'&&uiResultNeedsRead());_statsQueued=false;if(readAgain)queueMicrotask(()=>{if(FB.user?.uid===statsUid)pullServerStats(0);});}
  if(readAgain)return;
  // FIX — لو ما تغيّر شي وبعدنا عندنا محاولات، أعد المحاولة بعد مهلة متصاعدة (السيرفر قد لا يكون خلص المعالجة بعد)
  if(!changed&&retriesLeft>0)setTimeout(()=>{if(FB.user?.uid===statsUid&&(!resultRead||UI_RESULT.online?.key===resultRead.key))pullServerStats(retriesLeft-1);},(4-retriesLeft)*1000); // FIX
}
function refreshRankCard(){
  const card=$('#rankCard'); if(!card)return;
  const pts=ST.n('rank');
  const idx=PLAYER_RANKS.findIndex(x=>x===rankFor(pts));
  const cur=PLAYER_RANKS[idx], next=PLAYER_RANKS[idx+1];
  // Keep rank identity; use readable accents on the dark home surface.
  const accents=['#c4cec6','#b7ce8b','#91c4f3','#efb080','#f2a09a','#d2adeb','#acbed8','#f6d884','#a8e4cb','#edc28d'];
  for(const el of [card,$('#hProfBtn')]){
    el.style.setProperty('--home-rank',cur.color);
    el.style.setProperty('--home-rank-light',accents[idx]);
    el.style.setProperty('--home-rank-wash',hexToRgba(cur.color,.18));
  }
  $('#rcEmblem').src='ui-art/rank-'+idx+'.svg';
  card.dataset.rank=String(idx);
  const progress=card.querySelector('[role="progressbar"]');
  progress.setAttribute('aria-valuenow',String(next?Math.min(100,Math.max(0,Math.round((pts-cur.min)/(next.min-cur.min)*100))):100));
  progress.setAttribute('aria-valuetext',next?`${pts-cur.min} من ${next.min-cur.min} نقطة للوصول إلى ${next.name}`:'أعلى رتبة');
  card.querySelector('.rcNext').hidden=!next;
  $('#rcBadge').innerHTML=rankBadgeHTML(pts,13.5);
  if(next){
    const span=next.min-cur.min, done=pts-cur.min;
    const pct=Math.min(100,Math.max(4,Math.round(done/span*100)));
    $('#rcFill').style.width=pct+'%';
    $('#rcFill').style.background=next.color;
    $('#rcRemain').textContent=`باقي ${toH(next.min-pts)} نقطة`;
    $('#rcNextName').textContent=next.name;
  }else{
    $('#rcFill').style.width='100%';
    $('#rcFill').style.background=cur.color;
    $('#rcRemain').textContent='وصلت لأعلى رتبة 🏆';
    $('#rcNextName').textContent='';
  }
}
function renderRanksList(){
  const pts=Math.max(0,Math.trunc(ST.n('rank')||0)),cur=rankFor(pts),idx=PLAYER_RANKS.indexOf(cur),next=PLAYER_RANKS[idx+1];
  const number=n=>Math.max(0,Math.trunc(n)).toLocaleString('en-US');
  const pct=next?Math.max(0,Math.min(100,Math.round((pts-cur.min)/(next.min-cur.min)*100))):100;
  $('#ranksModal').style.setProperty('--pl-accent',cur.color);
  const hero=`<section class="plSummary" aria-label="رتبتك الحالية"><div class="plSummaryTop"><img src="ui-art/rank-${idx}.svg" width="78" height="78" alt=""><div><span class="plEyebrow">رتبتك الحالية</span><h3>${cur.name}</h3><p><bdi>${number(pts)}</bdi> نقطة تصنيف</p></div></div><div class="plProgressLabel"><span>${next?'الرتبة التالية · '+next.name:'وصلت إلى قمة الرتب'}</span><strong>${next?'<bdi>'+number(next.min-pts)+'</bdi> نقطة متبقية':'شيخ المجابيد'}</strong></div><div class="plTrack" role="progressbar" aria-label="التقدم في الرتبة" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><span style="width:${pct}%"></span></div></section>`;
  const rows=PLAYER_RANKS.map((r,i)=>{
    const current=i===idx,after=PLAYER_RANKS[i+1],state=current?'رتبتك الحالية':i<idx?'اجتزتها':'باقي '+number(r.min-pts)+' نقطة';
    const range=number(r.min)+(after?' – '+number(after.min-1):' فأكثر');
    return `<li class="plRankRow ${current?'is-current':i<idx?'is-reached':'is-future'}" data-rank="${i}" style="--pl-rank:${r.color}"${current?' aria-current="step"':''}><div class="plRankTop"><img src="ui-art/rank-${i}.svg" width="58" height="58" alt="" loading="lazy"><div class="plRankIdentity"><h3>${r.name}</h3><p><bdi>${range}</bdi> نقطة</p></div><span class="plPosition" aria-label="الرتبة ${i+1}"><bdi>${i+1}</bdi></span></div><div class="plRankStatus">${current?'<span aria-hidden="true">●</span> ':i<idx?'<span aria-hidden="true">✓</span> ':''}${state}</div><div class="plEconomy"><div><span>الدخول</span><strong><bdi>${number(r.fee)}</bdi><small>ذهب</small></strong></div><div><span>صافي الفوز</span><strong><bdi>+${number(r.win-r.fee)}</bdi><small>ذهب</small></strong></div><div><span>نقاط المباراة</span><strong class="plDeltas"><bdi>+${r.rankWin}</bdi><span aria-hidden="true">/</span><bdi>−${r.rankLoss}</bdi></strong></div></div></li>`;
  }).join('');
  $('#ranksList').innerHTML=hero+'<div class="plJourneyTitle"><h3>رحلة الرتب</h3><span>'+PLAYER_RANKS.length+' رتب</span></div><ol class="plRanks">'+rows+'</ol><p class="plFootnote">صافي الفوز هو مكسب الذهب بعد طرح رسوم الدخول. نقاط المباراة للفوز / الخسارة في لعب التصنيف؛ كأس مجابيد له مكافآت مراحله الخاصة.</p>';
}
function openRanksModal(){
  const modal=$('#ranksModal');
  if(modal.classList.contains('hidden'))openRanksModal.returnFocus=document.activeElement;
  renderRanksList();modal.classList.remove('hidden');$('#ranksList').scrollTop=0;$('#ranksClose').focus({preventScroll:true});
}
function closeRanksModal(){
  $('#ranksModal').classList.add('hidden');
  const previous=openRanksModal.returnFocus;openRanksModal.returnFocus=null;
  if(previous?.isConnected)previous.focus?.({preventScroll:true});
}
function ranksModalKeydown(event){
  if($('#ranksModal').classList.contains('hidden'))return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRanksModal();return;}
  if(event.key==='Tab'){
    const first=$('#ranksClose'),last=$('#ranksList'),active=document.activeElement;
    if(event.shiftKey&&active===first){event.preventDefault();last.focus({preventScroll:true});}
    else if(!event.shiftKey&&active===last){event.preventDefault();first.focus({preventScroll:true});}
  }
}

/* ================= المكافأة اليومية المتصاعدة ================= */
// اليوم 1..7 = 100..700 عملة، ثم تعود للبداية. تُمنح مرة كل يوم تقويمي.
const DAILY_REWARDS=[100,200,300,400,500,600,700];

/* ================= نظام المستويات التنافسي ================= */
// كل مستوى: حد أدنى من النقاط + اسم + لون مميّز (يُطبَّق كخلفية شارة صغيرة جنب كل لاعب)
const PLAYER_RANKS=[
  {min:0,     name:'جديد',   color:'#8b857c', banner:'ui-art/rank-banner-0.svg', fee:200, win:300},
  {min:1000,  name:'مبتدئ',  color:'#7a8a5e', banner:'ui-art/rank-banner-1.svg', fee:200, win:300},
  {min:2000,  name:'صاعد',   color:'#4a90d9', banner:'ui-art/rank-banner-2.svg', fee:300, win:500},
  {min:3000,  name:'متقدم',  color:'#d67f48', banner:'ui-art/rank-banner-3.svg', fee:400, win:700},
  {min:4000,  name:'أسطوري', color:'#c0392b', banner:'ui-art/rank-banner-4.svg', fee:400, win:700},
  {min:6000,  name:'فنان',   color:'#8e44ad', banner:'ui-art/rank-banner-5.svg', fee:500, win:900},
  {min:7000,  name:'نخبوي',  color:'#2c3e50', banner:'ui-art/rank-banner-6.svg', fee:500, win:900},
  {min:10000, name:'نابغة',  color:'#f6c14d', textColor:'#8a5a10', banner:'ui-art/rank-banner-7.svg', fee:1000, win:1500},
  {min:15000, name:'سيد اللعبة', color:'#39896d', textColor:'#24664f', banner:'ui-art/rank-banner-8.svg', fee:1100, win:1650},
  {min:20000, name:'شيخ المجابيد', color:'#b57a3e', textColor:'#80501f', banner:'ui-art/rank-banner-9.svg', fee:1210, win:1815},
].map((rank,index)=>({...rank,rankWin:Math.round(50*1.1**index),rankLoss:Math.round(30*1.1**index)}));
function rankFor(pts){
  pts=pts||0;
  let r=PLAYER_RANKS[0];
  for(const x of PLAYER_RANKS){ if(pts>=x.min)r=x; else break; }
  return r;
}
function hexToRgba(hex,a){ const n=parseInt(hex.slice(1),16); return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`; } // NEW CODE
// NEW CODE — يطبّق لون رتبة اللاعب (PLAYER_RANKS) على حلقة أي عنصر أفاتار عبر متغيّرَي CSS (--rankColor/--rankGlow)
// دالة مساعدة واحدة، مشتركة بين ملفي الشخصي وملفات اللاعبين الآخرين والبطاقة المصغّرة — DRY، بلا تكرار حساب اللون
function applyRankColor(el,pts){
  if(!el)return;
  const color=rankFor(pts||0).color;
  el.style.setProperty('--rankColor',color);
  el.style.setProperty('--rankGlow',hexToRgba(color,.45));
}
// شارة رتبة صغيرة (نص+لون) لعرضها جنب أي اسم بالتطبيق
function rankBadgeHTML(pts,size){
  const r=rankFor(pts); size=size||10.5;
  const txt=r.textColor||r.color;
  const tier=PLAYER_RANKS.indexOf(r);
  return `<span class="uiRankBadge" style="--badge-color:${r.color};color:${txt};font-size:${size}px"><img src="ui-art/rank-${tier}.svg" width="24" height="24" alt="" aria-hidden="true">${r.name}</span>`;
}
// فرق النقاط عند نهاية الجولة: فوز يزيد، خسارة تنقص (بحد أدنى صفر) — يُستدعى بنهاية كل جولة تنافسية
const RANK_WIN_PTS=50, RANK_LOSS_PTS=30;
// حدود الصدارة بتوقيت السعودية: الخميس 7ص للأسبوع، يوم 1 الساعة 7ص للشهر.
async function recordVisit(){
  const today=todayKey();
  if(localStorage.getItem('wb-last-visit-day')===today)return; // مرة وحدة باليوم لكل جهاز، يكفي لعدّ الزيارات
  localStorage.setItem('wb-last-visit-day',today);
  if(!(await ensureFB())||!FB.user)return;
  try{
    await FB.db.collection('visits').doc(today).set({
      total: firebase.firestore.FieldValue.increment(1),
      uniqueUids: firebase.firestore.FieldValue.arrayUnion(FB.user.uid)
    }, {merge:true});
  }catch(e){}
}
function periodStart(kind){
  const n=new Date();
  if(kind==='day'){ const d=new Date(n.getFullYear(),n.getMonth(),n.getDate()); return d.getTime(); }
  if(kind==='month'){ const d=new Date(Date.now()-4*3600000); return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1,4); }
  return leaderboardEnd('week')-7*86400000;
}
function ensurePeriodFresh(kind){
  // FIX — حُيِّد التصفير المحلي هنا بالكامل: كان يصفّر wb-weekPts محلياً عند اكتشاف حدود أسبوع جديد (حسب
  // ساعة الجهاز فقط)، ثم يُحفَظ تلقائياً للسحابة عبر fbSaveProfile — فيمحو أي قيمة صحيحة صفّرها/حدّثها
  // السيرفر بالفعل عبر الكرون الأسبوعي. السيرفر الآن السلطة الوحيدة والحصرية لوقت التصفير — لا حاجة لأي
  // تصفير محلي إطلاقاً، والقيمة الصحيحة تصل تلقائياً عبر مزامنة CLOUD_KEYS المعتادة عند تسجيل الدخول.
}
function addPeriodPts(delta){
  // FIX — أمني: استبعدنا 'week' من هذي الحلقة — كانت تسمح للعب الأوفلاين (بلا رسوم دخول ولا أي تحقق
  // سيرفري) بتضخيم weekPts محلياً، تُحفَظ تلقائياً للسحابة عبر fbSaveProfile، فيتسلل لاعب لجوائز أسبوعية
  // حقيقية (ذهب فعلي) بلا أي مباراة تنافسية فعلية. weekPts الآن حصراً من السيرفر (incrementWeeklyPoints)
  // v378: الأسبوع والشهر من نتائج السيرفر فقط؛ العداد المحلي المتبقي لليوم وحده.
  for(const kind of ['day']){ // v378 — لا نقاط شهرية أو أسبوعية من اللعب المحلي
    ensurePeriodFresh(kind);
    const ptsKey='wb-'+kind+'Pts';
    const cur=parseInt(localStorage.getItem(ptsKey)||'0',10);
    localStorage.setItem(ptsKey,String(Math.max(0,cur+delta)));
  }
  try{fbSaveProfile()}catch(e){}
}
// NEW CODE — دالة مساعدة مشتركة: تحسب كل معلومات تقدم الرتبة لنقاط معيّنة (المتبقي للترقية + تحذير الهبوط)
// تُستخدم بشاشة تأكيد الخروج (quitConfirm) وبنافذة البروفايل معاً بدل تكرار نفس الحساب بمكانين (DRY)
function rankProgressInfo(pts){ // NEW CODE
  const idx=PLAYER_RANKS.findIndex(x=>x===rankFor(pts)); // NEW CODE
  const cur=PLAYER_RANKS[idx], next=PLAYER_RANKS[idx+1], prev=PLAYER_RANKS[idx-1]; // NEW CODE
  const distFromFloor=pts-cur.min; // NEW CODE
  const demoteWarn=(prev&&distFromFloor<RANK_LOSS_PTS)?`أنت على بُعد ${toH(distFromFloor)} نقطة من الهبوط لرتبة ${prev.name}`:null; // NEW CODE — فقط لو خسارة وحدة كفيلة تنزّله فعليًا
  if(!next)return {cur,next:null,pct:100,remainText:'أعلى رتبة 🏆',demoteWarn}; // NEW CODE
  const span=next.min-cur.min, done=distFromFloor; // NEW CODE
  const pct=Math.min(100,Math.max(4,Math.round(done/span*100))); // NEW CODE
  return {cur,next,pct,remainText:`باقي ${toH(next.min-pts)} نقطة للترقية لرتبة ${next.name}`,demoteWarn}; // NEW CODE
} // NEW CODE
// NEW CODE — تحريك عدّ نقاط الرتبة تصاعدياً أو تنازلياً من oldPts لـnewPts، بصوت نقر مع كل خطوة (إحساس تزايد/نزيف النقاط)
function animateRankPoints(elementId,oldPts,newPts){ // NEW CODE
  const el=document.getElementById(elementId); if(!el)return; // NEW CODE
  const delta=newPts-oldPts; // NEW CODE
  if(!delta){ el.textContent=toH(newPts); return; } // NEW CODE — بلا فرق، بلا داعي لأنيميشن
  const steps=Math.min(24,Math.max(8,Math.abs(delta))); // NEW CODE — 8-24 خطوة حسب حجم الفرق، سلس بأي الحالتين
  const stepDur=Math.round(900/steps); // NEW CODE — إجمالي ~٩٠٠ مل ثانية بغض النظر عن حجم الفرق
  let i=0; // NEW CODE
  const timer=setInterval(()=>{ // NEW CODE
    i++; // NEW CODE
    el.textContent=toH(Math.round(oldPts+delta*(i/steps))); // NEW CODE
    SFX.tick(); // NEW CODE
    if(i>=steps){ clearInterval(timer); el.textContent=toH(newPts); } // NEW CODE — القيمة النهائية دقيقة تمامًا (لا تقريب متراكم)
  },stepDur); // NEW CODE
} // NEW CODE
// NEW CODE — توست فوري لتغيّر نقاط الرتبة (فوز/خسارة/انسحاب) — يُستدعى فور ما pullServerStats يكتشف رقماً
// جديداً فعليًا من السيرفر (المصدر الوحيد الموثوق للتغيير الآن). يستخدم animateRankPoints أعلاه بداخله.
function showRankChangeToast(oldPts,newPts){ // NEW CODE
  const delta=newPts-oldPts; if(!delta)return; // NEW CODE
  $('#rankToastBadge').innerHTML=rankBadgeHTML(newPts,13); // NEW CODE
  $('#rankToastDelta').textContent='('+(delta>=0?'+':'')+toH(delta)+')'; // NEW CODE
  $('#rankToastDelta').style.color=delta>=0?'#5e6b40':'#c0392b'; // NEW CODE
  $('#rankToastMsg').textContent=delta>=0?'فوز بجلسة تنافسية 🎉':'خسارة/انسحاب من جلسة تنافسية'; // NEW CODE
  $('#rankToastNum').textContent=toH(oldPts); // NEW CODE — نبدأ بالرقم القديم، الأنيميشن تاخذه للجديد
  $('#rankToast').classList.remove('hidden'); // NEW CODE
  animateRankPoints('rankToastNum',oldPts,newPts); // NEW CODE
  clearTimeout(showRankChangeToast._t); // NEW CODE
  showRankChangeToast._t=setTimeout(()=>$('#rankToast').classList.add('hidden'),3500); // NEW CODE
} // NEW CODE
function applyRankDelta(won){
  const cur=ST.n('rank');
  const before=rankFor(cur);
  const delta=won?RANK_WIN_PTS:-RANK_LOSS_PTS;
  const next=Math.max(0, cur + delta);
  ST.set('rank',next);
  addPeriodPts(next-cur); // فرق محلي للعداد اليومي فقط؛ الصدارة الشهرية والأسبوعية من السيرفر
  const after=rankFor(next);
  return {before:cur, after:next, delta:next-cur, rankUp: after.name!==before.name};
}
function todayKey(){ const d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function dailyStreak(){ return parseInt(localStorage.getItem('wb-daily-streak')||'0',10); }
// يفحص إن كان يستحق مكافأة اليوم؛ يُرجع {due, day, amount} دون منحها بعد
function checkDaily(){
  const last=localStorage.getItem('wb-daily-last')||'';
  const today=todayKey();
  if(last===today)return {due:false};
  // احسب يوم السلسلة: إن كان أمس متتالياً نكمّل، وإلا نبدأ من 1
  let streak=dailyStreak();
  const y=new Date();y.setDate(y.getDate()-1);
  const yKey=y.getFullYear()+'-'+(y.getMonth()+1)+'-'+y.getDate();
  if(last===yKey)streak=streak%7+1; else streak=1; // متتالٍ يكمّل، منقطع يبدأ من جديد
  return {due:true, day:streak, amount:DAILY_REWARDS[streak-1]};
}
// FIX — الإصلاح الجوهري: كانت هذي الدالة محلية بالكامل (localStorage + حفظ مؤجَّل ٨٠٠ميلي ثانية بلا أي
// تحقق أو ضمان فعلي) — هذا كان السبب الحقيقي وراء "استُلمت لكن الذهب ما زاد": لو فشل الحفظ المؤجَّل لأي
// سبب (انقطاع نت، إغلاق التطبيق، إلخ)، الذهب المحلي يُعرض لحظياً لكن يضيع فعلياً بأول تحميل قادم يسحب من
// فايرستور. الآن تمر حصراً عبر السيرفر — هو من يحدد اليوم والمبلغ الصحيحين فعلياً، ويضيف الذهب زيادة ذرية
// حقيقية مضمونة قبل أي تحديث محلي أو رسالة نجاح للمستخدم.
async function claimDaily(sc){ // FIX
  const btn=$('#dailyClaim'); if(btn){btn.disabled=true;btn.textContent='...';} // FIX
  try{ // FIX
    const payload=await withIdToken({}); // FIX
    if(!payload.idToken){ toast2('يلزم تسجيل الدخول لاستلام المكافأة اليومية'); if(btn){btn.disabled=false;btn.textContent='استلم';} return; } // FIX
    const res=await fetch('https://'+GAME_SRV+'/claim-daily',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}); // FIX
    const data=await res.json().catch(()=>({ok:false})); // FIX
    if(data.ok){ // FIX
      localStorage.setItem('wb-daily-last',todayKey()); // FIX — تقريب محلي فوري بتاريخ الجهاز؛ القيمة السيرفرية الدقيقة (بتوقيت السعودية) تصل لاحقاً تلقائياً عند أي مزامنة CLOUD_KEYS قادمة
      localStorage.setItem('wb-daily-streak',String(data.day)); // FIX
      ST.set('gold',ST.n('gold')+data.amount); // FIX — فقط بعد تأكيد السيرفر الفعلي
      if(sc)sc.classList.add('hidden'); // FIX
      toast2(`+${toH(data.amount)} ذهب مكافأة اليوم ${toH(data.day)}`); // FIX
      refreshHome(); // FIX
    }else if(data.error==='already-claimed-today'){ // FIX
      toast2('استلمتها اليوم بالفعل'); if(sc)sc.classList.add('hidden'); // FIX
    }else{ // FIX
      toast2('تعذّر الاستلام — حاول مرة ثانية'); // FIX
    } // FIX
  }catch(e){ toast2('تعذّر الاتصال بالسيرفر'); } // FIX
  finally{ if(btn){btn.disabled=false;btn.textContent='استلم';} } // FIX
} // FIX
// نافذة اختيار: مكافأة يومية أو إعلان مقابل ذهب
// V381: one 15-minute clock for all rewarded-ad entry points.
function showRewardChoice(){
  let sc=$('#rewardScr');
  if(!sc){
    sc=document.createElement('div');sc.id='rewardScr';sc.className='screen';
    sc.innerHTML=`<div style="position:absolute;inset:0;background:rgba(12,10,6,.6);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;z-index:60;padding:22px">
      <div style="position:relative;width:100%;max-width:340px;background:#fdf9f0;border-radius:30px;padding:22px 18px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)">
        <button id="rewardX" style="position:absolute;top:14px;left:14px;width:34px;height:34px;border-radius:999px;border:0;background:#f0e3cc;color:#5e2f0e;cursor:pointer;font-size:14px;font-weight:800">✕</button>
        <div style="font-family:var(--fh);font-size:24px;color:#5e2f0e">اكسب ذهباً</div>
        <div style="display:flex;flex-direction:column;gap:12px;margin-top:18px">
          <button id="rwDaily" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.1);cursor:pointer;text-align:right">
            <span style="width:46px;height:46px;border-radius:999px;background:linear-gradient(#e2925c,#d67f48);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none">🎁</span>
            <span style="flex:1"><b style="display:block;font-size:15px;color:#201e1d">مكافأة الدخول اليومي</b><span id="rwDailySub" style="font-size:11.5px;color:#8a6a4a;font-weight:700"></span></span>
          </button>
          <button id="rwAd" style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;border:0;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.1);cursor:pointer;text-align:right">
            <span style="width:46px;height:46px;border-radius:999px;background:linear-gradient(#8a9b6c,#7a8a5e);display:flex;align-items:center;justify-content:center;font-size:22px;flex:none">🎬</span>
            <span class="uiAdCopy"><b id="rwAdSub" style="display:block;font-size:14px;color:#201e1d">إعلان المكافأة</b><span class="uiAdAvailability"><small id="rwAdStatus"></small><span id="rwAdCountdown" class="uiAdCountdown" dir="ltr" hidden></span></span></span>
          </button>
        </div>
      </div></div>`;
    $('#frame').appendChild(sc);
    $('#rewardX').onclick=()=>{window.MajabeedRewardedAd?.cancelPending();sc.classList.add('hidden');};
    $('#rwDaily').onclick=()=>{ sc.classList.add('hidden'); if(!showDailyReward())toast2('استلمتها اليوم — رجعلك بكرة 🎁'); };
    $('#rwAd').onclick=watchAdForGold;
  }
  const due=checkDaily().due;
  $('#rwDailySub').textContent=due?'جاهزة — اضغط للاستلام':'استلمتها اليوم';
  renderAdRewardBtn();
  sc.classList.remove('hidden');
}
// نافذة المكافأة اليومية
function showDailyReward(){
  const info=checkDaily();
  if(!info.due)return false;
  let sc=$('#dailyScr');
  if(!sc){
    sc=document.createElement('div');sc.id='dailyScr';sc.className='screen';
    sc.innerHTML=`<div style="position:absolute;inset:0;background:rgba(12,10,6,.6);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;z-index:60;padding:22px">
      <div style="position:relative;background:#fdf9f0;border-radius:30px;padding:24px 18px 20px;width:100%;max-width:360px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)">
        <button id="dailyX" style="position:absolute;top:14px;left:14px;width:34px;height:34px;border-radius:999px;border:0;background:#f0e3cc;color:#5e2f0e;cursor:pointer;font-size:14px;font-weight:800">✕</button>
        <div style="font-family:var(--fh);font-size:27px;color:#5e2f0e">مكافأة الدخول اليومي</div>
        <div id="dailySub" style="font-size:12.5px;font-weight:700;color:#8a6a4a;margin-top:2px">استمر بالدخول كل يوم لتزيد مكافأتك</div>
        <div id="dailyGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-top:18px"></div>
        <button id="dailyClaim" style="width:100%;height:54px;margin-top:20px;border:0;border-radius:999px;background:linear-gradient(#e2925c,#d67f48);color:#fff7ef;font-family:var(--fh);font-size:19px;cursor:pointer;box-shadow:0 5px 0 #5e2f0e">استلم مكافأتك</button>
      </div></div>`;
    $('#frame').appendChild(sc);
    $('#dailyX').onclick=()=>sc.classList.add('hidden');
  }
  sc.classList.remove('hidden');
  const grid=$('#dailyGrid');grid.innerHTML='';
  for(let i=1;i<=7;i++){
    const done=i<info.day, active=i===info.day;
    const cell=document.createElement('div');
    cell.style.cssText=`position:relative;border-radius:16px;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;background:${active?'linear-gradient(#e2925c,#d67f48)':done?'#e4e9d3':'#fff'};${active?'transform:scale(1.06);box-shadow:0 4px 14px rgba(214,127,72,.45)':'box-shadow:0 2px 6px rgba(0,0,0,.08)'}`;
    cell.innerHTML=`${i===7?'<span style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:14px">👑</span>':''}
      <div style="font-size:10px;font-weight:800;color:${active?'#fff7ef':done?'#5e6b40':'#8a6a4a'}">يوم ${toH(i)}</div>
      <div style="width:26px;height:26px;border-radius:999px;background:${active?'#fff7ef':'radial-gradient(circle at 35% 30%,#ffe08a,#f6c14d 45%,#c77b1e)'};box-shadow:inset 0 -2px 3px rgba(122,55,10,.35);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#7a4c07">${done?'✓':uiGoldCoin()}</div>
      <div style="font-size:11px;font-weight:800;color:${active?'#fff7ef':done?'#5e6b40':'#201e1d'}">${toH(DAILY_REWARDS[i-1])}</div>`;
    grid.appendChild(cell);
  }
  $('#dailySub').textContent=`اليوم ${toH(info.day)} — لك ${toH(info.amount)} عملة`;
  $('#dailyClaim').onclick=()=>claimDaily(sc); // FIX — لا نمرر day/amount بعد الآن؛ السيرفر يحددهما فعلياً ويؤكد النجاح قبل أي إغلاق/توست
  return true;
}

function goHome(){ window.MajabeedFriendlyVoice?.disconnect(); clearInterval(LB_COUNTDOWN_TIMER); refreshHome(); show('home'); mountNav('home','home'); try{inbListen()}catch(e){} try{updateDmBadge()}catch(e){} }
function toast2(t){ try{toast(t)}catch(e){alert(t)} }
$('#hRules').onclick=()=>{SFX.tick();if(window.MajabeedTutorial)return window.MajabeedTutorial.open();$('#rules').classList.remove('hidden')};
$('#rulesX').onclick=$('#rulesOk').onclick=()=>$('#rules').classList.add('hidden');
// REMOVED — $('#hSession') (جلسة كاملة) حُذف مع كامل عائلة session بالعميل
$('#tiersBack').onclick=()=>goHome();
$('#shopBack').onclick=()=>goHome();
$('#lboardBack').onclick=()=>goHome();
document.querySelectorAll('.lbTab').forEach(b=>b.onclick=()=>openBoard(b.dataset.lbp)); // v378 — تبديل تبويبي الأسبوعي والشهري
// تبويبات المتجر
// ربط نقر .shopTab محذوف — شريط التبويبات نفسه اتحذف من الـHTML
$('#hGroup').onclick=()=>{ // FIX — تحقق الذهب قبل الدخول للوبي أصلاً (كان يدخل بحرّية ويُرفض لاحقاً لحظة الضغط على "ابدأ" فقط)
  if(!FB.user){toast2('سجّل الدخول لإنشاء الجلسة');return;} // The lobby quotes the server's frozen session price before Start.
  UIFriendlyDuel.choose(()=>{SFX.tick();history.replaceState(null,'',location.pathname);ONL.pendingTier=null;ONL.pendingMode=null;if(enterOnline())window.UITableHUD?.chooseFour();});
};

/* ---- QUICK-MATCH: بحث حقيقي تدفع تحديثاته أحداث WebSocket فقط ---- */
const TIER_ENTRY={generation:0,busy:false,admission:null};
let MATCH={on:false,iv:null};
var QUICK_SEARCH={ws:null,wanted:false,tier:null,counts:null,seats:[],you:null,assigned:false,error:'',generation:0,joinIntent:0,allowBots:false,botSupported:false,botConfirmed:false,botDeadline:0,botTimer:null,botDisplayTimer:null,botPending:null,botError:'',botAssigned:false,botGroupSupported:false,botGroupToken:null,botHumanCount:0};
function quickEntryAllowed(tier){
  const admission=TIER_ENTRY.admission;
  return !!admission&&admission.uid===FB.user?.uid&&admission.tier===tier&&admission.mode==='team'&&admission.generation===TIER_ENTRY.generation;
}
function quickCounts(){
  document.querySelectorAll('#uiQuickTotal,[data-quick-tier]').forEach(el=>el.remove());
}
// v346: display-only net value; fees and awards remain server-authoritative.
function tierNetLabel(fee,win){
  const net=Number(win)-Number(fee);
  return (net>0?'+':'')+toH(net);
}
function quickBotCountdown(){
  const q=QUICK_SEARCH;
  clearTimeout(q.botDisplayTimer);q.botDisplayTimer=null;
  const box=document.getElementById('uiQuickBotCountdown');
  if(!box)return;
  const visible=MATCH.on&&!!q.tier&&!q.assigned&&q.allowBots&&q.botSupported&&q.botConfirmed&&!!q.botDeadline&&!q.botError&&!document.hidden&&q.ws?.readyState===1;
  box.classList.toggle('hidden',!visible);
  if(!visible)return;
  const remaining=Math.max(0,q.botDeadline-Date.now());
  const seconds=Math.ceil(remaining/1000);
  document.getElementById('uiQuickBotTime').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
  document.getElementById('uiQuickBotTimeLabel').textContent=q.botPending?'جارٍ تجهيز الطاولة':remaining>0?(q.botGroupSupported?'طلب الإكمال خلال':'الكمبيوتر متاح خلال'):'بانتظار تأكيد الطاولة';
  // Local paint only: no network request, no game state and no server alarm.
  if(remaining>0&&!q.botPending)q.botDisplayTimer=setTimeout(quickBotCountdown,Math.min(1000,remaining));
}
function quickBotStop(){
  clearTimeout(QUICK_SEARCH.botTimer);QUICK_SEARCH.botTimer=null;
  clearTimeout(QUICK_SEARCH.botDisplayTimer);QUICK_SEARCH.botDisplayTimer=null;
  document.getElementById('uiQuickBotCountdown')?.classList.add('hidden');
}
function quickBotPlan(){
  quickBotStop();
  const q=QUICK_SEARCH;
  if(!MATCH.on||!q.tier||q.assigned||!q.allowBots||!q.botSupported||!q.botConfirmed||!q.botDeadline||q.botPending||q.botError||document.hidden||q.ws?.readyState!==1)return;
  quickBotCountdown();
  const ws=q.ws,generation=q.generation;
  q.botTimer=setTimeout(()=>{
    q.botTimer=null;
    if(ws!==q.ws||generation!==q.generation||!MATCH.on||!q.allowBots||!q.botConfirmed||q.assigned||document.hidden)return;
    q.botPending=crypto.randomUUID();
    try{ws.send(JSON.stringify({type:'quick-bot-request',requestId:q.botPending,botGroupToken:q.botGroupToken}));}
    catch(_){q.botPending=null;q.botError='تعذّر طلب مباراة الكمبيوتر؛ أعد المحاولة';}
    renderMatch();
  },Math.max(0,q.botDeadline-Date.now()));
}
function quickBotToggle(enabled){
  const q=QUICK_SEARCH;if(q.assigned)return;
  const wasEnabled=q.allowBots;
  q.allowBots=enabled===true;q.botError='';
  if(q.allowBots&&(!wasEnabled||!q.botGroupToken))q.botGroupToken=crypto.randomUUID();
  if(!q.allowBots)q.botGroupToken=null;
  if(!q.allowBots){quickBotStop();q.botPending=null;q.botConfirmed=false;}
  if(q.ws?.readyState===1&&q.tier){
    try{q.ws.send(JSON.stringify({type:'quick-bots',enabled:q.allowBots,botGroupToken:q.botGroupToken,visible:!document.hidden}));}
    catch(_){q.botConfirmed=false;q.botError='تعذّر حفظ خيار الكمبيوتر؛ أعد المحاولة';}
  }
  quickBotPlan();renderMatch();
}
// v353: a visibility event updates eligibility; no heartbeat or extra timer.
function quickBotPresence(){
  const q=QUICK_SEARCH;
  if(!q.tier||!q.botGroupSupported||!q.botGroupToken||q.ws?.readyState!==1)return;
  try{q.ws.send(JSON.stringify({type:'quick-bot-presence',visible:!document.hidden,botGroupToken:q.botGroupToken}));}catch(_){}
}
function quickClose(){
  quickBotStop();QUICK_SEARCH.botDeadline=0;QUICK_SEARCH.botPending=null;QUICK_SEARCH.botConfirmed=false;QUICK_SEARCH.botSupported=false;QUICK_SEARCH.botGroupSupported=false;QUICK_SEARCH.botGroupToken=null;
  const ws=QUICK_SEARCH.ws;QUICK_SEARCH.ws=null;QUICK_SEARCH.generation++;
  QUICK_SEARCH.counts=null;QUICK_SEARCH.seats=[];
  if(ws){ws.onclose=null;ws.onerror=null;try{ws.close(1000,'leaving queue');}catch(_){}}
  quickCounts();
}
function quickScreen(id,overlay){
  window.MajabeedRanked?.searchCountScreen?.(id,overlay);
  if(!QUICK_SEARCH||overlay)return;
  if(TIER_ENTRY.busy&&!['tiers','match'].includes(id)){TIER_ENTRY.generation++;TIER_ENTRY.busy=false;}
  if(id!=='match'&&MATCH.on&&!QUICK_SEARCH.assigned){TIER_ENTRY.admission=null;MATCH.on=false;QUICK_SEARCH.tier=null;quickClose();}
  QUICK_SEARCH.wanted=(['tiers','match'].includes(id)||id==='home'&&!window.MajabeedRanked?.searchCountScreen)&&!QUICK_SEARCH.assigned;
  if(QUICK_SEARCH.wanted)quickConnect();else quickClose();
}
function quickConnect(){
  if(!QUICK_SEARCH.wanted||document.hidden||QUICK_SEARCH.ws)return;
  const url=onSrvHost()?((location.protocol==='https:'?'wss://':'ws://')+location.host+'/quick-match'):('wss://'+GAME_SRV+'/quick-match');
  let ws;try{ws=new WebSocket(url);}catch(_){QUICK_SEARCH.error='تعذّر الاتصال؛ اضغط إعادة المحاولة';quickCounts();return;}
  QUICK_SEARCH.ws=ws;const generation=++QUICK_SEARCH.generation;
  ws.onopen=()=>{if(QUICK_SEARCH.ws===ws&&QUICK_SEARCH.tier)quickJoin();};
  ws.onmessage=event=>{
    if(QUICK_SEARCH.ws!==ws||generation!==QUICK_SEARCH.generation)return;
    let msg;try{msg=JSON.parse(event.data);}catch(_){return;}
    if(msg.type==='quick-state'){
      const keys=['beginner','amateur','pro','elite','legend'];
      if(!msg.counts||keys.some(k=>!Number.isSafeInteger(msg.counts[k])||msg.counts[k]<0))return;
      QUICK_SEARCH.counts=Object.fromEntries(keys.map(k=>[k,msg.counts[k]]));
      QUICK_SEARCH.seats=Array.isArray(msg.seats)?msg.seats.slice(0,4):[];QUICK_SEARCH.you=msg.you;
      QUICK_SEARCH.botSupported=msg.botFallbackSupported===true;
      QUICK_SEARCH.botGroupSupported=msg.botGroupSupported===true;
      QUICK_SEARCH.botConfirmed=msg.allowBots===true&&msg.tier===QUICK_SEARCH.tier;
      if(msg.tier===QUICK_SEARCH.tier&&Number.isFinite(msg.botWaitMs))QUICK_SEARCH.botDeadline=Date.now()+Math.max(0,msg.botWaitMs);
      quickBotPlan();
      if(msg.tier)QUICK_SEARCH.error='';
      quickCounts();if(MATCH.on)renderMatch();
    }else if(msg.type==='quick-match'){
      if(!MATCH.on||!quickEntryAllowed(QUICK_SEARCH.tier)||QUICK_SEARCH.assigned||(msg.tier!==QUICK_SEARCH.tier&&msg.assignmentResume!==true)||!/^pub-live-(beginner|amateur|pro|elite|legend)-[a-f0-9-]{36}$/.test(msg.room))return;
      if(msg.playerId!==undefined&&!/^p-[A-Za-z0-9_-]{1,60}$/.test(msg.playerId))return;
      const groupAccepted=msg.botGrouped===true&&QUICK_SEARCH.botGroupSupported&&QUICK_SEARCH.botConfirmed&&!!QUICK_SEARCH.botGroupToken&&
        msg.botGroupToken===QUICK_SEARCH.botGroupToken&&Number.isInteger(msg.humanCount)&&msg.humanCount>=1&&msg.humanCount<=3;
      if(msg.assignmentResume!==true&&msg.botFallback===true&&(document.hidden||!QUICK_SEARCH.allowBots||
        (msg.botGrouped===true?!groupAccepted:!QUICK_SEARCH.botPending||msg.requestId!==QUICK_SEARCH.botPending))){
        // User disabled the option or hid the app during setup. Never enter that bot room.
        QUICK_SEARCH.botPending=null;QUICK_SEARCH.botDeadline=0;QUICK_SEARCH.botConfirmed=false;
        QUICK_SEARCH.error='لديك طاولة محجوزة؛ أعد المحاولة للتحقق منها';QUICK_SEARCH.tier=null;quickClose();renderMatch();return;
      }
      if(msg.assignmentResume===true){
        const t=TIERS.find(x=>x.key===msg.tier);
        if(t)ONL.pendingTier={key:t.key,name:'لعب تنافسي — '+t.name,fee:tierVal(t,'teamFee'),win:tierVal(t,'teamWin'),goal:tierVal(t,'goal')};
        ONL.pendingMode='team';toast2('لديك مباراة جارية؛ نعيدك إلى مقعدك');
      }
      if(msg.playerId)ONL.assignmentPid={room:msg.room,pid:msg.playerId};
      QUICK_SEARCH.botAssigned=msg.botFallback===true;
      QUICK_SEARCH.botHumanCount=QUICK_SEARCH.botAssigned?(groupAccepted?msg.humanCount:1):0;
      QUICK_SEARCH.assigned=true;QUICK_SEARCH.tier=null;quickClose();
      const params=new URLSearchParams();params.set('room',msg.room);
      history.replaceState(null,'',location.pathname+'?'+params.toString());
      if(enterOnline()===false){MATCH.on=false;QUICK_SEARCH.assigned=false;return;}show('match');renderMatch();
    }else if(msg.type==='quick-bot-wait'){
      if(msg.requestId!==QUICK_SEARCH.botPending)return;
      QUICK_SEARCH.botPending=null;
      if(Number.isFinite(msg.remainingMs))QUICK_SEARCH.botDeadline=Date.now()+Math.max(1,msg.remainingMs);
      quickBotPlan();if(MATCH.on)renderMatch();
    }else if(msg.type==='quick-bot-error'){
      if(msg.requestId!==QUICK_SEARCH.botPending)return;
      QUICK_SEARCH.botPending=null;QUICK_SEARCH.botError=String(msg.error||'تعذّر تجهيز مباراة الكمبيوتر');
      quickBotStop();if(MATCH.on)renderMatch();
    }else if(msg.type==='quick-error'){
      QUICK_SEARCH.error=String(msg.error||'تعذّر البحث');QUICK_SEARCH.tier=null;
      quickClose();if(MATCH.on)renderMatch();else toast2(QUICK_SEARCH.error);
    }
  };
  const disconnected=()=>{
    if(QUICK_SEARCH.ws!==ws)return;
    quickClose();QUICK_SEARCH.error='انقطع البحث؛ اضغط إعادة المحاولة';
    if(MATCH.on)renderMatch();
  };
  ws.onclose=disconnected;ws.onerror=disconnected;
}
async function quickJoin(){
  const ws=QUICK_SEARCH.ws,tier=QUICK_SEARCH.tier,generation=QUICK_SEARCH.generation,joinIntent=++QUICK_SEARCH.joinIntent,uid=FB.user?.uid;
  if(!ws||ws.readyState!==1||!tier||!MATCH.on||!quickEntryAllowed(tier))return;
  let pid=localStorage.getItem('wb-player-id')||sessionStorage.getItem('wb-player-id');
  if(!pid){pid='p-'+crypto.randomUUID();localStorage.setItem('wb-player-id',pid);}
  const msg=await withIdToken({type:'quick-join',tier,playerId:pid,
    name:localStorage.getItem('wb-name')||'لاعب',avatar:myAvatar()});
  if(ws!==QUICK_SEARCH.ws||generation!==QUICK_SEARCH.generation||joinIntent!==QUICK_SEARCH.joinIntent||tier!==QUICK_SEARCH.tier||!MATCH.on||!quickEntryAllowed(tier)||QUICK_SEARCH.assigned||FB.user?.uid!==uid)return;
  if(!msg.idToken){QUICK_SEARCH.error='سجّل الدخول للبحث عن مباراة';QUICK_SEARCH.tier=null;renderMatch();return;}
  if(QUICK_SEARCH.allowBots&&!QUICK_SEARCH.botGroupToken)QUICK_SEARCH.botGroupToken=crypto.randomUUID();
  msg.allowBots=QUICK_SEARCH.allowBots;
  msg.assignmentVersion=1;msg.botGroupVersion=1;msg.botGroupToken=QUICK_SEARCH.botGroupToken;msg.visible=!document.hidden;
  try{ws.send(JSON.stringify(msg));}catch(_){QUICK_SEARCH.error='تعذّر إرسال البحث';quickClose();renderMatch();}
}
function cancelQuickMatch(changeTier){
  TIER_ENTRY.generation++;TIER_ENTRY.busy=false;TIER_ENTRY.admission=null;
  const assigned=QUICK_SEARCH.assigned;
  MATCH.on=false;QUICK_SEARCH.tier=null;QUICK_SEARCH.wanted=false;quickClose();
  if(assigned&&ONL.active)leaveOnline();
  QUICK_SEARCH.assigned=false;QUICK_SEARCH.botAssigned=false;QUICK_SEARCH.botError='';QUICK_SEARCH.error='';
  if(changeTier)openTiers('online-team');else goHome();
}
$('#hOnl').onclick=()=>{SFX.tick();openTiers('online-team')};
$('#mBack').onclick=$('#mCancel').onclick=()=>cancelQuickMatch(false);
$('#uiQuickChangeTier').onclick=()=>cancelQuickMatch(true);
$('#uiQuickAllowBots').onchange=e=>quickBotToggle(e.target.checked);
$('#uiQuickRetry').onclick=()=>{
  if(QUICK_SEARCH.botError&&QUICK_SEARCH.tier&&QUICK_SEARCH.ws?.readyState===1){QUICK_SEARCH.botError='';quickBotPlan();renderMatch();return;}
  if(QUICK_SEARCH.assigned){cancelQuickMatch(true);return;}
  if(ONL.pendingTier){
    const tier=ONL.pendingTier.key;
    MATCH.on=false;QUICK_SEARCH.tier=null;quickClose();
    if(quickEntryAllowed(tier))enterMatch(tier,'team');
    else openTiers('online-team');
  }
};
window.addEventListener('online',()=>{if(QUICK_SEARCH.wanted)quickConnect();});
window.addEventListener('offline',()=>{if(QUICK_SEARCH.wanted){quickClose();QUICK_SEARCH.error='انقطع الاتصال؛ سيُستأنف البحث عند رجوع الشبكة';if(MATCH.on)renderMatch();}});
window.addEventListener('pagehide',()=>quickClose());
window.addEventListener('pageshow',()=>{if(QUICK_SEARCH.wanted)quickConnect();});
document.addEventListener('visibilitychange',()=>{quickBotPresence();if(document.hidden)quickBotStop();else if(QUICK_SEARCH.wanted){quickConnect();quickBotPlan();}});
function enterMatch(tierKey,mode){
  if(MATCH.on||QUICK_SEARCH.assigned||ONL.active||!quickEntryAllowed(tierKey))return;
  if(mode!=='team'){toast2('اللعب التنافسي متاح جماعي 2×2');return;}
  if(!['beginner','amateur','pro','elite','legend'].includes(tierKey))return;
  quickBotStop();QUICK_SEARCH.botPending=null;QUICK_SEARCH.botDeadline=0;QUICK_SEARCH.botConfirmed=false;QUICK_SEARCH.botError='';QUICK_SEARCH.botAssigned=false;QUICK_SEARCH.allowBots=false;QUICK_SEARCH.botGroupToken=null;QUICK_SEARCH.botHumanCount=0;
  MATCH.on=true;QUICK_SEARCH.assigned=false;QUICK_SEARCH.error='';QUICK_SEARCH.seats=[];QUICK_SEARCH.tier=tierKey;
  show('match');
  if(QUICK_SEARCH.ws&&QUICK_SEARCH.ws.readyState===1)quickJoin();
  renderMatch();
}
function renderMatch(){
  if(!MATCH.on)return;
  if(QUICK_SEARCH.assigned&&(ONL.status==='playing'||ONL.status==='over')){
    MATCH.on=false;QUICK_SEARCH.assigned=false;applyEquippedTheme();show('onl');renderOnl();return;
  }
  const tb=$('#mTierBadge'),tier=ONL.pendingTier;
  if(tier){
    const visual=TIERS.find(t=>t.key===tier.key);
    tb.classList.remove('hidden');
    tb.innerHTML='<div class="uiMatchTierHeading">'+(visual?'<img src="ui-art/tier-crest-'+visual.key+'-v349.svg" width="40" height="40" alt="" aria-hidden="true">':'')+'<b>'+esc(visual?.name||tier.name)+'</b></div><div class="uiMatchMoney"><span>الدخول <strong><bdi dir="ltr">'+toH(tier.fee)+'</bdi></strong> ذهب</span><span>صافي الفوز <strong><bdi dir="ltr">'+tierNetLabel(tier.fee,tier.win)+'</bdi></strong> ذهب</span></div>';
  }else tb.classList.add('hidden');
  const assigned=QUICK_SEARCH.assigned;
  const lb=ONL.lobby||{};
  const seats=assigned?(ONL.seats||[]).map(pid=>({pid,name:(lb.names||{})[pid]||'لاعب',avatar:(lb.avatars||{})[pid]})):QUICK_SEARCH.seats;
  const you=assigned?ONL.you:QUICK_SEARCH.you;
  $('#mGrid').innerHTML=Array.from({length:4},(_,i)=>{
    const p=seats[i];
    if(!p)return '<div class="mSlot empty"><div class="mAva">···</div><div class="mNm">بانتظار لاعب</div></div>';
    const me=p.pid===you,bot=String(p.pid).startsWith('bot-');
    return '<div class="mSlot'+(me?' me':'')+'"><div class="mAva">'+avatarHTML(me?myAvatar():p.avatar,40)+'</div><div class="mNm">'+(me?'أنت':esc(p.name||'لاعب'))+'</div><div class="mTag">'+(bot?'بوت':'جاهز للعب')+'</div></div>';
  }).join('');
  const closed=assigned&&ONL.status==='closed';
  $('#mTitle').textContent=closed?'تعذّر اكتمال دخول الطاولة':QUICK_SEARCH.error||(assigned?(QUICK_SEARCH.botAssigned?'نجهّز مباراة الكمبيوتر':'اكتمل العدد، نجهّز المباراة'):QUICK_SEARCH.botPending?'نجهّز طاولتك مع الكمبيوتر':'جارٍ البحث عن منافسين');
  $('#mSub').textContent=QUICK_SEARCH.botAssigned?'لاعبون: '+toH(QUICK_SEARCH.botHumanCount)+' · كمبيوتر: '+toH(4-QUICK_SEARCH.botHumanCount)+' · جماعي 2×2':'تبدأ المباراة عند اكتمال 4 لاعبين';
  const botInput=$('#uiQuickAllowBots');botInput.checked=QUICK_SEARCH.allowBots;botInput.disabled=assigned;
  document.querySelectorAll('.uiQuickBotLabel small').forEach(el=>{el.textContent=QUICK_SEARCH.botGroupSupported?'بعد دقيقتين أو مع مجموعة جاهزة':'اختياري بعد دقيقتين من البحث';});
  quickBotCountdown();
  const botNote=$('#uiQuickBotNote');
  botNote.textContent=QUICK_SEARCH.botError||(assigned?'تم اختيار الطاولة. يمكنك إلغاء الدخول.':
    !QUICK_SEARCH.botSupported?'نتحقق من إتاحة الخيار. البحث مستمر.':
    !QUICK_SEARCH.allowBots?'البحث عن لاعبين حقيقيين فقط.':
    !QUICK_SEARCH.botConfirmed?'جارٍ تفعيل الخيار…':
    QUICK_SEARCH.botPending?'جارٍ التجهيز. أوقف الخيار لإلغاء دخول الكمبيوتر.':
    QUICK_SEARCH.botGroupSupported?'نجمع المفعّلين عند انتهاء مهلة أحدهم، ويكمل الكمبيوتر المقاعد. نفس الرسوم والمكافآت.':
    'إذا لم يكتمل العدد: مباراة مع 3 كمبيوتر، بنفس الرسوم والمكافآت.');
  $('#uiMatchCount').textContent=toH(Math.min(seats.length,4))+' / '+toH(4)+' لاعبين';
  document.querySelectorAll('#uiMatchSteps i').forEach((step,i)=>step.classList.toggle('ready',i<seats.length));
  $('#uiQuickRetry').classList.toggle('hidden',!QUICK_SEARCH.error&&!QUICK_SEARCH.botError&&!closed);
}


/* ================= الترحيب والدخول ================= */
// ملاحظة: bindTap يُعرّف لاحقاً في نفس السكربت؛ نربط هنا بربط بسيط مؤقت،
// ثم يُعاد ربطه بقوة (click+touch) بعد تعريف bindTap.
$('#wLogin').onclick=()=>show('login');
$('#lgBack').onclick=()=>show('welcome');
window._rebindWelcome=()=>{ try{
  bindTap('wLogin',()=>show('login'));
  bindTap('lgBack',()=>show('welcome'));
}catch(e){ window.wbLog&&window.wbLog('rebind welcome: '+e.message); } };

async function uiWaitForProfileSave(){
  let timer;
  try{return await Promise.race([fbSaveProfile(true),new Promise(resolve=>{timer=setTimeout(()=>resolve(false),8000);})]);}
  finally{clearTimeout(timer);}
}
async function uiReadPlayerProfile(uid){
  let timer;
  try{return await Promise.race([
    FB.db.collection('players').doc(uid).get({source:'server'}),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('profile-timeout')),8000);})
  ]);}finally{clearTimeout(timer);}
}
function uiProfileLoadFailed(user){
  if(FB.user?.uid!==user.uid||document.getElementById('uiProfileRetry'))return;
  const box=document.createElement('div');box.id='uiProfileRetry';box.className='uiProfileRetry';
  box.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="profileRetryTitle"><h2 id="profileRetryTitle">تعذّر تحميل حسابك</h2><p>تحقّق من الاتصال وأعد المحاولة لاستعادة صورتك وبياناتك المحفوظة.</p><button type="button" data-profile-retry>إعادة المحاولة</button><button type="button" data-profile-signout>تسجيل الخروج</button></section>';
  const retry=box.querySelector('[data-profile-retry]'),out=box.querySelector('[data-profile-signout]');
  retry.onclick=async()=>{if(FB.user?.uid!==user.uid)return;retry.disabled=true;retry.textContent='جارٍ تحميل حسابك…';try{await afterAuth(user);}finally{retry.disabled=false;retry.textContent='إعادة المحاولة';}};
  out.onclick=async()=>{if(FB.user?.uid!==user.uid)return;out.disabled=true;try{await FB.auth.signOut();box.remove();}catch(_){toast2('تعذّر تسجيل الخروج');out.disabled=false;}};
  document.body.appendChild(box);retry.focus();
}

// بعد نجاح أي تسجيل دخول: حمّل بيانات اللاعب من السحابة ثم ادخل الرئيسية
async function afterAuth(user,isNewAccount=false){
  window.MajabeedBoot?.set('account');
  if(UI_COST.uid!==user.uid)uiCostReset(user.uid);
  FB.user=user;
  // Mark proven creation before a concurrent restored-auth profile load can
  // expose Play. Missing profiles, zero games and new devices never opt in.
  if(isNewAccount===true&&FB.auth?.currentUser?.uid===user.uid){
    window.MajabeedTutorial?.markNewAccount(user.uid);
  }
  window.VipClient?.refresh().catch(()=>{});
  uiHomeWalletAccount(user.uid);
  if(typeof uiThemeSetAccount==='function')uiThemeSetAccount(user.uid);
  window.MajabeedJokers?.account(user.uid);window.MajabeedJokers?.sync(true);
  // اسم مبدئي من البريد أو حساب Google
  let nm=localStorage.getItem('wb-name');
  if(!nm){ nm=(user.displayName||(user.email||'لاعب').split('@')[0]).slice(0,14); localStorage.setItem('wb-name',nm); }
  // حمّل من Firestore (يغلب المحفوظ سحابياً على المحلي)
  const authRoomGeneration=ONL.generation,authEntrySerial=UI_FRIENDLY_ENTRY.serial;
  const cloud=await fbLoadProfile(user.uid);
  window.MajabeedBoot?.set('ready');
  if(FB.user?.uid!==user.uid)return;
  if(cloud===undefined){uiProfileLoadFailed(user);return;}
  document.getElementById('uiProfileRetry')?.remove();
  if(cloud&&cloud.banned){
    toast2(cloud.banReason?('هذا الحساب محظور: '+cloud.banReason):'هذا الحساب محظور — تواصل مع الدعم'); // NEW CODE — يعرض سبب الحظر المحدَّد لو أدخله الأدمن
    await FB.auth.signOut();
    FB.user=null;
    show('welcome');
    return;
  }
  if(!cloud){ // حساب جديد
    // FIX — حُذف "الرصيد الوهمي 500": كان عرضاً محلياً بحتاً لا وجود له بقاعدة البيانات، فأول عملية سيرفرية
    // (المكافأة اليومية) كانت تكشف الرصيد الحقيقي (صفر) وتبخّر الـ500 أمام اللاعب. المنحة صارت حقيقية أدناه.
    localStorage.setItem('wb-welcomed','1');
    if(!localStorage.getItem('wb-avatar'))localStorage.setItem('wb-avatar',randomNewAvatar()); // Preserve the avatar chosen during account creation.
    fbSaveProfile();
  } else if(isOldStyleAvatar(cloud.avatar)){ // NEW CODE — الترحيل الإجباري: حساب موجود بأفاتار من المجموعة القديمة (إيموجي أو بلا أفاتار) — لا يشمل شارات AV_PRO المدفوعة
    localStorage.setItem('wb-avatar',randomNewAvatar()); // NEW CODE
    fbSaveProfile(); // NEW CODE — يُحفَظ بفايرستور فوراً، يصير رسمياً من الآن
  } else if(cloud.name_lc===undefined){ // NEW CODE — ترحيل مشابه: أي حساب موجود قبل إضافة بحث الأصدقاء بالاسم يُحفَظ فوراً عند أول دخول بعد التحديث، فيتوفّر للبحث من نفس الجلسة
    fbSaveProfile();
  }
  // v363 — no recurring reads: refresh cosmetic entitlements once after this profile load.
  if(typeof uiThemeSync==='function'){if(cloud)uiThemeSync(true);else fbSaveProfile(true).then(()=>uiThemeSync(true));}
  // NEW CODE — منحة الترحيب (300 ذهب، سيرفرية، مرة واحدة بالعمر): تُطلب بكل دخول والسيرفر يحسم؛
  // لا ننتظرها — لو مُنحت فعلاً يتحدّث الرصيد ويظهر احتفال بسيط
  (async()=>{ try{
    const idt=await user.getIdToken(); // NEW CODE
    const r=await fetch('https://'+GAME_SRV+'/claim-welcome',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:idt})}).then(x=>x.json()); // NEW CODE
    if(r&&r.ok&&r.granted>0){ localStorage.setItem('wb-gold',String(r.gold)); try{refreshHome()}catch(_){ } toast2('🎁 هدية ترحيبية: '+r.granted+' قطعة ذهبية!'); } // NEW CODE
  }catch(e){ console.log('[TRACE] claim-welcome:',e&&e.message); } })(); // NEW CODE
  if(ONL.active||MATCH.on||window.MajabeedEntryGate?.busy||ONL.generation!==authRoomGeneration||UI_FRIENDLY_ENTRY.serial!==authEntrySerial)return; // A late auth response cannot navigate over a game or a pending ad.
  if(document.hidden){uiClearRoomRoute();UI_SESSION_RETURN_HOME=true;return;}
  const linkedRoom=uiFreshLinkedRoom(cloud);
  if(linkedRoom&&!uiHomeWalletLeavingRoom(linkedRoom)){
    if(window.MajabeedTutorial?.needsIntro(user.uid)){
      const route=location.search;
      goHome();
      const current=()=>FB.user?.uid===user.uid&&FB.auth?.currentUser?.uid===user.uid&&
        !document.hidden&&!ONL.active&&!MATCH.on&&!window.MajabeedEntryGate?.busy&&
        ONL.generation===authRoomGeneration&&UI_FRIENDLY_ENTRY.serial===authEntrySerial&&
        location.search===route&&!uiHomeWalletLeavingRoom(linkedRoom)&&
        document.getElementById('home')?.classList.contains('hidden')===false;
      window.MajabeedTutorial.open({automatic:true,isCurrent:current,onComplete:()=>{
        if(!current())return;
        ONL.pendingTier=null;ONL.pendingMode=null;enterOnline();
      }});
      return;
    }
    ONL.pendingTier=null;ONL.pendingMode=null;enterOnline();return;
  }
  // Cloud presence describes friends' activity; it never authorizes automatic room entry.
  // إن لم يكن للمستخدم اسم مستخدم بعد (حساب Google جديد مثلاً) → شاشة الإكمال
  if(!localStorage.getItem('wb-username')){
    GC_AV=localStorage.getItem('wb-avatar')||'😎';
    const gcOnPick=e=>{GC_AV=e; $('#gcUploadBtn').innerHTML='📷 أو ارفع صورتك من جهازك';};
    fillAvGrid('gcAvGrid', GC_AV, gcOnPick);
    const gcUpBtn=$('#gcUploadBtn'), gcUpInput=$('#gcUploadInput');
    gcUpBtn.onclick=()=>gcUpInput.click();
    gcUpInput.onchange=async(ev)=>{
      const file=ev.target.files&&ev.target.files[0]; ev.target.value='';
      if(!file||!validateImageFile(file))return;
      const orig=gcUpBtn.innerHTML; gcUpBtn.innerHTML='⏳ جارٍ الرفع...'; gcUpBtn.disabled=true;
      try{
        const blob=await resizeImageToBlob(file,320,0.85);
        const url=await uploadBlobToStorage(blob,user.uid);
        GC_AV=url;
        fillAvGrid('gcAvGrid',null,gcOnPick); // فراغ التحديد بالشبكة، الصورة صارت الاختيار الفعلي
        gcUpBtn.innerHTML='<span style="width:22px;height:22px;border-radius:50%;overflow:hidden;flex:none">'+avatarHTML(url,22)+'</span> صورتك جاهزة ✓';
      }catch(e){ toast2('تعذّر رفع الصورة'); gcUpBtn.innerHTML=orig; }
      finally{ gcUpBtn.disabled=false; }
    };
    const gn=$('#gcName'); if(gn)gn.value=localStorage.getItem('wb-name')||nm;
    show('gcomplete');
    return;
  }
  const n=$('#nameIn'); if(n)n.value=localStorage.getItem('wb-name')||nm;
  recordVisit();
  try{updateDmBadge()}catch(e){}
  goHome();
  try{ startInviteListener(); }catch(e){}
  setTimeout(()=>{try{showDailyReward()}catch(e){}},500);
}

// يبدأ الاستماع لدعوات اللعب الواردة (مرة واحدة)
let _inviteListening=false;
function startInviteListener(){
  if(_inviteListening||!FB.ready||!FB.user||document.hidden)return;
  _inviteListening=true;
  WBMsg.listenInvites(d=>{
    // لا تُظهر دعوة إن كنت داخل طاولة
    if(ONL&&ONL.active)return;
    showFbInvite(d);
  });
  try{ startFriendReqListener(); }catch(e){}
  try{ startFriendsSync(); }catch(e){}
}

// الداعي: أنشئ غرفة، أرسل الدعوة، ادخل اللوبي، وراقب الرد
const INV_WATCHERS=[];
async function fbSendInvite(pid, name, uid){
  if(!uid){ toast2('هذا الصديق يحتاج تحديث — أضِفه من البحث باسم المستخدم'); return; }
  toast2('جارٍ إرسال الدعوة لـ'+name+'...');
  if(!(await ensureFB())){ toast2('تعذّر الاتصال'); return; }
  // أنشئ غرفة خاصة ثابتة للداعي
  const room=(myUsername()||myCode())+'-'+Math.random().toString(36).slice(2,6);
  const ok=await WBMsg.sendInvite(uid, room, 'invite');
  if(!ok){ toast2('تعذّر إرسال الدعوة'); return; }
  toast2('أُرسلت الدعوة إلى '+name+' ✓');
  // راقب رد المدعوّ
  const un=WBMsg.watchInviteReply(uid, status=>{
    if(status==='accepted'){ toast2(name+' قبل الدعوة! 🎉'); }
    else if(status==='declined'){ toast2(name+' اعتذر عن الدعوة'); }
  });
  if(un)INV_WATCHERS.push(un);
  // ادخل اللوبي (شاشة غرف بلا رهان) بنفس الغرفة
  const p=new URLSearchParams(); p.set('room',room);
  history.replaceState(null,'',location.pathname+'?'+p.toString());
  ONL.pendingTier=null; ONL.pendingMode=null;
  enterOnline();
}
function authErr(e){
  const m=(e&&e.code)||'';
  if(m.includes('email-already-in-use'))return 'هذا البريد مسجّل — سجّل الدخول بدل الإنشاء';
  if(m.includes('invalid-email'))return 'البريد غير صحيح';
  if(m.includes('weak-password'))return 'كلمة المرور ضعيفة (٦ أحرف على الأقل)';
  if(m.includes('wrong-password')||m.includes('invalid-credential'))return 'البريد أو كلمة المرور خطأ';
  if(m.includes('user-not-found'))return 'لا يوجد حساب بهذا البريد — أنشئ حساباً';
  if(m.includes('too-many-requests'))return 'محاولات كثيرة — انتظر قليلاً';
  if(m.includes('popup-closed'))return 'أُغلقت نافذة Google قبل الإكمال';
  return 'تعذّر تسجيل الدخول — تحقّق من اتصالك';
}

function isMobileUA(){ return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); }

/* أدوات ربط قوية: تعمل باللمس والنقر، وتُبلغ عن أي خطأ على الشاشة */
function bindTap(id, handler){
  const el=$('#'+id);
  if(!el){ window.wbLog&&window.wbLog('⚠️ زر مفقود: #'+id); return; }
  const run=(ev)=>{
    window.wbLog&&window.wbLog('👆 لمسة: '+id+' ('+(ev?ev.type:'?')+')');
    // منع التكرار: علّم الحدث نفسه؛ pointerup/touchend/click لنفس الضغطة يتشاركون نفس الطابع الزمني تقريباً
    const now=Date.now();
    if(run._t && now-run._t < 500){ window.wbLog&&window.wbLog('   (تكرار، تجاهل)'); return; }
    run._t=now;
    window.wbLog&&window.wbLog('   ▶️ تنفيذ '+id);
    try{
      const out=handler();
      if(out&&typeof out.catch==='function') out.catch(err=>{ window.wbLog&&window.wbLog('❌ '+id+': '+(err&&err.message||err)); });
    }catch(err){ window.wbLog&&window.wbLog('❌ '+id+' (sync): '+(err&&err.message||err)); }
  };
  // click وحده يكفي في كل المتصفحات الحديثة؛ نضيف الباقي كطبقة أمان فقط
  el.addEventListener('click', run);
  el.style.touchAction='manipulation';
  el.style.cursor='pointer';
  el.style.webkitTapHighlightColor='rgba(214,127,72,.4)';
}

// دخول بالبريد
async function doLogin(){
  toast2('جارٍ الدخول...');
  const em=$('#lgEmail').value.trim(), pw=$('#lgPass').value;
  if(!em||!em.includes('@')){toast2('أدخل بريداً صحيحاً');return}
  if(!pw||pw.length<6){toast2('كلمة المرور ٦ أحرف على الأقل');return}
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت وأعد المحاولة');return}
  try{ const r=await FB.auth.signInWithEmailAndPassword(em,pw); await afterAuth(r.user,false); }
  catch(e){ toast2(authErr(e)); }
}
// إنشاء حساب بالبريد
async function doSignup(){
  window.wbLog&&window.wbLog('  1️⃣ doSignup: بداية');
  toast2('جارٍ إنشاء الحساب...');
  window.wbLog&&window.wbLog('  2️⃣ بعد التوست');
  const emEl=$('#lgEmail'), pwEl=$('#lgPass');
  window.wbLog&&window.wbLog('  3️⃣ الحقول: email='+(emEl?'موجود':'مفقود')+' pass='+(pwEl?'موجود':'مفقود'));
  const em=(emEl&&emEl.value||'').trim(), pw=(pwEl&&pwEl.value||'');
  window.wbLog&&window.wbLog('  4️⃣ القيم: em="'+em+'" pw.length='+pw.length);
  if(!em||!em.includes('@')){toast2('أدخل بريداً صحيحاً لإنشاء الحساب');window.wbLog&&window.wbLog('  ⛔ بريد غير صحيح');return}
  if(!pw||pw.length<6){toast2('اختر كلمة مرور ٦ أحرف على الأقل');window.wbLog&&window.wbLog('  ⛔ كلمة مرور قصيرة');return}
  window.wbLog&&window.wbLog('  5️⃣ أستدعي ensureFB...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت وأعد المحاولة');return}
  window.wbLog&&window.wbLog('  6️⃣ أنشئ الحساب على Firebase...');
  try{ const r=await FB.auth.createUserWithEmailAndPassword(em,pw); window.wbLog&&window.wbLog('  ✅ الحساب أُنشئ! أنتقل للرئيسية'); await afterAuth(r.user,true); }
  catch(e){ window.wbLog&&window.wbLog('  ❌ فشل الإنشاء: '+(e&&e.code||e.message||e)); toast2(authErr(e)); }
}
// Apple: obtain a native credential, then sign in to the web Auth used by the game.
// https://github.com/capawesome-team/capacitor-firebase/blob/main/packages/authentication/docs/firebase-js-sdk.md
let _appleSignInBusy=false, _appleHandledUid=null;
async function doApple(){
  if(_appleSignInBusy)return;
  _appleSignInBusy=true;
  _appleHandledUid=null;
  const button=document.getElementById('lgApple');
  const label=button&&button.querySelector('span');
  const oldLabel=label&&label.textContent;
  const oldDisabled=button&&button.disabled;
  const oldBusy=button&&button.getAttribute('aria-busy');
  let phase='prepare';
  if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
  if(label)label.textContent='جارٍ تسجيل الدخول…';
  try{
    const cap=window.Capacitor;
    const plugin=cap&&cap.Plugins&&cap.Plugins.FirebaseAuthentication;
    if(!cap||!cap.getPlatform||cap.getPlatform()!=='ios'||!plugin||
       typeof plugin.signInWithApple!=='function'||
       (cap.isPluginAvailable&&!cap.isPluginAvailable('FirebaseAuthentication'))){
      toast2('الدخول بحساب Apple غير متاح في هذا الإصدار؛ حدّث التطبيق');return;
    }
    if(!(await ensureFB())){toast2('تعذّر الاتصال بخدمة الدخول؛ تحقق من اتصالك وأعد المحاولة');return;}
    await FB.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    phase='apple';
    const result=await plugin.signInWithApple({skipNativeAuth:true});
    const nativeCredential=result&&result.credential;
    if(!nativeCredential||typeof nativeCredential.idToken!=='string'||!nativeCredential.idToken||
       typeof nativeCredential.nonce!=='string'||!nativeCredential.nonce){
      const error=new Error('Incomplete Apple credential');error.code='apple/missing-credential';throw error;
    }
    phase='firebase';
    const credential=new firebase.auth.OAuthProvider('apple.com').credential({
      idToken:nativeCredential.idToken,rawNonce:nativeCredential.nonce
    });
    const signedIn=await FB.auth.signInWithCredential(credential);
    const user=signedIn.user;
    // The Auth observer may fire before OR after this promise. This flow owns afterAuth.
    _appleHandledUid=user.uid;
    const appleName=result.user&&typeof result.user.displayName==='string'?result.user.displayName.trim():'';
    if(appleName&&!user.displayName){
      try{await user.updateProfile({displayName:appleName});}
      catch(_){console.warn('[Apple sign-in] profile name could not be saved');}
    }
    // Apple's relay address is private contact information, not a player nickname.
    if(!localStorage.getItem('wb-name'))localStorage.setItem('wb-name',user.displayName||appleName||'لاعب');
    phase='profile';
    await afterAuth(user,signedIn.additionalUserInfo?.isNewUser===true);
    if(FB.auth.currentUser&&FB.auth.currentUser.uid===user.uid)toast2('تم الدخول بنجاح ✓');
  }catch(e){
    const rawCode=String(e&&e.code||'');
    const code=/^[a-z0-9/_-]{1,80}$/i.test(rawCode)?rawCode.toLowerCase().replace(/^auth\//,''):'unknown';
    const message=String(e&&e.message||'');
    if(phase==='apple'&&(code==='1001'||/cancel|popup-closed-by-user/.test(code)||
       /cancel|\b1001\b|إلغاء|ألغيت|أُلغي/i.test(message)))return;
    // Do not log tokens, nonce, email, or raw error objects.
    console.warn('[Apple sign-in]',{phase,code});
    const messages={
      'network-request-failed':'انقطع الاتصال أثناء الدخول؛ تحقق من الشبكة وأعد المحاولة',
      'account-exists-with-different-credential':'هذا البريد مرتبط بحساب سابق؛ ادخل بالطريقة التي استخدمتها أول مرة',
      'credential-already-in-use':'حساب Apple مرتبط بحساب موجود؛ ادخل بالطريقة السابقة',
      'operation-not-allowed':'الدخول بحساب Apple غير متاح حاليًا؛ استخدم طريقة دخول أخرى',
      'invalid-credential':'انتهت صلاحية محاولة الدخول أو تعذّر التحقق منها؛ حاول مرة أخرى',
      'missing-or-invalid-nonce':'تعذّر التحقق من محاولة الدخول؛ أعد المحاولة',
      'apple/missing-credential':'لم تكتمل موافقة Apple؛ أعد المحاولة',
      'user-disabled':'هذا الحساب موقوف؛ تواصل مع الدعم',
      'too-many-requests':'محاولات كثيرة؛ انتظر قليلًا ثم أعد المحاولة'
    };
    toast2(phase==='profile'?'تم تسجيل الدخول، لكن تعذّر تحميل بيانات اللاعب؛ أعد فتح التطبيق':
      messages[code]||'تعذّر الدخول بحساب Apple؛ أعد المحاولة أو استخدم طريقة دخول أخرى');
  }finally{
    _appleSignInBusy=false;
    if(button){
      button.disabled=oldDisabled;
      if(oldBusy===null)button.removeAttribute('aria-busy');else button.setAttribute('aria-busy',oldBusy);
    }
    if(label)label.textContent=oldLabel;
  }
}
let UI_GOOGLE_AUTH_RESULT=null;
async function doGoogle(){
  // FIX — جوجل يمنع OAuth داخل أي WebView مضمّن (سياسة أمنية عامة من يوليو 2023) — signInWithRedirect/Popup
  // الوِبيّة محكوم عليها بالفشل حتماً داخل تطبيق أندرويد الأصلي. الحل الحقيقي (لا مجرد حجب الميزة كالسابق):
  // إضافة Google natively عبر مكوّن @capacitor-firebase/authentication — يفتح نافذة اختيار الحساب الأصلية
  // لأندرويد (تتجاوز قيد الـWebView كلياً لأنها ليست متصفحاً أصلاً)، ثم نأخذ الـidToken الناتج ونُسجّل به دخولاً
  // بنفس Firebase JS SDK الوِبي (FB.auth) اللي تعتمد عليه بقية الكود — بلا أي تغيير على أي منطق آخر بالتطبيق.
  // ملاحظة أساسية (نفس درس AdMob بالضبط): يُحمَّل هذا المكوّن كملف dist/plugin.js عبر <script> عادي بـandroid/app/src/main/assets/public/index.html
  // (استيراد ES module يفشل صامتاً بمشاريع Capacitor غير المُجمَّعة bundled) — والوصول له عبر Capacitor.Plugins.FirebaseAuthentication.
  const isNative=window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform();
  if(isNative){
    // FIX — تخلّينا نهائياً عن نافذة النظام الأصلية (تُرسم شفافة معطوبة على بعض الأجهزة الحديثة رغم إعداد
    // سليم ١٠٠٪ — أثبتته اللوقات). المسار المضمون على كل جهاز: المتصفح الحقيقي، حيث دخول جوجل يعمل أصلاً
    // بلا أي قيود. التطبيق يولّد رمز ربط عشوائي، يفتح صفحة الموقع بالمتصفح، الموقع بعد الدخول يسلّم الجلسة
    // للسيرفر تحت هذا الرمز، والتطبيق يستطلع السيرفر ويستلمها — مع استطلاع فوري لحظة رجوعك للتطبيق.
    if(ONL._gloginPolling){ toast2('عملية دخول جارية أصلاً — أكملها بالمتصفح ثم ارجع هنا'); return; }
    if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت وأعد المحاولة');return}
    const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const handoff=[...crypto.getRandomValues(new Uint8Array(24))].map(b=>abc[b%62]).join('');
    window.open('https://www.mjabid.com/?glogin='+handoff,'_blank'); // Capacitor يرسل الروابط الخارجية _blank لمتصفح النظام
    toast2('أكمل الدخول بصفحة المتصفح ثم ارجع للتطبيق');
    ONL._gloginPolling=true;
    const deadline=Date.now()+3*60*1000;
    let busy=false,stopped=false;
    const stop=()=>{ if(stopped)return; stopped=true; ONL._gloginPolling=false; clearInterval(iv); document.removeEventListener('visibilitychange',onVis); };
    const poll=async()=>{
      if(busy||stopped)return;
      if(Date.now()>deadline){ stop(); toast2('انتهت مهلة الدخول — اضغط زر Google من جديد'); return; }
      busy=true;
      try{
        const r=await fetch('https://'+GAME_SRV+'/auth/app-token?handoff='+handoff);
        const d=await r.json().catch(()=>null);
        if(d&&d.token){
          stop();
          const res=await FB.auth.signInWithCustomToken(d.token);
          await afterAuth(res.user,d.newAccount===true&&d.uid===res.user.uid);
          toast2('تم الدخول بنجاح ✓');
          return;
        }
        if(d&&d.expired){ stop(); toast2('انتهت صلاحية الجلسة — اضغط زر Google من جديد'); return; }
      }catch(e){}
      busy=false;
    };
    const iv=setInterval(poll,2500);
    const onVis=()=>{ if(document.visibilityState==='visible')poll(); }; // لحظة رجوعك للتطبيق: استطلاع فوري — الدخول يكتمل خلال ثانية
    document.addEventListener('visibilitychange',onVis);
    return;
  }
  toast2('جارٍ فتح Google...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت وأعد المحاولة');return}
  const prov=new firebase.auth.GoogleAuthProvider();
  // FIX — النافذة المنبثقة أولاً على *كل* المنصات (الجوال أيضاً): كانت إعادة التوجيه للجوال تضيع "حالة الرجوع"
  // ببعض بيئات المتصفحات الحديثة (تقييد كوكيز الطرف الثالث) فترجع لزر الدخول فاضية بلا أي خطأ ظاهر — جوجل
  // نفسها توصي الآن بالمنبثقة. المنبثقة تُحسم بنفس الصفحة بلا أي مغادرة، وأي خطأ حقيقي يظهر مرئياً.
  // إعادة التوجيه بقيت حلاً احتياطياً فقط لو المتصفح حجب المنبثقة فعلياً.
  // The auth observer may run before the popup promise. The browser relay must
  // wait for this exact result rather than guess from an absent player profile.
  let finishGoogleResult;
  const googleResult=new Promise(resolve=>{finishGoogleResult=resolve;});
  UI_GOOGLE_AUTH_RESULT=googleResult;
  try{
    const r=await FB.auth.signInWithPopup(prov);
    finishGoogleResult(r);
    if(window._GLOGIN_ACTIVE)return; // FIX — بوضع ربط التطبيق: مستمع حالة الدخول بالإقلاع يتكفل بالتسليم (gloginFinish) — لا ندخل واجهة اللعب هنا
    await afterAuth(r.user,r.additionalUserInfo?.isNewUser===true);
  }catch(e){
    finishGoogleResult(null);
    if(e.code&&(e.code.includes('popup-blocked')||e.code.includes('popup-closed')||e.code.includes('cancelled'))){
      if(e.code.includes('popup-blocked')){ try{ await FB.auth.signInWithRedirect(prov); }catch(e2){ toast2(authErr(e2)); } } // FIX — محجوبة فعلاً: جرّب التوجيه كخطة أخيرة
      // أغلقها المستخدم بنفسه: لا رسالة خطأ
    }else toast2(authErr(e));
  }finally{if(UI_GOOGLE_AUTH_RESULT===googleResult)UI_GOOGLE_AUTH_RESULT=null;}
}
// v347 — change only the current authenticated user's password; no recovery email.
let UI_PROFILE_RESET={uid:null,pending:false,message:'',expanded:false};
function uiClearProfilePassword(){
 for(const id of ['pfNewPassword','pfConfirmPassword']){const el=document.getElementById(id);if(el)el.value='';}
}
function uiRenderProfileRecovery(reopen=false){
 const user=FB.user,uid=user?.uid||null;
 if(UI_PROFILE_RESET.uid!==uid){uiClearProfilePassword();UI_PROFILE_RESET={uid,pending:false,message:'',expanded:false};}
 const m=UI_PROFILE_RESET,box=$('#pfRecovery'),button=$('#pfResetPassword');
 if(!box||!button)return;
 box.hidden=!!viewedProfile||!uid||user.isAnonymous===true;
 if(box.hidden){m.expanded=false;uiClearProfilePassword();$('#pfPasswordForm').hidden=true;$('#pfPasswordToggle').setAttribute('aria-expanded','false');return;}
 if(reopen&&!m.pending){uiClearProfilePassword();m.message='';m.expanded=false;}
 $('#pfPasswordForm').hidden=!m.expanded;
 $('#pfPasswordToggle').setAttribute('aria-expanded',String(m.expanded));
 $('#pfPasswordToggle').disabled=m.pending;
 const eligible=!!user.email;
 button.disabled=m.pending||!eligible;
 button.textContent=m.pending?'جارٍ حفظ كلمة المرور…':'حفظ كلمة المرور';
 for(const id of ['pfNewPassword','pfConfirmPassword'])document.getElementById(id).disabled=m.pending||!eligible;
 $('#pfResetStatus').textContent=eligible?m.message:'إعادة تعيين كلمة المرور غير متاحة لهذا الحساب؛ استخدم وسيلة الدخول المرتبطة به.';
}
async function uiResetProfilePassword(){
 const user=FB.user;
 if(viewedProfile||!user?.uid||user.isAnonymous||!user.email)return;
 uiRenderProfileRecovery();const m=UI_PROFILE_RESET,uid=user.uid;
 if(m.pending)return;
 const password=$('#pfNewPassword').value,confirmation=$('#pfConfirmPassword').value;
 if(password.length<6||password.length>128){m.message='اكتب كلمة مرور من 6 إلى 128 حرفًا.';uiRenderProfileRecovery();return;}
 if(password!==confirmation){m.message='كلمتا المرور غير متطابقتين.';uiRenderProfileRecovery();return;}
 m.pending=true;m.message='';uiRenderProfileRecovery();
 try{
  if(!(await ensureFB()))throw Error('تعذّر الاتصال');
  if(FB.user!==user||FB.auth.currentUser?.uid!==uid||UI_PROFILE_RESET!==m)return;
  await user.updatePassword(password);
  if(FB.user!==user||UI_PROFILE_RESET!==m)return;
  m.message='تم تغيير كلمة المرور بنجاح.';
 }catch(e){
  if(FB.user===user&&UI_PROFILE_RESET===m)m.message=e.code==='auth/requires-recent-login'?'لأمان حسابك، سجّل الدخول من جديد ثم أعد تعيين كلمة المرور.':e.code==='auth/weak-password'?'كلمة المرور لا تحقق متطلبات الأمان؛ اختر كلمة أقوى.':authErr(e);
 }finally{if(UI_PROFILE_RESET===m){m.pending=false;uiClearProfilePassword();uiRenderProfileRecovery();}}
}
document.getElementById('pfPasswordToggle').onclick=()=>{
 uiRenderProfileRecovery();const m=UI_PROFILE_RESET;if(m.pending||$('#pfRecovery').hidden)return;
 m.expanded=!m.expanded;uiClearProfilePassword();m.message='';uiRenderProfileRecovery();
 if(m.expanded)$('#pfNewPassword').focus();
};
document.getElementById('pfPasswordForm').onsubmit=e=>{e.preventDefault();uiResetProfilePassword();};

// استعادة كلمة المرور
async function doForgot(){
  const em=$('#lgEmail').value.trim();
  if(!em||!em.includes('@')){toast2('أدخل بريدك أولاً ثم اضغط استعادة');return}
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت');return}
  try{ await FB.auth.sendPasswordResetEmail(em); toast2('أرسلنا رابط الاستعادة لبريدك'); }
  catch(e){ toast2(authErr(e)); }
}

// اربط الأزرار — فوراً وبأمان (لا تتأثر بأي خطأ لاحق في السكربت)
bindTap('lgGo', doLogin);
bindTap('lgNew', openSignup);
bindTap('lgSignupLink', openSignup);
bindTap('lgGoogle', doGoogle);
bindTap('lgApple', doApple);
if(window.Capacitor&&window.Capacitor.getPlatform&&window.Capacitor.getPlatform()==='ios'){ const ab=document.getElementById('lgApple'); if(ab)ab.style.display=''; } // NEW CODE — نفس فحص isIOS المعتمد أصلاً لمعرّفات AdMob
bindTap('lgForgot', doForgot);
// زر فحص الاتصال: يختبر وصول جهازك لخوادم Firebase ويكتب النتيجة على الشريط
async function runDiag(){
  window.WB_DEBUG=true;
  window.wbLog('🔧 بدء الفحص...');
  window.wbLog('• الرابط: '+location.href);
  window.wbLog('• firebase محمّل؟ '+(typeof firebase!=='undefined'?'نعم':'لا'));
  const test=(url,name)=>new Promise(res=>{
    const t0=Date.now();
    fetch(url,{mode:'no-cors',cache:'no-store'})
      .then(()=>{window.wbLog('✅ '+name+' وصل ('+(Date.now()-t0)+'ms)');res(true);})
      .catch(e=>{window.wbLog('❌ '+name+' فشل: '+(e.message||e));res(false);});
    setTimeout(()=>{window.wbLog('⏱️ '+name+' تأخّر >6ث (محجوب غالباً)');res(false);},6000);
  });
  await test('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','gstatic');
  await test('https://cdn.jsdelivr.net/npm/firebase@10.12.2/firebase-app-compat.js','jsdelivr');
  await test('https://unpkg.com/firebase@10.12.2/firebase-app-compat.js','unpkg');
  await test('https://identitytoolkit.googleapis.com','مصادقة-google');
  await test('https://jops-e508d.firebaseapp.com','firebaseapp');
  window.wbLog('🔧 انتهى الفحص. صوّر الشريط وأرسله.');
}
bindTap('lgDiag', runDiag);

/* ================= شاشة التسجيل الجديدة (هوية اللاعب) ================= */
let SU_AV='😎';   // الأفاتار المختار في التسجيل
let GC_AV='😎';   // أفاتار إكمال Google
let SU_PHOTO_BLOB=null; // صورة مُعالَجة تنتظر الرفع بعد إنشاء الحساب (ما نقدر نرفع قبل ما نعرف uid)
function fillAvGrid(gridId, selected, onPick){
  const g=$('#'+gridId); if(!g)return; g.innerHTML='';
  AV_NEW.forEach(e=>{ // استبدلت AV_FREE (إيموجي قديم) — المجموعة الجديدة الاحترافية بشاشات التسجيل أيضاً
    const d=document.createElement('div');
    d.className='suAv'+(e===selected?' sel':'');
    d.style.overflow='hidden';
    d.innerHTML=avatarHTML(e,52);
    d.addEventListener('click',()=>{ onPick(e); g.querySelectorAll('.suAv').forEach(x=>x.classList.remove('sel')); d.classList.add('sel'); });
    g.appendChild(d);
  });
}
// تحقق من شكل اسم المستخدم
function validUsername(u){ return /^[a-zA-Z0-9_]{3,16}$/.test(u); }
// هل اسم المستخدم متاح في Firestore؟ (يبحث في مجموعة usernames)
async function usernameAvailable(u){
  try{
    const doc=await FB.db.collection('usernames').doc(u.toLowerCase()).get();
    return !doc.exists;
  }catch(e){ window.wbLog&&window.wbLog('تحقق اسم المستخدم فشل: '+e.message); return true; } // عند الشك نسمح ونعتمد على الكتابة الذرية لاحقاً
}
// احجز اسم المستخدم واربطه بالـuid
async function reserveUsername(u, uid){
  await FB.db.collection('usernames').doc(u.toLowerCase()).set({ uid, username:u, ts:Date.now() });
}

// فتح شاشة التسجيل
function openSignup(){
  SU_AV=localStorage.getItem('wb-avatar')||'😎';
  SU_PHOTO_BLOB=null;
  const suOnPick=e=>{SU_AV=e; SU_PHOTO_BLOB=null; $('#suUploadBtn').innerHTML='📷 أو ارفع صورتك من جهازك';};
  fillAvGrid('suAvGrid', SU_AV, suOnPick);
  const suUpBtn=$('#suUploadBtn'), suUpInput=$('#suUploadInput');
  suUpBtn.onclick=()=>suUpInput.click();
  suUpInput.onchange=async(ev)=>{
    const file=ev.target.files&&ev.target.files[0]; ev.target.value='';
    if(!file||!validateImageFile(file))return;
    const orig=suUpBtn.innerHTML; suUpBtn.innerHTML='⏳ جارٍ التجهيز...'; suUpBtn.disabled=true;
    try{
      const blob=await resizeImageToBlob(file,320,0.85);
      SU_PHOTO_BLOB=blob;
      const previewUrl=URL.createObjectURL(blob);
      fillAvGrid('suAvGrid',null,suOnPick); // فراغ التحديد بالشبكة
      suUpBtn.innerHTML='<span style="width:22px;height:22px;border-radius:50%;overflow:hidden;flex:none"><img src="'+previewUrl+'" style="width:100%;height:100%;object-fit:cover"></span> صورتك جاهزة ✓ (ترفع بعد إنشاء الحساب)';
    }catch(e){ toast2('تعذّر معالجة الصورة'); suUpBtn.innerHTML=orig; }
    finally{ suUpBtn.disabled=false; }
  };
  // انقل ما كتبه في شاشة الدخول إن وُجد
  const e0=($('#lgEmail')&&$('#lgEmail').value||'').trim();
  if(e0&&$('#suEmail'))$('#suEmail').value=e0;
  show('signup');
}

// تنفيذ إنشاء الحساب من الشاشة الجديدة
async function doSignupFull(){
  window.wbLog&&window.wbLog('  ✍️ تسجيل: بداية');
  const name=($('#suName').value||'').trim();
  const user=($('#suUser').value||'').trim();
  const em=($('#suEmail').value||'').trim();
  const pw=$('#suPass').value||'';
  const pw2=$('#suPass2').value||'';
  if(!name){toast2('اكتب اسمك المعروض');return}
  if(!window.MajabeedContentFilter.allow(name,'name',toast2)||!window.MajabeedContentFilter.allow(user,'name',toast2))return;
  if(!validUsername(user)){toast2('اسم المستخدم: ٣-١٦ حرفاً إنجليزياً/أرقاماً/_ فقط');return}
  if(!em||!em.includes('@')){toast2('أدخل بريداً صحيحاً');return}
  if(pw.length<6){toast2('كلمة المرور ٦ أحرف على الأقل');return}
  if(pw!==pw2){toast2('كلمتا المرور غير متطابقتين');return}
  toast2('جارٍ إنشاء الحساب...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت');return}
  // تحقق توفّر اسم المستخدم
  if(!(await usernameAvailable(user))){toast2('اسم المستخدم @'+user+' محجوز — اختر غيره');return}
  window.wbLog&&window.wbLog('  ✍️ أنشئ الحساب...');
  try{
    const r=await FB.auth.createUserWithEmailAndPassword(em,pw);
    // Photo upload/profile saving must not delay the first-play tutorial marker.
    if(FB.auth.currentUser?.uid===r.user.uid)window.MajabeedTutorial?.markNewAccount(r.user.uid);
    // خزّن الهوية محلياً قبل الحفظ السحابي
    localStorage.setItem('wb-name',name);
    localStorage.setItem('wb-username',user);
    if(SU_PHOTO_BLOB){
      try{ const url=await uploadBlobToStorage(SU_PHOTO_BLOB,r.user.uid); localStorage.setItem('wb-avatar',url); }
      catch(e){ localStorage.setItem('wb-avatar',SU_AV); } // فشل الرفع — ارجع للأفاتار الافتراضي بدل ما نعلّق التسجيل
    }else{
      localStorage.setItem('wb-avatar',SU_AV);
    }
    try{ await reserveUsername(user, r.user.uid); }catch(x){ window.wbLog&&window.wbLog('حجز الاسم فشل: '+x.message); }
    window.wbLog&&window.wbLog('  ✅ تم! أنتقل للرئيسية');
    await afterAuth(r.user,true);
  }catch(e){ window.wbLog&&window.wbLog('  ❌ '+(e&&e.code||e.message)); toast2(authErr(e)); }
}
bindTap('suGo', doSignupFull);
bindTap('suBack', ()=>show('login'));
bindTap('suToLogin', ()=>show('login'));

// إكمال حساب Google
async function doGoogleComplete(){
  const name=($('#gcName').value||'').trim();
  const user=($('#gcUser').value||'').trim();
  if(!name){toast2('اكتب اسمك المعروض');return}
  if(!window.MajabeedContentFilter.allow(name,'name',toast2)||!window.MajabeedContentFilter.allow(user,'name',toast2))return;
  if(!validUsername(user)){toast2('اسم المستخدم: ٣-١٦ حرفاً إنجليزياً/أرقاماً/_ فقط');return}
  toast2('جارٍ الحفظ...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال');return}
  if(!(await usernameAvailable(user))){toast2('اسم المستخدم @'+user+' محجوز — اختر غيره');return}
  localStorage.setItem('wb-name',name);
  localStorage.setItem('wb-username',user);
  localStorage.setItem('wb-avatar',GC_AV);
  try{ if(FB.user)await reserveUsername(user, FB.user.uid); }catch(x){}
  try{fbSaveProfile()}catch(x){}
  goHome();
}
bindTap('gcGo', doGoogleComplete);

try{ window._rebindWelcome&&window._rebindWelcome(); }catch(e){}

/* ================= الملف الشخصي والإحصاءات ================= */

/* ================= نظام الطبقات التنافسي ================= */
// القيم من التصميم: [المفتاح, الاسم, الشارة, الأيقونة, دخول فردي, ربح فردي, دخول جماعي, ربح جماعي, حد المستوى الأدنى, الأعلى, هدف النقاط]
const TIERS=[
  {key:'beginner', name:'مبتدئ',  tag:'البلد',     icon:'🌱', soloFee:200,  soloWin:300,  teamFee:200,  teamWin:300,  lvMin:1,  lvMax:9,  goal:400, color:'#8fa073', banner:'ui-art/tier-beginner.svg'},
  {key:'amateur',  name:'هاوي',   tag:'متاح',      icon:'🪣', soloFee:300,  soloWin:500,  teamFee:300,  teamWin:500,  lvMin:8,  lvMax:16, goal:600, color:'#c0894e', banner:'ui-art/tier-amateur.svg'},
  {key:'pro',      name:'محترف',  tag:'الأكثر رواجاً', icon:'🔥', soloFee:400,  soloWin:700,  teamFee:400,  teamWin:700,  lvMin:15, lvMax:25, goal:800, color:'#d67f48', banner:'ui-art/tier-pro.svg'},
  {key:'elite',    name:'نخبة',   tag:'متاح',      icon:'💎', soloFee:500,  soloWin:900,  teamFee:500,  teamWin:900,  lvMin:24, lvMax:99, goal:1000, color:'#4a90d9', banner:'ui-art/tier-elite.svg'},
  {key:'legend',   name:'أسطوري', tag:'مقفل',      icon:'👑', soloFee:1000, soloWin:1500, teamFee:1000, teamWin:1500, lvMin:40, lvMax:99, goal:1200, color:'#b08d3c', unlockFee:5000, banner:'ui-art/tier-legend.svg'},
];
let tiersMode='online-team'; // FIX — الوضع الأونلاين الوحيد المتبقي: لعب سريع جماعي ٢×٢ (حُذفت عائلة "جلسة كاملة" والفردي الأونلاين بطلب صريح)
// NEW CODE — نفس معادلة resolveTier بالسيرفر بالضبط، لكن للعرض بالتلميح فقط — لا أي حساب اقتصادي فعلي هنا،
// القيمة الحقيقية تُحسب وتُطبَّق بالسيرفر حصرياً (راجع server.js: resolveTier/_processTierRankPoints)
function tierRankPtsPreview(tierIdx){ // REMOVED session — بقيت قاعدة اللعب السريع فقط (٥٠ فوز / ٣٠ خسارة × المضاعف)
  const mult=Math.pow(1.1,tierIdx);
  return {win:Math.round(50*mult), loss:Math.round(30*mult)};
}
function openTiers(mode){
  tiersMode=mode||'online-team';
  const label=tiersMode==='online-team'?'لعب تنافسي — أونلاين جماعي ٢×٢':tiersMode==='online'?'لعب تنافسي — أونلاين رباعي':tiersMode==='team'?'لعب تنافسي — جماعي ٢×٢':'لعب تنافسي — فردي';
  $('#tiersSub').textContent='اختر مستوى التحدّي';
  $('#tiersGold').textContent=ST.n('gold').toLocaleString('en');
  // REMOVED — منطق مبدّل فردي/جماعي (#tiersModeToggle) حُذف مع الطور الفردي الأونلاين
  renderTiers();
  show('tiers');
  loadTierOverrides().then(()=>{ if(!$('#tiers').classList.contains('hidden'))renderTiers(); });
}
let TIER_OVERRIDES={}; // تعديلات الأسعار من لوحة التحكم — تُطبّق فوق TIERS الأساسية دون الحاجة لرفع كود جديد
async function loadTierOverrides(){
  if(!(await ensureFB()))return;
  try{
    const doc=await FB.db.collection('config').doc('tiers').get();
    if(doc.exists)TIER_OVERRIDES=doc.data()||{};
  }catch(e){ console.warn('tier config load failed',e); }
}
function tierVal(t,field){ return (TIER_OVERRIDES[t.key]&&TIER_OVERRIDES[t.key][field]!=null)?TIER_OVERRIDES[t.key][field]:t[field]; }
function tierTeamPlay(){ return tiersMode==='team'||tiersMode==='online-team'; } // NEW CODE — دالة مساعدة واحدة (DRY) بدل تكرار الشرط بثلاث دوال
function renderTiers(){
  const list=$('#tiersList');list.innerHTML='';
  const gold=ST.n('gold');
  const teamPlay=tierTeamPlay();
  TIERS.forEach((t,tIdx)=>{ // NEW CODE — forEach بدل for..of عشان نحتاج الفهرس لحساب نقاط الرتبة
    const fee=teamPlay?tierVal(t,'teamFee'):tierVal(t,'soloFee');
    const win=teamPlay?tierVal(t,'teamWin'):tierVal(t,'soloWin'); // REMOVED session — كان ×3 من الرسم لجلسة كاملة
    const goldOk=gold>=fee;
    const locked=!goldOk;               // القفل فقط لو الذهب لا يكفي رسوم الدخول
    const card=document.createElement('div');
    card.className='uiTierCard'+(locked?' uiTierLocked':'');
    card.style.setProperty('--ui-tier-art',`url('${t.banner}')`);
    card.style.setProperty('--ui-tier-accent',t.color);
    const pts=tierRankPtsPreview(tIdx);
    card.innerHTML=`<div class="uiTierHeading"><div class="uiTierIdentity"><img class="uiTierCrest" src="ui-art/tier-crest-${t.key}-v349.svg" width="60" height="60" alt="" aria-hidden="true"><div><span class="uiTierEyebrow">لعب تنافسي</span><h3>${esc(t.name)}</h3></div></div><span class="uiTierGoal">الهدف <bdi dir="ltr">${toH(tierVal(t,'goal'))}</bdi></span></div>
      <div class="uiTierDetails"><span>الدخول<b><bdi dir="ltr">${toH(fee)}</bdi> <small>ذهب</small></b></span><span class="uiTierNet">صافي الفوز<b><bdi dir="ltr">${tierNetLabel(fee,win)}</bdi> <small>ذهب</small></b></span></div>
      <details class="uiTierBreakdown"><summary class="tierInfoBtn" data-tidx="${tIdx}">تفاصيل الجوائز</summary><div class="uiTierPayout"><p>صافي الفوز محسوب بعد رسوم الدخول.</p><dl><div><dt>جائزة الفوز الإجمالية</dt><dd><bdi dir="ltr">${toH(win)}</bdi> ذهب</dd></div><div><dt>صافي الخسارة</dt><dd><bdi dir="ltr">${Number(fee)>0?'-':''}${toH(fee)}</bdi> ذهب</dd></div><div><dt>نقاط الرتبة عند الفوز</dt><dd><bdi dir="ltr">+${toH(pts.win)}</bdi></dd></div><div><dt>نقاط الرتبة عند الخسارة</dt><dd><bdi dir="ltr">-${toH(pts.loss)}</bdi></dd></div></dl></div></details>
      <div class="uiTierFooter"><span>مباراة جماعية</span><button type="button" class="uiTierChoose" ${locked?'disabled':''}>${locked?'الذهب لا يكفي':'ابحث عن مباراة'}</button></div>`;
    if(!locked)card.onclick=()=>enterTier(t);
    else card.onclick=()=>toast2(`ذهبك لا يكفي — تحتاج ${toH(fee)} ذهب لدخول ${t.name}`);
    list.appendChild(card);
  }); // NEW CODE — إغلاق forEach
  quickCounts();
  // Native details remains keyboard-accessible; opening it must never join a queue.
  list.querySelectorAll('.uiTierBreakdown').forEach(details=>{
    details.onclick=e=>e.stopPropagation();
  });
}
// NEW CODE (منقول من نسخة آيفون) — قراءة ذهب طازجة مضمونة مباشرة من الخادم، بمعزل عن أي مزامنة عامة أخرى جارية (لا تتأثر بعلم _pullingStats المشترك بـpullServerStats)
async function freshGold(){
  const uid=FB.user?.uid,revision=uiWalletForAccount(uid),readStartedAt=Date.now();
  try{
    if(!(await ensureFB())||!uid||FB.user?.uid!==uid)return ST.n('gold');
    const doc=await FB.db.collection('players').doc(uid).get({source:'server'});
    if(FB.user?.uid!==uid||revision!==UI_WALLET.revision)return ST.n('gold');
    if(doc.exists&&!doc.metadata?.fromCache&&Number.isSafeInteger(doc.data().gold)){
      const gold=doc.data().gold;localStorage.setItem('wb-gold',String(gold));uiWalletRememberProfile(readStartedAt);uiWalletRender();return gold;
    }
  }catch(_){}
  return ST.n('gold'); // Display fallback only; the server still authorizes every charge.
}
async function enterTier(t){
  if(TIER_ENTRY.busy||MATCH.on||QUICK_SEARCH.assigned||ONL.active)return;
  TIER_ENTRY.busy=true;const intent=++TIER_ENTRY.generation,uid=FB.user?.uid;
  try{
  const isQuickOnline=tiersMode==='online'||tiersMode==='online-team'; // REMOVED session — اللعب السريع الأونلاين هو المسار الأونلاين الوحيد
  const teamPlay=tierTeamPlay();
  const fee=teamPlay?tierVal(t,'teamFee'):tierVal(t,'soloFee');
  const win=teamPlay?tierVal(t,'teamWin'):tierVal(t,'soloWin');
  const goal=tierVal(t,'goal');
  if(fee>0){ // FIX (منقول من آيفون) — تحقق طازج فقط للطبقات المدفوعة؛ كان الفحص يعتمد على رصيد محلي مخبّأ فقط، فلاعب رصيده الحقيقي تغيّر
    // (إنفاق بجهاز/تبويب ثانٍ، أو تأخر تزامن) يدخل بثقة زائفة ويُطرد لاحقاً وقت خصم السيرفر — ولو تصادف مع أكثر من لاعب بنفس الغرفة يُطردون معاً. هذا يمنعه من جذره.
    const g=await freshGold();
    if(intent!==TIER_ENTRY.generation||FB.user?.uid!==uid||ONL.active||MATCH.on)return;
    if(g<fee){toast2(`ذهبك لا يكفي — تحتاج ${toH(fee)} ذهب`);return}
  }
  // رسم الدخول وربح الفوز يُحسمان ويُصرفان من طرف السيرفر مباشرة (موثوق)، مو من الجهاز — يظهران بعد لحظات من بدء/انتهاء الجولة
  G_TIER={tier:t.key,mode:teamPlay?'team':'solo',fee,win,goal,name:isQuickOnline?'لعب تنافسي — '+t.name:t.name,online:isQuickOnline};
  toast2(`المستوى: ${t.name} — الدخول ${toH(fee)} ذهب، صافي الربح عند الفوز ${tierNetLabel(fee,win)} ذهب`);
  if(isQuickOnline){
    // أونلاين تنافسي: ابحث عن خصوم في غرفة عامة حسب الطبقة والوضع — الخادم يحسم الرهان مركزياً
    ONL.pendingTier={key:t.key,name:G_TIER.name,fee,win,goal}; // REMOVED session — لا بادئة session- بعد الآن
    ONL.pendingMode=teamPlay?'team':'solo';
    await enterMatchWithInterstitial(ONL.pendingTier.key,teamPlay?'team':'solo',intent); // الإعلان الخلالي يخص اللعب السريع
  }else{
    newGame({mode:'solo',diff: t.lvMax<=9?'easy':t.lvMax<=16?'med':'hard', name:localStorage.getItem('wb-name')||'أنت', tierGoal:t.goal,tierKey:t.key});
  }
  }finally{if(intent===TIER_ENTRY.generation)TIER_ENTRY.busy=false;}
}
let G_TIER=null; // الطبقة النشطة للجولة الحالية

// Discard the retired device-only result history on upgrade.
try{localStorage.removeItem('wb-history');}catch(_){}
const ST={n:k=>parseInt(localStorage.getItem('wb-'+k)||'0',10),
  set:(k,v)=>{localStorage.setItem('wb-'+k,String(v)); try{fbSaveProfile()}catch(e){}},
  game(won,myPts,rewardGold=true){
    ST.set('games',ST.n('games')+1);
    if(won)ST.set('wins',ST.n('wins')+1);
    if(myPts>ST.n('best'))ST.set('best',myPts);
    if(rewardGold)ST.set('gold',ST.n('gold')+5+(won?25:0));
  }};

/* ================= الأفاتارات ================= */
// مجانية: إيموجي. مدفوعة: شعارات رياضية أصلية (كرة/نسر/أسد/تاج/درع) بتدرّجات ألوان — بلا أي شعار نادٍ حقيقي.
const AV_FREE=['😎','🦅','🐪','🌙','⚔️','🏇','🦉','🦁','🐎','🦌','🎯','🌵','⭐','🔥','🏆','👑'];
const AV_NEW=Array.from({length:12},(_,i)=>'avatars/avatar_'+(i+1)+'.png'); // المجموعة الجديدة الاحترافية — ١٢ صورة
function randomNewAvatar(){ return AV_NEW[Math.floor(Math.random()*AV_NEW.length)]; }
// FIX — نُقل تعريف AV_PRO إلى هنا (كان بعد أول استخدام له بـisOldStyleAvatar بالأسفل) — الترتيب القديم كان
// يُسبب ReferenceError فعلياً ("Cannot access 'AV_PRO' before initialization") لأي لاعب عائد عنده أفاتار
// محفوظ مسبقاً (الغالبية الساحقة من اللاعبين الفعليين)، بسبب قاعدة "المنطقة الميتة الزمنية" لمتغيرات const
// شعار SVG أصلي: نوع + لونان (تدرّج). يُخزَّن المعرّف ويُرسم عبر avatarSVG.
const AV_PRO=[
  {id:'shield-blue',   name:'الدرع الأزرق',   type:'shield', c1:'#1e5bb8', c2:'#0d3a7a', price:1200},
  {id:'shield-red',    name:'الدرع الأحمر',   type:'shield', c1:'#d62828', c2:'#8a1616', price:1200},
  {id:'shield-green',  name:'الدرع الأخضر',   type:'shield', c1:'#1f8a4c', c2:'#0f5130', price:1200},
  {id:'ball-royal',    name:'كرة ملكية',      type:'ball',   c1:'#2d3f8a', c2:'#f5c518', price:1800},
  {id:'ball-crimson',  name:'كرة قرمزية',     type:'ball',   c1:'#9d1f2f', c2:'#f0e6d2', price:1800},
  {id:'eagle-gold',    name:'النسر الذهبي',   type:'eagle',  c1:'#c8992a', c2:'#6e4e0e', price:2500},
  {id:'lion-royal',    name:'الأسد الملكي',   type:'lion',   c1:'#1e3f8a', c2:'#c8992a', price:2500},
  {id:'crown-elite',   name:'تاج النخبة',     type:'crown',  c1:'#7a2d8a', c2:'#f5c518', price:3000},
];
// FIX — وُسِّعت لتشمل AV_PRO أيضاً: كانت تُستثنى عمداً لأنها طبقة مدفوعة صالحة وقتها ("لا يشمل شارات AV_PRO
// المدفوعة، اللاعب اشتراها فعلياً") — بعد إيقاف شرائها كلياً بطلب صريح، أي لاعب لسّا شارته القديمة مُفعّلة
// يُعامَل الآن كـ"يحتاج ترحيلاً" تلقائياً، فيحصل على صورة عادية عشوائية من المجموعة الحالية بدلاً منها —
// يستفيد كلا مساري الترحيل الحاليين (الضيف والحساب المسجَّل) من هذا التعديل الواحد فوراً، بلا أي منطق إضافي
function isOldStyleAvatar(av){ return !av||AV_FREE.includes(av)||AV_PRO.some(p=>p.id===av); } // FIX
// تهيئة/ترحيل أول تحميل: أي جهاز/جلسة عندها أفاتار من المجموعة القديمة (إيموجي) أو بلا أفاتار إطلاقاً
// تحصل على أفاتار عشوائي من المجموعة الجديدة فوراً — يشمل الضيوف بلا تسجيل دخول (afterAuth لا يغطيهم)
if(isOldStyleAvatar(localStorage.getItem('wb-avatar')))localStorage.setItem('wb-avatar',randomNewAvatar());
function avatarSVG(pro,size){
  size=size||46;
  const s=pro;
  const inner={
    shield:`<path d="M50 14 L82 24 V52 Q82 78 50 90 Q18 78 18 52 V24 Z" fill="url(#g)" stroke="#fff" stroke-width="3"/><path d="M50 30 L66 36 V52 Q66 66 50 74 Q34 66 34 52 V36 Z" fill="rgba(255,255,255,.18)"/>`,
    ball:`<circle cx="50" cy="50" r="34" fill="url(#g)" stroke="#fff" stroke-width="3"/><path d="M50 30 l10 8 -4 12 -12 0 -4 -12 z" fill="rgba(255,255,255,.85)"/><path d="M50 30 v-8 M60 38 l8 -4 M56 50 l8 8 M44 50 l-8 8 M40 38 l-8 -4" stroke="rgba(255,255,255,.6)" stroke-width="2.5"/>`,
    eagle:`<circle cx="50" cy="50" r="34" fill="url(#g)"/><path d="M50 34 Q38 40 30 56 Q44 52 50 60 Q56 52 70 56 Q62 40 50 34 Z" fill="rgba(255,255,255,.9)"/><circle cx="50" cy="46" r="5" fill="#fff"/>`,
    lion:`<circle cx="50" cy="50" r="34" fill="url(#g)"/><circle cx="50" cy="50" r="18" fill="rgba(255,255,255,.85)"/><path d="M50 32 v-8 M68 50 h8 M50 68 v8 M32 50 h-8 M63 37 l6 -6 M63 63 l6 6 M37 63 l-6 6 M37 37 l-6 -6" stroke="rgba(255,255,255,.7)" stroke-width="3"/>`,
    crown:`<path d="M26 64 L22 34 L38 48 L50 28 L62 48 L78 34 L74 64 Z" fill="url(#g)" stroke="#fff" stroke-width="3"/><circle cx="50" cy="28" r="4" fill="#fff"/><circle cx="22" cy="34" r="3.5" fill="#fff"/><circle cx="78" cy="34" r="3.5" fill="#fff"/><rect x="26" y="64" width="48" height="7" rx="2" fill="rgba(255,255,255,.3)"/>`,
  }[s.type]||'';
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" style="display:block"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.c1}"/><stop offset="1" stop-color="${s.c2}"/></linearGradient></defs>${inner}</svg>`;
}
function myAvatar(){ return localStorage.getItem('wb-avatar')||'😎'; }
function avatarHTML(av,size){
  size=size||46;
  if(av&&typeof av==='string'&&(av.startsWith('http://')||av.startsWith('https://')||av.startsWith('data:image')||av.startsWith('avatars/'))){
    const url=window.MajabeedImages?MajabeedImages.source(av,size):av;
    const remote=window.MajabeedImages&&MajabeedImages.storageURL(url);
    const ready=remote&&MajabeedImages.peek?.(url);
    const attrs=remote?'data-mj-avatar="'+esc(url)+'"'+(ready?' src="'+esc(ready)+'"':''):'src="'+esc(url)+'"';
    return `<img ${attrs} style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block" loading="${ready?'eager':'lazy'}">`;
  }
  try{
    const pro=AV_PRO.find(a=>a.id===av);
    if(pro)return avatarSVG(pro,size*0.92);
  }catch(e){}
  return `<span style="font-size:${Math.round(size*0.52)}px">${(AV_PRO.find(a=>a.id===av)?'🛡️':av)||'😎'}</span>`;
}
function avOwned(){try{return JSON.parse(localStorage.getItem('wb-av-owned')||'[]')}catch(e){return[]}}
// نافذة اختيار الأفاتار
async function resizeImageToBlob(file,maxSize,quality){
  const img=await new Promise((res,rej)=>{
    const url=URL.createObjectURL(file), i=new Image();
    i.onload=()=>{URL.revokeObjectURL(url);res(i)};
    i.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('صورة غير صالحة'))};
    i.src=url;
  });
  const side=Math.min(img.width,img.height); // قصّ مربّع من المنتصف
  const sx=(img.width-side)/2, sy=(img.height-side)/2;
  const canvas=document.createElement('canvas');
  canvas.width=maxSize; canvas.height=maxSize;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,sx,sy,side,side,0,0,maxSize,maxSize);
  return new Promise(res=>canvas.toBlob(res,'image/jpeg',quality));
}
async function uploadBlobToStorage(blob,uid){
  if(!FB.storage)throw new Error('Storage غير جاهز');
  // New immutable objects; upload rules for this owner-only prefix are supplied separately.
  const version=Date.now().toString(36)+'-'+crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
  const base='avatars/'+uid+'/v339/'+version;
  const metadata={contentType:'image/jpeg',cacheControl:'public, max-age=31536000, immutable'};
  try{
    const full=FB.storage.ref(base+'.jpg'),thumb=FB.storage.ref(base+'-128.jpg');
    const small=await resizeImageToBlob(blob,128,0.78);
    await full.put(blob,metadata);
    const fullURL=await full.getDownloadURL();
    try{
      await thumb.put(small,metadata);
      const thumbURL=await thumb.getDownloadURL();
      return fullURL+'#mj-thumb='+encodeURIComponent(thumbURL);
    }catch(e){console.warn('Avatar thumbnail upload unavailable',e.code);return fullURL;}
  }catch(e){
    if(e.code!=='storage/unauthorized')throw e;
    // Compatibility until the existing production Storage rules are merged by the owner.
    const ref=FB.storage.ref('avatars/'+uid+'.jpg');
    await ref.put(blob,{contentType:'image/jpeg',cacheControl:'public, max-age=3600'});
    return (await ref.getDownloadURL())+'&v='+version;
  }
}
async function deleteOwnedAvatarVersions(uid){
  if(!FB.storage)return;
  const root=FB.storage.ref('avatars/'+uid+'/v339');
  let pageToken;
  do{
    const page=await root.list({maxResults:100,...(pageToken?{pageToken}:{})});
    for(let i=0;i<page.items.length;i+=4)await Promise.all(page.items.slice(i,i+4).map(ref=>ref.delete()));
    pageToken=page.nextPageToken;
  }while(pageToken);
}
function validateImageFile(file){
  if(!file.type||!file.type.startsWith('image/')){toast2('اختر ملف صورة صالح');return false}
  if(file.size>8*1024*1024){toast2('الصورة كبيرة جدًا — اختر أصغر من 8MB');return false}
  return true;
}
async function handleAvatarUpload(file){
  if(!validateImageFile(file))return;
  const btn=$('#avUploadBtn');
  const orig=btn.innerHTML; btn.innerHTML='⏳ جارٍ الرفع...'; btn.disabled=true;
  try{
    if(!(await ensureFB())||!FB.user||!FB.storage)throw new Error('تعذّر الاتصال');
    const uid=FB.user.uid;
    const blob=await resizeImageToBlob(file,320,0.85);
    const url=await uploadBlobToStorage(blob,uid);
    if(FB.user?.uid!==uid)return;
    localStorage.setItem('wb-avatar',url);
    if(await uiWaitForProfileSave()!==true)throw new Error('profile-save-failed');
    if(FB.user?.uid!==uid)return;
    renderAvatarPicker(); refreshHome(); uiRefreshOwnProfileAvatar();
    toast2('تم رفع صورتك ✓');
  }catch(e){
    toast2('تعذّر رفع الصورة — حاول مرة ثانية');
  }finally{
    btn.innerHTML=orig; btn.disabled=false;
  }
}
function uiRefreshOwnProfileAvatar(){
 const profile=document.getElementById('profile'),avatar=document.getElementById('pfAva');
 if(!avatar||!profile||profile.classList.contains('hidden')||viewedProfile)return;
 avatar.innerHTML=avatarHTML(myAvatar(),80);applyRankColor(avatar,ST.n('rank'));
}
function openAvatarPicker(){
  let sc=$('#avPicker');
  if(!sc){
    sc=document.createElement('div');sc.id='avPicker';sc.className='screen';
    sc.innerHTML=`<div style="position:absolute;inset:0;background:rgba(20,24,13,.75);display:flex;align-items:flex-end;z-index:40" id="avBackdrop">
      <div style="background:#f5ead8;width:100%;max-height:78%;border-radius:24px 24px 0 0;display:flex;flex-direction:column;padding:18px 16px 20px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
          <div class="hGold" style="font-size:13px"><i></i><span id="avGold">0</span></div>
          <div style="font-family:var(--fh);font-size:20px;color:var(--ink)">اختر صورتك</div>
          <button class="qBtn" id="avClose" style="width:34px;height:34px">✕</button>
        </div>
        <div style="overflow-y:auto;flex:1;padding-bottom:14px;-webkit-overflow-scrolling:touch"> <!-- FIX — أضفنا -webkit-overflow-scrolling:touch (نفس نمط .homeWrap/#lgWrap/#suWrap بالضبط) — بدونها التمرير باللمس لا يعمل إطلاقاً بهذي البيئة تحديداً -->
          <div style="font-size:12px;font-weight:800;color:var(--mut);margin:4px 2px 8px">صورتك الشخصية</div>
          <button id="avUploadBtn" style="width:100%;padding:13px;border-radius:14px;border:1.5px dashed var(--clay);background:#fdf9f0;color:var(--clay);font-family:var(--fb);font-weight:800;font-size:13.5px;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:16px">📷 ارفع صورتك من جهازك</button>
          <input type="file" id="avUploadInput" accept="image/*" style="display:none">
          <div style="font-size:12px;font-weight:800;color:var(--mut);margin:4px 2px 8px">مجانية</div>
          <div id="avFreeGrid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:9px;margin-bottom:6px"></div>
        </div>
      </div></div>`;
    $('#frame').appendChild(sc);
    sc.querySelector('#avClose').onclick=()=>sc.classList.add('hidden');
    sc.querySelector('#avBackdrop').onclick=(e)=>{if(e.target.id==='avBackdrop')sc.classList.add('hidden')};
    sc.querySelector('#avUploadBtn').onclick=()=>sc.querySelector('#avUploadInput').click();
    sc.querySelector('#avUploadInput').onchange=(e)=>{ if(e.target.files&&e.target.files[0])handleAvatarUpload(e.target.files[0]); e.target.value=''; };
  }
  sc.classList.remove('hidden');
  renderAvatarPicker();
}
function renderAvatarPicker(){
  const cur=myAvatar();
  $('#avGold').textContent=ST.n('gold').toLocaleString('en');
  const isPhoto=cur&&typeof cur==='string'&&(cur.startsWith('http://')||cur.startsWith('https://')||cur.startsWith('data:image'));
  const btn=$('#avUploadBtn');
  btn.innerHTML=isPhoto
    ?`<span style="width:26px;height:26px;border-radius:50%;overflow:hidden;flex:none">${avatarHTML(cur,26)}</span> صورتك مُفعّلة الآن — اضغط لتغييرها`
    :'📷 ارفع صورتك من جهازك';
  const fg=$('#avFreeGrid');fg.innerHTML='';
  for(const e of AV_NEW){ // استبدلت AV_FREE (إيموجي قديم) — المجموعة الجديدة الاحترافية هي الخيار الآن
    const on=cur===e;
    const d=document.createElement('button');
    // FIX — استبدلنا aspect-ratio:1 (حديثة نسبياً، قد لا تدعمها بعض إصدارات WebView بأندرويد بالكامل) بأسلوب
    // padding-bottom:100% الكلاسيكي الأوسع توافقاً — يضمن مربعاً مثالياً على كل الأجهزة بلا استثناء. تحققنا
    // بمحاكاة القص الدائري الفعلي على الصور الحقيقية: الصور نفسها سليمة تماماً، المشكلة كانت توافقية العرض
    // FIX — السبب الرياضي الدقيق لعدم التربيع: padding-bottom كنسبة مئوية يُحسب دائماً من عرض الحاوية فقط،
    // بلا أي اعتبار للحد (border) مهما كان box-sizing — هذا يكسر حيلة "مربع مثالي" حتماً عند وجود حد على
    // نفس العنصر. الحل: نقل الحد لـbox-shadow (لا يؤثر على أبعاد الصندوق إطلاقاً) بدل border
    d.style.cssText=`position:relative;width:100%;height:0;padding-bottom:100%;border-radius:999px;box-shadow:0 0 0 ${on?'2.5px':'2px'} ${on?'var(--clay)':'transparent'};overflow:hidden;padding-left:0;padding-right:0;cursor:pointer;background:#f0e3cc;display:block;border:none`; // FIX
    d.innerHTML=`<div style="position:absolute;inset:0">${avatarHTML(e,60)}</div>`; // FIX — نلف المحتوى بحاوية absolute تملأ المربع الناتج عن padding-bottom بدقة
    d.onclick=()=>{localStorage.setItem('wb-avatar',e);try{fbSaveProfile()}catch(x){}renderAvatarPicker();refreshHome();uiRefreshOwnProfileAvatar();};
    fg.appendChild(d);
  }
  // FIX — حُذف قسم "شعارات مميزة (بالذهب)" كاملاً من واجهة المتجر بطلب صريح — لا شراء جديد ممكن بعد الآن.
  // AV_PRO وavatarSVG بقيا بالكود عمداً (غير مُعروضين، لكن لازمين لعرض شعار أي لاعب لسّا لم تُرحَّل شارته
  // القديمة تلقائياً بعد — راجع migrateAvProAvatar لآلية الترحيل التلقائي الجديدة)
}

function myCode(){return (localStorage.getItem('wb-player-id')||'p-????????').slice(2)}
function myUsername(){return localStorage.getItem('wb-username')||'';}
function openProfile(){
  if(typeof uiCupProfile==='function')uiCupProfile(FB.user?.uid);
  uiRememberProfileOrigin();
  $('#profile').classList.remove('uiOtherProfile');
  viewedProfile=null; // ملفي أنا
  uiRenderProfileRecovery(true);
  {const ab=$('#pfAddFriend');if(ab)ab.style.display='none';}
  $('#pfAva').innerHTML=avatarHTML(myAvatar(),80);
  $('#pfAva').style.cursor='pointer';
  $('#pfAva').onclick=()=>openAvatarPicker();
  applyRankColor($('#pfAva'),ST.n('rank')); // NEW CODE — لون الحلقة حسب رتبتي الحالية
  $('#pfEdit').style.display='';
  $('#pfOut').style.display='';
  $('#pfDeleteAcc').style.display='';
  $('#pfName').textContent=localStorage.getItem('wb-name')||'ضيف';
  window.VipClient?.profile(FB.user?.uid);window.PublicChatModeration?.profile(FB.user?.uid);
  $('#pfRankBadge').innerHTML=rankBadgeHTML(ST.n('rank'),12); // NEW CODE — المعيار الوحيد الآن
  { // NEW CODE — قسم تقدم الرتبة التفصيلي
    const info=rankProgressInfo(ST.n('rank')); // NEW CODE
    $('#pfRankPtsNum').textContent=toH(ST.n('rank')); // NEW CODE
    $('#pfRankFill').style.width=info.pct+'%'; // NEW CODE
    $('#pfRankFill').style.background=(info.next||info.cur).color; // NEW CODE
    $('#pfRankRemain').textContent=info.remainText; // NEW CODE
    const dEl=$('#pfRankDemote'); // NEW CODE
    if(info.demoteWarn){ dEl.textContent='⚠️ '+info.demoteWarn; dEl.style.display=''; } // NEW CODE
    else dEl.style.display='none'; // NEW CODE
    if(G._pendingRankAnim){ // NEW CODE — أنيميشن معلّق من خروج جلسة تنافسية مباشرة؟ نشغّله الآن ونمسحه
      const pa=G._pendingRankAnim; G._pendingRankAnim=null; // NEW CODE
      animateRankPoints('pfRankPtsNum',pa.before,pa.after); // NEW CODE
    } // NEW CODE
  } // NEW CODE
  $('#pfCode').textContent=myUsername()?('@'+myUsername()):'';
  $('#stGames').textContent=ST.n('games');
  $('#stWins').textContent=ST.n('wins');
  $('#stBest').textContent=ST.n('best');
  const rate=ST.n('games')?Math.round(ST.n('wins')/ST.n('games')*100):0;
  $('#stRate').textContent=rate+'%';
  $('#pfBar').querySelector('i').style.width=rate+'%';
  renderAchievements();
  show('profile');
  window.MajabeedTicket?.profile(FB.user?.uid);
}
// Championship records are read from the server-backed trophy gallery.
function renderAchievements(player){
  if(window.MajabeedTrophies)return window.MajabeedTrophies.render(player);
  const list=$('#pfAchievementsList');if(!list)return;
  list.classList.add('ptGallery');list.hidden=false;
  list.innerHTML='<div class="ptState ptError" role="status"><strong>تعذّر تحميل البطولات الآن</strong><p>أعد فتح التطبيق لتحميل سجل البطولات.</p></div>';
}
$('#pfBack').onclick=()=>{ viewedProfile=null; const target=document.getElementById(uiProfileReturn); if(target&&uiProfileReturn!=='profile')show(uiProfileReturn);else goHome(); };
$('#pfEdit').onclick=()=>{
  const nm=prompt('اسمك الجديد على الطاولة:',localStorage.getItem('wb-name')||'');
  if(nm&&nm.trim()){if(!window.MajabeedContentFilter.allow(nm,'name',toast2))return;localStorage.setItem('wb-name',nm.trim().slice(0,14));try{fbSaveProfile()}catch(e){}openProfile();refreshHome()} // FIX — كان يُحفظ محلياً فقط بلا fbSaveProfile إطلاقاً، فالسحابة تبقى بالاسم القديم وتُرجعه عند التحميل التالي (سبب "غيّرت الاسم وترجع نفس ما هي")
};
$('#pfOut').onclick=async()=>{
  if(!confirm('تسجيل الخروج؟ بياناتك محفوظة في حسابك وتُستعاد عند العودة'))return;
  try{
    if(await uiWaitForProfileSave()!==true){toast2('تعذّر حفظ تغييرات حسابك. تحقّق من الاتصال ثم أعد تسجيل الخروج.');return;}
    if(FB.ready&&FB.auth)await FB.auth.signOut();
  }catch(e){toast2('تعذّر تسجيل الخروج. حاول مرة أخرى.');return;}
  FB.user=null;
  // امسح البيانات المحلية كي لا تختلط مع حساب آخر
  for(const k of CLOUD_KEYS)localStorage.removeItem('wb-'+k);
  localStorage.removeItem('wb-name');localStorage.removeItem('wb-email');localStorage.removeItem('wb-welcomed');
  show('welcome');
};
$('#pfDeleteAcc').onclick=async()=>{
  if(!FB.ready||!FB.user){toast2('سجّل دخولك أول');return}
  if(!confirm('⚠️ حذف حسابك نهائيًا — يشمل رصيدك، رتبتك، وكل بياناتك. هذا الإجراء لا يمكن التراجع عنه. متأكد؟'))return;
  if(!confirm('تأكيد أخير: بعد الحذف ما يمكن استرجاع الحساب أبدًا. تبي تكمل؟'))return;
  const btn=$('#pfDeleteAcc'); const label=$('#pfDeleteLabel'),orig=label.textContent; label.textContent='⏳ جارٍ الحذف...'; btn.disabled=true;
  try{
    const uid=FB.user.uid;
    const username=localStorage.getItem('wb-username');
    try{await deleteOwnedAvatarVersions(uid);}catch(e){
      if(e.code!=='storage/unauthorized'||String(myAvatar()).includes('%2Fv339%2F'))throw e;
    }
    if(username){ try{ await FB.db.collection('usernames').doc(username).delete(); }catch(e){} }
    try{
      const fl=await FB.db.collection('friends').doc(uid).collection('list').limit(500).get();
      const batch=FB.db.batch();
      fl.forEach(d=>batch.delete(d.ref));
      await batch.commit();
    }catch(e){}
    try{ await FB.db.collection('players').doc(uid).delete(); }catch(e){}
    try{ if(FB.storage)await FB.storage.ref('avatars/'+uid+'.jpg').delete(); }catch(e){} // قد لا توجد صورة مرفوعة أصلاً — تجاهل الخطأ
    await FB.user.delete();
    FB.user=null;
    for(const k of CLOUD_KEYS)localStorage.removeItem('wb-'+k);
    localStorage.clear();
    toast2('تم حذف حسابك نهائيًا');
    show('welcome');
  }catch(e){
    if(e&&e.code==='auth/requires-recent-login'){
      toast2('لأمانك، سجّل دخولك من جديد ثم حاول الحذف مرة ثانية فورًا');
      try{await FB.auth.signOut()}catch(x){}
      FB.user=null; show('welcome');
    }else{
      toast2('تعذّر حذف الحساب — حاول مرة ثانية');
    }
  }finally{
    label.textContent=orig; btn.disabled=false;
  }
};

/* ================= المحادثة ================= */
function timeAr(ts){const d=new Date(ts);const h=d.getHours()%12||12,m=String(d.getMinutes()).padStart(2,'0');return h+':'+m+(d.getHours()>=12?' م':' ص')}
let CHAT_MODE='public';   // public | friends | dm
let CHAT_DM=null;         // {uid,name} للمحادثة الخاصة المفتوحة
let UI_CHAT_STATE={keys:null,pending:0,version:0};
function uiChatReset(){
  UI_CHAT_STATE={keys:null,pending:0,version:UI_CHAT_STATE.version+1};
  const button=document.getElementById('uiNewMessages');if(button)button.classList.add('hidden');
  const list=document.getElementById('chList');
  if(list)uiCardMotion(list,[{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'ease-out'});
}
function uiChatBefore(el,msgs){
  const counts=new Map();
  const keys=msgs.map(m=>{
    const base=JSON.stringify([m.uid||m.from,m.ts,m.text,m.room,m.type]);
    const count=counts.get(base)||0;counts.set(base,count+1);return base+':'+count;
  });
  // Keep decoded avatar elements when a message snapshot rebuilds its rows.
  const images=new Map();
  [...el.children].forEach(child=>{if(child.dataset.uiMessageKey)images.set(child.dataset.uiMessageKey,[...child.querySelectorAll('img')]);});
  const old=UI_CHAT_STATE.keys;
  const added=keys.map((key,i)=>!old||old.has(key)?-1:i).filter(i=>i>=0);
  const own=added.some(i=>(msgs[i].uid||msgs[i].from)===WBMsg.myUid());
  const first=[...el.children].find(child=>child.offsetTop+child.offsetHeight>el.scrollTop);
  return {keys,images,added,stick:!old||chatListNearBottom(el)||own,version:UI_CHAT_STATE.version,
    top:el.scrollTop,anchor:first?.dataset.uiMessageKey,offset:first?first.offsetTop-el.scrollTop:0};
}
function uiChatAfter(el,update){
  if(update.version!==UI_CHAT_STATE.version)return;
  [...el.children].forEach((child,i)=>{
    const key=update.keys[i];if(!key)return;child.dataset.uiMessageKey=key;
    const previous=update.images?.get(key)||[];
    child.querySelectorAll('img').forEach(img=>{
      const url=img.getAttribute('data-mj-avatar')||img.getAttribute('src');
      const at=previous.findIndex(old=>(old.getAttribute('data-mj-avatar')||old.getAttribute('src'))===url);
      if(at>=0)img.replaceWith(previous.splice(at,1)[0]);
    });
  });
  // Only retain URLs for a bounded, disk-only warmup on the next launch.
  window.MajabeedImages?.rememberChat?.([...el.querySelectorAll('img[data-mj-avatar]')].reverse().map(img=>img.getAttribute('data-mj-avatar')));
  UI_CHAT_STATE.keys=new Set(update.keys);
  const button=document.getElementById('uiNewMessages');
  if(update.stick){UI_CHAT_STATE.pending=0;button?.classList.add('hidden');}
  else{
    UI_CHAT_STATE.pending+=update.added.length;
    if(button&&UI_CHAT_STATE.pending){button.textContent='↓ '+UI_CHAT_STATE.pending+' رسائل جديدة';button.classList.remove('hidden');}
  }
  const position=()=>{
    if(update.version!==UI_CHAT_STATE.version)return;
    if(update.stick)el.scrollTop=el.scrollHeight;
    else{const anchor=[...el.children].find(child=>child.dataset.uiMessageKey===update.anchor);el.scrollTop=anchor?anchor.offsetTop-update.offset:update.top;}
  };
  position();requestAnimationFrame(position);
  if(update.stick)for(const i of update.added.slice(-3)){
    const child=el.children[i];if(child)uiCardMotion(child,[{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
  }
}
function wireReportButtons(el){
  el.querySelectorAll('.cbReport[data-ruid]').forEach(n=>n.onclick=async()=>{
    const reason=prompt('سبب البلاغ (اختياري):','');
    if(reason===null)return; // ألغى
    const ok=await WBMsg.sendReport('message',{reportedUid:n.dataset.ruid, reportedName:n.dataset.rname, messageText:n.dataset.rtext, reason:(reason||'').slice(0,200)});
    toast2(ok?'تم إرسال البلاغ، شكرًا لك':'تعذّر إرسال البلاغ');
  });
}
function stickToBottom(el, wasNearBottom){
  // نلصق بالأسفل حتى لو صور الأفاتار المرفوعة تحمّلت متأخرة وزادت طول القائمة بعد أول قفزة
  if(!wasNearBottom)return; // المستخدم راجع يقرأ رسائل قديمة — ما نجرّه للأسفل قسرًا
  const scrollNow=()=>{ el.scrollTop=el.scrollHeight; };
  scrollNow();
  requestAnimationFrame(scrollNow);
  el.querySelectorAll('img').forEach(img=>{ if(!img.complete)img.addEventListener('load',scrollNow,{once:true}); });
  clearTimeout(el._stickTimer);
  el._stickTimer=setTimeout(scrollNow,350); // شبكة بطيئة أحيانًا تحمّل الصورة بعد اللحظة الأولى
}
function chatListNearBottom(el){
  return (el.scrollHeight-el.scrollTop-el.clientHeight)<120;
}
function chatBubble(mine, name, text, ts, uid, ava, rank, showRank=true){
  if(showRank&&mine&&rank==null)rank=ST.n('rank');
  const badge=showRank&&rank!=null?rankBadgeHTML(rank,8.5):'';
  const clickable=!mine&&!!uid;
  const avatar=!mine?`<${clickable?'button':'span'} class="uiChatAvatar${clickable?' cbAva':''}"${clickable?' type="button" data-puid="'+esc(uid)+'" aria-label="ملف '+esc(name)+'"':''}><span>${avatarHTML(ava||'🎭',34)}</span></${clickable?'button':'span'}>`:'';
  const report=!mine&&uid?`<button type="button" class="cbReport" data-ruid="${esc(uid)}" data-rname="${esc(name)}" data-rtext="${esc(text)}" aria-label="الإبلاغ عن رسالة ${esc(name)}" title="الإبلاغ عن الرسالة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 0c4-3 8 3 12 0v10c-4 3-8-3-12 0"/></svg></button>`:'';
  return `<div class="uiChatMessage${mine?' uiChatMessageMine':''}${showRank?'':' uiChatMessagePublic'}">
    ${avatar}<div class="uiMessageText${mine?' uiMine':''}">
      <div class="uiChatMessageHead"><span class="uiChatIdentity"><span>${mine?'أنت':esc(name||'لاعب')}</span>${badge}</span><time class="uiChatTime">${timeAr(ts)}</time>${report}</div>
      <span class="uiChatCopy" dir="auto">${esc(text)}</span>
    </div>
  </div>`;
}
// بطاقة دعوة مجموعة بالشات العام — هوية بصرية مميزة تختلف عن رسالة نصية عادية
const INVITE_TTL_MS=20000;
async function uiPublicInviteVoice(room,uid){
  const voice=window.MajabeedFriendlyVoice?.getController()?.snapshot();
  if(voice?.context?.game==='majabeed'&&voice.context.roomId===room&&voice.context.accountId===uid&&voice.capability&&voice.available&&!voice.pending)return voice.enabled;
  // A Web client can send invites without a native voice controller.
  let timer;
  try{
    const doc=await Promise.race([FB.db.collection('active_rooms').doc(room).get({source:'server'}),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),1500);})]);
    const value=doc?.data()?.friendlyVoiceEnabled;
    return typeof value==='boolean'?value:null;
  }catch(_){return null;}finally{clearTimeout(timer);}
}
function inviteBubble(m){
  if(m.mode==='baloot'||m.mode==='sakka')return '';
  const ts=Number.isSafeInteger(m.ts)?m.ts:0;
  const remaining=Math.min(INVITE_TTL_MS,INVITE_TTL_MS-(Date.now()-ts));
  const expired=remaining<=0;
  const btnId='invBtn_'+ts+'_'+Math.random().toString(36).slice(2,8);
  if(!expired)setTimeout(()=>{const btn=document.getElementById(btnId);if(btn)swapInviteBtnToExpired(btn);},remaining);
  const mode=UIFriendlyDuel.room(m.room)?'1 ضد 1':m.mode==='team'?'2 ضد 2':'فردي';
  const settings=m.settings||{},facts=[];
  if(Number.isInteger(settings.basras)&&settings.basras>=5&&settings.basras<=32)facts.push('<span><i aria-hidden="true">▱</i><bdi>'+settings.basras+'</bdi> '+(settings.basras<=10?'بواصر':'باصرة')+'</span>');
  if(Number.isInteger(settings.jokers)&&settings.jokers>=0&&settings.jokers<=100)facts.push('<span><img src="court_JOKER_v352.png" alt=""><bdi>'+settings.jokers+'</bdi> جوكر</span>');
  const voice=settings.voice===true?'الصوت مسموح':settings.voice===false?'الصوت مغلق':'';
  const action=expired?'disabled':'data-room="'+esc(m.room)+'" data-ts="'+ts+'"';
  return `<div class="inviteMsgRow"><article class="saduPublicInvite" dir="rtl">
    <header><span class="saduInviteAvatar">${avatarHTML(m.ava||'🎭',38)}</span><div class="publicInviteAuthor"><strong>${esc(m.name||'لاعب')} يدعوك لطاولته</strong><small>جلسة ودية · ${mode}</small></div></header>
    ${facts.length?'<div class="saduInviteFacts">'+facts.join('')+'</div>':''}
    <footer><span class="saduInviteVoice">${voice||(m.settings?'حالة الصوت غير متاحة':'')}</span><button type="button" class="invJoinBtn" id="${btnId}" ${action}>${expired?'دعوة منتهية':'انضم للطاولة'}</button></footer>
  </article></div>`;
}
function swapInviteBtnToExpired(btn){ // FIX
  const row=btn.closest('.inviteMsgRow'); // FIX
  if(row){ row.style.transition='opacity .35s'; row.style.opacity='0'; setTimeout(()=>row.remove(),360); } // FIX
  else{ btn.outerHTML=`<button class="invJoinBtn" disabled style="display:block;width:calc(100% - 20px);margin:2px 10px 12px;padding:11px;border-radius:14px;background:rgba(255,255,255,.25);color:rgba(255,255,255,.75);font-family:var(--fh);font-size:16px;border:none;cursor:not-allowed;box-shadow:none">⏱️ دعوة منتهية</button>`; } // FIX — احتياط: لو الحاوية غير موجودة لأي سبب، نعود للسلوك القديم بدل خطأ صامت
}
function uiSpectatorAdmissionContext(){
  const admission=ONL.spectatorAdmission;
  return admission&&ONL.active&&admission.room===ONL.room&&admission.uid===FB.user?.uid&&admission.generation===ONL.generation?admission:null;
}
function uiFriendlyStateContext(msg){
  const admission=uiSpectatorAdmissionContext(),participationId=typeof msg.friendlyParticipationId==='string'?msg.friendlyParticipationId:null;
  ONL.friendlyEconomy=uiFriendlyEconomy(msg.friendlyEconomy||msg.lobby?.friendlyEconomy)||admission?.policy||null;
  // A poll already in flight before sending join may still describe a plain viewer.
  // Keep the visit identity needed for leave/refund until that admission is resolved.
  if(admission&&participationId===admission.participationId&&typeof msg.friendlyMatchId==='string')admission.matchId=msg.friendlyMatchId;
  ONL.friendlyMatchId=admission?.matchId||(typeof msg.friendlyMatchId==='string'?msg.friendlyMatchId:null);
  ONL.friendlyParticipationId=admission?.participationId||participationId;
}
function uiSpectatorJoinPending(){
  const pending=ONL.spectatorJoin;
  return !!(pending&&pending.room===ONL.room&&pending.generation===ONL.generation&&pending.uid===FB.user?.uid&&ONL.active&&ONL.spectateOnly);
}
function uiFinishSpectatorJoin(message,{cancel=true}={}){
  const pending=ONL.spectatorJoin;if(!pending)return;
  const current=uiSpectatorJoinPending();clearTimeout(pending.timer);ONL.spectatorJoin=null;
  if(!current)return;
  ONL.friendlyJoinIntent=null;
  // Cancel the server's waiting intent without leaving or reconnecting the table.
  if(cancel&&pending.sent&&pending.payload&&(ONL.transport==='poll'||ONL.ws?.readyState===1))oSend({...pending.payload,spectate:true});
  uiRenderSpectatorJoin(ONL.view,false);window.MajabeedFriendlyLobby?.render();
  if(message)oToast(message);
}
async function uiRequestSpectatorSeat(approval){
  if(uiSpectatorJoinPending()||!uiSpectatorCanJoin()||approval.room!==ONL.room||approval.uid!==FB.user?.uid)return false;
  const pending={room:ONL.room,uid:FB.user.uid,generation:ONL.generation,sent:false,payload:null,timer:null};
  ONL.spectatorJoin=pending;uiRenderSpectatorJoin(ONL.view,false);window.MajabeedFriendlyLobby?.render();
  const current=()=>ONL.spectatorJoin===pending&&uiSpectatorJoinPending();
  pending.timer=setTimeout(()=>{if(current())uiFinishSpectatorJoin('لم يتأكد المقعد بعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');},20000);
  try{
    const payload=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,features:{sessionReturn:1,connectionQuality:1,freeFriendly:1},sessionToken:ONL.sessionToken,playerId:ONL.pid,name:(($('#lobbyName')&&$('#lobbyName').value)||$('#nameIn').value||localStorage.getItem('wb-name')||'').trim(),avatar:myAvatar(),spectate:false,friendlyEconomyVersion:approval.version||undefined,friendlyParticipationId:approval.participationId||undefined});
    if(!current())return false;
    if(!uiSpectatorCanJoin()){uiFinishSpectatorJoin('المقعد غير متاح الآن؛ يمكنك متابعة المشاهدة والمحاولة عند توفره');return false;}
    if(!payload.idToken||ONL.transport!=='poll'&&ONL.ws?.readyState!==1){uiFinishSpectatorJoin('تعذّر تأكيد المقعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');return false;}
    ONL.friendlyEconomyVersion=approval.version||null;ONL.friendlyParticipationId=approval.participationId||null;
    ONL.friendlyEconomy=approval.policy||ONL.friendlyEconomy;ONL.friendlyMatchId=approval.matchId||ONL.friendlyMatchId;
    ONL.friendlyJoinIntent=approval.policy?{...approval,sent:true}:null;
    if(approval.policy)ONL.spectatorAdmission={room:ONL.room,uid:approval.uid,generation:ONL.generation,matchId:approval.matchId,participationId:approval.participationId,policy:approval.policy};
    pending.payload=payload;pending.sent=true;oSend(payload);return true;
  }catch(_){if(current())uiFinishSpectatorJoin('تعذّر تأكيد المقعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');return false;}
}
function uiSyncSpectatorJoin(){
  const v=ONL.view;
  if(ONL.status==='lobby'&&ONL.spectateOnly&&ONL.seats?.includes(ONL.you)){
    uiFinishSpectatorJoin('',{cancel:false});uiFriendlyEntryCancel();ONL.spectateOnly=false;ONL.spectatorAdmission=null;
    const params=new URLSearchParams(location.search);params.delete('spectate');history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);uiRememberRoom(ONL.room,'play');return;
  }
  if(ONL.status==='lobby')return;
  // Only a real human seat in authoritative state ends spectator mode.
  if(ONL.spectateOnly&&v?.viewerStatus==='seated'&&v.seats?.includes(ONL.you)&&v.humans?.includes(ONL.you)){
    uiFinishSpectatorJoin('',{cancel:false});uiFriendlyEntryCancel();ONL.spectateOnly=false;ONL.spectatorAdmission=null;
    const params=new URLSearchParams(location.search);params.delete('spectate');
    history.replaceState(null,'',location.pathname+(params.size?'?'+params.toString():'')+location.hash);
    uiRememberRoom(ONL.room,'play');return;
  }
  if(!uiSpectatorJoinPending()||!ONL.spectatorJoin.sent||!v)return;
  const vacancy=Array.isArray(v.seats)&&Array.isArray(v.humans)&&v.seats.some(pid=>!v.humans.includes(pid));
  if(ONL.status!=='playing'||v.ended||!vacancy||['fee','absence','league-arrival'].includes(v.viewerStatus)){
    uiFinishSpectatorJoin('المقعد غير متاح الآن؛ يمكنك متابعة المشاهدة والمحاولة عند توفره');
  }
}
function uiSpectatorCanJoin(v=ONL.view){
  if(ONL.status==='lobby')return !!(ONL.active&&ONL.spectateOnly&&FB.user&&ONL.lobby?.creator&&!ONL.cup&&!ONL.league&&!ONL.tournament&&!ONL.lobby?.tier?.fee&&!ONL.room?.startsWith('pub-')&&!ONL.seats?.includes(ONL.you)&&ONL.seats?.length<4);
  if(!ONL.active||!ONL.spectateOnly||ONL.status!=='playing'||ONL.cup||ONL.league||ONL.tournament||!FB.user||!v)return false;
  if(v.isFriendlySession!==true||v.isFriendly===false||v.phase!=='turn'||v.ended)return false;
  if(v.viewerStatus&&v.viewerStatus!=='spectator')return false;
  return Array.isArray(v.seats)&&Array.isArray(v.humans)&&!v.seats.includes(ONL.you)&&v.seats.some(pid=>!v.humans.includes(pid));
}
function uiRenderSpectatorJoin(v,seated){
  const button=document.getElementById('uiSpectatorJoin'),label=document.querySelector('#uiSpectatorBar > span');
  if(!button)return;
  const joining=uiSpectatorJoinPending(),pending=joining||!!UI_FRIENDLY_ENTRY.viewerReturn,eligible=!seated&&uiSpectatorCanJoin(v);
  button.hidden=seated||!eligible&&!pending;button.disabled=pending;
  button.textContent=joining?'جارٍ الانضمام…':pending?'جارٍ التحقق…':'انضم للعب';
  if(label)label.textContent=joining?'تتابع المشاهدة حتى تأكيد المقعد':eligible?'مقعد متاح':'مشاهدة مباشرة';
}
function uiJoinSpectatorSeat(){
  if(uiSpectatorJoinPending()||!uiSpectatorCanJoin()||document.getElementById('uiFriendlyEntry'))return false;
  // The existing entry flow quotes and confirms the fee; only the server grants a seat.
  uiFriendlyEntryOpen(ONL.room,{fromSpectator:true});return true;
}
document.getElementById('uiSpectatorJoin').onclick=uiJoinSpectatorSeat;
function uiRenderSpectatorStatus(v,seated){
  if(window.MajabeedFinale?.presentation()){document.getElementById('specNotice')?.classList.add('hidden');const join=document.getElementById('uiSpectatorJoin');if(join)join.hidden=true;return;}
  uiRenderSpectatorJoin(v,seated);
  const status=v.viewerStatus||(seated?'seated':'spectator');
  const key=ONL.room+'|'+status;
  if(ONL.spectateOnly&&['spectator','waiting'].includes(status)){
    $('#specNotice').classList.add('hidden');ONL._specNoticeKey=key;return;
  }
  if(status==='seated'){
    $('#specNotice').classList.add('hidden');
    ONL._specNoticeKey=null; ONL._specDismissedKey=null;
    return;
  }
  const messages={
    'league-arrival':['انتهت مهلة حضور الجولة','لم يكتمل دخولك لطاولة الدوري خلال مهلة الحضور 90 ثانية؛ الكمبيوتر يكمل مكانك في هذه الجولة. يمكنك المتابعة كمشاهد، والعودة في الجولة التالية إن تأهل فريقك.'],
    absence:['الجولة مستمرة من المدرّج','انتهت مشاركتك بعد غياب ثلاثة أدوار. تابع الجولة الآن؛ يمكنك اللعب مجددًا في الجولة التالية.'],
    fee:['أنت تشاهد الجولة','لم يكتمل دفع رسوم الدخول؛ الكمبيوتر يكمل هذا المقعد حتى نهاية الجولة.'],
    waiting:['مكانك ينتظرك في المجلس','أنت تشاهد الآن. سُجّل طلب جلوسك في هذه الجلسة الودية؛ ستنضم عند إتاحة المقعد وانتهاء المزايدة الحالية.'],
    spectator:['مقعدك في المدرّج','تابع اللعب وشاهد قرارات اللاعبين. أنت تشاهد هذه الجولة دون حجز مقعد.']
  };
  const message=messages[status]||messages.spectator;
  const changed=ONL._specNoticeKey!==key;ONL._specNoticeKey=key;
  if(changed&&ONL._specDismissedKey!==key)showSpectatorNotice(message[1],message[0]);
}
function showSpectatorNotice(txt,title){
  $('#uiSpecTitle').textContent=title||'مقعدك في المدرّج';
  $('#specNoticeTxt').textContent=txt||'الدعوة لم تعد متاحة للجلوس. يمكنك متابعة الجولة كمشاهد.';
  $('#specNotice').classList.remove('hidden');
}
$('#specDismissBtn').onclick=()=>{ONL._specDismissedKey=ONL._specNoticeKey;$('#specNotice').classList.add('hidden');};
$('#specLeaveBtn').onclick=()=>{ $('#specNotice').classList.add('hidden'); leaveOnline(); };
function joinRoomFromChat(room, expectSeat){
  if(!room)return;
  const params=new URLSearchParams(location.search);
  params.set('room',room);
  if(expectSeat===false)params.set('spectate','1'); else params.delete('spectate'); // NEW CODE — زر "شاهد": نفس آلية spectate الموحّدة (راجع joinActiveSession)، يمنع drop-in كليًا بالسيرفر
  history.replaceState(null,'',location.pathname+'?'+params.toString());
  ONL.pendingTier=null; ONL.pendingMode=null;
  ONL.viaInviteJoin=(expectSeat!==false); // نتحقق بعد الاتصال إن كانت الدعوة لسه صالحة (لوبي) أو انتهت (بدأت/خلصت وما فيه مقعد) — إلا لو دخل قاصدًا المشاهدة
  enterOnline();
}
// افتح بروفايل لاعب عام من Firestore
let uiPublicProfileSerial=0;
async function viewPublicProfile(uid){
  if(typeof uiCupProfile==='function')uiCupProfile(uid);
  if(!uid)return;
  const serial=++uiPublicProfileSerial,account=FB.user?.uid,origin=document.querySelector('.screen:not(.hidden)')?.id;
  toast2('جارٍ فتح الملف...');
  if(!(await ensureFB()))return;
  try{
    const doc=await uiReadPlayerProfile(uid);
    if(serial!==uiPublicProfileSerial||FB.user?.uid!==account||document.querySelector('.screen:not(.hidden)')?.id!==origin)return;
    if(!doc.exists){ toast2('الملف غير متاح'); return; }
    const d=doc.data();
    viewProfile({ name:d.name||'لاعب', ava:d.avatar||'🎭', lv:d.level||1, gold:d.gold||0, rpts:d.rank||0,
      games:d.games||0, wins:d.wins||0, best:d.best||0, username:d.username_lc||'', pid:'p-'+uid.slice(0,10), uid:uid,
      achievement:d.achievement||null, achievementDate:d.achievementDate||null }); // NEW CODE — أضفنا achievement/achievementDate
  }catch(e){ toast2('تعذّر فتح الملف'); }
}
function openChat(){
  CHAT_MODE='public'; CHAT_DM=null;
  $('#chTitle').textContent='الدردشة';
  $('#chTabs').style.display='flex';
  $('#chClearBtn').classList.add('hidden'); // NEW CODE — المسح خاص بمحادثة فردية مفتوحة فقط
  setChatTab('public');
  show('chat'); mountNav('chat','chat');
}
function setChatTab(mode){
  if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;}
  uiChatReset();
  CHAT_MODE=mode; CHAT_DM=null;
  $('#chList').classList.toggle('uiChatContacts',mode==='friends');
  if(typeof uiNoticesRender==='function'){uiNoticesRender();if(mode==='public')uiNoticesLoad();}
  document.querySelectorAll('.chTab').forEach(t=>{const on=t.dataset.ct===mode;t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));
    t.style.background=on?'linear-gradient(#e2925c,#d67f48)':'transparent'; t.style.color=on?'#fff7ef':'#b9caa2';});
  WBMsg.stopPrivate();
  const el=$('#chList'); el.innerHTML='';
  $('#chInput').style.display = (mode==='public')?'flex':'none';
  if(mode==='public'){
    $('#chMsg').placeholder='اكتب للجميع..';
    ensureFB().then(()=>WBMsg.listenPublic((msgs,roles)=>{
      if(CHAT_MODE!=='public')return;
      // FIX — إصلاح جوهري: عند إرسالي أنا رسالة، نفرض التمرير للأسفل دائماً — بغض النظر عن فحص "كان قريباً
      // من الأسفل" (chatListNearBottom) الذي قد يُخطئ لحظة فتح لوحة مفاتيح الجوال (تُغيّر ارتفاع العارضة
      // الفعلي، فتُشوَّه مقاييس scrollTop/scrollHeight اللحظية) — فتظهر رسالتي أنا تحديداً مخفية أسفل الشاشة
      // بعد إرسالها مباشرة، مضطراً المستخدم يمرّر يدوياً رغم إنه هو نفسه صاحب الرسالة الجديدة
      const lastMsg=msgs[msgs.length-1]; // FIX
      const uiUpdate=uiChatBefore(el,msgs.filter(m=>!(m.type==='invite'&&m.ts&&Date.now()-m.ts>=INVITE_TTL_MS))); const wasNearBottom=uiUpdate.stick; // FIX — أضفنا الشرط الثالث
      el.innerHTML = msgs.length?'':'<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">كن أول من يكتب في المجلس العام 👋</div>';
      // FIX — الإصلاح الأهم: نتخطى أي دعوة منتهية أصلاً وقت العرض، لا نعرضها ثم نحذفها لاحقاً — بدون هذا،
      // أي رسالة جديدة من أي أحد تُعيد رسم الدردشة العامة كاملة (listenPublic)، فتُعيد ظهور دعوات كانت
      // انحذفت محلياً فقط بمؤقّت، بما إن المستند نفسه لا يزال موجوداً بفايرستور (لم يُحذف من القاعدة)
      msgs.forEach(m=>{ if(m.type==='invite'&&m.ts&&(Date.now()-m.ts)>=INVITE_TTL_MS)return; const html=m.type==='invite'?inviteBubble(m):chatBubble(m.uid===WBMsg.myUid(), m.name, m.text, m.ts, m.uid, m.ava, m.rank, false);if(!html)return;el.insertAdjacentHTML('beforeend',html);window.PublicChatModeration?.decorate(el.lastElementChild,m,roles); }); // FIX
      el.querySelectorAll('.cbAva[data-puid]').forEach(n=>n.onclick=()=>viewPublicProfile(n.dataset.puid));
      wireReportButtons(el);
      el.querySelectorAll('.invJoinBtn[data-room]').forEach(n=>n.onclick=()=>{
        if(n.dataset.ts&&(Date.now()-parseInt(n.dataset.ts,10))>=INVITE_TTL_MS){ swapInviteBtnToExpired(n); return; }
        joinRoomFromChat(n.dataset.room);
      });
      uiChatAfter(el,uiUpdate);
    }));
  }else if(mode==='friends'){
    // قائمة الأصدقاء لفتح محادثة خاصة — بمعاينة آخر رسالة والوقت مطابقة للتصميم
    const allFriends=FR.list().filter(f=>f.uid),l=allFriends.slice(UI_COST.chatOffset,UI_COST.chatOffset+20);
    const generation=UI_COST.generation,chatOffset=UI_COST.chatOffset,me=FB.user?.uid;
    if(!l.length){ el.innerHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">أضف أصدقاءك أولاً — ثم تقدر تراسلهم هنا</div>'; return; }
    el.innerHTML='<div style="text-align:center;color:#b9caa2;font-weight:700;font-size:13px;padding:20px">جارٍ التحميل...</div>';
    (async()=>{
      if(!(await ensureFB()))return;
      const rows=await Promise.all(l.map(async f=>{
        let last='اضغط للمحادثة', lastTs=0, rpts=0, lastFrom=null;
        try{
          const id=WBMsg.dmId(me,f.uid);
          const doc=await uiCostDoc('dms/'+id);
          if(doc.exists){const d=doc.data(); last=window.MajabeedContentFilter.preview(d.last||last,60); lastTs=d.lastTs||0; lastFrom=d.lastFrom||null;}
        }catch(e){}
        try{
          const pdoc=await uiCostDoc('players/'+f.uid);
          if(pdoc.exists) rpts=pdoc.data().rank||0;
        }catch(e){}
        const unread=!!lastFrom&&lastFrom!==me&&lastTs>Number(localStorage.getItem('wb-dmread-'+f.uid)||0);
        return {f,last,lastTs,rpts,unread};
      }));
      if(CHAT_MODE!=='friends'||!uiCostChatVisible()||generation!==UI_COST.generation||chatOffset!==UI_COST.chatOffset)return;
      rows.sort((a,b)=>b.lastTs-a.lastTs);
      el.innerHTML='';
      for(const {f,last,lastTs,rpts,unread} of rows){
        const row=document.createElement('div');
        row.className='chRow'+(unread?' uiUnreadConversation':'');
        row.innerHTML=`<button type="button" class="uiChatOpen" aria-label="محادثة ${esc(f.name)}"><span class="cAva" style="overflow:hidden">${avatarHTML(f.ava||'🎭',46)}</span>
          <span class="cBody"><span style="display:flex;align-items:center;gap:5px"><b class="cNm">${esc(f.name)}</b>${rankBadgeHTML(rpts,8.5)}</span><div class="cMsg">${esc(last)}</div></span>
          <span class="cSide"><div class="cTime">${lastTs?timeAr(lastTs):''}</div>${unread?'<span class="uiUnreadLabel">جديدة</span>':''}</span>
          </button><button type="button" class="cDelBtn" title="مسح المحادثة" style="background:none;border:none;color:#c9a98a;font-size:16px;padding:6px;cursor:pointer;flex:none">🗑️</button>`;
        row.querySelector('.cDelBtn').onclick=async(ev)=>{
          ev.stopPropagation();
          if(!confirm('تمسح أحدث رسائل المحادثة (حتى 499)؟ ما تقدر ترجعها'))return;
          const ok=await WBMsg.clearDM(f.uid);
          if(ok){ toast2('تم مسح المحادثة'); setChatTab('friends'); } else toast2('تعذّر المسح');
        };
        row.querySelector('.uiChatOpen').onclick=()=>openDM(f.pid, f.name, f.uid, f.ava);
        el.appendChild(row);
      }
      uiCostChatPages(el,allFriends.length);
    })();
  }
}
// فتح محادثة خاصة مع صديق (يحتاج uid الصديق)
async function updateDmBadge(){
  if(Date.now()-UI_COST.badgeAt<60000)return;UI_COST.badgeAt=Date.now();
  const generation=UI_COST.generation,me=FB.user?.uid;
  try{
    if(!(await ensureFB())||!FB.user)return;
    const l=FR.list().filter(f=>f.uid).slice(UI_COST.chatOffset,UI_COST.chatOffset+20);
    if(!l.length){ setDmBadgeCount(0); return; }
    const results=await Promise.all(l.map(async f=>{
      try{
        const id=WBMsg.dmId(me,f.uid);
        const doc=await uiCostDoc('dms/'+id);
        if(!doc.exists)return false;
        const d=doc.data();
        if(!d.lastFrom||d.lastFrom===me)return false; // آخر رسالة مني أنا — مقروءة تلقائيًا
        const readTs=parseInt(localStorage.getItem('wb-dmread-'+f.uid)||'0',10);
        return (d.lastTs||0)>readTs;
      }catch(e){ return false; }
    }));
    if(generation===UI_COST.generation)setDmBadgeCount(results.filter(Boolean).length);
  }catch(e){}
}
function setDmBadgeCount(n){
  if(typeof uiNavSetBadge==='function')uiNavSetBadge('chat',n);
  document.querySelectorAll('.chTab[data-ct="friends"] .dmBadge').forEach(b=>b.remove());
  if(n<=0)return;
  document.querySelectorAll('.chTab[data-ct="friends"]').forEach(t=>{
    t.style.position='relative';
    t.insertAdjacentHTML('beforeend',`<span class="dmBadge" title="محادثات غير مقروءة في الصفحة الحالية" style="position:absolute;top:2px;left:6px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#e0473a;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #16281c">${n>9?'9+':n}</span>`);
  });
}
function openDM(pid, name, uid, ava){
  if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;}
  if(!uid){ toast2('هذا الصديق يحتاج تحديث — العبوا جولة معاً أو أضفه من البحث'); return; }
  uiChatReset();
  CHAT_MODE='dm'; CHAT_DM={uid,name,ava};
  $('#chList').classList.remove('uiChatContacts');
  if(typeof uiNoticesRender==='function')uiNoticesRender();
  localStorage.setItem('wb-dmread-'+uid,String(Date.now())); // نعتبرها مقروءة فور الفتح
  updateDmBadge();
  $('#chTitle').textContent=name;
  $('#chTabs').style.display='none';
  $('#chInput').style.display='flex';
  $('#chMsg').placeholder='رسالة إلى '+name+'..';
  const el=$('#chList'); el.innerHTML='<div style="text-align:center;color:var(--mut);font-size:12px;padding:16px">جارٍ التحميل...</div>';
  const emptyHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">ابدأ المحادثة مع '+name+' 💬</div>'; // NEW CODE — استخرجناها لمتغيّر عشان نعيد استخدامها فور المسح
  // NEW CODE — زر مسح المحادثة: يظهر بوضع DM فقط، يستخدم WBMsg.clearDM الموجودة أصلاً (نفس آلية قائمة الأصدقاء)
  $('#chClearBtn').classList.remove('hidden'); // NEW CODE
  $('#chClearBtn').onclick=async()=>{ // NEW CODE
    if(!confirm('تمسح أحدث رسائل المحادثة (حتى 499)؟ ما تقدر ترجعها'))return; // NEW CODE
    const ok=await WBMsg.clearDM(uid); // NEW CODE
    if(ok){ el.innerHTML=emptyHTML; toast2('تم مسح المحادثة'); } // NEW CODE — نفرّغ الواجهة فورًا؛ onSnapshot سيؤكدها فور وصول تحديث الحذف من فايرستور أيضًا
    else toast2('تعذّر المسح'); // NEW CODE
  }; // NEW CODE
  ensureFB().then(()=>WBMsg.listenPrivate(uid, msgs=>{
    if(CHAT_MODE!=='dm'||!CHAT_DM||CHAT_DM.uid!==uid)return;
    // FIX — نفس إصلاح الشات العام بالضبط: فرض التمرير للأسفل دائماً لو آخر رسالة مني أنا
    const lastMsgDm=msgs[msgs.length-1]; // FIX
    const uiUpdate=uiChatBefore(el,msgs); const wasNearBottom=uiUpdate.stick; // FIX
    el.innerHTML = msgs.length?'':emptyHTML; // NEW CODE — نفس النص الموحّد الآن
    msgs.forEach(m=>el.insertAdjacentHTML('beforeend',chatBubble(m.from===WBMsg.myUid(), m.fromName, m.text, m.ts, m.from, m.from===WBMsg.myUid()?null:ava, m.from===WBMsg.myUid()?null:m.rank)));
    el.querySelectorAll('.cbAva[data-puid]').forEach(n=>n.onclick=()=>viewPublicProfile(n.dataset.puid));
    wireReportButtons(el);
    uiChatAfter(el,uiUpdate);
  }));
}
$('#chBack').onclick=()=>{
  if(CHAT_MODE==='dm'){ WBMsg.stopPrivate(); setChatTab('friends'); $('#chTabs').style.display='flex'; $('#chTitle').textContent='الدردشة'; }
  else { WBMsg.stopPrivate(); if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;} goHome(); }
};
document.querySelectorAll('.chTab').forEach(t=>t.onclick=()=>setChatTab(t.dataset.ct));
function sendChatMsg(){
  const v=$('#chMsg').value.trim(); if(!v)return;
  if(!window.MajabeedContentFilter.allow(v,'chat',toast2))return;
  $('#chMsg').value='';
  if(CHAT_MODE==='public'){ WBMsg.sendPublic(v); }
  else if(CHAT_MODE==='dm'&&CHAT_DM){ WBMsg.sendPrivate(CHAT_DM.uid, CHAT_DM.name, v); }
}
$('#chSend').onclick=sendChatMsg;
$('#chMsg').addEventListener('keydown',e=>{ if(e.key==='Enter')sendChatMsg(); });

/* ================= الأصدقاء والدعوات ================= */
const UI_FRIEND_PROFILES=new Map();
function uiFriendIdentity(f){
  const p=UI_FRIEND_PROFILES.get(f.uid);
  return p&&p.owner===FB.user?.uid?{...f,...p.identity}:f;
}
let FB_FRIENDS=[];   // قائمة الأصدقاء المتزامنة من Firebase
const FR={list:()=>FB_FRIENDS.map(uiFriendIdentity),
  save(l){ /* لم تعُد تُحفظ محلياً — الصداقة مركزية في Firebase */ },
  add(pid,name,uid){ /* الإضافة صارت عبر طلب/قبول مركزي */ }};
// ابدأ مزامنة الأصدقاء من Firebase (مرة واحدة)
let _friendsListening=false;
function startFriendsSync(){
  if(_friendsListening||!FB.ready||!FB.user||document.hidden)return;
  _friendsListening=true;
  WBMsg.listenFriends(list=>{
    FB_FRIENDS=list.map(f=>({pid:'p-'+(f.uid||'').slice(0,10), name:f.name||'لاعب', uid:f.uid, username:f.user||'', ava:f.ava||'🎭', ts:f.ts||Date.now()}));
    if(!document.querySelector('#friends')?.classList.contains('hidden'))renderFriends();
  });
}
// تسجيل من لعبت معهم عند بدء أي طاولة أونلاين
const _oldHandle=oHandle;
oHandle=function(msg){
  if(msg.status==='playing'&&ONL.status!=='playing'){UI_RESULT.online=null;ONL._lastRenderedOverFingerprint=null;ONL._statsPulledForResult=null;}
  _oldHandle(msg);
  if(msg.status==='playing'&&!msg.cup?.test&&msg.view&&msg.view.humans){
    ONL._scored=false;
    for(const p of msg.view.humans)FR.add(p,msg.view.names[p]);
  }
  if(msg.status==='over'&&msg.result&&!ONL._scored&&msg.result.scores&&msg.result.scores[ONL.you]){
    ONL._scored=true;
    if(msg.tournament||msg.cup){refreshHome();return;}
    try{
      const r=msg.result, me=ONL.you;
      const myPts=(r.scores&&r.scores[me])?r.scores[me].points:0;
      let won=false;
      if(r.mode==='team'&&r.teams){const ti=r.teams.findIndex(t=>t.includes(me));won=r.winnerTeam===ti}
      else won=r.winner===me;
      if(G_TIER){
        // اللعب التنافسي: رسم الدخول وربح الفوز يحسمهما السيرفر مباشرة بذهب موثوق — الجهاز ما يعدّل الذهب هنا إطلاقًا
        // FIX — games/wins/best أيضاً صارت تُحدَّث بالسيرفر ذرياً وموثوقاً لنفس هذا السيناريو بالضبط
        // (_processTierRankPoints) — إبقاؤها هنا كانت تتعارض فعلياً: الحفظ المحلي المؤجَّل (fbSaveProfile)
        // يكتب فوق القيمة الذرية الصحيحة بقيمة محلية قد تكون قديمة، وهذا بالضبط كان يسبب "لاعب متصدر
        // فعلياً بلا أي إحصائيات ظاهرة" حين يفشل الحفظ المحلي لأي سبب بينما نقاط الصدارة تبقى صحيحة سيرفرياً
        // NEW CODE — نقاط الرتبة صارت تُحسب وتُطبَّق بالسيرفر حصرياً (_processTierRankPoints) — التوست يظهر تلقائيًا
        // فور ما refreshHome/pullServerStats تكتشف الرقم الجديد بالأسفل، بلا أي حساب محلي هنا إطلاقًا
        G._tierResult={won,win:G_TIER.win,fee:G_TIER.fee,name:G_TIER.name};
        G_TIER=null;
      }else{ ST.game(won,myPts,false); }
      uiResultLocalXp();
      refreshHome(); // يسحب الذهب الفعلي المحدَّث من السيرفر تلقائيًا (pullServerStats)
    }catch(e){}
  }
};
/* بريد الدعوات: غرفة inb-<هويتي> — الدعوة اسم مشفر †room†from */
const INB={ws:null,seen:new Set()};
function inbUrl(room){ return (onSrvHost()?((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/\/+$/,'')):('wss://'+GAME_SRV))+'/ws/'+room; }
function inbListen(){
  if(!localStorage.getItem('wb-player-id'))return;
  try{if(INB.ws)INB.ws.close()}catch(e){}
  const ws=new WebSocket(inbUrl('inb-'+localStorage.getItem('wb-player-id')));
  INB.ws=ws;
  ws.onopen=()=>ws.send(JSON.stringify({type:'join',playerId:localStorage.getItem('wb-player-id')}));
  ws.onmessage=e=>{
    let m;try{m=JSON.parse(e.data)}catch(x){return}
    if(m.type!=='state'||!m.lobby)return;
    for(const [pid,nm] of Object.entries(m.lobby.names||{})){
      if(typeof nm!=='string'||!nm)continue;
      const key=pid+'|'+nm;
      if(INB.seen.has(key))continue;
      if(nm[0]==='†'){ INB.seen.add(key);
        const p2=nm.split('†'); if(p2.length>=3)showInvite(p2[1],p2[2]||'صديق');
      }else if(nm[0]==='‡'){ INB.seen.add(key); // طلب صداقة: ‡رمز8‡اسم
        const p2=nm.split('‡');
        if(p2.length>=3&&p2[1].length>=6)addFriendRequest('p-'+p2[1],p2[2]||'لاعب');
      }else if(nm[0]==='¤'){ INB.seen.add(key); // قبول: ¤رمز8¤اسم
        const p2=nm.split('¤');
        if(p2.length>=3&&p2[1].length>=6){FR.add('p-'+p2[1],p2[2]||'صديق');
          toast2((p2[2]||'صديقك')+' قبل طلب صداقتك 🎉');
          if(!document.querySelector('#friends').classList.contains('hidden'))renderFriends();}
      }
    }
  };
  ws.onclose=()=>{ setTimeout(()=>{ if(!document.querySelector('#home').classList.contains('hidden'))inbListen(); },4000); };
}
let INV=null, INV_TIMER=null;
// دعوة واردة عبر Firebase
function showFbInvite(d){
  if(d.mode==='baloot'||d.mode==='sakka')return;
  INV={room:d.room, from:d.fromName, fromUid:d.fromUid, mode:d.mode};
  $('#invFrom').textContent=d.fromName+(d.fromUser?' @'+d.fromUser:'')+' يدعوك للعب';
  const bar=$('#inviteBar'); bar.classList.remove('hidden');
  try{SFX.bid()}catch(e){}
  // عدّاد ثوانٍ للقبول/الرفض (٢٠ ثانية)
  let secs=20;
  const yesBtn=$('#invYes');
  clearInterval(INV_TIMER);
  yesBtn.textContent='قبول ('+secs+')';
  INV_TIMER=setInterval(()=>{
    secs--;
    if(secs<=0){ clearInterval(INV_TIMER); if(INV){WBMsg.replyInvite(INV.fromUid,false);WBMsg.clearInvite(INV.fromUid);} bar.classList.add('hidden'); INV=null; return; }
    yesBtn.textContent='قبول ('+secs+')';
  },1000);
}
// دالة قديمة (WebSocket) — نبقيها للتوافق لكن نوجّهها للجديدة إن أمكن
function showInvite(room,from){ INV={room,from,fromUid:null}; $('#invFrom').textContent=from+' يدعوك للعب'; $('#inviteBar').classList.remove('hidden'); try{SFX.bid()}catch(e){} }

$('#invYes').onclick=()=>{
  if(!INV)return;
  clearInterval(INV_TIMER);
  $('#inviteBar').classList.add('hidden');
  if(INV.fromUid){ WBMsg.replyInvite(INV.fromUid,true); WBMsg.clearInvite(INV.fromUid); }
  const p=new URLSearchParams(); p.set('room',INV.room);
  history.replaceState(null,'',location.pathname+'?'+p.toString());
  const room=INV.room; INV=null; ONL.pendingTier=null; ONL.pendingMode=null; enterOnline();
};
$('#invNo').onclick=()=>{
  clearInterval(INV_TIMER);
  $('#inviteBar').classList.add('hidden');
  if(INV&&INV.fromUid){ WBMsg.replyInvite(INV.fromUid,false); WBMsg.clearInvite(INV.fromUid); }
  INV=null;
};
/* قناة موحدة لبريد صديق: هويتي ثابتة iv-<رمزي> فلا أشغل إلا مقعداً واحداً */
function inbSend(friendPid,payload,okMsg,failCopy){
  const ws=new WebSocket(inbUrl('inb-'+friendPid));
  let done=false;
  ws.onopen=()=>ws.send(JSON.stringify({type:'join',playerId:'iv-'+myCode(),name:payload.slice(0,14)}));
  ws.onmessage=()=>{if(!done){done=true;if(okMsg)toast2(okMsg);setTimeout(()=>ws.close(),400)}};
  ws.onerror=()=>{if(!done){done=true;
    if(failCopy&&navigator.clipboard)navigator.clipboard.writeText(failCopy).catch(()=>{});
    toast2('تعذر الإرسال المباشر'+(failCopy?' — نُسخ رابط بديل':''))}};
}
function sendInvite(friendPid,friendName){
  const room=ONL.room&&ONL.active?ONL.room:null;
  if(!room){toast2('افتح مجموعة أولاً (أنشئ مجموعة) ثم ادعُ أصدقاءك');return}
  const from=(localStorage.getItem('wb-name')||'صديق').slice(0,6);
  inbSend(friendPid,'†'+room+'†'+from,'أُرسلت الدعوة إلى '+friendName+' ✓',
    location.origin+location.pathname+'?room='+room);
}
// NEW CODE — يبحث مين من أصدقائك متصل الآن (نفس معيار "المتصلون الآن" بلوحة التحكم: نبضة activeSince خلال
// آخر ٣ دقائق) ويعرضهم بقائمة تُدعى منها كل وحد بضغطة، عبر sendInvite الموجودة أصلاً — تُستدعى من زر اللوبي
async function showOnlineFriendsPanel(){ // FIX — أعيد بناؤها نافذةً منبثقة حقيقية (خلفية معتمة + بطاقة وسط الشاشة + زر إغلاق) بدل اللوحة المطوية
  if(window.MajabeedFriendPresence)return window.MajabeedFriendPresence.showFriends();
  const old=document.getElementById('onlineFriendsModal'); if(old)old.remove(); // FIX
  const ov=document.createElement('div'); ov.id='onlineFriendsModal'; // FIX
  ov.style.cssText='position:fixed;inset:0;z-index:900;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center;padding:24px'; // FIX
  ov.onclick=e=>{ if(e.target===ov)ov.remove(); }; // FIX — لمسة خارج البطاقة تغلق
  const card=document.createElement('div'); // FIX
  card.style.cssText='width:100%;max-width:340px;max-height:70vh;display:flex;flex-direction:column;background:linear-gradient(#243318,#1a2612);border:1.5px solid rgba(204,219,178,.25);border-radius:20px;box-shadow:0 14px 40px rgba(0,0,0,.55);overflow:hidden'; // FIX
  card.innerHTML=`<div style="display:flex;align-items:center;gap:8px;padding:13px 16px;border-bottom:1px solid rgba(255,255,255,.08)">
      <span style="flex:1;color:#f9f4ed;font-weight:800;font-size:15px">👥 الأصدقاء المتصلون الآن</span>
      <button id="ofmClose" style="background:rgba(255,255,255,.1);color:#ccdbb2;border:none;border-radius:999px;width:30px;height:30px;font-size:15px;font-weight:800;cursor:pointer">✕</button>
    </div>
    <div id="ofmBody" style="flex:1;overflow-y:auto;scrollbar-width:none;padding:8px 14px 14px"><div style="text-align:center;color:#b9caa2;font-weight:700;font-size:12.5px;padding:16px">...جارٍ البحث</div></div>`; // FIX
  ov.appendChild(card); document.body.appendChild(ov); // FIX
  card.querySelector('#ofmClose').onclick=()=>ov.remove(); // FIX
  const body=card.querySelector('#ofmBody'); // FIX
  const friends=FR.list().filter(f=>f.uid); // NEW CODE
  if(!friends.length){ body.innerHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:12.5px;padding:16px">ما عندك أصدقاء مضافين بعد</div>'; return; } // FIX
  if(!(await ensureFB())){ if(document.getElementById('onlineFriendsModal'))body.innerHTML='<div style="text-align:center;color:var(--mut);font-size:12.5px;padding:16px">تعذّر الاتصال</div>'; return; } // FIX
  const ONLINE_STALE_MS=3*60*1000; // NEW CODE — نفس معيار لوحة التحكم بالضبط، للاتساق
  const now=Date.now(); // NEW CODE
  const results=await Promise.all(friends.map(async f=>{ // NEW CODE
    try{ const doc=await uiCostDoc('players/'+f.uid); // NEW CODE
      const since=doc.exists?(doc.data().activeSince||0):0; // NEW CODE
      return {...f, online:since&&(now-since)<ONLINE_STALE_MS}; // NEW CODE
    }catch(e){ return {...f, online:false}; } // NEW CODE
  })); // NEW CODE
  if(!document.getElementById('onlineFriendsModal'))return; // FIX — أغلقها أثناء البحث
  const online=results.filter(f=>f.online); // NEW CODE
  if(!online.length){ body.innerHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:12.5px;padding:16px">ولا صديق متصل الآن</div>'; return; } // FIX — المتصلون فقط يُعرضون بطلبك
  body.innerHTML=''; // FIX
  for(const f of online){ // NEW CODE
    const row=document.createElement('div'); // NEW CODE
    row.style.cssText='display:flex;align-items:center;gap:8px;padding:8px 2px;border-bottom:1px solid rgba(255,255,255,.05)'; // FIX
    row.innerHTML=`<span style="width:36px;height:36px;border-radius:50%;overflow:hidden;flex:none;position:relative">${avatarHTML(f.ava,36)}<span style="position:absolute;bottom:-1px;left:-1px;width:10px;height:10px;border-radius:50%;background:#6fbf5e;box-shadow:0 0 0 2px #1a2612"></span></span>
      <span style="flex:1;text-align:right;color:#f9f4ed;font-weight:700;font-size:13.5px">${esc(f.name)}</span>
      <button style="background:linear-gradient(#e2925c,#d67f48);color:#fff7ef;border:none;border-radius:999px;padding:7px 15px;font-family:var(--fb);font-weight:800;font-size:12px;cursor:pointer">دعوة</button>`; // NEW CODE
    row.querySelector('button').onclick=()=>{ sendInvite(f.pid,f.name); row.querySelector('button').textContent='أُرسلت ✓'; row.querySelector('button').disabled=true; }; // NEW CODE
    body.appendChild(row); // NEW CODE
  } // NEW CODE
}
/* طلبات الصداقة */
const FREQ={list:()=>{try{return JSON.parse(localStorage.getItem('wb-freq')||'[]')}catch(e){return[]}},
  save(l){localStorage.setItem('wb-freq',JSON.stringify(l.slice(0,10)))}};
function addFriendRequest(pid,name){
  if(FR.list().some(f=>f.pid===pid))return;
  const l=FREQ.list().filter(r=>r.pid!==pid);
  l.unshift({pid,name,ts:Date.now()});FREQ.save(l);
  toast2('طلب صداقة جديد من '+name);
  if(!document.querySelector('#friends').classList.contains('hidden'))renderFriends();
}
function sendFriendReq(code){
  code=(code||'').trim().replace(/^#/,'').replace(/^p-/,'');
  if(code.length<6){toast2('رمز غير صحيح — اطلب من صديقك رمزه من ملفه الشخصي');return}
  if(code===myCode()){toast2('هذا رمزك أنت 😄');return}
  const from=(localStorage.getItem('wb-name')||'لاعب').slice(0,4);
  inbSend('p-'+code,'‡'+myCode()+'‡'+from,'أُرسل طلب الصداقة ✓',null);
}
function acceptFriend(pid,name){
  FR.add(pid,name);
  const l=FREQ.list().filter(r=>r.pid!==pid);FREQ.save(l);
  const from=(localStorage.getItem('wb-name')||'لاعب').slice(0,4);
  inbSend(pid,'¤'+myCode()+'¤'+from,null,null);
  renderFriends();
}
function rejectFriend(pid){FREQ.save(FREQ.list().filter(r=>r.pid!==pid));renderFriends()}
/* حضور حي: كشط سريع لبريد الصديق — متصل إذا عنده اتصال قائم */
const PRES={};
function probePresence(pid){
  return new Promise(res=>{
    let done=false;
    const fin=v=>{if(!done){done=true;PRES[pid]=v;res(v)}};
    try{
      const ws=new WebSocket(inbUrl('inb-'+pid));
      const to=setTimeout(()=>{try{ws.close()}catch(e){};fin(false)},3000);
      ws.onopen=()=>ws.send(JSON.stringify({type:'join',playerId:'iv-'+myCode()}));
      ws.onmessage=e=>{
        let m;try{m=JSON.parse(e.data)}catch(x){return}
        if(m.type==='state'){clearTimeout(to);const on=(m.connected||0)>=2;try{ws.close()}catch(e){};fin(on)}
      };
      ws.onerror=()=>{clearTimeout(to);fin(false)};
    }catch(e){fin(false)}
  });
}
function agoAr(ts){
  const m=Math.floor((Date.now()-ts)/60000);
  if(m<2)return 'قبل لحظات'; if(m<60)return 'قبل '+m+' دقيقة';
  const h=Math.floor(m/60); if(h<24)return 'قبل '+(h===1?'ساعة':h+' ساعات');
  const d=Math.floor(h/24); return d===1?'أمس':'قبل '+d+' أيام';
}
let friendStatusSerial=0;
function friendGame(){return 'majabeed';}
async function watchFriendInGame(uid,game){
  if(game!==friendGame())return;
  if(ONL.active||MATCH.on){toast2('غادر الجلسة الحالية قبل المشاهدة');return;}
  const account=FB.user?.uid;
  try{if(!(await ensureFB()))return;const doc=await FB.db.collection('players').doc(uid).get({source:'server'}),d=doc.exists?doc.data():{};
    if(friendGame()!==game||FB.user?.uid!==account||$('#friends').classList.contains('hidden')||ONL.active||MATCH.on)return;
    const activity=window.MajabeedFriendPresence.classify(d);
    if(!d.activeRoom||d.activeGame==='baloot'||!activity.fresh||!['playing','table'].includes(activity.key)){toast2('الصديق لم يعد يلعب مجابيد');return;}joinRoomFromChat(d.activeRoom,false);
  }catch(_){toast2('تعذّر تحديث حالة الصديق');}
}
async function refreshFriendsActiveStatus(fl,force=false){
  const serial=++friendStatusSerial,game=friendGame(),uid=FB.user?.uid,generation=UI_COST.generation;
  const current=()=>serial===friendStatusSerial&&uid===FB.user?.uid&&generation===UI_COST.generation&&game===friendGame();
  if(!uid||!(await ensureFB())||!current())return;
  const pending=fl.filter(f=>f.uid);let failed=0;
  // Limit concurrent reads even after loading additional pages.
  await Promise.all(Array.from({length:Math.min(6,pending.length)},async()=>{
    while(pending.length&&current()){
      const f=pending.shift(),cached=UI_FRIEND_PROFILES.get(f.uid);
      if(!force&&cached?.owner===uid&&Date.now()-cached.at<30000)continue;
      try{
        const doc=await uiReadPlayerProfile(f.uid);if(!current())return;
        if(!doc.exists){UI_FRIEND_PROFILES.delete(f.uid);continue;}
        if(doc.exists){const d=doc.data();UI_FRIEND_PROFILES.set(f.uid,{owner:uid,at:Date.now(),activity:window.MajabeedFriendPresence?.classify(d),identity:{name:d.name||f.name,username:d.username||d.username_lc||f.username,ava:d.avatar||f.ava},room:d.activeGame!=='baloot'&&d.activeRoom&&!(d.activeSince&&d.activeSince<Date.now()-10800000)?d.activeRoom:null});}
      }catch(_){if(current()){failed++;const cached=UI_FRIEND_PROFILES.get(f.uid);UI_FRIEND_PROFILES.set(f.uid,{owner:uid,at:0,identity:cached?.owner===uid?cached.identity:null,activity:{key:'unknown',label:'الحالة غير متاحة'},room:null});}}
    }
  }));
  if(!current())return;
  if(!current()||$('#friends').classList.contains('hidden'))return;
  for(const old of fl){
    if(!FR.list().some(f=>f.uid===old.uid&&f.pid===old.pid))continue;
    const f=uiFriendIdentity(old),room=UI_FRIEND_PROFILES.get(f.uid)?.room;
    const row=document.querySelector('.frRow[data-fpid="'+CSS.escape(f.pid)+'"]');if(row)row.outerHTML=frRow(f,room,game);
  }
  window.MajabeedQuickFriends?.refresh();
  const status=$('#frRefreshStatus');if(status)status.textContent=failed?'تعذّر تحديث بعض الأصدقاء؛ أعد المحاولة.':'';
}
function frRow(f,activeRoom,game=friendGame()){
  const ava=f.ava||'🎭',uid=esc(f.uid||''),pid=esc(f.pid||''),name=esc(f.name||'لاعب');
  const profile=f.uid?' data-friend-profile="'+uid+'" aria-label="فتح ملف '+name+'"':'';
  const cached=UI_FRIEND_PROFILES.get(f.uid);
  const info=cached?.owner===FB.user?.uid?cached?.activity:null;
  const activity=window.MajabeedFriendPresence?.badge(info||{key:'unknown',label:'الحالة غير متاحة'})||'';
  const identity='<'+(f.uid?'button type="button"':'div')+' class="frIdentity"'+profile+'><span class="fAva">'+avatarHTML(ava,48)+'</span><span class="fBody"><span class="fNm">'+name+'</span>'+(f.username?'<bdi class="frHandle">@'+esc(f.username)+'</bdi>':'')+activity+'</span>'+'</'+(f.uid?'button':'div')+'>';
  const canWatch=!!activeRoom&&!!info?.fresh&&['playing','table'].includes(info.key);
  const watch=canWatch?'<button type="button" class="frBtn watch" data-watch="'+esc(activeRoom)+'" data-game="majabeed" data-uid="'+uid+'">مشاهدة</button>':'';
  const dm=f.uid?'<button type="button" class="frBtn" data-dm="'+pid+'" data-nm="'+name+'" data-uid="'+uid+'">مراسلة</button>':'';
  const invite='<button type="button" class="frBtn inv" data-inv="'+pid+'" data-nm="'+name+'" data-uid="'+uid+'">دعوة للعب</button>';
  const remove='<button type="button" class="frBtn frRemove" data-remove-friend="'+uid+'">حذف الصديق</button>';
  const roomInvite=f.uid?'<button type="button" class="frBtn" hidden data-quick-invite="'+uid+'">دعوة</button>':'';
  const menu=f.uid?'<details><summary aria-label="خيارات '+name+'">⋯</summary><div class="frExtra">'+dm+invite+remove+'</div></details>':'';
  return '<article class="frRow frCard" data-fpid="'+pid+'" data-friend-search="'+esc([f.name,f.username].filter(Boolean).join(' '))+'">'+identity+'<span class="frPrimary">'+roomInvite+watch+(canWatch?dm.replace('<button ','<button hidden '):dm||invite)+'</span>'+menu+'</article>';
}
const UI_FRIEND_REMOVALS=new Set();
function confirmRemoveFriend(uid){
  if(document.getElementById('uiFriendRemove'))return;
  const friend=FR.list().find(f=>f.uid===uid),account=FB.user?.uid;
  if(!friend||!account)return;
  const key=account+':'+uid;
  if(UI_FRIEND_REMOVALS.has(key)){toast2('جارٍ حذف هذا الصديق…');return;}
  const trigger=document.activeElement,overlay=document.createElement('div');
  overlay.id='uiFriendRemove';overlay.className='uiFriendRemove';
  overlay.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="uiFriendRemoveTitle" aria-describedby="uiFriendRemoveDesc"><h2 id="uiFriendRemoveTitle">حذف صديق</h2><p id="uiFriendRemoveDesc">هل تريد حذف <b>'+esc(friend.name)+'</b> من الأصدقاء؟<br>تُزال الصداقة من قائمتكما، وتبقى الرسائل السابقة.</p><p class="uiFriendRemoveStatus" role="status" aria-live="polite"></p><div class="uiFriendRemoveActions"><button type="button" data-remove-cancel>إلغاء</button><button type="button" data-remove-confirm>حذف الصديق</button></div></section>';
  const cancel=overlay.querySelector('[data-remove-cancel]'),confirmBtn=overlay.querySelector('[data-remove-confirm]'),status=overlay.querySelector('[role="status"]');
  let pending=false;
  function close(){if(!overlay.isConnected)return;overlay.remove();if(trigger?.isConnected)trigger.focus();}
  cancel.onclick=close;
  overlay.onclick=e=>{if(e.target===overlay)close();};
  overlay.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();close();}
    if(e.key==='Tab'){e.preventDefault();(document.activeElement===cancel&&!pending?confirmBtn:cancel).focus();}
  };
  confirmBtn.onclick=async()=>{
    if(pending)return;
    if(FB.user?.uid!==account){close();return;}
    if(!FR.list().some(f=>f.uid===uid)){close();renderFriends();return;}
    pending=true;UI_FRIEND_REMOVALS.add(key);confirmBtn.disabled=true;cancel.textContent='إغلاق';status.textContent='جارٍ حذف الصديق… يمكنك إغلاق النافذة.';cancel.focus();
    try{
      await WBMsg.removeFriend(uid);
      close();
      if(FB.user?.uid===account){renderFriends();toast2('تم حذف الصديق');}
    }catch(error){
      if(FB.user?.uid!==account){close();return;}
      pending=false;confirmBtn.disabled=false;cancel.textContent='إلغاء';
      status.textContent=error?.code==='permission-denied'?'تعذّر الحذف بسبب صلاحيات الحساب. تواصل مع الدعم.':navigator.onLine===false?'اتصل بالإنترنت ثم أعد المحاولة':'تعذّر حذف الصديق. حاول مرة أخرى.';
      if(overlay.isConnected)confirmBtn.focus();else toast2(status.textContent);
    }finally{UI_FRIEND_REMOVALS.delete(key);}
  };
  document.body.appendChild(overlay);cancel.focus();
}
// Delegation survives live presence replacing a friend row with its playing state.
$('#frBody').addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.disabled||!e.currentTarget.contains(b))return;
  if(b.dataset.removeFriend)confirmRemoveFriend(b.dataset.removeFriend);
  else if(b.dataset.friendProfile)viewPublicProfile(b.dataset.friendProfile);
  else if(b.dataset.watch)watchFriendInGame(b.dataset.uid,b.dataset.game);
  else if(b.hasAttribute('data-inv'))fbSendInvite(b.dataset.inv,b.dataset.nm,b.dataset.uid);
  else if(b.hasAttribute('data-dm')){openChat();openDM(b.dataset.dm,b.dataset.nm,b.dataset.uid);}
});
let FB_FREQS=[];   // طلبات الصداقة الواردة عبر Firebase
function renderFriends(){
  const body=$('#frBody');body.innerHTML='';
  const reqs=FB_FREQS, fl=FR.list();
  if(reqs.length){
    for(const r of reqs)body.insertAdjacentHTML('beforeend',
      `<div class="frRow req" data-friend-search="${esc([r.fromName,r.fromUser].filter(Boolean).join(' '))}"><div class="fAva">${avatarHTML(r.fromAva||'🎭',44)}</div>
       <div class="fBody"><div class="fNm">${esc(r.fromName||'لاعب')}</div><div class="fSt" style="direction:ltr;text-align:right">@${esc(r.fromUser||'')}</div></div>
       <button class="frBtn acc" data-facc="${r.fromUid}" data-nm="${esc(r.fromName||'لاعب')}" data-un="${esc(r.fromUser||'')}">قبول</button>
       <button class="frBtn x" data-frej="${r.fromUid}">✕</button></div>`);
  }
  if(fl.length){
    for(const old of fl){const f=uiFriendIdentity(old),cached=UI_FRIEND_PROFILES.get(f.uid);body.insertAdjacentHTML('beforeend',frRow(f,cached?.owner===FB.user?.uid?cached?.room:null));}
    refreshFriendsActiveStatus(fl);
  }
  uiCostMoreButton(body,'friends');uiCostMoreButton(body,'requests');
  window.MajabeedQuickFriends?.refresh();
  body.querySelectorAll('[data-facc]').forEach(b=>b.onclick=()=>acceptFbFriend(b.dataset.facc,b.dataset.nm,b.dataset.un));
  body.querySelectorAll('[data-frej]').forEach(b=>b.onclick=()=>{ WBMsg.clearFriendReq(b.dataset.frej); });
}
// قبول طلب صداقة: اكتب الصداقة للطرفين في Firebase (تتزامن على كل الأجهزة)
async function acceptFbFriend(fromUid, name, user){
  toast2('جارٍ القبول...');
  if(!(await ensureFB()))return;
  // اجلب صورة الطرف الآخر من ملفه إن أمكن
  let ava='🎭';
  try{ const doc=await FB.db.collection('players').doc(fromUid).get(); if(doc.exists)ava=doc.data().avatar||'🎭'; }catch(e){}
  await WBMsg.addFriendship(fromUid, name, user, ava);
  await WBMsg.clearFriendReq(fromUid);
  toast2('أصبحتما صديقين ✓');
}
function openFriends(){
  show('friends'); renderFriends(); mountNav('friends','friends');
  startFriendReqListener();
}
let _freqListening=false;
function startFriendReqListener(){
  if(!FB.ready||!FB.user||document.hidden)return;
  if(_freqListening)return; _freqListening=true;
  WBMsg.listenFriendReqs(reqs=>{
    // لو الطلب من شخص هو صديقي أصلاً → اقبله تلقائياً (الطلب العكسي) ونظّفه
    const myFriends=FR.list();
    let auto=false;
    reqs.forEach(r=>{ if(myFriends.some(f=>f.uid===r.fromUid)){ WBMsg.clearFriendReq(r.fromUid); auto=true; } });
    FB_FREQS=reqs.filter(r=>!myFriends.some(f=>f.uid===r.fromUid));
    if(typeof uiNavSetBadge==='function')uiNavSetBadge('friends',FB_FREQS.length);
    if(!document.querySelector('#friends').classList.contains('hidden'))renderFriends();
    // إشعار لو في طلب جديد
    if(FB_FREQS.length&&!auto){ try{SFX.tick&&SFX.tick()}catch(e){} }
  });
}
$('#frX').onclick=()=>goHome();
$('#frAdd').onclick=()=>openAddFr();
$('#frRefresh').onclick=async()=>{const b=$('#frRefresh');b.disabled=true;$('#frRefreshStatus').textContent='جارٍ تحديث الأصدقاء…';try{await refreshFriendsActiveStatus(FR.list(),true);}finally{b.disabled=false;}};

/* ================= شاشة إضافة صديق ================= */
const AF={
  tab:'players',sent:new Set(),
  recent(){
    try{
      const values=JSON.parse(localStorage.getItem('wb-friend-search:'+FB.user?.uid)||'[]');
      return Array.isArray(values)?values.filter(q=>typeof q==='string').slice(0,6):[];
    }catch(_){return [];}
  },
  saveRecent(values){
    if(FB.user?.uid)try{localStorage.setItem('wb-friend-search:'+FB.user.uid,JSON.stringify(values.slice(0,6)));}catch(_){}
  },
  pushRecent(q){AF.saveRecent([q,...AF.recent().filter(x=>x!==q)]);}
};
function openAddFr(){
  $('#afMyCode').textContent=myUsername()?('@'+myUsername()):'(لم تُعيّن اسم مستخدم)';
  clearTimeout(afSearchTimer);$('#afSearch').value='';AF.sent.clear();
  renderAfResults('');
  show('addfr');
  setTimeout(()=>$('#afSearch').focus(),150);
}
function renderAfRecent(){
  const el=$('#afRecent');el.replaceChildren();
  const recent=AF.recent();
  $('#afRecentWrap').hidden=!!$('#afSearch').value.trim()||!recent.length;
  for(const q of recent){
    const chip=document.createElement('span');chip.className='afChip';
    const use=document.createElement('button');use.type='button';use.textContent=q;
    use.onclick=()=>{$('#afSearch').value=q;renderAfResults(q);};
    const remove=document.createElement('button');remove.type='button';remove.textContent='×';
    remove.setAttribute('aria-label','حذف البحث '+q);
    remove.onclick=()=>{AF.saveRecent(AF.recent().filter(x=>x!==q));renderAfRecent();};
    chip.append(use,remove);el.append(chip);
  }
}
function renderAfResults(q){
  const requestId=AF.searchId=(AF.searchId||0)+1;
  const el=$('#afResults'),status=$('#afStatus'),account=FB.user?.uid;
  el.replaceChildren();status.textContent='';
  q=(q||'').trim();
  renderAfRecent();
  if(!q){status.textContent='ابحث عن لاعب باسمه أو باسم المستخدم';return;}
  // FIX — بحث بالاسم واسم المستخدم معاً (كان يوزرنيم فقط؛ أي بحث بالاسم كان يُرفض فوراً برسالة خطأ بلا أي محاولة)
  const uname=q.replace(/^@/,'').trim().toLowerCase();
  const nameQ=q.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const wantUsername=/^[a-z0-9_]{3,16}$/.test(uname);
  const wantName=nameQ.length>=2;
  if(!wantUsername&&!wantName){
    status.textContent='اكتب حرفين على الأقل للبحث بالاسم، أو اسم مستخدم صحيح (٣-١٦ حرفاً إنجليزياً/أرقاماً/_)';
    return;
  }
  status.textContent='جارٍ البحث...';
  (async()=>{
    try{
      await ensureFB();
      const tasks=[];
      const players=FB.db.collection('players');
      if(wantUsername)tasks.push(players.where('username_lc','==',uname).limit(10).get());
      if(wantName){
        tasks.push(players.where('name_lc','>=',nameQ).where('name_lc','<=',nameQ+'\uf8ff').limit(15).get());
        // Legacy accounts may not have name_lc. Query indexed display names as well.
        const variants=new Set([q,nameQ,nameQ.replace(/\b[a-z]/g,c=>c.toUpperCase()),nameQ.toUpperCase()]);
        for(const name of variants)tasks.push(players.where('name','>=',name).where('name','<=',name+'\uf8ff').limit(15).get());
      }
      const results=await Promise.allSettled(tasks);
      if(requestId!==AF.searchId||account!==FB.user?.uid)return;
      const successful=results.filter(r=>r.status==='fulfilled');
      if(!successful.length)throw new Error('Search unavailable');
      const seen=new Set(); const docs=[];
      for(const {value:snap} of successful)snap.forEach(doc=>{
        if(doc.id!==account&&!seen.has(doc.id)){seen.add(doc.id);docs.push(doc);}
      });
      docs.sort((a,b)=>{
        const exact=d=>[d.data().name,d.data().name_lc,d.data().username_lc].some(n=>String(n||'').toLowerCase()===nameQ);
        return Number(exact(b))-Number(exact(a));
      });
      el.replaceChildren();status.textContent='';
      if(!docs.length){ status.textContent='ما فيه نتائج مطابقة'; return; }
      docs.forEach(doc=>{
        const d=doc.data(), uid=doc.id;
        const already=FR.list().some(f=>f.uid===uid||(!f.uid&&f.pid==='p-'+uid.slice(0,10)));
        const pending=hasSentReq(uid);
        const row=document.createElement('article');
        row.className='frRow frCard';
        const identity=document.createElement('button');
        identity.type='button';identity.className='frIdentity';
        identity.setAttribute('aria-label','فتح ملف '+(d.name||'لاعب'));
        const handle=d.username||d.username_lc;
        identity.innerHTML='<span class="fAva">'+avatarHTML(d.avatar,42)+'</span><span class="fBody"><span class="fNm">'+esc(d.name||'لاعب')+'</span>'+
          (handle?'<bdi class="frHandle">@'+esc(handle)+'</bdi>':'')+rankBadgeHTML(d.rank||0,10)+'</span>';
        applyRankColor(identity.querySelector('.fAva'),d.rank||0);
        identity.onclick=()=>{if(FB.user?.uid===account){AF.pushRecent(q);viewPublicProfile(uid);}};
        const btn=document.createElement('button');
        btn.type='button';btn.className='afAction';
        btn.disabled=already||pending;
        btn.textContent=already?'صديق ✓':pending?'طلب مُرسل ✓':'إضافة';
        btn.onclick=async()=>{
          if(btn.disabled||FB.user?.uid!==account)return;
          btn.disabled=true;btn.textContent='جارٍ الإرسال…';
          let ok=false;
          try{ok=await WBMsg.sendFriendReq(uid);}catch(_){}
          if(FB.user?.uid!==account)return;
          if(ok){markReqSent(uid);AF.pushRecent(q);btn.textContent='طلب مُرسل ✓';}
          else{btn.disabled=false;btn.textContent='إضافة';toast2('تعذّر إرسال الطلب، حاول مرة ثانية');}
        };
        row.append(identity,btn);el.appendChild(row);
      });
    }catch(e){ if(requestId!==AF.searchId||account!==FB.user?.uid)return; status.textContent='تعذّر البحث — تحقّق من اتصالك'; }
  })();
}
$('#afBack').onclick=()=>{clearTimeout(afSearchTimer);AF.searchId++;openFriends();};
let afSearchTimer;
$('#afSearch').addEventListener('input',()=>{
  clearTimeout(afSearchTimer); AF.searchId++;
  const q=$('#afSearch').value;
  if(!q.trim()){renderAfResults('');return;}
  afSearchTimer=setTimeout(()=>renderAfResults(q),280);
});
document.querySelectorAll('.afTab').forEach(t=>t.onclick=()=>{
  AF.tab=t.dataset.t;
  document.querySelectorAll('.afTab').forEach(x=>{const on=x===t;x.classList.toggle('on',on);
    x.style.background=on?'var(--clay)':'transparent';x.style.color=on?'#fff':'var(--mut)';x.style.fontWeight=on?'800':'700'});
  renderAfResults($('#afSearch').value);
});

$('#hProfBtn').onclick=()=>openProfile();
// NEW CODE — حذفنا $('#hChat').onclick — الزر نفسه اتحذف من الترويسة العلوية، الدردشة صارت بالشريط السفلي فقط
$('#hDaily').onclick=()=>{SFX.tick();showRewardChoice()};
$('#hGoldBtn').onclick=()=>{SFX.tick();if(uiHomeWalletHasPending()){uiHomeWalletResume(true);pullServerStats(0);return;}openShop('gold')};
if(!SHOW_GOLD_PURCHASES){ const plus=document.querySelector('#hGoldBtn b'); if(plus)plus.style.display='none'; } // NEW CODE — يخفي إشارة "+" (تلمّح لعملية شراء) طالما المتجر مقفل — لا يترك زراً يبدو تفاعلياً بلا وظيفة
$('#setupBack').onclick=()=>goHome();

/* توجيه البدء */

// فتح رابط دعوة مباشرة
(function(){let p=localStorage.getItem('wb-player-id');
  if(!p){p='p-'+Math.random().toString(36).slice(2,10);localStorage.setItem('wb-player-id',p)}
  // FIX — حُذف الرصيد الوهمي (500 محلية بلا وجود سيرفري): منحة الترحيب الحقيقية (300) تُمنح سيرفرياً عند الدخول بحساب
  if(!localStorage.getItem('wb-welcomed'))localStorage.setItem('wb-welcomed','1');
})();
checkPaymentReturn(); // NEW CODE — يفحص عودة من صفحة دفع Paymob (إن وُجدت) ويحدّث الرصيد المعروض
// V381: invitation URL is read when auth resolves, never replayed after cancellation.
function versionLt(a,b){ // هل a أقدم من b؟ مقارنة عددية بالأجزاء (1.9.0 < 1.10.0)
  const pa=String(a||'0').split('.').map(n=>parseInt(n,10)||0);
  const pb=String(b||'0').split('.').map(n=>parseInt(n,10)||0);
  for(let i=0;i<Math.max(pa.length,pb.length);i++){
    const x=pa[i]||0,y=pb[i]||0;
    if(x<y)return true; if(x>y)return false;
  }
  return false;
}
async function checkForceUpdate(){
  try{
    if(!(await ensureFB())||!FB.db)return false;
    const doc=await FB.db.collection('config').doc('version').get();
    if(!doc.exists)return false;
    const d=doc.data();
    if(!d.force||!d.min_required)return false;
    if(!versionLt(APP_VERSION,d.min_required))return false;
    showForceUpdateModal(d);
    return true;
  }catch(e){ return false; }
}
function showForceUpdateModal(d){
  $('#fuCurrent').textContent=APP_VERSION;
  $('#fuNew').textContent=d.latest_version||d.min_required;
  $('#fuMsg').textContent=d.message||'فضلاً قم بتحميل أحدث نسخة واستمتع بالخصائص الجديدة.';
  const url=isIOSDevice()?(d.url_ios||d.url_android):(d.url_android||d.url_ios);
  $('#fuBtn').onclick=()=>{ if(url)location.href=url; };
  $('#forceUpdate').classList.remove('hidden');
}
function isIOSDevice(){ return /iPhone|iPad|iPod/.test(navigator.userAgent); }
async function bootTo(){
  window.MajabeedBoot?.set('connecting');
  // انتظر تحميل Firebase (قد يتأخّر على شبكات بطيئة)
  const ok=await ensureFB();
  window.MajabeedBoot?.set(ok?'account':'error');
  if(await checkForceUpdate())return; // تحديث إجباري — النافذة تغطي الشاشة، لا داعي نكمّل الإقلاع
  if(!ok){
    // فشل تحميل Firebase تماماً — لن يصل أي ردّ مصادقة أبداً بهذي الحالة، فحُلّ الوعد الآن كي ما ينتظره أحد للأبد
    FB._resolveAuthReady(null);
    // أظهر الترحيب والزر (الأزرار ستعيد المحاولة عند الضغط)
    const lb=$('#wLogin'), ld=$('#wLoading');
    if(lb)lb.style.display='';
    if(ld)ld.style.display='';
    show('welcome');
    return;
  }
  // عالج نتيجة العودة من Google (بعد إعادة التوجيه على الجوّال) — نستدعي afterAuth مباشرة هنا
  // (onAuthStateChanged وحده كان يتجاوز شاشة إكمال الحساب الجديد لمستخدمي Google على الجوّال)
  startActiveSessionsListener(); // NEW CODE — قائمة الجلسات النشطة: تبدأ فور جاهزية Firebase، بغض النظر عن تسجيل الدخول (قراءة عامة مسموحة للجميع)
  syncSystemMessages(); // NEW CODE — رسائل النظام من لوحة التحكم: نفس المنطق، قراءة عامة
  // NEW CODE — استقبال دخول التطبيق (browser-relay): التطبيق فتحنا بـ?glogin=<رمز ربط> — مهمتنا الوحيدة:
  // دخّل المستخدم بجوجل (المسار الوبي الشغّال أصلاً بالمتصفح)، سلّم هويته الموثّقة للسيرفر تحت رمز الربط،
  // واعرض "ارجع للتطبيق". ما ندخله واجهة اللعب هنا إطلاقاً — هذي نافذة عبور مؤقتة فقط.
  // FIX — رمز الربط ينتقل فوراً من الرابط لتخزين الجلسة (بمهلة ١٠ دقائق) ويُمسح من الرابط من أول لحظة:
  // يبقى حياً عبر ذهاب/عودة إعادة التوجيه (تخزين الجلسة يخص التبويب نفسه)، والرابط نظيف من البداية —
  // فما يعود ممكناً أصلاً أن "يتلوث" التبويب بوضع الربط لأي استخدام لاحق مهما صار.
  const _glRaw=new URLSearchParams(location.search).get('glogin')||''; // NEW CODE
  if(_glRaw){ try{sessionStorage.setItem('wb-glogin',JSON.stringify({h:_glRaw,ts:Date.now()}));}catch(_){} try{history.replaceState(null,'',location.pathname);}catch(_){} } // FIX
  let GLOGIN=''; // FIX
  try{ const s=JSON.parse(sessionStorage.getItem('wb-glogin')||'null'); // FIX
    if(s&&s.h&&/^[A-Za-z0-9_-]{16,64}$/.test(s.h)&&(Date.now()-(s.ts||0))<10*60*1000)GLOGIN=s.h; // FIX — تجاهل أي رمز أقدم من ١٠ دقائق (بقايا محاولة قديمة ما اكتملت)
  }catch(_){} // FIX
  function showGloginScreen(ok){ // NEW CODE
    try{sessionStorage.removeItem('wb-glogin');}catch(_){} // FIX — انتهى دور رمز الربط نهائياً (الرابط نظيف من لحظة التحميل أصلاً) — التبويب رجع تبويب موقع عادي بالكامل
    window._GLOGIN_ACTIVE=false; // FIX — أي دخول لاحق بنفس التبويب يتصرف طبيعياً تماماً
    const d=document.createElement('div'); // NEW CODE
    d.style.cssText='position:fixed;inset:0;z-index:9999;background:#14180d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;text-align:center'; // NEW CODE
    d.innerHTML=ok // NEW CODE
      ?'<div style="font-size:52px">✓</div><div style="color:#ccdbb2;font-weight:800;font-size:20px">تم تسجيل الدخول بنجاح</div><div style="color:#8a9678;font-weight:700;font-size:14px">ارجع الآن لتطبيق مجابيد — دخولك بيكتمل تلقائياً خلال ثانية</div>' // NEW CODE
      :'<div style="font-size:52px">✕</div><div style="color:#e2925c;font-weight:800;font-size:20px">تعذّر إكمال الربط</div><div style="color:#8a9678;font-weight:700;font-size:14px">ارجع للتطبيق واضغط زر Google من جديد</div>'; // NEW CODE
    const b=document.createElement('button'); // FIX — مخرج لمن يبي يكمل بالمتصفح بدل التطبيق: تحديث نظيف بلا وضع الربط
    b.textContent='أو تابع اللعب من المتصفح'; // FIX
    b.style.cssText='margin-top:10px;background:rgba(255,255,255,.1);color:#ccdbb2;border:1.5px dashed rgba(204,219,178,.4);border-radius:12px;padding:10px 18px;font-family:inherit;font-weight:800;font-size:13px;cursor:pointer'; // FIX
    b.onclick=()=>location.replace(location.pathname); // FIX
    d.appendChild(b); // FIX
    document.body.appendChild(d); // NEW CODE
  } // NEW CODE
  async function gloginFinish(user){ // NEW CODE — تُرجع true لو نحن بوضع glogin (المستدعي يوقف تدفقه العادي)
    if(!GLOGIN)return false; // NEW CODE
    if(gloginFinish._done)return true; gloginFinish._done=true; // NEW CODE — مرة واحدة مهما تعددت مصادر النداء
    try{ // NEW CODE
      const result=await (UI_GOOGLE_AUTH_RESULT||googleRedirectResult).catch(()=>null);
      if(FB.auth.currentUser?.uid!==user.uid){gloginFinish._done=false;return true;}
      const newAccount=result?.user?.uid===user.uid&&result.additionalUserInfo?.isNewUser===true;
      const idToken=await user.getIdToken(); // NEW CODE
      if(FB.auth.currentUser?.uid!==user.uid){gloginFinish._done=false;return true;}
      const r=await fetch('https://'+GAME_SRV+'/auth/app-handoff',{method:'POST', // NEW CODE
        headers:{'content-type':'application/json'},body:JSON.stringify({handoff:GLOGIN,idToken,...(newAccount?{newAccount:true}:{})})}); // Cosmetic tutorial hint, never an authorization or reward claim.
      const d=await r.json().catch(()=>({})); // NEW CODE
      showGloginScreen(!!(d&&d.ok)); // NEW CODE
    }catch(e){ showGloginScreen(false); } // NEW CODE
    return true; // NEW CODE
  } // NEW CODE
  let _redirectHandled=false;
  let _redirectChecked=false; // FIX — صار getRedirectResult محسوماً (بنتيجة أو بدون)؟ — بوابة شاشة الربط أدناه
  window._GLOGIN_ACTIVE=!!GLOGIN; // FIX — علم يقرأه doGoogle: بوضع الربط لا يدخل واجهة اللعب بعد نجاح المنبثقة — التسليم عبر مستمع حالة الدخول هنا
  function showGloginPrompt(){ // FIX — بديل الإطلاق التلقائي: المنبثقة تتطلب نقرة مستخدم حقيقية (المتصفح يحجبها بدونها) —
    // فنعرض شاشة ربط بزر واحد واضح؛ نقرته تعطي سياق النقرة الشرعي فتفتح المنبثقة وتُحسم بنفس الصفحة بلا أي مغادرة
    if(showGloginPrompt._done||!GLOGIN)return; showGloginPrompt._done=1; // FIX
    const d=document.createElement('div'); // FIX
    d.id='gloginPrompt'; // FIX
    d.style.cssText='position:fixed;inset:0;z-index:9998;background:#14180d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:30px;text-align:center'; // FIX
    d.innerHTML='<div style="font-size:44px">🎮</div><div style="color:#ccdbb2;font-weight:800;font-size:19px">إكمال دخول تطبيق مجابيد</div><div style="color:#8a9678;font-weight:700;font-size:13.5px">اضغط الزر وسجّل بحسابك — بعدها ارجع للتطبيق ودخولك بيكتمل تلقائياً</div>'; // FIX
    const b=document.createElement('button'); // FIX
    b.innerHTML='المتابعة بحساب Google'; // FIX
    b.style.cssText='background:#fff;color:#1a1a1a;border:none;border-radius:999px;padding:14px 26px;font-family:inherit;font-weight:800;font-size:16px;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.4)'; // FIX
    b.onclick=()=>{ doGoogle(); }; // FIX — نقرة حقيقية = المنبثقة مسموحة
    d.appendChild(b); document.body.appendChild(d); // FIX
  } // FIX
  const googleRedirectResult=FB.auth.getRedirectResult();
  googleRedirectResult.then(async(r)=>{
    _redirectChecked=true; // FIX
    if(r&&r.user){ _redirectHandled=true; if(await gloginFinish(r.user))return; await afterAuth(r.user,r.additionalUserInfo?.isNewUser===true); } // NEW CODE — glogin أولاً
    else if(GLOGIN&&!(FB.auth&&FB.auth.currentUser))showGloginPrompt(); // FIX — محسومة بلا مستخدم: اعرض شاشة الربط (بزرها) بدل أي إطلاق تلقائي
  }).catch(e=>{ _redirectChecked=true; if(GLOGIN&&!(FB.auth&&FB.auth.currentUser))showGloginPrompt(); try{toast2(authErr(e))}catch(x){} }); // FIX
  // راقب حالة الدخول: لا رئيسية إلا بحساب مسجّل (لا ضيف)
  FB.auth.onAuthStateChanged(async(user)=>{
    window.MajabeedTrophies?.accountChanged(user?.uid||null);
    if(FB.user?.uid!==user?.uid){window.MajabeedSessionChat?.resetMajabeed?.();uiStopVoices();uiFinishSpectatorJoin('',{cancel:false});}
    window.VipClient?.reset();
    FB._resolveAuthReady(user||null); // أول ردّ فعلي من Firebase عن حالة الدخول — أي كود منتظر يتحرر الآن بغضّ النظر عن afterAuth أدناه
    if(user){
      const gp=document.getElementById('gloginPrompt'); if(gp)gp.remove(); // FIX — دخل فعلاً: أزل شاشة الربط تحت شاشة "✓ تم"
      if(GLOGIN){ await gloginFinish(user); return; } // NEW CODE — مسجّل أصلاً بالمتصفح: سلّم الهوية فوراً بلا أي دخول جديد
      if(_appleSignInBusy||_appleHandledUid===user.uid)return; // Apple already owns this profile load.
      if(_redirectHandled)return; // already handled directly above — تجنّب التكرار
      await afterAuth(user);
      window.VipClient?.refresh().catch(()=>{});
    }else{
      uiCostReset(null);FB.user=null;
      if(typeof uiThemeSetAccount==='function')uiThemeSetAccount(null);
      window.MajabeedJokers?.account(null);
      _appleHandledUid=null;
      if(GLOGIN){ if(_redirectChecked)showGloginPrompt(); return; } // FIX — بوضع الربط: شاشة الربط فقط (بعد حسم العودة)، لا ترحيب عادي ولا أي إطلاق تلقائي
      // غير مسجّل: أظهر شاشة الترحيب مع زر الدخول
      window.MajabeedBoot?.set('ready');
      const lb=$('#wLogin'), ld=$('#wLoading');
      if(lb)lb.style.display='';
      if(ld)ld.style.display='none';
      show('welcome');
    }
  });
  // إعادة إرسال idToken الطازج للسيرفر تلقائيًا فور توفّره/تجدّده لأي طاولة متصلة الآن — يغطي انضمام كضيف
  // ثم تسجيل دخول أثناء الجلسة، وتجدّد Firebase للتوكن (كل ساعة تقريباً)، دون أي حاجة لإعادة اتصال WebSocket.
  // مسار مستقل عن withIdToken (ذاك يخدم رسائل جديدة تُنشأ الآن؛ هذا يدفع تحديثاً لاتصال قائم أصلاً)
  FB.auth.onIdTokenChanged(async(user)=>{
    if(!user||!ONL.active)return;
    const generation=ONL.generation,room=ONL.room;
    try{const idToken=await uiBoundedIdToken(user);if(oSessionCurrent(generation,room)&&FB.user===user)oSend({type:'auth',rankedProtocol:1,idToken,spectate:ONL.spectateOnly||undefined});}catch(e){}
  });
}
if(document.readyState==='complete')bootTo();
else window.addEventListener('load',bootTo);

/* بطاقات الغلاف */
(function hero(){
  const h=$('#hero');
  const demo=[{rank:14,suit:'♥'},{rank:JOKER,suit:'★'},{rank:10,suit:'♠'},{rank:13,suit:'♦'},{rank:7,suit:'♣'}];
  demo.forEach((c,i)=>{
    const el=cardEl(c,'mini');
    el.style.transform=`translateX(${(i-2)*-40}px) rotate(${(i-2)*9}deg)`;
    el.style.transformOrigin='bottom center';
    h.appendChild(el);
  });
})();
