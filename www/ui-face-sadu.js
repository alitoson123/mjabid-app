/* Face-to-face amounts come from the selected server quote and the settled receipt. */
window.MajabeedFace=(()=>{
  const digits=new Intl.NumberFormat('en-US');
  const number=n=>digits.format(n);
  const coin='<img src="ui-art/gold-coin.svg" class="faceCoin" alt="">';
  const amount=n=>'<bdi>'+number(n)+'</bdi>';
  function presence(value){
    return value===0||value===1?'<span>يبحث<span> الآن</span></span> '+amount(value):'<span class="faceCountPending">جارٍ تحديث العدد</span>';
  }
  const stacks={500:1,1000:2,1500:3,2000:4,3000:4,4000:5,5000:5};
  const goldArt='<svg viewBox="0 0 36 36" aria-hidden="true"><use href="#nCoinArt"></use></svg>';
  function goldPile(fee){
    return '<span class="facePile" aria-hidden="true">'+goldArt.repeat(stacks[fee]||1)+'</span>';
  }
  function tier(t,selected,count){
    return '<button type="button" class="faceTier" aria-pressed="'+selected+'" data-rk="'+t.mode+'">'+goldPile(t.fee)+
      '<span class="faceTierEntry"><strong>'+amount(t.fee)+' ذهب</strong><span>'+(t.matchRules===2?'جائزتك ':amount(t.goal)+' نقطة · الجائزة ')+amount(t.win)+'</span></span>'+
      '<small class="faceWaiting" data-presence="'+t.mode+'">'+presence(count)+'</small>'+
      '<span class="faceChoice" aria-hidden="true">'+(selected?'<svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>':'اختيار')+'</span></button>';
  }
  function terms(t){
    return '<div class="faceTerms">'+[['الدخول',t.fee,'ذهب'],t.matchRules===2?['المواجهة',1,'ضد 1']:['الهدف',t.goal,'نقطة'],['جائزة الفائز',t.win,'ذهب']].map(([label,n,unit])=>'<div><small>'+label+'</small><b>'+amount(n)+' '+unit+'</b></div>').join('')+'</div>';
  }
  function matchup(left,right){
    return '<div class="faceDuo">'+left+'<b class="faceVs">ضد</b>'+right+'</div>';
  }
  function matchPreview(t,count){
    return '<div class="facePot"><div><small>جائزة الفائز</small><strong>'+amount(t.win)+' ذهب</strong></div><span class="facePotArt" aria-hidden="true"></span></div>'+
      '<dl class="faceSlip"><div><dt>'+(t.matchRules===2?'دخولك':'دخول كل لاعب')+'</dt><dd>'+goldArt+amount(t.fee)+' ذهب</dd></div>'+
      (t.matchRules===2?'<div><dt>الفوز</dt><dd>الأعلى نقاطًا بنهاية الجولة</dd></div>':'<div><dt>هدف الفوز</dt><dd>'+amount(t.goal)+' نقطة</dd></div>')+
      '<div><dt>البحث في هذه الفئة</dt><dd data-presence="face-'+Number(t.fee)+'">'+presence(count)+'</dd></div></dl>';
  }
  function prize(r){
    if(!r||!Number.isSafeInteger(r.goldDelta)||r.goldDelta<0)return '<p class="mtStatus" role="status">جارٍ تأكيد الجائزة…</p>';
    if(r.draw)return '<p class="mtNote">تعادل · أُعيد الذهب للاعبين</p>';
    if(!r.won)return '<p class="mtNote">'+(r.forfeited?'انتهت مشاركتك بالانسحاب':'حظ أوفر في المواجهة القادمة')+'</p>';
    return '<p class="facePrize" role="status">'+coin+'<span>ربحت <strong>'+amount(r.goldDelta)+'</strong> ذهب</span></p>';
  }
  return {number,presence,tier,terms,matchup,matchPreview,prize};
})();
