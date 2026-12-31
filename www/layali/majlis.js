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
   if(yes==='تسجيل الخروج'||yes==='إرسال البلاغ'){
    d.classList.add('mpAccountConfirm');
    d.dataset.action=yes==='تسجيل الخروج'?'logout':'report';
   }
   d.append(txt('p',description));
   const input=field?document.createElement('textarea'):null;
   if(input){
    input.placeholder='سبب البلاغ (اختياري)';
    input.maxLength=field.maxLength;
    input.setAttribute('aria-label',input.placeholder);
    const count=txt('small','','mpReasonCount');
    count.dir='ltr';
    const update=()=>{count.textContent=input.value.length+' / '+input.maxLength;};
    input.addEventListener('input',update);update();
    d.append(input,count);
   }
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
  const owner=FB.user?.uid,generation=UI_COST.generation,d=panel('تعديل الملف'),original=localStorage.getItem('wb-name')||'';
  let avatar=myAvatar(),chosen=null,serial=0,saving=false;
  d.classList.add('mpEditor');d.id='avPicker';
  d.insertAdjacentHTML('beforeend','<div class="mpEditLine"><div id="mpPortrait"></div><label>اسمك على الطاولة<input dir="auto" id="mpDisplayName" maxlength="14" autocomplete="off" required></label></div><button id="avUploadBtn" type="button">رفع صورة من الجهاز</button><input id="avUploadInput" hidden type="file" accept="image/*"><div id="avFreeGrid"></div><p id="mpSaveNote" role="status"></p><button class="mpGold" id="mpSave" type="button">حفظ التغييرات</button>');
  const field=key=>d.querySelector('#'+key);
  const input=field('mpDisplayName'),grid=field('avFreeGrid'),upload=field('avUploadInput'),photo=field('mpPortrait'),save=field('mpSave'),note=field('mpSaveNote');
  input.value=original;field('avUploadBtn').onclick=()=>upload.click();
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
  const sameAccount=()=>owner===FB.user?.uid&&generation===UI_COST.generation;
  const valid=()=>d.open&&sameAccount()&&!viewedProfile&&!prof.classList.contains('hidden');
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
   }catch(_){
    if(!sameAccount())return;
    if(changed){
     if(localStorage.getItem('wb-name')===name)localStorage.setItem('wb-name',original);
     if(myAvatar()===avatar)localStorage.setItem('wb-avatar',before);
    }
    note.textContent='لم يتأكد حفظ التغييرات. حاول مجددًا.';
    return;
   }finally{saving=false;d.querySelectorAll('button,input').forEach(b=>b.disabled=false)}
   if(!sameAccount())return;
   if(owner)UI_COST.docs.delete(owner+':players/'+owner);
   if(name!==original)uiSyncProfileName(name);
   const reopen=valid();
   if(d.open)d.close();
   refreshHome();
   if(reopen)openProfile();
   if(reopen&&name!==original)toast2('تم حفظ الاسم');
  };
  paint();d.showModal();
 }
 const prof=id('profile'),overview=id('pfPanelOverview'),rank=id('pfRankProgress'),actions=id('pfProfileActions');
 const title=overview.querySelector('.pfSectionHeading');
 const badge=txt('span','', 'mpLikes');badge.hidden=true;(id('pfMeta').querySelector('.pfUserLine')||id('pfMeta')).append(badge);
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
  actions.classList.toggle('mpFriendView',!!isFriend);
  if(!dm.querySelector('svg'))dm.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 14a4 4 0 0 1-4 4h-5l-6 3v-3a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4zM7 9h8m-8 4h5"/></svg>');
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
 return items.filter(a=>['inbox','help'].includes(a.k));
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
 window.MajlisUI={ask,profile,feedback,password,openEditor,menu};
})();
