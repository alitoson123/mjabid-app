const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {virtualClock,installedAudio}=require('./helpers/audio.cjs');
const web=process.env.MAJABEED_WEB_ROOT||path.resolve(__dirname,'../www'),source=fs.readFileSync(path.join(web,'ui-baloot.js'),'utf8');
function cut(a,b){const start=source.indexOf(a),end=source.indexOf(b,start+a.length);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
test('project selection is silent before the turn; declaration goes out once on the first turn',async()=>{
 const moves=[],g={id:'match',round:1,phase:'play',turn:1,myHand:['7S','8S','9S','AC','AD','AH','AS','10D'],contract:{mode:'sun'},declared:[[],[],[],[]],myProjectSelections:[]};
 const B={state:{game:g,me:0},room:{ready:true}},ctx=vm.createContext({B,document:{hidden:false},projectAvailable:()=>true,quickProjectKinds:()=>[],projectSelection:()=>[],quickProjectItems:kinds=>kinds.map(type=>({type,cards:['7S','8S','9S']})),canPrepareProjects:()=>true,paintProjectToolbar(){},move:action=>{moves.push(action);return true;}});
 vm.runInContext(cut(' function quickProjectEdit(type){',' function projectToolbarHTML(){')+cut(' function flushPreparedProjects(force=false){',' function board(data){'),ctx);
 ctx.quickProjectEdit('sira');assert.equal(moves.length,0);assert.equal(B.projectDraft.kinds[0],'sira');
 const clock=virtualClock(),previous={...g,cues:[],cueSeq:0},audio=installedAudio(clock,previous,-1,web);
 await audio.sync(previous);await clock.advance(300);assert.equal(audio.records.filter(x=>x.id==='sara').length,0);
 g.turn=0;ctx.flushPreparedProjects();ctx.flushPreparedProjects();assert.equal(moves.length,1);assert.equal(moves[0].type,'declare');
 const declared={...g,declared:[['sira'],[],[],[]],cueSeq:1,cues:[{id:1,round:1,type:'project',seat:0,items:['sira'],at:clock.now()}]};
 await audio.sync(declared);await clock.advance(1000);await audio.sync(declared);
 assert.equal(audio.records.filter(x=>x.id==='sara').length,1);assert.equal(audio.records.find(x=>x.id==='sara').endKind,'natural');
});
