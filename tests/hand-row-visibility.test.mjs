import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {coreSource,webSource} from './helpers/source.mjs';

const clean=s=>s.replace(/\r/g,'');
const source=clean(webSource('ui-table-realism.js')),core=clean(coreSource()),hud=clean(webSource('ui-table-hud-v389.js'));
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const digest=s=>createHash('sha256').update(s).digest('hex');
// Immutable reference extracted from the delivered 2.2.65 package, not from current code.
const GOLDEN_HAND=" function handMetrics(count,width=innerWidth,height=innerHeight){\n  if(count>10){\n   const tiny=height<=620,short=height<=740,cardW=tiny?52:short||width<350?58:62;\n   const cardH=Math.round(cardW*101/72*10)/10,stepY=tiny?31:short?44:54,top=tiny?1:short?3:4,bottom=tiny?4:short?5:6;\n   return {cardW,cardH,stepY,top,block:Math.ceil(top+stepY+cardH+bottom),zoom:tiny?1.04:1.06};\n  }\n  return {cardW:72,cardH:101,stepY:0,block:117};\n }\n const rowHeight=(count=ONL.view?.myHand?.length||16,width=document.getElementById('oHand')?.clientWidth||innerWidth)=>handMetrics(count,width).block;\n function handCorner(el,card){\n  let corner=el.querySelector(':scope > .uiHandCorner');\n  if(!corner){corner=document.createElement('span');corner.className='uiHandCorner';corner.setAttribute('aria-hidden','true');corner.append(document.createElement('b'),document.createElement('small'));el.append(corner);}\n  const rank=Number(el.dataset.rank),name=rank===99?'★':({11:'J',12:'Q',13:'K',14:'A'}[rank]||String(rank));\n  corner.children[0].textContent=name;corner.children[1].textContent=rank===99?'★':card?.suit||'';\n }\n function overlapLayout(el,count,cards,host){\n  const width=el.clientWidth||host?.clientWidth||innerWidth,m=handMetrics(count,width),topCount=Math.ceil(count/2),rows=[topCount,count-topCount];\n  for(const [name,value]of Object.entries({'--ui-hand-card-w':m.cardW,'--ui-hand-card-h':m.cardH,'--ui-hand-block':m.block}))host?.style.setProperty(name,value+'px');\n  host?.style.setProperty('--ui-hand-zoom',String(m.zoom));\n  const handRect=el.getBoundingClientRect(),scale=handRect.width/(el.clientWidth||1)||1;\n  const avoidRails=innerHeight<=740;\n  const piles=avoidRails?[...host.querySelectorAll(host.id==='onl'?'#oSeatL .pileBox,#oSeatR .pileBox':'#seatL .pileBox,#seatR .pileBox')].filter(p=>p.querySelector('.card')).map(p=>p.getBoundingClientRect()):[];\n  const bounds=rows.map((n,row)=>{\n   let left=12,right=width-12;const top=handRect.top+(m.top+row*m.stepY)*scale,bottom=top+m.cardH*scale;\n   for(const pile of piles){\n    if(bottom<=pile.top-4||top>=pile.bottom+4)continue;\n    if(pile.left+pile.width/2<handRect.left+handRect.width/2)left=Math.max(left,(pile.right-handRect.left)/scale+8);\n    else right=Math.min(right,(pile.left-handRect.left)/scale-8);\n   }\n   return {left,right,step:n>1?Math.min(44,(right-left-m.cardW)/(n-1)):0};\n  });\n  const source=host?.id==='onl'?(window.MajabeedFinale?.presentation()?.view?.myHand||ONL.view?.myHand||[]):G.players?.[0]?.hand||[];\n  const byId=new Map(source.map(c=>[String(c.id),c]));\n  cards.forEach((c,i)=>{const row=i<topCount?0:1,col=row?i-topCount:i,n=rows[row],b=bounds[row];\n   c.style.setProperty('--ui-row-x',((b.left+b.right-m.cardW)/2+((n-1)/2-col)*b.step)+'px');\n   c.style.setProperty('--ui-row-y',(m.top+row*m.stepY)+'px');\n   // In RTL, the first/right card is painted above its left neighbour, leaving its rank corner exposed.\n   c.style.setProperty('--ui-row-order',String(row*30+n-col));\n   c.style.setProperty('--ui-card-selected-order',String(row?500:29));\n   c.style.setProperty('--ui-card-lift',(row?Math.max(0,Math.min(18,m.stepY-32)):20)+'px');\n   c.style.setProperty('--ui-card-bid-lift',(row?Math.max(0,Math.min(10,m.stepY-32)):10)+'px');\n   handCorner(c,byId.get(c.dataset.id));\n  });\n }\n function handLayout(el,count){\n  const cards=[...el.querySelectorAll(':scope > .card')],double=count>10,host=el.closest('#onl,#game');\n  el.classList.toggle('uiFullHand',double);host?.classList.toggle('uiFullHand',double);\n  el.classList.toggle('uiTwoRowHand',double);host?.classList.toggle('uiDoubleHand',double);\n  if(double){overlapLayout(el,count,cards,host);return;}\n  // Restore the original one-row cards, including friendly-room sizing and overlap.\n  for(const name of ['--ui-hand-card-w','--ui-hand-card-h','--ui-hand-block','--ui-hand-lift','--ui-hand-zoom'])host?.style.removeProperty(name);\n  for(const name of ['--ui-hand-inset-left','--ui-hand-inset-right'])el.style.removeProperty(name);\n  for(const c of cards){for(const name of ['--ui-row-x','--ui-row-y','--ui-row-order','--ui-card-lift','--ui-card-bid-lift','--ui-card-selected-order'])c.style.removeProperty(name);c.querySelector(':scope > .uiHandCorner')?.remove();}\n  oldSpacing(el,count);\n }\n";
const GOLDEN_SPACING="function applyHandSpacing(handEl,count){\n  const cardW=72, avail=(handEl.clientWidth||Math.min(430,window.innerWidth||390))-12;\n  let step=count>1?(avail-cardW)/(count-1):cardW;\n  step=Math.max(26,Math.min(cardW+12,step));\n  handEl.style.setProperty('--ov',((step-cardW)/2)+'px');\n}\n\n";
const GOLDEN_SORT="function sortHandPriority(cards){\n  const counts={};\n  for(const c of cards)counts[c.rank]=(counts[c.rank]||0)+1;\n  const tier=c=>c.rank===JOKER?0:(counts[c.rank]>=2?1:2); // 0=جوكر (أولوية مطلقة)، 1=رتبة مكررة، 2=فريدة\n  return [...cards].sort((a,b)=>{\n    const ta=tier(a),tb=tier(b);\n    if(ta!==tb)return ta-tb; // المجموعة الأعلى أولوية أولاً بصرف النظر عن قيمة الرتبة\n    return b.rank-a.rank;    // ضمن نفس المجموعة: تنازلي بالرتبة كالمعتاد\n  });\n}\n";
const actualHand=cut(source,' function handMetrics(',' const oldSpacing=');
const actualSpacing=cut(core,'function applyHandSpacing(','function render(){');
const actualSort=cut(core,'function sortHandPriority(','const rankAr=');
const viewports=[[320,568],[349,620],[350,621],[375,667],[390,740],[390,741],[390,844],[430,932]];
const cards=Array.from({length:20},(_,i)=>({id:'h'+i,rank:[99,14,7,14,13,7,99,12,8,11,6,10,5,9,4,3,2,8,6,5][i],suit:['♠','♥','♣','♦'][i%4],...(i===0?{jokerSkin:'wolf'}:i===6?{jokerSkin:'burnt'}:{})}));
function style(){const values={};return {values,setProperty:(k,v)=>{values[k]=String(v);},removeProperty:k=>{delete values[k];},getPropertyValue:k=>values[k]||''};}
function classes(initial=[]){const set=new Set(initial);return {set,contains:n=>set.has(n),add:n=>set.add(n),remove:n=>set.delete(n),toggle(n,on){if(on===undefined)on=!set.has(n);if(on)set.add(n);else set.delete(n);}};}
function node(){const n={style:style(),children:[],dataset:{},className:'',classList:classes(),textContent:'',setAttribute(){},append(...items){items.forEach(item=>{item.parent=this;this.children.push(item);});},appendChild(item){this.append(item);},remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},querySelector(){return this.children.find(c=>c.className==='uiHandCorner')||null;}};return n;}
function fixture(reference,[width,height],route='four',rails=false){
 const host={id:route==='local'?'game':'onl',style:style(),classList:classes(),clientWidth:width};
 const el={id:route==='local'?'hand':'oHand',style:style(),classList:classes(),clientWidth:width,cards:[],closest:()=>host,
  getBoundingClientRect:()=>({left:0,top:height-220,width}),querySelectorAll:selector=>{assert.equal(selector,':scope > .card');return el.cards;}};
 const pile=(left,right)=>({querySelector:()=>true,getBoundingClientRect:()=>({left,right,top:height-220,bottom:height-130,width:right-left})});
 host.querySelectorAll=()=>rails?[pile(0,55),pile(width-55,width)]:[];
 const c=vm.createContext({JOKER:99,innerWidth:width,innerHeight:height,ONL:{view:{myHand:[]}},G:{players:[{hand:[]}]},window:{},root:host,
  document:{createElement:node,getElementById:()=>el},getComputedStyle:()=>({getPropertyValue:()=> '72'})});
 vm.runInContext((reference?GOLDEN_SPACING:actualSpacing)+'\nconst oldSpacing=applyHandSpacing;\n'+(reference?GOLDEN_HAND:actualHand)+(reference?GOLDEN_SORT:actualSort),c);
 const kept=new Map();
 function set(input){const ordered=Array.from(c.sortHandPriority(input));c.ONL.view.myHand=[...input].reverse();c.G.players[0].hand=[...input].reverse();el.cards=ordered.map(card=>{
   if(!kept.has(card.id)){const n=node();n.dataset={id:card.id,rank:String(card.rank)};kept.set(card.id,n);}return kept.get(card.id);
  });c.handLayout(el,ordered.length);
  return {host:{...host.style.values},hand:{...el.style.values},classes:[...el.classList.set].sort(),hostClasses:[...host.classList.set].sort(),cards:el.cards.map(n=>({id:n.dataset.id,style:{...n.style.values},corner:n.querySelector()?.children.map(n=>n.textContent)||null}))};}
 return {c,el,host,set};
}

