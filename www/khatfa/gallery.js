/* Server-owned scene entitlement. Preview is always free. */
window.KhatfaScenes=(()=>{
 'use strict';
 const FREE=9,PRICE=1500,WEEK=604800000;
 const items=Object.freeze([["المجلس","majlis"],["البرّ","camp"],["الونيت","truck"],["البحر الأحمر","coast"],["الفناء الليلي","night"],["الوادي","wadi"],["البلد جدة","balad"],["التوقيف","lockup"],["المشب","mashab"],["الكرفان","caravan"],["طلعة بر","kashta"],["سطح الحارة","rooftop"],["المزرعة","farm"],["المركب","dhow"],["الاستراحة","istiraha"],["ورشة الحارة","garage"],["قطار الحجاز","rail"]].map(([name,key],i)=>Object.freeze({name,key,id:i+1,src:'khatfa/assets/'+key+'.webp'})));
 const valid=n=>Number.isInteger(n)&&n>=1&&n<=items.length;
 const account=()=>typeof FB!=='undefined'&&FB?.user?.uid||null;
 let uid=null,selected=FREE,owner=null,data=null,rev=0,busy=false,received=0,mono=0,timer,problem='',confirming=null;
 const now=()=>data?data.serverNow+Math.max(0,Date.now()-received,performance.now()-mono):Date.now();
 function close(){confirming=null;document.getElementById('khRentConfirm')?.close()}
 function check(){
   const user=account();if(uid===user)return;
   if(confirming)close();
   uid=user;rev++;busy=false;problem='';data=null;selected=FREE;owner=user;clearTimeout(timer);
 }
 function access(n){
   check();if(!valid(n))return false;if(n===FREE)return true;
   return !!data&&data.scenes.some(s=>s.id===items[n-1].key&&s.expiresAt>now());
 }
 function current(){
   check();const id=items.find(x=>x.key===data?.selected)?.id;
   return access(id)?id:FREE;
 }
 function delay(n){
   if(n===FREE)return 'مجانية دائمًا';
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
   check();if(busy||!uid)return false;
   const user=FB.user,id=uid,gen=++rev,item=items[n-1],isRent=action==='rent',key='mj.khatfa.rent.v1.'+uid+'.'+item?.key;
   const still=()=>id===account()&&rev===gen&&FB.user===user;
   const controller=new AbortController(),abort=setTimeout(()=>controller.abort(),11500);
   busy=true;problem='';render();
   try{
     const token=await uiBoundedIdToken(user,false,4000);if(!still())return false;
     const snapshot={uid:id,revision:uiWalletForAccount(id),gold:ST.n('gold'),rank:ST.n('rank'),startedAt:Date.now()};
     const body={action,sceneId:item?.key,...(isRent?{requestId:requestId(key),maxPrice:PRICE,durationMs:WEEK}:{})};
     const response=await fetch('https://'+GAME_SRV+'/khatfa-store/scenes-v2',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:controller.signal});
     const result=await response.json();
     if(!still())return false;
     if(!result?.ok||!response.ok)throw Error(result?.error||'تعذّر تأكيد الطلب');
     if(result.uid!==id||result.price!==PRICE||result.durationMs!==WEEK||!Number.isSafeInteger(result.serverNow)||
         !Array.isArray(result.scenes)||result.scenes.length!==items.length||
         !items.every(x=>result.scenes.some(s=>s.id===x.key&&Number.isSafeInteger(s.expiresAt)&&s.expiresAt>=0&&!!s.permanent===(x.id===FREE)))||
         !items.some(x=>x.key===result.selected))throw Error('تعذّر التحقق من الجلسات');
     const follow=!data&&selected===FREE;
     data=result;received=Date.now();mono=performance.now();
     if(result.wallet)uiReceiveWallet(result.wallet,snapshot);
     if(isRent){try{localStorage.removeItem(key)}catch{}}
     if(action!=='status'&&!access(n))throw Error('انتهى الإيجار السابق، راجع السعر قبل التجديد');
     if(follow||action!=='status')selected=current();
     if(action!=='status'&&current()===n)toast2('تم تفعيل '+item.name);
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
 function equip(n){
   if(!access(n)||busy)return false;
   if(current()===n)return true;
   if(!uid||!data)return false;
   return transact('equip',n);
 }
 function choose(){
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
 function reset(){check();owner=account();selected=current();sync()}
 function render(){
   const panel=document.getElementById('uiThemesPanel');
   if(!panel||panel.classList.contains('hidden'))return;
   if(!valid(selected)||owner!==account())reset();
   if(!panel.querySelector('.khGallery')){
     const arrow='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
     panel.innerHTML='<div class="khGallery"><div class="khTitle"><h2>جلسات الخطفة <bdi>17</bdi></h2><span></span></div>'+
       '<div class="khStage"><button type="button" data-step="-1" aria-label="الخلفية السابقة">'+arrow+'</button>'+
       '<figure><img class="khScene" alt=""><figcaption aria-live="polite"></figcaption></figure>'+
       '<button type="button" data-step="1" aria-label="الخلفية التالية">'+arrow+'</button></div>'+
       '<div class="khPicks" role="group" aria-label="معاينة الخلفية">'+items.map(x=>'<button type="button" data-preview="'+x.id+'" aria-label="'+x.name+'"><img src="'+x.src+'" alt=""><span>'+x.name+'</span></button>').join('')+'</div>'+
       '<div class="khProblem" role="status"></div><button type="button" class="khEquip"></button>'+
       '<dialog id="khRentConfirm" aria-labelledby="khRentName"><img alt=""><h3 id="khRentName"></h3><p><b>1500 ذهب لمدة 7 أيام</b><br>تبدأ المدة عند التأكيد ولا تتجدد تلقائيًا.</p><button type="button" data-approve>تأكيد · 1500 ذهب</button><button type="button" data-back>رجوع</button></dialog></div>';
     function step(delta){
       selected=(selected-1+delta+items.length)%items.length+1;
       render();
     }
     panel.addEventListener('click',e=>{
       const b=e.target.closest('button');
       if(!b||b.disabled||panel.classList.contains('hidden'))return;
       if(owner!==account()){reset();render();return}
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
   const item=items[selected-1],active=current(),image=panel.querySelector('.khScene');
   if(image.getAttribute('src')!==item.src){
     image.src=item.src;image.alt=item.name;
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)image.animate?.([{opacity:.62,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],{duration:200});
   }
   panel.querySelector('figcaption').textContent=item.name;
   const strip=panel.querySelector('.khPicks');
   for(const btn of panel.querySelectorAll('[data-preview]')){
     const n=Number(btn.dataset.preview);
     btn.setAttribute('aria-pressed',String(selected===n));
     btn.setAttribute('aria-current',String(active===n));
   }
   if(strip.dataset.focus!==String(selected)){
     strip.dataset.focus=String(selected);
     const pick=strip.querySelector('[aria-pressed=true]');
     if(pick&&strip.scrollWidth>strip.clientWidth){
       strip.scrollLeft+=pick.getBoundingClientRect().left+pick.offsetWidth/2-strip.getBoundingClientRect().left-strip.clientWidth/2;
     }
   }
   panel.querySelector('.khTitle span').textContent=delay(selected);
   panel.querySelector('.khProblem').textContent=problem;
   for(const btn of panel.querySelectorAll('[data-preview]')){
     const n=Number(btn.dataset.preview);
     btn.dataset.state=n===FREE?'مجانية':access(n)?'مستأجرة':'';
     btn.setAttribute('aria-label',items[n-1].name+'، '+delay(n));
   }
   const apply=panel.querySelector('.khEquip');
   apply.disabled=busy||active===selected&&!!data;
   apply.textContent=busy?'جارٍ التحقق…':!uid?'سجّل الدخول للاستئجار':!data?'تحديث الجلسات':active===selected?'جلستك الحالية':access(selected)?'استخدم هذه الجلسة':'استئجار · 1500 ذهب';
 }
 function route(id){check();if(id!=='shop'&&confirming)close();if(['shop','home','onl','game'].includes(id))sync()}
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden){update();sync()}});
 return Object.freeze({items,current,equip,render,reset,access,sync,route});
})();
