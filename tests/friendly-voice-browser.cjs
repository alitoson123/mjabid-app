'use strict';
const {spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const cli='C:/Users/samis/AppData/Local/npm-cache/_npx/6de2aa2fded2970c/node_modules/agent-browser/bin/agent-browser-win32-x64.exe',session='mjvoiceclientqa';
const output=path.resolve(__dirname,'../../..','voice-ui-review.json');
function run(...args){const r=spawnSync(cli,['--session',session,'--json',...args],{encoding:'utf8',windowsHide:true,env:{...process.env,AGENT_BROWSER_SOCKET_DIR:'C:/Users/samis/.codex/visualizations/2026/11/15/01a1df07-f0e1-77e1-9711-31f12a2501fc/browser-state'}});if(r.status!==0)throw Error(r.stderr||r.stdout);const json=JSON.parse(r.stdout);if(json.success===false)throw Error(JSON.stringify(json));return json.data;}
const ev=code=>{const value=run('eval','-b',Buffer.from(code).toString('base64'));return value.result??value;};
const results=[];
try{
 run('open',pathToFileURL(path.join(__dirname,'friendly-voice-ui.html')).href);
 for(const [width,height]of [[320,694],[390,844],[430,932]]){
  run('set','viewport',String(width),String(height));
  for(const game of ['majabeed','sakka'])for(const id of ['A','B','C','D']){
   ev(`qaSetup('${game}','${id}')`);run('wait','--fn','!!document.querySelector("#mjFriendlyVoice button")');run('snapshot','-i');
   let m=ev('qaMeasure()');assert.equal(m.overlapChat,false);assert.equal(m.overlapCards,false);assert.equal(m.overflow,false);assert.deepEqual(m.errors,[]);assert.ok(m.mic.width>=44&&m.mic.height>=40);
   run('click','#mjFriendlyVoice button');run('snapshot','-i');
   if(!ev('MajabeedFriendlyVoice.getController().snapshot().accepted'))run('click','[data-voice="accept"]');
   run('click','[data-voice="join"]');run('wait','--fn','MajabeedFriendlyVoice.getController().snapshot().phase==="joined"');run('snapshot','-i');m=ev('qaMeasure()');assert.equal(m.state.microphone,false);assert.ok(m.panel.x>=0&&m.panel.right<=width+1);assert.ok(m.panel.y>=0&&m.panel.bottom<=height+1);assert.equal(m.overflow,false);
   if(id==='A'){run('click','[data-voice="mic"]');assert.equal(ev('MajabeedFriendlyVoice.getController().snapshot().microphone'),true);if(width===390)run('screenshot',path.resolve(__dirname,'../../..',game+'-voice-panel-390.png'));}
   run('click','[data-voice="close"]');run('snapshot','-i');results.push({game,id,width,height,noChatOrCardOverlap:true,defaultMicOff:true,noOverflow:true});
  }
 }
 ev('qaSetup("majabeed","A");qaMicDenied=true');run('click','#mjFriendlyVoice button');run('snapshot','-i');if(!ev('MajabeedFriendlyVoice.getController().snapshot().accepted'))run('click','[data-voice="accept"]');run('click','[data-voice="join"]');run('wait','--fn','MajabeedFriendlyVoice.getController().snapshot().phase==="joined"');run('click','[data-voice="mic"]');assert.match(ev('MajabeedFriendlyVoice.getController().snapshot().error'),/إذن المايك/);assert.equal(ev('MajabeedFriendlyVoice.getController().snapshot().phase'),'joined');results.push({case:'permission denial remains listener',passed:true});
 fs.writeFileSync(output,JSON.stringify({passed:true,localOnly:true,realAudio:false,network:'CSP connect-src none; fake bridge and fake server',cases:results.length,results},null,2));console.log(JSON.stringify({passed:true,cases:results.length,output}));
}catch(error){fs.writeFileSync(output,JSON.stringify({passed:false,results,error:error.stack},null,2));throw error;}
finally{try{run('close');}catch(error){console.error('Could not close isolated browser:',error.message);}}
