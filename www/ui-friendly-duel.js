/* Friendly duel presentation. All scores, captures and challenge decisions come from the room. */
window.UIFriendlyDuel=(()=>{
  const by=id=>document.getElementById(id);
  function room(id){return typeof id==='string'&&/^d1-[a-z0-9]{8,32}$/.test(id)}
  function choose(four){
    if(by('duelFormat'))return;
    const d=document.createElement('dialog');d.id='duelFormat';d.dir='rtl';d.setAttribute('aria-labelledby','duelTitle');
    d.innerHTML='<section><button class="duelClose" aria-label="إغلاق">×</button><h2 id="duelTitle">طاولة ودية</h2><p>اختر عدد اللاعبين</p><button data-format="four"><b>٢ ضد ٢</b><span>٤ لاعبين · فريقان</span></button><button data-format="duel"><b>١ ضد ١</b><span>لاعبان · مع صديق أو بوت</span></button></section>';
    const trigger=document.activeElement;
    document.body.append(d);d.addEventListener('close',()=>{d.remove();trigger?.focus();},{once:true});
    d.onclick=e=>{
      const choice=e.target.closest('button');
      if(!choice&&e.target!==d)return;
      const terms=window.MajabeedFriendlyEditor?.creationTerms?.();
      if(choice?.dataset.format&&window.Mj344&&!terms)return;
      d.close();
      if(choice?.dataset.format==='four')four();
      if(choice?.dataset.format==='duel'){
        const id='d1-'+crypto.randomUUID().replace(/-/g,'').slice(0,16);
        if(terms)window.Mj344.rememberRoom(id,terms);
        window.MajabeedSessionPreferences?.beginMajabeed(id);
        history.replaceState(null,'',location.pathname+'?room='+id);ONL.pendingTier=null;ONL.pendingMode=null;enterOnline();
      }
    };d.showModal();
  }
  function paint(){
    by('onl').classList.toggle('faceSaduTable',!!(ONL.active&&ONL.cup?.face));
    const friendly=ONL.active&&room(ONL.room);
    by('onl').classList.toggle('friendlyDuel',!!(friendly||ONL.active&&ONL.cup?.face));
    if(friendly&&ONL.status==='lobby'){
      by('onlWait').querySelector('h2').textContent='جلسة ودّية · ١ ضد ١';
      by('onlWait').querySelector('.sub').textContent=ONL.lobby?.ios344||ONL.friendlyEconomy?.ios344?'الدخول مجاني · بدون جوائز':'إنشاء ودخول مجانيان';
    }
  }
  return {room,choose,paint,
    at(s,i,k){return s.length===2?(k%2?null:s[(i+k/2)%2]):s[(i+k)%4]},
    pos(s,i,k){return ((k-i+s.length)%s.length)*(s.length===2?2:1)}
  };
})();
MajabeedRenderPipeline.registerOnline('friendly-duel',990,next=>function(...args){
  document.getElementById('onl').classList.toggle('friendlyDuel',ONL.active&&UIFriendlyDuel.room(ONL.room));
  const value=next.apply(this,args);UIFriendlyDuel.paint();return value;
});
