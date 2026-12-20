/* Majabeed account and preference surfaces. The underlying game owns all data. */
(()=>{
 'use strict';
 const id=k=>document.getElementById(k);
 const txt=(tag,s,cl)=>{const node=document.createElement(tag);node.textContent=s;if(cl)node.className=cl;return node};
 const click=(s,fn,cls='')=>{const btn=txt('button',s,cls);btn.type='button';btn.onclick=fn;return btn};
 function panel(title){
  const dialog=document.createElement('dialog');
  dialog.className='mpDialog';dialog.dir='rtl';dialog.setAttribute('aria-label',title);
  const header=document.createElement('header'),x=click('×',()=>dialog.close(),'mpX');
  x.setAttribute('aria-label','إغلاق');header.append(txt('h2',title),x);dialog.append(header);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)dialog.close()}});
  document.body.append(dialog);return dialog;
 }
 function ask(title,description,yes,field=false){
  const owner=FB.user?.uid;
  return new Promise(resolve=>{
   const d=panel(title);let result=null;
   d.append(txt('p',description));
   const input=field?document.createElement('textarea'):null;
   if(input){input.placeholder='سبب البلاغ (اختياري)';input.maxLength=400;input.setAttribute('aria-label',input.placeholder);d.append(input)}
   const actions=txt('div','','mpActions');
   const cancel=click('إلغاء',()=>d.close(),'mpGold');
   actions.append(cancel,click(yes,()=>{result=input?input.value.trim():true;d.close()},'mpDanger'));
   d.append(actions);d.addEventListener('close',()=>resolve(FB.user?.uid===owner?result:null),{once:true});
   d.showModal();cancel.focus({preventScroll:true});
  });
 }
 function password(){
  const box=id('pfPasswordForm'),toggle=id('pfPasswordToggle');if(!box||box.hidden||box.closest('dialog'))return;
  const host=box.parentElement,d=panel('تغيير كلمة المرور');
  const owner=FB.user?.uid;
  d.classList.add('mpSecurity');d.append(box);
  const eligible=!!FB.user?.email;
  d.classList.toggle('mpNoPassword',!eligible);
  const resize=()=>{
    const v=window.visualViewport;d.classList.toggle('mpCompact',(v?.height||innerHeight)<380);
    d.style.setProperty('--mp-usable',(v?.height||innerHeight)+'px');
    d.style.setProperty('--mp-top',(v?.offsetTop||0)+'px');
    if(d.contains(document.activeElement))document.activeElement.scrollIntoView({block:'nearest'});
  };
  const end=()=>{
   window.visualViewport?.removeEventListener('resize',resize);
   window.visualViewport?.removeEventListener('scroll',resize);
   document.removeEventListener('visibilitychange',check);
   observer.disconnect();host.append(box);uiClearProfilePassword();box.hidden=true;
   toggle.setAttribute('aria-expanded','false');
   if(owner===FB.user?.uid)UI_PROFILE_RESET.expanded=false;
  };
  const check=()=>{if(owner!==FB.user?.uid||id('profile').classList.contains('hidden')||viewedProfile)d.close()};
  const observer=new MutationObserver(check);observer.observe(id('profile'),{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',check);
  d.addEventListener('close',end,{once:true});
  d.showModal();window.visualViewport?.addEventListener('resize',resize);window.visualViewport?.addEventListener('scroll',resize);
  if(eligible)id('pfNewPassword').focus({preventScroll:true});resize();
 }
 function openEditor(){
  if(viewedProfile||document.querySelector('.mpEditor[open]'))return;
  const owner=FB.user?.uid,d=panel('تعديل الملف'),original=localStorage.getItem('wb-name')||'';
  let avatar=myAvatar(),chosen=null,serial=0,saving=false;
  d.classList.add('mpEditor');d.id='avPicker';
  d.insertAdjacentHTML('beforeend','<div class="mpEditLine"><div id="mpPortrait"></div><label>اسمك على الطاولة<input dir="auto" id="mpName" maxlength="14" autocomplete="off" required></label></div><button id="avUploadBtn" type="button">رفع صورة من الجهاز</button><input id="avUploadInput" hidden type="file" accept="image/*"><div id="avFreeGrid"></div><p id="mpSaveNote" role="status"></p><button class="mpGold" id="mpSave" type="button">حفظ التغييرات</button>');
  const input=id('mpName'),grid=id('avFreeGrid'),upload=id('avUploadInput'),photo=id('mpPortrait'),save=id('mpSave'),note=id('mpSaveNote');
  input.value=original;id('avUploadBtn').onclick=()=>upload.click();
  function paint(){
   photo.innerHTML=avatarHTML(avatar,68);
   [...grid.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!chosen&&avatar===AV_NEW[i])));
  }
  AV_NEW.forEach((a,i)=>{
   const b=click('',()=>{serial++;chosen=null;avatar=a;paint();note.textContent='';save.disabled=false});
   b.setAttribute('aria-label','الصورة '+(i+1));b.innerHTML=avatarHTML(a,60);grid.append(b);
  });
  upload.onchange=async()=>{
   const f=upload.files[0];upload.value='';if(!f||!validateImageFile(f))return;
   const which=++serial;save.disabled=true;
   try{
    const blob=await resizeImageToBlob(f,320,.85);
    const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});
    if(serial!==which||!d.open)return;
    chosen=blob;avatar=image;paint();note.textContent='معاينة الصورة قبل الحفظ';
   }catch(_){note.textContent='تعذّرت قراءة الصورة. اختر صورة أخرى.'}
   finally{if(serial===which)save.disabled=false}
  };
  d.oncancel=e=>{if(saving)e.preventDefault()};
  const ownerWatch=new MutationObserver(()=>{if(owner!==FB.user?.uid||viewedProfile||prof.classList.contains('hidden'))d.close()});
  ownerWatch.observe(id('profile'),{attributes:true,attributeFilter:['class']});
  d.addEventListener('close',()=>ownerWatch.disconnect(),{once:true});
  const valid=()=>d.open&&owner===FB.user?.uid&&!viewedProfile&&!prof.classList.contains('hidden');
  save.onclick=async()=>{
   if(saving||!valid())return;
   const name=input.value.trim();
   if(!name){note.textContent='اكتب اسمك على الطاولة';input.focus();return}
   if(name!==original&&!window.MajabeedContentFilter.allow(name,'name',message=>note.textContent=message))return;
   if(name===original&&avatar===myAvatar()&&!chosen){d.close();return}
   const before=myAvatar();saving=true;d.querySelectorAll('button,input').forEach(b=>b.disabled=true);note.textContent='نحفظ التغييرات…';
   let changed=false;
   try{
    if(chosen){
     if(!(await ensureFB())||!owner||!valid()||!FB.storage)throw Error();
     avatar=await uploadBlobToStorage(chosen,owner);
     if(!valid())return;
     chosen=null;
    }
    if(!valid())return;
    if(name!==original)localStorage.setItem('wb-name',name);
    if(avatar!==before)localStorage.setItem('wb-avatar',avatar);
    changed=true;
    if(owner&&await uiWaitForProfileSave()!==true)throw Error();
    if(!valid())return;
    d.close();refreshHome();if(!id('profile').classList.contains('hidden'))openProfile();
   }catch(_){
    if(owner!==FB.user?.uid)return;
    if(changed){
     if(localStorage.getItem('wb-name')===name)localStorage.setItem('wb-name',original);
     if(myAvatar()===avatar)localStorage.setItem('wb-avatar',before);
    }
    note.textContent='لم يتأكد حفظ التغييرات. حاول مجددًا.';
   }finally{saving=false;d.querySelectorAll('button,input').forEach(b=>b.disabled=false)}
  };
  paint();d.showModal();
 }
 const prof=id('profile'),overview=id('pfPanelOverview'),rank=id('pfRankProgress'),actions=id('pfProfileActions');
 const title=overview.querySelector('.pfSectionHeading');
 const badge=txt('span','', 'mpLikes');badge.hidden=true;id('pfMeta').append(badge);
 const dm=click('مراسلة',()=>{const p=viewedProfile;if(!p?.uid)return;openChat();openDM(p.pid,p.name,p.uid,p.ava)},'mpDM');
 const report=()=>id('pfReport')?.click();
 function profile(){
  const friend=viewedProfile;
  badge.hidden=true;badge.textContent='';
  if(title)title.querySelector('span').textContent=friend?'إحصاءات اللاعب':'أرقامك على الطاولة';
  prof.classList.toggle('mpGuest',!!friend);
  const add=id('pfAddFriend'),isFriend=friend&&!!friend.uid&&friend.uid!==FB.user?.uid&&
    (add?.textContent.includes('صديقك')||FR.list().some(f=>f.uid===friend.uid));
  actions.prepend(dm);dm.hidden=!isFriend;
  if(add)add.classList.toggle('mpAlready',!!isFriend);
  overview.prepend(rank);
  if(friend)overview.prepend(actions);
  id('pfAva').setAttribute('aria-label',friend?'صورة اللاعب':'تعديل الاسم والصورة');
  id('pfAva').setAttribute('role',friend?'img':'button');id('pfAva').tabIndex=friend?-1:0;
  id('pfAva').onkeydown=e=>{if(!viewedProfile&&['Enter',' '].includes(e.key)){e.preventDefault();openEditor()}};
 }
 function feedback(box,up){
  if(!box||!overview)return;
  if(box.parentNode!==overview)overview.append(box);
  badge.hidden=!Number.isSafeInteger(up);
  if(!badge.hidden){badge.textContent='♥ '+up.toLocaleString('en-US');badge.setAttribute('aria-label',up+' إعجاب')}
 }
 function menu(items){
  if(viewedProfile){
   const out=[];
   if(!dm.hidden)out.push({k:'chat',label:'مراسلة',go:()=>dm.click()});
   const b=id('pfAddFriend');
   if(b&&b.style.display!=='none'&&!b.disabled&&!b.classList.contains('mpAlready'))out.push({k:'friends',label:'إضافة صديق',go:()=>b.click()});
   if(id('pfReport')?.style.display!=='none')out.push({k:'help',label:'إبلاغ عن الحساب',go:report});
   return out.length?out:items.filter(a=>a.k==='help');
  }
  return [{k:'preferences',label:'تفضيلات اللعب',go:()=>id('mjModeOpen').click()},...items.filter(a=>['inbox','help'].includes(a.k))];
 }
 const prefKey='mj.table.preferences.v1';
 const rows=[
  ['format','اتجاه اللعب',[['auto','تلقائي'],['portrait','طولي'],['landscape','عرضي']]],
  ['paper','لون الورق',[['ivory','عاجي'],['snow','أبيض'],['aged','معتّق']]],
  ['speed','سرعة الورق',[['0.68','بطيئة'],['1','طبيعية'],['1.55','سريعة']]],
  ['hands','ظهور اليد عند اللعب',[['true','مفعّل'],['false','متوقف']]]
 ];
 const prefs={format:'auto',speed:'1',paper:'ivory',hands:'true'};
 try{const v=JSON.parse(localStorage.getItem(prefKey));for(const [k,,values] of rows)if(values.some(([s])=>s===v?.[k]))prefs[k]=v[k]}catch(_){}
 function setPref(k,v){
  if(!rows.find(row=>row[0]===k)?.[2].some(([s])=>s===String(v)))return;
  prefs[k]=String(v);try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch(_){}
  draw();window.dispatchEvent(new CustomEvent('mj-pref-change',{detail:{key:k}}));
 }
 const picker=id('mjModeDialog'),settings=txt('div','','mpPrefs');
 function draw(){
  settings.hidden=!window.MJReal?.enabled();
  for(const btn of settings.querySelectorAll('[data-pref]'))btn.setAttribute('aria-pressed',String(prefs[btn.dataset.pref]===btn.value));
  if(picker){picker.dataset.paper=prefs.paper;picker.dataset.mpView=settings.hidden?'classic':'real';}
 }
 if(picker){
  id('mjModeTitle').textContent='تفضيلات اللعب';
  for(const [k,label,options] of rows){
   const group=txt('div','','mpOptions');group.setAttribute('role','group');group.setAttribute('aria-label',label);
   for(const [v,t] of options){const b=click(t,()=>setPref(k,v));b.dataset.pref=k;b.value=v;group.append(b)}
   settings.append(txt('b',label),group);
  }
  id('mjCurrentRoom').after(settings);
  settings.after(click('تم',()=>picker.close(),'mpGold mpDone'));
  draw();window.addEventListener('mj-real-change',draw);
 }
 function chatMenu(){
  const peer=CHAT_DM;
  if(!peer?.uid)return;
  const d=panel(peer.name||'المحادثة الخاصة');
  d.append(click('حذف المحادثة',()=>{d.close();if(CHAT_DM?.uid===peer.uid)id('chClearBtn').click()},'mpDanger'),click('رجوع للمحادثة',()=>d.close(),'mpGold'));
  d.showModal();
 }
 const chatCap=id('chTitle');
 if(chatCap){
  const btn=click('•••',chatMenu,'mpChatMenu');btn.setAttribute('aria-label','خيارات المحادثة');
  const update=()=>{if(id('chat').dataset.chatMode==='dm'&&!chatCap.contains(btn))chatCap.append(btn)};
  new MutationObserver(update).observe(chatCap,{childList:true});
 }
 window.MajlisUI={ask,profile,feedback,password,openEditor,menu,setPref,prefs};
 window.dispatchEvent(new CustomEvent('mj-pref-change',{detail:{key:'format'}}));
})();
