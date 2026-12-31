(() => {
 'use strict';
 const delay=72*60*60*1000, key=uid=>'mj.plus.launch.v1:'+uid;
 let timer, paused=false, clock, pending=false, popup, activeUid='',retry=0,retryUid='',lastFocus;
 const owner=()=>{const user=window.FB?.user??(typeof FB==='object'?FB.user:null);return user&&window.NativeShop?.accountMatches?.(user.uid)?user.uid:''};
 const ios=()=>window.Capacitor?.getPlatform?.()==='ios'&&window.Capacitor?.isNativePlatform?.()===true;
 function eligible(){
  const home=document.getElementById('home');
  return ios()&&!paused&&!document.hidden&&home&&!home.classList.contains('hidden')&&home.getClientRects().length&&
   !document.querySelector('#mjTrend,#nativePurchaseDialog,#homeInviteSeal[open],#uiFriendlyEntry,#inviteBar:not(.hidden):not([hidden])')&&
   ![...document.querySelectorAll('dialog[open],[aria-modal="true"],.gcOverlay,#khatfa-table:not([hidden])')].some(n=>n!==popup&&n.getClientRects().length);
 }
 function dismiss(){
  if(!popup)return;
  const d=popup;popup=null;activeUid='';d.close();d.remove();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
 }
 function later(ms=1600){clearTimeout(timer);timer=setTimeout(check,ms)}
 function show(uid,offer){
  const rows=offer.rows;
  if(!Array.isArray(rows)||rows.length!==3||!rows.every((r,i)=>r.months===[1,3,12][i]&&typeof r.price==='string'&&r.price.trim()))return;
  const d=document.createElement('dialog');d.id='mjLaunchPlus';d.lang='ar';d.dir='rtl';d.setAttribute('aria-labelledby','mjLaunchTitle');
  d.innerHTML='<button class="mlClose" type="button" aria-label="إغلاق العرض">×</button>'+
   '<div class="mlArt"><span>عرض الإطلاق</span><svg aria-hidden="true" viewBox="0 0 130 94"><defs><linearGradient id="mlGold" x2="0" y2="1"><stop stop-color="#fff7bf"/><stop offset=".5" stop-color="#ffcf64"/><stop offset="1" stop-color="#df862c"/></linearGradient></defs><path d="M16 68 6 21l31 20L65 7l28 34 31-20-10 47ZM18 75h94v9H18Z" fill="url(#mlGold)" stroke="#ffe8a5" stroke-width="3" stroke-linejoin="round"/><path d="M59 32h12v10h10v11H71v10H59V53H49V42h10Z" fill="#8a3019"/></svg>'+
   '<h2 id="mjLaunchTitle">مجابيد بلس</h2><p>اختر مدّة اشتراكك</p></div>'+
   '<div class="mlRows"></div><button type="button" class="mlStore">شوف الباقات في المتجر</button><button type="button" class="mlLater">مو الحين</button>';
  const names=['شهر واحد','3 أشهر','سنة كاملة'];
  rows.forEach((r,i)=>{
   const line=document.createElement('div'),title=document.createElement('b'),price=document.createElement('bdi');
   title.textContent=names[i];price.textContent=r.price;price.dir='auto';line.append(title,price);
   if(i>0&&Number.isInteger(r.saving)&&r.saving>0&&r.saving<100){
    const note=document.createElement('small');note.textContent='وفّر '+r.saving+'% مقارنة بالدفع الشهري';line.append(note);
   }
   d.querySelector('.mlRows').append(line);
  });
  d.querySelector('.mlClose').onclick=d.querySelector('.mlLater').onclick=dismiss;
  d.oncancel=e=>{e.preventDefault();dismiss()};
  d.querySelector('.mlStore').onclick=()=>{
   if(d!==popup)return;
   const ok=owner()===uid&&eligible();dismiss();if(ok)window.NativeShop.openVip();
  };
  const prior=localStorage.getItem(key(uid));
  if(prior&&offer.at-Number(prior)<delay)return;
  lastFocus=document.activeElement;document.body.append(d);popup=d;activeUid=uid;
  try{d.showModal();localStorage.setItem(key(uid),String(offer.at));later(delay+1000)}
  catch{dismiss()}
 }
 async function check(){
  let uid='';
  try{
   uid=owner();
   if(popup&&(!eligible()||uid!==activeUid))dismiss();
   if(!uid||popup||pending||!eligible()||typeof NativeShop.launchOptions!=='function')return;
   const prev=Number(localStorage.getItem(key(uid)))||0;
   // Only a fresh server timestamp can authorize an offer. Estimate when to ask again.
   if(prev>0){
    const estimate=window.VipClient?.now?.()??Date.now();
    const wait=prev+delay-estimate;
    if(clock?.uid===uid&&clock.stamp===prev){
     const remaining=prev+delay-clock.server-Math.max(performance.now()-clock.tick,Date.now()-clock.local);
     if(remaining>0&&Math.abs(Date.now()-clock.local-(performance.now()-clock.tick))<30000){
      later(Math.min(delay,remaining)+1000);return
     }
    }else if(wait>6*3600000&&wait<=delay){later(wait-6*3600000+100);return}
   }
   if(retryUid===uid&&Date.now()<retry){later(retry-Date.now()+100);return}
   pending=true;
   try{
    const offer=await NativeShop.launchOptions(uid);
    if(uid!==owner()){later();return}
    if(!offer||!Number.isSafeInteger(offer.at)){retryUid=uid;retry=Date.now()+900000;later(900000);return}
    clock={uid,stamp:prev,server:offer.at,local:Date.now(),tick:performance.now()};
    if(prev&&offer.at-prev<delay){later(Math.min(delay,delay-offer.at+prev)+1000);return}
    if(eligible()&&!window.VipClient?.active?.()){
     show(uid,offer);
     if(popup&&activeUid===uid)clock.stamp=offer.at;
    }
   }finally{pending=false}
  }catch{
   if(!uid||uid!==owner()){later();return}
   retryUid=uid;retry=Date.now()+60000;later(60000)
  }
 }
 let started=false;
 function start(){
  if(started||!ios())return;
  const home=document.getElementById('home');if(!home)return;
  started=true;
  const observe=new MutationObserver(()=>{if(popup&&(!eligible()||activeUid!==owner()))dismiss();later()});
  observe.observe(home,{attributes:true,attributeFilter:['class','hidden']});
  observe.observe(document.body,{childList:true});
  for(const node of document.querySelectorAll('#homeInviteSeal,#inviteBar'))observe.observe(node,{attributes:true,attributeFilter:['open','class','hidden']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)dismiss();else later()});
  document.addEventListener('pause',()=>{paused=true;clearTimeout(timer);dismiss()});
  document.addEventListener('resume',()=>{paused=false;later()});
  window.addEventListener('online',()=>later());
  const track=()=>{if(typeof FB!=='undefined'&&FB.auth?.onAuthStateChanged){FB.auth.onAuthStateChanged(()=>{dismiss();later()})}else if(!document.hidden)setTimeout(track,2500)};
  track();later();
 }
 function boot(){
  start();
  if(!started){
   document.addEventListener('deviceready',start,{once:true});
   document.addEventListener('resume',start,{once:true});
   window.addEventListener('online',start,{once:true});
   setTimeout(start,1200);setTimeout(start,4500)
  }
 }
 if(document.readyState==='complete')boot();else window.addEventListener('load',boot,{once:true})
})();
