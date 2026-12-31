/* Server-owned scene entitlements. The local gift never enters the store protocol. */
window.KhatfaScenes=(()=>{
 'use strict';
 const FREE=7,LEGACY=9,PRICE=1500,WEEK=604800000;
 const gift=Object.freeze({id:0,name:'قديمك نديمك',src:'qadeemak/preview.webp'});
 const cutoff=Date.parse('2026-12-28T00:00:00+03:00');
 const items=Object.freeze([["المجلس","majlis"],["البرّ","camp"],["الونيت","truck"],["البحر الأحمر","coast"],["الفناء الليلي","night"],["الوادي","wadi"],["جدة التاريخية","balad"],["التوقيف","lockup"],["المشب","mashab"],["الكرفان","caravan"],["طلعة بر","kashta"],["سطح الحارة","rooftop"],["المزرعة","farm"],["المركب","dhow"],["الاستراحة","istiraha"],["ورشة الحارة","garage"],["قطار الحجاز","rail"]].map(([name,key],i)=>Object.freeze({name,key,id:i+1,src:'khatfa/assets/'+key+'.webp'})));
 // Lookup only. A shared session illustration never grants access or changes the user's selection.
 const byKey=key=>typeof key==='string'?items.find(x=>x.key===key):undefined;
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=items.length;
 const account=()=>typeof FB!=='undefined'&&FB?.user?.uid||null;
 const baseKey=()=> 'mj.khatfa.freeScene.'+(uid||'guest');
 const base=()=>{try{return localStorage.getItem(baseKey())==='9'?LEGACY:FREE}catch{return FREE}};
 const keepBase=n=>{try{localStorage.setItem(baseKey(),String(n))}catch{}};
 const preference=()=> 'mj.khatfa.qadeemak.v1.'+uid;
 let created=null,eligible=false,usingGift=false;
 function beforeCutoff(value){
   if(typeof value!=='string')return false;
   const ms=Date.parse(value);
   if(!(ms>0&&ms<cutoff))return false;
   // Firebase Auth uses toUTCString(). Also allow explicit-zone ISO timestamps.
   // Reject partial dates and dates silently normalized by Date.parse.
   if(new Date(ms).toUTCString()===value)return true;
   if(!/^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value))return false;
   const day=value.slice(0,10);
   return new Date(day+'T00:00:00Z').toISOString().slice(0,10)===day;
 }
 function notify(){
   window.MJKhatfa?.schedule();
   window.dispatchEvent?.(new Event('mj-qadeemak-change'));
 }
 let uid=null,selected=FREE,owner=null,data=null,rev=0,busy=false,received=0,mono=0,timer,problem='',confirming=null;
 const now=()=>data?data.serverNow+Math.max(0,Date.now()-received,performance.now()-mono):Date.now();
 function close(){confirming=null;document.getElementById('khRentConfirm')?.close()}
 function check(){
   const user=account();
   const stamp=typeof user==='string'&&user.trim()&&FB.user.isAnonymous===false
     ?FB.user.metadata?.creationTime??null:null;
   if(uid===user&&created===stamp)return;
   const wasUsing=usingGift;
   if(uid!==user){
     if(confirming)close();
     uid=user;rev++;busy=false;problem='';data=null;selected=FREE;clearTimeout(timer);
   }
   created=stamp;eligible=beforeCutoff(created);usingGift=false;
   if(eligible){
     try{usingGift=localStorage.getItem(preference())==='1'}catch{}
     if(!confirming)selected=gift.id;
   }else if(selected===gift.id)selected=FREE;
   if(wasUsing!==usingGift)notify();
 }
 function qadeemak(){check();return usingGift}
 function setGift(on){
   if(usingGift===on)return;
   usingGift=on;
   try{if(on)localStorage.setItem(preference(),'1');else localStorage.removeItem(preference())}catch{}
   notify();
 }
 function access(n){
   check();if(n===gift.id)return eligible;if(!valid(n))return false;if(n===FREE||n===LEGACY)return true;
   return !!data&&data.scenes.some(s=>s.id===items[n-1].key&&s.expiresAt>now());
 }
 function current(){
   check();const id=items.find(x=>x.key===data?.selected)?.id;
   return id&&id!==LEGACY&&access(id)?id:base();
 }
 function delay(n){
   if(n===gift.id)return 'هدية دائمة';
   if(n===FREE||n===LEGACY)return 'مجانية دائمًا';
   if(!access(n))return '1500 ذهب · 7 أيام';
   const mins=Math.max(1,Math.ceil((data.scenes.find(s=>s.id===items[n-1].key).expiresAt-now())/60000));
   return 'متبقٍ '+(mins>=1440?Math.floor(mins/1440)+' يوم و'+Math.floor(mins%1440/60)+' ساعة':mins>=60?Math.floor(mins/60)+' ساعة':mins+' دقيقة');
 }
 function update(){
   clearTimeout(timer);render();window.MJKhatfa?.schedule();
   const left=data?.scenes.map(s=>s.expiresAt-now()).filter(x=>x>0)||[];
   if(left.length)timer=setTimeout(update,Math.min(60000,Math.min(...left)+20));
 }
 function requestId(key){
   let id;try{id=localStorage.getItem(key)}catch{}
   if(/^[A-Za-z0-9_-]{16,80}$/.test(id||''))return id;
   id=crypto.randomUUID();try{localStorage.setItem(key,id)}catch{}return id;
 }
 async function transact(action,n){
   if(action==='rent'&&window.uiWaitForWallet?.())return false;
   check();if(busy||!uid||action!=='status'&&!valid(n))return false;
   const user=FB.user,id=uid,gen=++rev,item=items[n-1],isRent=action==='rent',key='mj.khatfa.rent.v1.'+uid+'.'+item?.key;
   const still=()=>id===account()&&rev===gen&&FB.user===user;
   const controller=new AbortController(),abort=setTimeout(()=>controller.abort(),11500);
   busy=action;problem='';if(action!=='status')window.hideGameNotice?.();render();
   try{
     const token=await uiBoundedIdToken(user,false,4000);if(!still())return false;
     const snapshot={uid:id,revision:uiWalletForAccount(id),gold:ST.n('gold'),rank:ST.n('rank'),startedAt:Date.now()};
     const body={action,sceneId:action==='equip'&&n===FREE?items[LEGACY-1].key:item?.key,...(isRent?{requestId:requestId(key),maxPrice:PRICE,durationMs:WEEK}:{})};
     const response=await fetch('https://'+GAME_SRV+'/khatfa-store/scenes-v2',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:controller.signal});
     const result=await response.json();
     if(!still())return false;
     if(!result?.ok||!response.ok)throw Error(result?.error||'تعذّر تأكيد الطلب');
     if(result.uid!==id||result.price!==PRICE||result.durationMs!==WEEK||!Number.isSafeInteger(result.serverNow)||
         !Array.isArray(result.scenes)||result.scenes.length!==items.length||
         !items.every(x=>result.scenes.some(s=>s.id===x.key&&Number.isSafeInteger(s.expiresAt)&&s.expiresAt>=0&&!!s.permanent===(x.id===LEGACY)))||
         !items.some(x=>x.key===result.selected))throw Error('تعذّر التحقق من الجلسات');
     const follow=!data&&selected===FREE;
     if(action==='equip'&&(n===FREE||n===LEGACY)&&result.selected===items[LEGACY-1].key)keepBase(n);
     data=result;received=Date.now();mono=performance.now();
     if(result.wallet)uiReceiveWallet(result.wallet,snapshot);
     if(isRent){try{localStorage.removeItem(key)}catch{}}
     if(action!=='status'&&!access(n))throw Error('انتهى الإيجار السابق، راجع السعر قبل التجديد');
     if(follow&&!usingGift||action!=='status')selected=current();
     if(action!=='status'){
       if(current()!==n)throw Error('تعذّر تأكيد تغيير الخلفية. حدّث الخلفيات وحاول مجددًا.');
       setGift(false);toast2('تم تفعيل خلفية «'+item.name+'»','success',true);
     }
     return true;
   }catch(e){
     if(still()){problem=/[\u0600-\u06ff]/.test(e.message)?e.message:'تعذّر الاتصال بالمتجر، حاول مجددًا';if(action!=='status')toast2(problem)}
     return false;
   }finally{
     clearTimeout(abort);if(rev===gen){busy=false;check();update()}
   }
 }
 function sync(force=false){
   check();if(uid&&!busy&&(force||!data||now()-data.serverNow>60000))return transact('status');
 }
 const localBase=n=>(n===FREE||n===LEGACY)&&!busy&&!!uid&&(!data||data.selected===items[LEGACY-1].key);
 const localChoice=n=>n===gift.id||(usingGift&&n===current())||(localBase(n)&&n!==current());
 function equip(n){
   if(!access(n)||confirming)return false;
   if(localBase(n)){
     const wasGift=usingGift;
     if(current()!==n)keepBase(n);
     selected=n;setGift(false);render();if(!wasGift)notify();return true;
   }
   if(n===gift.id||usingGift&&current()===n){
     if(busy&&busy!=='status')return false;
     const changed=usingGift!==(n===gift.id);
     selected=n;setGift(n===gift.id);render();
     if(changed)toast2('تم تفعيل خلفية «'+(usingGift?gift.name:items[n-1].name)+'»','success',true);
     return true;
   }
   if(busy)return false;
   if(current()===n)return true;
   if(!uid||!data)return false;
   return transact('equip',n);
 }
 function choose(){
   if(localChoice(selected)){equip(selected);return}
   if(busy)return;
   if(!account()){problem='سجّل الدخول للاستئجار';render();return}
   if(!data){sync(true);return}
   if(access(selected)){equip(selected);return}
   const item=items[selected-1],dlg=document.getElementById('khRentConfirm');
   confirming={uid,n:selected,rev};dlg.querySelector('img').src=item.src;
   dlg.querySelector('h3').textContent='استئجار '+item.name;
   dlg.querySelector('[data-back]').onclick=close;
   dlg.querySelector('[data-approve]').onclick=()=>{
     const choice=confirming;close();check();
     if(choice&&choice.uid===uid&&choice.rev===rev&&choice.n===selected&&!busy&&!access(selected))transact('rent',selected);
   };
   dlg.oncancel=()=>{confirming=null};dlg.showModal();
 }
 function reset(){check();selected=eligible?gift.id:current();sync()}
 function render(){
   check();
   if(typeof document==='undefined')return;
   const panel=document.getElementById('uiThemesPanel');
   if(!panel||panel.classList.contains('hidden'))return;
   owner=uid;
   if(!valid(selected)&&!(eligible&&selected===gift.id))selected=current();
   if(!panel.querySelector('.khGallery')){
     const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
     panel.innerHTML='<div class="khGallery"><div class="khTitle"><h2>خلفيات الجلسة <bdi></bdi></h2><span></span></div>'+
       '<div class="khStage"><button type="button" data-step="-1" aria-label="الخلفية السابقة">'+arrow+'</button>'+
       '<figure><img class="khScene" alt=""><figcaption aria-live="polite"></figcaption></figure>'+
       '<button type="button" data-step="1" aria-label="الخلفية التالية">'+arrow+'</button></div>'+
       '<div class="khPicks" role="group" aria-label="معاينة الخلفية"></div>'+
       '<div class="khProblem" role="status"></div><button type="button" class="khEquip"></button>'+
       '<dialog id="khRentConfirm" aria-labelledby="khRentName"><img alt=""><h3 id="khRentName"></h3><p><b>1500 ذهب لمدة 7 أيام</b><br>تبدأ المدة عند التأكيد ولا تتجدد تلقائيًا.</p><button type="button" data-approve>تأكيد · 1500 ذهب</button><button type="button" data-back>رجوع</button></dialog></div>';
     function step(delta){
       check();
       const first=eligible?gift.id:1,count=items.length+1-first;
       selected=(selected-first+delta+count)%count+first;
       render();
     }
     panel.addEventListener('click',e=>{
       const b=e.target.closest('button');
       if(!b||b.disabled||panel.classList.contains('hidden'))return;
       if(owner!==account()){render();return}
       check();
       if(b.hasAttribute('data-step'))return step(Number(b.dataset.step));
       if(b.hasAttribute('data-preview'))selected=Number(b.dataset.preview);
       if(b.matches('.khEquip')){choose();return}
       render();
     });
     const stage=panel.querySelector('figure');let start=null;
     stage.onpointerdown=e=>{if(e.isPrimary){start=e;stage.setPointerCapture(e.pointerId)}};
     stage.onpointercancel=()=>{start=null};
     stage.onpointerup=e=>{
       if(!start||e.pointerId!==start.pointerId)return;
       const dx=e.clientX-start.clientX,dy=e.clientY-start.clientY;start=null;
       if(Math.abs(dx)>30&&Math.abs(dx)>1.45*Math.abs(dy))step(dx>0?1:-1);
     };
   }
   const isGift=selected===gift.id,active=usingGift?gift.id:current();
   const item=isGift?gift:items[selected-1],image=panel.querySelector('.khScene');
   const strip=panel.querySelector('.khPicks');
   if(strip.children.length!==items.length+Number(eligible)){
     const choices=eligible?[gift,...items]:items;
     panel.querySelector('.khTitle bdi').textContent=choices.length;
     strip.innerHTML=choices.map(x=>'<button type="button" data-preview="'+x.id+'"><img src="'+x.src+'" alt=""><span>'+x.name+'</span></button>').join('');
     delete strip.dataset.focus;
   }
   panel.querySelector('.khGallery').classList.toggle('khGiftPreview',isGift);
   if(image.getAttribute('src')!==item.src){
     image.src=item.src;image.alt=item.name;
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate?.([{opacity:.62,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:200});
   }
   panel.querySelector('figcaption').textContent=item.name;
   for(const btn of panel.querySelectorAll('[data-preview]')){
     const n=Number(btn.dataset.preview);
     btn.setAttribute('aria-pressed',String(selected===n));
     btn.setAttribute('aria-current',String(active===n));
     btn.dataset.state=n===gift.id?'هدية':(n===FREE||n===LEGACY)?'مجانية':access(n)?'مستأجرة':'';
     btn.setAttribute('aria-label',(n===gift.id?gift:items[n-1]).name+'، '+delay(n));
   }
   if(strip.dataset.focus!==String(selected)){
     strip.dataset.focus=String(selected);
     const pick=strip.querySelector('[aria-pressed=true]');
     if(pick&&strip.scrollWidth>strip.clientWidth){
       strip.scrollLeft+=pick.getBoundingClientRect().left+pick.offsetWidth/2-strip.getBoundingClientRect().left-strip.clientWidth/2;
     }
   }
   panel.querySelector('.khTitle span').textContent=delay(selected);
   const local=localChoice(selected);
   panel.querySelector('.khProblem').textContent=local?'':problem;
   const apply=panel.querySelector('.khEquip');
   const waiting=!!busy&&!(local&&busy==='status');
   apply.disabled=waiting||active===selected&&(isGift||!!data);
   apply.textContent=waiting?'جارٍ التحقق…':isGift?(usingGift?'خلفيتك الحالية':'استخدم هديتك'):!uid?'سجّل الدخول للاستئجار':!local&&!data?'تحديث الخلفيات':active===selected?'خلفيتك الحالية':access(selected)?'استخدم هذه الجلسة':'استئجار · 1500 ذهب';
 }
 function route(id){check();if(id!=='shop'&&confirming)close();if(['shop','home','onl','game'].includes(id))sync()}
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();sync()}});
 return Object.freeze({items,freeId:FREE,byKey,current,equip,render,reset,access,sync,route,gift,qadeemak});
})();
