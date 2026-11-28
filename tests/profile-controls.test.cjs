const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../www/game-core.js'),'utf8');
function cut(a,b){const start=source.indexOf(a),end=source.indexOf(b,start+a.length);assert(start>=0&&end>start);return source.slice(start,end);}
function fixture(){
 const nodes=new Map(),user={uid:'a',email:'a@example.test',updatePassword:async()=>{}};
 const el=id=>{if(!nodes.has(id))nodes.set(id,{hidden:false,value:'',disabled:false,attrs:{},classList:{contains:()=>false},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}});return nodes.get(id)};
 const c=vm.createContext({FB:{user,auth:{currentUser:user}},viewedProfile:null,document:{getElementById:el},$:s=>el(s.slice(1)),ensureFB:async()=>true,authErr:e=>e.message});
 vm.runInContext(cut('let UI_PROFILE_RESET=','// استعادة كلمة المرور'),c);return {c,el,user};
}
test('password inputs start hidden and are cleared when the action is collapsed or account changes',()=>{
 const f=fixture();f.c.uiRenderProfileRecovery(true);assert(f.el('pfPasswordForm').hidden);assert.equal(f.el('pfPasswordToggle').attrs['aria-expanded'],'false');
 f.el('pfPasswordToggle').onclick();assert(!f.el('pfPasswordForm').hidden);assert(f.el('pfNewPassword').focused);f.el('pfNewPassword').value='private';f.el('pfPasswordToggle').onclick();assert(f.el('pfPasswordForm').hidden);assert.equal(f.el('pfNewPassword').value,'');
 f.el('pfPasswordToggle').onclick();f.el('pfNewPassword').value='private';f.c.FB.user={uid:'b',email:'b@example.test'};f.c.uiRenderProfileRecovery();assert(f.el('pfPasswordForm').hidden);assert.equal(f.el('pfNewPassword').value,'');
});
test('another player profile cannot reveal or submit account password fields',async()=>{
 const f=fixture();let saved=0;f.user.updatePassword=async()=>saved++;f.c.viewedProfile={uid:'b'};f.c.uiRenderProfileRecovery();f.el('pfPasswordToggle').onclick();await f.c.uiResetProfilePassword();assert(f.el('pfRecovery').hidden);assert(f.el('pfPasswordForm').hidden);assert.equal(saved,0);
});
test('in-place avatar refresh updates only own open profile without changing screen or stats',()=>{
 const f=fixture();Object.assign(f.c,{avatarHTML:(ava,size)=>ava+':'+size,myAvatar:()=> 'new.jpg',ST:{n:()=>120},applyRankColor:()=>{}});vm.runInContext(cut('function uiRefreshOwnProfileAvatar(){','function openAvatarPicker(){'),f.c);
 f.c.uiRefreshOwnProfileAvatar();assert.equal(f.el('pfAva').innerHTML,'new.jpg:80');f.c.viewedProfile={uid:'other'};f.el('pfAva').innerHTML='other.jpg';f.c.uiRefreshOwnProfileAvatar();assert.equal(f.el('pfAva').innerHTML,'other.jpg');
});
