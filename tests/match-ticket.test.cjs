const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const web=process.env.MAJABEED_WEB_ROOT||path.resolve(__dirname,'../www'),code=fs.readFileSync(path.join(web,'ui-match-ticket.js'),'utf8');
function fixture(){const context=vm.createContext({window:{addEventListener(){}},document:{addEventListener(){},hidden:false},Map,Set,AbortController,FB:{user:{uid:'a'}},G:{phase:'end'},ONL:{status:'over',room:'r',reward:{key:'r|1'}},UI_RESULT:{online:{synced:false,competitive:true,current:{rank:15060,gold:1400},delta:{rank:120,gold:400},entry:-200}},rankFor:n=>({name:n>=15000?'سيد اللعبة':'نابغة'}),rankProgressInfo:n=>({cur:{name:n>=15000?'سيد اللعبة':'نابغة'},next:{name:n>=15000?'شيخ المجابيد':'سيد اللعبة'},pct:n>=15000?1:99,remainText:'باقي نقاط'})});
 vm.runInContext(code.replace('window.MajabeedTicket={','window.ticketTest={reward,current,rankMarkup,slots,protocols,click};window.MajabeedTicket={'),context);return {context,t:context.window.ticketTest};}
test('unconfirmed balances never animate a fabricated rank total',()=>{const {t}=fixture();const r=t.reward({scope:'online'});assert.equal(r.rank,null);assert.equal(r.before,null);assert.equal(r.confirmed,false);});
test('legacy confirmed result uses transaction delta, not a second gold grant',()=>{const {t,context}=fixture();context.UI_RESULT.online.synced=true;const r=t.reward({scope:'online'});assert.equal(r.rank,15060);assert.equal(r.before,14940);assert.equal(r.gold,400);assert.equal(context.UI_RESULT.online.current.gold,1400);});
test('new ranked protocol uses confirmed rank boundaries and net gold',()=>{const {t}=fixture();const r=t.reward({scope:'online',protocol:{mode:'ranked',rankBefore:14940,rankAfter:15060,rankDelta:120,goldDelta:600,entryFee:200}});assert.equal(r.before,14940);assert.equal(r.rank,15060);assert.equal(r.gold,400);assert.equal(r.showRank,true);});
test('cup per-match result has no rank animation; stage bonus can advance rank',()=>{const {t}=fixture();const p={mode:'cup',rankBefore:14940,rankAfter:14940,rankDelta:0,goldDelta:0};assert.equal(t.reward({protocol:p}).showRank,false);assert.equal(t.reward({protocol:{...p,stageBonus:120,rankAfter:15060,rankDelta:120}}).showRank,true);});
test('friendly result does not expose rank changes',()=>{const {t,context}=fixture();context.UI_RESULT.online.competitive=false;assert.equal(t.reward({scope:'online'}).showRank,false);});
test('spectators do not receive a reward model',()=>{assert.equal(fixture().t.reward({watching:true,scope:'online'}),null);});
test('rank name changes at the actual boundary in both directions',()=>{const {t}=fixture();assert.match(t.rankMarkup(14999,14940),/نابغة/);assert.match(t.rankMarkup(15000,14940),/ارتقيت إلى سيد اللعبة/);assert.match(t.rankMarkup(14999,15060),/الرتبة الحالية: نابغة/);});
test('account, match and active-play changes invalidate pending result callbacks',()=>{const {t,context}=fixture();const m={scope:'online',uid:'a',room:'r',matchKey:'r|1'};t.slots.online=m;assert.equal(t.current(m),true);context.ONL.status='playing';assert.equal(t.current(m),false);context.ONL.status='over';context.ONL.reward.key='r|2';assert.equal(t.current(m),false);context.ONL.reward.key='r|1';context.FB.user.uid='b';assert.equal(t.current(m),false);});
test('cached cup rewards cannot cross accounts in the same match',()=>{const {t,context}=fixture();context.window.MajabeedTicket.protocolResult({match:'same',goldDelta:100});context.FB.user.uid='b';context.window.MajabeedTicket.protocolResult({match:'same',goldDelta:0});assert.equal(t.protocols.get('a|same').goldDelta,100);assert.equal(t.protocols.get('b|same').goldDelta,0);});

test('face match pagination ticks once on a valid Next and stays silent when disabled',()=>{
 const {t,context}=fixture();
 const pages=[{},{}],controls={};
 for(const name of ['prev','next','page'])controls['[data-'+name+']']={dataset:{},hasAttribute:key=>key==='data-'+name};
 const m={scope:'online',uid:'a',room:'r',matchKey:'r|1',groups:pages,page:0,el:{querySelector:key=>controls[key]}};
 const next={target:{closest:()=>controls['[data-next]']}};
 let clicks=0;context.SFX={tick(){clicks++;}};context.ONL.cup={face:{fee:500}};t.slots.online=m;
 t.click(m,next);assert.equal(m.page,1);assert.equal(clicks,1);
 t.click(m,next);assert.equal(m.page,1);assert.equal(clicks,1);
 context.ONL.cup=null;t.click(m,{target:{closest:()=>controls['[data-prev]']}});assert.equal(m.page,0);assert.equal(clicks,1);
});
