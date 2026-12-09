/* Face-to-face amounts come from the selected server quote and the settled receipt. */
window.MajabeedFace=(()=>{
  const digits=new Intl.NumberFormat('en-US');
  const number=n=>digits.format(n);
  const coin='<img src="ui-art/gold-coin.svg" class="faceCoin" alt="">';
  const amount=n=>'<bdi>'+number(n)+'</bdi>';
  function presence(value){
    return value===0||value===1?'يبحث الآن '+amount(value):'جارٍ تحديث العدد';
  }
  const stacks={500:[1],1000:[3],2000:[3,2],3000:[5,3],4000:[5,4,2],5000:[7,5,4]};
  function goldPile(fee){
    const heights=stacks[fee]||[1],step=19;
    const left=(76-26-(heights.length-1)*step)/2;
    const coins=heights.map((height,column)=>Array.from({length:height},(_,layer)=>
      '<i style="left:'+(left+column*step)+'px;bottom:'+(5+layer*4+(column%2)*2)+'px"></i>').join('')).join('');
    return '<span class="facePile" aria-hidden="true">'+coins+'</span>';
  }
  function tier(t,selected,count){
    return '<button type="button" class="faceTier" aria-pressed="'+selected+'" data-rk="'+t.mode+'">'+goldPile(t.fee)+
      '<span class="faceTierEntry"><strong>'+amount(t.fee)+' ذهب</strong><span>الهدف '+amount(t.goal)+' نقطة</span></span>'+
      '<span class="faceTierReward"><b>الجائزة '+amount(t.win)+'</b><small data-presence="'+t.mode+'">'+presence(count)+'</small></span></button>';
  }
  function terms(t){
    return '<div class="faceTerms">'+[['الدخول',t.fee,'ذهب'],['الهدف',t.goal,'نقطة'],['جائزة الفائز',t.win,'ذهب']].map(([label,n,unit])=>'<div><small>'+label+'</small><b>'+amount(n)+' '+unit+'</b></div>').join('')+'</div>';
  }
  function matchup(left,right){
    return '<div class="faceDuo">'+left+'<b class="faceVs">ضد</b>'+right+'</div>';
  }
  function matchPreview(t,count){
    return '<div class="facePot"><div><small>جائزة الفائز</small><strong>'+amount(t.win)+' ذهب</strong></div>'+goldPile(t.fee)+'</div>'+
      '<dl class="faceSlip"><div><dt>دخول كل لاعب</dt><dd>'+coin+amount(t.fee)+' ذهب</dd></div>'+
      '<div><dt>هدف الفوز</dt><dd>'+amount(t.goal)+' نقطة</dd></div>'+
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
