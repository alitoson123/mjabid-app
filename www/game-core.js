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
const APP_VERSION='3.4.5';
for(const label of document.querySelectorAll('[data-loading-version]'))label.textContent=APP_VERSION; // V435: result ticket and authenticated match feedback.
const MJ_ISOLATED=window.MajabeedGameEnvironment.sandbox;
const FIREBASE_CONFIG = MJ_ISOLATED ? {
  "apiKey": "AIzaSyCHL_DN4ExFouBpg9aaR8IzbBI8tdEKNV4",
  "authDomain": "majabeed-sandbox.firebaseapp.com",
  "projectId": "majabeed-sandbox",
  "storageBucket": "majabeed-sandbox.firebasestorage.app",
  "messagingSenderId": "1052647251911",
  "appId": "1:1052647251911:web:eb102672851c08571a43e2"
} : {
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
    const options=firebase.app().options;
    if(options.projectId!==FIREBASE_CONFIG.projectId||options.appId!==FIREBASE_CONFIG.appId)return false;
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
// The active profile is a projection of one authenticated owner. Do not
// reuse legacy values with no trustworthy owner for a new or sparse profile.
const UI_ACCOUNT={login:null,signup:null,deleting:null,returning:new Map()};
function uiProfileOwner(uid){
  if(uid&&localStorage.getItem('wb-profile-uid')===uid)return;
  for(const k of [...CLOUD_KEYS,'name','email','welcomed','xp'])localStorage.removeItem('wb-'+k);
  uiSyncProfileName('');
  for(const id of ['gcName','gcUser','frSearch','nameIn','lobbyName']){
    const element=document.getElementById(id);if(element)element.value='';
  }
  const upload=document.getElementById('gcUploadBtn');
  if(upload){upload.textContent='📷 أو ارفع صورتك من جهازك';upload.disabled=false;}
  if(uid)localStorage.setItem('wb-profile-uid',uid);else localStorage.removeItem('wb-profile-uid');
}
function uiAccountDetach(){
  const uid=FB.user?.uid;
  if(!uid||(!ONL.active&&!MATCH.on))return;
  // Disconnect without sending leave, starting a rematch, or retaining a hand.
  // A short-lived seat claim is usable only by its original owner in this app.
  const api=window.UISessionReturn;
  if(ONL.active&&ONL.status==='playing'&&api?.detach){
    uiSessionReturnConfigure();
    if(api.background('majabeed')){
      const lease=api.detach('majabeed');
      if(lease&&lease.uid===uid&&lease.deadline>Date.now()){
        const {pid,you,friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion,pendingTier,pendingMode,assignmentPid}=ONL;
        const info={lease,pid,you,friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion,pendingTier,pendingMode,assignmentPid};
        UI_ACCOUNT.returning.set(uid,info);
        setTimeout(()=>{if(UI_ACCOUNT.returning.get(uid)===info)UI_ACCOUNT.returning.delete(uid);},lease.deadline-Date.now());
      }
    }
  }
  api?.reset('majabeed');
  uiSessionDismiss();
  UI_SESSION_RETURN_HOME=false;
  Object.assign(ONL,{pid:null,sessionToken:null,sessionMatch:null,connections:{},seats:[],result:null,lobby:null,
    uids:{},wallet:null,reward:null,friendlyParticipationId:null,friendlyMatchId:null,friendlyEconomy:null,
    friendlyEconomyVersion:null,competitiveMatchId:null,spectateOnly:false,spectatorAdmission:null,sel:null,lastLog:''});
  window.MJKhatfa?.schedule();
}
function uiAccountReturn(uid,accepted=false){
  const info=UI_ACCOUNT.returning.get(uid);
  if(!info||FB.user?.uid!==uid||FB.auth.currentUser?.uid!==uid)return false;
  UI_ACCOUNT.returning.delete(uid);
  const {lease,...saved}=info;
  if(lease.deadline<=Date.now()||lease.uid!==uid||ONL.active||MATCH.on)return false;
  Object.assign(ONL,saved,{room:lease.room,sessionToken:lease.token,sessionMatch:lease.match,active:true,
    status:'playing',view:null,transport:'ws',stateReady:false,namedSent:false,wsFails:0,pollSeq:0,bidPollSeq:0});
  uiSessionReturnConfigure();
  if(!window.UISessionReturn.attach('majabeed',lease)){uiSessionDismiss();return false;}
  const params=new URLSearchParams(location.search);
  params.set('room',lease.room);params.delete('spectate');
  history.replaceState(null,'',location.pathname+'?'+params.toString()+location.hash);
  show('onl');
  if(!document.hidden)window.UISessionReturn.foreground('majabeed',accepted);
  return true;
}
// Keep the table's hidden name fields in sync with the current profile.
function uiSyncProfileName(name){
  const input=globalThis.document?.getElementById('nameIn');
  const lobby=globalThis.document?.getElementById('lobbyName');
  if(input)input.value=name;
  if(lobby){clearTimeout(lobby._t);lobby.value=name;}
}
// حمّل بيانات اللاعب من Firestore إلى localStorage
async function fbLoadProfile(uid){
  FB.profileReadyUid=null;
  const accountGeneration=UI_COST.generation;
  const walletRevision=uiWalletForAccount(uid),readStartedAt=Date.now();
  try{
    // A failed/offline read must never authorize creating or overwriting a profile.
    const doc=await uiReadPlayerProfile(uid);
    if(FB.user?.uid!==uid||accountGeneration!==UI_COST.generation)return undefined;
    if(doc.metadata?.fromCache)return undefined;
    if(doc.exists){
      const d=doc.data();
      // A missing rank is the server's unranked default. Missing gold is never a zero.
      const confirmed=Number.isSafeInteger(d.gold)&&d.gold>=0&&(d.rank===undefined||Number.isSafeInteger(d.rank)&&d.rank>=0);
      FB.unverifiedWallet=confirmed?null:uid;
      if(!confirmed)UI_COST.statsAt=0;
      if(confirmed&&d.rank===undefined&&walletRevision===UI_WALLET.revision)localStorage.setItem('wb-rank','0');
      if(!d['eq-theme'])localStorage.setItem('wb-eq-theme','theme-persian');
      for(const k of CLOUD_KEYS){
        if(['gold','rank'].includes(k)&&(!confirmed||walletRevision!==UI_WALLET.revision||doc.metadata?.fromCache))continue;
        if(d[k]!==undefined&&d[k]!==null){
          localStorage.setItem('wb-'+k, typeof d[k]==='object'?JSON.stringify(d[k]):String(d[k]));
        }
      }
      if(confirmed&&walletRevision===UI_WALLET.revision&&!doc.metadata?.fromCache)uiWalletRememberProfile(readStartedAt);
      if(d.name){localStorage.setItem('wb-name',d.name);uiSyncProfileName(d.name);}
      if(typeof uiPlayerPanelsProfileLoaded==='function')uiPlayerPanelsProfileLoaded(uid,d);
      FB.profileReadyUid=uid;
      return d;
    }
    FB.unverifiedWallet=null;FB.profileReadyUid=uid;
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
  const cosmetic={name:data.name,name_lc:data.name_lc,updated:data.updated}; // FIX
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
  uiStopThreads();uiStopFeeds();
  for(const key of ['pubUnsub','prvUnsub','invUnsub','freqUnsub','frUnsub']){if(WBMsg[key])WBMsg[key]();WBMsg[key]=null;}
  UI_COST.backgroundVisit=(UI_COST.backgroundVisit||0)+1;
  for(const stop of UI_COST.replyStops)stop.pause?stop.pause():stop();
  clearTimeout(UI_COST.inviteRetry);UI_COST.inviteRetry=null;
  _inviteListening=false;_freqListening=false;_friendsListening=false;
}
function uiCostReset(uid){
  window.MajabeedTrophies?.accountChanged(uid);
  window.MjTrend?.accountChanged?.(uid);
  if(FB.user?.uid!==uid)uiAccountDetach();
  UI_ACCOUNT.cold?.cancel();
  UI_ACCOUNT.login=null;clearTimeout(_fbSaveTimer);_fbSaveTimer=null;_fbProfileSaveSession=null;
  FB.unverifiedWallet=null;uiProfileOwner(uid);uiWalletForAccount(uid);
  if(typeof hideIncomingInvite==='function' && document.getElementById('inviteBar')?.classList.contains('hidden')===false)hideIncomingInvite();
  window.MajabeedTicket?.resetHomeFeedback?.();
  const homePoints=document.getElementById('hCompetitivePoints');if(homePoints)homePoints.textContent='—';
  const liveCount=document.getElementById('sessCountNum');if(liveCount)liveCount.textContent='—';
  FB.profileReadyUid=null;
  document.getElementById('uiProfileRetry')?.remove();
  UI_FRIEND_PROFILES.clear();
  window.Mj344?.reset();window.VipClient?.reset();
  if(document.getElementById('uiFriendlyEntry'))uiFriendlyEntryCancel(true);
  if(typeof UI_HOME_WALLET!=='undefined')uiHomeWalletAccount(uid);
  window.MajabeedCup?.accountChanged(uid);
  if(typeof uiPlayerPanelsReset==='function')uiPlayerPanelsReset(uid);
  if(typeof uiNavReset==='function')uiNavReset();
  if(typeof inbStop==='function')inbStop(true);
  uiCostStop();
  for(const stop of UI_COST.replyStops)stop();UI_COST.replyStops.clear();
  UI_COST.giftClaims=null;UI_COST.claimedGifts=null;syncSystemMessages._repeat=false;
  UI_COST.uid=uid;UI_COST.generation++;UI_COST.docs.clear();UI_COST.pages={};UI_COST.deleting.clear();
  UI_COST.chatOffset=0;UI_COST.statsAt=0;UI_COST.badgeAt=0;
  window.MajabeedFriendPresence?.reset();
  FB_FRIENDS=[];FB_FREQS=[];UI_COST.chatIndex=null;uiChatReset();
  UI_COST.friendActions?.clear();UI_COST.friendInvite=null;
  UI_COST.invites=null;UI_COST.reports?.clear();
  hideGameNotice();
  CHAT_DM=null;CHAT_MODE='friends';
  $('#chat').dataset.chatMode='friends';
  $('#chList').replaceChildren();
  $('#chList').classList.add('uiChatContacts');
  $('#chTitle').textContent='الدردشة';
  $('#chMsg').value='';$('#chMsg').placeholder='اكتب رسالتك…';
  $('#chInput').style.display='none';$('#chTabs').style.display='flex';
  $('#chClearBtn').onclick=null;$('#chClearBtn').classList.add('hidden');
  for(const tab of document.querySelectorAll('.chTab')){
    const active=tab.dataset.ct==='friends';
    tab.classList.toggle('on',active);tab.setAttribute('aria-pressed',String(active));
  }
  setDmBadgeCount(0);
  if(uiCostChatVisible())uiRenderInbox({items:new Map()});
  $('#frBody').replaceChildren();$('#frSearch').value='';
  $('#frRefreshStatus').textContent='';$('#frRequestCount').textContent='';
  $('#afStatus').textContent='';$('#afMyCode').textContent='';$('#afResults').replaceChildren();$('#afRecent').replaceChildren();$('#afSearch').value='';
  clearTimeout(afSearchTimer);AF.searchId=(AF.searchId||0)+1;
  startActiveSessionsListener._at=0;startActiveSessionsListener._pending=null;
  syncSystemMessages._at=0;syncSystemMessages._pending=null;
  document.getElementById('inboxModal')?.classList.add('hidden');
  document.getElementById('inboxList')?.replaceChildren();
}
function uiCostResume(){
  if(document.hidden||!FB.user)return;
  for(const stop of UI_COST.replyStops)stop.resume?.();
  if(uiInviteRouteAllowed())startInviteListener();
  uiNextInvite();
  if(uiCostChatVisible())uiResumeFeed();
  if(!document.getElementById('home')?.classList.contains('hidden')){startActiveSessionsListener();syncSystemMessages();window.MajabeedTicket?.refreshHomeFeedback?.();}
}
function uiCostRoute(id){
  UI_COST.route=id;UI_COST.routeVisit=(UI_COST.routeVisit||0)+1;
  if(id!=='onl'){
    UI_COST.friendInvite=null;
    for(const stop of UI_COST.replyStops)stop();
  }
  if(!uiInviteRouteAllowed()){
    if(document.getElementById('homeInviteSeal')?.open)hideIncomingInvite();
    for(const key of ['invUnsub','freqUnsub','frUnsub']){if(WBMsg[key])WBMsg[key]();WBMsg[key]=null;}
    _inviteListening=false;_freqListening=false;_friendsListening=false;
  }else if(FB.user&&!document.hidden){startInviteListener();uiNextInvite();}
  if(id!=='chat'){uiStopThreads();uiStopFeeds();}
  if(id==='home'){startActiveSessionsListener();syncSystemMessages();window.MajabeedTicket?.refreshHomeFeedback?.();window.VipClient?.refresh().catch(()=>{});}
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
// Keep one live, bounded prefix per list. A new first row cannot displace a
// loaded row into a gap between an old cursor and a fresh first page.
function uiCostPageSnapshot(kind,snap,onChange,size=50){
  const page=UI_COST.pages[kind]||(UI_COST.pages[kind]={});
  page.size=size;page.busy=false;page.onChange=onChange;
  page.first=snap.docs.slice(0,50);page.extra=snap.docs.slice(50,size);
  page.more=snap.docs.length>size;
  uiCostEmitPage(kind);
}
function uiCostEmitPage(kind){
  const page=UI_COST.pages[kind];if(!page)return;
  const rows=new Map();
  for(const d of [...page.first,...page.extra])if(!rows.has(d.id))rows.set(d.id,d.data());
  const list=document.getElementById('frBody'),top=list?.scrollTop;
  page.onChange([...rows.values()]);
  if(top&&list)list.scrollTop=top;
}
function uiWatchFriendPage(kind,onChange,size=UI_COST.pages[kind]?.size||50){
  const owner=FB.user?.uid,generation=UI_COST.generation;
  if(!FB.ready||!owner||document.hidden)return;
  const friends=kind==='friends',key=friends?'frUnsub':'freqUnsub';
  const query=FB.db.collection(friends?'friends':'friend_reqs').doc(owner)
    .collection(friends?'list':'items').orderBy('ts','desc').limit(size+1);
  WBMsg[key]?.();
  let unsubscribe,active=true;
  const stop=()=>{active=false;unsubscribe?.();const page=UI_COST.pages[kind];if(page)page.busy=false;};
  WBMsg[key]=stop;
  if(UI_COST.pages[kind])UI_COST.pages[kind].busy=true;
  const current=()=>active&&FB.user?.uid===owner&&UI_COST.generation===generation&&WBMsg[key]===stop;
  const failed=()=>{
    if(!current())return;
    stop();WBMsg[key]=null;
    const page=UI_COST.pages[kind];
    if(page&&size>page.size){
      toast2('تعذّر تحميل المزيد — حاول مجددًا');
      uiWatchFriendPage(kind,onChange,page.size);
    }else if(friends)_friendsListening=false;
    else _freqListening=false;
  };
  try{
    unsubscribe=query.onSnapshot(snap=>{
      if(!current())return;
      uiCostPageSnapshot(kind,snap,onChange,size);
    },failed);
  }catch(_){failed();}
}
function uiCostMore(kind){
  const page=UI_COST.pages[kind];if(!page||page.busy||!page.more||!FB.user||document.hidden)return;
  uiWatchFriendPage(kind,page.onChange,page.size+50);
}
function uiCostMoreButton(el,kind){
  if(!UI_COST.pages[kind]?.more)return;
  const b=document.createElement('button');b.className='frBtn';b.dataset.costMore=kind;
  b.textContent=kind==='friends'?'تحميل أصدقاء أقدم':'تحميل طلبات أقدم';
  b.onclick=async()=>{b.disabled=true;await uiCostMore(kind);if(b.isConnected)b.disabled=false;};el.appendChild(b);
}
function uiCostChatPages(el,total){
  if(total<=20&&!UI_COST.chatOffset&&!UI_COST.pages.friends?.more)return;
  const label=document.createElement('div');label.className='dmPageLabel';label.textContent='المحادثات — صفحة '+(1+Math.floor(UI_COST.chatOffset/20));el.appendChild(label);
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
  myAva(){ return localStorage.getItem('wb-avatar')||'avatars/avatar_1.png'; },
  myUser(){ return localStorage.getItem('wb-username')||''; },
  // معرّف محادثة خاصة ثابت بين طرفين (مرتّب أبجدياً)
  dmId(a,b){ return [a,b].sort().join('__'); },
  // ===== الدردشة العامة =====
  async sendReport(kind,payload){
    const reporterUid=FB.user?.uid;
    if(!FB.ready||!reporterUid)return false;
    const ts=Date.now(),reports=UI_COST.reports??=new Map();
    for(const [k,report] of reports)if(!report.pending&&report.until<=ts)reports.delete(k);
    const key=(kind==='profile'||kind==='message')&&JSON.stringify([reporterUid,kind,payload.reportedUid,
      payload.reportedPid,payload.room,payload.channel,payload.messageId||payload.messageText,payload.reason]);
    const prior=key&&reports.get(key);
    if(prior?.pending)return prior.pending;
    if(prior?.done)return true;
    const entry=prior||{ref:FB.db.collection('reports').doc(),until:ts+60000};
    if(key)reports.set(key,entry);
    // The same attempted report uses the same create-only document on retry.
    entry.pending=Promise.resolve().then(async()=>{
      if(FB.user?.uid!==reporterUid)return false;
      await entry.ref.set({...payload,kind,reporterUid,reporterName:this.myName(),ts,status:'open'});
      entry.done=true;return true;
    }).catch(()=>false).finally(()=>{entry.pending=null;});
    return entry.pending;
  },
  async sendPublicInvite(room, mode){
    if(!FB.ready||!FB.user)return false;
    const user=FB.user,generation=ONL.generation;if(!room||room!==window.MajabeedFriendlyLobby?.inviteRoom())return false;
    try{
      const voice=await uiPublicInviteVoice(room,user.uid);
      if(FB.user?.uid!==user.uid||ONL.generation!==generation||room!==window.MajabeedFriendlyLobby?.inviteRoom())return false;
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
  sendPublic(text){return uiQueueChat(text);},
  sendPrivate(toUid,toName,text){return uiQueueChat(text,toUid,toName);},
  async clearDM(otherUid){
    if(!FB.ready||!FB.user)return false;
    const me=FB.user.uid,index=uiChatIndex(),id=this.dmId(me,otherUid);
    const current=()=>FB.user?.uid===me&&UI_COST.chatIndex===index;
    try{
      const thread=FB.db.collection('dms').doc(id);
      // One look-ahead document distinguishes exactly one batch from a partial clear.
      const [snap,initial]=await Promise.all([
        thread.collection('msgs').orderBy('ts','desc').limit(UI_DM_CLEAR_LIMIT+1).get({source:'server'}),
        thread.get({source:'server'})
      ]);
      const baseline=initial.exists&&initial.data();
      if(!current())return false;
      const docs=snap.docs.slice(0,UI_DM_CLEAR_LIMIT),older=snap.docs[UI_DM_CLEAR_LIMIT];
      if(!docs.length)return {deleted:0,older:false};
      const tail=older?.data(),before=index.items.get(otherUid);
      const summary=tail?{last:window.MajabeedContentFilter.preview(tail.text||'',60),lastTs:tail.ts,lastFrom:tail.from,
        lastMessageId:older.id,stampTs:tail.ts,stampFrom:tail.from,stampText:window.MajabeedContentFilter.preview(tail.text||'',60),committedAt:tail.committedAt||null}
        :{last:'',lastTs:0,lastFrom:null,lastMessageId:null,stampTs:0,stampFrom:null,stampText:'',committedAt:null};
      const preview=data=>window.MajabeedContentFilter.preview(data.text||'',60);
      const replaced=await FB.db.runTransaction(async tx=>{
        const latest=await tx.get(thread);
        if(!current())throw Error('account');
        const data=latest.exists&&latest.data();
        const id=data?.stampTs===data?.lastTs&&data?.stampFrom===data?.lastFrom&&data?.stampText===data?.last&&data?.lastMessageId;
        // Legacy clients merge only last/lastTs/lastFrom. Never trust a pointer
        // left by an older write if these fields no longer describe that row.
        const unchanged=baseline&&data&&baseline.last===data.last&&baseline.lastTs===data.lastTs&&baseline.lastFrom===data.lastFrom;
        const matches=!data||!data.lastTs||docs.some(d=>{
          if(id)return d.id===id;
          const m=d.data();
          return m.from===data.lastFrom&&(m.ts===data.lastTs||unchanged&&d===docs[0]&&m.ts<data.lastTs)&&preview(m)===data.last;
        });
        for(const doc of docs)tx.delete(doc.ref);
        if(matches)tx.set(thread,summary,{merge:true});
        return matches;
      });
      if(!current())return false;
      UI_COST.docs.delete(me+':dms/'+id);
      const removed=new Set(docs.map(doc=>doc.id));
      for(const [key,entry] of index.outbox)if(entry.peer===otherUid&&removed.has(key)&&entry.state!=='pending')index.outbox.delete(key);
      if(replaced&&index.items.get(otherUid)===before)uiSetThread(index,otherUid,summary,true);
      uiPaintCount(index);
      const feed=UI_CHAT_STATE.feed;
      if(feed?.peer===otherUid&&uiChatCurrent(feed)){
        // Keep any newer snapshot, drafts and messages that arrived while clearing.
        feed.messages=feed.messages.filter(m=>!removed.has(m.documentId));
        if(older&&!feed.messages.length)feed.messages.push({...tail,documentId:older.id});
        UI_CHAT_STATE.keys=null;
        uiRenderFeed(feed);
        if(!this.prvUnsub)uiConnectFeed(feed);
      }
      return {deleted:docs.length,older:!!older};
    }catch(e){console.warn('clearDM failed:',e.name);return false;}
  },
  stopPrivate(){ if(this.prvUnsub){this.prvUnsub();this.prvUnsub=null;} this.curChat=null; },
  // ===== الدعوات =====
  async sendInvite(toUid,room,mode,receipt){
    const owner=FB.user?.uid;
    if(!FB.ready||!owner||!toUid||!room)return false;
    try{
      const inbox=FB.db.collection('invites').doc(toUid).collection('items');
      const ts=Date.now(),inviteId=inbox.doc().id;
      await inbox.doc(owner).set({
        fromUid:owner,fromName:this.myName(),fromAva:this.myAva(),fromUser:this.myUser(),
        room,mode:mode||'solo',ts,inviteId,expiresAt:ts+20000,status:'pending'
      });
      if(receipt)receipt.inviteId=inviteId;
      return true;
    }catch(_){return false;}
  },
  listenInvites(onInvite){
    const owner=FB.user?.uid,generation=UI_COST.generation;
    if(!FB.ready||!owner)return;
    this.invUnsub?.();
    let live=true;
    const stop=FB.db.collection('invites').doc(owner).collection('items').orderBy('ts','desc').limit(20)
      .onSnapshot(snap=>{
        if(!live||owner!==FB.user?.uid||generation!==UI_COST.generation||document.hidden)return;
        const list=[];
        snap.forEach(doc=>{
          const d=doc.data();
          if(d?.status==='pending'&&d.fromUid===doc.id&&d.room&&d.ts&&Date.now()-d.ts<300000&&
             !['baloot','sakka'].includes(d.mode))list.push(d);
        });
        // A newer invite from the same person invalidates the old one.
        const state=uiInviteInbox(),keys=new Set(list.map(uiInviteKey));
        state.queue=state.queue.filter(v=>keys.has(v.key));
        if(INV?.fromUid&&!INV.follow&&!keys.has(INV.key))hideIncomingInvite();
        // A committed acceptance is absent from pending results. A replacement still invalidates it.
        if(state.follow&&list.some(d=>d.fromUid===state.follow.fromUid&&uiInviteKey(d)!==state.follow.key))state.follow=null;
        if(INV?.follow&&list.some(d=>d.fromUid===INV.fromUid&&uiInviteKey(d)!==INV.key))hideIncomingInvite();
        for(const d of list)onInvite(d);
        uiNextInvite();
      },err=>{
        if(live&&generation===UI_COST.generation)_inviteListening=false;
        window.wbLog?.('استماع الدعوات '+(err?.code||''));
      });
    this.invUnsub=()=>{live=false;stop();};
  },
  watchInviteReply(inviteeUid,onReply,inviteId,isCurrent=()=>true){
    const owner=FB.user?.uid;
    if(!FB.ready||!owner)return null;
    const generation=UI_COST.generation,until=Date.now()+300000;
    let unsub=null,timer=null,closed=false,round=0;
    const pause=()=>{++round;const off=unsub;unsub=null;off?.();};
    const close=()=>{if(closed)return;closed=true;pause();clearTimeout(timer);UI_COST.replyStops.delete(close);};
    const current=()=>!closed&&generation===UI_COST.generation&&FB.user?.uid===owner&&Date.now()<until&&isCurrent();
    close.pause=pause;
    close.resume=()=>{
      if(!current()){close();return;}
      if(unsub||document.hidden)return;
      const run=++round;
      try{
        const off=FB.db.collection('invites').doc(inviteeUid).collection('items').doc(owner)
          .onSnapshot(doc=>{
            if(run!==round||document.hidden)return;
            if(!current()){close();return;}
            if(!doc.exists)return;
            const d=doc.data();
            if(inviteId&&d.inviteId!==inviteId){if(!doc.metadata?.fromCache)close();return;}
            if(d.status==='accepted'||d.status==='declined'){close();onReply(d.status);}
          },()=>{if(run===round)close();});
        if(run!==round||closed)off?.();else unsub=off;
      }catch(_){close();}
    };
    UI_COST.replyStops.add(close);timer=setTimeout(close,300000);close.resume();
    return close;
  },
  async replyInvite(invite,accept){
    const owner=FB.user?.uid,generation=UI_COST.generation;
    if(!FB.ready||!owner||invite.owner!==owner||!invite.fromUid)return false;
    const ref=FB.db.collection('invites').doc(owner).collection('items').doc(invite.fromUid);
    return FB.db.runTransaction(async tx=>{
      const doc=await tx.get(ref),d=doc.exists&&doc.data();
      if(FB.user?.uid!==owner||generation!==UI_COST.generation||!d||d.status!=='pending'||
         (accept&&Date.now()>=invite.expiresAt)||
         d.fromUid!==invite.fromUid||d.room!==invite.room||uiInviteKey(d)!==invite.key)return false;
      // Keep the acknowledgement until the sender reads or replaces this slot.
      tx.set(ref,{status:accept?'accepted':'declined',replyTs:Date.now()},{merge:true});
      return true;
    });
  },
  // ===== طلبات الصداقة =====
  async sendFriendReq(toUid){
    const owner=FB.user?.uid,generation=UI_COST.generation;
    if(!FB.ready||!owner||!toUid||toUid===owner)return false;
    try{
      const list=FB.db.collection('friend_reqs').doc(toUid).collection('items');
      const ref=list.doc(owner),request={fromUid:owner,fromName:this.myName(),fromAva:this.myAva(),fromUser:this.myUser(),ts:Date.now(),requestId:list.doc().id};
      return await FB.db.runTransaction(async tx=>{
        const pending=await tx.get(ref);
        if(FB.user?.uid!==owner||generation!==UI_COST.generation)return false;
        if(!pending.exists){
          const friend=await tx.get(FB.db.collection('friends').doc(owner).collection('list').doc(toUid));
          if(friend.exists||FB.user?.uid!==owner||generation!==UI_COST.generation)return false;
          tx.set(ref,request);
        }
        return true;
      });
    }catch(_){return false;}
  },
  listenFriendReqs(onChange){uiWatchFriendPage('requests',onChange);},
  async clearFriendReq(fromUid,request){
    if(!FB.ready||!FB.user||!request)return false;
    const uid=FB.user.uid,key=uid+':'+fromUid,generation=UI_COST.generation;
    if(UI_COST.deleting.has(key))return false;
    UI_COST.deleting.add(key);
    try{
      const saved=await this.addFriendship(fromUid,request,false);
      if(!saved||generation!==UI_COST.generation||FB.user?.uid!==uid)return false;
      uiForgetFriendRequest(fromUid,request);
      return true;
    }catch(_){return false;}
    finally{if(generation===UI_COST.generation)UI_COST.deleting.delete(key);}
  },
  async addFriendship(otherUid,request,accept=true){
    const me=FB.user?.uid,generation=UI_COST.generation;
    if(!FB.ready||!me||!otherUid||otherUid===me||otherUid.includes('/')||request?.fromUid!==otherUid)return false;
    const ts=Date.now(),friends=FB.db.collection('friends');
    const ref=FB.db.collection('friend_reqs').doc(me).collection('items').doc(otherUid);
    return FB.db.runTransaction(async tx=>{
      const doc=await tx.get(ref),data=doc.exists&&doc.data();
      if(generation!==UI_COST.generation||FB.user?.uid!==me||!data||data.fromUid!==otherUid||
         data.ts!==request.ts||data.requestId!==request.requestId)return false;
      if(accept){
        tx.set(friends.doc(me).collection('list').doc(otherUid),
          {uid:otherUid,name:data.fromName||'لاعب',user:data.fromUser||'',ava:data.fromAva||'🎭',ts});
        tx.set(friends.doc(otherUid).collection('list').doc(me),
          {uid:me,name:this.myName(),user:this.myUser(),ava:this.myAva(),ts});
      }
      tx.delete(ref);
      return true;
    });
  },
  // استمع لقائمة أصدقائي لحظياً
  listenFriends(onChange){uiWatchFriendPage('friends',onChange);},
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
// A single short, non-musical cue aligned with mi-arrive and mi-sweep.
// Track every node with the shared effects bus so pause and mute still win.
function uiMatchIntroSound(valid){
  const a=ac();
  if(!a||!valid())return;
  uiPlayFreshEffect(a,()=>{
    if(!valid())return;
    const t=a.currentTime,parts=[];
    const track=(source,nodes)=>{
      uiTrackAudioSource(source,nodes);
      parts.push(source);
    };
    const paper=(delay,duration,hz,end,level,attack)=>{
      const n=Math.floor(a.sampleRate*duration),buf=a.createBuffer(1,n,a.sampleRate),x=buf.getChannelData(0);
      for(let i=0;i<n;i++)x[i]=Math.random()*2-1;
      const start=t+delay,src=a.createBufferSource(),band=a.createBiquadFilter(),g=a.createGain();
      src.buffer=buf;band.type='bandpass';band.Q.value=1.15;
      band.frequency.setValueAtTime(hz,start);band.frequency.exponentialRampToValueAtTime(end,start+duration);
      g.gain.setValueAtTime(0,start);g.gain.linearRampToValueAtTime(level,start+attack);
      g.gain.exponentialRampToValueAtTime(.0001,start+duration);
      src.connect(band).connect(g).connect(a.destination);track(src,[band,g]);src.start(start);
    };
    paper(.07,.22,2200,750,.14,.078);
    paper(.26,.25,1700,520,.15,.084);
    paper(.46,.74,540,4100,.125,.32);
    paper(.77,.29,3250,950,.095,.022);
    const hit=a.createOscillator(),g=a.createGain();
    hit.frequency.setValueAtTime(198,t+.765);hit.frequency.exponentialRampToValueAtTime(84,t+.95);
    g.gain.setValueAtTime(0,t+.765);g.gain.linearRampToValueAtTime(.082,t+.778);
    g.gain.exponentialRampToValueAtTime(.0001,t+1.025);
    hit.connect(g).connect(a.destination);track(hit,[g]);hit.start(t+.765);hit.stop(t+1.04);
    const until=Date.now()+1300;
    const stop=setInterval(()=>{
      if(!valid()||uiAudioBlocked()||Date.now()>=until){
        clearInterval(stop);
        for(const part of parts)try{part.stop();}catch(_){}
      }
    },50);
  });
}
const SFX={
  tick(){
    // A button can synchronously forward the same gesture to another control.
    if(UI_AUDIO.buttonTap?.eventPhase)return;
    tone(1750,1750,0.035,'square',0.06);
  },                       // اختيار ورقة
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
  playActionSound(options={}){if(globalThis.MJKhatfa?.active()&&!options.tableLanding)return;const key=this._dropToggle===0?'drop1':'drop2';this._dropToggle=1-this._dropToggle;return this._playSound(key,{randomPitch:true,capture:options.capture===true,maxAge:options.capture?200:600});}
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
  playCardArrive(){if(globalThis.MJKhatfa?.active())return;return this._playSound('arrive',{randomPitch:false,capture:true,maxAge:200});}
  captureSoundDelay(){return Math.max(0,this._captureUntil-Date.now());}
  playDeckSound(kind,options={}){if(globalThis.MJKhatfa?.active())return;
    const count=Math.max(1,Math.trunc(options.count)||1),repeat=kind==='refill'&&count<=3?count:1;
    const key=kind==='deal'?'deckDeal':kind==='refill'&&count>3?'deckRefill':'deckSingle';
    return this._playSound(key,{randomPitch:false,maxAge:200,repeat,isCurrent:options.isCurrent,onStart:options.onStart});
  }
  startTimerTick(isUrgent=false){if(globalThis.MJKhatfa?.active())return;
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
  if(bubbleId==='oChatBubble'&&window.MajabeedSessionChat?.maySendMajabeed()===false)return false;
  const receipt=bubbleId==='oChatBubble'&&window.MajabeedSessionChat?.dispatch({phraseId:ph.v});
  if(bubbleId==='oChatBubble'&&!receipt)return false;
  playVoice(ph.v);
  const bub=$('#'+bubbleId);
  if(bub){
    bub.textContent=ph.t; bub.classList.remove('hidden');
    clearTimeout(bub._t); bub._t=setTimeout(()=>bub.classList.add('hidden'),4000); // FIX — 4 ثوانٍ بدل 2.6 كما طُلب
  }
  if(bubbleId==='oChatBubble')appendChatHistory({name:localStorage.getItem('wb-name')||'أنت', avatar:myAvatar(), text:ph.t, me:true, receipt}); // FIX — أي رسالة تظهر بسجل الصندوق أيضاً، اختصاراً كانت أو نصاً حراً
  $('#'+panelId).classList.add('hidden');
  return true;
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
function uiSoundButtons(){window.MJKhatfa?.schedule();
  if(muted)window.MajabeedTicket?.stopSound();
  if(muted){uiCancelAudioEffects();uiStopVoices();}
  for(const id of ['sndBtn','oSnd']){
    const el=document.getElementById(id);if(!el)continue;
    el.innerHTML='<svg class="uiIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 6 8H3v8h3l5 4V4Z"/>'+(muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>')+'</svg>';
    el.setAttribute('aria-label',muted?'تشغيل الصوت':'كتم الصوت');
    el.setAttribute('aria-pressed',String(!muted));
  }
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
  const receipt=window.MajabeedSessionChat?.dispatch({text:text.slice(0,200)}); if(!receipt)return false;
  const bub=$('#oChatBubble'); // FIX — نفس فقاعتي الشخصية اللي تستخدمها الاختصارات الجاهزة بالضبط
  if(bub){ SFX.tick(); bub.textContent=text; bub.classList.remove('hidden'); clearTimeout(bub._t); bub._t=setTimeout(()=>bub.classList.add('hidden'),4000); } // FIX — صوت نقرة عند ظهور الفقاعة
  appendChatHistory({name:localStorage.getItem('wb-name')||'أنت', avatar:myAvatar(), text, me:true,receipt}); // FIX — عرض متفائل فوري لصاحب الرسالة، بلا انتظار البث الراجع (لا تكلفة هنا تستدعي انتظار تأكيد كالتفاعلات)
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
function uiChatReportIdentity(fromPid,ts){
  const uid=ONL.view?.uids?.[fromPid];
  return Object.freeze({uid:typeof uid==='string'&&uid.length>0&&uid.length<=128&&![...uid].some(c=>c==='/'||c.charCodeAt(0)<32||c.charCodeAt(0)===127)?uid:null,
    pid:typeof fromPid==='string'?fromPid.slice(0,128):null,room:typeof ONL.room==='string'?ONL.room.slice(0,160):null,
    messageId:Number.isFinite(ts)?String(ts):null,reporterUid:FB.user?.uid||null});
}
async function reportChatMessage(fromPid,fromName,text,identity){
  if(!identity?.reporterUid||FB.user?.uid!==identity.reporterUid){toast2('تغيّر الحساب؛ افتح المحادثة من جديد');return;}
  if(!await window.MajlisUI.ask('الإبلاغ عن رسالة','هل تريد إرسال هذه الرسالة للمراجعة؟','إرسال البلاغ'))return;
  if(FB.user?.uid!==identity.reporterUid)return;
  const ok=await WBMsg.sendReport('message',{reportedUid:identity.uid,reportedPid:identity.pid,room:identity.room,channel:'table',messageId:identity.messageId||null,
    reportedName:fromName||'لاعب',messageText:String(text||'').slice(0,300)});
  toast2(ok?'تم إرسال البلاغ، شكراً 🙏':'تعذّر إرسال البلاغ');
}
function appendChatHistory({name,avatar,text,me,fromPid,reportIdentity,receipt}){ // Identity is captured from the server view at receipt.
  const hist=$('#oChatHistory'); if(!hist)return; // FIX
  const empty=$('#oChatEmpty'); if(empty)empty.remove(); // FIX
  const row=document.createElement('div'); row.className='oChatMsgRow'; // FIX
  const avaWrap=document.createElement('div'); avaWrap.className='oChatMsgAva'; avaWrap.innerHTML=avatarHTML(avatar,22); // FIX
  const body=document.createElement('div'); body.className='oChatMsgBody'; body.style.cssText='flex:1;min-width:0;display:flex;align-items:flex-start;gap:5px'; // FIX
  const textWrap=document.createElement('div'); textWrap.style.cssText='flex:1;min-width:0'; // FIX
  textWrap.innerHTML=`<div class="oChatMsgName">${globalThis.MjFame?.html(me?FB.user?.uid:reportIdentity?.uid||ONL.view?.uids?.[fromPid])||""}${esc(name||'لاعب')}${me?' (أنت)':''}</div><span class="oChatMsgText">${esc(text)}</span>`; // FIX
  body.appendChild(textWrap); // FIX
  if(!me){ // FIX — لا يمكن الإبلاغ عن رسالتك أنت
    const reportBtn=document.createElement('button'); // FIX
    reportBtn.textContent='🚩'; reportBtn.title='إبلاغ'; // FIX
    reportBtn.style.cssText='flex:none;background:none;border:0;font-size:11px;opacity:.45;cursor:pointer;padding:2px 4px'; // FIX
    reportBtn.onclick=()=>reportChatMessage(fromPid,name,text,reportIdentity); // FIX
    body.appendChild(reportBtn); // FIX
  } // FIX
  if(receipt)window.MajabeedSessionChat?.attachReceipt(receipt,row,textWrap);
  row.appendChild(avaWrap); row.appendChild(body); hist.appendChild(row);globalThis.MJKhatfa?.message(row,me,fromPid,text); // FIX
  hist.scrollTop=hist.scrollHeight; // FIX — التمرير التلقائي لآخر رسالة
} // FIX
document.getElementById('chatBtn').onclick=()=>toggleChatPanel('chatPanel');
document.getElementById('oChatBtn').onclick=()=>toggleChatPanel('oChatPanel');
document.getElementById('oReactBtn').onclick=()=>openReactionsPanel();
document.addEventListener('click',e=>{
  if(!e.target.closest('#chatWrap'))$('#chatPanel').classList.add('hidden');
  if(!e.target.closest('#oChatWrap'))$('#oChatPanel').classList.add('hidden');
});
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
  // تظل المقاعد ثابتة وتُجرى قرعة منفصلة لترتيب استلام الأيدي.
  const dealer=Math.floor(Math.random()*4);
  for(const p of shuffle(G.players.slice()))p.hand=G.deck.splice(0,p.i===dealer?HAND:HAND-1);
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
  if(card.rank===JOKER){if(pIdx!==0||!globalThis.MJKhatfa?.localStrike?.(card.id))playVoice('joker');}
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
  if(stealFrom!=null&&!globalThis.MJKhatfa?.active())toast(`${p.name} أكل كومة ${G.players[stealFrom].name}${fromField?' ومعها ورق الميدان':''}`);
  const contested=[...taken,card];
  contested.forEach(c=>{ if(c.by==null)c.by=pIdx; }); // لتحديد اتجاه الدخول بعرض كومة الوقف (نفس فكرة by بالأونلاين)
  const v=contested.reduce((s,c)=>s+cardVal(c),0);
  G._captureView={contested,capturePiles};
  render();
  if(!globalThis.MJKhatfa?.active())toast(`أكلة ${p.name} — ${toH(v)} نقطة`);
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
  return true;
}
function refill(i){ // تكملة يد اللاعب إلى 13 من الرزمة
  const p=G.players[i];
  let drew=0;
  while(p.hand.length<HAND&&G.deck.length){p.hand.push(G.deck.shift());drew++}
  if(drew)return true;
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
  refill(G.turn); // من جاء دوره يكمّل يده قبل أن يلعب
  const hand=G.players[G.turn].hand;
  if(!G.deck.length&&!G.field.length&&hand.length&&hand.every(c=>c.rank===JOKER)&&G.players.every(p=>p.i===G.turn||!p.pile.length)){
    doThrow(G.turn,hand[0]);return;
  }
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
    const passWindow=G.players.length===4&&(G.opts?.mode==='team'||(G.opts?.mode==='solo'&&!G.tierGoal&&!G.opts.tierKey));
    if(passWindow){
      st.passed=[];st.grabs=0;
      st.passBid=(seat,round)=>{
        if(G.waqf!==st||st.done||st.t<=0||round!==st.grabs||st.holder===seat||
           !Number.isInteger(seat)||seat<0||seat>=4||st.passed.includes(seat))return false;
        st.passed.push(seat);
        if(st.passed.length===3){
          G.voteReceipt={holder:st.holder,passed:st.passed.slice()};
          st.done=true;clearInterval(iv);finish();
        }else renderWaqf();
        return true;
      };
    }
    function scheduleResponse(q,delay){
      const round=st.grabs;
      G.timers.push(setTimeout(()=>{
        if(G.waqf!==st||st.done||q.i===st.holder||round!==st.grabs)return;
        if(!st.endgame||q.i===st.onlyBidder)tryBotBid(q.i);
        if(passWindow&&round===st.grabs&&!st.done)st.passBid(q.i,round);
      },delay));
    }
    G.phase='waqf'; G.waqf=st; G._captureView=null;
    show('waqf',true); renderWaqf(); // نافذة وقّف تفتح بعد كل أكلة — دائماً
    closeChatPanels(); // NEW CODE — تعارض z-index بين الكروت وصندوق المحادثة المفتوح
    SFX.waqfOpen();
    planBots();
    const iv=setInterval(()=>{
      if(st.done)return;
      const before=Math.ceil(st.t); st.t-=0.1; const after=Math.ceil(st.t);
      if(after<before&&after>=1&&after<=3)if(!globalThis.MJKhatfa?.active())SFX.turnWarning();
      if(st.t<=0){st.done=true;clearInterval(iv);finish()}
    },100);
    G.timers.push(iv);
    function planBots(){
      for(const q of G.players){
        if(!q.isBot||q.i===st.holder)continue;
        if(!passWindow&&st.endgame&&q.i!==st.onlyBidder)continue;
        // البوت الذكي يتمهّل للحظة الحرجة: يخطف عندما يتبقّى ثانية إلى ثانيتين من العدّ (من 5ث)
        const delay=3000+Math.random()*1000;
        scheduleResponse(q,delay);
      }
    }
    function tryBotBid(qi){
      if(st.done||qi===st.holder||st.passed?.includes(qi))return;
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
      if(st.done||st.passed&&(G.waqf!==st||qi===st.holder||st.passed.includes(qi)))return;
      const q=G.players[qi];
      const prev=G.players[st.holder].name;
      q.hand=q.hand.filter(c=>c.id!==card.id);
      // لا سحب الآن — من زايد بآخر ورقة يسحب بعد نهاية الأكلة (afterMove)
      GameSoundManager.playActionSound(); // NEW CODE — نظام الصوت الجديد
      if(card.rank===JOKER){if(qi!==0||!globalThis.MJKhatfa?.localStrike?.(card.id))playVoice('joker');}
      else if(qi===0)playVoice('waqfTaunt');
      card.by=qi;
      st.contested.push(card);
      const prevTxt=st.holder===0?'منك':`من <b style="color:var(--peach2);font-size:22px">${prev}</b>`;
      st.lastGrab=`«وقّف!» <b style="color:var(--peach2);font-size:22px">${qi===0?'أنت':q.name}</b> ${qi===0?'خطفتها':'خطفها'} ${prevTxt}${card.rank===JOKER?' بالجوكر':''}`;
      if(passWindow){st.grabs++;st.passed=[];}
      st.holder=qi; st.t=5.0;
      if(!globalThis.MJKhatfa?.active())toast(`«وقّف!» — ${qi===0?'خطفتها':q.name+' خطفها'} ${prevTxt}${card.rank===JOKER?' بالجوكر':''}`);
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
        scheduleResponse(b,500+Math.random()*3000);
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
      if(!globalThis.MJKhatfa?.active())toast(st.endgame?`خطفة ختامية — الدور ينتقل`:`الأكلة استقرّت عند ${w.name} — ${toH(v)} نقطة`);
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
  if(st.holder===0||st.passed?.includes(0))return;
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
  turnIv=setInterval(()=>{
    if(!G.turnDL){stopTurnTimer();return}
    const left=G.turnDL-Date.now();
    if(left<=0){stopTurnTimer();autoPlayTurn()}
  },150);
  G.timers.push(turnIv);
}
function stopTurnTimer(){
  if(turnIv){clearInterval(turnIv);turnIv=null}
  G.turnDL=null;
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
function show(id,overlay){window.MJKhatfa?.schedule();
  const seal=document.getElementById('homeInviteSeal'); if(seal?.open&&['onl','game','login','signup','welcome','results'].includes(id))hideIncomingInvite();
  window.MajabeedTicket?.route(id);
  window.MajabeedRewardedAd?.cancelPending();
  if(!overlay&&document.getElementById('uiFriendlyEntry'))uiFriendlyEntryCancel(true);
  if(!overlay)uiCostRoute(id);
  if(document.getElementById('toastGTxt')?.classList.contains('show'))requestAnimationFrame(positionGameNotice);
  if(!overlay){for(const s of['setup','game','waqf','results','onl','login','signup','gcomplete','home','match','welcome','profile','chat','friends','addfr','tiers','shop','lboard'])$('#'+s).classList.add('hidden')}
  else{$('#waqf').classList.add('hidden');$('#results').classList.add('hidden')}
  $('#'+id).classList.remove('hidden');
  if(!overlay&&typeof uiCommunityRoute==='function')uiCommunityRoute(id);
  if(!overlay)window.MajabeedJokers?.route(id);
  if(typeof uiNavRoute==='function')uiNavRoute(id,overlay);
  window.MajabeedScreenAwake?.sync();
  window.MajabeedFriendPresence?.route(id,overlay);
  quickScreen(id,overlay); // QUICK-MATCH — فتح/غلق مراقبة العدد عند التنقل فقط
  if(id==='home'||id==='shop'||id==='rewardScr')window.MajabeedAds?.preload();
  if(typeof lgAutoWake==='function')lgAutoWake(); // v331: navigation explicitly wakes/stops home admission.
}
let toastT,toastClose,toastLayout;
function hideGameNotice(){
  clearTimeout(toastT);clearTimeout(toastClose);clearTimeout(toastLayout);
  const box=document.getElementById('toastG'),text=document.getElementById('toastGTxt');
  text?.classList.remove('show');
  if(box?.hidePopover&&box.matches(':popover-open'))box.hidePopover();
  if(text)text.textContent='';
}
function positionGameNotice(){
  const box=document.getElementById('toastG'),text=document.getElementById('toastGTxt');
  if(!text?.classList.contains('show'))return;
  const vv=window.visualViewport, height=Math.min(innerHeight,vv?.height||innerHeight);
  const top=vv?.offsetTop||0;
  const safe=getComputedStyle(box);
  const first=top+Math.max(8,parseFloat(safe.getPropertyValue('--ui-safe-top'))||0)+5;
  const modal=Array.from(document.querySelectorAll('dialog[open]')).pop();
  const table=document.getElementById('khatfa-table');
  const shadow=!modal&&table?.getClientRects().length&&table.shadowRoot;
  // Measure once per notification. Reserve the clock, hands and active controls before decorative content.
  const scope=modal||shadow||document.querySelector('#mjRanked:not([hidden]),#majabeedCup:not([hidden])')||document.querySelector('.screen:not(.hidden)');
  const compact=!!shadow&&height<=650;
  box.toggleAttribute('data-table-compact',compact);
  // Use the centre of the store header for short notices only when both controls stay clear.
  const header=!modal&&!shadow&&document.querySelector('#shop:not(.hidden) .mjShopHead');
  box.toggleAttribute('data-shop-notice',!!header);
  if(header){
    const back=header.querySelector('#shopBack')?.getBoundingClientRect();
    const purse=header.querySelector('.mjPurse')?.getBoundingClientRect();
    const title=header.querySelector('strong')?.getBoundingClientRect();
    const badge=text.getBoundingClientRect();
    const y=title&&Math.round((title.top+title.bottom-badge.height)/2);
    if(back&&purse&&title&&badge.left>=purse.right+3&&badge.right<=back.left-3&&
       badge.left<=title.left&&badge.right>=title.right&&badge.height<=back.height+2&&
       y>=first-5&&y+badge.height<=back.bottom+3){
      box.style.top=y+'px';
      return;
    }
    box.removeAttribute('data-shop-notice');
  }
  const rect=text.getBoundingClientRect();
  const last=Math.max(first,top+height-rect.height-12-(parseFloat(safe.getPropertyValue('--ui-safe-bottom'))||0));
  const blocks=[];
  function reserve(selector,priority){
    for(const node of scope?.querySelectorAll(selector)||[]){
      const b=node.getBoundingClientRect();
      if(!b.height||!b.width||b.bottom<first||b.top>last+rect.height||b.left>=rect.right||b.right<=rect.left)continue;
      blocks.push({top:b.top-6,bottom:b.bottom+6,priority});
    }
  }
  if(shadow){
    reserve('header,#score,.seat,.tag,.qad .tag span,.qad .tag b,.qad-points,.mj-rank,.mj-card,.dial,#controls,#rail,.piece.hand,#note .bubble,#social:not([hidden]),#modal:not([hidden])',30);
    reserve('.piece.field,.piece.pile,.piece.pot',3);
  }else{
    reserve('button,input,textarea,summary,.navBar,[role=tab],#chInput,.mjEntryShared',10);
    reserve('.uiChatMessage,.frCard,#uiJokerServiceNote,#frRefreshStatus',1);
    reserve('h1,h2,.uiCatalogHeading,.lySocialTitle,#frHead,.uiStoreTabs',2);
  }
  const target=shadow?top+height*(shadow.querySelector('#app.qad') ? .325 : .27)-rect.height/2:last-Math.min(112,height*.145);
  let best=first,cost=Infinity;
  for(let y=first;y<=last;y+=4){
    let value=Math.abs(y-target)*.04;
    for(const b of blocks)value+=b.priority*Math.max(0,Math.min(b.bottom,y+rect.height)-Math.max(b.top,y));
    if(value<cost){cost=value;best=y;}
  }
  box.style.top=Math.round(best)+'px';
}
function toast(txt,tone,afterLayout){
  const box=document.getElementById('toastG'),el=document.getElementById('toastGTxt');
  const message=String(txt??'').trim();
  if(!box||!el||!message)return;
  const kind=tone||(/^(?:تعذ|لم |لا يمكن|فشل|انقطع|خطأ|انتهت |غير متاح)/.test(message)?'warning':
    /^(?:تم |استلمت |حصلت |أصبحتما |أُرسلت |وصلتنا |🎉)/.test(message)?'success':'info');
  if(el.classList.contains('show')&&box.dataset.kind===kind&&el.textContent===message)return;
  clearTimeout(toastT);clearTimeout(toastClose);clearTimeout(toastLayout);
  const duration=Math.min(6000,Math.max(kind==='warning'?3400:2450,1350+Array.from(message).length*52));
  box.dataset.kind=kind;
  box.style.setProperty('--notice-ms',duration+'ms');
  el.setAttribute('aria-atomic','true');
  el.classList.remove('show');
  const copy=document.createElement('bdi');copy.dir='auto';copy.textContent=message;el.replaceChildren(copy);
  // A manual popover is above an open native dialog and never takes focus.
  if(box.showPopover){
    try{if(box.matches(':popover-open'))box.hidePopover();box.setAttribute('popover','manual');box.showPopover();}catch(_){box.removeAttribute('popover');}
  }
  const reveal=()=>{
    void el.offsetWidth;
    el.classList.add('show');positionGameNotice();
    requestAnimationFrame(()=>requestAnimationFrame(positionGameNotice));
    toastT=setTimeout(()=>{
      el.classList.remove('show');
      toastClose=setTimeout(hideGameNotice,185);
    },duration);
  };
  // The field moves for 250 ms between the two table layouts.
  if(afterLayout&&window.MJKhatfa?.active?.())toastLayout=setTimeout(reveal,340);
  else reveal();
}
window.visualViewport?.addEventListener('resize',positionGameNotice);
window.addEventListener('resize',positionGameNotice);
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
function uiPlayerName(v,pid){
  const name=String(v.names[pid]||'لاعب');
  return v.autoControlled&&v.autoControlled[pid]?name.replace(/ · تحكم تلقائي$/,''):name;
}
// v357 — presentation of disputed piles; authoritative ownership and scoring stay in game state.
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
    ov.querySelector('#mpName').textContent=name||'لاعب';globalThis.MjFame?.mark(ov.querySelector('#mpName'),uid);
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
    else{
      const pending=hasSentReq(uid);
      fb.textContent=pending?'طلب مُرسل ✓':'إضافة صديق';fb.disabled=pending;
      if(pending)uiCheckSentReq(uid,()=>{
        if(this.current!==request||!fb.isConnected||FR.list().some(f=>f.uid===uid))return false;
        fb.textContent='إضافة صديق';fb.disabled=false;
      });
      fb.onclick=async()=>{
        const owner=FB.user?.uid,action=fb.onclick;fb.disabled=true;
        const ok=await uiConfirmedFriendRequest(uid);
        if(owner!==FB.user?.uid||fb.onclick!==action||!fb.isConnected)return;
        fb.disabled=ok;fb.textContent=ok?'تم إرسال الطلب':'إضافة صديق';
        if(!ok)toast2('تعذّر إرسال الطلب. حاول مجددًا.','warning');
      };
    }
  }
};
function render(){window.MJKhatfa?.schedule();
  window.MajabeedScreenAwake?.sync();
  if(!G.players)return;
  if(!G.waqf&&!G._captureView&&G.phase!=='waqf')uiStopJoker();
  G.players.forEach((p,i)=>paintTableIdentity(['meIdent','seatR','seatT','seatL'][i],i?p.ava:myAvatar()));
  const me=G.players[0],myTurn=G.turn===0&&G.phase==='turn'&&!G.busy;
  const ts=myTurn?turnState(0):{throwable:[],forced:false,allowPartner:false};
  if(myTurn){ if(!G.turnDL)startTurnTimer(); }
  else stopTurnTimer();
  if(myTurn){ // محبوس تماماً (جوكرات بلا أي هدف)؟ تجاوز تلقائي
    const anyCap=me.hand.some(c=>canFieldEat(c)||stealTargets(0,c,ts.allowPartner).length||(c.rank===JOKER&&G.field.length));
    const stuck=me.hand.length&&ts.forced&&!anyCap;
    if(stuck&&!G.autoPass){G.autoPass=true;G.timers.push(setTimeout(()=>{G.autoPass=false;passTurn(0)},1300))}
  }
}
function paintTableIdentity(id,avatar,uid,name){
 const node=document.getElementById(id);
 if(!node)return;
 const token=JSON.stringify([avatar,uid,name]);
 if(node._face===token&&node.firstChild)return;
 node._face=token;
 const face=document.createElement('div');
 face.className='ava';face.innerHTML=avatarHTML(avatar,52);
 if(uid)face.onclick=()=>MiniProfile.open(uid,name,avatar);
 node.replaceChildren(face);
}
const khJokerAudio=(()=>{
 const seen={identity:null,key:null};
 function audio(){
  const v=ONL.view,identity=ONL.active?ONL.room+'|'+ONL.you:null,w=ONL.status==='playing'?v?.waqf:null,c=w?.contested?.at(-1);
  const key=w&&c?String(c.id)+'|'+String(w.holder)+'|'+String(w.grabs||0):null;
  if(identity!==seen.identity){uiStopJoker();seen.identity=identity;seen.key=key;return;}
  if(key===seen.key)return;seen.key=key;uiStopJoker();
  const strike=v?.khatfa,last=strike?.last;
  if(c?.rank===99&&strike?.version===1&&last?.id&&last.match===strike.match&&last.pid===w.holder&&last.cardId===c.id)return;
  if(c?.rank===99)uiPlayJoker(()=>ONL.active&&ONL.room+'|'+ONL.you===identity&&ONL.status==='playing'&&ONL.view?.waqf?.contested?.at(-1)?.id===c.id);
 }
return audio;
})();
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
function renderWaqf(){window.MJKhatfa?.schedule()}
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
$('#exitBtn').onclick=()=>{
  const leave=()=>{G.timers.forEach(clearTimeout);stopTurnTimer();goHome()};
  if(window.MajabeedTicket?.askLocal)window.MajabeedTicket.askLocal(leave);else leave();
};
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
    if(restore&&policy&&info.paid!==true&&!(policy.ios344&&info.entryAmount===0)){uiFriendlyEntryExit();return;}
    if(!policy||info.paid===true||policy.freeParticipation===true||(policy.ios344&&info.entryAmount===0)){enter(false);return;}
    document.getElementById('uiFriendlyEntryText').innerHTML=(info.entryAmount===0?(info.creator?'إنشاء الجلسة مجاني.':'الانضمام مجاني.'):'رسوم '+(info.creator?'إنشاء الجلسة':'مشاركتك')+' <bdi dir="ltr" style="font-weight:900">'+toH(info.entryAmount)+'</bdi> ذهب، مرة واحدة للجلسة.')+'<br><small>'+(info.entryAmount===0?'':'تُخصم عند أول مشاركة. ')+'مكافأة كل فائز <bdi dir="ltr">'+toH(policy.winGold)+'</bdi> ذهب لكل جولة، دون نقاط تنافسية.</small>';
    if(policy.ios344)document.getElementById('uiFriendlyEntryText').textContent='دخول اللاعبين مجاني، ولا توجد جوائز ذهب. رسوم الإنشاء على المنشئ فقط عند بدء اللعب.';
    const play=document.getElementById('uiFriendlyEntryPlay');play.hidden=false;play.textContent=info.entryAmount===0?'الانضمام مجانًا':'المشاركة · '+toH(info.entryAmount)+' ذهب';play.onclick=()=>{if(info.entryAmount>0&&uiWaitForWallet())return;enter(false);};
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
// Advance the same revision used by profile reads and settlement snapshots.
function uiWalletConfirmedGold(gold,revision,priorGold){
  const uid=FB.user?.uid;
  if(!uid||uid!==UI_WALLET.uid||!Number.isSafeInteger(gold)||gold<0)return;
  if(revision!==UI_WALLET.revision||priorGold!==ST.n('gold')){pullServerStats(0);return;}
  UI_WALLET.revision++;
  localStorage.setItem('wb-gold',String(gold));
  uiWalletRememberProfile(Date.now());
}
function uiWalletUnverified(){
  return !!FB.user?.uid&&FB.unverifiedWallet===FB.user.uid;
}
function uiWaitForWallet(){
  if(!uiWalletUnverified())return false;
  pullServerStats(0);
  toast2('جارٍ التحقق من الرصيد، حاول مجددًا');
  return true;
}
function uiWalletRender(){
  for(const id of ['hGold','shopGold','tiersGold']){const el=document.getElementById(id);if(el)el.textContent=uiWalletUnverified()?'—':ST.n('gold').toLocaleString('en');}
  const rank=document.getElementById('hRankBadge');if(rank)rank.innerHTML=uiWalletUnverified()?'':rankBadgeHTML(ST.n('rank'),12);
  refreshRankCard();
}
function uiReceiveWallet(wallet,freshRead){
  const uid=FB.user?.uid,version=uiWalletTimestamp(wallet?.updatedAt);
  if(!uid||uiWalletUnverified()||wallet?.uid!==uid||!version||!Number.isSafeInteger(wallet.gold)||wallet.gold<0||!Number.isSafeInteger(wallet.rank)||wallet.rank<0)return false;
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
  if(uiWalletUnverified()){
    status.hidden=false;status.textContent='جارٍ التحقق من الرصيد · تحديث';
    button.setAttribute('aria-label','جارٍ التحقق من الرصيد، اضغط للتحديث');
    return;
  }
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
// A match id is public to the whole table. Only the last confirmed human
// seat may ask the server to resume control, never a spectator or applicant.
function oHasReturnSeat(){
  const v=ONL.view;
  if(!v&&ONL.status==='playing'&&ONL.you&&!ONL.spectateOnly&&window.UISessionReturn?.blocked?.('majabeed'))return true;
  return ONL.status==='playing'&&!ONL.spectateOnly&&!!ONL.you&&
    (!v?.viewerStatus||v.viewerStatus==='seated')&&!!v?.seats?.includes(ONL.you)&&
    (!Array.isArray(v.humans)||v.humans.includes(ONL.you));
}
function oWatchOnJoin(){
  const role=ONL.view?.viewerStatus;
  if(!ONL.spectateOnly)return role==='spectator'&&ONL.view?.isFriendlySession===true;
  // Only the same, acknowledged and still-live visit may continue waiting.
  const a=ONL.spectatorAdmission;
  return !(role==='waiting'&&a?.waitingUntil>Date.now()&&a.uid===FB.user?.uid&&
    a.room===ONL.room&&a.generation===ONL.generation&&a.participationId===ONL.friendlyParticipationId);
}
function oReconnectClear(){
  clearTimeout(ONL.joinTimer);clearTimeout(ONL.reconnectTimer);ONL.joinTimer=null;ONL.reconnectTimer=null;
  ONL.reconnectAttempts=0;ONL.reconnectUntil=0;
  document.getElementById('uiOnlineReconnect')?.remove();
}
// Correction is based on recent low-latency samples. A slow snapshot may
// advance estimated server time, but cannot rewind this turn's countdown.
function oClockSample(serverAt,sentAt,view=ONL.view){
  if(!Number.isFinite(serverAt))return;
  const now=Date.now(),roundTrip=now-sentAt;
  const valid=Number.isFinite(sentAt)&&roundTrip>=0&&roundTrip<10000;
  const key=view?.moveWindow||[view?.turn,view?.phase,view?.turnDeadline,view?.waqf?.deadline].join('/');
  const prev=ONL.tableClock;
  const fresh=prev&&prev.generation===ONL.generation&&prev.room===ONL.room&&now>=prev.at&&now-prev.at<=90000;
  const lower=serverAt-now;
  const better=valid&&(!fresh||roundTrip<=prev.rtt||now-prev.at>45000);
  // Bound the midpoint correction: a single slow reply cannot be assumed symmetric.
  const sample=lower+(better?Math.min(100,roundTrip/2):0);
  const offset=fresh&&!better?Math.max(prev.offset,lower):sample;
  const estimate=fresh&&prev.key===key?Math.max(ONL.offset||0,offset):offset;
  ONL.offset=estimate;
  ONL.tableClock={room:ONL.room,generation:ONL.generation,key,offset,
    at:fresh&&!better?prev.at:now,rtt:better?roundTrip:fresh?prev.rtt:Infinity};
}
function oMovePending(id){
  const p=ONL.pendingMove;
  return !!(p&&p.id===id&&p.uid===FB.user?.uid&&oSessionCurrent(p.generation,p.room)&&
    p.epoch===ONL.joinEpoch&&p.match===ONL.sessionMatch&&ONL.stateReady);
}
function oMoveRecheck(id){
  if(!oMovePending(id))return false;
  const p=ONL.pendingMove;
  if(ONL.transport==='poll'){
    if(!p.review){p.review=true;ONL._pollWake?.();}
  }else if(!p.review&&ONL.ws?.readyState===1){
    p.review=true;
    try{ONL.ws.send(JSON.stringify({type:'connectionPing',reviewMoveId:id}));}
    catch(_){oReconnectJoinFailed();return false;}
    // If even the confirmation read is lost, recover the transport. Never resend the card.
    setTimeout(()=>{if(oMovePending(id)&&ONL.transport==='ws'&&ONL.pendingMove===p)oReconnectJoinFailed();},3300);
  }
  return true;
}
function oMoveSnapshot(msg){
  const p=ONL.pendingMove;if(!p)return;
  if(!oMovePending(p.id)){ONL.reviewFinishedId=p.id;ONL.pendingMove=null;return;}
  const v=msg.view,w=v?.waqf;
  const changed=msg.status!=='playing'||!v||v.moveWindow!==p.window||
    (p.card!=null&&Array.isArray(v.myHand)&&!v.myHand.some(c=>c.id===p.card))||
    (p.vote&&(w?.holder!==p.vote.holder||w?.grabs!==p.vote.grabs||w?.passed?.includes(ONL.you)));
  if(changed){ONL.reviewFinishedId=p.id;ONL.pendingMove=null;return;}
  if(msg.reviewMoveId!==p.id||p.posting)return;
  ONL.pendingMove=null;ONL.reviewFinishedId=p.id;
  window.MJKhatfa?.reject(p.id);
  if(!p.accepted&&((w?.deadline||v.turnDeadline||0)>Date.now()+(ONL.offset||0)+(w?1000:0)))
    oToast('لم تُسجّل الحركة، حاول مجددًا');
}
function oClearProbe(){
  clearTimeout(ONL.connectionCheck);ONL.connectionCheck=null;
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
  clearInterval(ONL.connectionTimer);ONL.connectionTimer=null;oClearProbe();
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
function oDisconnectTransport(){oCloseTransport(false);}
function oCloseTransport(keepWaiting){
  ONL.pausedVisit=null;
  window.MajabeedFriendlyEditor?.sync();
  if(!ONL.active)window.MajabeedSessionChat?.resetMajabeed?.();
  oReconnectClear();ONL.joinEpoch=(ONL.joinEpoch||0)+1;
  window.MajabeedFriendlyVoice?.disconnect('majabeed');
  uiOnlineEntryClear();
  document.getElementById('uiOnlineFeePending')?.remove();
  uiStopVoices();uiFinishSpectatorJoin('',{cancel:false,interrupted:keepWaiting});
  ONL.stateReady=false;ONL._returnPollStarting=false;clearInterval(ONL.connectionTimer);ONL.connectionTimer=null;oClearProbe();
  ONL.generation++;ONL.pollGen++;ONL.pendingMove=null;ONL.pollOffline=false;ONL._pollCancel?.();
  if(ONL._pollWake){ONL._pollWake();ONL._pollWake=null;}
  clearTimeout(ONL.reconnectTimer);ONL.reconnectTimer=null;
  const ws=ONL.ws;ONL.ws=null;
  if(ws){ws.onopen=null;ws.onmessage=null;ws.onclose=null;ws.onerror=null;try{ws.close();}catch(_){}}
  uiWalletSyncStop();
}
function oToast(txt){
  if(!$('#onl').classList.contains('hidden'))toast(txt);
}
function oSend(obj){
  const immediate=obj.type==='action'||obj.type==='react'||obj.type==='chat';
  if(immediate&&(ONL.stateReady===false||(ONL.transport!=='poll'&&ONL.ws?.readyState!==1)))return false;
  if(obj.type==='chat'&&window.MajabeedSessionChat?.maySendMajabeed()===false)return false;
  if(obj.type==='react'&&window.MajabeedSessionChat?.mayReactMajabeed()===false)return false;
  if(window.UISessionReturn?.blocked('majabeed')&&!['sessionAway','sessionReturn','leave','sync','ping','connectionAck'].includes(obj.type))return false;
  window.MajabeedSessionPreferences?.noteMajabeed(ONL,obj); if(ONL.stateReady===false&&ONL.status!==null&&!['leave','sessionAway'].includes(obj.type)){ONL.queue.push(obj);return;}
  if(ONL.transport==='poll'){ oPost(obj); return; }
  if(ONL.ws&&ONL.ws.readyState===1){try{ONL.ws.send(JSON.stringify(obj));}catch(e){if(immediate)return false;throw e;}}
  else if(immediate)return false;else ONL.queue.push(obj);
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
const GAME_SRV=window.MajabeedGameEnvironment.host;
// AdMob is configured in index.html through the native Capacitor bridge.
// FIX — استدعاء نقطة إعلان المكافأة سيرفرياً — يُستدعى بعد نجاح showRewardedAd فعلياً فقط، لا قبله أبداً
async function claimAdRewardClient(user){
  // Only the native reward event can start a new attempt. Persist a nonce,
  // never an identity token, so a lost reply can be reconciled after restart.
  const key='mj-earned-ad-v1:'+user.uid;
  const id=uiPendingAd(user,true);
  async function send(){
    const controller=new AbortController();
    let timeout;
    try{
      const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>{controller.abort();reject(Error('timeout'));},12000);});
      const idToken=await Promise.race([user.getIdToken(),deadline]);
      const res=await Promise.race([fetch('https://'+GAME_SRV+'/claim-ad-reward',{
        method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,
        body:JSON.stringify({idToken,rewardId:id})
      }),deadline]);
      return await Promise.race([res.json(),deadline]);
    }catch{return {ok:false,error:'network-error'};}
    finally{clearTimeout(timeout);}
  }
  let result=await send();
  if(['network-error','server-error'].includes(result?.error))result=await send();
  const confirmed=result?.ok===true&&Number.isSafeInteger(result.goldAfter)&&result.goldAfter>=0&&Number.isSafeInteger(result.amount);
  const waiting=result?.error==='cooldown'&&Number.isFinite(result.remainingMs);
  if(confirmed||waiting){
    if(uiPendingAd.memory.get(key)===id)uiPendingAd.memory.delete(key);
    try{if(localStorage.getItem(key)===id)localStorage.removeItem(key);}catch{}
  }
  return result||{ok:false,error:'network-error'};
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
  const pending=!!uiPendingAd(FB.user),collect=pending?'تأكيد المكافأة':'اجمع '+AD_REWARD_GOLD+' ذهب';
  const remaining=pending?0:adRewardRemainingMs(),seconds=Math.ceil(remaining/1000);
  const countdown=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  const collectible=(pending||ready)&&!_adRewardBusy&&remaining===0;
  for(const id of ['adRewardBtn','rwAd']){
    const button=document.getElementById(id);if(!button)continue;
    button.disabled=_adRewardBusy||remaining>0;
    button.setAttribute('aria-busy',String(_adRewardBusy));
  }
  for(const id of ['adRewardBtnTxt','rwAdSub']){
    const el=document.getElementById(id);if(el)el.textContent=collectible?collect:showing?'الإعلان قيد العرض':'إعلان المكافأة';
  }
  for(const id of ['adRewardStatus','rwAdStatus']){
    const el=document.getElementById(id);if(el)el.textContent=remaining>0?'إعادة المشاهدة بعد':collectible&&!pending?'بمشاهدة إعلان':'';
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
    homeClock.previousElementSibling.textContent=pending?'تأكيد':collectible?'اجمع':'إعلان';
    homeClock.textContent=collectible?AD_REWARD_GOLD+' ذهب':countdown;
    homeClock.dir=collectible?'rtl':'ltr';
  }
  const gift=document.getElementById('hDaily');
  if(gift)gift.setAttribute('aria-label',pending?'الهدايا، تأكيد المكافأة':collectible?'الهدايا، '+collect+' بمشاهدة إعلان':remaining>0?'الهدايا، إعلان المكافأة بعد '+countdown:'الهدايا');
  const badge=document.getElementById('hDailyBadge');
  if(badge)badge.classList.toggle('hidden',!((window.VipClient?.active?.()&&checkDaily().due)||collectible));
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
function uiPendingAd(user,earned=false){
  if(!user?.uid)return '';
  const key='mj-earned-ad-v1:'+user.uid;
  uiPendingAd.memory??=new Map();
  let id=uiPendingAd.memory.get(key);
  if(!id)try{id=localStorage.getItem(key);}catch{}
  if(/^[a-zA-Z0-9_-]{16,80}$/.test(id||''))return id;
  if(!earned)return '';
  id=globalThis.crypto?.randomUUID?.()||('ad-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-earned');
  uiPendingAd.memory.set(key,id);
  try{localStorage.setItem(key,id);}catch{}
  return id;
}
function uiResumeEarnedAd(){
  if(document.hidden||_adRewardBusy||!FB.user?.uid||FB.profileReadyUid!==FB.user.uid||!uiPendingAd(FB.user))return;
  // Recovery never invokes the ad SDK or presents an ad over a game.
  return watchAdForGold(true);
}
async function watchAdForGold(resumeOnly=false){
  if(_adRewardBusy)return;
  const user=FB.user,pending=!!uiPendingAd(user);
  if(!pending&&(resumeOnly===true||adRewardRemainingMs()>0))return;
  if(!FB.ready||!user){if(resumeOnly!==true)toast2('سجّل دخولك أولاً لاستلام ذهب الإعلان');return;}
  const origin=document.getElementById('shop')?.classList.contains('hidden')===false?'shop':'reward';
  if(!pending&&!uiRewardAdCanPresent(user,origin))return;
  const generation=typeof UI_COST==='undefined'?null:UI_COST.generation;
  const current=()=>FB.user===user&&(generation===null||generation===UI_COST.generation);
  _adRewardBusy=true;renderAdRewardBtn();
  try{
    if(!pending){
      // Preserve only the nonce after a native reward, never grant locally. A lost dismissal
      // or process restart retries the same account-bound request after returning.
      const watched=await showRewardedAd({purpose:'gold',isCurrent:()=>uiRewardAdCanPresent(user,origin),onEarned:()=>uiPendingAd(user,true)});
      if(!watched){if(uiRewardAdCanPresent(user,origin))toast2('لم تكتمل مشاهدة الإعلان، حاول مرة أخرى');return;}
    }
    const prior=localStorage.getItem('wb-gold'),revision=typeof uiWalletForAccount==='function'&&current()?uiWalletForAccount(user.uid):null;
    const r=await claimAdRewardClient(user);
    if(!current())return;
    const credited=r.ok===true&&Number.isSafeInteger(r.goldAfter)&&r.goldAfter>=0&&Number.isSafeInteger(r.amount);
    const waiting=r.error==='cooldown'&&Number.isFinite(r.remainingMs);
    if(credited||waiting){
      const cooldown=Number.isFinite(r.remainingMs)?Date.now()-(AD_REWARD_COOLDOWN_MS-Math.max(0,Math.min(AD_REWARD_COOLDOWN_MS,r.remainingMs))):Date.now();
      localStorage.setItem('wb-lastAdRewardTime',String(cooldown));
      if(Number.isSafeInteger(r.goldAfter)&&r.goldAfter>=0){
        // This total may predate a newer spend. Apply the same revision guard as gift claims.
        if(revision!==null&&typeof uiWalletConfirmedGold==='function')uiWalletConfirmedGold(r.goldAfter,revision,Number(prior)||0);
        else if(prior===localStorage.getItem('wb-gold'))localStorage.setItem('wb-gold',String(r.goldAfter));
        const balance=document.getElementById('shopGold');if(balance)balance.textContent=FB.unverifiedWallet===user.uid?'—':toH(Number(localStorage.getItem('wb-gold'))||0);
      }else if(typeof freshGold==='function')await freshGold();
      if(!current())return;
      refreshHome();
      if(resumeOnly!==true)toast2(credited?(r.replayed?'تم تأكيد مكافأة الإعلان':'🎉 حصلت على '+r.amount+' ذهب!'):'المكافأة غير جاهزة بعد، تابع العداد');
    }else if(resumeOnly!==true){
      toast2(r.error==='unauthorized'?'سجّل دخولك مجدداً لاستلام المكافأة':'تعذّر التأكيد، حاول مجددًا دون مشاهدة إعلان آخر');
    }
  }catch{if(current()&&resumeOnly!==true)toast2('تعذّر تأكيد المكافأة، حاول مرة أخرى');}
  finally{_adRewardBusy=false;renderAdRewardBtn();}
}
$('#adRewardBtn').onclick=watchAdForGold;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderAdRewardBtn();else{clearInterval(_adRewardTimer);_adRewardTimer=null;}});
window.addEventListener('pageshow',renderAdRewardBtn);
window.addEventListener('online',uiResumeEarnedAd);
document.addEventListener('visibilitychange',uiResumeEarnedAd);
window.addEventListener('majabeed-ads-ready',()=>window.MajabeedAds?.subscribe(updateAdRewardDisplay));
window.addEventListener('storage',event=>{if(event.key==='wb-lastAdRewardTime')renderAdRewardBtn();});
// حين ننشر على Cloudflare، الخادم منفصل عن الواجهة دائماً (نطاق مختلف)، فلا onSrvHost.
// إن كانت الواجهة على نفس نطاق الـWorker (نادر) نكتشفه؛ وإلا نتصل بالعنوان المطلق.
function onSrvHost(){ return location.host===GAME_SRV; }
function oBase(){ return (onSrvHost()?location.pathname.replace(/\/+$/,''):'https://'+GAME_SRV)+'/ws/'+ONL.room; }
function oWatchQuery(){return ONL.spectateOnly&&ONL.room?.startsWith('cm-')?'&spectate=1':'';}
async function oMatchHeaders(){return /^(lg-|cm-)/.test(ONL.room||'')&&FB.user?{authorization:'Bearer '+await uiBoundedIdToken(FB.user)}:{};}
async function uiOnlineJSON(url,options={},limit=12000,controller=new AbortController()){
  let timer;
  try{return await Promise.race([(async()=>{const response=await fetch(url,{...options,signal:controller.signal});if(!response.ok)throw Error('table-http-'+response.status);return response.json();})(),new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('table-timeout'));},limit);})]);}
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
}
function uiOnlineEntryFailed(message){
  if(!ONL.active||ONL.stateReady||ONL.status!==null)return false;
  oDisconnectTransport();
  const generation=ONL.generation,room=ONL.room;
  ONL._loaderHiddenOnce=true;$('#pageLoader').classList.add('hidden');$('#onlWait').classList.add('hidden');
  if(window.MajabeedRanked?.entryFailed?.(room,ONL.pid))return true;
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
    if((ONL.lobby?.ios344&&['start','config'].includes(obj.type)&&!obj.idToken)||obj.type==='sessionReturn'||obj.type==='sessionAway'||obj.action?.khatfaStrike||obj.type==='strikeShown'||(obj.type==='config'&&typeof obj.friendlyBidPassEnabled==='boolean'&&!obj.idToken))obj=await withIdToken(obj);
    const headers=await oMatchHeaders();if(!current())return;
    if(obj.type==='join'&&!obj.spectate&&ONL.friendlyJoinIntent)ONL.friendlyJoinIntent.sent=true;
    const manual=obj.type==='action'&&obj.moveId;
    if(manual&&(obj.moveId!==ONL.sentMoveId||ONL.pendingMove?.id!==obj.moveId))return;
    const d=await uiOnlineJSON(url,{method:'POST',headers,body:JSON.stringify(obj)},manual?2100:12000);if(!current())return;
    if(manual&&(obj.moveId!==ONL.sentMoveId||obj.moveId===ONL.reviewFinishedId))return;
    if(manual&&ONL.pendingMove?.id===obj.moveId){
      const p=ONL.pendingMove;p.posting=false;
      if(d?.ok){p.accepted=true;ONL._pollWake?.();}
      else if(d?.type==='error'){ONL.reviewFinishedId=p.id;ONL.pendingMove=null;}
      else if(!d?.type)oMoveRecheck(p.id);
    }
    uiWakeBidPoll(obj,d);
    if(d?.type&&d.type!=='error'){if(d.type==='state'||d.type==='strikeNotice')oHandle(d);else uiConnectionMessage(d);}
    if(d&&d.type==='error'){
      if(obj.type==='action'&&obj.moveId&&obj.moveId===ONL.sentMoveId)window.MJKhatfa?.reject(obj.moveId);
      if(uiClosedFriendlyRoom(d)||window.MajabeedFriendlyLobby?.receive(d))return;
      if(obj.type==='join'&&uiOnlineEntryFailed(d.error))return;
      if(uiSpectatorJoinPending()){uiFinishSpectatorJoin(d.error);return {ok:false,retry:false,error:d.error};}
      if(obj.type==='join')return {ok:false,retry:false,error:d.error};
      if(obj.type==='sessionReturn')window.UISessionReturn?.disconnected('majabeed');
      if(obj.type==='start'){uiSessionStartFailed();window.Mj344?.reconcile(d.code,room);}
      if(obj.type==='action'&&['settle','timeout'].includes(obj.action?.t))return;
      oToast(d.error);
    }
    return {ok:(d?.ok===true||!!d?.type)&&d.type!=='error'&&d.type!=='sessionReturnRejected',retry:d?.type==='sessionReturnRejected'?false:undefined};
  }catch(e){
    if(current()&&obj.moveId&&ONL.pendingMove?.id===obj.moveId){
      ONL.pendingMove.posting=false;
      oMoveRecheck(obj.moveId);
    }
    if(current()&&obj.type==='join'&&uiSpectatorJoinPending())uiFinishSpectatorJoin('تعذّر تأكيد المقعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');if(current()&&obj.type==='sessionReturn')window.UISessionReturn?.disconnected('majabeed');if(current()&&obj.type==='start'){uiSessionStartFailed();oToast('تعذّر تأكيد البدء؛ تحقق من الاتصال');}return {ok:false,retry:!/^table-http-(401|403)$/.test(e?.message||'')};}
}
// If a POST is accepted while a poll is in flight, fetch its authoritative
// snapshot before sleeping. Never count an acknowledgement as a vote.
function uiWakeBidPoll(message,response){
  if(ONL.transport!=='poll'||message.type!=='action'||!response?.ok||
     !['eat','steal','bid','bidPass'].includes(message.action?.t))return;
  const v=ONL.view;
  if(v?.mode!=='team'||v.seats?.length!==4||document.hidden)return;
  if(Number.isSafeInteger(response.seq)&&response.seq>ONL.pollSeq){
    ONL.bidPollSeq=Math.max(ONL.bidPollSeq||0,response.seq);
    ONL._pollWake?.();
  }
}
function uiBidPollDelay(got){
  if(document.hidden)return got?250:15000;
  if(ONL.bidPollSeq>ONL.pollSeq){ONL.bidPollSeq=0;return 65;}
  if(got)return 250;
  const v=ONL.view;
  if(ONL.status==='playing'&&v?.mode==='team'&&v.seats?.length===4&&!ONL.spectateOnly){
    const left=(v.waqf?.deadline||0)-oNow();
    if(v.phase==='waqf'&&Array.isArray(v.waqf?.passed)&&left>0)return left>3900?420:800;
    // A bot can open an auction and receive its first passes in under 2.5 s.
    const remaining=(v.turnDeadline||0)-oNow();
    if(v.phase==='turn'&&v.isFriendlySession&&String(v.turn).startsWith('bot-')&&remaining>6200)return 850;
  }
  return 2500;
}
async function oPollLoop(){
  const my=++ONL.pollGen,generation=ONL.generation,room=ONL.room,uid=FB.user?.uid;
  const current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&ONL.transport==='poll'&&ONL.pollGen===my;
  if(!oPollLoop._visHooked){
    oPollLoop._visHooked=1;
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible'&&ONL.transport==='poll'){
        ONL._pollCancel?.();ONL._pollWake?.();
      }
    });
  }
  let failures=0,refresh=false,epoch='';
  while(current()){
    let got=false,cancelled=false;
    const ctrl=new AbortController();
    const cancel=()=>{cancelled=true;ctrl.abort();};
    ONL._pollCancel=cancel;
    const playing=ONL.status==='playing'&&!document.hidden&&!ONL.spectateOnly;
    try{
      const headers=await oMatchHeaders();
      if(!current())break;
      if(cancelled)continue;
      const review=ONL.pendingMove?.review?ONL.pendingMove.id:null;
      const since=refresh||review?-1:ONL.pollSeq;
      const query='?poll=1&nowait=1&since='+since+'&pid='+encodeURIComponent(ONL.pid)+oWatchQuery()+(review?'&review=1':'')+(epoch&&since>0?'&epoch='+encodeURIComponent(epoch):'');
      const sent=Date.now(),bid=ONL.view?.phase==='waqf';
      const d=await uiOnlineJSON(oBase()+query,{headers},playing?(bid?1350:1800):12000,ctrl);
      if(!current())break;
      if(cancelled)continue;
      if(d?.msg?.type==='error'){
        if(d.msg.code==='ACCOUNT_BLOCKED'||uiClosedFriendlyRoom(d.msg)){
          if(d.msg.code==='ACCOUNT_BLOCKED'){ONL.pollOffline=true;$('#connDot').classList.add('off');oReconnectJoinFailed(d.msg.error,false);}
          break;
        }
        throw Error('poll-retry');
      }
      if(!Number.isSafeInteger(d?.seq)||d.msg&&d.msg.type!=='state'||since<0&&!d.msg||
          !d.msg&&(d.seq!==ONL.pollSeq||epoch&&d.epoch&&d.epoch!==epoch))throw Error('missing-state');
      if(typeof d.epoch==='string'&&d.epoch.length<=100)epoch=d.epoch;
      if(d.msg){
        if(review)d.msg.reviewMoveId=review;
        if(d.msg.view)oClockSample(d.msg.view.now,sent,d.msg.view);
        oHandle(d.msg);
        if(!current())break;
        got=true;
      }
      ONL.pollSeq=d.seq;
      if(ONL.bidPollSeq<=d.seq)ONL.bidPollSeq=0;
      failures=0;refresh=false;ONL.pollOffline=false;
      $('#connDot').classList.remove('off');
    }catch(e){
      if(!current())break;
      if(cancelled)continue;
      failures++;refresh=true;ONL.pollOffline=true;
      $('#connDot').classList.add('off');
      if(failures===1&&playing)oToast('تأخر الاتصال، نحدّث الطاولة');
    }finally{if(ONL._pollCancel===cancel)ONL._pollCancel=null;}
    if(!current())break;
    const delay=failures?(document.hidden?15000:Math.min(5000,250*2**Math.min(5,failures-1))):
      ONL.pendingMove?.review?150:uiBidPollDelay(got);
    await new Promise(resolve=>{
      let timer;
      const wake=()=>{clearTimeout(timer);if(ONL._pollWake===wake)ONL._pollWake=null;resolve();};
      ONL._pollWake=wake;timer=setTimeout(wake,delay);
    });
  }
}
async function switchToPoll(){
  if(!ONL.active||ONL.pausedVisit||ONL.transport==='poll')return;
  const generation=ONL.generation,room=ONL.room;
  const uid=FB.user?.uid,joinEpoch=ONL.joinEpoch=(ONL.joinEpoch||0)+1,current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&ONL.joinEpoch===joinEpoch;
  ONL.transport='poll';
  window.MajabeedFriendPresence?.bindMajabeed(uid,room,generation);
  ONL.stateReady=false;clearInterval(ONL.connectionTimer);oClearProbe();oArmJoinDeadline(current);
  if(ONL.ws){ONL.ws.onopen=null;ONL.ws.onmessage=null;ONL.ws.onclose=null;try{ONL.ws.close();}catch(_){}ONL.ws=null;}
  const join=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,tableView:'classic',features:{sessionReturn:1,connectionQuality:1,freeFriendly:1,bidPass:1,bidPassSolo:1,khatfaStore:1,reactionVersion:2},sessionToken:ONL.sessionToken,sessionResume:oHasReturnSeat()?window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch):undefined,playerId:ONL.pid,name:(localStorage.getItem('wb-name')||$('#nameIn').value||$('#lobbyName')?.value||'').trim(),avatar:myAvatar(),tier:ONL.pendingTier||undefined,mode:ONL.pendingTier?(ONL.pendingMode||'solo'):undefined,spectate:oWatchOnJoin()||undefined,friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined,...window.Mj344?.roomTerms(ONL.room)});
  if(!current()||ONL.transport!=='poll')return;
  if(ONL.spectateOnly&&oWatchOnJoin())join.spectate=true;
  if(join.spectate&&ONL.friendWatch)join.friendWatch=true;
  if(FB.user&&!join.idToken){oReconnectJoinFailed('تعذّر تأكيد تسجيل الدخول. تحقق من الاتصال ثم أعد المحاولة.',join.authRetryable!==false);return;}
  const joined=await oPost(join);
  if(!current()||ONL.transport!=='poll')return;
  if(!joined?.ok){oReconnectJoinFailed(joined?.error,joined?.retry!==false);return;}
  while(ONL.queue.length){const queued=ONL.queue.shift();if(!['action','react'].includes(queued.type))oPost(queued);}
  oPollLoop();
}
function oAction(a){
  const manual=['eat','steal','throw','pass','bid','bidPass'].includes(a.t);
  const unavailable=ONL.stateReady===false||ONL.transport==='poll'&&ONL.pollOffline;
  if((manual||['setName','settle','timeout'].includes(a.t))&&(unavailable||ONL.paymentPending||ONL.spectateOnly||!uiOnlineCanPlay())){
    if(manual&&unavailable&&!ONL.spectateOnly)oToast('لم تُرسل الحركة، انتظر عودة الاتصال');
    return false;
  }
  const id=manual?(Date.now().toString(36)+'-'+(ONL.moveSeq=(ONL.moveSeq||0)+1)):null;
  const moveWindow=ONL.view?.moveWindow;
  ONL.lastSent=a.t;
  if(manual){
    ONL.sentMoveId=id;
    ONL.pendingMove={id,uid:FB.user?.uid,generation:ONL.generation,room:ONL.room,epoch:ONL.joinEpoch,
      match:ONL.sessionMatch,window:moveWindow,card:a.cardId,vote:a.t==='bidPass'?a:null,posting:ONL.transport==='poll'};
  }
  if(oSend({type:'action',action:a,...(moveWindow?{moveWindow}:{}),...(id?{moveId:id}:{})})===false){
    if(manual){ONL.pendingMove=null;oToast('لم تُرسل الحركة، تحقق من الاتصال');}
    return false;
  }
}
function enterOnline({restore=false}={}){
  if(window.MajabeedAdSafety?.beforeEntry()===false)return false;
  ac();
  // ملاحظة: تصفير pendingTier لا يتم هنا — هذي الدالة مشتركة ويستدعيها مسار البحث عن مباراة نفسه بعد ضبط الطبقة مباشرة.
  // التصفير يتم عند نقاط الدخول التي تبدأ حرة فعلاً (إنشاء مجموعة، رابط غرفة، دعوة).
  const params=new URLSearchParams(location.search);
  let room=params.get('room');const existingRoom=!!room;if(!existingRoom){ONL.friendlyEconomyVersion=null;ONL.friendlyJoinIntent=null;}
  if(room?.startsWith('f6-')){uiClearRoomRoute();goHome();toast2('هذه الجلسة لم تعد متاحة');return false;}
  if(!room){room=Math.random().toString(36).slice(2,8);
    const terms=window.MajabeedFriendlyEditor?.creationTerms?.();
    if(!ONL.pendingTier&&window.Mj344&&!window.Mj344.rememberRoom(room,terms)){
      toast2('اختر تفاصيل الجلسة أولًا');return false;
    }
    params.set('room',room);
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
  ONL.pendingMove=null;ONL.pollOffline=false;ONL.tableClock=null;ONL.clockPingAt=undefined;
  ONL.room=room; ONL.active=true; ONL.sel=null; ONL.namedSent=false; ONL.transport='ws'; ONL.wsFails=0; ONL.queue=[]; ONL.pollSeq=0; ONL.bidPollSeq=0; ONL.status=null; ONL.view=null;ONL.sessionScene=null;  ONL.friendlyChatEnabled=true; ONL.you=null; if(!existingRoom&&!restore&&!ONL.pendingTier)window.MajabeedSessionPreferences?.beginMajabeed(room);
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  uiSessionStartReset();
  ONL.spectateOnly=params.get('spectate')==='1';
  ONL.friendWatch=ONL.spectateOnly&&ONL.friendWatchHint===room;
  uiRememberRoom(room,ONL.spectateOnly?'watch':'play'); // NEW CODE — نقرأها طازجة بكل دخول (لا نعتمد على حالة سابقة قد تكون باقية من زيارة تانية)
  let pid=localStorage.getItem('wb-player-id')||sessionStorage.getItem('wb-player-id');
  if(!pid){pid='p-'+Math.random().toString(36).slice(2,10);}
  localStorage.setItem('wb-player-id',pid);
  ONL.pid=ONL.spectateOnly&&room.startsWith('cm-')?'cv-'+crypto.randomUUID():ONL.assignmentPid?.room===room?ONL.assignmentPid.pid:room.startsWith('lg-')&&FB.user?'lp-'+FB.user.uid:pid;
  // FIX — كان هنا $('#inviteLink').value=location.href؛ العنصر أُزيل من اللوبي (رابط غير محتاج)، فحذفنا هذا السطر معه
  // اسم اللاعب: من الإعداد أو المحفوظ سابقاً
  const savedNm=(localStorage.getItem('wb-name')||$('#nameIn').value||'').trim();
  $('#lobbyName').value=savedNm;
  ONL._loaderHiddenOnce=false; // NEW CODE — نصفّرها لكل محاولة دخول جديدة (تُخفى مرة وحدة فقط عند أول حالة حقيقية بـoHandle)
  $('#pageLoaderTxt').textContent='جارٍ الدخول للطاولة…'; // NEW CODE
  $('#pageLoader').classList.remove('hidden'); $('#pageLoader').style.opacity='1'; // NEW CODE
  uiOnlineEntryBegin(generation,room);
  show('onl');
  uiLobbySetTab('seats');$('#onlWait').classList.add('uiLobbyCompact');
  $('#onlWait').classList.add('hidden'); // A lobby is shown only after an authoritative state arrives.
  $('#oOver').classList.add('hidden');
  oConnect();
  if(ONL.iv)clearInterval(ONL.iv);
  ONL.iv=setInterval(oTick,180);
  if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync();
  else if(FB.ready&&FB.user){ try{ FB.db.collection('players').doc(FB.user.uid).set({activeRoom:null,activeSince:Date.now(),activeGame:'majabeed'},{merge:true}); }catch(e){} }
  if(ONL.hbIv)clearInterval(ONL.hbIv); // NEW CODE — نبضة دورية: تحدّث activeSince كل 60 ثانية طول الاتصال الفعلي، عشان "النشاط الحالي" بلوحة التحكم يعكس الواقع لا وقت الانضمام فقط
  ONL.hbIv=setInterval(()=>{
    if(FB.ready&&FB.user&&ONL.active&&!ONL.pausedVisit){if(window.MajabeedFriendPresence)window.MajabeedFriendPresence.sync({refresh:true});else try{ FB.db.collection('players').doc(FB.user.uid).set({activeSince:Date.now()},{merge:true}); }catch(e){} }
  },60000);
  return true;
}
// NEW CODE ================= قائمة الجلسات النشطة =================
// استماع حي واحد طوال عمر الصفحة (لا يُعاد كل فتح نافذة) — يحدّث شارة الزر بالرئيسية دائمًا، ويحدّث
// محتوى النافذة فقط وقت فتحها فعليًا. يقرأ العميل مجموعة active_rooms مباشرة عبر Firebase SDK (يكتبها
// السيرفر فقط عبر REST بحساب خدمة يتجاوز قواعد الأمان أصلاً — راجع db.js: publishRoomStatus/removeRoomStatus).
let ACTIVE_SESSIONS=[]; let ACTIVE_SESSIONS_STATUS="idle";
const ACTIVE_SESSION_MAX_AGE_MS=20*60*1000;
let activeSessionsNetworkGeneration=0;
// Ignore legacy directory records with no participant, even before their room wakes to delete them.
function uiActiveSessionVisible(d,now=Date.now()){
  if(d?.id?.startsWith('f6-')||d?.maxPlayers>4||d?.seats?.length>4)return false;
 return !!d&&['lobby','playing'].includes(d.status)&&Number.isFinite(d.updatedAt)&&now-d.updatedAt<ACTIVE_SESSION_MAX_AGE_MS&&Array.isArray(d.seats)&&d.seats.some(p=>p&&!p.isBot&&!p.bot);
}
function uiActiveSessionsGame(){return 'majabeed';}
function uiActiveSessionsUnavailable(){
  startActiveSessionsListener._at=0;
  ACTIVE_SESSIONS_STATUS='error';
  const count=$('#sessCountNum');if(count)count.textContent='—';
  if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList();
}
window.addEventListener('offline',()=>{
  activeSessionsNetworkGeneration++;
  startActiveSessionsListener._pending=null;
  uiActiveSessionsUnavailable();
});
window.addEventListener('online',()=>{
  if(!document.hidden&&(!$('#home').classList.contains('hidden')||!$('#sessionsModal').classList.contains('hidden')))startActiveSessionsListener(true);
});
async function startActiveSessionsListener(force){
  if(!FB.ready||!FB.db||document.hidden||uiActiveSessionsGame()==='baloot')return;
  if(navigator.onLine===false){uiActiveSessionsUnavailable();return;}
  if(startActiveSessionsListener._pending)return startActiveSessionsListener._pending;
  if(!force&&Date.now()-(startActiveSessionsListener._at||0)<60000)return;
  const generation=UI_COST.generation,network=activeSessionsNetworkGeneration;
  const current=()=>generation===UI_COST.generation&&network===activeSessionsNetworkGeneration&&uiActiveSessionsGame()==='majabeed';
  ACTIVE_SESSIONS_STATUS='loading';
  if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList();
  const query=FB.db.collection('active_rooms').where('updatedAt','>',Date.now()-ACTIVE_SESSION_MAX_AGE_MS).orderBy('updatedAt','desc');
  const read=query.get({source:'server'}).then(snap=>{
    if(!current())return;
    if(snap.metadata?.fromCache){uiActiveSessionsUnavailable();return;}
    startActiveSessionsListener._at=Date.now();
    ACTIVE_SESSIONS_STATUS='ready';
    const now=Date.now();
    ACTIVE_SESSIONS=snap.docs.map(doc=>({...doc.data(),id:doc.id})).filter(room=>uiActiveSessionVisible(room,now));
    const total=ACTIVE_SESSIONS.length;
    const count=$('#sessCountNum');if(count)count.textContent=toH(total);
    const label=$('#sessCountLbl');if(label)label.textContent=total===1?'جلسة مباشرة':'جلسات مباشرة';
    if(!$('#sessionsModal').classList.contains('hidden'))renderSessionsList();
  }).catch(error=>{
    if(!current())return;
    uiActiveSessionsUnavailable();
    console.warn('active_rooms read failed',error?.code||'unavailable');
  }).finally(()=>{
    if(startActiveSessionsListener._pending===read)startActiveSessionsListener._pending=null;
  });
  startActiveSessionsListener._pending=read;
  return read;
}
function uiWatchIcon(){return '<svg class="uiWatchIcon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';}
function sessionCardHTML(roomId,d){return window.MajabeedSessionsCatalog.card({...d,id:roomId},'majabeed',FB.user?.uid);}
function renderSessionsList(){
  window.MajabeedSessionsCatalog?.render({game:'majabeed',rows:ACTIVE_SESSIONS_STATUS==='loading'?null:ACTIVE_SESSIONS,error:ACTIVE_SESSIONS_STATUS==='error',uid:FB.user?.uid,
    onJoin:uiJoinListedSession,onCode:window.MajabeedFriendlyLobby?.openCode,onRefresh:()=>startActiveSessionsListener(true),
    onCreate:()=>{document.getElementById('sessionsClose').click();document.getElementById('hGroup').click();}});
}
async function uiJoinListedSession(roomId,spectate){
  const row=ACTIVE_SESSIONS.find(r=>r.id===roomId);
  if(!row||ACTIVE_SESSIONS_STATUS!=='ready')return;
  const catalog=window.MajabeedSessionsCatalog;
  const uid=FB.user?.uid;
  const model=catalog.model(row,'majabeed',uid);
  if(!model.duel||spectate)return joinActiveSession(roomId,spectate);
  const button=[...document.querySelectorAll('#sessionsList [data-sc-action="join"]')].find(b=>b.dataset.room===roomId);
  if(!uid||!model.joinable||!button||button.disabled)return;
  // The second seat can fill while the list is open. Recheck only this duel.
  const generation=activeSessionsNetworkGeneration;
  const current=()=>button.isConnected&&!$('#sessionsModal').classList.contains('hidden')&&
    generation===activeSessionsNetworkGeneration&&ACTIVE_SESSIONS.includes(row)&&FB.user?.uid===uid&&!ONL.active&&!MATCH.on;
  button.disabled=true;
  button.setAttribute('aria-busy','true');
  let snap;
  try{
    snap=await FB.db.collection('active_rooms').doc(roomId).get({source:'server'});
  }catch(_){
    if(current())toast2('تعذّر تحديث الجلسة، حاول مجددًا');
    return;
  }finally{
    button.disabled=false;
    button.removeAttribute('aria-busy');
  }
  if(!current())return;
  const latest=snap.exists&&!snap.metadata?.fromCache?{...snap.data(),id:roomId}:null;
  if(!uiActiveSessionVisible(latest)||latest.isPublic===false||!catalog.model(latest,'majabeed',uid).joinable){
    toast2(latest?.status==='playing'?'بدأت المواجهة، يمكنك مشاهدتها':latest?.status==='lobby'?'اكتمل العدد':'الجلسة غير متاحة الآن');
    startActiveSessionsListener(true);
    return;
  }
  return joinActiveSession(roomId,false);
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
// Capture the original gesture, including buttons inside the Khatfa shadow root.
// Card actions and spoken shortcuts already have their own sound paths.
window.addEventListener('click',event=>{
  if(!event.isTrusted||uiAudioBlocked())return;
  const path=event.composedPath();
  const button=path.find(el=>el?.matches?.('button,[role="button"],[role="tab"],a[href],summary,input[type="checkbox"],input[type="radio"],[data-cmd]'));
  if(!button||button.matches(':disabled,[aria-disabled="true"],[hidden],#oSnd,#sndBtn,[data-cmd="sound"],[data-cmd="strike"],[data-cmd="throw"],[data-cmd="cancel"],[data-phrase],.playing,.card'))return;
  if(path.some(el=>el?.matches?.('[inert],#oChatQuickTab,.handCards')))return;
  SFX.tick();
  UI_AUDIO.buttonTap=event;
  setTimeout(()=>{if(UI_AUDIO.buttonTap===event)UI_AUDIO.buttonTap=null},0);
},true);
$('#hSessions').onclick=async()=>{
  const uid=FB.user?.uid,button=$('#hSessions'),route=typeof UI_COST==='undefined'?null:UI_COST.routeVisit;
  const eligible=()=>!!uid&&FB.user?.uid===uid&&(route===null||route===UI_COST.routeVisit)&&
    !$('#home').classList.contains('hidden')&&$('#frame').dataset.majabeedGame!=='baloot'&&$('#sessionsModal').classList.contains('hidden')&&
    !ONL.active&&!MATCH.on&&$('#game').classList.contains('hidden')&&!document.documentElement?.classList.contains('mjRankedLocked')&&
    !document.documentElement?.classList.contains('mcPageLocked')&&!document.getElementById('homeInviteSeal')?.open;
  if(document.hidden||window.MajabeedEntryGate.busy||!eligible())return false;
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{return await window.MajabeedEntryGate.run(()=>{
    // The gate already waits for native ad dismissal. A Plus lookup can also finish behind a phone call.
    if(document.hidden||!eligible())return false;
    startActiveSessionsListener(true);$('#sessionsModal').classList.remove('hidden');renderSessionsList();return true;
  },{isCurrent:eligible});}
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
function leaveOnline(){return uiFinishOnlineSession(false);}
function uiFinishOnlineSession(serverClosed){
  document.getElementById('onlineFriendsModal')?.remove();
window.MajabeedFriendlyVoice?.disconnect('majabeed');
  window.UISessionReturn?.reset('majabeed');
  uiRememberRoom(ONL.room,'dismissed');
  uiFriendlyEntryCancel();
  const leaveMessage=uiOnlineLeaveMessage();
  const rankedExit=!serverClosed&&window.MajabeedRanked?.beginExit?.(leaveMessage)===true;
  uiHomeWalletTrackLeave();
  uiSessionStartReset();
  if(typeof uiCancelResultPreparation==='function')uiCancelResultPreparation();
  $('#pageLoader').dataset.scene='signature';
  $('#pageLoaderTxt').textContent='جارٍ الخروج…'; // NEW CODE
  $('#pageLoader').classList.remove('hidden'); $('#pageLoader').style.opacity='1'; // NEW CODE
  $('#quitConfirm').classList.add('hidden');
  $('#specNotice').classList.add('hidden');
  ONL._specNoticeKey=null;ONL._specDismissedKey=null;
  if(!serverClosed&&!rankedExit)uiOnlineLeaveFallback(leaveMessage);
  ONL.active=false;
  if(ONL.iv){clearInterval(ONL.iv);ONL.iv=null}
  if(ONL.ws){try{if(!serverClosed&&ONL.ws.readyState===1)ONL.ws.send(JSON.stringify(leaveMessage));}catch(e){} try{ONL.ws.onclose=null;ONL.ws.close()}catch(e){}} // NEW CODE — أضفنا إرسال leave قبل الإغلاق: يفعّل عقوبة السيرفر الفورية بدل انتظار مهلة الحضور
  oDisconnectTransport();
  ONL.assignmentPid=null;ONL.cup=null;ONL.paymentPending=false;ONL.friendlyJoinIntent=null;ONL.view=null;ONL.status=null;ONL.transport='ws';
  ONL.room=null;ONL.you=null;ONL.queue=[];ONL.sessionMatch=null;ONL.sessionToken=null;
  MATCH.on=false;QUICK_SEARCH.wanted=false;QUICK_SEARCH.tier=null;QUICK_SEARCH.assigned=false;QUICK_SEARCH.botAssigned=false;quickClose();
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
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
function uiSessionReturnIdentity(){return ONL.active&&(oHasReturnSeat()||window.UISessionReturn?.blocked('majabeed'))&&FB.user?.uid&&ONL.room&&ONL.sessionMatch&&ONL.sessionToken?{uid:FB.user.uid,room:ONL.room,match:ONL.sessionMatch,token:ONL.sessionToken}:null;}
// Keep a short-lived hint only for an explicitly suspended, seated visit.
function uiRememberDeparture(r){
  if(!r||!ONL.pid||ONL.pid!==ONL.you||!oHasReturnSeat()||ONL.tournament||/^(?:cup-|lg-)/.test(r.room))return;
  const {uid,match,room,token,awayId,deadline}=r;
  const {pid,friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion}=ONL;
  try{localStorage.setItem('wb-cold-return:'+uid,JSON.stringify({
    uid,match,room,token,awayId,deadline,pid,friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion
  }));}catch(_){}
}
function uiForgetDeparture(r){
  try{
    const key='wb-cold-return:'+r.uid,raw=JSON.parse(localStorage.getItem(key)||'null');
    if(raw?.token===r.token&&raw.match===r.match)localStorage.removeItem(key);
  }catch(_){}
}
// A URL, activeRoom and the local hint do not confer a seat. Verify the
// owner and the exact match before showing an offer, without joining.
async function uiOfferColdReturn(user,visit,serial){
  const uid=user.uid,key='wb-cold-return:'+uid,api=window.UIConnectionQuality;
  if(!api?.showReturnPrompt||!window.UISessionReturn||UI_ACCOUNT.cold)return false;
  let info;
  try{info=JSON.parse(localStorage.getItem(key)||'null');}catch(_){return false;}
  if(!info)return false;
  const {room,pid,token,match,awayId,deadline}=info;
  const active=()=>FB.user===user&&FB.auth.currentUser?.uid===uid&&FB.profileReadyUid===uid&&
    !ONL.active&&!MATCH.on&&ONL.generation===visit&&UI_FRIENDLY_ENTRY.serial===serial&&
    !window.MajabeedEntryGate?.busy&&!uiHomeWalletLeavingRoom(room)&&
    document.getElementById('home')?.classList.contains('hidden')===false;
  const start=Date.now(),tokenOK=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{16,100}$/.test(v);
  if(info.uid!==uid||!Number.isSafeInteger(deadline)||deadline<=start||deadline-start>60000||
    typeof room!=='string'||!/^(?!cup-|lg-)[A-Za-z0-9_-]{1,160}$/.test(room)||
    typeof pid!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(pid)||
    typeof match!=='string'||!match.startsWith(room+'|')||match.length>240||
    !tokenOK(token)||!tokenOK(awayId)||uiRoomPreference(room)?.mode!=='play'){
    uiForgetDeparture(info);return false;
  }
  if(!active()||document.hidden)return false;
  const controller=new AbortController();
  const attempt={shown:false,cancel(){
    if(UI_ACCOUNT.cold!==attempt)return;
    UI_ACCOUNT.cold=null;controller.abort();
    if(attempt.shown)api.hideReturnPrompt();
  }};
  UI_ACCOUNT.cold=attempt;
  const current=()=>UI_ACCOUNT.cold===attempt&&active()&&!document.hidden;
  const timer=setTimeout(()=>controller.abort(),Math.min(4500,deadline-start));
  try{
    const idToken=await uiBoundedIdToken(user,false,2500);
    if(!current()||controller.signal.aborted)return false;
    const headers={'content-type':'application/json'};
    if(room.startsWith('cm-'))headers.authorization='Bearer '+idToken;
    const url='https://'+GAME_SRV+'/ws/'+room+'?send=1&pid='+encodeURIComponent(pid);
    const reply=await fetch(url,{method:'POST',headers,body:JSON.stringify({type:'sessionCheck',idToken,match,token}),signal:controller.signal});
    const data=await reply.json();
    if(!reply.ok||!current()||controller.signal.aborted||!data?.ok||data.match!==match||!tokenOK(data.awayId)||
       !Number.isSafeInteger(data.until)||!Number.isSafeInteger(data.now))return false;
    const remaining=data.until-data.now;
    if(remaining<=0||remaining>60000)return false;
    const end=Math.min(deadline,start+remaining);
    if(Date.now()>=end)return false;
    const done=()=>{if(UI_ACCOUNT.cold!==attempt)return;uiForgetDeparture(info);attempt.cancel();};
    const accept=()=>{
      if(!current()||Date.now()>=end){done();return;}
      const lease={uid,room,token,match,deadline:end,awayId:data.awayId,order:Number(/^v2_(\d+)_/.exec(awayId)?.[1])||0};
      const {friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion}=info;
      UI_ACCOUNT.returning.set(uid,{lease,pid,you:pid,friendlyParticipationId,friendlyMatchId,friendlyEconomyVersion});
      attempt.cancel();
      if(!uiAccountReturn(uid,true)){uiForgetDeparture(info);toast2('تعذّرت استعادة المقعد');}
    };
    attempt.shown=api.showReturnPrompt({deadline:end,onReturn:accept,onLeave:done,onExpire:done})===true;
    return attempt.shown;
  }catch(_){return false;}
  finally{clearTimeout(timer);if(!attempt.shown)attempt.cancel();}
}
function uiSessionReturnConfigure(){
  window.UISessionReturn?.configure('majabeed',{
    identity:uiSessionReturnIdentity,
    remember:uiRememberDeparture,forget:uiForgetDeparture,
    retryReturn:()=>{if(!ONL.active)return;oDisconnectTransport();},
    retryJoin:()=>{if(ONL.active&&!ONL.stateReady)oReconnectJoinFailed();},
    eligible:()=>oHasReturnSeat(),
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
  if((msg.type==='error'&&uiClosedFriendlyRoom(msg))||window.MajabeedFriendlyLobby?.receive(msg))return true;
  if(msg.type==='connectionProbe'){
    if(Number.isFinite(msg.now))oClockSample(msg.now,ONL.clockPingAt);
    ONL.clockPingAt=undefined;
    if(!document.hidden&&ONL.ws?.readyState===1)ONL.ws.send(JSON.stringify({type:'connectionAck',id:msg.id}));
    if(msg.connections){ONL.connections=msg.connections;window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,msg.now);}
    return true;
  }
  if(msg.type==='connectionStatus'){ONL.connections=msg.connections||{};window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,msg.now);return true;}
  return msg.type!=='state'&&window.UISessionReturn?.handle('majabeed',msg)===true;
}
function uiConnectionPaint(){if(!ONL.active)return;window.UIConnectionQuality?.paintMajabeed(ONL.view,ONL.you,ONL.connections,Date.now()+(ONL.offset||0));}
function uiConnectionStart(){
  clearInterval(ONL.connectionTimer);oClearProbe();
  const generation=ONL.generation,room=ONL.room,uid=FB.user?.uid,ws=ONL.ws;
  const current=()=>oSessionCurrent(generation,room)&&FB.user?.uid===uid&&ONL.transport==='ws'&&
    ONL.ws===ws&&ws?.readyState===1&&ONL.stateReady&&!document.hidden;
  // Keep the existing heartbeat frequency on a healthy table. One missed
  // response gets a second challenge after the server's 10s probe window.
  function ping(retry=false){
    if(!current()||ONL.connectionCheck!=null)return;
    const timer=ONL.connectionCheck=setTimeout(()=>{
      if(ONL.connectionCheck!==timer)return;
      oClearProbe();
      if(!current())return;
      if(!retry){ping(true);return;}
      // Never replay a move, fee confirmation or stale admission. The normal
      // retry path owns the socket and its bounded fallback to authenticated HTTP.
      ONL.queue=ONL.queue.filter(m=>m.type==='sync'||m.type==='wallet-sync');
      uiFinishSpectatorJoin('',{cancel:false,interrupted:true});uiSessionStartFailed();oReconnectJoinFailed();
    },11000);
    try{ONL.clockPingAt=Date.now();ws.send(JSON.stringify({type:'connectionPing'}));}catch(_){}
  }
  ping();ONL.connectionTimer=setInterval(ping,25000);
}
let UI_SESSION_RETURN_HOME=false;
// A short interruption in a friendly lobby or while watching is not an
// explicit leave. Keep only the current visit in memory, never an active
// player's return lease. Rejoin through the authenticated transport.
function uiPauseVisit(){
  if(ONL.pausedVisit)return true;
  const {active,room,you,status,lobby,sessionToken,view}=ONL,uid=FB.user?.uid;
  if(!active||!room||!you||!uid||!sessionToken||MATCH.on)return false;
  const friendlyLobby=status==='lobby'&&lobby?.creator&&!ONL.cup&&!ONL.league&&!ONL.tournament&&
    !ONL.pendingTier&&!lobby.tier?.fee&&!/^(?:pub-|lg-|cup-|cm-|f6-)/.test(room);
  const viewer=status==='playing'&&view&&(ONL.spectateOnly||view.viewerStatus==='waiting'||
    view.viewerStatus==='spectator'&&view.isFriendlySession===true);
  if(!friendlyLobby&&!viewer)return false;
  const admission=ONL.spectatorAdmission;
  const preserve=admission&&admission.uid===uid&&admission.room===room&&admission.generation===ONL.generation;
  ONL.sel=null;ONL.queue=[];oCloseTransport(true);
  if(friendlyLobby&&typeof UI_SESSION_START!=='undefined'&&UI_SESSION_START.pending)uiSessionStartFailed();
  if(preserve){
    admission.generation=ONL.generation;
    if(ONL.spectatorJoin)ONL.spectatorJoin.generation=ONL.generation;
  }
  ONL.pausedVisit={uid,room,you,sessionToken,generation:ONL.generation,
    until:Date.now()+(friendlyLobby||view?.viewerStatus==='waiting'?20000:60000)};
  UI_SESSION_RETURN_HOME=false;
  return true;
}
function uiSessionBackground(source){
if(window.MajabeedFriendlyVoice?.deferLifecycle(source))return;
window.MajabeedFriendlyVoice?.suspend();
  if(window.MajabeedFriendlyLobby?.shareBackground?.())return;
  uiSessionReturnConfigure();if(window.UISessionReturn?.background('majabeed'))return;
  if(uiPauseVisit())return;
  uiSessionDismiss();
}
function uiSessionDismiss(){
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
  for(const id of ['onl','match','quitConfirm','specNotice','pageLoader'])document.getElementById(id)?.classList.add('hidden');
}
function uiSessionForeground(){
  if(window.MajabeedFriendlyLobby?.shareForeground?.()){UI_SESSION_RETURN_HOME=false;return;}
  uiSessionReturnConfigure();if(window.UISessionReturn?.foreground('majabeed'))return;
  if(document.hidden)return;
  const visit=ONL.pausedVisit;
  if(visit){
    ONL.pausedVisit=null;
    if(!oSessionCurrent(visit.generation,visit.room)||ONL.sessionToken!==visit.sessionToken||ONL.you!==visit.you)return;
    if(FB.user?.uid===visit.uid&&Date.now()<visit.until){
      ONL.wsFails=0;ONL.pollSeq=0;ONL.bidPollSeq=0;
      const poll=ONL.transport==='poll';ONL.transport='ws';
      if(poll)switchToPoll();else oConnect();
      return;
    }
    uiSessionDismiss();
  }
  if(!UI_SESSION_RETURN_HOME)return;
  UI_SESSION_RETURN_HOME=false;
  if(ONL.active&&ONL.room?.startsWith('cm-')&&ONL.assignmentPid?.room===ONL.room)return;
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
function oHandle(msg){if(uiClosedFriendlyRoom(msg))return;if(msg?.type==='strikeNotice'){if(msg.wallet)uiReceiveWallet(msg.wallet);if(msg.notice)toast2(window.uiNoticeDigits?.(msg.notice)??msg.notice);window.MJKhatfa?.schedule();return;}if(msg?.type==='error'&&msg.moveId&&msg.moveId===ONL.sentMoveId&&msg.moveId!==ONL.reviewFinishedId){ONL.reviewFinishedId=msg.moveId;ONL.pendingMove=null;window.MJKhatfa?.reject(msg.moveId);}
  if(msg.type!=='state'){uiConnectionMessage(msg);return;}
  if(ONL.status===null&&['lobby','waiting'].includes(msg.status)&&(!Array.isArray(msg.seats)||!msg.seats.length)){uiOnlineEntryFailed('هذه الطاولة لم تعد متاحة. ارجع إلى الجلسات واختر طاولة أخرى.');return;}
  uiOnlineEntryClear();
  oReconnectClear();ONL.wsFails=0;
  window.MajabeedFinale?.receive(msg);
  ONL._feedbackReconnect=!ONL.stateReady&&ONL.status==='over'&&msg.status==='over'&&ONL.reward?.key===msg.reward?.key;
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
  document.getElementById('onl').dataset.tournament=msg.tournament?'true':'false';ONL.tournament=msg.tournament||null;ONL.status=msg.status;ONL.seats=msg.seats||[];ONL.you=msg.you;ONL.view=msg.view;ONL.result=msg.result;ONL.lobby=msg.lobby||null;ONL.sessionScene=window.KhatfaScenes?.byKey?.(msg.sessionScene)?.key||null;ONL.friendlyChatEnabled=msg.friendlyChatEnabled!==false;ONL.spectators=msg.spectators||0;
  window.MajabeedFriendPresence?.acceptMajabeed();
  ONL.uids=msg.uids||{}; window.MajabeedFriendlyEditor?.sync();window.MajabeedSessionPreferences?.syncMajabeed(ONL,message=>oSend(message));
  uiSyncSpectatorJoin();
  // FIX — إصلاح جذري: السيرفر يرسل uids كحقل شقيق لـview (server.js: uids:this._safeUidsMap())، لكن هنا كنا
  // نسند ONL.view=msg.view مباشرة بلا دمج uids فيها إطلاقاً — يعني ONL.view.uids كانت undefined دائماً بكل
  // الأوضاع (جماعي وودي سواء)، لا علاقة لنوع الجلسة بالمشكلة. هذا كان يعطّل fetchAndShowOtherRanks() وزر
  // "إضافة صديق" بشاشة النتيجة بصمت من قبل حتى ميزة النافذة المصغّرة الجديدة على الأفاتار.
  if(ONL.status==='lobby')window.uiSendSessionInvite?.();
  if(ONL.view)ONL.view.uids=msg.uids||{}; // FIX
  if(ONL.view&&ONL.view.names){for(const k in ONL.view.names)ONL.view.names[k]=esc(ONL.view.names[k]);}
  if(ONL.lobby&&ONL.lobby.names){for(const k in ONL.lobby.names)ONL.lobby.names[k]=esc(ONL.lobby.names[k]);}
  if(ONL.result&&ONL.result.scores){for(const k in ONL.result.scores)if(ONL.result.scores[k])ONL.result.scores[k].name=esc(ONL.result.scores[k].name);}
  if(msg.view&&typeof msg.view.now==='number')oClockSample(msg.view.now);
  oMoveSnapshot(msg);
  if(msg.status==='playing'&&!ONL.namedSent&&!ONL.paymentPending&&!ONL.spectateOnly&&uiOnlineCanPlay()){
    ONL.namedSent=true;
    const nm=(localStorage.getItem('wb-name')||$('#nameIn').value||'').trim();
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
// This runs after the transport verifies generation, room and account.
// A closed room has neither lobby nor table. Don't render an empty board.
function uiClosedFriendlyRoom(msg){
  const closed=msg?.type==='state'&&msg.status==='closed';
  // Rejoining an already-closed room returns a terminal error instead of a state.
  const ended=msg?.type==='error'&&msg.error==='انتهت الجلسة؛ ارجع إلى الرئيسية وأنشئ جلسة جديدة';
  if(!closed&&!ended)return false;
  if(!ONL.active||!ONL.room)return true;
  if(/^(pub-|lg-|cup-|cm-|f6-)/.test(ONL.room)||msg.cup||msg.league||msg.tournament||
     msg.competitiveMatchId||msg.lobby?.tier?.fee||ONL.competitiveMatchId||
     (ONL.status!==null&&(ONL.cup||ONL.league||ONL.tournament||ONL.lobby?.tier?.fee)))return false;
  if((msg.room&&msg.room!==ONL.room)||(msg.you&&msg.you!==ONL.pid)||
     (msg.sessionMatch&&ONL.sessionMatch&&msg.sessionMatch!==ONL.sessionMatch)||
     (msg.friendlyParticipationId&&ONL.friendlyParticipationId&&msg.friendlyParticipationId!==ONL.friendlyParticipationId))return true;
  const owner=ONL.status==='lobby'&&ONL.lobby?.creator;
  const left=owner&&owner!==ONL.you&&Array.isArray(msg.seats)&&!msg.seats.includes(owner);
  if(msg.wallet)uiReceiveWallet(msg.wallet);
  uiFinishOnlineSession(true);
  $('#pageLoader').classList.add('hidden');
  toast2(left?'غادر منشئ الجلسة، فأُغلقت الجلسة الودية':'أُغلقت الجلسة الودية');
  return true;
}
function oConnect(){
  if(!ONL.active||ONL.pausedVisit||document.hidden&&window.UISessionReturn?.blocked('majabeed'))return;
  if(ONL.transport==='poll'){oPollLoop();return;}
  const generation=ONL.generation,room=ONL.room,uid=FB.user?.uid;
  const url=onSrvHost()?((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/\/+$/,'')+'/ws/'+room):('wss://'+GAME_SRV+'/ws/'+room);
  ONL.stateReady=false;clearInterval(ONL.connectionTimer);oClearProbe();const ws=new WebSocket(url);ONL.ws=ws;
  const current=()=>oSessionCurrent(generation,room)&&ONL.transport==='ws'&&ONL.ws===ws&&FB.user?.uid===uid;
  window.MajabeedFriendPresence?.bindMajabeed(uid,room,generation);
  oArmJoinDeadline(current);
  ws.onopen=async()=>{
    if(!current())return;
    $('#connDot').classList.remove('off');
    const joinMsg=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,tableView:'classic',features:{sessionReturn:1,connectionQuality:1,freeFriendly:1,bidPass:1,bidPassSolo:1,khatfaStore:1,reactionVersion:2},sessionToken:ONL.sessionToken,sessionResume:oHasReturnSeat()?window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch):undefined,playerId:ONL.pid,name:(localStorage.getItem('wb-name')||$('#nameIn').value||$('#lobbyName')?.value||'').trim(),avatar:myAvatar(),tier:ONL.pendingTier||undefined,mode:ONL.pendingTier?(ONL.pendingMode||'solo'):undefined,spectate:oWatchOnJoin()||undefined,friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined,...window.Mj344?.roomTerms(ONL.room)});
    if(!current()||ws.readyState!==1)return;
    if(ONL.spectateOnly&&oWatchOnJoin())joinMsg.spectate=true;
    if(joinMsg.spectate&&ONL.friendWatch)joinMsg.friendWatch=true;
    if(FB.user&&!joinMsg.idToken){oReconnectJoinFailed('تعذّر تأكيد تسجيل الدخول. تحقق من الاتصال ثم أعد المحاولة.',joinMsg.authRetryable!==false);return;}
    ws.send(JSON.stringify(joinMsg));if(!joinMsg.spectate&&ONL.friendlyJoinIntent)ONL.friendlyJoinIntent.sent=true;
    while(ONL.queue.length&&current()){const queued=ONL.queue.shift();if(!['action','react'].includes(queued.type))ws.send(JSON.stringify(queued));}
  };
  ws.onclose=()=>{
    if(!current())return;
    if(ONL.status!==null){uiFinishSpectatorJoin('انقطع الاتصال؛ نعيد المشاهدة ويمكنك المحاولة مجددًا',{cancel:false,interrupted:true});uiSessionStartFailed();oReconnectJoinFailed();return;}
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
    if(msg?.type==='connectionProbe'||msg?.type==='connectionStatus'||msg?.type==='state')oClearProbe();
    if(uiConnectionMessage(msg))return;
    if(msg.type==='error'&&msg.chatId){window.MajabeedSessionChat?.confirm(msg);return;}
    if(msg.type==='error'){
      if(msg.moveId){
        if(msg.moveId===ONL.sentMoveId&&msg.moveId!==ONL.reviewFinishedId){ONL.pendingMove=null;ONL.reviewFinishedId=msg.moveId;window.MJKhatfa?.reject(msg.moveId);oToast(msg.error);}
        return;
      }
      if(ONL.lobby?.ios344)window.Mj344?.reconcile(msg.code,ONL.room);
      if(uiOnlineEntryFailed(msg.error))return;
      if(!ONL.stateReady){oReconnectJoinFailed(msg.error,false);return;}
      if(uiSpectatorJoinPending()){uiFinishSpectatorJoin(msg.error);return;}
      window.UISessionReturn?.disconnected('majabeed');uiSessionStartFailed();
      if(ONL.lastSent==='settle'||ONL.lastSent==='timeout'){ONL.lastSent=null;return;}
      oToast(msg.error);return;
    }
    if(msg.type==='wallet'){uiReceiveWallet(msg.wallet||msg);return;}
    if(msg.type==='chat'){oReceiveChat(msg);return;}
    if(msg.type==='feedbackChanged'){window.MajabeedTicket?.feedbackChanged?.(msg.key);return;}
    if(msg.type==='reactAck'&&msg.requestId){if(ONL.reactionAttempt?.id===msg.requestId)ONL.reactionAttempt=null;return;}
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
  // The room echo confirms the existing row, without replaying the voice clip.
  if(msg.from===ONL.you){window.MajabeedSessionChat?.confirm?.(msg);return;}
  const displayText=isText?msg.text:ph.t;if(!isText&&globalThis.MJKhatfa?.active())appendChatHistory({name:msg.name||v.names?.[msg.from]||'لاعب',avatar:msg.avatar,text:displayText,me:false,fromPid:msg.from,reportIdentity:uiChatReportIdentity(msg.from,msg.ts)}); // FIX
  if(!isText){
    const stamp=msg.id??msg.ts;
    playVoice(ph.v,{eventId:stamp==null?undefined:'majabeed:'+ONL.room+':'+msg.from+':'+stamp});
  }
  // FIX — النص الحر يُسجَّل بسجل الصندوق حتى لو وصل من لاعب آخر (رسالتي أنا سُجِّلت محلياً فوراً وقت الإرسال، لا تُكرَّر هنا)
  if(isText&&msg.from!==ONL.you)appendChatHistory({name:msg.name||'لاعب', avatar:msg.avatar, text:msg.text, me:false, fromPid:msg.from,reportIdentity:uiChatReportIdentity(msg.from,msg.ts)}); // FIX — أضفنا fromPid لزر الإبلاغ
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
  {id:'expr-thought',t:'حسبتها لك؟',sprite:0,v2:true},
  {id:'expr-effort',t:'تعبك راح',sprite:1,v2:true},
  {id:'expr-pile',t:'كومتك عندي',sprite:2,v2:true},
  {id:'expr-challenge',t:'هات اللي عندك',sprite:14,v2:true},
  {id:'expr-shock',t:'وش ذا؟',sprite:8},
  {id:'expr-luck',t:'وش هالحظ!',sprite:16,v2:true},
  {id:'expr-angry',t:'قهرتني',sprite:10},
  {id:'expr-surprise',t:'من وين طلعت؟',sprite:5,v2:true},
  {id:'expr-cheer',t:'كفو عليك',sprite:7},
  {id:'expr-clap',t:'يا سلام',sprite:11},
  {id:'expr-laugh',t:'ههههه',sprite:13},
  {id:'expr-regards',t:'سلّم لي عليهم',sprite:19,v2:true},
  {id:'expr-smart',t:'العبها صح',sprite:9},
  {id:'expr-calm',t:'هديها',sprite:12},
  {id:'expr-secret',t:'لا تفضحنا',sprite:17,v2:true},
  {id:'expr-donkey',t:'غشييم',sprite:3},
  {id:'expr-partner',t:'وين خويي؟',sprite:18,v2:true},
  {id:'expr-go',t:'يروووح',sprite:15,v2:true},
  {id:'expr-knew',t:'كنت داري',sprite:4,v2:true},
  {id:'expr-early',t:'باقي بدري',sprite:6,v2:true}
];
const REACT_COST=50; // عرض فقط؛ الخصم والتحقق من السيرفر
function expressionArt(r,cls='expressionArt'){
  const first=r.sprite<8, cell=first?r.sprite:r.sprite-8, rows=first?2:3;
  const file=first?'expressions-v321.png':'majlis-b.png';
  const style='background-image:url(reactions/'+file+'?v=542-majlis-337);background-size:400% '+rows*100+'%;background-position:'+(cell%4)*100/3+'% '+Math.floor(cell/4)*100/(rows-1)+'%;background-repeat:no-repeat';
  return '<i class="'+cls+'" aria-hidden="true" style="'+style+'"></i>';
}
// The server advertises the recipients that can display the extended catalogue.
function canSendExpression(r,pid,v=ONL.view){
  return !!r && pid!=null && pid!==ONL.you && !!v?.seats?.includes(pid) &&
    (!r.v2 || (v.reactionVersion===2 && Array.isArray(v.reactionTargets) && v.reactionTargets.includes(pid)));
}
function openReactionsPanel(){
  if(!uiOnlineCanPlay())return;
  if(window.MajabeedSessionChat?.mayReactMajabeed()===false)return;
  if(document.getElementById('reactBackdrop'))return;
  const sc=$('#onl');
  const wrap=document.createElement('div');wrap.id='reactBackdrop';
  wrap.innerHTML=`<div id="reactSheet" role="dialog" aria-modal="true" aria-labelledby="expressionTitle" dir="rtl">
    <header class="expressionHeader"><div><h3 id="expressionTitle">التفاعلات</h3><p>مزح وتشجيع على الطاولة</p></div><button class="expressionClose" aria-label="إغلاق">×</button></header>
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
    targets.innerHTML='<p>'+(selected.v2?'للاعبين المحدّثين':'اختر اسم اللاعب')+'</p>'+ONL.view.seats.filter(pid=>pid!==ONL.you).map(pid=>`<button data-target="${esc(pid)}" aria-pressed="false"><span class="expressionTargetName" dir="auto">${esc(uiPlayerName(ONL.view,pid))}</span></button>`).join('');
    targets.querySelectorAll('button').forEach(btn=>{btn.disabled=!canSendExpression(selected,btn.dataset.target);btn.onclick=()=>{targetPid=btn.dataset.target;targets.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));wrap.querySelector('.expressionPreview').innerHTML=expressionArt(selected)+`<span>${selected.t}<small>إلى: ${esc(uiPlayerName(ONL.view,targetPid))}</small></span>`;send.disabled=false;};});
  };});
  send.onclick=()=>{if(!selected||send.disabled)return;send.disabled=true;sendReaction(selected.id,targetPid);close();};
  wrap.querySelector('.expressionClose').focus();
}
function sendReaction(reactId,targetPid){
  if(!uiOnlineCanPlay())return;
  if(window.MajabeedSessionChat?.mayReactMajabeed()===false)return;
  if(!ONL.view||!ONL.view.seats.includes(targetPid)||targetPid===ONL.you)return;
  if(!canSendExpression(EXPRESSIONS.find(r=>r.id===reactId),targetPid))return;
  if(!(ONL.active&&ONL.ws&&ONL.ws.readyState===1)){oToast('التعبيرات متاحة أثناء الاتصال بالطاولة');return;}
  const key=JSON.stringify([ONL.room,ONL.sessionMatch,ONL.you,reactId,targetPid]);
  const prior=ONL.reactionAttempt;
  const requestId=prior?.key===key&&Date.now()-prior.at<30000?prior.id:globalThis.crypto?.randomUUID?.();
  if(requestId)ONL.reactionAttempt={key,id:requestId,at:Date.now()};
  oSend({type:'react',reactId,targetPid,...(requestId?{requestId}:{})});
}
// استقبال تفاعل — بنفس منطق استقبال الدردشة بالضبط، لكن نعرضه حتى لصاحبه (بانتظار تأكيد السيرفر الفعلي،
// بعكس الدردشة المجانية اللي تنعرض محلياً فوراً بلا انتظار — هنا فيه تكلفة ذهب حقيقية، فالعرض دليل النجاح)
function oReceiveReact(msg){
  if(msg.requestId&&msg.from===ONL.you&&ONL.reactionAttempt?.id===msg.requestId)ONL.reactionAttempt=null;
  if(msg.requestId){
    const key=msg.from+'|'+msg.requestId;
    if(ONL.seenEffects?.includes(key))return;
    ONL.seenEffects=[...(ONL.seenEffects||[]).slice(-31),key];
  }
  if(window.MajabeedSessionChat?.allowsReactions('majabeed',ONL)===false)return;
  const r=EXPRESSIONS.find(x=>x.id===msg.reactId)||REACTIONS.find(x=>x.id===msg.reactId); if(!r)return;
  const v=ONL.view; if(!v)return;
  if(msg.targetPid&&Number.isInteger(r.sprite)){receiveTargetExpression(msg,r);return;}
  if(globalThis.MJKhatfa?.reaction(msg,r))return;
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
// Move the words and their gold seal between the real seats. The portrait is static.
function travelExpression(layer,start,end,text,e,deliver){
  if(!start||!end||start===end||!start.animate||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches){
    deliver();return;
  }
  const a=start.getBoundingClientRect(),b=end.getBoundingClientRect();
  if(!a.width||!b.width){deliver();return}
  const base=layer===document.body?{left:0,top:0}:layer.getBoundingClientRect();
  const x=a.left+a.width/2-base.left,y=a.top+a.height/2-base.top;
  const dx=b.left+b.width/2-base.left-x,dy=b.top+b.height/2-base.top-y;
  const seal=document.createElement('span');
  seal.className='majlisFlight';seal.dir='rtl';seal.setAttribute('aria-hidden','true');
  seal.style.cssText='position:'+(layer===document.body?'fixed':'absolute')+';z-index:'+(layer===document.body?10000:88)+';left:'+x+'px;top:'+y+'px;width:42px;height:42px;border:2px solid #ffdc86;border-radius:50%;box-sizing:border-box;background:radial-gradient(circle at 50% 25%,#34634c,#103c30 56%,#0b241e);box-shadow:0 2px 9px #1e100acc,0 0 12px #ffcb5d9e,inset 0 0 0 2px #765026;pointer-events:none;display:grid;place-items:center;';
  seal.innerHTML='<svg width="28" height="28" viewBox="0 0 24 24" fill="#ffe4a1"><path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 0L20.3 3.7L24 5L20.3 6.3L19 10L17.7 6.3L14 5L17.7 3.7ZM19 15L20 18L23 19L20 20L19 23L18 20L15 19L18 18Z"/></svg>';
  const words=document.createElement('span');
  words.textContent=text;
  words.style.cssText='position:absolute;top:88%;left:50%;transform:translateX(-50%);background:#291e18;color:#fff4d9;border:1px solid #edc074;border-radius:24px;padding:0 7px;white-space:nowrap;box-shadow:0 2px 6px #110b06a6;font-size:clamp(11px,3.2vw,16px);font-weight:650;line-height:1.55';
  seal.append(words);layer.append(seal);
  const lift=Math.min(36,Math.hypot(dx,dy)*.12);
  const frames=[0,.25,.5,.75,1].map(t=>{
    const arc=4*t*(1-t),sx=dx*t,sy=dy*t-arc*lift;
    return {transform:'translate(-50%,-50%) translate('+sx+'px,'+sy+'px) scale('+(.66+.47*arc+.13*t)+')'};
  });
  e.fly=seal;
  const finish=()=>{
    if(e.fly!==seal)return;
    clearTimeout(e.landing);
    seal.remove();e.fly=null;e.motion=null;
    deliver();
  };
  try{
    e.motion=seal.animate(frames,{duration:650,easing:'cubic-bezier(.32,0,.2,1)',fill:'both'});
    e.motion.onfinish=finish;
    e.motion.oncancel=finish;
    // Some WebViews throttle animation callbacks when the surface loses focus.
    e.landing=setTimeout(finish,700);
  }catch{finish()}
}
function stopExpressionTrip(e){
  clearTimeout(e.landing);
  const motion=e.motion;
  e.fly?.remove();e.fly=null;e.motion=null;
  if(motion){motion.onfinish=motion.oncancel=null;motion.cancel()}
}
function expressionRoomKey(){
  return JSON.stringify([ONL.room,ONL.you,ONL.generation,ONL.sessionMatch,FB.user?.uid]);
}
function currentExpression(pid,e){
  return e.key===expressionRoomKey()&&Date.now()<e.until&&ONL.view?.seats?.includes(pid);
}
function syncTargetExpressions(){
  for(const [pid,e] of TARGET_EXPRESSIONS){
    if(!currentExpression(pid,e)){stopExpressionTrip(e);clearTimeout(e.timer);TARGET_EXPRESSIONS.delete(pid);}
  }
  document.querySelectorAll('.targetExpression').forEach(el=>el.remove());
  document.querySelectorAll('.expressionAvatarActive').forEach(el=>el.classList.remove('expressionAvatarActive'));
  if(globalThis.MJKhatfa?.active())return;
  for(const [pid,e] of TARGET_EXPRESSIONS){
    if(e.fly)continue;
    const ava=expressionAvatar(pid);if(!ava)continue;
    ava.classList.add('expressionAvatarActive');
    const sticker=document.createElement('span');sticker.className='targetExpression';sticker.setAttribute('aria-label',e.r.t);
    sticker.innerHTML=expressionArt(e.r)+'<span>'+e.r.t+'</span>';ava.appendChild(sticker);
  }
}
function receiveTargetExpression(msg,r){
  const pid=msg.targetPid;
  if(!ONL.view.seats.includes(pid)||!ONL.view.seats.includes(msg.from))return;
  const old=TARGET_EXPRESSIONS.get(pid),stamp=msg.id??msg.ts;
  if(old){
    if(currentExpression(pid,old)&&stamp!=null&&old.stamp===stamp&&msg.from===old.msg.from&&old.r.id===r.id)return;
    clearTimeout(old.timer);stopExpressionTrip(old);
  }
  const e={r,msg,stamp,key:expressionRoomKey(),until:Date.now()+20000};
  TARGET_EXPRESSIONS.set(pid,e);
  e.timer=setTimeout(()=>{
    if(TARGET_EXPRESSIONS.get(pid)===e){
      stopExpressionTrip(e);TARGET_EXPRESSIONS.delete(pid);syncTargetExpressions();
    }
  },20000);
  if(globalThis.MJKhatfa?.reaction(msg,r,e))return;
  if(!globalThis.MJKhatfa?.active()){
    travelExpression(document.body,expressionAvatar(msg.from),expressionAvatar(pid),r.t,e,()=>{
      if(TARGET_EXPRESSIONS.get(pid)===e)syncTargetExpressions();
    });
  }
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
function renderOnl(){window.MJKhatfa?.schedule();
  window.MajabeedScreenAwake?.sync();
  khJokerAudio();
  window.MajabeedSessionChat?.syncMajabeed(ONL);window.MajabeedFriendlyVoice?.syncMajabeed(ONL);
  if(typeof uiSyncOnlineAudience==='function')uiSyncOnlineAudience();
  if(!ONL.active)return;
  const finale=window.MajabeedFinale?.presentation();
  const st=finale?'playing':ONL.status;
  if(st==='lobby'||st==='waiting'){renderLobby();return}
  document.getElementById('onlineFriendsModal')?.remove();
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
  const seated=uiOnlineCanPlay();
  uiRenderSpectatorStatus(v,seated);
  ONL.viaInviteJoin=false;
  oSfxFromLog(v.log);
  $('#oOver').classList.add('hidden');
  const myIdx=Math.max(0,v.seats.indexOf(ONL.you));
  ['oIdent','oSeatR','oSeat','oSeatL'].forEach((id,k)=>{
    const pid=v.seats.length===2?UIFriendlyDuel.at(v.seats,myIdx,k):v.seats[(myIdx+k)%4];
    if(pid==null){document.getElementById(id).replaceChildren();return;}
    const uid=v.humans?.includes(pid)&&v.uids?.[pid];
    paintTableIdentity(id,!k&&seated?myAvatar():v.avatars?.[pid],uid,uiPlayerName(v,pid));
  });
  const resume=seated&&v.autoControlled?.[ONL.you]&&v.canResumeControl===true;
  document.getElementById('uiResumeControl')?.remove();
  if(resume){
    const b=document.createElement('button');b.id='uiResumeControl';b.type='button';b.textContent='استعادة التحكم';
    document.getElementById('oIdent').append(b);
  }
  if(resume)$('#uiResumeControl').onclick=()=>{
    if(ONL.transport!=='poll'&&(!ONL.ws||ONL.ws.readyState!==1)){oToast('انتظر عودة الاتصال لاستعادة التحكم');return;}
    oSend({type:'resume-control'});
    $('#uiResumeControl').textContent='جارٍ الاستعادة…';
  };
  syncTargetExpressions();
}
function uiLobbySetTab(tab){
  if(tab==='settings'&&window.MajabeedFriendlyEditor?.open())return;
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
    const avatar=(lb.avatars&&lb.avatars[pid])||(mine?myAvatar():bot?'mj-bot':'🎭');
    return `<div class="lobbyRow${mine?' uiLobbyOwnSeat':''}${mine&&lb.mode==='team'?' draggableRow':''}" data-seat="${index}"><div class="lr-ava">${avatarHTML(avatar,52)}</div><div class="lr-nm">${globalThis.MjFame?.html(mine?FB.user?.uid:lb.uids?.[pid]||ONL.uids?.[pid])||""}${name}${mine?'<small>أنت</small>':''}</div><div class="lr-tag">${pid===lb.creator?'منشئ الجلسة':bot?'بوت':'في الطاولة'}</div></div>`;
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
function uiSessionGold(amount,debit=false){
  return '<bdi dir="ltr">'+(debit?'−':'')+amount.toLocaleString('en-US')+'</bdi> <img class="uiGoldCoin" src="ui-art/gold-coin.svg" alt="ذهب" width="22" height="22">';
}
function uiFriendlyLobbyFeeText(lb,policy){
  if(policy?.ios344){
    const owner=ONL.you===lb?.creator;
    const ticket=window.Mj344.payment(ONL.room,lb)==='ticket';
    const amount=ticket?'تذكرة مجانية':uiSessionGold(1000);
    const terms=owner?(lb.creationFee?.paid?'تم تأكيد الإنشاء':'الإنشاء · '+amount):'الدخول مجاني';
    return '<strong>'+terms+'</strong><div>'+(owner?'دخول اللاعبين مجاني · ':'')+'الصوت مشمول · بدون جوائز ذهب</div>';
  }
  if(policy.freeParticipation===true)return '';
  const paid=lb?.creationFee?.paid===true;
  const item=(label,value)=>'<span><small>'+label+'</small><strong><bdi>'+toH(value)+'</bdi> <em>ذهب</em></strong></span>';
  return '<details class="uiLobbyFeeDetails"><summary aria-label="تفاصيل رسوم الجلسة"><span class="uiLobbyFeeGrid">'+item(paid?'الإنشاء · مدفوع':'الإنشاء',policy.creatorFee)+item('دخول اللاعب',policy.entryFee)+item('لكل فائز',policy.winGold)+'</span><span class="uiLobbyFeeMore" aria-hidden="true">ⓘ</span></summary><div class="uiLobbyFeeInfo"><b>رسوم الجلسة مرة واحدة</b><p>المنشئ <bdi>'+toH(policy.creatorFee)+'</bdi> ذهب وتشمل مقعده'+(paid?' · رسوم الإنشاء مدفوعة':'')+'. دخول كل لاعب آخر <bdi>'+toH(policy.entryFee)+'</bdi> ذهب عند أول مشاركة، لجميع اللاعبين.</p><p>'+(paid?'':'تُخصم رسوم الإنشاء عند بدء الجلسة. ')+'لكل فائز <bdi>'+toH(policy.winGold)+'</bdi> ذهب في كل جولة · بلا نقاط تنافسية</p></div></details>';
}
function uiSessionFeeModel(lb){
  if(lb?.ios344&&lb?.creator===ONL.you){
    const ticket=window.Mj344.payment(ONL.room,lb)==='ticket';
    return {amount:ticket?0:1000,ticket,paid:lb.creationFee?.paid===true};
  }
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
    (fee?.ticket&&!fee.paid?'<span class="uiSessionFeePaid">استخدام التذكرة المجانية</span>':fee?(fee.paid?'<span class="uiSessionFeePaid">رسوم الإنشاء مدفوعة</span>':'<span class="uiSessionStartCost"><small>رسوم الإنشاء</small> '+uiSessionGold(fee.amount)+'</span>'):'');
  btn.onclick=uiSessionStart;
}
function uiSessionStart(){
  if(UIFriendlyDuel.room(ONL.room)&&ONL.lobby?.tableFormat!=='duel'){oToast('السيرفر لم يؤكد تفعيل المواجهة');return;}
  if(!ONL.active||ONL.status!=='lobby'||ONL.lobby?.creator!==ONL.you||UI_SESSION_START.pending)return;
  if(window.MajabeedSessionPreferences?.pendingBidPass?.(ONL)){oToast('انتظر تأكيد إعداد التجاوز قبل البدء');return;}
  if(!ONL.stateReady||ONL.transport!=='poll'&&ONL.ws?.readyState!==1){oToast('انتظر عودة الاتصال لبدء الجلسة');return;}
  const fee=uiSessionFeeModel(ONL.lobby);
  const terms=window.Mj344?.roomTerms(ONL.room);
  if(terms?.ios344&&!ONL.lobby.ios344){oToast('تحتاج الجلسة إلى دعم التحديث الجديد');return;}
  const friendlyPayment=window.Mj344?.payment(ONL.room,ONL.lobby);
  if(ONL.lobby.ios344&&!['ticket','gold'].includes(friendlyPayment)){oToast('أعد فتح إعدادات الجلسة للتحقق من التذاكر');return;}
  UI_SESSION_START.pending=true;UI_SESSION_START.awaitingDebit=!!fee&&!fee.paid&&fee.amount>0;
  uiSessionRenderStart(ONL.lobby);
  const friendlyEconomyVersion=uiFriendlyEconomy(ONL.lobby?.friendlyEconomy||ONL.friendlyEconomy)?.version;
  if(friendlyEconomyVersion)ONL.friendlyEconomyVersion=friendlyEconomyVersion;
  try{oSend({type:'start',...(friendlyPayment?{friendlyPayment}:{}),...(['team','solo'].includes(ONL.lobby?.mode)&&ONL.lobby?.tableFormat!=='duel'?{features:{bidPass:1,bidPassSolo:1}}:{}),...(friendlyEconomyVersion?{friendlyEconomyVersion}:{})});UI_SESSION_START.requested=!!friendlyEconomyVersion;}catch(_){uiSessionStartFailed();oToast('تعذّر إرسال البدء؛ حاول مرة أخرى');}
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
  el.dir='rtl';
  el.innerHTML='<div class="uiDebitText"><strong>تم خصم رسوم إنشاء الجلسة</strong>'+
    '<small>رصيدك المتبقي '+uiSessionGold(receipt.after)+'</small></div>'+
    '<div class="uiSessionDebitAmount">'+uiSessionGold(receipt.amount,true)+'</div>';
  const finish=event=>{if(!event||event.target===el)uiSessionClearDebit(el);};
  el.addEventListener('animationend',finish);
  el.addEventListener('animationcancel',finish);
  UI_SESSION_DEBIT={element:el,timer:null,until:Date.now()+2600};
  host.appendChild(el);
  UI_SESSION_DEBIT.timer=setTimeout(()=>uiSessionClearDebit(el),2600);
  window.MJKhatfa?.fitDebit?.();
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
        const gold=document.getElementById('hGold');if(gold)gold.textContent=uiWalletUnverified()?'—':toH(r.after);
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
  window.MajabeedSessionChat?.syncMajabeed(ONL);window.MajabeedFriendlyVoice?.syncMajabeed(ONL);
  $('#onlWait').classList.remove('hidden');
  $('#oOver').classList.add('hidden');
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
  if(friendlyPolicy&&(friendlyPolicy.ios344||!friendlyPolicy.freeParticipation)){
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
    if(pubBtn.disabled||!window.MajabeedFriendlyLobby?.inviteRoom())return;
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
  const owner=FB.user?.uid,generation=UI_COST.generation,roomGeneration=ONL.generation;
  $('#lobbyName')._t=setTimeout(()=>{
    if(owner!==FB.user?.uid||generation!==UI_COST.generation)return;
    const nm=$('#lobbyName').value.trim();
    if(!nm)return;
    if(!window.MajabeedContentFilter.allow(nm,'name',toast2))return;
    localStorage.setItem('wb-name',nm);uiSyncProfileName(nm);
    try{fbSaveProfile()}catch(e){} // FIX — تغيير الاسم من اللوبي كان يوصل السيرفر (الطاولة) بس ما يوصل السحابة، فيرجع القديم بعد إعادة الدخول
    if(roomGeneration!==ONL.generation||!ONL.active||ONL.status!=='lobby'||!ONL.stateReady||ONL.spectateOnly)return;
    oSend({type:'join',duelProtocol:1,rankedProtocol:1,tableView:'classic',features:{sessionReturn:1,connectionQuality:1,freeFriendly:1,bidPass:1,bidPassSolo:1,khatfaStore:1,reactionVersion:2},sessionToken:ONL.sessionToken,sessionResume:oHasReturnSeat()?window.UISessionReturn?.resumeFields('majabeed',ONL.sessionToken,ONL.sessionMatch):undefined,playerId:ONL.pid,name:nm,avatar:myAvatar(),friendlyEconomyVersion:ONL.friendlyEconomyVersion||undefined,friendlyParticipationId:ONL.friendlyParticipationId||undefined,...window.Mj344?.roomTerms(ONL.room)});
  },450);
});
function renderOver(){
  if(window.MajabeedFinale?.presentation())return;
  const v=ONL.view,r=ONL.result;if(!r)return;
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
  $('#quitConfirm').classList.add('hidden');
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
  rows.querySelectorAll('.oAddFriendBtn').forEach(b=>{
    const uid=b.dataset.uid;
    b.onclick=()=>sendFriendRequest(uid,b.dataset.name,b);
    if(hasSentReq(uid)){
      b.textContent='✓';b.disabled=true;b.title='طلب مُرسل';
      uiCheckSentReq(uid,()=>{
        if(!b.isConnected||FR.list().some(f=>f.uid===uid))return false;
        b.textContent='➕';b.disabled=false;b.title='إضافة صديق';
      });
    }
  });
  UI_RESULT.online.ranksReady=window.MajabeedTicket?null:fetchAndShowOtherRanks(rFingerprint); // NEW CODE — يعبّي شارات كل اللاعبين (بما فيهم أنا) بشكل غير متزامن بعد الرسم
  } // FIX — إغلاق حارس "نتيجة جديدة فعلاً" — إحصاءات الذهب/الرتبة تحتها تكمل تحدّثها الطبيعي (لها حارسها المستقل عبر ONL._statsPulledForResult أعلاه أصلاً)
  uiPresentOnlineResult(r,seated);
  if(r.duel&&r.forfeit)$('#oResSub').textContent='فاز '+(r.scores[r.winner]?.name||'الخصم')+' بالانسحاب';
  if(uiResultNeedsRead())pullServerStats(0); // v330: a new confirmed receipt needs one fresh balance read.
  uiResultFeeLine(UI_RESULT.online);
  uiFinishOnlineResultContent(UI_RESULT.online.ranksReady);
  if(ONL.cup?.rankedProtocol===1)window.MajabeedCup?.renderResult();
  if(ONL._feedbackReconnect){ONL._feedbackReconnect=false;window.MajabeedTicket?.feedbackChanged?.(ONL.reward?.key);}
  window.MajabeedTicket?.update('online');
}
// NEW CODE — يرسل طلب صداقة فعلي (لا مجرد توست وهمي) عبر آلية WBMsg.sendFriendReq الموجودة أصلاً، بعد حلّ
// uid الحقيقي للاعب من ONL.view.uids (السيرفر يصدّرها الآن للمقاعد الموثّقة فقط — راجع _stateFor)
async function sendFriendRequest(uid,name,btnEl){ // NEW CODE — تستقبل uid مباشرة الآن (كان pid يُعاد حلّه هنا بحث قد يفشل لو تغيّر ONL.view بين البناء والنقر)
  if(!uid){ toast2('لاعب افتراضي — الإضافة تعمل مع اللاعبين الحقيقيين'); return; }
  if(btnEl)btnEl.disabled=true;
  const owner=FB.user?.uid,ok=await uiConfirmedFriendRequest(uid);
  if(owner!==FB.user?.uid)return;
  toast2(ok?'أُرسل طلب صداقة إلى '+(name||'اللاعب'):'تعذّر إرسال الطلب. حاول مجددًا.',ok?'success':'warning');
  if(btnEl){btnEl.disabled=ok;if(ok){btnEl.textContent='✓';btnEl.style.opacity='.6';}}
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
  if(v.phase==='waqf'&&v.waqf){
    if(v.waqf.deadline-oNow()<=-150&&ONL.lastAuto.settle!==v.waqf.deadline){
      if(oAction({t:'settle'})!==false)ONL.lastAuto.settle=v.waqf.deadline;
    }
  }else if(v.phase==='turn'&&v.turnDeadline-oNow()<=-250&&ONL.lastAuto.timeout!==v.turnDeadline){
    if(oAction({t:'timeout'})!==false)ONL.lastAuto.timeout=v.turnDeadline;
  }
}
$('#onlBtn').onclick=enterOnline;
function showQuitConfirm(){
  const isTiered=!!G_TIER;
  const rankedMode=window.MajabeedRanked?.returnMode();
  $('#quitWarnTxt').textContent=window.MJMatchDialog.describe()[1];
  $('#quitRankCard').style.display=isTiered?'':'none';
  if(isTiered){
    const pts=ST.n('rank');
    const info=rankProgressInfo(pts); // NEW CODE — دالة مشتركة بدل الحساب المكرر (كانت هنا مباشرة قبل)
    $('#quitRankBadgeInner').innerHTML=rankBadgeHTML(pts,12.5);
    $('#quitRankFill').style.width=info.pct+'%'; // NEW CODE
    $('#quitRankRemain').textContent=info.remainText; // NEW CODE
  }
  $('#quitConfirm').classList.remove('hidden');
  window.MajabeedTicket?.prepareQuit(rankedMode);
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
const SHOW_STORE=true; // V382: themes, Plus and rewards remain available.
const SHOW_GOLD_PURCHASES=true;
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
/* ================= الصدارة ================= */
let viewedProfile=null;
let uiProfileReturn='home';
function uiRememberProfileOrigin(){
  const current=document.querySelector('.screen:not(.hidden):not(#profile)');
  if(current)uiProfileReturn=current.id;
}
// عرض ملف لاعب آخر (من الصدارة أو الطاولة) مع زر إضافته صديقاً
// A sent request belongs to one signed-in account. Confirm legacy state against the sender's own document.
const pendingProfileRequests=new Map();
function sentReqKey(owner){return 'wb-sent-reqs:'+owner}
function sentReqsSet(owner=FB.user?.uid){
  try{return new Set(JSON.parse(localStorage.getItem(sentReqKey(owner))||'[]'))}catch(_){return new Set()}
}
function markReqSent(uid,owner=FB.user?.uid,yes=true){
  if(!uid||!owner||uid===owner)return;
  const items=sentReqsSet(owner);
  if(yes)items.add(uid);else items.delete(uid);
  try{localStorage.setItem(sentReqKey(owner),JSON.stringify([...items]))}catch(_){}
}
function hasSentReq(uid){return !!uid&&!!FB.user?.uid&&sentReqsSet().has(uid)}
async function uiCheckSentReq(uid,paint){
  const owner=FB.user?.uid,key=owner+':'+uid;
  if(!owner||uid===owner||!hasSentReq(uid)||!FB.ready||navigator.onLine===false)return;
  if(pendingProfileRequests.has(key))return;
  try{
    const doc=await FB.db.collection('friend_reqs').doc(uid).collection('items').doc(owner).get({source:'server'});
    if(FB.user?.uid!==owner||pendingProfileRequests.has(key)||doc.metadata?.fromCache||doc.metadata?.hasPendingWrites)return;
    if(!doc.exists&&paint()!==false)markReqSent(uid,owner,false);
  }catch(_){}
}
async function uiConfirmedFriendRequest(uid){
  const owner=FB.user?.uid,key=owner+':'+uid;
  if(!uid||!owner||owner===uid||navigator.onLine===false)return false;
  if(pendingProfileRequests.has(key))return pendingProfileRequests.get(key);
  const request=(async()=>{
    try{
      if(!await WBMsg.sendFriendReq(uid))return false;
      markReqSent(uid,owner);
      return true;
    }catch(_){return false}
  })();
  pendingProfileRequests.set(key,request);
  try{return await request}finally{pendingProfileRequests.delete(key)}
}
function uiProfileFriendActions(player){
  const uid=player.uid,owner=FB.user?.uid,wrap=$('#pfProfileActions');
  function button(id){
    const b=document.getElementById(id)||document.createElement('button');
    b.type='button';b.id=id;
    if(b.parentNode!==wrap)wrap.appendChild(b);
    b.onclick=null;b.disabled=false;
    return b;
  }
  const add=button('pfAddFriend'),report=button('pfReport');
  const self=!!uid&&owner===uid||!uid&&player.pid&&player.pid===ONL.pid;
  const hide=!!self||!uid||!owner;
  add.style.display=report.style.display=hide?'none':'';
  add.hidden=report.hidden=hide;
  $('#pfDeleteAcc').style.display='none';
  if(hide)return;
  const key=owner+':'+uid,still=()=>viewedProfile===player&&owner===FB.user?.uid&&add.dataset.peer===key;
  const friend=()=>FR.list().some(f=>f.uid===uid);
  const icons={
    add:'M15 20v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 10h6m-3-3v6',
    sent:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
    busy:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    flag:'M5 21V4c5-5 9 4 15 0v10c-6 4-10-5-15 0'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
  add.dataset.peer=key;add.setAttribute('aria-live','polite');
  function paint(status){
    if(!still())return;
    const state=friend()?'friend':status;
    add.dataset.request=state;add.disabled=state!=='add';
    add.setAttribute('aria-busy',String(state==='busy'));
    add.innerHTML=icon(state==='friend'?'sent':state)+'<span>'+({add:'إضافة صديق',busy:'جارٍ الإرسال…',sent:'تم إرسال الطلب',friend:'صديقك'})[state]+'</span>';
    add.classList.toggle('mpAlready',state==='friend');
  }
  const settle=ok=>{
    if(!still())return;
    paint(ok?'sent':'add');
    if(!ok&&!friend()&&!$('#profile').classList.contains('hidden'))toast2('تعذّر إرسال طلب الصداقة. حاول مجددًا.','warning');
  };
  const waiting=pendingProfileRequests.get(key);
  if(waiting){paint('busy');waiting.then(settle);}
  else{
    paint(hasSentReq(uid)?'sent':'add');
    if(friend())markReqSent(uid,owner,false);
    else if(FB.ready&&FB.db&&navigator.onLine!==false){
      // Ignore cached snapshots, account changes and reads that started before a tap.
      const version=add._requestVersion=(add._requestVersion||0)+1;
      (async()=>{
        try{
          const doc=await FB.db.collection('friend_reqs').doc(uid).collection('items').doc(owner).get();
          if(!still()||add._requestVersion!==version||pendingProfileRequests.has(key)||doc.metadata?.fromCache||doc.metadata?.hasPendingWrites||typeof doc.exists!=='boolean')return;
          markReqSent(uid,owner,doc.exists);
          paint(doc.exists?'sent':'add');
        }catch(_){}
      })();
    }
  }
  add.onclick=async()=>{
    if(!still()||add.disabled||friend())return;
    add._requestVersion=(add._requestVersion||0)+1;
    paint('busy');settle(await uiConfirmedFriendRequest(uid));
  };
  report.innerHTML=icon('flag')+'<span>إبلاغ</span>';
  report.setAttribute('aria-label','إبلاغ عن '+(player.name||'هذا اللاعب'));
  report.onclick=async()=>{
    if(report.disabled||!still())return;
    report.disabled=true;
    try{
      if(!await window.MajlisUI.ask('إبلاغ عن الحساب','إرسال بلاغ عن '+(player.name||'هذا اللاعب')+'؟','إرسال البلاغ')||!still()||$('#profile').classList.contains('hidden'))return;
      const ok=await WBMsg.sendReport('profile',{reportedUid:uid,reportedName:player.name||'لاعب'});
      if(still())toast2(ok?'تم إرسال البلاغ، شكرًا لك':'تعذّر إرسال البلاغ',ok?'success':'warning');
    }catch(_){if(still())toast2('تعذّر إرسال البلاغ','warning')}
    finally{if(still())report.disabled=false}
  };
}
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
  globalThis.MjFame?.profile(player.uid);window.VipClient?.profile(player.uid);window.PublicChatModeration?.profile(player.uid);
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
  uiProfileFriendActions(player);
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
// The shared dock now opens the weekly and monthly leaderboards.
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
      console.warn('[leaderboard]',period,e?.name||'Error');
      error.textContent=e?.name==='AbortError'?'تأخّر تحميل الصدارة. حاول مجددًا.':
        !myUid&&period==='month'?'سجّل دخولك لعرض الترتيب الشهري':
        e?.message==='بيانات الترتيب غير مكتملة'?'بيانات الصدارة غير مكتملة. حاول مجددًا.':'تعذّر تحميل الصدارة. تحقّق من اتصالك.';list.appendChild(error);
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
      <div style="font-size:${slot===1?'13.5px':'12.5px'};font-weight:800;color:#f9f4ed;max-width:${slot===1?92:80}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${globalThis.MjFame?.html(p.pid)||""}${esc(p.name)}${p.me?' (أنت)':''}</div>
      <div>${rankBadgeHTML(p.lifeRank,8.5)}</div>
      <div style="display:flex;align-items:center;gap:4px;font-size:${slot===1?'12px':'11.5px'};font-weight:800;color:#ccdbb2"><span style="font-size:${slot===1?'13px':'12px'}">🏅</span>${toH(p.rpts)} نقطة</div>
      ${prizes[p.rank]?`<div style="display:flex;align-items:center;gap:3px;font-size:11px;font-weight:800;color:#f6c14d"><i style="width:10px;height:10px;border-radius:999px;background:url('ui-art/gold-coin.svg') center/contain no-repeat;display:inline-block;flex:none"></i>+${toH(prizes[p.rank])}</div>`:''}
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
      <div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:800;color:#201e1d">${globalThis.MjFame?.html(p.pid)||""}${esc(p.name)}${p.me?' (أنت)':''}</div>${rankBadgeHTML(p.lifeRank,9)}</div>
      <div style="display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;color:#8a6a4a"><span style="font-size:14px">🏅</span>${toH(p.rpts)} نقطة</div>
      ${prizes[p.rank]?`<div style="display:flex;align-items:center;gap:3px;font-size:12px;font-weight:800;color:#b2622d;flex:none"><i style="width:11px;height:11px;border-radius:999px;background:url('ui-art/gold-coin.svg') center/contain no-repeat;display:inline-block;flex:none"></i>+${toH(prizes[p.rank])}</div>`:''}`;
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
  const ha=document.querySelector('#hAvaContent');if(ha)ha.innerHTML=avatarHTML(myAvatar(),50);globalThis.MjFame?.home();
  $('#hRankBadge').innerHTML=uiWalletUnverified()?'':rankBadgeHTML(ST.n('rank'),12); // NEW CODE — المعيار الوحيد الآن؛ رفعنا الحجم شوي (كان ١٠.٥) بما إنه صار وحيداً بمكان شارة المستوى المحذوفة
  $('#hGold').textContent=uiWalletUnverified()?'—':ST.n('gold').toLocaleString('en');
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
  try{
    const rows=JSON.parse(localStorage.getItem('wb-inbox:'+(FB.user?.uid||''))||'[]');
    return Array.isArray(rows)?rows.filter(m=>m&&typeof m==='object'&&m.id!=null):[];
  }catch(e){return [];}
} // NEW CODE
function saveInbox(list){
  try{localStorage.setItem('wb-inbox:'+(FB.user?.uid||''),JSON.stringify(list));return true;}
  catch(_){return false;}
}
function uiInboxIds(key){
  try{
    const ids=JSON.parse(localStorage.getItem(key)||'[]');
    return new Set(Array.isArray(ids)?ids.filter(id=>typeof id==='string'&&id.length&&id.length<=1500):[]);
  }catch(_){return new Set();}
}
function uiDismissInbox(ids){
  const uid=FB.user?.uid;
  if(!uid)return false;
  const key='wb-inbox-dismissed:'+uid,all=uiInboxIds(key);
  for(const id of ids)all.add(String(id));
  try{localStorage.setItem(key,JSON.stringify([...all]));}
  catch(_){return false;}
  return saveInbox(getInbox().filter(m=>!all.has(String(m.id))));
}
// 1719 stored a device-wide list without an owner. Never silently import it
// into the first account on a shared device. Offer a one-time, scoped choice.
function uiOfferInboxMigration(el,list){
  const uid=FB.user?.uid,choice='wb-inbox-migration:'+uid;
  if(!uid||FB.profileReadyUid!==uid)return;
  try{if(localStorage.getItem(choice))return;}catch(_){return;}
  const prior=uiInboxIds('wb-inbox-dismissed');
  const eligible=m=>prior.has(m.id)&&(m.type==='msg'||m.type==='gift'&&m.claimed===true);
  if(!list.some(eligible))return;
  const row=document.createElement('div');
  row.className='inboxRow';row.style.cssText='flex-wrap:wrap;gap:8px';
  row.innerHTML='<span style="flex-basis:100%">هل تريد إخفاء الرسائل المحذوفة سابقًا على هذا الجهاز من صندوق حسابك؟</span><button type="button" class="btn" data-inbox-hide>إخفاء</button><button type="button" class="btn" data-inbox-keep>إبقاؤها</button>';
  const choose=hide=>{
    if(!row.isConnected||FB.user?.uid!==uid||FB.profileReadyUid!==uid)return;
    if(hide&&!uiDismissInbox(getInbox().filter(eligible).map(m=>m.id))){toast2('تعذّر حفظ اختيارك، حاول مجددًا');return;}
    try{localStorage.setItem(choice,hide?'hide':'keep');}catch(_){toast2('تعذّر حفظ اختيارك');}
    row.remove();renderInboxList();refreshInboxBadge();
  };
  row.querySelector('[data-inbox-hide]').onclick=()=>choose(true);
  row.querySelector('[data-inbox-keep]').onclick=()=>choose(false);
  el.prepend(row);
}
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
          <span style="font-size:12px;color:#b2622d;font-weight:800;display:flex;align-items:center;gap:4px;margin-top:4px"><i style="width:12px;height:12px;border-radius:999px;background:url('ui-art/gold-coin.svg') center/contain no-repeat;display:inline-block"></i>${toH(m.gold)}</span>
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
  uiOfferInboxMigration(el,list);
  if(globalThis.MjTrend)for(const row of el.querySelectorAll('.inboxRow[data-id]')){
    const item=list.find(m=>m.type==='trend'&&m.id===row.dataset.id);if(!item||item.id.endsWith('-crown')||Math.floor(((item.clipAt||item.ts)+10800000)/86400000)!==Math.floor((Date.now()+10800000)/86400000))continue;
    const watch=document.createElement('button');watch.className='watchHighlight';watch.textContent='شاهد اللقطة';
    watch.onclick=()=>{$('#inboxModal').classList.add('hidden');globalThis.MjTrend.open({clip:item.clip,mode:item.mode})};
    row.firstElementChild?.appendChild(watch);
  }
  el.querySelectorAll('.inboxDel').forEach(b=>{ b.onclick=()=>deleteInboxMsg(b.dataset.id); });
  el.querySelectorAll('.inboxClaim').forEach(b=>{ b.onclick=()=>claimGift(b.dataset.id,b); }); // FIX
}
function deleteInboxMsg(id){
  const row=getInbox().find(m=>String(m.id)===String(id));
  if(!row||row.type==='gift'&&!row.claimed)return;
  if(!uiDismissInbox([id])){toast2('تعذّر حفظ الحذف، حاول مجددًا');return;}
  renderInboxList();
  refreshInboxBadge();
}
// FIX — استلام هدية: يمر عبر السيرفر حصراً (لا كتابة مباشرة من العميل) — السيرفر يتحقق claimedBy فعلياً قبل إضافة الذهب
async function claimGift(id,btnEl){
  if(btnEl?.disabled)return;
  const user=FB.user,generation=typeof UI_COST==='undefined'?null:UI_COST.generation;
  const current=()=>FB.user===user&&(generation===null||generation===UI_COST.generation);
  if(!user?.uid){toast2('يلزم تسجيل الدخول لاستلام الهدايا');return;}
  const pending=UI_COST.giftClaims??=new Set();
  if(pending.has(id)||UI_COST.claimedGifts?.has(id))return;
  pending.add(id);
  if(btnEl){btnEl.disabled=true;btnEl.textContent='…';}
  let done=false,timer;
  try{
    const revision=uiWalletForAccount(user.uid),priorGold=ST.n('gold');
    const payload=await withIdToken({giftId:id});
    if(!current())return;
    if(!payload.idToken){toast2('يلزم تسجيل الدخول لاستلام الهدايا');return;}
    const controller=new AbortController();
    timer=setTimeout(()=>controller.abort(),15000);
    const res=await fetch('https://'+GAME_SRV+'/claim-gift',{method:'POST',headers:{'content-type':'application/json'},signal:controller.signal,body:JSON.stringify(payload)});
    const data=await res.json();
    if(!current())return;
    if(!data?.ok){toast2('تعذّر الاستلام، حاول مرة ثانية');return;}
    done=true;
    (UI_COST.claimedGifts??=new Set()).add(id);
    // A confirmed wallet update must not depend on the cached inbox or a mounted modal.
    if(Number.isSafeInteger(data.goldAfter)&&data.goldAfter>=0)uiWalletConfirmedGold(data.goldAfter,revision,priorGold);
    else await freshGold();
    if(!current())return;
    if(btnEl)btnEl.textContent='تم الاستلام';
    try{
      const cached=getInbox(),gift=cached.find(m=>m.type==='gift'&&m.id===id);
      if(gift){gift.claimed=true;saveInbox(cached);if(!$('#inboxModal').classList.contains('hidden'))renderInboxList();}
    }catch(_){console.warn('gift inbox refresh deferred');}
    if(!current())return;
    syncSystemMessages(true);
    refreshHome();
    toast2(data.alreadyClaimed?'استلمت هذه الهدية سابقًا':'استلمت '+toH(data.gold)+' ذهب، مبروك!');
  }catch{
    if(current()){
      if(done){syncSystemMessages(true);pullServerStats(0);toast2('تم استلام الهدية، جارٍ تحديث الرصيد');}
      else toast2('تعذّر تأكيد الاستلام، حاول مرة ثانية');
    }
  }
  finally{
    pending.delete(id);clearTimeout(timer);
    if(btnEl&&!done&&current()){btnEl.disabled=false;btnEl.textContent='استلام';}
  }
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
  if(syncSystemMessages._pending){
    if(force)syncSystemMessages._repeat=true;
    return syncSystemMessages._pending;
  }
  if(!force&&Date.now()-(syncSystemMessages._at||0)<300000)return;
  const generation=UI_COST.generation,owner=FB.user?.uid;
  const current=()=>generation===UI_COST.generation&&owner===FB.user?.uid;
  let msgDocs=[],giftDocs=[];
  const rebuild=()=>{
    const dismissedSet=uiInboxIds('wb-inbox-dismissed:'+(FB.user?.uid||''));
    const uid=(FB.user&&FB.user.uid)||null;
    const cache=getInbox();
    const list=cache.filter(item=>(item.type==='trend'||(item.type==='gift'?!giftDocs:!msgDocs))&&!dismissedSet.has(item.id));
    for(const d of msgDocs||[]){ if(dismissedSet.has(d.id))continue; list.push({id:d.id,type:'msg',title:d.data.title||'',body:d.data.body||'',ts:d.data.ts||Date.now()}); }
    for(const d of giftDocs||[]){
      if(dismissedSet.has(d.id))continue;
      const claimedBy=d.data.claimedBy||[];
      list.push({id:d.id,type:'gift',title:d.data.title||'هدية 🎁',body:d.data.body||'',ts:d.data.ts||Date.now(),
        gold:d.data.gold||0,claimed:!!(uid&&Array.isArray(claimedBy)&&claimedBy.includes(uid))||!!UI_COST.claimedGifts?.has(d.id)||cache.some(m=>m.type==='gift'&&m.id===d.id&&m.claimed===true)});
    }
    list.sort((a,b)=>a.ts-b.ts);
    if(!saveInbox(list))throw Error('inbox persistence unavailable');
    refreshInboxBadge();
    if(!$('#inboxModal').classList.contains('hidden'))renderInboxList();
  };
  const read=async(name,limit)=>{
    const data=await FB.db.collection(name).orderBy('ts','desc').limit(limit).get();
    return data.docs.map(d=>({id:d.id,data:d.data()}));
  };
  return syncSystemMessages._pending=Promise.allSettled([read('system_messages',30),read('global_gifts',20)])
    .then(([messages,gifts])=>{
      if(!current())return;
      msgDocs=messages.status==='fulfilled'?messages.value:null;
      giftDocs=gifts.status==='fulfilled'?gifts.value:null;
      syncSystemMessages._at=0;
      if(msgDocs||giftDocs)rebuild();
      if(msgDocs&&giftDocs)syncSystemMessages._at=Date.now();
      else {syncSystemMessages._at=0;console.warn('inbox partial read');}
    }).catch(()=>{if(current())syncSystemMessages._at=0;console.warn('inbox refresh failed');}).finally(()=>{
      if(!current())return;
      syncSystemMessages._pending=null;
      const again=syncSystemMessages._repeat;syncSystemMessages._repeat=false;
      if(again){syncSystemMessages._at=0;if(!document.hidden)return syncSystemMessages(true);}
    });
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
    if(FB.user?.uid!==statsUid||walletRevision!==UI_WALLET.revision||ST.n('gold')!==oldGold||doc.metadata?.fromCache)return;
    if(doc.exists){
      const d=doc.data(),wasPending=uiWalletUnverified();
      if(!Number.isSafeInteger(d.gold)||d.gold<0||d.rank!==undefined&&(!Number.isSafeInteger(d.rank)||d.rank<0)){
        FB.unverifiedWallet=statsUid;
        uiWalletRender();uiHomeWalletRender();return;
      }
      if(d.rank===undefined)d.rank=0;
      FB.unverifiedWallet=null;
      for(const k of ['gold','level','xp','rank','achievement','achievementDate']){ // NEW CODE — أضفنا achievement/achievementDate
        if(d[k]!==undefined&&d[k]!==null&&String(d[k])!==localStorage.getItem('wb-'+k)){
          localStorage.setItem('wb-'+k,String(d[k])); changed=true;
        }
      }
      if(typeof uiPlayerPanelsProfileLoaded==='function')uiPlayerPanelsProfileLoaded(statsUid,d);
      uiWalletRememberProfile(readStartedAt); // A fresh profile supersedes earlier transaction totals.
      if(wasPending){
        uiWalletRender();uiHomeWalletRender();
        if(document.getElementById('tiers')?.classList?.contains('hidden')===false)renderTiers();
      }
      if(!changed&&document.getElementById('hCompetitivePoints'))refreshRankCard();
      if(changed){
        $('#hRankBadge').innerHTML=rankBadgeHTML(ST.n('rank'),12); // NEW CODE — نفس تنظيف refreshHome
        $('#hGold').textContent=ST.n('gold').toLocaleString('en');
        refreshRankCard();
        const newRank=ST.n('rank'), newGold=ST.n('gold'); // NEW CODE — أضفنا newGold
        if(!wasPending&&newRank!==oldRank&&!(typeof uiDeferResultRankToast==='function'&&uiDeferResultRankToast(oldRank,newRank)))showRankChangeToast(oldRank,newRank); // NEW CODE — الرتبة تغيّرت فعليًا (فوز/خسارة/انسحاب، محسوبة بالسيرفر) — نوري اللاعب فورًا بتوست متحرك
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
  const pointsEl=document.getElementById('hCompetitivePoints');
  if(pointsEl){
    const uid=FB.user?.uid,receipt=UI_WALLET.lastSnapshot;
    const value=uid&&receipt?.uid===uid?receipt.rank:
      typeof uiPlayerPanelsSelfRank==='function'?uiPlayerPanelsSelfRank(uid):null;
    pointsEl.textContent=uiWalletUnverified()||value==null?'—':value.toLocaleString('en-US');
  }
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
  if(last===dailySaudiKey())return {due:false};
  const day=last===dailySaudiKey(-1)?dailyStreak()%7+1:1;
  return {due:true,day,amount:DAILY_REWARDS[day-1]};
}
// Read entitlement again on the server at claim time. The badge never grants currency.
let dailyViewSerial=0;
function dailySaudiKey(days=0){
 const d=new Date((window.Mj344?.now()??Date.now())+10800000+days*86400000);
 return d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate();
}
function renderDailyMembership(sc,isDrawer){
 const uid=FB.user?.uid,gen=++dailyViewSerial;
 const active=()=>gen===dailyViewSerial&&uid===FB.user?.uid&&!sc.classList.contains('hidden');
 const btn=$(isDrawer?'#rwDaily':'#dailyClaim');
 const label=isDrawer?$('#rwDailySub'):btn;
 const subscribe=()=>{if(!active())return;sc.classList.add('hidden');window.VipClient?.open();};
 btn.disabled=true;label.textContent='نتحقق من عضويتك…';
 const paint=value=>{
  if(!active())return;
  const due=checkDaily().due,displayDay=dailySaudiKey();
  btn.disabled=false;
  label.textContent=value?(due?'استلم جائزتك':'استلمتها اليوم'):(isDrawer?'مزايا بلس · قريبًا':'عرض مزايا بلس');
  if(!isDrawer){
   const sub=$('#dailySub');
   sub.textContent=value?sub.dataset.offer:'الجوائز اليومية لمشتركي بلس · الاشتراك قريبًا';
   $('#dailyGrid').classList.toggle('dailyPreview',!value);
  }
  btn.onclick=!value?subscribe:()=>{
   if(!active())return;
   if(dailySaudiKey()!==displayDay){sc.classList.add('hidden');showDailyReward();return;}
   if(!due){toast2('استلمت جائزة اليوم');return;}
   if(isDrawer){sc.classList.add('hidden');showDailyReward();}
   else claimDaily(sc,uid,active);
  };
 };
 if(!uid||FB.user?.isAnonymous){paint(false);return;}
 window.VipClient.refresh().then(data=>{
  if(!data||data.ready===false)throw Error('unavailable');
  paint(window.VipClient.active());
 }).catch(()=>{
  if(!active())return;
  btn.disabled=false;label.textContent='تعذّر التحقق · أعد المحاولة';
  btn.onclick=()=>renderDailyMembership(sc,isDrawer);
 });
}
async function claimDaily(sc,uid,active){
 const btn=$('#dailyClaim');
 if(!active()||uid!==FB.user?.uid||btn.disabled)return;
 const user=FB.user,startDay=dailySaudiKey();
 const claimDay=value=>typeof value==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(value)?value:startDay;
 btn.disabled=true;btn.textContent='جارٍ الاستلام…';
 try{
  const data=await window.Mj344.claim();
  if(FB.user!==user)return;
  if(!Number.isSafeInteger(data.day)||data.day<1||data.day>7||data.amount!==DAILY_REWARDS[data.day-1])throw Error('invalid daily response');
  localStorage.setItem('wb-daily-last',claimDay(data.claimedDay));
  localStorage.setItem('wb-daily-streak',String(data.day));
  if(active())sc.classList.add('hidden');
  toast2('+'+toH(data.amount)+' ذهب من جائزة اليوم '+toH(data.day));
  await freshGold();
  if(FB.user?.uid===uid)refreshHome();
 }catch(error){
  if(FB.user!==user)return;
  if(error?.code==='already-claimed-today'){
   localStorage.setItem('wb-daily-last',claimDay(error.claimedDay));
   if(active())sc.classList.add('hidden');
   toast2('استلمت جائزة اليوم');await freshGold();
   if(FB.user?.uid===uid)refreshHome();
  }else if(error?.code==='plus-required'){
   await window.VipClient.refresh(true).catch(()=>{});
   if(active())renderDailyMembership(sc,false);
  }else if(active())toast2('تعذّر تأكيد الاستلام، أعد المحاولة');
 }finally{
  if(active()){btn.disabled=false;btn.textContent='استلم جائزتك';}
 }
}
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
    for(const [k,icon] of [['rwDaily','nCoinArt'],['rwAd','nSpade']]){
      const badge=document.getElementById(k).firstElementChild;badge.innerHTML='<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><use href="#'+icon+'" width="48" height="48"/></svg>';
    }
    $('#rewardX').onclick=()=>{window.MajabeedRewardedAd?.cancelPending();sc.classList.add('hidden');};
    $('#rwAd').onclick=watchAdForGold;
  }
  renderAdRewardBtn();
  sc.classList.remove('hidden');
  renderDailyMembership(sc,true);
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
        <button id="dailyClaim" style="width:100%;height:54px;margin-top:20px;border:0;border-radius:999px;background:linear-gradient(#e2925c,#d67f48);color:#fff7ef;font-family:var(--fh);font-size:19px;cursor:pointer;box-shadow:0 5px 0 #5e2f0e">استلم جائزتك</button>
      </div></div>`;
    $('#frame').appendChild(sc);
    $('#dailyX').onclick=()=>sc.classList.add('hidden');
  }
  sc.classList.remove('hidden');
  const grid=$('#dailyGrid');grid.innerHTML='';
  for(let i=1;i<=7;i++){
    const done=i<info.day, active=i===info.day;
    const cell=document.createElement('div');
    cell.dataset.day=active?'now':done?'done':'future';cell.style.cssText=`position:relative;border-radius:16px;padding:10px 4px;display:flex;flex-direction:column;align-items:center;gap:4px;background:${active?'linear-gradient(#e2925c,#d67f48)':done?'#e4e9d3':'#fff'};${active?'transform:scale(1.06);box-shadow:0 4px 14px rgba(214,127,72,.45)':'box-shadow:0 2px 6px rgba(0,0,0,.08)'}`;
    cell.innerHTML=`${i===7?'<span style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);font-size:14px">👑</span>':''}
      <div style="font-size:10px;font-weight:800;color:${active?'#fff7ef':done?'#5e6b40':'#8a6a4a'}">يوم ${toH(i)}</div>
      <div style="width:26px;height:26px;border-radius:999px;background:${active?'#fff7ef':'radial-gradient(circle at 35% 30%,#ffe08a,#f6c14d 45%,#c77b1e)'};box-shadow:inset 0 -2px 3px rgba(122,55,10,.35);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#7a4c07">${done?'✓':uiGoldCoin()}</div>
      <div style="font-size:11px;font-weight:800;color:${active?'#fff7ef':done?'#5e6b40':'#201e1d'}">${toH(DAILY_REWARDS[i-1])}</div>`;
    grid.appendChild(cell);
  }
  $('#dailySub').dataset.offer='اليوم '+toH(info.day)+' · '+toH(info.amount)+' ذهب';
  renderDailyMembership(sc,false);
  return true;
}
function goHome(){ window.MajabeedFriendlyVoice?.disconnect(); clearInterval(LB_COUNTDOWN_TIMER); refreshHome(); show('home'); mountNav('home','home'); try{inbListen()}catch(e){} try{updateDmBadge()}catch(e){} }
function toast2(t,tone,afterLayout){ try{toast(t,tone,afterLayout)}catch(e){alert(t)} }
$('#hRules').onclick=()=>{SFX.tick();if(window.MajabeedTutorial)return window.MajabeedTutorial.open();$('#rules').classList.remove('hidden')};
$('#rulesX').onclick=$('#rulesOk').onclick=()=>$('#rules').classList.add('hidden');
// REMOVED — $('#hSession') (جلسة كاملة) حُذف مع كامل عائلة session بالعميل
$('#tiersBack').onclick=()=>goHome();
$('#shopBack').onclick=()=>goHome();
$('#lboardBack').onclick=()=>goHome();
document.querySelectorAll('.lbTab').forEach(b=>b.onclick=()=>openBoard(b.dataset.lbp)); // v378 — تبديل تبويبي الأسبوعي والشهري
// تبويبات المتجر
// ربط نقر .shopTab محذوف — شريط التبويبات نفسه اتحذف من الـHTML
$('#hGroup').onclick=openFriendlySetup;
function openFriendlySetup(){
  if(!FB.user){toast2('سجّل الدخول لإنشاء الجلسة');return;} // The lobby quotes the server's frozen session price before Start.
  UIFriendlyDuel.choose(()=>{history.replaceState(null,'',location.pathname);ONL.pendingTier=null;ONL.pendingMode=null;enterOnline();});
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
$('#hOnl').onclick=()=>{openTiers('online-team')};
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
  if(!user?.uid||FB.auth.currentUser?.uid!==user.uid)return;
  if(isNewAccount===true)window.MajabeedTutorial?.markNewAccount(user.uid);
  if(UI_COST.uid!==user.uid)uiCostReset(user.uid);
  const existing=UI_ACCOUNT.login;
  if(existing?.uid===user.uid&&existing.generation===UI_COST.generation)return existing.task;
  const flight={uid:user.uid,generation:UI_COST.generation,task:null};
  UI_ACCOUNT.login=flight;
  flight.task=load();
  try{return await flight.task;}
  finally{if(UI_ACCOUNT.login===flight)UI_ACCOUNT.login=null;}
  async function load(){
  window.MajabeedBoot?.set('account');
  FB.user=user;
  window.VipClient?.refresh().catch(()=>{});
  uiHomeWalletAccount(user.uid);
  window.KhatfaScenes?.sync();window.MajabeedJokers?.account(user.uid);window.MajabeedJokers?.sync(true);
  // اسم مبدئي من البريد أو حساب Google
  let nm=localStorage.getItem('wb-name');
  if(!nm){ nm=(user.displayName||(user.email||'لاعب').split('@')[0]).slice(0,14); localStorage.setItem('wb-name',nm); }
  // حمّل من Firestore (يغلب المحفوظ سحابياً على المحلي)
  const authRoomGeneration=ONL.generation,authEntrySerial=UI_FRIENDLY_ENTRY.serial;
  const cloud=await fbLoadProfile(user.uid);
  if(UI_ACCOUNT.login!==flight||FB.auth.currentUser?.uid!==user.uid)return;
  window.MajabeedBoot?.set('ready');
  if(FB.user?.uid!==user.uid)return;
  if(cloud===undefined){uiProfileLoadFailed(user);return;}
  document.getElementById('uiProfileRetry')?.remove();
  if(cloud&&cloud.banned){
    toast2(cloud.banReason?('هذا الحساب محظور: '+cloud.banReason):'هذا الحساب محظور — تواصل مع الدعم'); // NEW CODE — يعرض سبب الحظر المحدَّد لو أدخله الأدمن
    await FB.auth.signOut();
    if(FB.auth.currentUser)return;
    FB.user=null;
    show('welcome');
    return;
  }
  if(!cloud&&localStorage.getItem('wb-account-cleanup:'+user.uid)){
    // Never auto-create a profile after a partially completed deletion.
    FB.profileReadyUid=null;
    if(await window.MajlisUI.ask('لم يكتمل حذف الحساب','يمكنك استكمال طلب الحذف بعد تأكيدك من جديد.','استكمال الحذف')&&UI_ACCOUNT.login===flight)
      await $('#pfDeleteAcc').onclick();
    if(UI_ACCOUNT.login===flight&&FB.auth.currentUser?.uid===user.uid)await FB.auth.signOut();
    return;
  }
  if(cloud&&localStorage.getItem('wb-account-cleanup:'+user.uid))toast2('بقي حسابك نشطًا. يمكنك إعادة محاولة الحذف من إعدادات الحساب.');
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
  // NEW CODE — منحة الترحيب (300 ذهب، سيرفرية، مرة واحدة بالعمر): تُطلب بكل دخول والسيرفر يحسم؛
  // لا ننتظرها — لو مُنحت فعلاً يتحدّث الرصيد ويظهر احتفال بسيط
  (async()=>{ try{
    const generation=typeof UI_COST==='undefined'?null:UI_COST.generation;
    const idt=await user.getIdToken();
    if(FB.user!==user||(generation!==null&&generation!==UI_COST.generation))return;
    const revision=uiWalletForAccount(user.uid),priorGold=ST.n('gold');
    const r=await fetch('https://'+GAME_SRV+'/claim-welcome',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idToken:idt})}).then(x=>x.json()); // NEW CODE
    if(FB.user!==user||(generation!==null&&generation!==UI_COST.generation))return;
    if(r?.ok&&r.granted>0&&Number.isSafeInteger(r.gold)&&r.gold>=0){ uiWalletConfirmedGold(r.gold,revision,priorGold); try{refreshHome()}catch(_){ } toast2('🎁 هدية ترحيبية: '+r.granted+' قطعة ذهبية!'); } // NEW CODE
  }catch(e){ console.log('[TRACE] claim-welcome:',e&&e.message); } finally{if(FB.user===user)uiResumeEarnedAd();} })();
  if(ONL.active||MATCH.on||window.MajabeedEntryGate?.busy||ONL.generation!==authRoomGeneration||UI_FRIENDLY_ENTRY.serial!==authEntrySerial)return; // A late auth response cannot navigate over a game or a pending ad.
  if(uiAccountReturn(user.uid))return;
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
    GC_AV=localStorage.getItem('wb-avatar')||AV_NEW[0];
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
        if(FB.user!==user||UI_COST.generation!==flight.generation)return;
        const url=await uploadBlobToStorage(blob,user.uid);
        if(FB.user!==user||UI_COST.generation!==flight.generation)return;
        GC_AV=url;
        fillAvGrid('gcAvGrid',null,gcOnPick); // فراغ التحديد بالشبكة، الصورة صارت الاختيار الفعلي
        gcUpBtn.innerHTML='<span style="width:22px;height:22px;border-radius:50%;overflow:hidden;flex:none">'+avatarHTML(url,22)+'</span> صورتك جاهزة ✓';
      }catch(e){ if(FB.user===user&&UI_COST.generation===flight.generation){toast2('تعذّر رفع الصورة');gcUpBtn.innerHTML=orig;} }
      finally{ if(FB.user===user&&UI_COST.generation===flight.generation)gcUpBtn.disabled=false; }
    };
    const gn=$('#gcName'); if(gn)gn.value=localStorage.getItem('wb-name')||nm;
    show('gcomplete');
    return;
  }
  uiSyncProfileName(localStorage.getItem('wb-name')||nm);
  recordVisit();
  try{updateDmBadge()}catch(e){}
  goHome();
  try{ startInviteListener(); }catch(e){}
  if(await uiOfferColdReturn(user,authRoomGeneration,authEntrySerial))return;
  setTimeout(()=>{if(FB.user===user&&UI_COST.generation===flight.generation&&!ONL.active&&!MATCH.on)try{showDailyReward()}catch(e){}},500);
  }
}
// يبدأ الاستماع لدعوات اللعب الواردة (مرة واحدة)
let _inviteListening=false;
function startInviteListener(){
  if(_inviteListening||!FB.ready||!FB.user||document.hidden||!uiInviteRouteAllowed())return;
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
async function fbSendInvite(pid,name,uid){
  if(!uid){toast2('أضف صديقك من البحث باسم المستخدم أولًا');return;}
  const owner=FB.user?.uid,generation=UI_COST.generation;
  const friend=FR.list().find(f=>f.uid===uid);
  if(!owner||!friend||ONL.active||document.getElementById('duelFormat')||$('#friends').classList.contains('hidden'))return;
  // Use the same format picker, ticket quote and creator controls as the home screen.
  openFriendlySetup();
  const dialog=document.getElementById('duelFormat');
  if(dialog?.open)dialog.inviteFriend={uid,name:friend.name||name||'صديقك',owner,generation};
}
function uiArmSessionInvite(intent,room){
  if(!intent||!room||!ONL.active||room!==ONL.room||intent.owner!==FB.user?.uid||intent.generation!==UI_COST.generation)return;
  UI_COST.friendInvite={...intent,room,visit:ONL.generation};
  if(ONL.stateReady)uiSendSessionInvite();
}
async function uiSendSessionInvite(){
  const invite=UI_COST.friendInvite;
  if(!invite||!ONL.stateReady)return;
  const {uid,name,owner,generation,room,visit}=invite;
  const current=()=>ONL.active&&ONL.room===room&&ONL.generation===visit&&FB.user?.uid===owner&&UI_COST.generation===generation&&
    ONL.status==='lobby'&&!ONL.spectateOnly&&ONL.you&&ONL.lobby?.creator===ONL.you;
  if(!current()){UI_COST.friendInvite=null;return;}
  if(ONL.paymentPending||!ONL.uids?.[ONL.you])return;
  UI_COST.friendInvite=null;
  if(ONL.uids[ONL.you]!==owner||!FR.list().some(f=>f.uid===uid))return;
  try{
    if(navigator.onLine===false||!await ensureFB())throw Error('offline');
    if(!current()||ONL.uids?.[ONL.you]!==owner||!FR.list().some(f=>f.uid===uid))return;
    const receipt={},ok=await WBMsg.sendInvite(uid,room,'invite',receipt);
    if(!current())return;
    if(!ok)throw Error('invite');
    toast2('أُرسلت الدعوة إلى '+name,'success');
    WBMsg.watchInviteReply(uid,status=>{
      if(!current())return;
      if(status==='accepted')toast2(name+' قبل الدعوة، بانتظار دخوله');
      else if(status==='declined')toast2(name+' اعتذر عن الدعوة');
    },receipt.inviteId,current);
  }catch(_){if(current())toast2('تعذّر إرسال الدعوة. أعد دعوتَه من الجلسة.','warning');}
}
function authErr(e){
  const m=(e&&e.code)||'';
  if(m.includes('email-already-in-use'))return 'هذا البريد مسجّل — سجّل الدخول بدل الإنشاء';
  if(m.includes('invalid-email'))return 'البريد غير صحيح';
  if(m.includes('weak-password'))return 'كلمة المرور ضعيفة (6 أحرف على الأقل)';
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
  if(!pw||pw.length<6){toast2('كلمة المرور 6 أحرف على الأقل');return}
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
  window.wbLog&&window.wbLog('  4. التحقق من الحقول');
  if(!em||!em.includes('@')){toast2('أدخل بريداً صحيحاً لإنشاء الحساب');window.wbLog&&window.wbLog('  ⛔ بريد غير صحيح');return}
  if(!pw||pw.length<6){toast2('اختر كلمة مرور 6 أحرف على الأقل');window.wbLog&&window.wbLog('  ⛔ كلمة مرور قصيرة');return}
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
  if(MJ_ISOLATED){toast2('استخدم البريد المخصص لحساب الاختبار');return;}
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
    if(FB.auth.currentUser?.uid!==user.uid)return;
    uiProfileOwner(user.uid);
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
  if(MJ_ISOLATED){toast2('استخدم البريد المخصص لحساب الاختبار');return;}
  // Google on mobile uses the browser handoff below. Email uses the Firebase web SDK.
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
 if(m.expanded){if(globalThis.MajlisUI)globalThis.MajlisUI.password();else $('#pfNewPassword').focus();}
};
document.getElementById('pfPasswordForm').onsubmit=e=>{e.preventDefault();uiResetProfilePassword();};
// استعادة كلمة المرور
async function doForgot(){
  const em=$('#lgEmail').value.trim();
  if(!em||!em.includes('@')){toast2('أدخل بريدك الإلكتروني أولًا');$('#lgEmail').focus();return}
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
if(MJ_ISOLATED){
  const fields=document.getElementById('lgFields');
  if(fields){
    for(const b of fields.querySelectorAll('.lgOr,.lgSoc,#lgApple,#lgGoogle'))b.style.setProperty('display','none','important');
    const note=document.createElement('div');
    note.textContent='بيئة اختبار Apple · استخدم حساب الاختبار بالبريد. الرصيد منفصل عن حساب اللعبة الأساسي.';
    note.setAttribute('role','note');
    note.style.cssText='background:#123c33;color:#ffe1a6;border:1px solid #c9a35a85;padding:8px 10px;border-radius:12px;text-align:center;font-size:13px;line-height:1.55';
    fields.prepend(note);
  }
}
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
  await test('https://'+FIREBASE_CONFIG.authDomain,'firebaseapp');
  window.wbLog('🔧 انتهى الفحص. صوّر الشريط وأرسله.');
}
bindTap('lgDiag', runDiag);
/* ================= شاشة التسجيل الجديدة (هوية اللاعب) ================= */
let SU_AV='avatars/avatar_1.png';   // الأفاتار المختار في التسجيل
let GC_AV='avatars/avatar_1.png';   // أفاتار إكمال Google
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
  SU_AV=localStorage.getItem('wb-avatar')||AV_NEW[0];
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
  if(!validUsername(user)){toast2('اسم المستخدم: 3-16 حرفاً إنجليزياً/أرقاماً/_ فقط');return}
  if(!em||!em.includes('@')){toast2('أدخل بريداً صحيحاً');return}
  if(pw.length<6){toast2('كلمة المرور 6 أحرف على الأقل');return}
  if(pw!==pw2){toast2('كلمتا المرور غير متطابقتين');return}
  toast2('جارٍ إنشاء الحساب...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال بالخوادم — تحقّق من الإنترنت');return}
  // تحقق توفّر اسم المستخدم
  if(!(await usernameAvailable(user))){toast2('اسم المستخدم @'+user+' محجوز — اختر غيره');return}
  if(UI_ACCOUNT.signup)return;
  window.wbLog&&window.wbLog('  ✍️ أنشئ الحساب...');
  try{
    UI_ACCOUNT.signup=em.toLowerCase();
    const r=await FB.auth.createUserWithEmailAndPassword(em,pw);
    if(FB.auth.currentUser?.uid!==r.user.uid)return;
    uiProfileOwner(r.user.uid);
    // Photo upload/profile saving must not delay the first-play tutorial marker.
    if(FB.auth.currentUser?.uid===r.user.uid)window.MajabeedTutorial?.markNewAccount(r.user.uid);
    // خزّن الهوية محلياً قبل الحفظ السحابي
    localStorage.setItem('wb-name',name);
    localStorage.setItem('wb-username',user);
    if(SU_PHOTO_BLOB){
      let avatar=SU_AV;
      try{avatar=await uploadBlobToStorage(SU_PHOTO_BLOB,r.user.uid);}catch(_){}
      if(FB.auth.currentUser?.uid!==r.user.uid)return;
      localStorage.setItem('wb-avatar',avatar); // فشل الرفع — ارجع للأفاتار الافتراضي بدل ما نعلّق التسجيل
    }else{
      localStorage.setItem('wb-avatar',SU_AV);
    }
    try{ await reserveUsername(user, r.user.uid); }catch(x){ window.wbLog&&window.wbLog('حجز الاسم فشل: '+x.message); }
    window.wbLog&&window.wbLog('  ✅ تم! أنتقل للرئيسية');
    await afterAuth(r.user,true);
  }catch(e){ window.wbLog&&window.wbLog('  ❌ '+(e&&e.code||e.message)); toast2(authErr(e)); }
  finally{UI_ACCOUNT.signup=null;}
}
bindTap('suGo', doSignupFull);
bindTap('suBack', ()=>show('login'));
bindTap('suToLogin', ()=>show('login'));
// إكمال حساب Google
async function doGoogleComplete(){
  const owner=FB.user,generation=UI_COST.generation;
  const current=()=>owner?.uid&&FB.user===owner&&FB.auth.currentUser?.uid===owner.uid&&UI_COST.generation===generation;
  if(!current())return;
  const name=($('#gcName').value||'').trim();
  const user=($('#gcUser').value||'').trim();
  if(!name){toast2('اكتب اسمك المعروض');return}
  if(!window.MajabeedContentFilter.allow(name,'name',toast2)||!window.MajabeedContentFilter.allow(user,'name',toast2))return;
  if(!validUsername(user)){toast2('اسم المستخدم: 3-16 حرفاً إنجليزياً/أرقاماً/_ فقط');return}
  toast2('جارٍ الحفظ...');
  if(!(await ensureFB())){toast2('تعذّر الاتصال');return}
  if(!(await usernameAvailable(user))){toast2('اسم المستخدم @'+user+' محجوز — اختر غيره');return}
  if(!current())return;
  localStorage.setItem('wb-name',name);
  localStorage.setItem('wb-username',user);
  localStorage.setItem('wb-avatar',GC_AV);
  try{ await reserveUsername(user,owner.uid); }catch(x){}
  if(!current())return;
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
  const label=tiersMode==='online-team'?'لعب تنافسي — أونلاين جماعي 2×2':tiersMode==='online'?'لعب تنافسي — أونلاين رباعي':tiersMode==='team'?'لعب تنافسي — جماعي 2×2':'لعب تنافسي — فردي';
  $('#tiersSub').textContent='اختر مستوى التحدّي';
  $('#tiersGold').textContent=uiWalletUnverified()?'—':ST.n('gold').toLocaleString('en');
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
    const checking=fee>0&&uiWalletUnverified();
    const goldOk=!checking&&gold>=fee;
    const locked=!goldOk;               // القفل فقط لو الذهب لا يكفي رسوم الدخول
    const card=document.createElement('div');
    card.className='uiTierCard'+(locked?' uiTierLocked':'');
    card.style.setProperty('--ui-tier-art',`url('${t.banner}')`);
    card.style.setProperty('--ui-tier-accent',t.color);
    const pts=tierRankPtsPreview(tIdx);
    card.innerHTML=`<div class="uiTierHeading"><div class="uiTierIdentity"><img class="uiTierCrest" src="ui-art/tier-crest-${t.key}-v349.svg" width="60" height="60" alt="" aria-hidden="true"><div><span class="uiTierEyebrow">لعب تنافسي</span><h3>${esc(t.name)}</h3></div></div><span class="uiTierGoal">الهدف <bdi dir="ltr">${toH(tierVal(t,'goal'))}</bdi></span></div>
      <div class="uiTierDetails"><span>الدخول<b><bdi dir="ltr">${toH(fee)}</bdi> <small>ذهب</small></b></span><span class="uiTierNet">صافي الفوز<b><bdi dir="ltr">${tierNetLabel(fee,win)}</bdi> <small>ذهب</small></b></span></div>
      <details class="uiTierBreakdown"><summary class="tierInfoBtn" data-tidx="${tIdx}">تفاصيل الجوائز</summary><div class="uiTierPayout"><p>صافي الفوز محسوب بعد رسوم الدخول.</p><dl><div><dt>جائزة الفوز الإجمالية</dt><dd><bdi dir="ltr">${toH(win)}</bdi> ذهب</dd></div><div><dt>صافي الخسارة</dt><dd><bdi dir="ltr">${Number(fee)>0?'-':''}${toH(fee)}</bdi> ذهب</dd></div><div><dt>نقاط الرتبة عند الفوز</dt><dd><bdi dir="ltr">+${toH(pts.win)}</bdi></dd></div><div><dt>نقاط الرتبة عند الخسارة</dt><dd><bdi dir="ltr">-${toH(pts.loss)}</bdi></dd></div></dl></div></details>
      <div class="uiTierFooter"><span>مباراة جماعية</span><button type="button" class="uiTierChoose" ${locked?'disabled':''}>${checking?'تحديث الرصيد':locked?'الذهب لا يكفي':'ابحث عن مباراة'}</button></div>`;
    if(checking)card.onclick=uiWaitForWallet;
    else if(!locked)card.onclick=()=>enterTier(t);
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
  const uid=FB.user?.uid,revision=uiWalletForAccount(uid),readStartedAt=Date.now(),priorGold=ST.n('gold');
  try{
    if(!(await ensureFB())||!uid||FB.user?.uid!==uid)return ST.n('gold');
    const doc=await FB.db.collection('players').doc(uid).get({source:'server'});
    if(FB.user?.uid!==uid||revision!==UI_WALLET.revision||ST.n('gold')!==priorGold)return ST.n('gold');
    if(doc.exists&&!doc.metadata?.fromCache&&(!Number.isSafeInteger(doc.data().gold)||doc.data().gold<0)){
      FB.unverifiedWallet=uid;uiWalletRender();uiHomeWalletRender();
    }else if(doc.exists&&!doc.metadata?.fromCache&&Number.isSafeInteger(doc.data().gold)){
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
    if(uiWaitForWallet())return;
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
function myAvatar(){ return localStorage.getItem('wb-avatar')||'avatars/avatar_1.png'; }
// The server can send a robot emoji in existing rooms. Use a card badge on
// this client only, leaving human profile images and account data intact.
const mjBotBadge='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
 '<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">'+
 '<defs><linearGradient id="g" x2="0.8" y2="1"><stop stop-color="#327362"/><stop offset="1" stop-color="#0c2925"/></linearGradient></defs>'+
 '<circle cx="72" cy="72" r="72" fill="url(#g)"/><circle cx="72" cy="72" r="67" fill="none" stroke="#e7bd72" stroke-width="3"/>'+
 '<g transform="rotate(-16 52 73)"><rect x="31" y="35" width="49" height="73" rx="7" fill="#9a302b" stroke="#f8dfae" stroke-width="4"/>'+
 '<path d="M42 46h27v50H42z M55 56l10 15-10 14-10-14z" fill="none" stroke="#efb867" stroke-width="3"/></g>'+
 '<g transform="rotate(14 88 75)"><rect x="59" y="33" width="55" height="79" rx="8" fill="#fff3d3" stroke="#322820" stroke-width="3"/>'+
 '<path d="M87 50l15 22-15 22-15-22z" fill="#ad352e"/><path d="M69 41l4 6-4 6-4-6zM104 92l4 6-4 6-4-6z" fill="#ad352e"/></g></svg>');
function avatarHTML(av,size){
  if(typeof av==='string'&&/^(?:mj-bot|\u{1f916}|\u{1f4bb}|\u{1f5a5})\ufe0f?$/u.test(av))av=mjBotBadge;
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
async function deleteOwnedAvatarVersions(uid,guard=()=>{}){
  if(!FB.storage)return;
  const root=FB.storage.ref('avatars/'+uid+'/v339');
  let pageToken;
  do{
    guard();
    const page=await root.list({maxResults:100,...(pageToken?{pageToken}:{})});
    for(let i=0;i<page.items.length;i+=4){guard();await Promise.all(page.items.slice(i,i+4).map(ref=>ref.delete().catch(e=>{if(e.code!=='storage/object-not-found')throw e;})));}
    pageToken=page.nextPageToken;
  }while(pageToken);
}
function validateImageFile(file){
  if(!file.type||!file.type.startsWith('image/')){toast2('اختر ملف صورة صالح');return false}
  if(file.size>8*1024*1024){toast2('الصورة كبيرة جدًا — اختر أصغر من 8MB');return false}
  return true;
}
function uiRefreshOwnProfileAvatar(){
 const profile=document.getElementById('profile'),avatar=document.getElementById('pfAva');
 if(!avatar||!profile||profile.classList.contains('hidden')||viewedProfile)return;
 avatar.innerHTML=avatarHTML(myAvatar(),80);applyRankColor(avatar,ST.n('rank'));
}
function openAvatarPicker(){window.MajlisUI.openEditor();}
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
  globalThis.MjFame?.profile(FB.user?.uid);window.VipClient?.profile(FB.user?.uid);window.PublicChatModeration?.profile(FB.user?.uid);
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
$('#pfEdit').onclick=openAvatarPicker;
$('#pfOut').onclick=async()=>{
  const owner=FB.user;
  if(!(globalThis.MajlisUI?await globalThis.MajlisUI.ask('تسجيل الخروج؟','تقدر ترجع لبياناتك بتسجيل الدخول إلى نفس الحساب.','تسجيل الخروج'):confirm('تسجيل الخروج؟')))return;
  try{
    if(FB.user!==owner)return;
    if(await uiWaitForProfileSave()!==true){toast2('تعذّر حفظ تغييرات حسابك. تحقّق من الاتصال ثم أعد تسجيل الخروج.');return;}
    if(FB.user!==owner)return;
    if(FB.ready&&FB.auth)await FB.auth.signOut();
    if(FB.auth?.currentUser||FB.user&&FB.user!==owner)return;
  }catch(e){toast2('تعذّر تسجيل الخروج. حاول مرة أخرى.');return;}
  if(FB.user===owner&&typeof uiCostReset==='function')uiCostReset(null);
  FB.user=null;
  // امسح البيانات المحلية كي لا تختلط مع حساب آخر
  for(const k of CLOUD_KEYS)localStorage.removeItem('wb-'+k);
  localStorage.removeItem('wb-name');localStorage.removeItem('wb-email');localStorage.removeItem('wb-welcomed');
  show('welcome');
};
$('#pfDeleteAcc').onclick=async()=>{
  if(!FB.ready||!FB.user){toast2('سجّل دخولك أول');return;}
  if(UI_ACCOUNT.deleting)return;
  const owner=FB.user,uid=owner.uid,generation=UI_COST.generation;
  const current=()=>!!uid&&FB.user===owner&&FB.auth.currentUser?.uid===uid&&UI_COST.generation===generation;
  if(!current())return;
  const btn=$('#pfDeleteAcc'),label=$('#pfDeleteLabel'),orig=label.textContent;
  const key='wb-account-cleanup:'+uid;
  UI_ACCOUNT.deleting=uid;btn.disabled=true;
  let started=false;
  try{
    if(!await window.MajlisUI.ask('حذف الحساب نهائيًا؟','ستفقد الرصيد والرتبة وكل بيانات الحساب. لا يمكن التراجع عن الحذف.','متابعة الحذف')||!current())return;
    if(!await window.MajlisUI.ask('تأكيد الحذف النهائي','لن تتمكن من استعادة هذا الحساب أو بياناته.','حذف نهائي')||!current())return;
    label.textContent='جارٍ التحقق من الحساب…';
    // A refreshed ID token is not a new login. Compare the server's issued
    // and authentication times and allow only a short operation window.
    const start=Date.now();
    const token=await owner.getIdTokenResult(true);
    const age=Number(token.claims?.iat)-Number(token.claims?.auth_time);
    const guard=()=>{
      if(!current())throw Error('account changed');
      if(!Number.isFinite(age)||age<0||age>120||Date.now()-start>90000||Date.now()<start)
        throw Object.assign(Error('reauthenticate'),{code:'auth/requires-recent-login'});
    };
    guard();
    clearTimeout(_fbSaveTimer);_fbSaveTimer=null;
    await _fbProfileSavePending.get(uid)?.task;
    guard();
    const db=FB.db,profile=db.collection('players').doc(uid);
    const snapshot=await profile.get({source:'server'});
    guard();
    if(snapshot.metadata?.fromCache||snapshot.data()?.banned)throw Error('profile unavailable');
    const username=snapshot.data()?.username||snapshot.data()?.username_lc||localStorage.getItem('wb-username');
    const userRef=username&&db.collection('usernames').doc(username.toLowerCase());
    const reservation=userRef&&await userRef.get({source:'server'});
    guard();
    if(reservation?.metadata?.fromCache)throw Error('username unavailable');
    const nextStep=step=>{guard();localStorage.setItem(key,step);started=true;FB.profileReadyUid=null;};
    label.textContent='جارٍ حذف الحساب…';
    // Revalidate remote state on retry. Never use the local progress marker
    // to authorize deletion or skip the two confirmations and fresh login.
    nextStep('avatar');
    try{await deleteOwnedAvatarVersions(uid,guard);}catch(e){
      if(e.code!=='storage/unauthorized'||String(snapshot.data()?.avatar||'').includes('%2Fv339%2F'))throw e;
    }
    guard();
    if(FB.storage)try{await FB.storage.ref('avatars/'+uid+'.jpg').delete();}
    catch(e){if(e.code!=='storage/object-not-found'&&(e.code!=='storage/unauthorized'||String(snapshot.data()?.avatar||'').includes('%2F'+uid+'.jpg')))throw e;}
    nextStep('friends');
    const friends=db.collection('friends').doc(uid).collection('list');
    for(;;){
      guard();
      const result=await friends.limit(450).get({source:'server'});
      guard();
      if(result.metadata?.fromCache)throw Error('friends unavailable');
      if(!result.size)break;
      const batch=db.batch();
      result.forEach(doc=>batch.delete(doc.ref));
      await batch.commit();
      if(result.size<450)break;
    }
    nextStep('profile');
    const batch=db.batch();
    if(reservation?.exists&&reservation.data()?.uid===uid)batch.delete(userRef);
    if(snapshot.exists)batch.delete(profile);
    await batch.commit();
    nextStep('identity');
    // Only after the verified profile removal. The server checks its absence.
    if(window.MjTrend?.retire){await window.MjTrend.retire(owner);guard()}
    await owner.delete();
    for(const prefix of ['wb-inbox:','wb-inbox-dismissed:','wb-inbox-migration:','wb-cold-return:','wb-plus-pending-v382-','wb-competitive-wallet-pending-','wb-friend-search:','wb-room-resume-v381-','mj-earned-ad-v1:','wb-account-cleanup:'])localStorage.removeItem(prefix+uid);
    uiPendingAd.memory?.delete('mj-earned-ad-v1:'+uid);
    UI_ACCOUNT.returning.delete(uid);
    if(FB.user&&FB.user!==owner||FB.auth.currentUser&&FB.auth.currentUser.uid!==uid)return;
    if(FB.user===owner){uiCostReset(null);FB.user=null;}
    toast2('تم حذف حسابك نهائيًا');show('welcome');
  }catch(e){
    if(!current())return;
    const expired=e?.code==='auth/requires-recent-login';
    toast2(expired?'لأمانك، سجّل دخولك من جديد ثم حاول الحذف مباشرة':started?'لم يكتمل الحذف. سجّل الدخول إلى الحساب نفسه لاستكماله':'تعذّر التحقق من الحساب. تحقق من الاتصال وحاول مجددًا');
    if(expired||started){try{await FB.auth.signOut();}catch{toast2('تعذّر تسجيل الخروج، تحقّق من اتصالك');}}
  }finally{
    UI_ACCOUNT.deleting=null;
    label.textContent=orig;btn.disabled=false;
  }
};
/* ================= المحادثة ================= */
function timeAr(ts){const d=new Date(ts);const h=d.getHours()%12||12,m=String(d.getMinutes()).padStart(2,'0');return h+':'+m+(d.getHours()>=12?' م':' ص')}
let CHAT_MODE='public';   // public | friends | dm
let CHAT_DM=null;         // {uid,name} للمحادثة الخاصة المفتوحة
let UI_CHAT_STATE={keys:null,pending:0,version:0};
function uiChatReset(){
  const last=UI_CHAT_STATE.feed,index=UI_COST.chatIndex;
  if(last&&index&&index.owner===last.owner){
    const draft=$('#chMsg').value;
    if(draft)index.drafts.set(last.peer,draft);else index.drafts.delete(last.peer);
  }
  uiStopFeeds();
  document.getElementById('mjChatRetry')?.remove();
  UI_CHAT_STATE={keys:null,pending:0,version:UI_CHAT_STATE.version+1};
  const button=document.getElementById('uiNewMessages');if(button)button.classList.add('hidden');
}
// Store pending rows only in the signed-in player's memory. The document ID is
// allocated before rendering so Firestore's own local event cannot duplicate a send.
function uiQueueChat(text,peer='',peerName='',share=false){
  const feed=UI_CHAT_STATE.feed,body=text.trim().slice(0,300);
  if(!body||!window.MajabeedContentFilter.allow(body,'chat',toast2))return false;
  const clip=share&&globalThis.MjTrend?.shared?.(body);
  if(share&&(!clip||!peer||peer===FB.user?.uid||!FR.list().some(f=>f.uid===peer)))return false;
  if(!FB.ready||!FB.user||document.hidden||(!share&&(!uiChatCurrent(feed)||feed.peer!==peer))){
    toast2('انتظر اتصال الدردشة ثم أعد المحاولة');return false;
  }
  const index=uiChatIndex();
  // An acknowledgement can precede its listener, especially on a slow return.
  for(const [key,entry] of index.outbox)if(entry.done&&entry.feed!==feed)index.outbox.delete(key);
  if(index.outbox.size>=20){toast2('انتظر إرسال الرسائل المعلّقة');return false;}
  if(share&&[...index.outbox.values()].some(m=>m.peer===peer&&m.data.text===body&&m.state==='pending'))return false;
  const owner=share?FB.user.uid:feed.owner,ts=Date.now(),name=WBMsg.myName(),base={rank:ST.n('rank'),text:body,ts};
  const data=peer?{...base,from:owner,fromName:name}:{...base,uid:owner,name,ava:WBMsg.myAva(),user:WBMsg.myUser()};
  const thread=peer?FB.db.collection('dms').doc(WBMsg.dmId(owner,peer)):null;
  const ref=(thread?thread.collection('msgs'):FB.db.collection('public_chat')).doc();
  const summary=peer?{members:[owner,peer],last:window.MajabeedContentFilter.preview(body,60),lastTs:ts,lastFrom:owner,lastMessageId:ref.id,stampTs:ts,stampFrom:owner,stampText:window.MajabeedContentFilter.preview(body,60),
    names:{[owner]:name,[peer]:peerName||'صديق'}}:null;
  if(clip)summary.stampText=summary.last='لقطة من ترند مجابيد · '+clip.label;
  const item={ref,thread,owner,peer,summary,data,index,feed,share};
  index.outbox.set(ref.id,item);
  const delivery=uiSendItem(item);
  if(share)return delivery.then(()=>{if(item.state==='failed')index.outbox.delete(ref.id);return item.done===true;});
  return true;
}
async function uiSendItem(item){
  const {index,peer,owner,data,summary,thread,ref}=item;
  const valid=()=>FB.user?.uid===owner&&UI_COST.chatIndex===index&&index.outbox.get(ref.id)===item;
  if(!valid()||item.state==='pending'||item.done)return;
  const render=()=>{
    const feed=UI_CHAT_STATE.feed;
    if(uiChatCurrent(feed)&&feed.peer===peer)uiRenderFeed(feed);
  };
  if(item.state==='failed'){
    if(!window.MajabeedContentFilter.allow(data.text,'chat',toast2))return;
    data.ts=Date.now();if(summary)summary.stampTs=summary.lastTs=data.ts;
  }
  item.state='pending';render();
  try{
    if(thread){
      const batch=FB.db.batch();
      // Keep the existing numeric timestamps for old clients. New readers
      // identify the committed message by document ID, independent of clock skew.
      const committedAt=window.firebase?.firestore?.FieldValue?.serverTimestamp?.()??null;
      batch.set(ref,{...data,committedAt});batch.set(thread,{...summary,committedAt},{merge:true});
      await batch.commit();
    }else await ref.set(data);
  }catch(_){
    if(valid()){item.state='failed';render();}
    return;
  }
  if(!valid())return;
  item.done=true;item.state='sent';
  if(item.share||item.feed!==UI_CHAT_STATE.feed)index.outbox.delete(ref.id);
  if(summary){
    uiSetThread(index,peer,summary);
    UI_COST.docs.delete(owner+':dms/'+WBMsg.dmId(owner,peer));
  }
  render();
}
// One live query per open feed. Resuming uses the current view, never a stale callback.
function uiChatCurrent(feed){
  return !!feed && UI_CHAT_STATE.feed===feed && feed.owner===FB.user?.uid &&
    feed.generation===UI_COST.generation && feed.mode===CHAT_MODE &&
    feed.peer===(CHAT_DM?.uid||'') && !document.hidden && uiCostChatVisible();
}
function uiStopFeeds(){
  clearTimeout(UI_CHAT_STATE.feed?.retry);
  if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;}
  WBMsg.stopPrivate();
}
function uiWatchFeed(feed){
  if(!uiChatCurrent(feed)||!FB.ready)return;
  uiStopFeeds();
  const live=()=>active&&uiChatCurrent(feed);
  let active=true,stopRoles,stopMessages;
  const stop=()=>{active=false;stopRoles?.();stopMessages?.();};
  const isDM=feed.mode==='dm';
  if(isDM){WBMsg.curChat=feed.peer;WBMsg.prvUnsub=stop;}else WBMsg.pubUnsub=stop;
  const failed=()=>{
    if(!live())return;
    uiStopFeeds();
    let retry=document.getElementById('mjChatRetry');
    if(!retry){
      retry=document.createElement('button');retry.type='button';retry.id='mjChatRetry';
      retry.className='frBtn';retry.textContent='توقّف تحديث الرسائل · أعد الاتصال';
      retry.onclick=()=>{feed.failures=0;uiConnectFeed(feed);};
      $('#chInput').before(retry);
    }
    if(feed.failures<3)feed.retry=setTimeout(()=>uiWatchFeed(feed),[1500,4000,12000][feed.failures++]);
  };
  try{
    if(!isDM)stopRoles=window.PublicChatModeration?.listen(roles=>{
      if(live()){feed.roles=roles;if(feed.loaded)uiRenderFeed(feed);}
    });
    const query=isDM?FB.db.collection('dms').doc(WBMsg.dmId(feed.owner,feed.peer)).collection('msgs'):FB.db.collection('public_chat');
    stopMessages=query.orderBy('ts','desc').limit(isDM?80:50).onSnapshot(snap=>{
      if(!live())return;
      const rows=[];
      snap.forEach(d=>rows.push({...d.data(),documentId:d.id}));
      feed.messages=rows.reverse();feed.loaded=true;feed.failures=0;
      document.getElementById('mjChatRetry')?.remove();
      uiRenderFeed(feed);
    },failed);
  }catch(_){failed();}
}
function uiOpenFeed(empty){
  const feed={owner:FB.user?.uid,generation:UI_COST.generation,mode:CHAT_MODE,
    peer:CHAT_DM?.uid||'',ava:CHAT_DM?.ava,empty,messages:[],roles:new Set(),failures:0};
  UI_CHAT_STATE.feed=feed;
  $('#chMsg').value=uiChatIndex().drafts.get(feed.peer)||'';
  $('#chMsg').dispatchEvent(new Event('input'));
  uiConnectFeed(feed);
}
async function uiConnectFeed(feed){
  if(!feed||feed.connecting||UI_CHAT_STATE.feed!==feed)return;
  feed.connecting=true;
  const retry=document.getElementById('mjChatRetry');
  if(retry)retry.disabled=true;
  let ready=false;
  try{ready=await ensureFB();}catch(_){}
  finally{feed.connecting=false;if(retry)retry.disabled=false;}
  if(UI_CHAT_STATE.feed!==feed||feed.generation!==UI_COST.generation||!uiCostChatVisible()||document.hidden)return;
  if(feed.owner&&feed.owner!==FB.user?.uid)return;
  if(!ready||!FB.user){
    if(!feed.loaded){
      const note=document.createElement('div');
      note.className='mjFeedOffline';note.setAttribute('role','status');
      note.textContent='تعذّر الاتصال بالدردشة.';
      $('#chList').replaceChildren(note);
    }
    if(!retry){
      const button=document.createElement('button');
      button.id='mjChatRetry';button.type='button';button.textContent='إعادة الاتصال';
      button.onclick=()=>uiConnectFeed(feed);
      $('#chInput').before(button);
    }
    return;
  }
  feed.owner??=FB.user.uid;
  if(uiChatCurrent(feed)){uiSyncThreads();uiWatchFeed(feed);}
}
function uiResumeFeed(){
  const feed=UI_CHAT_STATE.feed;
  if(!feed){uiSyncThreads();return;}
  if(!WBMsg.pubUnsub&&!WBMsg.prvUnsub)uiConnectFeed(feed);
  else uiSyncThreads();
}
// Re-evaluate the join at the edge of a newly prepended history page.
function uiSamePrivateSender(prev,msg){
  if(!prev||!msg.from||prev.from!==msg.from||!Number.isFinite(prev.ts)||!Number.isFinite(msg.ts))return false;
  const gap=msg.ts-prev.ts;
  return gap>=0&&gap<=300000&&new Date(msg.ts).toDateString()===new Date(prev.ts).toDateString();
}
function uiRenderFeed(feed){
  if(!uiChatCurrent(feed))return;
  if(feed.loaded&&!feed.failures)document.getElementById('mjChatRetry')?.remove();
  const el=$('#chList'),pub=feed.mode==='public',roles=feed.roles;
  const sent=uiChatIndex().outbox;
  const rows=feed.messages.filter(m=>!pub||m.type!=='invite'||(
    !['baloot','sakka'].includes(m.mode)&&!(m.ts&&Date.now()-m.ts>=INVITE_TTL_MS)));
  const ids=new Set(rows.map(m=>m.documentId));
  for(const [id,item] of sent){
    if(item.peer!==feed.peer||item.owner!==feed.owner)continue;
    if(ids.has(id)){if(item.done)sent.delete(id);continue;}
    if(item.done&&feed.loaded&&item.data.ts<rows[0]?.ts){sent.delete(id);continue;}
    rows.push({...item.data,documentId:id});
  }
  const change=uiChatBefore(el,rows);
  const nodes=new Map([...el.children].map(c=>[c.dataset.uiMessageKey,c]));
  const keys=new Set(change.keys);
  for(const child of [...el.children])if(!keys.has(child.dataset.uiMessageKey))child.remove();
  const inserted=[];
  rows.forEach((m,i)=>{
    const id=change.keys[i],own=(pub?m.uid:m.from)===feed.owner;
    const item=sent.get(m.documentId);
    const sig=JSON.stringify([m,roles.has(m.uid),roles.has(feed.owner),item?.state]);
    let row=nodes.get(id);
    if(!row||row._signature!==sig){
      const html=pub&&m.type==='invite'?inviteBubble(m):chatBubble(own,pub?m.name:m.fromName,m.text,m.ts,pub?m.uid:m.from,pub?m.ava:own?null:feed.ava,pub);
      if(!html)return;
      const t=document.createElement('template');t.innerHTML=html.trim();
      const next=t.content.firstElementChild;
      next.dataset.uiMessageKey=id;next._signature=sig;
      if(pub)window.PublicChatModeration?.decorate(next,m,roles);
      else globalThis.MjTrend?.decorateShare?.(next,m.text);
      const avatar=next.querySelector('.cbAva[data-puid]');
      if(avatar)avatar.onclick=()=>viewPublicProfile(avatar.dataset.puid);
      wireReportButtons(next,m.documentId,pub?'public':'private');
      const invite=next.querySelector('.invJoinBtn[data-room]');
      if(invite)invite.onclick=()=>{
        if(invite.dataset.ts&&Date.now()-Number(invite.dataset.ts)>=INVITE_TTL_MS)return swapInviteBtnToExpired(invite);
        joinRoomFromChat(invite.dataset.room);
      };
      if(item&&!item.done){
        const failed=item.state==='failed';
        const tag=document.createElement(failed?'button':'small');
        tag.className='mjDelivery';tag.textContent=failed?'تعذّر الإرسال · أعد المحاولة':'جارٍ الإرسال…';
        if(failed){tag.type='button';tag.onclick=()=>{if(uiChatCurrent(feed)){item.feed=feed;uiSendItem(item);}};}
        next.querySelector('.uiMessageText')?.append(tag);
      }
      if(row?.parentNode===el)row.replaceWith(next);
      row=next;inserted.push(row);
    }
    if(!pub)row.classList.toggle('uiChatJoined',uiSamePrivateSender(rows[i-1],m));
    if(row!==el.children[i])el.insertBefore(row,el.children[i]||null);
  });
  if(!rows.length&&feed.loaded)el.innerHTML=feed.empty;
  if(inserted.length)window.MajabeedImages?.rememberChat?.([...el.querySelectorAll('img[data-mj-avatar]')].reverse().map(img=>img.getAttribute('data-mj-avatar')));
  uiChatAfter(el,change);
  if(!pub&&feed.loaded)uiMarkSeen(feed);
}
function uiChatBefore(el,msgs){
  const keys=msgs.map(m=>m.documentId);
  const old=UI_CHAT_STATE.keys;
  // A prepended history page is not a batch of new messages.
  let previousTail=old?keys.length-1:-1; while(previousTail>=0&&!old.has(keys[previousTail]))previousTail--;
  const added=keys.map((key,i)=>!old||i<=previousTail?-1:i).filter(i=>i>=0);
  const own=added.some(i=>(msgs[i].uid||msgs[i].from)===WBMsg.myUid());
  const stick=!old||chatListNearBottom(el)||own;
  const viewportTop=el.getBoundingClientRect().top;
  const first=!stick&&[...el.children].find(child=>child.dataset.uiMessageKey&&child.getBoundingClientRect().bottom>viewportTop);
  return {keys,added,stick,version:UI_CHAT_STATE.version,top:el.scrollTop,
    anchor:first?.dataset?.uiMessageKey,offset:first?first.getBoundingClientRect().top-viewportTop:0};
}
function uiNewMessageLabel(count){
  if(count===1)return 'رسالة جديدة';
  if(count===2)return 'رسالتان جديدتان';
  return count+(count%100>=3&&count%100<=10?' رسائل جديدة':' رسالة جديدة');
}
function uiChatAfter(el,update){
  if(update.version!==UI_CHAT_STATE.version)return;
  UI_CHAT_STATE.keys=new Set(update.keys);
  const button=document.getElementById('uiNewMessages');
  if(update.stick){UI_CHAT_STATE.pending=0;button?.classList.add('hidden');}
  else{
    UI_CHAT_STATE.pending+=update.added.length;
    if(button&&UI_CHAT_STATE.pending){button.textContent='↓ '+uiNewMessageLabel(UI_CHAT_STATE.pending);button.classList.remove('hidden');}
  }
  const position=()=>{
    if(update.version!==UI_CHAT_STATE.version)return;
    if(update.stick)el.scrollTop=el.scrollHeight;
    else{const anchor=[...el.children].find(child=>child.dataset.uiMessageKey===update.anchor);el.scrollTop=anchor?el.scrollTop+anchor.getBoundingClientRect().top-el.getBoundingClientRect().top-update.offset:update.top;}
  };
  position();
  cancelAnimationFrame(el._chatPositionFrame);
  const committedTop=el.scrollTop;
  el._chatPositionFrame=requestAnimationFrame(()=>{
    if(Math.abs(el.scrollTop-committedTop)<1)position();
  });
  if(update.stick)for(const i of update.added.slice(-3)){
    const child=el.children[i];if(child)uiCardMotion(child,[{opacity:.78,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:120,easing:'ease-out'});
  }
}
function wireReportButtons(el,messageId=null,channel=null){
  el.querySelectorAll('.cbReport[data-ruid]').forEach(n=>n.onclick=async()=>{
    const owner=FB.user?.uid,reportedName=n.dataset.rname||'اللاعب',maxLength=200;
    const reason=await window.MajlisUI.ask('الإبلاغ عن رسالة','تُرسل رسالة '+reportedName+' إلى المشرفين لمراجعتها.','إرسال البلاغ',{maxLength});
    if(reason===null||!owner||owner!==FB.user?.uid)return;
    if(reason.length>maxLength){toast2('الحد الأقصى لسبب البلاغ '+maxLength+' حرف.');return;}
    const ok=await WBMsg.sendReport('message',{reportedUid:n.dataset.ruid,reportedName,messageText:n.dataset.rtext,messageId,channel,reason});
    if(owner!==FB.user?.uid)return;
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
function chatBubble(mine, name, text, ts, uid, ava, isPublic=false){
  const clickable=!mine&&!!uid;
  const avatar=!mine?`<${clickable?'button':'span'} class="uiChatAvatar${clickable?' cbAva':''}"${clickable?' type="button" data-puid="'+esc(uid)+'" aria-label="ملف '+esc(name)+'"':''}><span>${avatarHTML(ava||'🎭',34)}</span></${clickable?'button':'span'}>`:'';
  const report=!mine&&uid?`<button type="button" class="cbReport" data-ruid="${esc(uid)}" data-rname="${esc(name)}" data-rtext="${esc(text)}" aria-label="الإبلاغ عن رسالة ${esc(name)}" title="الإبلاغ عن الرسالة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4m0 0c4-3 8 3 12 0v10c-4 3-8-3-12 0"/></svg></button>`:'';
  return `<div class="uiChatMessage${mine?' uiChatMessageMine':''}${isPublic?' uiChatMessagePublic':''}">
    ${avatar}<div class="uiMessageText${mine?' uiMine':''}">
      <div class="uiChatMessageHead"><span class="uiChatIdentity">${globalThis.MjFame?.html(mine?FB.user?.uid:uid)||""}<span>${mine?'أنت':esc(name||'لاعب')}</span></span><time class="uiChatTime">${timeAr(ts)}</time>${report}</div>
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
  if(Number.isInteger(settings.basras)&&settings.basras>=5&&settings.basras<=32)facts.push('<span><i aria-hidden="true">▱</i><bdi>'+settings.basras+'</bdi> '+(settings.basras<=10?'رزم':'رزمة')+'</span>');
  if(Number.isInteger(settings.jokers)&&settings.jokers>=0&&settings.jokers<=100)facts.push('<span><img src="court_JOKER_v352.png?v=1cd70841c0e1" alt=""><bdi>'+settings.jokers+'</bdi> جوكر</span>');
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
  if(admission&&participationId&&participationId===admission.participationId&&typeof msg.friendlyMatchId==='string'){
    admission.matchId=msg.friendlyMatchId;
    if(msg.view?.viewerStatus==='waiting'&&uiSpectatorJoinPending()&&ONL.spectatorJoin.sent)
      admission.waitingUntil=ONL.spectatorJoin.until;
  }
  ONL.friendlyMatchId=admission?.matchId||(typeof msg.friendlyMatchId==='string'?msg.friendlyMatchId:null);
  ONL.friendlyParticipationId=admission?.participationId||participationId;
  // Creation has no entry quote. Bind the server's zero-fee visit before the host
  // leaves for WhatsApp, even if Start has never been tapped.
  const policy=ONL.friendlyEconomy;
  if(!admission&&policy?.freeParticipation===true&&policy.creatorFee===0&&policy.entryFee===0&&policy.winGold===0&&
     msg.status==='lobby'&&msg.you&&msg.lobby?.creator===msg.you&&participationId&&msg.friendlyMatchId&&
     ONL.active&&!ONL.spectateOnly&&ONL.room&&FB.user?.uid&&msg.uids?.[msg.you]===FB.user.uid){
    ONL.friendlyEconomyVersion=policy.version;
  }
}
function uiSpectatorJoinPending(){
  const pending=ONL.spectatorJoin;
  return !!(pending&&pending.room===ONL.room&&pending.generation===ONL.generation&&pending.uid===FB.user?.uid&&ONL.active&&ONL.spectateOnly);
}
function uiFinishSpectatorJoin(message,{cancel=true,interrupted=false}={}){
  const pending=ONL.spectatorJoin;if(!pending)return;
  const current=uiSpectatorJoinPending();
  // A confirmed waiting visit retains its original timeout across a transport
  // interruption. A request still awaiting consent cannot use this path.
  if(interrupted&&current&&pending.sent&&!oWatchOnJoin())return;
  clearTimeout(pending.timer);ONL.spectatorJoin=null;
  if(!current)return;
  ONL.friendlyJoinIntent=null;
  // Cancel the server's waiting intent without leaving or reconnecting the table.
  if(cancel&&ONL.spectatorAdmission)ONL.spectatorAdmission.waitingUntil=0;
  if(cancel&&!ONL.pausedVisit&&pending.sent&&pending.payload&&(ONL.transport==='poll'||ONL.ws?.readyState===1))oSend({...pending.payload,spectate:true});
  uiRenderSpectatorJoin(ONL.view,false);window.MajabeedFriendlyLobby?.render();
  if(message)oToast(message);
}
async function uiRequestSpectatorSeat(approval){
  if(uiSpectatorJoinPending()||!uiSpectatorCanJoin()||approval.room!==ONL.room||approval.uid!==FB.user?.uid)return false;
  const pending={room:ONL.room,uid:FB.user.uid,generation:ONL.generation,sent:false,payload:null,timer:null};
  pending.until=Date.now()+20000;
  ONL.spectatorJoin=pending;uiRenderSpectatorJoin(ONL.view,false);window.MajabeedFriendlyLobby?.render();
  const current=()=>ONL.spectatorJoin===pending&&uiSpectatorJoinPending();
  pending.timer=setTimeout(()=>{if(current())uiFinishSpectatorJoin('لم يتأكد المقعد بعد؛ يمكنك متابعة المشاهدة والمحاولة مجددًا');},20000);
  try{
    const payload=await withIdToken({type:'join',duelProtocol:1,rankedProtocol:1,tableView:'classic',features:{sessionReturn:1,connectionQuality:1,freeFriendly:1,bidPass:1,bidPassSolo:1,khatfaStore:1,reactionVersion:2},sessionToken:ONL.sessionToken,playerId:ONL.pid,name:(localStorage.getItem('wb-name')||$('#nameIn').value||$('#lobbyName')?.value||'').trim(),avatar:myAvatar(),spectate:false,friendlyEconomyVersion:approval.version||undefined,friendlyParticipationId:approval.participationId||undefined});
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
  if(ONL.stateReady===false)return false;
  const duel=window.UIFriendlyDuel?.room?.(ONL.room)||ONL.lobby?.tableFormat==='duel';
  if(duel&&ONL.status!=='lobby')return false;
  if(ONL.status==='lobby')return !!(ONL.active&&ONL.spectateOnly&&FB.user&&ONL.lobby?.creator&&!ONL.cup&&!ONL.league&&!ONL.tournament&&!ONL.lobby?.tier?.fee&&!ONL.room?.startsWith('pub-')&&!ONL.seats?.includes(ONL.you)&&ONL.seats?.length<(duel?2:4));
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
  if(window.UIFriendlyDuel?.room?.(ONL.room))return uiRequestSpectatorSeat({room:ONL.room,uid:FB.user.uid});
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
function joinRoomFromChat(room, expectSeat, fromFriend=false){
  if(!room)return;
  const params=new URLSearchParams(location.search);
  params.set('room',room);
  if(expectSeat===false)params.set('spectate','1'); else params.delete('spectate'); // NEW CODE — زر "شاهد": نفس آلية spectate الموحّدة (راجع joinActiveSession)، يمنع drop-in كليًا بالسيرفر
  history.replaceState(null,'',location.pathname+'?'+params.toString());
  ONL.pendingTier=null; ONL.pendingMode=null;
  ONL.viaInviteJoin=(expectSeat!==false); // نتحقق بعد الاتصال إن كانت الدعوة لسه صالحة (لوبي) أو انتهت (بدأت/خلصت وما فيه مقعد) — إلا لو دخل قاصدًا المشاهدة
  ONL.friendWatchHint=fromFriend&&expectSeat===false?room:null;
  try{enterOnline();}finally{ONL.friendWatchHint=null;}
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
window.addEventListener('online',()=>{if(uiCostChatVisible()&&!document.hidden)uiResumeFeed();});
$('#chList').addEventListener('scroll',()=>uiMarkSeen(UI_CHAT_STATE.feed),{passive:true});
function openChat(){
  CHAT_MODE='public'; CHAT_DM=null;
  $('#chTitle').textContent='الدردشة';
  $('#chTabs').style.display='flex';
  $('#chClearBtn').classList.add('hidden'); // NEW CODE — المسح خاص بمحادثة فردية مفتوحة فقط
  setChatTab('public');
  show('chat'); mountNav('chat','chat');
}
function setChatTab(mode){
  uiChatReset();
  CHAT_MODE=mode; CHAT_DM=null;
  $('#chat').dataset.chatMode=mode;
  $('#chClearBtn').classList.add('hidden');
  $('#chList').classList.toggle('uiChatContacts',mode==='friends');
  if(typeof uiNoticesRender==='function'){uiNoticesRender();if(mode==='public')uiNoticesLoad();}
  document.querySelectorAll('.chTab').forEach(t=>{const on=t.dataset.ct===mode;t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));
    t.style.background=on?'linear-gradient(#e2925c,#d67f48)':'transparent'; t.style.color=on?'#fff7ef':'#b9caa2';});
  WBMsg.stopPrivate();
  const el=$('#chList'); el.innerHTML='';
  $('#chInput').style.display = (mode==='public')?'flex':'none';
  if(mode==='public'){
    $('#chMsg').placeholder='اكتب للجميع..';
    uiOpenFeed('<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">كن أول من يكتب في المجلس العام 👋</div>');
  }else if(mode==='friends'){
    uiRenderInbox(uiChatIndex());
    el.scrollTop=0;
    ensureFB().then(ok=>{if(ok&&CHAT_MODE==='friends')uiSyncThreads();});
  }
}
// Observe at most the current 20 contacts, only while the chat screen is visible.
// The list and the two badges share the same summaries, including local writes.
function uiChatIndex(){
  const owner=FB.user?.uid;
  if(UI_COST.chatIndex?.owner!==owner){
    uiStopThreads();
    UI_COST.chatIndex={owner,items:new Map(),read:new Map(),watches:new Map(),outbox:new Map(),drafts:new Map(),badge:null,epoch:0};
  }
  return UI_COST.chatIndex;
}
function uiStopThreads(){
  const index=UI_COST.chatIndex;if(!index)return;
  index.epoch++;cancelAnimationFrame(index.frame);index.frame=0;
  for(const watch of index.watches.values())watch.stop?.();
  index.watches.clear();
}
function uiChatPeers(){
  const all=FR.list().filter(f=>f.uid);
  if(UI_COST.chatOffset>=all.length)UI_COST.chatOffset=Math.max(0,Math.ceil(all.length/20)-1)*20;
  return {all,page:all.slice(UI_COST.chatOffset,UI_COST.chatOffset+20)};
}
function uiReadKey(index,uid){return 'mj-dmread:'+JSON.stringify([index.owner,uid]);}
function uiReadTime(index,uid){
  if(!index.read.has(uid)){
    let value=0;
    try{value=Number(localStorage.getItem(uiReadKey(index,uid))||0);}catch(_){}
    index.read.set(uid,Number.isFinite(value)?value:0);
  }
  return index.read.get(uid);
}
function uiMessageReadKey(index,uid){return uiReadKey(index,uid)+':message';}
function uiThreadMarker(d){
  if(d?.lastMessageId)return 'id:'+d.lastMessageId;
  // Legacy summaries have no document ID. Do not store chat text on the phone.
  let tag=0;
  for(const ch of d?.last||'')tag=(Math.imul(tag,31)+ch.codePointAt(0))>>>0;
  return 'old:'+d?.lastTs+':'+tag;
}
function uiUnread(index,uid){
  const d=index.items.get(uid);
  if(!d||d.lastFrom!==uid||!d.lastTs)return false;
  let marker;
  try{marker=localStorage.getItem(uiMessageReadKey(index,uid));}catch(_){}
  if(marker||d.lastMessageId)return marker!==uiThreadMarker(d);
  return d.lastTs>uiReadTime(index,uid);
}
function uiPaintCount(index){
  if(index!==UI_COST.chatIndex||index.owner!==FB.user?.uid)return;
  const n=uiChatPeers().all.filter(f=>uiUnread(index,f.uid)).length;
  if(index.badge!==n){index.badge=n;setDmBadgeCount(n);}
  window.MajabeedQuickFriends?.paintUnread?.(index);
}
function uiMarkSeen(feed){
  if(!uiChatCurrent(feed)||!feed.peer||!feed.loaded||!chatListNearBottom($('#chList')))return;
  const index=uiChatIndex(),uid=feed.peer;
  const row=index.items.get(uid);
  if(!row||row.lastFrom!==uid)return;
  const seen=feed.messages.some(m=>m.from===uid&&(row.lastMessageId?
    m.documentId===row.lastMessageId:
    window.MajabeedContentFilter.preview(m.text||'',60)===row.last&&
      (Number(m.ts)===row.lastTs||m===feed.messages.at(-1)&&Number(m.ts)<row.lastTs)));
  if(!seen||!uiUnread(index,uid))return;
  const ts=Math.max(row.lastTs,uiReadTime(index,uid));
  index.read.set(uid,ts);
  try{
    localStorage.setItem(uiReadKey(index,uid),String(ts));
    localStorage.setItem(uiMessageReadKey(index,uid),uiThreadMarker(row));
  }catch(_){}
  uiPaintCount(index);
}
function uiSetThread(index,uid,data,allowClear=false){
  if(index!==UI_COST.chatIndex||index.owner!==FB.user?.uid)return;
  const linked=data?.lastMessageId&&data.stampTs===data.lastTs&&data.stampFrom===data.lastFrom&&data.stampText===data.last;
  const row={lastTs:Number(data?.lastTs)||0,lastFrom:data?.lastFrom||null,
    lastMessageId:linked?data.lastMessageId:null,
    orderTs:(linked&&data.committedAt?.toMillis?.())||Number(data?.lastTs)||0,
    last:window.MajabeedContentFilter.preview(data?.last||'',60)};
  const old=index.items.get(uid);
  if(!allowClear&&old&&(row.lastTs<old.lastTs||old.lastMessageId&&old.lastMessageId===row.lastMessageId))return;
  if(old&&old.last===row.last&&old.lastFrom===row.lastFrom&&old.lastTs===row.lastTs&&
     old.lastMessageId===row.lastMessageId&&old.orderTs===row.orderTs)return;
  index.items.set(uid,row);
  const feed=UI_CHAT_STATE.feed;
  if(feed?.peer===uid)uiMarkSeen(feed);
  uiScheduleInbox(index);
}
function uiScheduleInbox(index){
  if(index.frame)return;
  index.frame=requestAnimationFrame(()=>{
    index.frame=0;
    if(UI_COST.chatIndex!==index||FB.user?.uid!==index.owner)return;
    uiPaintCount(index);
    if(uiCostChatVisible()&&CHAT_MODE==='friends')uiRenderInbox(index);
  });
}
function uiSyncThreads(){
  if(!uiCostChatVisible()||!FB.ready||!FB.user||document.hidden)return;
  const index=uiChatIndex(),uids=new Set(uiChatPeers().page.map(f=>f.uid));
  for(const [uid,w] of index.watches)if(!uids.has(uid)){w.stop?.();index.watches.delete(uid);}
  for(const uid of uids){
    if(index.watches.has(uid))continue;
    const watch={},path='dms/'+WBMsg.dmId(index.owner,uid);
    index.watches.set(uid,watch);
    const active=()=>index.watches.get(uid)===watch&&UI_COST.chatIndex===index&&uiCostChatVisible()&&!document.hidden&&FB.user?.uid===index.owner;
    const error=()=>{if(active()){index.watches.delete(uid);uiScheduleInbox(index);}};
    try{
      watch.stop=FB.db.doc(path).onSnapshot(doc=>{
        if(!active()||doc.metadata?.fromCache&&index.items.has(uid)&&!doc.metadata?.hasPendingWrites)return;
        UI_COST.docs.delete(index.owner+':'+path);
        uiSetThread(index,uid,doc.exists?doc.data():null,true);
      },error);
    }catch(_){error();}
  }
  uiPaintCount(index);
  if(CHAT_MODE==='friends')uiRenderInbox(index);
}
const UI_DM_CLEAR_LIMIT=499;
async function uiConfirmClearDM(uid,name,current){
  const index=uiChatIndex(),owner=FB.user?.uid;
  const pending=index.clearing??=new Set();
  if(!uid||!owner||pending.has(uid))return;
  const live=()=>owner===FB.user?.uid&&UI_COST.chatIndex===index&&current();
  pending.add(uid);
  try{
    const confirm=await window.MajlisUI.ask('حذف رسائل المحادثة مع '+(name||'اللاعب')+'؟',
      'ستُحذف أحدث '+UI_DM_CLEAR_LIMIT+' رسالة كحد أقصى من محادثتكما لدى الطرفين. لا يمكن استعادتها.','حذف الرسائل');
    if(!confirm||!live())return;
    const result=await WBMsg.clearDM(uid);
    if(!live())return;
    toast2(!result?'تعذّر حذف الرسائل':result.older?'تم حذف أحدث '+result.deleted+' رسالة. بقيت رسائل أقدم.':
      result.deleted?'تم حذف الرسائل لدى الطرفين':'لا توجد رسائل لحذفها');
  }finally{pending.delete(uid);}
}
function uiRenderInbox(index){
  const el=$('#chList'),{all,page}=uiChatPeers();
  if(!page.length){
    el.innerHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">أضف أصدقاءك أولاً — ثم تقدر تراسلهم هنا</div>';
    return;
  }
  const rows=page.map(f=>{
    const d=index.items.get(f.uid);
    return {f,last:d?.last||'اضغط للمحادثة',lastTs:d?.orderTs||d?.lastTs||0,unread:uiUnread(index,f.uid)};
  }).sort((a,b)=>b.lastTs-a.lastTs);
  const current=new Map([...el.querySelectorAll('.chRow')].map(n=>[n.dataset.peer,n]));
  let pos=0;
  for(const {f,last,lastTs,unread} of rows){
    const sig=JSON.stringify([f.name,f.ava,last,lastTs,unread]);
    let row=current.get(f.uid);
    if(!row||row._sig!==sig){
      const previous=row;
      row=document.createElement('div');row.dataset.peer=f.uid;row._sig=sig;
        row.className='chRow'+(unread?' uiUnreadConversation':'');
        row.innerHTML=`<button type="button" class="uiChatOpen" aria-label="محادثة ${esc(f.name)}"><span class="cAva" style="overflow:hidden">${avatarHTML(f.ava||'🎭',46)}</span>
          <span class="cBody"><span class="dmIdentity"><b class="cNm">${esc(f.name)}</b></span><span class="cMsg" dir="auto">${esc(last)}</span></span>
          <span class="cSide"><div class="cTime">${lastTs?timeAr(lastTs):''}</div>${unread?'<span class="uiUnreadLabel">جديدة</span>':''}</span>
          </button><button type="button" class="cDelBtn dmClear" aria-label="مسح محادثة ${esc(f.name)}" title="مسح رسائل المحادثة">${$("#chClearBtn").innerHTML}</button>`;
        row.querySelector('.cDelBtn').onclick=async(ev)=>{
          ev.stopPropagation();
          await uiConfirmClearDM(f.uid,f.name,()=>CHAT_MODE==='friends'&&uiCostChatVisible());
        };
        row.querySelector('.uiChatOpen').onclick=()=>openDM(f.pid, f.name, f.uid, f.ava);
      if(previous)previous.replaceWith(row);
    }
    if(row!==el.children[pos])el.insertBefore(row,el.children[pos]||null);
    pos++;
  }
  while(el.children.length>pos)el.lastElementChild.remove();
  uiCostChatPages(el,all.length);
}
async function updateDmBadge(){
  if(!FB.user||!FB.ready||document.hidden)return;
  if(uiCostChatVisible()){uiSyncThreads();return;}
  const {page}=uiChatPeers(),index=uiChatIndex();
  uiPaintCount(index);
  if(!page.length||Date.now()-UI_COST.badgeAt<60000)return;
  UI_COST.badgeAt=Date.now();
  const epoch=index.epoch;
  await Promise.all(page.map(async f=>{
    const before=index.items.get(f.uid);
    try{
      const doc=await uiCostDoc('dms/'+WBMsg.dmId(index.owner,f.uid));
      if(epoch===index.epoch&&!index.watches.has(f.uid)&&index.items.get(f.uid)===before)
        uiSetThread(index,f.uid,doc.exists?doc.data():null,true);
    }catch(_){}
  }));
}
function setDmBadgeCount(n){
  if(typeof uiNavSetBadge==='function')uiNavSetBadge('chat',n);
  document.querySelectorAll('.chTab[data-ct="friends"] .dmBadge').forEach(b=>b.remove());
  if(n<=0)return;
  document.querySelectorAll('.chTab[data-ct="friends"]').forEach(t=>{
    t.style.position='relative';
    t.insertAdjacentHTML('beforeend',`<span class="dmBadge" title="محادثات غير مقروءة ضمن القائمة المحمّلة" style="position:absolute;top:2px;left:6px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#e0473a;color:#fff;font-size:10px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #16281c">${n>9?'9+':n}</span>`);
  });
}
function openDM(pid, name, uid, ava){
  if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;}
  if(!uid){ toast2('هذا الصديق يحتاج تحديث — العبوا جولة معاً أو أضفه من البحث'); return; }
  uiChatReset();
  CHAT_MODE='dm'; CHAT_DM={uid,name,ava}; $('#chat').dataset.chatMode='dm';
  $('#chList').classList.remove('uiChatContacts');
  if(typeof uiNoticesRender==='function')uiNoticesRender();
  const owner=FB.user?.uid;
  $('#chTitle').innerHTML='<span class="dmPeerAvatar" aria-hidden="true">'+avatarHTML(ava||'🎭',32)+'</span><span class="dmPeerName">'+esc(name)+'</span>';
  $('#chTabs').style.display='none';
  $('#chInput').style.display='flex';
  $('#chMsg').placeholder='اكتب رسالة…';
  const el=$('#chList'); el.innerHTML='<div style="text-align:center;color:var(--mut);font-size:12px;padding:16px">جارٍ التحميل...</div>';
  const emptyHTML='<div style="text-align:center;color:var(--mut);font-weight:700;font-size:13px;padding:30px 14px">ابدأ المحادثة مع '+esc(name)+'</div>'; // NEW CODE — استخرجناها لمتغيّر عشان نعيد استخدامها فور المسح
  // NEW CODE — زر مسح المحادثة: يظهر بوضع DM فقط، يستخدم WBMsg.clearDM الموجودة أصلاً (نفس آلية قائمة الأصدقاء)
  $('#chClearBtn').classList.remove('hidden');
  $('#chClearBtn').onclick=()=>uiConfirmClearDM(uid,name,()=>CHAT_MODE==='dm'&&CHAT_DM?.uid===uid&&owner===FB.user?.uid&&uiCostChatVisible());
  uiOpenFeed(emptyHTML);
}
$('#chBack').onclick=()=>{
  if(CHAT_MODE==='dm'){ WBMsg.stopPrivate(); setChatTab('friends'); $('#chTabs').style.display='flex'; $('#chTitle').textContent='الدردشة'; }
  else { WBMsg.stopPrivate(); if(WBMsg.pubUnsub){WBMsg.pubUnsub();WBMsg.pubUnsub=null;} goHome(); }
};
document.querySelectorAll('.chTab').forEach(t=>t.onclick=()=>setChatTab(t.dataset.ct));
function sendChatMsg(){
  const input=$('#chMsg'),v=input.value.trim();
  if(!v)return;
  const sent=CHAT_MODE==='public'?WBMsg.sendPublic(v):CHAT_MODE==='dm'&&CHAT_DM&&WBMsg.sendPrivate(CHAT_DM.uid,CHAT_DM.name,v);
  if(sent){input.value='';input.dispatchEvent(new Event('input'));}
}
$('#chSend').onclick=sendChatMsg;
$('#chMsg').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();sendChatMsg();}
});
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
    const sent=sentReqsSet();
    for(const f of list)if(sent.has(f.uid))markReqSent(f.uid,FB.user.uid,false);
    if(!document.querySelector('#friends')?.classList.contains('hidden'))renderFriends();
    if(uiCostChatVisible())uiSyncThreads();
    else if(!document.getElementById('home')?.classList.contains('hidden'))updateDmBadge();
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
const INB={ws:null,seen:new Set(),owner:null,retry:null,delay:4000,epoch:0};
function inbStop(reset=false){
  ++INB.epoch;
  clearTimeout(INB.retry);INB.retry=null;
  const socket=INB.ws;INB.ws=null;
  if(socket){
    socket.onmessage=socket.onopen=socket.onclose=socket.onerror=null;
    try{socket.close()}catch(_){}
  }
  if(reset){INB.seen.clear();INB.owner=null;INB.delay=4000;}
}
function inbHome(){return !document.hidden&&document.getElementById('home')?.classList.contains('hidden')===false}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)inbStop();
  else if(inbHome())inbListen();
});
function inbUrl(room){ return (onSrvHost()?((location.protocol==='https:'?'wss://':'ws://')+location.host+location.pathname.replace(/\/+$/,'')):('wss://'+GAME_SRV))+'/ws/'+room; }
function inbListen(){
  const pid=localStorage.getItem('wb-player-id'),uid=FB.user?.uid||null;
  const owner=JSON.stringify([uid,pid]);
  if(INB.owner!==owner){inbStop(true);INB.owner=owner;}
  if(!pid||!inbHome())return;
  if(INB.ws&&INB.ws.readyState<=1||INB.retry!==null)return;
  inbStop();
  const epoch=INB.epoch;
  const valid=()=>epoch===INB.epoch&&INB.owner===owner&&uid===(FB.user?.uid||null)&&pid===localStorage.getItem('wb-player-id');
  let ws;
  const retry=()=>{
    if(!valid()||document.hidden||INB.retry!==null)return;
    INB.retry=setTimeout(()=>{
      if(!valid())return;
      INB.retry=null;
      if(inbHome())inbListen();
    },INB.delay);
    INB.delay=Math.min(60000,INB.delay*2);
  };
  try{ws=new WebSocket(inbUrl('inb-'+pid));}catch(_){retry();return;}
  INB.ws=ws;
  const active=()=>valid()&&INB.ws===ws&&!document.hidden;
  ws.onopen=()=>{
    if(!active())return;
    try{ws.send(JSON.stringify({type:'join',playerId:pid}));}catch(_){try{ws.close()}catch(_){}}
  };
  ws.onclose=()=>{
    if(!valid()||INB.ws!==ws)return;
    INB.ws=null;retry();
  };
  ws.onmessage=e=>{
    if(!active())return;
    INB.delay=4000;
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
}
let INV=null, INV_TIMER=null;
const inviteSeal=$('#homeInviteSeal');
function hideIncomingInvite(){
  clearInterval(INV_TIMER);
  INV_TIMER=null;
  INV=null;
  $('#inviteBar').classList.add('hidden');
  if(inviteSeal.open)inviteSeal.close?.();inviteSeal.removeAttribute('open');
}
function uiInviteKey(d){return JSON.stringify([d.fromUid,d.room,d.ts,d.inviteId||'']);}
function uiInviteInbox(){
  const owner=FB.user?.uid;
  if(!UI_COST.invites||UI_COST.invites.owner!==owner)
    UI_COST.invites={owner,queue:[],expires:new Map(),answered:new Set(),joining:false};
  return UI_COST.invites;
}
function uiInviteRouteAllowed(){
  return !['game','waqf','onl','setup','match','results','tiers','login','signup','welcome','gcomplete'].includes(UI_COST.route)
    &&!ONL.active&&!(typeof MATCH!=='undefined'&&MATCH.on);
}
function uiInviteAvailable(){
  const b=window.MajabeedBaloot?.state,classes=document.documentElement?.classList;
  return !document.hidden&&uiInviteRouteAllowed()&&!window.MajabeedAdSafety?.presenting&&!window.MajabeedEntryGate?.busy&&
    !b?.room&&!b?.queue&&!b?.loading&&!classes?.contains('mjRankedLocked')&&!classes?.contains('mcPageLocked')&&
    !Array.from(document.querySelectorAll?.('dialog[open]')||[]).some(d=>d!==inviteSeal);
}
function uiNextInvite(){
  clearTimeout(UI_COST.inviteRetry);UI_COST.inviteRetry=null;
  const state=uiInviteInbox();
  if(state.joining&&state.acceptUntil<=Date.now()){
    clearTimeout(state.acceptTimer);state.acceptAttempt=null;state.joining=false;
  }
  if(INV||state.joining||document.hidden||!state.owner)return;
  if(state.follow&&(state.follow.visit!==ONL.generation||state.follow.expiresAt<=Date.now())){
    if(state.follow.visit===ONL.generation&&!ONL.active)toast2('انتهت مهلة الدخول، اطلب دعوة جديدة','info');
    state.follow=null;
  }
  if(!uiInviteAvailable()){
    if(uiInviteRouteAllowed()&&(state.follow||state.queue.some(i=>i.expiresAt>Date.now())))UI_COST.inviteRetry=setTimeout(uiNextInvite,500);
    return;
  }
  if(state.follow){
    const follow=state.follow;state.follow=null;
    presentIncomingInvite(follow,follow.sender,follow.photo);return;
  }
  while(state.queue.length){
    const invite=state.queue.shift();
    if(state.answered.has(invite.key)||invite.expiresAt<=Date.now())continue;
    presentIncomingInvite(invite,invite.sender,invite.photo);
    break;
  }
}
async function respondToInvite(accept){
  const invite=INV;
  if(!invite)return;
  const visit=ONL.generation,route=UI_COST.routeVisit,background=UI_COST.backgroundVisit;
  if(invite.follow&&invite.visit!==visit){hideIncomingInvite();uiNextInvite();return;}
  if(accept&&!uiInviteAvailable()){hideIncomingInvite();if(invite.follow)uiInviteInbox().follow=invite;else if(invite.key)uiInviteInbox().queue.unshift(invite);uiNextInvite();return;}
  const accepted=accept&&(!invite.expiresAt||Date.now()<invite.expiresAt);
  const state=uiInviteInbox();
  hideIncomingInvite();
  if(invite.fromUid&&!invite.follow){
    state.answered.add(invite.key);
    const attempt=accepted?{}:null;
    if(accepted){
      state.joining=true;state.acceptAttempt=attempt;state.acceptUntil=invite.expiresAt||Date.now()+20000;
      state.acceptTimer=setTimeout(()=>{
        if(state!==UI_COST.invites||state.acceptAttempt!==attempt)return;
        state.joining=false;state.acceptAttempt=null;
        if(state.owner===FB.user?.uid&&!document.hidden&&!ONL.active)toast2('انتهت مهلة تأكيد الدعوة','info');
        uiNextInvite();
      },Math.max(1,state.acceptUntil-Date.now()));
    }else uiNextInvite();
    let replied=false;
    try{replied=await WBMsg.replyInvite(invite,accepted);}
    catch(_){
      if(state===UI_COST.invites&&(!accepted||state.acceptAttempt===attempt)&&Date.now()<invite.expiresAt){
        state.answered.delete(invite.key);
        state.queue.push(invite);
        toast2('تعذّر حفظ الرد. حاول مرة أخرى.','warning');
      }
    }
    if(state!==UI_COST.invites||state.owner!==FB.user?.uid)return;
    if(accepted){
      if(state.acceptAttempt!==attempt)return;
      clearTimeout(state.acceptTimer);state.acceptAttempt=null;state.joining=false;
    }
    if(accepted&&Date.now()>=invite.expiresAt){toast2('انتهت مهلة الدعوة','info');uiNextInvite();return;}
    if(!replied){
      if(accepted&&state.answered.has(invite.key))toast2('تغيّرت الدعوة أو انتهت','info');
      uiNextInvite();return;
    }
  }
  if(!accepted||ONL.active||ONL.generation!==visit){uiNextInvite();return;}
  if(invite.fromUid&&(!uiInviteAvailable()||route!==UI_COST.routeVisit||background!==UI_COST.backgroundVisit)){
    // A commit may arrive during a call. Return a choice, never jump into a table on resume.
    state.follow={...invite,visit,follow:true,tutorial:false};
    uiNextInvite();return;
  }
  const params=new URLSearchParams();
  params.set('room',invite.room);
  history.replaceState(null,'',location.pathname+'?'+params.toString());
  ONL.pendingTier=null; ONL.pendingMode=null;
  if(enterOnline()===false){
    if(invite.fromUid&&ONL.generation===visit&&!ONL.active&&Date.now()<invite.expiresAt){
      state.follow={...invite,visit,follow:true,tutorial:false};
      toast2('تعذّر الدخول الآن، حاول مجددًا','warning');uiNextInvite();
    }
  }
}
function updateInviteClock(){
  if(!INV?.expiresAt)return;
  const seconds=Math.ceil((INV.expiresAt-Date.now())/1000);
  if(seconds<=0){respondToInvite(false);return;}
  $('#invYes').textContent=(INV.follow?'متابعة الدخول':'قبول')+' ('+seconds+')';
  $('#sealCountdown').textContent='متبقي '+seconds+' ثانية';
}
function revealInvite(){
  if(!INV||document.hidden||inviteSeal.open||INV.tutorial)return;
  if(INV.expiresAt&&INV.expiresAt<=Date.now()){respondToInvite(false);return;}
  if(!uiInviteAvailable()){
    const item=INV;hideIncomingInvite();
    if(item.follow)uiInviteInbox().follow=item;else if(item.key)uiInviteInbox().queue.unshift(item);uiNextInvite();return;
  }
  if(typeof inviteSeal.showModal==='function')inviteSeal.showModal();
  else inviteSeal.setAttribute('open','');
}
function presentIncomingInvite(invite,sender,photo){
  if(!uiInviteAvailable())return;
  clearInterval(INV_TIMER);
  INV_TIMER=null;
  INV=invite;
  $('#invFrom').textContent=invite.follow?'قبلت دعوة '+sender:sender+' يدعوك للعب';
  $('#sealAccept').textContent=invite.follow?'متابعة الدخول':'دخول الجلسة';
  $('#sealDecline').textContent=invite.follow?'إغلاق':'اعتذار';
  $('#invNo').textContent=invite.follow?'إغلاق':'رفض';
  $('#invYes').textContent='قبول';
  $('#inviteBar').classList.remove('hidden');
  $('#sealExpiry').hidden=!invite.expiresAt;
  $('#sealGreeting').textContent=invite.from||'صديق';
  $('#sealSender').textContent=invite.follow?'قبلت الدعوة. تبي تكمل الدخول؟':'يدعوك للعب مجابيد';
  const picture=$('#sealPhoto');
  picture.textContent=Array.from(invite.from||'م')[0];
  const av=photo||(invite.fromUid&&FR.list().find(x=>x.uid===invite.fromUid)?.ava);
  if(typeof av==='string'&&(/^(https:\/\/|avatars\/)/.test(av)||AV_PRO.some(x=>x.id===av)))picture.innerHTML=avatarHTML(av,76);
  else if(typeof av==='string'&&/\p{Extended_Pictographic}/u.test(av)&&av.length<=10)picture.textContent=av;
  if(invite.expiresAt){updateInviteClock();if(INV)INV_TIMER=setInterval(updateInviteClock,1000);}
  revealInvite();
  try{SFX.bid();}catch(e){}
}
function showFbInvite(d){
  if(!FB.user||!d.fromUid||!d.room||d.mode==='baloot'||d.mode==='sakka'||ONL.active)return;
  const state=uiInviteInbox(),key=uiInviteKey(d);
  if(state.answered.has(key)||INV?.key===key||state.queue.some(item=>item.key===key))return;
  const now=Date.now();
  const expiresAt=state.expires.get(key)??Math.min(now+20000,Number(d.expiresAt)||now+20000);
  state.expires.set(key,expiresAt);
  // Keep a short history for legacy documents that do not carry an expiry.
  for(const [k,t] of state.expires)if(t<now-300000){state.expires.delete(k);state.answered.delete(k);}
  if(expiresAt<=now)return;
  const from=d.fromName||'صديق';
  state.queue.push({owner:state.owner,key,room:d.room,from,fromUid:d.fromUid,mode:d.mode,expiresAt,
    sender:from+(d.fromUser?' @'+d.fromUser:''),photo:d.fromAva||d.fromAvatar||d.ava});
  uiNextInvite();
}
function showInvite(room,from){
  presentIncomingInvite({room,from,fromUid:null},from||'صديق');
}
$('#invYes').onclick=()=>respondToInvite(true);
$('#invNo').onclick=()=>respondToInvite(false);
// Forward acceptance through the original button, including its first-time tutorial gate.
$('#sealAccept').onclick=()=>{if(!INV)return;INV.tutorial=true;inviteSeal.close?.();inviteSeal.removeAttribute('open');$('#invYes').click();};
$('#sealDecline').onclick=()=>respondToInvite(false);
inviteSeal.addEventListener('cancel',event=>{event.preventDefault();respondToInvite(false);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateInviteClock();revealInvite();}});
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
  if(!window.MajabeedFriendlyLobby?.inviteRoom())return;
  if(window.MajabeedFriendPresence)return window.MajabeedFriendPresence.showFriends();
  if(ONL.lobby?.creator!==ONL.you)return;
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
    const room=await window.MajabeedFriendPresence.watchRoom(d,true);
    if(friendGame()!==game||FB.user?.uid!==account||$('#friends').classList.contains('hidden')||ONL.active||MATCH.on)return;
    const activity=window.MajabeedFriendPresence.classify(d);
    if(!room||!activity.fresh||!['playing','table'].includes(activity.key)){toast2('الجلسة غير متاحة للمشاهدة من الأصدقاء');return;}joinRoomFromChat(room,false,true);
  }catch(_){toast2('تعذّر تحديث حالة الصديق');}
}
async function refreshFriendsActiveStatus(fl,force=false){
  const serial=++friendStatusSerial,game=friendGame(),uid=FB.user?.uid,generation=UI_COST.generation;
  const current=()=>serial===friendStatusSerial&&uid===FB.user?.uid&&generation===UI_COST.generation&&game===friendGame();
  let ready=false;
  try{ready=!!uid&&await ensureFB();}catch(_){}
  if(!current())return;
  if(!ready){
    if(force&&!$('#friends').classList.contains('hidden'))$('#frRefreshStatus').textContent='تعذّر تحديث الأصدقاء. تحقق من الاتصال وحاول مجددًا.';
    return;
  }
  const pending=fl.filter(f=>f.uid);let failed=0;
  // Limit concurrent reads even after loading additional pages.
  await Promise.all(Array.from({length:Math.min(6,pending.length)},async()=>{
    while(pending.length&&current()){
      const f=pending.shift(),cached=UI_FRIEND_PROFILES.get(f.uid);
      if(!force&&cached?.owner===uid&&Date.now()-cached.at<30000)continue;
      try{
        const doc=await uiReadPlayerProfile(f.uid);if(!current())return;
        if(!doc.exists){UI_FRIEND_PROFILES.delete(f.uid);continue;}
        if(doc.exists){const d=doc.data();const room=await window.MajabeedFriendPresence?.watchRoom(d);if(!current())return;UI_FRIEND_PROFILES.set(f.uid,{owner:uid,at:Date.now(),activity:window.MajabeedFriendPresence?.classify(d),identity:{name:d.name||f.name,username:d.username||d.username_lc||f.username,ava:d.avatar||f.ava},room:room||null});}
      }catch(_){if(current()){failed++;const cached=UI_FRIEND_PROFILES.get(f.uid);UI_FRIEND_PROFILES.set(f.uid,{owner:uid,at:0,identity:cached?.owner===uid?cached.identity:null,activity:{key:'unknown',label:'الحالة غير متاحة'},room:null});}}
    }
  }));
  if(!current())return;
  if(!current()||$('#friends').classList.contains('hidden'))return;
  for(const old of fl){
    if(!FR.list().some(f=>f.uid===old.uid&&f.pid===old.pid))continue;
    const f=uiFriendIdentity(old),room=UI_FRIEND_PROFILES.get(f.uid)?.room;
    const row=document.querySelector('.frRow[data-fpid="'+CSS.escape(f.pid)+'"]');
    if(row){
      const open=!!row.querySelector?.('details[open]');
      const markup=frRow(f,room,game);
      row.outerHTML=open?markup.replace('<details>','<details open>'):markup;
    }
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
  const identity='<'+(f.uid?'button type="button"':'div')+' class="frIdentity"'+profile+'><span class="fAva">'+avatarHTML(ava,48)+'</span><span class="fBody"><span class="fNm">'+(globalThis.MjFame?.html(f.uid)||'')+name+'</span>'+(f.username?'<bdi class="frHandle">@'+esc(f.username)+'</bdi>':'')+activity+'</span>'+'</'+(f.uid?'button':'div')+'>';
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
  else if(b.hasAttribute('data-dm')){const friend=FR.list().find(f=>f.uid===b.dataset.uid);if(!friend)return;openChat();openDM(friend.pid,friend.name,friend.uid,friend.ava);}
});
let FB_FREQS=[];   // طلبات الصداقة الواردة عبر Firebase
function renderFriends(){
  const body=$('#frBody');body.innerHTML='';
  const reqs=FB_FREQS, fl=FR.list();
  $('#frRefreshStatus').textContent='';
  if(reqs.length){
    for(const r of reqs)body.insertAdjacentHTML('beforeend',
      `<div class="frRow req" data-friend-search="${esc([r.fromName,r.fromUser].filter(Boolean).join(' '))}">
       <button type="button" class="frIdentity" data-friend-profile="${esc(r.fromUid)}" aria-label="فتح ملف ${esc(r.fromName||'اللاعب')}">
        <span class="fAva">${avatarHTML(r.fromAva||'🎭',48)}</span>
        <span class="fBody"><span class="fNm">${esc(r.fromName||'لاعب')}</span>${r.fromUser?'<bdi class="frHandle">@'+esc(r.fromUser)+'</bdi>':''}</span>
       </button>
       <div class="frRequestActions">
        <button type="button" class="frBtn acc" data-facc="${esc(r.fromUid)}" data-nm="${esc(r.fromName||'لاعب')}" data-un="${esc(r.fromUser||'')}">قبول</button>
        <button type="button" class="frBtn x" aria-label="رفض طلب الصداقة" data-frej="${esc(r.fromUid)}">رفض</button>
       </div>
      </div>`);
  }
  if(fl.length){
    for(const old of fl){const f=uiFriendIdentity(old),cached=UI_FRIEND_PROFILES.get(f.uid);body.insertAdjacentHTML('beforeend',frRow(f,cached?.owner===FB.user?.uid?cached?.room:null));}
    refreshFriendsActiveStatus(fl);
  }
  uiCostMoreButton(body,'friends');uiCostMoreButton(body,'requests');
  window.MajabeedQuickFriends?.refresh();
  for(const button of body.querySelectorAll('[data-facc],[data-frej]')){
    const uid=button.dataset.facc||button.dataset.frej;
    const pending=UI_COST.friendActions?.get(uid);
    button.disabled=!!pending;
    if(pending)button.closest('.frRow')?.setAttribute('aria-busy','true');
    button.onclick=()=>uiAnswerFriendRequest(uid,!!button.dataset.facc);
  }
}
function uiForgetFriendRequest(uid,request){
  const current=FB_FREQS.find(r=>r.fromUid===uid);
  if(request&&current&&(current.ts!==request.ts||current.requestId!==request.requestId))return;
  const page=UI_COST.pages.requests;
  if(page){
    page.extra=page.extra.filter(d=>d.id!==uid);
    page.first=page.first.filter(d=>d.id!==uid);
    uiCostEmitPage('requests');
  }else{
    FB_FREQS=FB_FREQS.filter(r=>r.fromUid!==uid);
    uiNavSetBadge('friends',FB_FREQS.length);
    if(!$('#friends').classList.contains('hidden'))renderFriends();
  }
}
async function uiAnswerFriendRequest(uid,accept){
  const owner=FB.user?.uid,generation=UI_COST.generation;
  const request=FB_FREQS.find(r=>r.fromUid===uid);
  const actions=UI_COST.friendActions??=new Map();
  if(!owner||!request||actions.has(uid)||UI_COST.deleting.has(owner+':'+uid))return;
  if(navigator.onLine===false){toast2('اتصل بالإنترنت ثم أعد المحاولة','warning');return;}
  const intent={owner,generation};actions.set(uid,intent);
  const current=()=>actions.get(uid)===intent&&FB.user?.uid===owner&&UI_COST.generation===generation;
  const setBusy=busy=>{
    for(const b of document.querySelectorAll('#frBody [data-facc],#frBody [data-frej]')){
      if((b.dataset.facc||b.dataset.frej)!==uid)continue;
      b.disabled=busy;b.closest('.frRow')?.setAttribute('aria-busy',String(busy));
    }
  };
  setBusy(true);
  try{
    if(!await ensureFB())throw Error('offline');
    if(!current())return;
    if(!accept){
      if(!await WBMsg.clearFriendReq(uid,request))throw Error('decline');
      if(current())toast2('رُفض طلب الصداقة','info');
      return;
    }
    if(!current()||!FB_FREQS.some(r=>r.fromUid===uid&&r.requestId===request.requestId&&r.ts===request.ts))return;
    const saved=await WBMsg.addFriendship(uid,request);
    if(!current())return;
    if(!saved)throw Error('accept');
    uiForgetFriendRequest(uid,request);
    toast2('أصبحتما صديقين','success');
  }catch(_){
    if(current())toast2(accept?'تعذّر قبول طلب الصداقة. حاول مجددًا.':'تعذّر رفض طلب الصداقة. حاول مجددًا.','warning');
  }finally{
    if(current())setBusy(false);
    if(actions.get(uid)===intent)actions.delete(uid);
  }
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
    reqs.forEach(r=>{ if(myFriends.some(f=>f.uid===r.fromUid)){ if(!UI_COST.friendActions?.has(r.fromUid))WBMsg.clearFriendReq(r.fromUid,r); auto=true; } });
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
  if(!q){status.textContent='';return;}
  // FIX — بحث بالاسم واسم المستخدم معاً (كان يوزرنيم فقط؛ أي بحث بالاسم كان يُرفض فوراً برسالة خطأ بلا أي محاولة)
  const uname=q.replace(/^@/,'').trim().toLowerCase();
  const nameQ=q.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const wantUsername=/^[a-z0-9_]{3,16}$/.test(uname);
  const wantName=nameQ.length>=2;
  if(!wantUsername&&!wantName){
    status.textContent='اكتب حرفين على الأقل للبحث بالاسم، أو اسم مستخدم صحيح (3-16 حرفاً إنجليزياً/أرقاماً/_)';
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
        identity.innerHTML='<span class="fAva">'+avatarHTML(d.avatar,42)+'</span><span class="fBody"><span class="fNm">'+(globalThis.MjFame?.html(uid)||'')+esc(d.name||'لاعب')+'</span>'+
          (handle?'<bdi class="frHandle">@'+esc(handle)+'</bdi>':'')+rankBadgeHTML(d.rank||0,10)+'</span>';
        applyRankColor(identity.querySelector('.fAva'),d.rank||0);
        identity.onclick=()=>{if(FB.user?.uid===account){AF.pushRecent(q);viewPublicProfile(uid);}};
        const btn=document.createElement('button');
        btn.type='button';btn.className='afAction';
        btn.disabled=already||pending;
        btn.textContent=already?'صديق ✓':pending?'طلب مُرسل ✓':'إضافة';
        if(!already&&pending)uiCheckSentReq(uid,()=>{
          if(!btn.isConnected||FR.list().some(f=>f.uid===uid))return false;
          btn.disabled=false;btn.textContent='إضافة';
        });
        btn.onclick=async()=>{
          if(btn.disabled||FB.user?.uid!==account)return;
          btn.disabled=true;btn.textContent='جارٍ الإرسال…';
          let ok=false;
          ok=await uiConfirmedFriendRequest(uid);
          if(FB.user?.uid!==account)return;
          if(ok){AF.pushRecent(q);btn.textContent='طلب مُرسل ✓';}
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
$('#hGoldBtn').onclick=()=>{SFX.tick();if(uiWalletUnverified()||uiHomeWalletHasPending()){uiHomeWalletResume(true);pullServerStats(0);return;}openShop('gold')};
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
  const _glRaw=MJ_ISOLATED?'':(new URLSearchParams(location.search).get('glogin')||''); // NEW CODE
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
  if(MJ_ISOLATED)GLOGIN='';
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
    if((user?.uid||null)!==(FB.auth.currentUser?.uid||null))return;
    window.MajabeedTrophies?.accountChanged(user?.uid||null);
    if(FB.user?.uid!==user?.uid){window.MajabeedSessionChat?.resetMajabeed?.();uiStopVoices();uiFinishSpectatorJoin('',{cancel:false});}
    window.Mj344?.reset();window.VipClient?.reset();
    FB._resolveAuthReady(user||null); // أول ردّ فعلي من Firebase عن حالة الدخول — أي كود منتظر يتحرر الآن بغضّ النظر عن afterAuth أدناه
    if(user){
      const gp=document.getElementById('gloginPrompt'); if(gp)gp.remove(); // FIX — دخل فعلاً: أزل شاشة الربط تحت شاشة "✓ تم"
      if(GLOGIN){ await gloginFinish(user); return; } // NEW CODE — مسجّل أصلاً بالمتصفح: سلّم الهوية فوراً بلا أي دخول جديد
      if(_appleSignInBusy||_appleHandledUid===user.uid)return; // Apple already owns this profile load.
      if(UI_ACCOUNT.signup&&UI_ACCOUNT.signup===user.email?.toLowerCase())return;
      if(_redirectHandled)return; // already handled directly above — تجنّب التكرار
      await afterAuth(user);
      window.VipClient?.refresh().catch(()=>{});
    }else{
      uiCostReset(null);FB.user=null;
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
    if(!user||!ONL.active||user.uid!==FB.user?.uid||('currentUser' in FB.auth&&FB.auth.currentUser?.uid!==user.uid))return;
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
    const el=document.createElement('div');el.className='card mini';
    el.style.backgroundImage="url('"+['cards/AH.png','court_JOKER_v352.png?v=1cd70841c0e1','cards/10S.png','cards/KD.png','cards/7C.png'][i]+"')";
    el.style.transform=`translateX(${(i-2)*-40}px) rotate(${(i-2)*9}deg)`;
    el.style.transformOrigin='bottom center';
    h.appendChild(el);
  });
})();
