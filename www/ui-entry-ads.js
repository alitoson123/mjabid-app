/* Shared entry allowance. The native rewarded-ad grant and dismissal must both be confirmed. */
(function(root){
 'use strict';
 root.MajabeedEntryAds={
  create({getUser,isNative=()=>!!root.Capacitor?.isNativePlatform?.(),isExempt=async()=>false,exempt=()=>false,chooseEntry=async()=>'watch',openStore=()=>{},showAd=async()=>false,onAdUnavailable=()=>{},onCheckUnavailable=()=>{},storage=()=>root.localStorage,onChange=()=>{}}){
   const memory=new Map(),unsaved=new Set(),prefix='mj-entry-ads-v398:';let busy=false;
   const user=()=>{try{const uid=getUser();return typeof uid==='string'&&uid?uid:null;}catch(_){return null;}};
   const native=()=>{try{return isNative()===true;}catch(_){return false;}};
   const freeMember=()=>{try{return exempt()===true;}catch(_){return false;}};
   function remaining(uid){
    if(!uid)return 2;if(unsaved.has(uid))return memory.get(uid)??2;
    try{const value=storage().getItem(prefix+uid),count=/^[012]$/.test(value??'')?Number(value):2;memory.set(uid,count);return count;}
    catch(_){return memory.get(uid)??2;}
   }
   function notify(){try{onChange();}catch(_){}}
   function save(uid,count){memory.set(uid,count);try{storage().setItem(prefix+uid,String(count));unsaved.delete(uid);}catch(_){unsaved.add(uid);}notify();}
   function snapshot(){const uid=user(),count=remaining(uid),platform=native(),member=freeMember();return {remaining:count,due:!!uid&&platform&&!member&&count===0,exempt:member,native:platform,busy};}
   function afterAdForeground(){
    const doc=root.document;
    if(!doc?.hidden)return Promise.resolve();
    // Native dismissal may precede the WebView's resume/visibility event.
    // Keep this new entry pending; never create its seat while still hidden.
    return new Promise(resolve=>{
     const ready=()=>{if(doc.hidden)return;doc.removeEventListener('visibilitychange',ready);doc.removeEventListener('resume',ready);root.removeEventListener('pageshow',ready);resolve();};
     doc.addEventListener('visibilitychange',ready);doc.addEventListener('resume',ready);root.addEventListener('pageshow',ready);ready();
    });
   }
   async function run(work,{isCurrent=()=>true,beforeStore=()=>{},showNotice}={}){
    const uid=user(),current=()=>{try{return user()===uid&&isCurrent()!==false;}catch(_){return false;}};
    if(busy||!uid||typeof work!=='function'||!current())return false;
     if(root.MajabeedAdSafety?.beforeEntry()===false)return false;
    busy=true;notify();
    try{
     const platform=native(),started=Date.now();let member=false,known=true;
     if(platform){try{member=(await isExempt())===true;}catch(_){known=false;}}
     if(!current())return false;
     const count=remaining(uid);
      // A failed Plus lookup is not an exemption. At zero there is no
      // allowance to spend. Retry transient errors once, never charge a
      // confirmed member, and leave both the seat and counter untouched.
      if(platform&&!known&&count===0){
        if(freeMember()){member=true;known=true;}
        else if(Date.now()-started<4000&&!root.document?.hidden){
          try{member=(await isExempt())===true;known=true;}catch(_){}
        }
        if(!current()||root.document?.hidden)return false;
        if(!known){try{onCheckUnavailable(showNotice);}catch(_){}return false;}
      }
      const charged=platform&&known&&!member;
     if(charged&&count===0){
      // Declining the offer is not an ad failure: it must never admit a player.
      let choice='cancel';try{choice=await chooseEntry({isCurrent:current});}catch(_){}
      if(!current())return false;
      if(choice==='store'){await beforeStore();await openStore();return false;}
      if(choice!=='watch')return false;
       let earned=false;try{earned=(await showAd({isCurrent:current}))===true;}catch(_){}
      if(user()!==uid)return false;
      // Failed or cancelled native presentation cannot reserve a seat or start a paid entry.
      if(!earned){
        // Native Back can dismiss before the WebView resumes. Keep the warning on the active route.
        if(current()&&root.document?.hidden)await afterAdForeground();
        if(current())try{onAdUnavailable(showNotice);}catch(_){}
        return false;
      }
      // A completed ad earns two future entries, including when the pending
      // destination was cancelled while it played. A failed ad earns none.
      save(uid,2);
      if(!current())return false;
      await afterAdForeground();
      if(!current())return false;
       if(root.MajabeedAdSafety?.beforeEntry()===false)return false;
       return (await work())!==false&&user()===uid;
     }
      if(root.MajabeedAdSafety?.beforeEntry()===false)return false;
      const accepted=(await work())!==false;
     if(!accepted||user()!==uid)return false;
     // The destination may now be a live game or an open list; do not use its
     // pre-entry guard after acceptance. Rejected work must return false.
     if(charged)save(uid,Math.max(0,count-1));
     return true;
    }finally{busy=false;notify();}
   }
   return {snapshot,run,get busy(){return busy;}};
  }
 };
})(window);
