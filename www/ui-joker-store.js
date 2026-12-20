/* V441: account rentals and presentation only; game rules/card dimensions are unchanged. */
(()=>{
 'use strict';
 const catalog=Object.freeze([
  {id:'burnt',name:'المحروق',caption:'حضور من نار'},
  {id:'torn',name:'المشقوق',caption:'التحدي ما ينقطع'},
  {id:'hand',name:'الكف',caption:'الحسم في يدك'},
  {id:'predator',name:'المفترس',caption:'جاهز للأكلة'},
  {id:'falcon',name:'الصقر',caption:'عينك على الفرصة'},
  {id:'bisht',name:'راعي البشت',caption:'ثقة وهيبة'},
  {id:'wolf',name:'الذيب',caption:'الدهاء له أهله'},
  {id:'default',name:'الجوكر الأصلي',caption:'الكلاسيكي المجاني'}
 ]);
 const ids=new Set(catalog.map(x=>x.id)),R={uid:null,generation:0,revision:0,data:null,received:0,mono:0,busy:false,flight:null,error:'',preview:'burnt',last:0,timer:null,route:'',sent:'',sentAt:0,confirm:null};
 const get=id=>document.getElementById(id),valid=id=>ids.has(id),asset=id=>valid(id)&&id!=='default'?'ui-art/jokers-v441/'+id+'.png':'court_JOKER_v352.png';
 const read=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){}};
 function now(){return R.data?R.data.serverNow+Math.max(0,Date.now()-R.received,performance.now()-R.mono):Date.now();}
 function access(id){if(id==='default')return {active:true,permanent:true,expiresAt:0};const a=R.uid===FB.user?.uid?R.data?.jokers.find(x=>x.id===id):null;return {active:!!a&&a.expiresAt>now(),expiresAt:a?.expiresAt||0};}
 function selected(){const id=R.data?.selected;return valid(id)&&access(id).active?id:'default';}
 function remaining(id){const a=access(id);if(a.permanent)return 'مجاني دائمًا';if(!a.active)return a.expiresAt?'انتهى الإيجار':'600 ذهب · 7 أيام';const mins=Math.max(1,Math.ceil((a.expiresAt-now())/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);return 'متبقٍ '+(days?days+' يوم'+(hours?' و'+hours+' ساعة':''):hours?hours+' ساعة':mins+' دقيقة');}
 function closeConfirm(){const dialog=get('uiJokerConfirm');if(dialog?.open)dialog.close();R.confirm=null;}
 function account(uid){
  uid=uid||null;if(R.uid===uid)return;
  closeConfirm();clearTimeout(R.timer);R.generation++;R.revision++;Object.assign(R,{uid,data:null,received:0,mono:0,busy:false,flight:null,error:'',preview:'burnt',last:0,sent:'',sentAt:0,timer:null});
 }
 function walletRead(uid){return {uid,revision:uiWalletForAccount(uid),gold:ST.n('gold'),rank:ST.n('rank'),startedAt:Date.now()};}
 async function request(body){
  const user=FB.user,generation=R.generation;if(!user)throw Error('سجّل دخولك لاستئجار الجوكر');
  const token=await uiBoundedIdToken(user,false,4000);if(R.uid!==user.uid||R.generation!==generation||FB.user!==user)throw Error('تغيّر الحساب؛ أعد المحاولة');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000),snapshot=walletRead(user.uid);
  try{
   const response=await fetch('https://'+GAME_SRV+'/joker-rentals',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:controller.signal});
   let data;try{data=await response.json();}catch(_){throw Error('الجواكر غير متاحة الآن؛ جرّب لاحقًا');}
   if(!response.ok||!data?.ok)throw Error(data?.error||'تعذّر تأكيد الإيجار؛ أعد المحاولة دون خصم مكرر');
   if(data.uid!==user.uid||!Number.isSafeInteger(data.serverNow)||data.price!==600||data.durationMs!==604800000||!valid(data.selected)||!Array.isArray(data.jokers)||data.jokers.length!==8||new Set(data.jokers.map(x=>x.id)).size!==8||data.jokers.some(x=>!valid(x.id)||!Number.isSafeInteger(x.expiresAt)||x.expiresAt<0))throw Error('تعذّر التحقق من بيانات الجواكر');
   return {data,snapshot};
  }finally{clearTimeout(timer);}
 }
 function accept(result,uid,generation){
  if(R.uid!==uid||FB.user?.uid!==uid||R.generation!==generation)return false;
  R.data=result.data;R.received=Date.now();R.mono=performance.now();R.error='';
  if(result.data.wallet)uiReceiveWallet(result.data.wallet,result.snapshot);
  plan();render();publish();return true;
 }
 async function sync(force=false){
  account(FB.user?.uid);if(!R.uid||R.busy)return false;if(R.flight)return R.flight;
  if(!force&&R.last&&Date.now()-R.last<300000)return !!R.data;
  const uid=R.uid,generation=R.generation,revision=R.revision;R.last=Date.now();
  const flight=(async()=>{try{const result=await request({action:'status'});return R.revision===revision&&accept(result,uid,generation);}catch(e){if(R.uid===uid&&R.generation===generation&&R.revision===revision){R.error=e.message;render();}return false;}finally{if(R.generation===generation)R.flight=null;}})();R.flight=flight;return flight;
 }
 function requestId(uid,id){const key='mj-joker-request-v441:'+uid+':'+id;let value=read(key);if(!/^[A-Za-z0-9_-]{16,80}$/.test(value||'')){value=crypto.randomUUID();write(key,value);}return value;}
 async function activate(id){
  account(FB.user?.uid);if(R.busy||!valid(id))return false;
  const uid=R.uid,generation=R.generation;if(!uid){R.error='سجّل دخولك لاستئجار الجوكر';render();return false;}
  R.busy=true;R.revision++;R.error='';render();
  try{
   const rental=!access(id).active,body=rental?{action:'rent',jokerId:id,requestId:requestId(uid,id),maxPrice:600,durationMs:604800000}:{action:'equip',jokerId:id};
   const result=await request(body);if(!accept(result,uid,generation))return false;
   if(rental)write('mj-joker-request-v441:'+uid+':'+id,null);
   if(!access(id).active)throw Error('تم التحقق من الطلب السابق وانتهت مدته؛ يمكنك الاستئجار مجددًا');
   if(selected()!==id){const equipped=await request({action:'equip',jokerId:id});if(!accept(equipped,uid,generation))return false;}
   toast2('تم تفعيل '+catalog.find(x=>x.id===id).name);return true;
  }catch(e){if(R.uid===uid&&R.generation===generation){R.error=({ 'auth-changed':'تغيّرت حالة الدخول. حدّث الحالة.', 'auth-timeout':'تأخر التحقق من الحساب. حاول مرة أخرى.' })[e.message]||(/[؀-ۿ]/.test(e.message)?e.message:'')||'تعذّر تأكيد الإيجار؛ أعد المحاولة';render();}return false;}
  finally{if(R.generation===generation){R.busy=false;render();}}
 }
 function confirm(id){
  if(R.busy)return;if(access(id).active){activate(id);return;}
  const item=catalog.find(x=>x.id===id),dialog=get('uiJokerConfirm');if(!item||!dialog)return;
  if(!FB.user){R.error='سجّل دخولك لاستئجار الجوكر';render();return;}
  R.confirm={id,uid:FB.user.uid,generation:R.generation};
  get('uiJokerConfirmName').textContent=item.name;get('uiJokerConfirmImage').src=asset(id);
  get('uiJokerConfirmSubmit').onclick=()=>{const choice=R.confirm;closeConfirm();if(choice&&choice.uid===FB.user?.uid&&choice.generation===R.generation)activate(choice.id);};
  get('uiJokerConfirmCancel').onclick=closeConfirm;dialog.showModal();
 }
 function render(){
  const panel=get('uiJokersPanel');if(!panel)return;
  const id=valid(R.preview)?R.preview:'burnt',item=catalog.find(x=>x.id===id),eq=selected(),a=access(id);
  const image=get('uiJokerHero');if(image.getAttribute('src')!==asset(id))image.src=asset(id);image.alt='جوكر '+item.name;
  get('uiJokerName').textContent=item.name;get('uiJokerCaption').textContent=item.caption;
  get('uiJokerDuration').textContent=remaining(id);get('uiJokerEquipped').textContent='المفعّل: '+catalog.find(x=>x.id===eq).name;
  get('uiJokerTerms').textContent=id==='default'?'متاح دائمًا دون إيجار':'7 أيام من الاستئجار · دون تجديد تلقائي';
  const primary=get('uiJokerActivate');primary.disabled=R.busy||id===eq;primary.textContent=R.busy?'جارٍ تأكيد الطلب…':id===eq?'مفعّل الآن ✓':a.active?'تفعيل الجوكر':'استئجار · 600 ذهب';primary.onclick=()=>confirm(id);
  const note=get('uiJokerServiceNote');note.textContent=R.error;note.hidden=!R.error;
  const retry=get('uiJokerRetry');retry.hidden=!R.error;retry.disabled=R.busy;retry.onclick=()=>sync(true);
  const list=get('uiJokerList'),oldFocus=document.activeElement?.dataset.joker;
  list.replaceChildren();
  for(const entry of catalog){
   const button=document.createElement('button');button.type='button';button.className='mjJokerTile';button.dataset.joker=entry.id;button.setAttribute('aria-pressed',String(entry.id===id));button.setAttribute('aria-label','معاينة '+entry.name);
   const owned=access(entry.id),badge=eq===entry.id?'مفعّل':owned.permanent?'مجاني':owned.active?'مستأجر':'7 أيام';
   button.innerHTML='<span class="mjJokerTileArt"><img loading="lazy" decoding="async" src="'+asset(entry.id)+'" alt=""><span class="mjJokerBadge">'+badge+'</span></span><strong>'+entry.name+'</strong><small>'+remaining(entry.id)+'</small>';
   button.onclick=()=>{R.preview=entry.id;render();get('uiJokerShowcase').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};list.appendChild(button);
  }
  if(oldFocus)list.querySelector('[data-joker="'+oldFocus+'"]')?.focus({preventScroll:true});
  if(get('shopGold'))get('shopGold').textContent=toH(ST.n('gold'));
 }
 function plan(){
  clearTimeout(R.timer);if(document.hidden||!R.uid)return;
  const expiry=(R.data?.jokers||[]).filter(x=>x.expiresAt>now()).map(x=>x.expiresAt-now());
  const wait=R.route==='shop'?Math.min(60000,...expiry.map(x=>x+30)):expiry.length?Math.min(...expiry)+30:0;
  if(wait)R.timer=setTimeout(()=>{render();publish();plan();},Math.max(50,Math.min(2147483647,wait)));
 }
 function route(id){R.route=id;if(id!=='shop')closeConfirm();account(FB.user?.uid);plan();if(['shop','home'].includes(id))sync();}
 function publish(){
  if(typeof ONL==='undefined'||!ONL.active||!ONL.stateReady||!ONL.jokerCosmetics||!R.data||R.uid!==FB.user?.uid||!ONL.seats?.includes(ONL.you))return;
  const key=[R.uid,ONL.room,ONL.generation,selected()].join('|');if(R.sent===key&&Date.now()-R.sentAt<(ONL.jokerStyle===selected()?300000:15000))return;
  R.sent=key;R.sentAt=Date.now();const generation=ONL.generation,room=ONL.room,uid=R.uid;
  withIdToken({type:'joker-style'}).then(msg=>{if(ONL.active&&ONL.generation===generation&&ONL.room===room&&FB.user?.uid===uid&&msg.idToken)oSend(msg);}).catch(()=>{if(R.sent===key)R.sent='';});
 }
 let localGame=null,localPlayed=new Map();
 function face(card){
  if(card?.rank!==99)return null;
  if(ONL.active)return asset(card.jokerSkin);
  if(typeof G!=='undefined'){
   if(localGame!==G){localGame=G;localPlayed=new Map();}
   if(G.players?.[0]?.hand?.some(c=>c.id===card.id))localPlayed.set(card.id,selected());
   return asset(localPlayed.get(card.id));
  }
  return asset('default');
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(R.timer);else{plan();render();if(['shop','home'].includes(R.route))sync();}});
 window.addEventListener('pagehide',()=>clearTimeout(R.timer));
 window.MajabeedJokers={catalog,account,route,sync,render,activate,confirm,closeConfirm,access,selected,remaining,asset,face,publish};
})();
