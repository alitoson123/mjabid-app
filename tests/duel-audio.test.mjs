import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';

const card={id:3,rank:10,suit:'♣',by:'p0'};
function fixture(size){
  let drops=0;
  const seats=Array.from({length:size},(_,i)=>'p'+i);
  const view={seats,handCounts:{p0:1},piles:{},field:[]};
  const ONL={active:true,stateReady:true,status:'playing',room:'room',you:'p0',view,sessionMatch:'room|1'};
  const document={hidden:false,addEventListener(){},getElementById:id=>id==='onl'?{dataset:{},classList:{contains:()=>false}}:null};
  const window={addEventListener(){},GameSoundManager:{playActionSound(){drops++;}}};
  vm.runInNewContext(webSource('ui-majabeed-finale.js'),{ONL,document,window,setTimeout:()=>1,clearTimeout(){}});
  const msg={type:'state',status:'over',now:100,sessionMatch:'room|1',view:{...view,field:[]},
    finalAction:{at:100,id:'end',version:1,kind:'throw',beforeView:view,card,actor:'p0',fieldBeforeCleanup:[card],sweptField:[]}};
  return {api:window.MajabeedFinale,msg,ONL,document,drops:()=>drops};
}
test('two-seat field throws sound once per visible addition without announcing a rank',()=>{
  const f=fixture(2),msg={...f.msg,status:'playing',view:{...f.ONL.view,field:[card]}};
  f.ONL.stateReady=false;f.api.receive(msg);f.ONL.stateReady=true;
  f.document.hidden=true;f.api.receive(msg);f.document.hidden=false;
  f.api.receive({...msg,sessionMatch:'other'});
  f.api.receive({...msg,view:{...msg.view,field:[{...card,by:undefined}]}});
  assert.equal(f.drops(),0);
  f.api.receive(msg);f.ONL.view=msg.view;f.api.receive(msg);
  assert.equal(f.drops(),1);
});
test('duels and four-seat games show the terminal throw once, only duels add the thump',()=>{
  for(const size of [2,4]){
    const f=fixture(size);
    if(size===4){f.api.receive({...f.msg,status:'playing',view:{...f.ONL.view,field:[card]}});assert.equal(f.drops(),0);}
    f.api.receive(f.msg);f.ONL.status='over';f.api.receive(f.msg);
    assert.equal(f.api.presentation().view.field.at(-1).id,card.id);
    assert.equal(f.drops(),size===2?1:0);
  }
  const stale=fixture(2);stale.api.receive({...stale.msg,now:30000});assert.equal(stale.drops(),0);
});
test('friendly duel win plays just the chime, standard win and duel loss keep both clips',async()=>{
  for(const [friendlyDuel,won,expected] of [[true,true,['win.wav']],[false,true,['win.wav','round_win.mp3']],[true,false,['lose.wav','round_lose.mp3']]]){
    const host={classList:{contains:()=>false}},paths=[];
    const window={addEventListener(){}},document={hidden:false,addEventListener(){},getElementById:()=>host};
    const context={window,document,ONL:{status:'over',room:'r'},UI_RESULT:{},FB:{user:null},
      uiAudioBlocked:()=>false,fetch:async path=>{paths.push(path.split('/').at(-1));return {};},uiAudioResponseBytes:async()=>0,
      ac:()=>({state:'running',decodeAudioData:async()=>0,createBufferSource:()=>({connect(){},disconnect(){},start(){this.onended();}}),createGain:()=>({gain:{},connect(){},disconnect(){}})})};
    vm.runInNewContext(webSource('ui-match-ticket.js').replace('window.MajabeedTicket={','window.audioTest={sound,slots};window.MajabeedTicket={'),context);
    const {sound,slots}=window.audioTest;
    const model={scope:'online',uid:null,room:'r',key:'a',host,friendlyDuel,won};
    slots.online=model;await sound(model);await sound(model);
    assert.deepEqual(paths,expected);
  }
});
