/* Khatfa V2: account rentals and presentation only; game rules/card dimensions are unchanged. */
(()=>{
 'use strict';
 const catalog=Object.freeze([
  {"id": "default", "name": "الجوكر الأبيض", "caption": "جوكر مجابيد الأصلي"},
  {"id": "seal", "name": "خاتم الكومات", "caption": "ختمك آخر كلمة"},
  {"id": "torn", "name": "يشق شق", "caption": "ما يبقى منها ورقة"},
  {"id": "falcon", "name": "خاطف الأكلات", "caption": "غمّض وراحت"},
  {"id": "enforcer", "name": "جلاد الميدان", "caption": "الفرشة تحت أمري"},
  {"id": "breaker", "name": "كاسر المزايد", "caption": "هذي آخر مزايدة"},
  {"id": "grow", "name": "كبّرها لي", "caption": "خذ وقتك وأنا أنتظر"},
  {"id": "wink", "name": "من يدك أحلى", "caption": "سلّمها يا ذيب"},
  {"id": "predator", "name": "تجمع وأنا آكل", "caption": "عليكم الجمع وعليّ الباقي"},
  {"id": "hope", "name": "معوّض خير", "caption": "خيرها بغيرها"},
  {"id": "detach", "name": "لا تتعلّق", "caption": "ما طولت عندك"},
  {"id": "broom", "name": "قشّاش الفرشة", "caption": "نظافة على أصولها"},
  {"id": "vacuum", "name": "شفّاط الكومات", "caption": "ولا ورقة تفلت"},
  {"id": "wolf", "name": "حرامي الحلال", "caption": "رزق وجاني"},
  {"id": "hand", "name": "يخمط خمط", "caption": "كله لي"},
  {"id": "burnt", "name": "ساطي آخر ثانية", "caption": "الوقت في صالحي"},
  {"id": "bisht", "name": "ما قصّرت", "caption": "تسلّم يا طويل العمر"},
  {"id": "gone", "name": "راحت عليك", "caption": "ودّعها دامك تشوفها"},
  {"id": "watch", "name": "خلّك تفرّج", "caption": "اللقطة تستاهل"},
  {"id": "dare", "name": "زاود إن قدرت", "caption": "ورّني وش عندك"},
  {"id": "work", "name": "كدّك لغيرك", "caption": "تعبك ما راح هدر"}
 ].map(Object.freeze));
 const ids=new Set(catalog.map(x=>x.id)),R={uid:null,generation:0,revision:0,data:null,received:0,mono:0,busy:false,flight:null,error:'',preview:'seal',last:0,timer:null,route:'',sent:'',sentAt:0,confirm:null};
 const get=id=>document.getElementById(id),valid=id=>ids.has(id),asset=id=>valid(id)&&id!=='default'?'ui-art/jokers-v2/'+id+'.webp':'court_JOKER_v352.png?v=1cd70841c0e1';
 const read=k=>{try{return localStorage.getItem(k);}catch(_){return null;}},write=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(_){}};
 function now(){return R.data?R.data.serverNow+Math.max(0,Date.now()-R.received,performance.now()-R.mono):Date.now();}
 function access(id){if(id==='default')return {active:true,permanent:true,expiresAt:0};const a=R.uid===FB.user?.uid?R.data?.jokers.find(x=>x.id===id):null;return {active:!!a&&a.expiresAt>now(),expiresAt:a?.expiresAt||0};}
 function selected(){const id=R.data?.selected;return valid(id)&&access(id).active?id:'default';}
 function remaining(id){const a=access(id);if(a.permanent)return 'مجاني دائمًا';if(!a.active)return a.expiresAt?'انتهى الإيجار':'1500 ذهب · 7 أيام';const mins=Math.max(1,Math.ceil((a.expiresAt-now())/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);return 'متبقٍ '+(days?days+' يوم'+(hours?' و'+hours+' ساعة':''):hours?hours+' ساعة':mins+' دقيقة');}
 function closeConfirm(){const dialog=get('uiJokerConfirm');if(dialog?.open)dialog.close();R.confirm=null;}
 function account(uid){
  uid=uid||null;if(R.uid===uid)return;
  closeConfirm();clearTimeout(R.timer);R.generation++;R.revision++;Object.assign(R,{uid,data:null,received:0,mono:0,busy:false,flight:null,error:'',preview:'seal',last:0,sent:'',sentAt:0,timer:null});
 }
 function walletRead(uid){return {uid,revision:uiWalletForAccount(uid),gold:ST.n('gold'),rank:ST.n('rank'),startedAt:Date.now()};}
 async function request(body){
  const user=FB.user,generation=R.generation;if(!user)throw Error('سجّل دخولك لاستئجار الجوكر');
  const token=await uiBoundedIdToken(user,false,4000);if(R.uid!==user.uid||R.generation!==generation||FB.user!==user)throw Error('تغيّر الحساب؛ أعد المحاولة');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000),snapshot=walletRead(user.uid);
  try{
   const response=await fetch('https://'+GAME_SRV+'/khatfa-store/jokers-v2',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify(body),signal:controller.signal});
   let data;try{data=await response.json();}catch(_){throw Error('الجواكر غير متاحة الآن؛ جرّب لاحقًا');}
   if(!response.ok||!data?.ok)throw Error(data?.error||'تعذّر تأكيد الإيجار؛ أعد المحاولة دون خصم مكرر');
   if(data.uid!==user.uid||!Number.isSafeInteger(data.serverNow)||data.price!==1500||data.durationMs!==604800000||!valid(data.selected)||!Array.isArray(data.jokers)||data.jokers.length!==catalog.length||new Set(data.jokers.map(x=>x.id)).size!==catalog.length||data.jokers.some(x=>!valid(x.id)||!!x.permanent!==(x.id==='default')||!Number.isSafeInteger(x.expiresAt)||x.expiresAt<0))throw Error('تعذّر التحقق من بيانات الجواكر');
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
  const flight=(async()=>{try{const result=await request({action:'status'});return R.revision===revision&&accept(result,uid,generation);}catch(e){if(R.uid===uid&&R.generation===generation&&R.revision===revision){R.error=/[؀-ۿ]/.test(e.message)?e.message:'تعذّر تحديث الجواكر.';render();}return false;}finally{if(R.generation===generation)R.flight=null;}})();R.flight=flight;return flight;
 }
 function requestId(uid,id){const key='mj-joker-request-v441:'+uid+':'+id;let value=read(key);if(!/^[A-Za-z0-9_-]{16,80}$/.test(value||'')){value=crypto.randomUUID();write(key,value);}return value;}
 async function activate(id,confirmed=false){
  account(FB.user?.uid);if(R.busy||!valid(id))return false;
  const uid=R.uid,generation=R.generation;if(!uid){R.error='سجّل دخولك لاستئجار الجوكر';render();return false;}
  R.busy=true;R.revision++;R.error='';window.hideGameNotice?.();render();
  try{
   const rental=!access(id).active;if(rental&&window.uiWaitForWallet?.())return false;if(rental&&!confirmed){R.error='راجع السعر وأكّد الإيجار أولًا';return false}const body=rental?{action:'rent',jokerId:id,requestId:requestId(uid,id),maxPrice:1500,durationMs:604800000}:{action:'equip',jokerId:id};
   const result=await request(body);if(!accept(result,uid,generation))return false;
   if(rental)write('mj-joker-request-v441:'+uid+':'+id,null);
   if(!access(id).active)throw Error('تم التحقق من الطلب السابق وانتهت مدته؛ يمكنك الاستئجار مجددًا');
   if(selected()!==id){const equipped=await request({action:'equip',jokerId:id});if(!accept(equipped,uid,generation))return false;}
   if(selected()!==id)throw Error('تعذّر تأكيد تفعيل الجوكر. حدّث القائمة وحاول مجددًا.');
   toast2('تم تفعيل «'+catalog.find(x=>x.id===id).name+'»','success');return true;
  }catch(e){if(R.uid===uid&&R.generation===generation){R.error=({ 'auth-changed':'تغيّرت حالة الدخول. حدّث الحالة.', 'auth-timeout':'تأخر التحقق من الحساب. حاول مرة أخرى.' })[e.message]||(/[؀-ۿ]/.test(e.message)?e.message:'')||'تعذّر تأكيد الإيجار؛ أعد المحاولة';render();}return false;}
  finally{if(R.generation===generation){R.busy=false;render();}}
 }
 function confirm(id){
  if(R.busy||!R.data)return;if(access(id).active){activate(id);return;}
  const item=catalog.find(x=>x.id===id),dialog=get('uiJokerConfirm');if(!item||!dialog)return;
  if(!FB.user){R.error='سجّل دخولك لاستئجار الجوكر';render();return;}
  R.confirm={id,uid:FB.user.uid,generation:R.generation};
  get('uiJokerConfirmName').textContent=item.name;get('uiJokerConfirmImage').src=asset(id);
  get('uiJokerConfirmSubmit').onclick=()=>{const choice=R.confirm;closeConfirm();if(choice&&choice.uid===FB.user?.uid&&choice.generation===R.generation)activate(choice.id,true);};
  get('uiJokerConfirmCancel').onclick=closeConfirm;dialog.showModal();
 }
 // Mirror the white card rendered by the Khatfa board, including its corner marks.
 const previewArt=id=>id==='default'?'khatfa/assets/jester.webp?v=0fbb9703e094':asset(id);
 function render(){
  const panel=get('uiJokersPanel');if(!panel||panel.classList.contains('hidden'))return;
  const id=valid(R.preview)?R.preview:'seal',item=catalog.find(x=>x.id===id),eq=selected(),a=access(id);
  const image=get('uiJokerHero');
  const src=previewArt(id);
  if(image.getAttribute('src')!==src)image.src=src;
  image.parentElement.classList.toggle('whiteJoker',id==='default');
  image.alt=item.name;
  get('uiJokerName').textContent=item.name;get('uiJokerCaption').textContent=item.caption;
  get('uiJokerDuration').textContent=remaining(id);get('uiJokerEquipped').textContent='المفعّل: '+catalog.find(x=>x.id===eq).name;
  get('uiJokerTerms').textContent=id==='default'?'دون إيجار':a.expiresAt&&!a.active?'7 أيام من الاستئجار · دون تجديد تلقائي':'دون تجديد تلقائي';
  const primary=get('uiJokerActivate');primary.hidden=!!R.error&&!R.data;primary.disabled=R.busy||id===eq||!R.data;primary.textContent=!R.data?(R.error?'بانتظار تحديث الحالة':R.uid?'جارٍ التحقق…':'سجّل دخولك أولًا'):R.busy?'جارٍ تأكيد الطلب…':id===eq?'مفعّل الآن ✓':a.active?'تفعيل الجوكر':'استئجار · 1500 ذهب';primary.onclick=()=>confirm(id);
  const note=get('uiJokerServiceNote');note.textContent=R.error;note.hidden=!R.error;
  const retry=get('uiJokerRetry');retry.hidden=!R.error;retry.disabled=R.busy;retry.onclick=()=>sync(true);
  const list=get('uiJokerList');
  for(const entry of catalog){
   let button=list.querySelector('[data-joker="'+entry.id+'"]');
   if(!button){
    button=document.createElement('button');button.type='button';button.className='mjJokerTile';button.dataset.joker=entry.id;
    button.innerHTML='<span class="mjJokerTileArt"><span class="jokerPrint'+(entry.id==='default'?' whiteJoker':'')+'"><img loading="'+(list.childElementCount<6?'eager':'lazy')+'" decoding="async" src="'+previewArt(entry.id)+'" alt=""></span><span class="mjJokerBadge"></span></span><strong>'+entry.name+'</strong><small></small>';
    button.onclick=()=>{R.preview=entry.id;render();get('uiJokerShowcase').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
    list.appendChild(button);
   }
   const owned=access(entry.id),badge=eq===entry.id?'مفعّل':owned.permanent?'مجاني':owned.active?'مستأجر':'';
   button.setAttribute('aria-pressed',String(entry.id===id));
   button.setAttribute('aria-label','معاينة '+entry.name+'، '+remaining(entry.id)+(badge?'، '+badge:''));
   button.querySelector('.mjJokerBadge').textContent=badge;
   button.querySelector('small').textContent=remaining(entry.id);
  }
  if(get('shopGold'))get('shopGold').textContent=window.uiWalletUnverified?.()?'—':toH(ST.n('gold'));
 }
 function plan(){
  clearTimeout(R.timer);if(document.hidden||!R.uid)return;
  const expiry=(R.data?.jokers||[]).filter(x=>x.expiresAt>now()).map(x=>x.expiresAt-now());
  const wait=R.route==='shop'?Math.min(60000,...expiry.map(x=>x+30)):expiry.length?Math.min(...expiry)+30:0;
  if(wait)R.timer=setTimeout(()=>{render();publish();plan();},Math.max(50,Math.min(2147483647,wait)));
 }
 function route(id){window.KhatfaScenes?.route(id);R.route=id;if(id!=='shop')closeConfirm();account(FB.user?.uid);plan();if(['shop','home'].includes(id))sync(id==='shop'&&!R.data);}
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