test('hand metrics and row geometry are the frozen 2.2.65 reference; sorting and single-row spacing remain unchanged',()=>{
 assert.equal(digest(actualHand),digest(GOLDEN_HAND));
 assert.equal(digest(actualSpacing),digest(GOLDEN_SPACING));
 assert.equal(digest(actualSort),digest(GOLDEN_SORT));
});
test('all counts 0 through 20 match 2.2.65 at every viewport and table size while increasing',()=>{
 for(const viewport of viewports)for(const route of ['four','local'])for(const rails of [false,true]){
  const actual=fixture(false,viewport,route,rails),reference=fixture(true,viewport,route,rails);
  for(let count=0;count<=20;count++)assert.deepEqual(actual.set(cards.slice(0,count)),reference.set(cards.slice(0,count)),`${viewport}/${route}/${rails}/${count}`);
 }
});
test('decreasing through 20 to 0 restores exact 2.2.65 row splits, spacing, corner cleanup and selected-card layers',()=>{
 for(const viewport of viewports)for(const route of ['four','local']){
  const actual=fixture(false,viewport,route,true),reference=fixture(true,viewport,route,true);
  for(let count=20;count>=0;count--)assert.deepEqual(actual.set(cards.slice(0,count)),reference.set(cards.slice(0,count)),`${viewport}/${route}/${count}`);
 }
});
test('draw/play transitions around the row threshold match 2.2.65 even when duplicate priorities change',()=>{
 for(const viewport of viewports)for(const route of ['four','local']){
  const actual=fixture(false,viewport,route),reference=fixture(true,viewport,route);
  for(const indices of [[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[0,1,2,3,4,6,7,8,9,10,11],[0,1,2,3,4,6,7,8,9,10],[0,1,2,3,4,6,7,8,9],[0,1,2,3,4,6,7,8,9,17,18,19],[0,1,2,3,4,6,7,8,9,17,18,19,10,11,12,13]]){
   const hand=indices.map(i=>cards[i]);assert.deepEqual(actual.set(hand),reference.set(hand),`${viewport}/${route}/${hand.length}`);
  }
 }
});
test('exact duplicate faces cannot introduce special horizontal spacing absent from 2.2.65',()=>{
 for(const count of [11,12,15,16,20]){
  const actual=fixture(false,[390,844]);const repeated=cards.slice(0,count).map(c=>({...c,rank:7,suit:'♥'}));
  const distinct=actual.set(cards.slice(0,count)).cards.map(c=>c.style['--ui-row-x']);
  assert.deepEqual(actual.set(repeated).cards.map(c=>c.style['--ui-row-x']),distinct);
 }
});
