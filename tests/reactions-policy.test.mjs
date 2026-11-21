import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webSource} from './helpers/source.mjs';
function fixture(state){
 const nodes=new Map(),hidden=new Set();
 function node(id){if(!nodes.has(id))nodes.set(id,{dataset:{},classList:{add(c){hidden.add(id+':'+c);},remove(){},contains:()=>id==='oChatBubble'},setAttribute(){},querySelector:()=>({hidden:false}),querySelectorAll:()=>[],remove(){hidden.add(id+':removed');}});return nodes.get(id);}
 const c={window:{},ONL:state,document:{getElementById:node,body:node('body'),querySelectorAll:()=>[],querySelector:()=>null},clearTimeout(){},setTimeout(){}};
 vm.createContext(c);vm.runInContext(webSource('ui-session-chat.js'),c);return {api:c.window.MajabeedSessionChat,nodes,hidden};
}
test('Cup and ranked reactions have a separate permission from text/shortcut chat',()=>{
 for(const state of [{active:true,cup:{rankedProtocol:1},friendlyChatEnabled:false},{active:true,cup:{legacy:true}},{active:true,view:{isFriendly:false},friendlyChatEnabled:false}]){
  const f=fixture(state);assert.equal(f.api.allows('majabeed',state),false);assert.equal(f.api.allowsReactions('majabeed',state),true);assert.equal(f.api.mayReactMajabeed(),true);assert.equal(f.api.maySendMajabeed(),false);
  f.api.syncMajabeed(state);assert.equal(f.nodes.get('oReactBtn').disabled,false);assert.equal(f.nodes.get('onl').dataset.cupChatDisabled,'true');assert.equal(f.hidden.has('reactBackdrop:removed'),false);
 }
});
test('friendly owner closure and Sakka policy remain effective',()=>{
 const state={active:true,room:'friends-1',friendlyChatEnabled:false,view:{isFriendly:true}};const f=fixture(state);
 for(const game of ['majabeed','baloot']){assert.equal(f.api.allows(game,state),false);assert.equal(f.api.allowsReactions(game,state),false);}
 f.api.syncMajabeed(state);assert.equal(f.nodes.get('oReactBtn').disabled,true);assert.equal(f.hidden.has('reactBackdrop:removed'),true);
});
test('reaction send, receive and panel use the reaction permission, while Cup chat stays visually closed',()=>{
 const source=webSource('game-core.js');for(const name of ['openReactionsPanel','sendReaction','oReceiveReact']){const chunk=source.slice(source.indexOf('function '+name+'('),source.indexOf('\n}',source.indexOf('function '+name+'('))+2);assert.match(chunk,/mayReactMajabeed|allowsReactions/);assert.doesNotMatch(chunk,/maySendMajabeed/);}
 const css=webSource('ui-cup.css');assert.doesNotMatch(css,/#onl\[data-cup-chat-disabled="true"\] #oReactBtn/);assert.match(css,/#oChatPanel/);assert.match(css,/\.oppBubble:not\(\.reactBubble\)/);
});
