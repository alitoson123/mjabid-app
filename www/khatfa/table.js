/* Khatfa · Mobile table. The engine remains the only authority for card ownership and results. */
(()=>{
'use strict';
const byId=id=>document.getElementById(id),visible=id=>{const e=byId(id);return !!e&&!e.hidden&&!e.classList.contains('hidden')};
const html=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const host=document.createElement('div');host.id='khatfa-table';host.classList.add('classic-layout');host.lang='ar';host.dir='rtl';
const shadow=host.attachShadow({mode:'open'});
const $=q=>shadow.querySelector(q),$$=q=>[...shadow.querySelectorAll(q)];
shadow.innerHTML='<style>'+"/* Playing-card aspect ratio 5:7. Source and terms in khatfa/assets/deck-license.txt. */\n.art{background-image:url('khatfa/assets/deck.webp?v=89d05fa2b310');background-size:800% 700%;background-repeat:no-repeat}\n.art.backBlack{background-position:0.0000000% 0.0000000%}\n.art.back{background-position:14.2857143% 0.0000000%}\n.art.C10{background-position:28.5714286% 0.0000000%}\n.art.C2{background-position:42.8571429% 0.0000000%}\n.art.C3{background-position:57.1428571% 0.0000000%}\n.art.C4{background-position:71.4285714% 0.0000000%}\n.art.C5{background-position:85.7142857% 0.0000000%}\n.art.C6{background-position:100.0000000% 0.0000000%}\n.art.C7{background-position:0.0000000% 16.6666667%}\n.art.C8{background-position:14.2857143% 16.6666667%}\n.art.C9{background-position:28.5714286% 16.6666667%}\n.art.C14{background-position:42.8571429% 16.6666667%}\n.art.C11{background-position:57.1428571% 16.6666667%}\n.art.C13{background-position:71.4285714% 16.6666667%}\n.art.C12{background-position:85.7142857% 16.6666667%}\n.art.D10{background-position:100.0000000% 16.6666667%}\n.art.D2{background-position:0.0000000% 33.3333333%}\n.art.D3{background-position:14.2857143% 33.3333333%}\n.art.D4{background-position:28.5714286% 33.3333333%}\n.art.D5{background-position:42.8571429% 33.3333333%}\n.art.D6{background-position:57.1428571% 33.3333333%}\n.art.D7{background-position:71.4285714% 33.3333333%}\n.art.D8{background-position:85.7142857% 33.3333333%}\n.art.D9{background-position:100.0000000% 33.3333333%}\n.art.D14{background-position:0.0000000% 50.0000000%}\n.art.D11{background-position:14.2857143% 50.0000000%}\n.art.D13{background-position:28.5714286% 50.0000000%}\n.art.D12{background-position:42.8571429% 50.0000000%}\n.art.H10{background-position:57.1428571% 50.0000000%}\n.art.H2{background-position:71.4285714% 50.0000000%}\n.art.H3{background-position:85.7142857% 50.0000000%}\n.art.H4{background-position:100.0000000% 50.0000000%}\n.art.H5{background-position:0.0000000% 66.6666667%}\n.art.H6{background-position:14.2857143% 66.6666667%}\n.art.H7{background-position:28.5714286% 66.6666667%}\n.art.H8{background-position:42.8571429% 66.6666667%}\n.art.H9{background-position:57.1428571% 66.6666667%}\n.art.H14{background-position:71.4285714% 66.6666667%}\n.art.H11{background-position:85.7142857% 66.6666667%}\n.art.H13{background-position:100.0000000% 66.6666667%}\n.art.H12{background-position:0.0000000% 83.3333333%}\n.art.X99{background-position:14.2857143% 83.3333333%}\n.art.X98{background-position:28.5714286% 83.3333333%}\n.art.S10{background-position:42.8571429% 83.3333333%}\n.art.S2{background-position:57.1428571% 83.3333333%}\n.art.S3{background-position:71.4285714% 83.3333333%}\n.art.S4{background-position:85.7142857% 83.3333333%}\n.art.S5{background-position:100.0000000% 83.3333333%}\n.art.S6{background-position:0.0000000% 100.0000000%}\n.art.S7{background-position:14.2857143% 100.0000000%}\n.art.S8{background-position:28.5714286% 100.0000000%}\n.art.S9{background-position:42.8571429% 100.0000000%}\n.art.S14{background-position:57.1428571% 100.0000000%}\n.art.S11{background-position:71.4285714% 100.0000000%}\n.art.S13{background-position:85.7142857% 100.0000000%}\n.art.S12{background-position:100.0000000% 100.0000000%}\n:host{\n color-scheme:dark;--cream:#fff9e8;--gold:#f7cb81;--dim:#dbd4c7;--muted:#ece0cbb3;--ink:#211811;--amber:#eab566;\n --border:1px solid #ffebc02e;--shade:0 3px 9px #1b0c0540;--glass:linear-gradient(120deg,#29221df7,#1d1917f2);\n --s1:url('khatfa/assets/majlis.webp');--s2:url('khatfa/assets/camp.webp');--s3:url('khatfa/assets/truck.webp');--s4:url('khatfa/assets/coast.webp');--s5:url('khatfa/assets/night.webp');--s6:url('khatfa/assets/wadi.webp');--s7:url('khatfa/assets/balad.webp');--s8:url('khatfa/assets/lockup.webp');--s9:url('khatfa/assets/mashab.webp');--s10:url('khatfa/assets/caravan.webp');--s11:url('khatfa/assets/kashta.webp');--s12:url('khatfa/assets/rooftop.webp');--s13:url('khatfa/assets/farm.webp');--s14:url('khatfa/assets/dhow.webp');--s15:url('khatfa/assets/istiraha.webp');--s16:url('khatfa/assets/garage.webp');--s17:url('khatfa/assets/rail.webp')\n}\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}\n#app{margin:0;width:100%;height:100%;overflow:hidden;overscroll-behavior:none}\n#app{background:#17110e;color:var(--cream);font:450 15px/1.55 KhatfaReadex,Tahoma,sans-serif;user-select:none;-webkit-user-select:none}\n[hidden]{display:none!important}\nbutton{background:transparent;border:0;display:flex;align-items:center;justify-content:center;color:inherit;cursor:pointer;font:inherit;line-height:1.45;gap:9px;padding:0;touch-action:manipulation}\nbutton:not(.piece){transition:box-shadow .18s,background-color .18s,color .18s,filter .18s}\nbutton:active:not(.piece){filter:brightness(.8)}\nbutton:focus-visible{outline:3px solid var(--gold);outline-offset:2px}\nbutton svg,.brand svg,.bubble svg{width:20px;height:20px;display:block;flex:none}\n#app{position:relative;display:flex;isolation:isolate;justify-content:center;align-items:center;gap:clamp(38px,5.6vw,130px);--photo:var(--s1);--shadow:#3c1d1194;--warm:#fef7e9;--back:#695d52}\n#app[data-scene=\"2\"]{--photo:var(--s2);--shadow:#44200ca3;--warm:#ffe7bf;--back:#884433}\n#app[data-scene=\"3\"]{--photo:var(--s3);--shadow:#2c1514a3;--warm:#fff5e0;--back:#3b4451}\n#app[data-scene=\"4\"]{--photo:var(--s4);--shadow:#04192c9e;--warm:#f6fcff;--back:#194960}\n#app[data-scene=\"5\"]{--photo:var(--s5);--shadow:#0b1006a8;--warm:#ffddaa;--back:#164436}\n#app[data-scene=\"6\"]{--photo:var(--s6);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#124643}\n#app[data-scene=\"7\"]{--photo:var(--s7);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#66341f}\n#app[data-scene=\"8\"]{--photo:var(--s8);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#5d202a}\n#app[data-scene=\"9\"]{--photo:var(--s9);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#71271b}\n#app[data-scene=\"10\"]{--photo:var(--s10);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#5b1518}\n#app[data-scene=\"11\"]{--photo:var(--s11);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#814121}\n#app[data-scene=\"12\"]{--photo:var(--s12);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#1f324f}\n#app[data-scene=\"13\"]{--photo:var(--s13);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#475030}\n#app[data-scene=\"14\"]{--photo:var(--s14);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#713811}\n#app[data-scene=\"15\"]{--photo:var(--s15);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#1c5038}\n#app[data-scene=\"16\"]{--photo:var(--s16);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#223744}\n#app[data-scene=\"17\"]{--photo:var(--s17);--shadow:#0d0a09a8;--warm:#ffebc5;--back:#41221c}\n#wall{position:absolute;inset:-60px;z-index:-1;background:linear-gradient(#130f0b8c,#0f0e10eb),var(--photo) center/cover;filter:blur(40px) saturate(.85)}\n#board{position:relative;flex:none;overflow:hidden;isolation:isolate;width:min(100%,68dvh);height:100%;direction:ltr;touch-action:none;container-type:size}\n#world{position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,#10090757 0%,transparent 17%,transparent 77%,#110c0b64 100%),var(--photo) center/100% 100%}\n@media (orientation:portrait) and (min-height:540px),(min-height:541px) and (orientation:landscape){\n #app[data-scene=\"1\"] #world{background-size:100% 100%,107% 106%;background-position:center 57%}\n #app[data-scene=\"4\"] #world{background-size:100% 100%,107% 100%}\n}\n#places .thumb,.places .place .thumb{background-position:center 10%}\n@media (max-height:620px) and (orientation:portrait){.seat .tag{font-size:10px}}\n\n#board header,#note,#rail,#board button{direction:rtl}\nheader{display:flex;position:absolute;top:max(env(safe-area-inset-top),1.5cqh);left:3.6%;right:3.6%;align-items:center;justify-content:space-between;z-index:85;gap:1.2cqw}\nheader>button,.dismiss{color:var(--cream);border-radius:50%;width:clamp(32px,min(10.1cqw,5.2cqh),52px);aspect-ratio:1;background:var(--glass);border:var(--border);box-shadow:var(--shade)}\nheader>button svg{width:50%;height:50%}\nheader button[data-cmd=demo]{color:#281e15;background:linear-gradient(160deg,#ffe6b3,#e0a657);border-color:#ffdc9e}\nheader button[data-cmd=demo] svg{width:44%;height:44%}\nheader button[data-cmd=sound][aria-pressed=false]{color:var(--gold)}\n#score{display:flex;align-items:center;justify-content:space-evenly;min-height:clamp(34px,min(10.7cqw,5.5cqh),55px);background:var(--glass);box-shadow:var(--shade);border:var(--border);border-radius:80px;flex:1;max-width:47%;font-size:clamp(12px,min(3.65cqw,1.82cqh),20px);padding-inline:1.8cqw}\n#score div{display:flex;align-items:center;gap:1.75cqw;color:var(--gold)}\n#score b{color:white;font-size:1.37em;font-weight:540;line-height:1.18;font-variant-numeric:tabular-nums}\n#score div:last-child{color:#d3ccc4}\n#score i{width:1px;background:#ffffff40;height:1.18em}\n#stock{position:absolute;width:min(8cqw,4.25cqh);aspect-ratio:5/7;z-index:18;right:5.7%;top:calc(10% + 4px);transform:rotate(8deg)}\n.back{border-radius:7%;box-shadow:0 0 0 1px #4331257a,0 2px 3px #170c0557;position:absolute;inset:0;background-color:var(--back);background-image:repeating-linear-gradient(45deg,#fff2 0 .55px,transparent 1px 3px),repeating-linear-gradient(-45deg,#fff2 0 .55px,transparent 1px 3px);border:clamp(1.5px,.5cqw,3px) solid #fffdf2}\n.back:after,.back:before{content:\"\";position:absolute;top:50%;left:50%;width:38%;aspect-ratio:1;border:1px solid #ffeabd;background:#2117132a;transform:translate(-50%,-50%) rotate(45deg)}\n.back:before{transform:translate(-50%,-50%)}\n#stock .back{box-shadow:0 1px #888,0 2px #fff,0 3px #888,0 4px #fff,0 5px #888,0 6px #fff,0 7px 7px #0007}\n#stock.empty .back{visibility:hidden}\n#stock b,.count{position:absolute;left:50%;bottom:-17%;transform:translate(-50%) rotate(-8deg);border-radius:80px;color:#fff9ea;background:#211e1b;box-shadow:var(--shade);padding:1px 6px;font-size:clamp(11px,3.2cqw,16px);font-weight:520;min-width:24px;line-height:1.4;text-align:center;border:1px solid #fff5}\n#rail{display:flex;align-items:center;justify-content:space-between;position:absolute;bottom:0;left:0;right:0;height:calc(6.15% + env(safe-area-inset-bottom));padding:0 5% env(safe-area-inset-bottom);border-top:1px solid #ffe7c257;background:linear-gradient(#2c241ff5,#181513);box-shadow:0 -2px 12px #0003;z-index:81}\n#rail button{height:100%;font-size:clamp(12px,3.45cqw,19px);font-weight:480;gap:7px;min-width:24%;white-space:nowrap}\n#rail button svg{width:1.35em;height:1.35em;color:var(--gold)}\n#rail button:first-child{justify-content:flex-start}#rail button:last-child{justify-content:flex-end}\n.seat{position:absolute;width:var(--d);height:var(--d);z-index:22;pointer-events:none;transform:translate(-50%,-50%);isolation:isolate;--team:#028567}\n.seat[data-id=\"1\"],.seat[data-id=\"3\"]{--team:#c04428}\n.seat[data-id=\"0\"]{z-index:83}\n.avatar{position:absolute;inset:0;overflow:hidden;border-radius:50%;background-position:center;background-size:cover;box-shadow:0 3px 9px #201205a1,0 0 0 1.7px #322720}\n.seat.active .avatar{box-shadow:0 0 0 1.7px #2e1d08,0 0 0 4px #ffd477,0 0 16px #ffbd42,0 4px 11px #0006}\n.seat .tag{display:flex;position:absolute;bottom:-27%;left:50%;transform:translateX(-50%);align-items:center;justify-content:center;min-width:106%;padding:2.5% 13%;gap:5px;border-radius:20px;font-size:clamp(10.5px,calc(var(--d)*.229),18px);font-weight:570;line-height:1.36;direction:rtl;white-space:nowrap;color:#261f18;background:linear-gradient(#fffffc,#efe5d6);border:1px solid #fff8e5;box-shadow:0 1px 2px #311e1770,0 3px 6px #2018103d}\n.seat .tag i{background:var(--team);border-radius:50%;width:.5em;height:.5em}\n.seat .tag b{font-size:.89em;font-weight:600;line-height:1.2;padding-right:.4em;border-right:1px solid #412f263d;color:var(--team)}\n.seat.active .tag{background:linear-gradient(#ffdc95,#f6bd59);border-color:#ffe5a4}\n.concealed{position:absolute;inset:0;z-index:-1}\n.concealed i{position:absolute;left:50%;top:50%;width:54%;aspect-ratio:5/7;transform-origin:center 117%}\n.seat .vote{display:none}\n.seat.passed .vote{display:grid;place-items:center;position:absolute;right:-9%;bottom:6%;width:43%;aspect-ratio:1;border-radius:50%;background:#0b805e;color:white;border:1.5px solid #fffc;box-shadow:0 1px 4px #1116}\n.vote svg{width:78%;height:78%;stroke-width:3}\n.seat[data-id=\"0\"] .tag{bottom:-15%;font-size:clamp(10px,calc(var(--d)*.207),17px);padding:1.5% 8%;min-width:91%}\n.seat.passed .tag{background:#13745a;color:white;border-color:#93d8b5}\n.seat.passed .tag i,.seat.passed .tag b{display:none}\n.piece{position:absolute;display:block;aspect-ratio:5/7;border-radius:4.7%;transform:translate(-50%,-50%) rotate(var(--a));touch-action:none;cursor:default;isolation:isolate}\n.piece .art,.piece .paper{position:absolute;inset:0;display:block;border-radius:4.7%;pointer-events:none}\n.piece .art{background-color:#fffefb;box-shadow:0 0 0 .65px #2d201a82,0 1px 1px #2010096e,1px 2.1px 3px #1b0c0433,1px 4px 8px -3px var(--shadow)}\n.piece .paper{background:linear-gradient(107deg,#fff1,transparent 30%,#fbdfb009 72%,#2009000d);box-shadow:inset 0 0 0 .75px #48372a47,inset 0 -2px 1px #4934270d}\n.piece .paper:after{content:\"\";position:absolute;inset:1px;border-radius:4.7%;background:var(--warm);opacity:.065;mix-blend-mode:multiply}\n.piece .art.X99{background:#fffefb url('khatfa/assets/jester.webp?v=0fbb9703e094') center/100% 100% no-repeat}\n.hand .art{box-shadow:0 0 0 1px #1e16127a,-1px 1px 2px #17120947,-2px 3px 6px #0003,-4px 6px 12px #0002}\n.piece.legal,.piece.target,.piece.inspect{cursor:pointer}\n.piece.active .art{box-shadow:0 0 0 1px #3a23158a,-2px 2px 4px #18060040,-4px 4px 14px #21080647}\n.piece.raised .art,.piece.hover .art,.piece.target .art{box-shadow:0 0 0 2.3px #b66e22,0 0 0 4px #ffdc85,0 0 16px #fab53899,1px 6px 10px #10080475}\n.piece.inactive .paper{background:#332f2b29}\n.piece.target.hover{filter:brightness(1.1)}\n.piece.pile .art,.piece.stack .art{box-shadow:0 1px #888,0 2px #fff,0 3px #999,0 4px #fff,0 5px #888,0 6px 8px #0005}\n.piece.pile.target .art,.piece.stack.target .art{outline:3px solid #ffcc5c}\n.piece .count{left:82%;bottom:-8%;font-size:clamp(10px,2.8cqw,14px);min-width:18px;line-height:1.45;padding:0 4px;pointer-events:none}\n#note{direction:rtl;position:absolute;left:50%;z-index:41;transform:translate(-50%,-50%);white-space:nowrap;pointer-events:none;max-width:98%}\n.bubble{display:flex;align-items:center;justify-content:center;gap:2cqw;border-radius:40px;box-shadow:0 2px 4px #12090726,0 6px 15px #13090529;border:var(--border);background:var(--glass);color:white;font-size:clamp(12px,min(3.6cqw,1.8cqh),19px);padding:1.6cqw 3.4cqw;min-height:4.8cqh;line-height:1.5}\n.bubble b{color:var(--gold);font-weight:600}\n.bubble .turn{background:#ffcd70;width:.58em;height:.58em;border-radius:50%;box-shadow:0 0 10px #ffcb5b88}\n.bubble button,.primary{background:linear-gradient(#ffe5a8,#f1bd6d);color:#291c0e;font-weight:610;box-shadow:inset 0 1px #fff6,0 1px 4px #321a0a30}\n.bubble button{pointer-events:auto;min-height:clamp(37px,5.25cqh,62px);padding:0 4.2cqw;font-weight:650;border-radius:60px;margin:-1.1cqw 0 -1.1cqw -2.5cqw}\n.bubble .progress{direction:ltr;display:flex;gap:.9cqw;align-items:center}\n.progress i{width:1.9cqw;aspect-ratio:1;border-radius:50%;background:#ffffff2e}\n.progress i.on{background:#7ae5b2}\n.bubble .tally{font-size:.85em;font-weight:450;direction:ltr;color:#e8e1d8}\n.bubble.won{background:#183e33fa;color:white;border-color:#e2c993}\n.bubble.won b{color:#feb}\n#float{position:absolute;inset:0;z-index:80;pointer-events:none}\n#intro,#places{display:none}\n#modal{position:absolute;inset:0;display:grid;place-items:center;z-index:150;background:#120f099e;backdrop-filter:blur(6px);padding:14px}\nsection{width:min(100%,380px);border-radius:25px;box-shadow:0 20px 70px #05030377;background:linear-gradient(145deg,#302923,#191614);border:var(--border);padding:20px;max-height:90dvh;overflow-y:auto}\n.title{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}\n.dismiss{width:36px}\nh1,h2,h3,p{margin:0}\nh2{font-size:22px;font-weight:620}\nh3{font-size:16px;font-weight:610;margin:16px 0 3px;color:var(--gold)}\np{line-height:1.88;color:var(--dim)}\nsection p{font-size:14px}\nsection p+p{margin-top:7px}\n.primary,.secondary,.quiet{padding:12px 14px;width:100%;border-radius:14px;font-size:16px;margin-top:12px}\n.secondary{border:var(--border);background:#ffffff0b}\n.secondary svg,.quiet svg{color:var(--gold)}\n.quiet{font-size:14px;color:var(--dim)}\n.places{display:grid;gap:9px}\n.place{position:relative;justify-content:flex-start;gap:14px;padding:6px;border:1px solid #ffffff03;border-radius:14px;text-align:right;font-size:16px;background:#f2e5d10a}\n.place .thumb{width:67px;height:50px;flex:none;border-radius:9px;box-shadow:inset 0 0 0 1px #fff3;background:var(--t) center 28%/cover}\n.place:nth-child(1){--t:var(--s1)}.place:nth-child(2){--t:var(--s2)}.place:nth-child(3){--t:var(--s3)}.place:nth-child(4){--t:var(--s4)}.place:nth-child(5){--t:var(--s5)}\n.place svg{margin-right:auto;margin-left:8px;color:var(--gold)}\n.place[aria-pressed=true]{background:#fbd59417;color:var(--gold);border-color:#efbb718c}\n@media(min-width:950px) and (min-height:575px) and (min-aspect-ratio:123/100){\n #app{gap:min(5vw,10dvh)}\n #board{width:min(58dvh,44vw);height:96dvh;border-radius:22px;box-shadow:0 0 0 1px #f9dab331,0 14px 51px #08070674}\n #intro,#places{display:block;width:min(245px,21vw);text-shadow:0 1px 4px #1007004a}\n .brand{display:flex;align-items:center;gap:9px;color:var(--gold);font-weight:630;font-size:20px}\n .brand svg{width:29px;height:29px}\n #intro h1{font-size:clamp(44px,4.2vw,76px);font-weight:660;margin:5px 0 8px;line-height:1.34}\n #intro p{font-size:clamp(15px,1.15vw,19px);font-weight:380;line-height:1.94;margin-bottom:27px}\n #places h2{margin:0 0 20px}\n #places .place{gap:clamp(8px,1.2vw,16px)}\n #places .thumb{height:clamp(46px,7.8dvh,73px);width:min(37%,94px)}\n #places .quiet{font-weight:400}\n}\n@media(hover:hover){\n .place:hover,.quiet:hover,.secondary:hover{background-color:#ffffff17}\n .primary:hover,header button:hover{filter:brightness(1.13)}\n .piece.legal:hover .art{outline:2px solid var(--gold)}\n}\n@media(max-height:540px) and (orientation:landscape){\n #board{width:min(100%,131dvh)}\n #world{background-size:100% 100%,100% 142%;background-position:center}\n header{top:1%;left:10%;right:10%}\n header>button{width:30px}\n #score{min-height:30px;font-size:11px}\n #stock{width:5cqw;right:2%;top:8%}\n #rail{height:8%}#rail button{font-size:11px}\n .bubble{padding:3px 10px;font-size:12px;min-height:28px;gap:7px}\n .bubble button{min-height:30px;font-size:11px;margin:-2px 0 -2px -8px}\n .seat .tag{font-size:9px;padding:0 6px}\n .seat[data-id=\"0\"] .tag{display:none}\n .back{border-width:1px}\n}\n#board header{left:2.4%;right:2.4%;gap:1cqw}\n#board header>button{width:min(10cqw,5.6cqh);min-width:30px}\n#board header #gameType{border-radius:14px;flex:none;width:21%;height:clamp(35px,5.8cqh,54px);aspect-ratio:auto;display:flex;gap:3px;color:var(--gold);font-size:clamp(11px,3.15cqw,18px);line-height:1.3;font-weight:610}\n#gameType small{font-size:.83em;color:#eee3d2;display:block;font-weight:410}\n#gameType svg{width:12px;height:12px}\n#board header #score{max-width:42%;padding:0 1cqw;font-size:clamp(11px,3.2cqw,17px)}\n#board header [data-cmd=hand]{font-size:0;gap:0}\n#rail{padding-inline:3%;height:calc(7% + env(safe-area-inset-bottom))}\n#rail .tools{display:flex;align-items:center;justify-content:space-evenly;width:38%;height:100%;gap:1px}\n#rail button.soc{flex:1;flex-direction:column;justify-content:center;align-items:center;gap:3px;position:relative;font-size:clamp(10px,2.7cqw,15px);line-height:1.2;min-width:0}\n#rail button.soc svg{width:clamp(18px,5.25cqw,26px);height:auto;color:#f8d89e}\n#rail button.soc:only-child{flex-direction:row;gap:7px;font-size:clamp(12px,3.32cqw,17px)}\n#rail .soc.on svg,.soc.on{color:#88eac8}\n#rail .soc[aria-expanded=true]{background:#f3cf841c;border-radius:15px}\n#rail .dot{position:absolute;top:7%;right:18%;background:#cb4a36;color:#fff;line-height:1.48;font-weight:600;border-radius:15px;min-width:1.5em;text-align:center}\n/* Keep the OS home gesture on an unoccupied black strip. */\n#board{--bottomSpace:max(12px,env(safe-area-inset-bottom,0px))}\n#gestureInset{position:absolute;z-index:105;inset:auto 0 0;height:var(--bottomSpace);background:#040404;touch-action:auto}\n#board #rail{bottom:var(--bottomSpace);height:clamp(44px,7%,76px);padding-bottom:0}\n@media(min-width:950px) and (hover:hover){#board{--bottomSpace:env(safe-area-inset-bottom,0px)}}\n@media(max-height:520px) and (orientation:landscape){#board #rail{height:34px}}\n.piece .ridge{\n position:absolute;inset:0;display:block;border-radius:5%;pointer-events:none;\n box-shadow:0 0 0 .8px #705e4f9e,0 1px 3px #2b1d1152,inset 0 0 0 1.2px #fff;\n}\n.piece .ridge:first-child{box-shadow:0 0 0 .9px #4534288f,0 3px 7px #180d0669}\n#allCards{pointer-events:none;cursor:default;display:flex;align-items:center;justify-content:center;direction:rtl;font-weight:500}\n#samples{display:flex;gap:3px;align-items:center;direction:ltr}\n#note .bubble #samples button{border-radius:60px;padding:0 2.6cqw;margin:0;color:#fff2d8;background:#fff1;box-shadow:none;min-width:10cqw;min-height:clamp(30px,4.1cqh,44px)}\n#note .bubble #samples button.chosen{background:#f4c476;color:#271b10}\n#note .bubble #samples [data-cmd=stoplarge]{background:none;color:#ffe0b0;font-size:1.3em}\n#note:has(#samples) .bubble{padding:1cqw}\n.piece.base,.piece.entry{pointer-events:none}\n\n#note .bubble{gap:1.65cqw;padding-block:1.35cqw}\n#note .bubble .dial{--seconds:360deg;--tint:#ffca75;display:grid;place-items:center;position:relative;flex:none;width:clamp(27px,min(8.5cqw,4.9cqh),42px);aspect-ratio:1;border-radius:50%;background:conic-gradient(var(--tint) var(--seconds),#ffffff22 0);font-size:1em;color:var(--tint);margin-right:-1.7cqw}\n#note .dial.low{--tint:#ff967a}\n#note .dial>span{width:calc(100% - 4px);height:calc(100% - 4px);display:grid;place-items:center;background:#25221e;border-radius:50%;font-variant-numeric:tabular-nums}\n#note .bubble .tally{font-size:.92em}\n#note .bubble button{margin-block:-.8cqw}\n#note .bubble .turn{display:none}\n#allCards{position:absolute;z-index:39;transform:translate(-50%,-50%);background:#201b17f5;color:#ffdda2;box-shadow:var(--shade);border:1px solid #f7d1a166;border-radius:30px;font-size:clamp(10px,3.15cqw,16px);padding:.7cqw 2.5cqw;gap:6px}\n#allCards svg{width:1.22em;height:1.22em}\n#intro .density{color:var(--gold)}\n.limit{min-width:1.8em;font-size:.86em;color:var(--gold);background:#f2c78114;border:1px solid #efbe782b;line-height:1.65;border-radius:8px}\n#limits{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;direction:ltr;margin-block:15px}\n#limits button{font-size:18px;font-weight:520;min-height:44px;border:var(--border);background:#ffffff08;border-radius:12px}\n#limits button[aria-pressed=true]{background:#ffe5ad18;border-color:#ffcf85;color:#ffcf85;box-shadow:inset 0 0 0 1px #ffcf85}\n#dealHint{color:#eee1d3;min-height:3.9em}\n#board .piece.hand[aria-pressed=true] .art{outline:2px solid #ffdb88}\n#board .piece.hand:focus-visible{outline-offset:0}\n#board.paired .hand .art:not(.X99) i{\n position:absolute;inset:0;clip-path:inset(0 81% 68.9% 0);border-radius:inherit;\n background:inherit;transform-origin:0 0;transform:scale(1.23)\n}\n#board.paired .hand.court .art i{transform:scale(1.14)}\n#board header [data-cmd=hand] svg{width:55%;height:55%}\n#board .seat[data-id=\"2\"].talking .avatar:after{display:none}\n#board .seat[data-id=\"2\"].talking:after{content:\"\";position:absolute;left:-12%;bottom:15%;width:36%;height:36%;border:1.6px solid #cff7db;border-radius:50%;background:linear-gradient(white,white) 24% 50%/2px 32% no-repeat,linear-gradient(white,white) center/2px 65% no-repeat,linear-gradient(white,white) 76% 50%/2px 46% no-repeat,#08745b}\n#social .people svg{width:18px;height:18px}\n#social .sh small{font-weight:470}\n#social .grid button{font-size:clamp(13px,3.25cqw,17px)}\n#social form input{max-width:100%}\n#board #note .bubble .dial{direction:ltr}\n#board .seat[data-id=\"2\"].talking.active .avatar{box-shadow:0 0 0 2px #261803,0 0 0 4px #ffcf69,0 4px 12px #12000055}\n#board .seat[data-id=\"2\"].talking.active:after{box-shadow:0 0 0 2px #fff6}\n@media(max-height:660px){#intro p{font-size:14px;line-height:1.58;margin-bottom:6px}#intro button{margin-top:6px;padding-block:8px}#intro .previewTypes{gap:5px;margin-block:6px}}\n@media(max-width:380px){#note .bubble{font-size:11.5px}#note .bubble button{min-height:34px}}\n@media(max-height:520px) and (orientation:landscape){#note .bubble{font-size:11px;padding-block:2px}#note .bubble button{margin:0}#allCards{font-size:10px;padding:3px 9px}}\n#strikeDock{--ink:#24190f;position:absolute;z-index:38;top:max(9.6cqh,calc(env(safe-area-inset-top) + 54px));left:3.1%;direction:rtl;text-align:center;width:clamp(75px,22cqw,114px)}\n#strikeDock button{position:relative;width:100%;min-height:clamp(42px,5.6cqh,54px);padding:4px;gap:3px;line-height:1.18;border-radius:14px;border:1px solid #efbc73;box-shadow:inset 0 1px #fff3,0 3px 8px #1b0c0757;background:linear-gradient(145deg,#45311ff7,#201812fa);color:#ffe4ad;font-size:clamp(12px,3.31cqw,17px)}\n#strikeDock svg{width:37%;height:auto;flex:none;color:#ffce80}\n#strikeDock button{transition:box-shadow .14s}\n#strikeDock:not(.trial) .strikeCost{left:50%;right:auto;top:calc(100% + 5px);translate:-50% 0;transform-origin:center}\n#note .strikeButtons [data-cmd=refill]{font-size:clamp(11px,3.1cqw,16px);white-space:normal;max-width:43cqw;line-height:1.2}\n#strikeDock button strong{display:block;font-weight:600}\n#strikeDock button small,.strikeBalance{display:flex;align-items:center;justify-content:center;gap:3px}\n#strikeDock button small{margin-top:2px;font:700 .96em KhatfaReadex,sans-serif;color:#ffc35e;line-height:1.1}\n.dinar{display:inline-grid;place-items:center;width:.91em;height:.91em;border-radius:50%;background:linear-gradient(145deg,#fff3be,#efa528);box-shadow:0 1px #875217,inset 0 0 0 1px #ffdf87;flex:none}\n.dinar:before{content:'';background:#c18325;width:45%;height:45%;transform:rotate(45deg);border-radius:1px}\n#strikeDock button[aria-pressed=true]{background:linear-gradient(145deg,#ffe9aa,#efae51);color:var(--ink);box-shadow:0 0 0 2px #52320d,0 0 0 4px #ffdd9f,0 4px 10px #2c1e0f44}\n#strikeDock button[aria-pressed=true] :is(svg,small){color:#4c3019}\n#strikeDock button:disabled{border-color:#ffe4af4a;filter:saturate(.2);opacity:.8;cursor:default}\n.strikeBalance{font-size:clamp(10px,2.7cqw,13px);background:#1b130ee6;color:#f8e8cf;border-radius:18px;padding:2px 6px;margin:4px auto 0;width:max-content;max-width:100%;box-shadow:0 1px 4px #170d0563}\n.strikeBalance output{color:#ffcf78;font-weight:600}\n#strikeDock.trial{width:auto}\n#strikeDock.trial .strikeBalance{flex-wrap:wrap;font-size:clamp(11px,3.2cqw,16px);padding:5px 10px;gap:5px}\n.strikeCost{position:absolute;top:calc(100% + 9px);left:12%;color:#fff3c8;background:#884222;border-radius:30px;font-size:clamp(12px,3cqw,17px);padding:1px 9px;font-weight:630;direction:ltr;pointer-events:none}\n.strikeReady .piece.hand.legal .art{outline:2px solid #ffcb64;box-shadow:0 0 12px #ffae4199,1px 3px 7px #2c160873}\n.strikeGlow{position:absolute;aspect-ratio:5/7;border-radius:8%;box-shadow:0 0 2px 2px #ffe5ad,inset 0 0 10px #f3af53aa,0 0 12px 3px #ffb73e88;pointer-events:none}\n#social{position:absolute;inset:0 0 auto;z-index:91;direction:rtl;color:var(--cream);background:linear-gradient(148deg,#2a231ffa,#191512fa);padding:calc(max(env(safe-area-inset-top),1cqh)) 4cqw 1.4cqh;box-shadow:0 4px 13px #12080240;border-bottom:1px solid #f8c77285;border-radius:0 0 20px 20px;max-height:30cqh;overflow:auto;touch-action:pan-y}\n#social .sh{display:flex;align-items:center;gap:9px;font-size:clamp(13px,3.65cqw,19px);height:4.6cqh}\n.sh button{width:36px;height:36px;margin-right:auto}\n.sh button svg{width:17px}\n#social .sh small{font-size:.76em;color:#ccbfae;font-weight:380}\n#social .history{height:10cqh;min-height:42px;padding:2px 3px;overflow:auto;touch-action:pan-y;font-size:clamp(12px,3.45cqw,17px);line-height:1.75}\n.history b{color:#f4c687;margin-left:7px}\n#social form{display:flex;gap:7px;align-items:center;margin-top:6px}\n#social input{flex:1;min-width:0;border:1px solid #fff2;background:#fff1;color:white;border-radius:20px;font:400 16px KhatfaReadex;padding:5px 13px;height:clamp(33px,4.8cqh,46px)}\n#social form button,#social .talk{font-size:clamp(13px,3.5cqw,17px);padding:7px 15px;background:#f7cd8a;color:#251609;border-radius:22px;font-weight:590}\n#social .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:7px}\n.grid button,.previewTypes button{border:var(--border);background:#ffffff0b;min-height:40px;border-radius:10px;padding:5px;font-size:clamp(12px,3.1cqw,16px)}\n#statement{position:absolute;left:4%;top:13%;max-width:34%;direction:rtl;z-index:38;padding:6px 10px;border-radius:14px;background:#fffbf2;color:#271e16;box-shadow:var(--shade);font-size:clamp(12px,3.5cqw,18px);overflow-wrap:anywhere}\n#statement b{display:block;color:#9f5224;font-size:.83em}\n#socialShade{position:absolute;inset:0 0 var(--bottomSpace);z-index:89;background:#140d0869;backdrop-filter:blur(2.5px);touch-action:manipulation}\n#social:is([data-kind=chat],[data-kind=log],[data-kind=react]){\n inset:calc(49% - var(--bottomSpace)/2) auto auto 50%;transform:translate(-50%,-50%);\n width:min(94cqw,404px);padding:12px clamp(11px,3.3cqw,17px) 14px;\n border-radius:23px;border:1px solid #eed3a859;box-shadow:0 14px 42px #0d080873;\n background:linear-gradient(145deg,#342b24,#201a16 74%);max-height:calc(96cqh - var(--bottomSpace) - env(safe-area-inset-top));\n overscroll-behavior:contain\n}\n#social .sh{min-height:36px}\n#social:is([data-kind=chat],[data-kind=log],[data-kind=react]) .sh{margin-bottom:10px;font-size:clamp(17px,4.7cqw,21px)}\n#social .sh button{background:#fff1;border:1px solid #ffe3c334;border-radius:50%}\n#social .sh small{font-size:clamp(10px,2.92cqw,13px);font-weight:400;color:#ddccb7}\n#social .feedback{color:#ffba98;font-size:13px;text-align:center}\n#social .feedback:not(:empty){margin-top:7px}\n.chatTabs{background:#140e0b90;border-radius:13px;padding:4px;display:flex;margin-bottom:8px}\n#social .chatTabs button{transition:none}\n#social input::placeholder{color:#d2c3b2;opacity:.86}\n#social input:placeholder-shown{direction:rtl}\n.chatTabs button{font-size:clamp(13px,3.7cqw,16px);min-height:38px;color:#deceba;flex:1;border-radius:10px}\n.chatTabs [aria-pressed=true],#social .expressSend{background:linear-gradient(#ffe0a5,#eebb6c);color:#321d09;font-weight:620;box-shadow:0 2px 6px #0002}\n#social .history{height:clamp(85px,22cqh,232px);border-radius:13px;background:#100c0957;display:flex;flex-direction:column;gap:7px;padding:10px;overscroll-behavior:contain;overflow-wrap:anywhere}\n.history>div{display:flex;flex-direction:column;align-self:flex-start;background:#ffffff0c;border-radius:13px 4px 13px 13px;max-width:94%;padding:4px 12px}\n.history>div.mine{align-self:flex-end;border-radius:4px 13px 13px 13px;background:#34715d4d}\n.history b{font-size:.88em}\n.history .mine b{color:#a3eed0}\n#social form{margin-top:10px}\n#social form input{height:43px;text-align:start;user-select:text;-webkit-user-select:text;touch-action:manipulation}\n#social form button{min-height:43px;border-radius:18px}\n#social .closed{padding:10px 0 0;font-size:14px;text-align:center}\n#shortcuts{display:grid;gap:6px;max-height:min(55cqh,458px);overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y}\n#shortcuts button{background:#fff1;border:1px solid #ffdcac23;border-radius:13px;min-height:43px;padding:5px 14px;justify-content:flex-start;font-size:clamp(13px,3.85cqw,16px);text-align:right;touch-action:pan-y}\n#shortcuts button svg{width:18px;color:var(--gold);margin-left:3px}\n#shortcuts button:hover,#social .exprGrid button:hover,.targets button:enabled:hover{background:#facb8124}\n#social .exprGrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}\n.expr{display:block;aspect-ratio:1;background-image:url('reactions/expressions-v321.png');background-size:400% 200%;background-repeat:no-repeat;width:100%;pointer-events:none}\n#social .exprGrid button{flex-direction:column;border-radius:14px;gap:3px;padding:4px 2px 7px;background:#fff1;border:1px solid #fde5bf2b;white-space:nowrap;font-size:clamp(11px,3.18cqw,14px)}\n#social .exprGrid button .expr{width:min(100%,10.5cqh)}\n#social .targets{display:flex;gap:6px;align-items:center;border-block:1px solid #f7d48825;margin:12px 0;padding:12px 0}\n#social .targets button{flex:1;min-height:44px;border:var(--border);background:#ffffff0b;border-radius:24px;padding:3px;gap:4px;font-size:clamp(12px,3.45cqw,15px);font-weight:530}\n#social .targets i{width:clamp(24px,7cqw,35px);aspect-ratio:1;border-radius:50%;background-size:cover;background-position:center;border:1px solid #fdca885c}\n#social .targets button:disabled{opacity:.58;cursor:default}\n#social :is(.targets,.exprGrid) button[aria-pressed=true]{border-color:#ffca78;background:#f9b14320;box-shadow:inset 0 0 0 1px #f4c071;color:#ffda94}\n.sendRow,.destination{display:flex;align-items:center;justify-content:space-between;gap:6px}\n#social .expressSend{border-radius:22px;font-size:clamp(14px,3.86cqw,17px);min-height:44px;min-width:31%;padding:0 9px}\n#social .expressSend:disabled{opacity:.45;cursor:default}\n.destination{font-weight:490;font-size:clamp(12px,3.35cqw,15px)}\n.destination .expr{width:42px}.destination small{display:block;font-size:.9em;color:var(--gold)}\n.portraitExpression{position:absolute;inset:0;display:block;background:#fff6df;border-radius:50%;overflow:hidden}\n.reactionCaption{background:#2c231cfa;color:#ffdf9f;position:absolute;white-space:nowrap;left:50%;top:0;transform:translate(-50%,-76%);font-size:clamp(10px,2.7cqw,14px);font-weight:550;line-height:1.45;padding:2px 6px;border-radius:14px;box-shadow:0 2px 6px #0004}\n.expressFlight{position:absolute;pointer-events:none;z-index:88;filter:drop-shadow(0 3px 5px #29100766)}\n#statement{pointer-events:none;z-index:86;max-width:40%;max-height:16cqh;overflow:hidden}\n#statement.chatBubble{max-width:73%;top:auto;bottom:calc(10% + var(--bottomSpace));left:50%;transform:translateX(-50%);text-align:center;border-radius:15px;white-space:pre-wrap;background:#fffcf4;box-shadow:0 2px 8px #2817085e;border:1px solid #89633b77;font-size:clamp(14px,4cqw,19px)}\n#social button:focus-visible{outline-offset:-3px}\n@media(max-height:580px){#social .sh{height:32px}#social .exprGrid button .expr{width:min(96%,10cqh)}#social .targets{padding:7px 0;margin:7px 0}}\n@media(max-height:430px){#social .targets i{width:22px}#social .exprGrid button .expr{width:min(94%,9cqh)}#social .exprGrid button{padding:0 2px 2px;gap:0}#social .targets{padding:3px 0;margin:4px 0}#social .destination .expr{width:29px}#social:is([data-kind=chat],[data-kind=log],[data-kind=react]) .sh{margin-bottom:4px}}\n#app{width:100%;height:100%;font-family:KhatfaReadex,Tahoma,sans-serif}\n#board{height:100%;width:min(100%,72dvh);--bottomSpace:max(12px,env(safe-area-inset-bottom,0px))}\n#board header{top:max(1.5cqh,env(safe-area-inset-top,0px))}\n#board header>button:before,.bubble button:before{content:\"\";position:absolute;min-width:43px;min-height:44px}\n#board #score{cursor:pointer}\n#board .seat .avatar{display:grid;place-items:center;background-color:#58371c;color:#ffdfaa;font-size:calc(var(--d)*.46);pointer-events:auto;cursor:pointer}\n.avatar img{display:block;object-fit:cover;max-width:100%;width:100%;height:100%;border-radius:50%}\n.seat .tag span{max-width:17cqw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;direction:rtl}\n.seat[data-id=\"0\"] .tag span{max-width:23cqw}\n.seat.speaking .avatar{outline:3px solid #57edc2;outline-offset:2px}\n.seat[data-id=\"0\"] .concealed{display:none}\n#board .piece.hand{touch-action:none}\n#board .piece.hand:not(.legal){cursor:default}\n#board .piece .art i{pointer-events:none}\n#board .piece.dragging{opacity:.32}\n#board .ghost{z-index:120;pointer-events:none;transform:translate(-50%,-65%) rotate(-4deg);filter:drop-shadow(3px 9px 6px #26130f77)}\n#board .piece.aim .art{outline:3px solid #ffdf86}\n#board #rail button.soc{justify-content:center}\n#board #rail .soc:disabled{opacity:.7}\n#board #rail button[data-cmd=\"resume\"]{color:#ffd084}\n#board #strikeDock{direction:rtl}\n#board .strikeBalance{white-space:nowrap;padding-inline:4px;direction:rtl}\n#strikeDock .strikeCost{white-space:nowrap}\n#board .bubble{max-width:96cqw}\n#board .bubble .who{max-width:23cqw;overflow:hidden;text-overflow:ellipsis}\n#board .bubble button{font-size:1em;padding-inline:3.1cqw;position:relative}\n#board .bubble button:disabled{opacity:.65}\n#board .bubble .dial{flex:0 0 auto}\n#board .seat .tag{font-family:KhatfaReadex,Tahoma,sans-serif}\n#modal{direction:rtl;touch-action:auto;z-index:200}\n#modal section{position:relative;display:block;width:min(90%,360px);max-height:82%;overflow-y:auto;padding:18px;background:linear-gradient(160deg,#30231d,#1d1917);border:1px solid #ebc98366;border-radius:24px}\n#modal .dismiss{position:absolute;top:12px;left:14px;right:auto;width:40px}\n#modal h2{font-size:19px;line-height:1.6;margin:0 0 16px;color:#ffdaa0}\n#body button,#body .line{width:100%;display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid #ffffff18;min-height:49px;padding:6px 3px;font-size:15px}\n#body .line{font-size:14px;overflow-wrap:anywhere}\n#body .line b{color:var(--gold);white-space:nowrap}\n#body button[aria-pressed=true]{color:#ffdc92}\n#body .thumb{display:block;flex:0 0 42px;height:42px;border-radius:11px;background-position:center;background-size:cover}\n#body button span{flex:1;text-align:right}\n#body [data-cmd=leave]{color:#ffb09b}\n@media(max-height:650px){#board .bubble{font-size:clamp(11px,3.35cqw,14px)}#board #strikeDock{top:10.3%}#board .strikeBalance{font-size:9px}}\n@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}\n\n#board .art.X99.skin{background-size:cover}\n\n#board .seat:is([data-id=\"1\"],[data-id=\"3\"]) .tag{max-width:18.6cqw;gap:3px;padding-inline:1.2cqw}\n#board .seat .tag span{min-width:0}\n#board .seat .tag b,#board .seat .tag i{flex:none}\n#board .bubble .who{max-width:16cqw}\n#board .bubble .progress{flex:none}\n#board .seat:is([data-id=\"1\"],[data-id=\"3\"]) .tag b{font-size:.9em}\n@media(max-width:345px){#board .seat .tag{font-size:9.8px}#board .bubble .who{max-width:13cqw}}\n\n#board .avatar>svg{display:block;width:100%;height:100%}\n\n/* Passive mode label occupies the original header slot. */\n#board header #gameType{\n justify-content:center;align-items:center;text-align:center;line-height:1.42;white-space:nowrap;\n background:var(--glass);border:var(--border);box-shadow:var(--shade);cursor:default;\n font-size:clamp(10px,3.12cqw,18px);user-select:none\n}\n#board header #gameType[data-kind=cup]{font-size:clamp(9.5px,2.99cqw,17px)}\n#board #rail [data-cmd=chat]:disabled{opacity:1;cursor:default;color:#d7c7b8;filter:none}\n#board #rail [data-cmd=chat]:disabled svg{color:#d7c7b8}\n#board:has(#social:not([hidden])){touch-action:pan-y}\n#board #social[hidden],#board #social [hidden],#statement[hidden],#socialShade[hidden]{display:none!important}\n#social .history>div{position:relative;flex:none;min-width:0}\n#social .history>div:not(.mine){padding-inline-end:35px}\n#social .history .report{position:absolute;top:2px;left:1px;width:32px;height:34px;color:#f3d1a9c9}\n#social .history .report svg{width:16px}\n#social .history bdi{white-space:pre-wrap;overflow-wrap:anywhere}\n#social .targets button,#social .destination,#social .destination span{min-width:0}\n#social .targets bdi,#social .destination small{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n#social .targets i{display:grid;place-items:center;flex:none;overflow:hidden;font-style:normal;color:#ffd595;background-color:#624125}\n#social .targets i :is(img,svg){width:100%;height:100%;object-fit:cover}\n#social .expressSend,#social .destination .expr{flex:none}\n#board .seat:has(.seatMessage,.reactionCaption){z-index:84}\n#board .avatar{isolation:isolate}\n#board .avatar>.portraitExpression{z-index:3;pointer-events:none}\n#board .portraitExpression .expr{width:100%;height:100%}\n#board .reactionCaption{pointer-events:none;z-index:4}\n#board .seatMessage{\n --gap:13px;position:absolute;pointer-events:none;width:max-content;max-width:min(57cqw,270px);\n color:#271e16;background:#fffcf4;border:1px solid #89633b77;border-radius:15px;padding:6px 10px;\n font-size:clamp(13px,3.8cqw,18px);font-weight:500;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere;\n box-shadow:0 2px 8px #2817085e;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;\n bottom:calc(100% + var(--gap));text-align:start;z-index:5\n}\n#board .seat:has(.reactionCaption) .seatMessage{--gap:29px}\n#board .seat[data-id=\"0\"] .seatMessage,#board .seat[data-id=\"2\"] .seatMessage{left:50%;transform:translateX(-50%)}\n#board .seat[data-id=\"2\"] .seatMessage{bottom:auto;top:calc(100% + 2em + 4px)}\n#board .seat[data-id=\"1\"] .seatMessage{right:0;border-bottom-right-radius:3px}\n#board .seat[data-id=\"3\"] .seatMessage{left:0;border-bottom-left-radius:3px}\n#board .seat:is([data-id=\"0\"],[data-id=\"2\"]):has(.seatMessage):after{\n content:\"\";position:absolute;left:50%;width:10px;height:10px;background:#fffcf4;\n transform:translate(-50%,50%) rotate(45deg);bottom:calc(100% + 14px);z-index:6\n}\n#board .seat[data-id=\"0\"]:has(.seatMessage):has(.reactionCaption):after{bottom:calc(100% + 30px)}\n#board .seat[data-id=\"2\"]:has(.seatMessage):after{top:calc(100% + 2em - 5px);bottom:auto;font-size:clamp(13px,3.8cqw,18px)}\n#board #statement{left:50%;transform:translateX(-50%);top:29.3%;max-width:78%;text-align:center;width:max-content;background:#30251df2;color:#ffe2af}\n@container (max-height:435px){\n #board #social{padding-block:7px}\n #board #social .sh,#board .chatTabs{margin-bottom:4px}\n #board #social .history{height:clamp(45px,calc(91cqh - 184px),130px);min-height:34px}\n #board #social form{margin-top:5px}\n}\n"+'</style>'+"<div id=\"app\" data-scene=\"1\" dir=\"rtl\" lang=\"ar\">\n<div id=\"wall\"></div>\n<main id=\"board\" aria-label=\"ميدان مجابيد\">\n <div id=\"world\"></div>\n <header>\n  <button data-cmd=\"menu\" data-icon=\"menu\" aria-label=\"قائمة اللعب\"></button>\n  <div id=\"gameType\"></div>\n  <div id=\"score\" role=\"button\" tabindex=\"0\" data-cmd=\"details\"><div><span>لنا</span><b id=\"us\">0</b></div><i></i><div><span>لهم</span><b id=\"them\">0</b></div></div>\n  <button data-cmd=\"hand\"></button>\n  <button data-cmd=\"sound\" aria-label=\"الصوت\"></button>\n </header>\n <div id=\"stock\" aria-label=\"رزمة السحب\"><div class=\"back\"></div><b></b></div>\n <div id=\"strikeDock\">\n  <button data-cmd=\"strike\" aria-pressed=\"false\">\n   <svg viewBox=\"0 0 36 36\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">\n    <path d=\"M2 27h27M5 32l3-2m14 0 4 3M5 23l-3-3m27 3 4-4M7 14l-2 3M13 4l-2 3\"/>\n    <g transform=\"rotate(24 19 14)\"><rect x=\"12\" y=\"3\" width=\"15\" height=\"21\" rx=\"2.4\" fill=\"currentColor\"/><path fill=\"#875125\" stroke=\"none\" d=\"M20 7l3.5 6-3.5 6-4-6z\"/></g>\n   </svg>\n   <span><strong>ضربة</strong><small><i class=\"dinar\"></i>100</small></span>\n  </button>\n  <div class=\"strikeBalance\" aria-live=\"polite\">تدريب مجاني</div>\n  <span class=\"strikeCost\" hidden></span>\n </div>\n \n <div id=\"seats\"></div><div id=\"pieces\"></div>\n <div id=\"note\" aria-live=\"polite\"></div>\n <div id=\"rail\"><div class=\"tools\"></div><div class=\"tools\"></div></div>\n <div id=\"float\"></div><div id=\"allCards\" hidden></div>\n <div id=\"socialShade\" hidden></div>\n <div id=\"social\" role=\"dialog\" aria-modal=\"true\" aria-labelledby=\"socialHeading\" hidden></div>\n <div id=\"statement\" role=\"status\" hidden></div>\n <div id=\"gestureInset\" aria-hidden=\"true\"></div>\n</main>\n<div id=\"modal\" hidden>\n <section role=\"dialog\" aria-labelledby=\"heading\">\n  <button data-cmd=\"close\" class=\"dismiss\" data-icon=\"close\" aria-label=\"إغلاق\"></button>\n  <h2 id=\"heading\"></h2>\n  <div id=\"body\"></div>\n </section>\n</div>\n</div>\n";
shadow.querySelector('style').textContent+='#board .seat.passed .vote{pointer-events:none;z-index:8}#board .bubble:has(.tally){gap:1.45cqw;max-width:96cqw}#board .bubble:has(.tally) .who{min-width:0;max-width:18cqw;white-space:nowrap}#board .bubble .tally,#board .bubble .progress,#board button[data-cmd=vote]{flex:none}#board button[data-cmd=vote]{min-width:56px;touch-action:manipulation}';
shadow.querySelector('style').textContent+="\n#board #social[data-kind=react]:not([hidden]){\n display:flex;flex-direction:column;max-height:82cqh;overflow:hidden;\n background:linear-gradient(155deg,#17382f,#102922 52%,#151f1a);border-color:#bb9861;\n padding-inline:3cqw\n}\n#social[data-kind=react] .sh{color:#ffe0a3;margin-bottom:6px;flex:none}\n#social[data-kind=react] .exprGrid{\n min-height:0;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;\n grid-template-columns:repeat(4,minmax(0,1fr));gap:1.2cqw;padding:1px 1px 5px;\n scrollbar-width:thin;scrollbar-color:#bca26c44 transparent\n}\n#social[data-kind=react] .exprGrid button{\n position:relative;display:flex;align-items:center;justify-content:center;gap:0;\n background:#0000;border:1px solid transparent;padding:3px 0;min-width:0;\n transition:none;transform:none;touch-action:pan-y\n}\n#social[data-kind=react] .exprGrid button[aria-pressed=true]{\n background:#edb95022;box-shadow:inset 0 0 0 1px #efc074;border-color:#f5cd8a\n}\n#board .expr{border-radius:50%;box-shadow:inset 0 0 0 1.4px #efca81;background-color:#215343;animation:none;transition:none}\n#social[data-kind=react] .exprGrid button .expr{width:min(92%,9.2cqh,90px)}\n#social[data-kind=react] .exprGrid button span,#board .majlisCaption{\n display:block;background:linear-gradient(#39281f,#241914);color:#fff3d9;\n border:1px solid #ddae63;padding:1px .32em;border-radius:20px;line-height:1.55;\n white-space:nowrap;font-size:clamp(9px,2.76cqw,14px);font-weight:550;\n box-shadow:0 2px 4px #0005\n}\n#social[data-kind=react] .exprGrid button span{position:relative;margin-top:-.76em;min-width:75%}\n#social[data-kind=react] .exprGrid button[aria-pressed=true] span{background:#f7cd8a;color:#26170a}\n#social[data-kind=react] :is(.targets,.sendRow,.feedback){flex:none}\n#social[data-kind=react] .targets{margin:6px 0;padding:7px 0}\n#social[data-kind=react] .destination{max-width:58%}\n#social[data-kind=react] .destination span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n#social[data-kind=react] .feedback{font-size:clamp(11px,3cqw,14px);color:#ffd899}\n#board .seat>.majlisPhoto{z-index:2;pointer-events:none;background:#1c4437;inset:1px}\n#board .seat>.majlisCaption{\n top:auto;bottom:1%;transform:translateX(-50%);width:max-content;\n font-size:clamp(9px,min(2.7cqw,var(--d)*.19),14px);pointer-events:none\n}\n#board .seat:has(.majlisPhoto):not([data-rank]) .tag{bottom:auto;top:101%}\n#board .seat:has(.majlisPhoto)>.dial{\n align-items:start;box-sizing:border-box;padding-top:8%;font-size:calc(var(--d)*.39);line-height:1\n}\n#board .seat:has(.majlisPhoto)>.dial[data-count]:after{top:0;bottom:auto}\n#board .seat:has(.majlisPhoto)>.majlisCaption{line-height:1.36;padding-block:0}\n#board .seat[data-rank]>.majlisCaption{bottom:0}\n#board .seat.passed:has(.majlisPhoto) .vote{bottom:65%}\n#board .seat[data-id=\"1\"]>.majlisCaption{margin-left:-1cqw}\n#board .seat[data-id=\"3\"]>.majlisCaption{margin-left:1cqw}\n\n";
// Spectator mode puts the safe-area inset below its dedicated footer.
shadow.querySelector('style').textContent+='#app #board #gestureInset{height:var(--watch-inset,var(--bottomSpace))}#app #board #rail{bottom:var(--watch-inset,var(--bottomSpace))}';
const app=$('#app'),board=$('#board'),pieces=$('#pieces'),seats=$('#seats'),note=$('#note');
// Keep the draw anchor intact for the last card's flight.
const stock=$('#stock');
stock.insertAdjacentHTML('afterend','<div id="lastRound" role="status" dir="rtl" hidden>الجولة <strong>الختامية</strong></div>');
const lastRound=$('#lastRound');
const paths={
 cards:'M5 18 2 5l10-2m-5 17 3-16 12 2-3 16ZM15 9l2 4-3 3-2-4Z',scenes:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 17l6-6 5 5 3-3 4 4M14 8a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',shuffle:'M3 6h2c6 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
 rows:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',
 plus:'M12 4v16M4 12h16',menu:'M3 6h18M3 12h18M3 18h18',close:'M5 5l14 14M5 19L19 5',next:'M15 5l-7 7 7 7',prev:'M9 5l7 7-7 7',
 sound:'M11 4v16l-6-5H2V9h3ZM15 8q4 4 0 8m3-11q7 7 0 14',mute:'M11 4v16l-6-5H2V9h3ZM16 9l6 6m0-6-6 6',
 check:'M4 13l5 5L21 6',focus:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',restore:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
 info:'M12 22a10 10 0 1 1 0-20 10 10 0 1 1 0 20ZM12 11v6m0-10v.4',
 play:'M7 4l13 8-13 8Z',stop:'M5 5h14v14H5Z',
 hand:'M10 19H6L2 7l6-2m9 0 5 2-4 12h-4M9 3h6v16H9z',
 paint:'M3 4h18v8H3zM3 9H1v6h11v3m-1 0h2v4h-2z',
 replay:'M4 12a8 8 0 1 0 2-5L3 10m0-6v6h6',
 chat:'M20 4H4Q2 4 2 7v9q0 2 2 2h3v4l5-4h8q2 0 2-2V6q0-2-2-2ZM7 9h10M7 13h6',
 sparkle:'M10 4q1.5 7 8 8.5Q11.5 14 10 21q-1.5-7-8-8.5Q8.5 11 10 4ZM19 2v6m-3-3h6M19 16v5m-2.5-2.5h5',
 group:'M3 16V11a9 9 0 0 1 18 0v5M3 12h4v8H5a2 2 0 0 1-2-2ZM21 12h-4v8h2a2 2 0 0 0 2-2Z',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
 off:'M9 5a3 3 0 0 1 6 0v6M9 9v3a3 3 0 0 0 4 3M5 11v1q0 7 7 7a7 7 0 0 0 5-2M19 13v-2M12 19v3M2 2l20 20',
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="'+(['play','stop'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const suits={S:'بستوني',H:'قلوب',D:'ديناري',C:'سباتي',X:''};
const scenes=window.KhatfaScenes.items.map(x=>x.name);
const label=r=>({11:'J',12:'Q',13:'K',14:'A',99:'جوكر'}[r]||String(r));
const say=c=>label(c.rank)+' '+suits[c.suit];

paths.chatOff='M8 4h12q2 0 2 2v10q0 1-.7 1.5M16 18h-4l-5 4v-4H4q-2 0-2-2V6q0-1 .7-1.5M13 9h4M7 13h2';
let FX;const tableAudio={slap:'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'};
// Khatfa card foley. Edits of Sound's paper handling and carpet landing take.
// Each sample is mono PCM16 at 24 kHz, available offline on the first gesture.
(() => {
  'use strict';
  const pcm = {"land": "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", "slide": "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", "skid": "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", "slip": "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", "lift": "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", "brush": "AAABAAUAAwD9/wgAHAAUAAcAKQAYAHn/zf5v/qr+4v8XAa0AO/8D/7r/v//S/jP+Iv/w/cb7ZwHBCr0LsAcHCM8IGAXIAR8B6P4m/K776frZ+E74sv3rAuD9+ffg+qn9iPtI/GYAsgDr/KD5vPzyBjQOQg3xBQz7u/Qi+ZIE0woeBZn+j/6V+mnzVPZ9AG8GyQb0Axn+Lvl3/PQGdg6gDB4FGf/Y/Mz9eAIyBKX+q/0XAx4B8/gO96/8MQT0CDAGmPxC9BvyWPQ6+YD9SP3y+2gATgYFBBYArAB4/rT6ovziAJ0CBgbYCvAHMgCf/2MDIgKH/C34g/fH9x77qgi7F0YYmgok+p3vT+25893/FQmkC9YK1AfhARX9T/v0+Mv2qff1++0AnwGt/RL6fPpd/pICrQJa/gj5pPVv98f8aP69+U/0L/Nd9pT+MAd7AyX4vPYT/GX7X/aF85nz+PNx9M32K/kf/PgAGAUIB4kEefMA1f7mBE+/cuBtzjci+CPphcGos/XttifFF4f1hQHQJjIVqsYlqhHc0iOP64us29Z3PuVG+w3K6bL/8BUk/wHeteguEpAaG/sH9R0XCyM7AzjhBuc3Aq0DaPRX+M4GtwS9+Af64gLRAV37KPlj+5X8JfwYA2cIpPyO9P0DYxNmD6MFZQDU+0T2wfEq7uPsqvb/CeoRsQUr+VL9SgdzBbn7HfsxAj4FhAcID4gTXQ0UBWsGdA55EWkKxf039eb1x/vpAT0G6QVSAFz5v/Nx8n33BPu99k3zSfiI/8AApf6LAeAI+QtTBhX9MfuXA9gNYxGCDW8JXgfWAJH6Bf7LA8gB2vrd9Y32RP4ACHsIK/1z8wf0dfYQ9un5XAFZAgv9S/yOAaME0wGs/Kf7LwESCB8I5ACZ+7j7hvw2/V3/pAI/Bf8EdAGd/bf8zvtn+Nv2d/p//77+L/vj/psDp/8b/v8EJgjEAtr4B/NV/tgRJQ4C9J7r3/8xEf4FXOoc4+T2IQklD04Q4v3111DJs+XVEwwiEhFo/1oCHAoo/+fuufPiBLUFgPoQ/usNJRftEe/8quYa4Y7scf0fB2IL8g9xCp325uvl+EkK7QjH/sABEQ2UEaQOGgtLDS0RogxrAzQA5AQdDtQTWA6qAFL32/kV/jn48PEt9vj+ewI1/vL9mwpEEX0DDfGR6vHtXPX0BIkXMxt6DsH9VvjZAWwJigUZAPz/MQHy/df6//7iAW77+/Gd7UXxhftCBbYFiQFrAdv8Y/KQ8kH9HwPwAh8FzAjABwIEyQMmBwIIZwDo9S/30gGfBKv+SvqY+aL5FPjT9Bf1zvzLBNIF3gPJAwgDa/+s+v73w/thA+EHJQkFCPgCDP04+x387fwI/2sB1QD+/nr9p/wpAFYFjgQl/qj56PvbAKADcAUPBcL/YvyNANAEzwNbAQT/NfyY/I4C1ggqCU8Eb/4a+hX4m/f9+O/94wKdAk4AhP+W/TX71/0YBDgFNQDQ/J3+NAJ8A2sCQgLNAicBA//o/hkB2AQ7BsYCDv/l/uL/bP/w/QL9h/zn+z3+mwMaBSsDnwItAfH+Nv6v/jAA8QB8/+L8xPysAWIFxgG2+2P5MvxLANj+n/k2+QAAYAbkA7z96f0SAKD9CvyW/zYD0AQhBpgFFgSIAa/7+Pdu/DME5gYXBnQGeQWLAWr/QAITBtgESf86+yb8DAEIBJ0B1/7K/rf9/vrx+vD+FQK2ALD+9f3M+5z6kPym/tz+Q/0a/TkA0wF8AT0C1wA3/f36PfoF/Iz/8f82/Yf7qft8/jIDrwQxAqP/FADSAfUBqwDr/FP59foW/UH8wPx6/eb7N/p1+pv8Yf/lAYsCbwDy/Z38zfzU/Hb+IgkNE9sUoRE0/x3yLwOqDkz/gPaT/lwCAf++Ar0KhQMm9oH0R/ZA+8ABfwHiA/oFs/6c91r6dAGlAswCZgXKCHoRlRQeB1z6Ov1XBdkIKAaeArUGuQvnBCT7yP2P/tf2PPyjCtcKLwGx/44DYv1o8uvx8vqFBTgGvf2V+/H5f+4G6UTwXvOz9ZP+sv/W/rgEMAE19KD50xBdEeD2Ud0J4ZIRTCFYAOoH6BPz7Avi4AyRJqcYif+w7s/tM/96BQv0NPXZBlj88fOhDP8ZFQlS9CrqXfCzBIsNYgoOEZkUFgbd+Uf5dPiC+tb/Nv8wAK0Dzf5m/GUD/ATYALEDkwbu/of8qQZaC0cHlANxAl0BKP36/GsD4wWvA/IAxABbB14MqggNBGMAPfdU7knvP/Xz+FD94AM1B/EFRgaeBygBu/XQ8GH37wQcDt8Khfxi76jtlPdKBgoN1gSG8z7ovutl9+n+gP1j9yz1Pvr1AAgDGgOzBfYFbgIYAggFFQW+AQUDQQrhC18ITgsPE2gT5wfM/oP8PPjy/vcFZPxSFGIoLMCejO+XXwGbSyFetV8zLkPJxcdl+PoC1yAcMnzve9BdG1pJSSz58N7aF9kTzN/Fz+LZFyUllfjF0zLo7ghXBBX1r/bDB9gOJPmF7dANqjIuOLohrvpL5vjsn/WNARocYybICG3wzgmVJosUfegr3f7mS+ZY7h8F+A7/Bb75lPnuCGwXcxH//LfyW/k0Ba4MTw9+ExEbzxyFDlj8f//7CJD/Bfa5/V0FCQXRCp4R6AYr8gHnPucA76z5nv8N/rP4+PPs7w/ux/GQ+R7+L/g27afniOlk86MAFwe0BrwD5P7d/C4BVgfuCGYEdgCdBtsTzRmLFAwNcQj5BLEBqAI7Ch0PWwouA9AA0QBV/3T9GPuT9FrsYOmJ7Qr2EP02/Wn5bfhK+Uv4BvcI+HT6QPwJ/vsACQXNCf4L8wj0A+4B2QJ+BEkFQwRHBC8FSQTbBrQMuAe89sLsxus76Xbrcfbn/+D/wfhp9lX8jf6M+M3xwu9U9cn/BAdPCkUNGQytBfACvATMBGsGVAwMEWAPVAUb/H/+WwMMAvcB3APBAgUC0gJ0AUL/ef9yARgEKAfjCCIIGgUBABH8w/0EA/wEcAEy/EP5mvlB+8f64Pea99D6+/sC+2z7sPyK/Qr9JvxW/ioCXAIuAJQA8AFEAnoEYweZBmAEpQXaCN8IgwRoAPj/+QAcAVEB6QLaA4oBBP73/Fz/4QI1A3j/S/xc/dwAogKmAZz/mP3m/SgCuAXYA3r+yPr8+oL7HPs6/UH/Af67/Wz+ZPzN+1v/awCy/X7+0AOjB0UGbQLwAQAF3wbZBYYExgNVAOT61/hB+iz8E/8tAg8BqPpd9KPykfX1+skAjgUbBCf9r/u8AGsCNgDn/y0Ayv45/4wCuAQ+BFUCEAAu/tX92P9GAbUAsgCCAY0DeQY4BTUAPv7M/7r/Cf64/mMA5/+e/tP+5//b/vD7mPqa+8n9ev4i/If6Hf2ZARIDIAGxAIADGQayBTcDFwKpAmwCBgHE/+r/nABNAGcBSAQ1A7L+Rf02/g/+Pf7G/mX9GPz8/ID9r/y8/AX95fuG+9z9KQBVAZoC7ADJ/G/8PQAbA9gCRQIiA8YCFQFoAScDVQPeAdv/Pf46/qv/fgB6/3f9Ovx9/XsA3gIDBCcEbgK0/qv7z/sM/nAApAFAAS4BsAGrAW4AOf0D+5n8Of8rAa8CHABS+i35wP0FA9gFKARRALIAdQOHAnYADQFXApABTwA7A/wG0QSFAG//Hv2J+DH3uPiL/gYHewhKBMkB4gHhBPQLJg7vA0v9JwMmBBj+iAFQCtf71Nio2BYEBxbBAof5JPvR83/sX/Y3CWMM6f9L+P39nQjwDaYLWQiiA8n+lwbkDvH/1Ocg6mkHKRpTFQoKTv5I88P4Vg0XE00Db/cC/UoHfQjdAv767fAc7w/6rwJaA8r/WPbT7kfvXfGs9aT/JAc4BukB0f46/A/82gFBB60EOwAWAc0CaQFT/fv7mALJAk/2B/Kd+Yz/LgUrClIGt/5G/Z8AQwI1ARIBhAKUA1cFzwTn/9n+7ADk/kj/+gHR+370/PdCAxMKaQM2+9n8IAG+BKsJDguvBND74floAiMOvA7sAY34r/x6BFsFgQBA+wP6m/0XACP9o/lG+mn9kgBcAvEDBQD29Zv3XwKSAmr/YAM0BWADSwUjB6wCv/z6/CUBrQKfARsA9v50AZkF2wKr+2v5vvuyAI4FMARC/Gz0+/fXBP4IKQM1ACj/Fvxq/Az+xfwi/WT/Z/9G/10Ax//k/zgAuvy8+ev7pgNHCh8HPP0k9NfyDvxMCCUKqP8X/DQFmQqlBon/pflY+Dn8BP1m+F34bv0//kz9O/6B+0v7iwA2/4j5bfqsAMEE1wXvCQgKRP9zCjgq4BaG5fYCPij66rG2CNobKt0/4y9O86ixdr8yDGkglu/wrxC1RTNJZZw2Bdo05GL9+PB8+SgTZRY1EmoOs/02/C0NuAxqBGEEx/3s8ZLxkf4fC58Lhv888hH2fwWpBhX7tvrFBGoFTAIiDvgbAhdjA4vtFOHe6qMAxARP/RT96/2X/o0B+Pzg9JbzbvEh8Av6MAOf/wj6s/pY+6f5Kfod/bEBwAe5CgUKig61F/QWwwkq/Gz7hguJFe0Ig/vA/NAAcgW8DH0LRwHB+5P86vyV/FT8mfrl+ob+Mf/r/WUAnQHz+/f22/hx+536hvlI/bEC6gCN/d/+iP11+Yb6lvwu+Z72PPvtAygKsAqZBnMA/PpG+R77Zvy//JoA+AgLEK4PBAoQBa4CmQNQBnkFCv+4+gz/BAOMAKMArQOkAL/5w/at9kX1avQM9un2RPWO9Dv5WADxAvECAwQzBnEHDQZPCSgPowxXA9H4w/VC/m8BBvhi87/1v/e9AXUQihDl/8XxjvMm/UAFSA/bFlwTWwyRCLT/3vQK9KT56wCsBx4IuQO7/gz4mPHQ89H78/yj+sH67vOp6L/oRvCE9YYIWiViJbUQUxJXHYEP3eQVyxXcRPHS9VoG7RPACb76ofWY8lr0GveE89f5IAdUCWUH8QniDXIODgrQA2z6YPFZ9c3+//4cAqYOihSpD8EHYgO4BIkDAf0w/SgGkwksBmgGIwlkCX0F4v36+C/53vpJ/Pj6A/ji97T55vrM+w/9q/0a+133bflh/9QA7P9PApsDFQEZ/7D+oP4cAHsB/f28+jr9R/8kAesGHwm6Awv+pvwl/q7/9/+XAQMG4wlwCl8JjQhXBjwCWv8+/6f/nP4k/af8hfyO+iP5gPzY/jT9Kv5aAGD/iv6FANABd/6r+Qv6mv4kAVkAAgALAo0DdgJ0AL/+pv0E/sT/tQE2A9kDVANgA6cDjgEi/5/+bv6m/gQBkQNFAxAC5wErAcf/SgC+AYH/3/v2/B0Axv9x/W/9bwCJAmkAov0k/nT///+RAQkDjgHA/ykBIAJ0AFL/iP4d/Rn9TP4C/3j+/fxu/F79of7f/8QA9//v/dr91AC3A/IDZQL4ADkAGQDSAMIAbP96/18AdgDrACYAnv0b/fL9sv2I/mkAkv9e/gUB7QGE/Ub77P0//w38MPmB/5EIFANK+OH7BgRQAWv81v/BA5YBKgD0AWUCpAG8ABEAqgGpA5QCuP+c/qj/7ABJAZgA5gDtAnwCf/8D/1oA7P/I/iz/SgABABX/qf8cARsCcQIYAhQBuP8s//T/5wApAdIAQADEAMMBAwDN/FX8Av5u/yQATQDKAH4BkAB+/g/9YvxJ/eb/rgG3AWoB4ACn/6j+Qv8YAeMBBgE6ALMAggHnAKT/sv99AHIAyv+e/y0A5wAwAWQA9/7e/gMAmgC8AEcA5f4W/vb93/1y/9ABXgF8/3L/EQC0/0j/i//O/9D/OADDAJAAqP/n/hb/7v9NAIv/af4z/vn+2/8SACEAJQHyARwBHwAlABUAav8K/03/pv///6oATgFGAZkAxf8k/wD/bv8BAEkANAA+AMUAGAEBAccACwBf/5X/EQBeAIUA8f8H/z7/MgB0AP7/nf+u/83/rP+Z/9z/OQBGAPf/yP/o//D/7v84AIIAWADJ/2b/jf/w/y0AKAD9/w8AVwBWACcAIgAaAO//5P8kAF0AHQCs/6T/5f///+r/zf+6/8X/7v8SAAsA0/+o/7T/1P/0/w0AFgAbABQA+P/n//X/CAAQAA4ADgAPAA0AEQAYAAYA5f/d/+v//P8LAA4ABwAGAA0ACAD4//f/AwAJAAoACQAIAA0AFQAUAA4ABgD+//z//f/7//z/AAABAAMAAwACAAAA///7//n/+//7////BgABAPb///8NAAQA+v///wMAAQABAAEAAQABAAAAAAABAAEAAAAAAAAAAAAAAAAA", "edgeA": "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", "edgeB": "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", "edgeC": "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", "close": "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", "fan": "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DAAEAAEAAQAMABIAAgDp/+v/CAASAAwAAQDu//T/CwAAAO7/CQAgAAoA8P/r//H/AgATABIACQD2/97/5f8AAA8AFAAWAAcA6v/b/+X/9P8LAB4AGgAQAAsA+//m//H/BgAAAPL/9P8CAAkABAD//wMACgANAAEA8P/t////CgD9//v/CAAAAPD/8v///w4ADQD7//z/CgAMAAYA+v/u//H/+v/7//z/AwAHAAQAAAABAAkADwAMAAEA/P8GAA0AAgD5////BQD///P/8v8DAA0ABwABAAEAAAABAP7/+/8CAAkABQD8//n/+v/3//v/CAAIAP7//f8CAAkACQD///z/+//5//3/AQD+////AAD7//z/BgAJAP3/8//2////CQAKAAMA+//4//3/AAABAAMABwALAAUA+f/8/wEA/P/4//7/AAAAAAEA///7//7/AwAEAAIAAgADAAMAAAD9//3/AgAFAAIA////////AAACAAIA///8//3//v8AAAAA////////AAD///7///8CAAMAAQAAAAEAAgABAP///v8AAAAAAQADAAIA//8AAAAA//8BAAEAAAABAAAA//8AAP///v8AAAIAAgABAP////8AAP//////////AAACAAIAAAD/////AQABAAAA//////////8AAAEAAQABAAEAAQAAAAAAAAAAAAAA////////AAABAAEAAAD/////AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"};
  Object.assign(pcm,tableAudio);
  const cards = Object.create(null), active = new Set();
  let voice=null;
  // Some embedded browsers expose media playback without a Web Audio context.
  const media=new Map();
  function playMedia(key){
    if(!enabled||!Object.hasOwn(tableAudio,key))return;
    if(key!=='countdown')for(const [id,clip] of media)if(id!=='countdown')clip.pause();
    if(!media.has(key))media.set(key,new Audio('data:audio/wav;base64,'+tableAudio[key]));
    const clip=media.get(key);
    clip.volume=key==='countdown'?.42:.74;
    if(clip.readyState>0)clip.currentTime=0;
    clip.play()?.catch(()=>{});
  }
  const volume=.74;
  let ctx, master, enabled=true, lastEdge=-1;
  function unlock() {
    if (!enabled) return;
    try {
      if (!ctx || ctx.state==='closed') {
        const AC=window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx=new AC({latencyHint:'interactive'});
        master=ctx.createGain();
        master.gain.value=volume;
        master.connect(ctx.destination);
        for (const [name,data] of Object.entries(pcm)) {
          const bytes=atob(data).slice(Object.hasOwn(tableAudio,name)?44:0);
          const clip=ctx.createBuffer(1,bytes.length/2,24000);
          const samples=clip.getChannelData(0);
          for (let j=0;j<samples.length;j++) {
            const s=bytes.charCodeAt(j*2) | bytes.charCodeAt(j*2+1)<<8;
            samples[j]=(s<<16>>16)/32768;
          }
          cards[name]=clip;
        }
      }
      if (ctx.state==='suspended' || ctx.state==='interrupted') ctx.resume()?.catch(()=>{});
    } catch { /* Audio is optional in embedded browsers. */ }
  }
  function setEnabled(value) {
    enabled=Boolean(value);
    if(!enabled)for(const clip of media.values())clip.pause();
    if (!master) return;
    const now=ctx.currentTime;
    master.gain.setTargetAtTime(enabled?volume:0,now,.004);
    if (!enabled) for (const node of active) {
      try {node.stop(now+.02)} catch {}
    }
  }
  function play(mode,event,pan=0) {
    if(!ctx&&(event==='countdown'||event==='voice'||event==='slap')){
      try{playMedia(event==='voice'?mode:event)}catch{}
      return
    }
    if (!enabled || !ctx || !master || ctx.state!=='running' && ctx.state!=='suspended') return;
    const when=ctx.currentTime+.002, position=Math.max(-1,Math.min(1,Number(pan)||0));
    const speed=.963+.074*Math.random(), volumeWobble=.95+.1*Math.random();
    function sound(name,level,rate=1,delay=0,side=position) {
      if (!cards[name] || active.size>=24) return;
      const src=ctx.createBufferSource(), gain=ctx.createGain(), stereo=ctx.createStereoPanner?.();
      src.buffer=cards[name];
      const exact=event==='voice'||event==='countdown'||event==='slap';
      src.playbackRate.value=exact?1:rate*speed;
      gain.gain.value=exact?level:level*volumeWobble;
      if(event==='voice'){
        if(voice)try{voice.stop()}catch{}
        voice=src;
      }
      src.connect(gain);
      if (stereo) {
        stereo.pan.value=side*.59;
        gain.connect(stereo);
        stereo.connect(master);
      } else gain.connect(master);
      active.add(src);
      src.onended=()=>{
        active.delete(src);if(voice===src)voice=null;
        src.disconnect();gain.disconnect();stereo?.disconnect();
      };
      src.start(when+delay);
    }
    try {
      switch (event) {
        case 'play': case 'take': case 'bid': case 'throw': {
          // The edge is heard immediately. The soft flat landing follows it
          // within a few milliseconds, without a second, delayed impact.
          lastEdge=(lastEdge+1+Math.floor(Math.random()*2))%3;
          const level=event==='bid' ? 1.09 : event==='throw' ? .88 : 1;
          const rate=event==='bid' ? 1.03 : event==='throw' ? .95 : 1;
          sound(['edgeA','edgeB','edgeC'][lastEdge],.38*level,rate);
          sound('land',.21*level,[1.02,1.09,.96][lastEdge]*rate,.005+Math.random()*.013);
          const glide=event==='throw' ? 'slide' : ['slip','skid','slide'][lastEdge];
          sound(glide,.39*level,[.86,.97,1.09][lastEdge]*rate,.004);
          break;
        }
        case 'slap': sound('slap',.96);break;
        case 'countdown': sound('countdown',mode===1?.66:.49);break;
        case 'voice': if(mode!=='countdown'&&Object.hasOwn(tableAudio,mode))sound(mode,.88);break;
        case 'pass': sound('brush',.185,.95);break;
        case 'cancel': sound('lift',.19,.9);break;
        case 'select': sound('lift',.35,1.04);break;
        case 'draw': sound('slide',.42,1.14);sound('lift',.27,1,.114);break;
        case 'deal': sound('fan',.5,1.04);sound('slide',.26,1.11,.08,-.6);sound('skid',.24,1,.34,.6);break;
        case 'win':
          sound('slide',.37,.76);
          sound('skid',.3,.74,.089,position*.72);
          sound('close',.28,.94,.225);
          sound('land',.13,.93,.234);
          break;
      }
    } catch { /* A missing audio output cannot interrupt play. */ }
  }
  FX=Object.freeze({unlock,setEnabled,play});
})();
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),stamp=$('.strikeCost');
const fast=reduce.matches,timers=new Set();
const at=(x,y)=>({left:x+'px',top:y+'px'});
const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(state&&host.isConnected)fn()},ms);timers.add(t);return t};
const fx=(k,seat=0,ms=0)=>{
 const play=()=>{
  if(muted||document.hidden)return;
  if(['play','bid','throw'].includes(k)){
   GameSoundManager.playActionSound({tableLanding:true,capture:k==='play'});return;
  }
  FX.play(5,k,[0,.77,0,-.77][seat]||0);
 };
 if(ms)later(play,ms);else play();
};
const Strike=(()=>{
 const price=100;
  function flight(el,from,to,width){
   // Raise the face, hold it for a beat and drive it down in the last 75 ms.
   const dx=from.x-to.x,dy=from.y-to.y;
   const peak=Math.min(width*.48,to.w*2.58)/to.w;
   const side=dx>0?-1:1;
   const key=(at,p,raise,scale,pitch,shadow)=>{
     const x=(1-p)*dx+side*raise*.25;
     const y=(1-p)*dy-raise;
     return {offset:at,transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) perspective(800px) rotateZ('+to.a+'deg) rotateX('+pitch+'deg) scale('+scale+')',
       filter:'drop-shadow('+(shadow*.19)+'px '+shadow+'px '+(shadow*.62)+'px rgba(39,17,4,.36))'}
   };
   const w=to.w,s=from.w/w;
   const poses=[
    key(0,0,0,s,0,0),
    key(.14,.19,w*.24,s*.7+peak*.3,-9,9),
    key(.33,.64,w*.45,s*.12+peak*.88,-15,26),
    key(.46,.90,w*.48,peak,-10,32),
    key(.57,.975,w*.42,peak*.997,-7,29),
    key(.65,1,w*.26,1+(peak-1)*.74,1,18),
    key(.71,1,w*.08,1+(peak-1)*.25,3,5),
    key(.735,1,0,.93,0,0),
    key(.81,1,w*.035,1.06,1,3),
    key(.92,1,0,.995,0,0),
    key(1,1,0,1,0,0)
   ];
   return el.animate(poses,{duration:450,easing:'linear',fill:'backwards'})
 }
 function land(card,caption){
   stamp.textContent=caption;stamp.hidden=!caption;
   stamp.getAnimations().forEach(a=>a.cancel());
   const effect=stamp.animate(reduce.matches?[{opacity:1},{opacity:0}]:[
     {opacity:.9,transform:'translateY(0)'},{offset:.20,opacity:1,transform:'translateY(-6px)'},
     {offset:.76,opacity:1,transform:'translateY(-6px)'},{opacity:0,transform:'translateY(-12px)'}
   ],{duration:920});
   effect.onfinish=()=>stamp.hidden=true;
   if(!card?.el.isConnected)return;
   const surface=card.el.querySelector('.art');
   surface.animate([{outline:'2px solid #ffe196'},{outline:'2px solid transparent'}],{duration:320});
   if(reduce.matches)return;
   // Recoil the paper layer only. Do not move buttons, the viewport or any game coordinates.
   const paper=$('#pieces');
   if(paper)paper.animate([
    {transform:'translate3d(0,0,0)'},{offset:.14,transform:'translate3d(1px,5px,0)'},
    {offset:.34,transform:'translate3d(-2px,-3px,0)'},{offset:.55,transform:'translate3d(1px,2px,0)'},
    {offset:.76,transform:'translate3d(0,-1px,0)'},{transform:'translate3d(0,0,0)'}
   ],{duration:145,easing:'linear'});
   const mark=document.createElement('span');
   mark.className='strikeGlow';mark.setAttribute('aria-hidden','true');
   Object.assign(mark.style,{left:card.x+'px',top:card.y+'px',width:card.w+'px'});
   $('#float').append(mark);
   const ring=mark.animate([
     {opacity:.94,transform:'translate(-50%,-50%) scale(.97)'},
     {offset:.5,opacity:.45,transform:'translate(-50%,-50%) scale(1.17)'},
     {opacity:0,transform:'translate(-50%,-50%) scale(1.34)'}
   ],{duration:230,easing:'ease-out'});
   ring.onfinish=ring.oncancel=()=>mark.remove();
   for(const el of $$('#pieces :is(.base,.entry,.field)')){
     if(el===card.el||el.style.visibility==='hidden')continue;
     const dx=parseFloat(el.style.left)-card.x,dy=parseFloat(el.style.top)-card.y;
     const dist=Math.hypot(dx,dy);if(dist>2.22*card.w)continue;
     const k=Math.max(1,dist),tilt=el.querySelector('.art.X99')?0:dx<0?-1.35:1.35;
     el.querySelector('.art')?.animate([{transform:'none'},
       {transform:'translate('+(dx/k*5)+'px,'+(dy/k*5)+'px) rotate('+tilt+'deg)',offset:.27},
       {transform:'none'}],{duration:175,easing:'ease-out'})
   }
 }

 return {flight,land};
})();
let state=null,layout=null,history=new Map(),targetList=[],names=[],selected=null,gesture=null,pending=null,armed=false;
let lastTick='',scene=1,queued=false,clockId=0,failed=false,expired=false,lastRail='',lastSize='',modal='';
const seatRefs=['oIdent','oSeatR','oSeat','oSeatL'],localRefs=['meIdent','seatR','seatT','seatL'];
// One clock follows the current seat. It must survive portrait refreshes.
const seatClock=document.createElement('span');
seatClock.className='dial';
seatClock.setAttribute('role','timer');
seatClock.append(document.createElement('span'));
seats.innerHTML=[0,1,2,3].map(i=>'<div class="seat" data-id="'+i+'"><div class="concealed"></div><div class="avatar" role="button" tabindex="0" data-cmd="player" data-index="'+i+'"></div><div class="tag"><i></i><span></span>'+(i?'<b></b>':'')+'</div><div class="vote">'+icon('check')+'</div></div>').join('');
// Projection of a public view. No opponent hands, balances, matchmaking or decisions are reconstructed here.
const suitsByMark={'♠':'S','♥':'H','♦':'D','♣':'C'};
const face=c=>({id:c.id,rank:c.rank,suit:c.rank===99?'X':suitsByMark[c.suit]||'S',by:c.by,raw:c});
const slot=(ids,p)=>ids.indexOf(p);
function localView(){
 const players=G.players, seats=players.map((p,i)=>i), each=f=>Object.fromEntries(players.map((p,i)=>[i,f(p,i)]));
 const q=G.waqf,capture=G._captureView;
 const waqf=q||capture&&{...capture,holder:G.lastEater,rank:capture.contested.at(-1)?.rank,transit:true};
 const turn=G.turn===0&&G.phase==='turn'&&!G.busy;
 return {seats,me:0,names:each(p=>p.name),handCounts:each(p=>p.hand.length),myHand:players[0].hand,
  piles:each(p=>({top:pileTop(p),count:p.pile.length,points:p.pile.reduce((a,c)=>a+cardVal(c),0)})),
  mode:G.opts.mode,turn:G.turn,field:G.field,deckCount:G.deck.length,tierGoal:G.tierGoal,phase:waqf?'waqf':G.phase,
  waqf,voteReceipt:G.voteReceipt,turnDeadline:G.turnDL,allowPartner:turn&&turnState(0).allowPartner,
  canBid:q&&q.holder!==0&&!q.endgameGrabbed&&(!q.endgame||q.onlyBidder==null||q.onlyBidder===0)};
}
function getContext(){
 if(document.hidden)return null;
 if(visible('onl')&&typeof ONL!=='undefined'&&ONL.active){
  const final=window.MajabeedFinale?.presentation();
  const v=final?.view||ONL.view;
  if(!(final||ONL.status==='playing')||!v||![2,4].includes(v.seats?.length)||visible('onlWait')||visible('oOver'))return null;
  const member=v.me===ONL.you&&v.seats.includes(ONL.you)&&!ONL.spectateOnly&&(!v.viewerStatus||v.viewerStatus==='seated');
  const key=JSON.stringify([ONL.room,ONL.you,ONL.generation,ONL.sessionMatch,FB.user?.uid,member]);
  return {root:byId('onl'),online:true,member,final:!!final,key,v};
 }
 if(visible('game')&&!visible('results')&&typeof G!=='undefined'&&G.players?.length===4&&G.field&&G.deck)
  return {root:byId('game'),online:false,member:true,final:false,key:G.players,v:localView()};
 return null;
}
function allowed(c){
 if(!c||!c.member||c.final)return false;
 if(!c.online)return !G.busy||c.v.phase==='waqf'&&!c.v.waqf?.done;
 return ONL.stateReady!==false&&!ONL.paymentPending&&!ONL.spectateOnly&&uiOnlineCanPlay()&&!ONL.view.autoControlled?.[ONL.you]&&!window.UISessionReturn?.blocked('majabeed');
}
const remaining=m=>m.bid?(m.online?m.deadline-oNow()-1000:m.w.t*1000):m.deadline-(m.online?oNow():Date.now());
function passTable({v,online}){
 if(v.seats.length!==4||v.tableFormat==='duel')return false;
 if(online&&v.isFriendlySession===true&&v.friendlyBidPassEnabled===false)return false;
 if(v.mode==='team')return true;
 return v.mode==='solo'&&(online?v.isFriendlySession===true:!v.tierGoal&&!G.opts?.tierKey);
}
function project(c){
 const {v,online,member}=c,me=member?v.me:v.seats[0],start=v.seats.indexOf(me),duel=v.seats.length===2;
 const ids=duel?[me,null,v.seats[1-start],null]:v.seats.map((_,i)=>v.seats[(start+i)%4]);
 const own=member?sortHandPriority([...(v.myHand||[])]).reverse().map(face):[];
 const players=ids.map((id,i)=>{
  if(id==null)return {id:null,hand:[],points:0,count:0,name:''};
  const pile=v.piles[id]||{};
  return {id,name:online?uiPlayerName(v,id):v.names[id],points:pile.points||0,hasScore:Number.isFinite(pile.points),count:pile.count||0,top:pile.top&&face(pile.top),
   hand:i===0?own:{length:Math.max(0,Math.min(16,v.handCounts?.[id]||0))},auto:!!v.autoControlled?.[id]};
 });
 const w=v.phase==='waqf'?v.waqf:null,group=passTable(c)&&Array.isArray(w?.passed)&&ids.includes(w.holder);
 const passed=group?[...new Set(w.passed.filter(p=>p!==w.holder&&ids.includes(p)).map(p=>slot(ids,p)))]:[];
 const bid=w?{base:[],entries:w.contested.map(card=>({card:face(card),seat:slot(ids,card.by??w.holder)})),rank:w.rank,holder:slot(ids,w.holder),passed}:null;
 const turn=slot(ids,v.turn),deadline=online?(w?.deadline||v.turnDeadline):v.turnDeadline;
 const ticket=JSON.stringify([v.phase,turn,w?.holder,online?deadline:w?.contested?.length,w?.grabs,w?.contested?.at(-1)?.id,w?.transit]);
 const m={...c,ids,players,duel,turn,bid,w,group,ticket,deadline,field:v.field.map(face),left:v.deckCount,actions:[],lift:new Set(),phase:v.phase};
 m.scoresVisible=!v.hideScore&&!m.final&&(!online||ONL.stateReady!==false);
 const live=allowed(c)&&!w?.transit&&(!online||Number.isFinite(deadline)&&remaining(m)>0);
 m.ownTurn=live&&!w&&v.phase==='turn'&&turn===0;
 m.canVote=live&&group&&w.holder!==me&&!passed.includes(0)&&!w.done&&(online||w.t>0);
 if(m.ownTurn&&v.canPass)m.actions.push({type:'pass'});
 for(const card of own){
  if(w){
   if(live&&v.canBid&&w.holder!==me&&!passed.includes(0)&&(card.rank===99||card.rank===w.rank))m.actions.push({type:'bid',card:card.id});
   continue;
  }
  if(!m.ownTurn)continue;
  const take=(from,rank)=>{m.lift.add(card.id);m.actions.push({type:'take',from,rank,card:card.id})};
  const ranks=[...new Set(v.field.map(f=>f.rank))];
  if(card.rank===99){
   const normal=ranks.filter(n=>n!==99);
   for(const rank of normal.length?normal:ranks)take(null,rank);
  }else if(ranks.includes(card.rank))take(null,card.rank);
  players.forEach((p,i)=>{
   if(!i||!p.top||(!duel&&v.mode==='team'&&i===2&&!v.allowPartner))return;
   if(card.rank===99||card.rank===p.top.rank)take(i,p.top.rank);
  });
  if(!m.lift.has(card.id)&&card.rank!==99&&(online||throwAllowed(0,card.raw).ok))m.actions.push({type:'throw',card:card.id});
 }
 // Match the engine's partner protection when another legal discard exists.
 const protectedRank=!duel&&v.mode==='team'&&players[2].top?.rank;
 if(protectedRank&&m.actions.some(a=>a.type==='throw'&&own.find(c=>c.id===a.card)?.rank!==protectedRank)){
  m.actions=m.actions.filter(a=>a.type!=='throw'||own.find(c=>c.id===a.card)?.rank!==protectedRank);
 }
 m.settle=v.lastSettle?{seq:v.lastSettle.seq,seat:slot(ids,v.lastSettle.holder),cards:v.lastSettle.cards.map(face)}:null;
 return m;
}
function changes(old,m){
 if(!old)return null;
 const hand=new Set(old.players[0].hand.map(c=>c.id)),drawn=m.players[0].hand.filter(c=>!hand.has(c.id));
 const event={drawn},before=old.bid?.entries.map(e=>e.card)||[];
 const award=m.settle&&m.settle.seq!==old.settle?.seq;
 if(award){Object.assign(event,{type:'settle',won:m.settle.cards,seat:m.settle.seat})}
 else if(old.bid&&!m.bid){
  const win=m.players.findIndex((p,i)=>p.count>old.players[i].count);
  if(win>=0)Object.assign(event,{type:'settle',won:before,seat:win});
 }
 if(m.bid&&m.w.contested.at(-1)?.id!==before.at(-1)?.id){
  event.card=m.bid.entries.at(-1)?.card;event.seat=m.bid.holder;event.type=old.bid?'bid':'take';
 }else if(award&&event.won.at(-1)?.id!==before.at(-1)?.id){
  event.card=event.won.at(-1);
 }else if(!m.bid&&!award){
  const added=m.field.filter(c=>!old.field.some(o=>c.id===o.id));
  const played=added.find(c=>c.by!=null||hand.has(c.id))||added.at(-1);
  if(played){event.card=played;event.seat=slot(m.ids,played.by??old.v.turn);event.type='throw'}
 }
 if(event.card){
  if(event.seat<0)event.seat=old.turn>=0?old.turn:0;
  // Accept a drag origin only for this player's confirmed play in this turn.
  if(pending?.release&&event.seat===0&&pending.card===event.card.id&&pending.ticket===old.ticket&&
     old.ids[0]===m.ids[0]&&hand.has(event.card.id)&&!m.players[0].auto&&!m.players[0].hand.some(c=>c.id===event.card.id)){
   event.release=pending.release;
  }
  const receipt=m.v.khatfa?.last;
  const exact=m.online&&m.v.khatfa?.version===1&&!!receipt?.id&&receipt.match===m.v.khatfa.match&&receipt.cardId===event.card.id&&receipt.pid===m.ids[event.seat]&&receipt.seq!==old.v.khatfa?.last?.seq;
  const ack=pending?.strike&&pending.card===event.card.id&&event.seat===0&&hand.has(pending.card)&&
    !m.players[0].hand.some(c=>c.id===pending.card)&&pending.ticket===old.ticket&&!m.players[0].auto;
  event.slap=!!(exact||ack&&!m.online);
  event.lastStrike=event.slap&&event.type==='settle'&&!m.bid&&!!old.bid&&
    (m.v.lastSettle?.endgame===true||old.w?.endgame===true||old.left===0)&&
    event.won.length===before.length+1&&before.every((c,i)=>c.id===event.won[i].id)&&
    old.ids.every((id,i)=>m.ids[i]===id);
  if(exact&&ack)event.buyer={id:receipt.id,match:receipt.match,room:ONL.room,uid:FB.user?.uid,pid:ONL.you};
 }
 return event;
}

const moveFont=15;
// Display the current confirmed holder. Votes and redraws never replay a move.
const CaptureFX=(()=>{
 const notice=document.createElement('div');
 notice.id='moveFlash';notice.dir='rtl';notice.hidden=true;
 notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');
 notice.innerHTML='<div><bdi dir="auto"></bdi><span></span><bdi dir="auto"></bdi></div>';
 board.append(notice);
 const line=notice.firstChild,[who,action,target]=line.children;
 let current=null,showTimer,hideTimer,fade;
 const flights=new Set();

 function source(m,w){
  const {ids,players,member}=m,cards=w.contested;
  const valid=pid=>pid!=null&&ids.includes(pid);
  const actor=w.holder??cards.at(-1)?.by;
  if(!valid(actor)||cards.length<2)return null;
  const team=!m.duel&&m.v.mode==='team';
  const ally=actor===ids[0]||team&&actor===ids[2];
  const tone=!member?'watch':ally?'ally':'enemy';
  const name=pid=>String(players[slot(ids,pid)]?.name||'').replace(/[\u202a-\u202e\u2066-\u2069]/g,'').trim()||'لاعب';
  const personal=pid=>member&&pid===ids[0]&&name(pid)==='أنت';
  const self=personal(actor);
  let kind='bid';
  const describe=(verb,object='',other='')=>({tone,kind,actor:self?verb:name(actor),action:self?object:[verb,object].filter(Boolean).join(' '),target:other});
  if(w.prevHolder!=null||w.grabs>0||(!m.online&&w.lastGrab)){
   const prev=valid(w.prevHolder)&&w.prevHolder!==actor?w.prevHolder:cards.at(-2)?.by;
   const verb=self?'خطفتها':'خطفها';
   if(!valid(prev)||prev===actor)return describe(verb);
   return personal(prev)?describe(verb,'منك'):describe(verb,'من',name(prev));
  }
  const runs=w.capturePiles||[];
  const owners=new Set([...(w.fromPids||[]),...runs.map(g=>g.pid)].filter(valid));
  const taken=cards.slice(0,-1),seized=new Set(runs.flatMap(g=>g.ids||[]));
  const field=w.src==='field'||w.src==='both'||(!m.online&&String(w.src).includes('الميدان'))||
    taken.some(c=>history.get(c.id)?.k==='field')||
    (runs.length>0&&runs.length===owners.size&&taken.some(c=>!seized.has(c.id)));
  kind=owners.size?'pile':'field';
  const verb=self?'أكلت':'أكل';
  if(!owners.size)return describe(verb,field?'من الميدان':'');
  const place=field?'من الميدان و':'من ';
  if(owners.size>1)return describe(verb,place+(owners.size===2?'كومتين':owners.size+' كومات'));
  const pid=owners.values().next().value;
  return personal(pid)?describe(verb,place+'كومتك'):describe(verb,place+'كومة',name(pid));
 }
 function hide(){
  clearTimeout(showTimer);clearTimeout(hideTimer);fade?.cancel();fade=null;
  current=null;notice.hidden=true;
  who.textContent=action.textContent=target.textContent='';
 }
 function clear(){
  hide();
  for(const a of flights)a.cancel();
  flights.clear();
  pieces.querySelectorAll('.pileFlight').forEach(el=>el.remove());
  $('#allCards').hidden=true;
 }
 function update(old,m,remap,event){
  if(remap||m.final){clear();return}
  // Compare projected entries, not the mutable offline waqf. The local
  // pre-auction and the subsequent five-second window share one last card.
  const before=old.bid?.entries,r=m.online&&m.v.lastSettle;
  const closing=!m.bid&&before&&r?.grabs&&r.seq!==old.settle?.seq&&
    r.cards.length>before.length&&r.cards[0]?.id===before[0].card.id;
  // Settlement and ordinary discards must not shorten a capture notice.
  if(!closing&&!m.bid)return;
  if(!closing&&before?.at(-1)?.card.id===m.bid.entries.at(-1)?.card.id)return;
  clear();
  const info=source(m,closing?{...r,contested:r.cards}:m.w);
  if(!info)return;
  const move=current={...info,closing};
  // Start at the same impact as the play sound. The turn clock is independent.
  const delay=reduce.matches||closing?0:(event?.hit??306);
  showTimer=setTimeout(()=>{
   if(current!==move||!state||!host.isConnected||document.hidden)return;
   notice.dataset.tone=move.tone;
   const duration=3000;
   who.textContent=move.actor;action.textContent=move.action;target.textContent=move.target;
   notice.hidden=false;
   const rise=reduce.matches?'none':'translateY(.28em)';
   fade=line.animate([{opacity:0,transform:rise},{opacity:1,transform:'none',offset:100/duration},
    {opacity:1,transform:'none',offset:1-170/duration},{opacity:0,transform:'none'}],{duration,fill:'forwards'});
   hideTimer=setTimeout(()=>{if(current===move)hide()},duration);
  },delay);
 }
 function position(L,cardTop){
  // During bidding, messages have a bounded row between the nameplate
  // and the flash. Long text cannot move the cards or cover a bid.
  if(cardTop!=null){
   const {W,H,d,place}=L,qad=qadeemak.on(),upper=seatNode(2);
   const announcement=$('#statement'),caption=!announcement.hidden;
   const height=(qad?Math.max(10,Math.min(15,W*.0312)):moveFont)*2.2;
   const start=qad?place[2][1]+d*1.1+4:
    Math.max(upper.offsetTop+d*.5,upper.querySelector('.tag').getBoundingClientRect().bottom-board.getBoundingClientRect().top)+5;
   // Keep each side sender directly above their own seat during bidding.
   // Reserve a separate center column for the top player and the move notice.
   if(!qad)for(const i of [1,3]){
    const seat=seatNode(i),el=seat.querySelector('.seatMessage');
    if(!el||seat.hidden)continue;
    const small=window.innerHeight<670||window.innerWidth<350,right=i===1,x=W*(right?(small?.876:.842):(small?.124:.158)),size=Math.min(14,Math.max(11,W*.035));
    el.style.setProperty('--bid-w',W*(small?.225:.285)+'px');
    el.style.setProperty('--bid-size',size+'px');
    el.style.setProperty('--bid-lines',H<640?2:3);
    el.style.setProperty('--bid-x',(x-seat.offsetLeft+d/2)+'px');
    const y=seat.offsetTop-d*1.02-el.offsetHeight-6;
    el.style.setProperty('--bid-y',(y-seat.offsetTop+d/2)+'px');
   }
   const group=(qad?[3,2,1,0]:[2]).filter(i=>!seatNode(i).hidden&&seatNode(i).querySelector('.seatMessage'));
   const tight=cardTop-start<height+46;
   // Give the sender line a separate slot. On compact boards it sits beside
   // the tally (or under the controls in the vintage layout).
   const inline=caption&&!tight,compact=qad&&cardTop-start<height+24;
   const line=inline?announcement.offsetHeight+2:0;
   const available=cardTop-start-(compact?0:height)-4-line;
   const size=Math.min(qad?15:14,W*.04,Math.max(10,(available-6)/1.3));
   const lines=Math.max(1,Math.min(3,Math.floor((available-6)/(size*1.3))));
   let bottom=start;
   group.forEach((i,j)=>{
    const seat=seatNode(i),el=seat.querySelector('.seatMessage'),side=i===1?1:i===3?-1:0;
    const margin=qad?.17:.035,span=(1-2*margin)/group.length;
    const x=group.length===1?.5+side*(qad?.02:.14):margin+span*(j+.5);
    const alongside=!qad&&[1,3].some(n=>seatNode(n).querySelector('.seatMessage'));
    const width=W*Math.min(alongside?.36:group.length===1?.64:1,span-.016);
    el.style.setProperty('--bid-x',(W*x-seat.offsetLeft+d/2)+'px');
    el.style.setProperty('--bid-y',(start-seat.offsetTop+d/2)+'px');
    el.style.setProperty('--bid-w',width+'px');
    el.style.setProperty('--bid-size',size+'px');
    el.style.setProperty('--bid-lines',lines);
    bottom=Math.max(bottom,start+el.offsetHeight+3);
   });
   if(caption){
    const badge=$('#allCards');
    const x=inline?L.cx:qad?W*.43:badge.offsetLeft-badge.offsetWidth/2-W*.13;
    const y=inline?bottom:qad?L.noteY+Math.max(25,H*.037):badge.offsetTop-announcement.offsetHeight*.5;
    announcement.style.setProperty('--from-x',x+'px');
    announcement.style.setProperty('--from-y',y+'px');
    announcement.style.setProperty('--from-w',inline?'64cqw':qad?'30cqw':'23cqw');
    bottom+=line;
   }
   const top=compact?L.noteY+24:Math.max(bottom,Math.min(cardTop-height,H*.28));
   notice.style.top=(top+height*.5)+'px';
   L.flashBottom=top+height;
   return L.flashBottom;
  }
  // Reserve the same space even after the flash disappears. A vote, chat
  // bubble or a resize can reflow the table but cannot restart the flash.
  // Keep the same line height for pile, field and overbid announcements.
  const height=moveFont*(1.78+2*.21);
  let top=Math.max(L.H*.28,L.place[2][1]+L.d*1.36+8);
  const messages=[];
  for(const i of [2,1,3]){
   const el=seatNode(i),msg=el.querySelector('.seatMessage');
   if(!msg||el.hidden)continue;
   const y=el.offsetTop-el.offsetHeight*.5+msg.offsetTop;
   messages.push({y,bottom:y+msg.offsetHeight});
  }
  for(const m of messages.sort((a,b)=>a.y-b.y)){
   if(m.y<top+height+6&&m.bottom+7>top)top=m.bottom+7;
  }
  if(qadeemak.on())top=Math.max(L.H*.28,L.qadMessageBottom||L.place[2][1]+L.d*1.1+4);
  notice.style.top=(top+height*.5)+'px';
  L.flashBottom=top+height;
  return L.flashBottom;
 }
 function flight(el,o,t,ghost=false,hit=306){
  const dx=o.x-t.x,dy=o.y-t.y;
  const frame=(offset,p)=>({
   offset,zIndex:p<.86?31:ghost?10:t.z,opacity:ghost&&p===1?0:1,
   transform:'translate(calc(-50% + '+(dx*(1-p))+'px),calc(-50% + '+(dy*(1-p)-Math.sin(Math.PI*p)*t.w*.16)+'px)) rotate('+t.a+'deg) scale('+(o.w/t.w*(1-p)+p)+')'
  });
  const a=el.animate([frame(0,0),frame(.25,.41),frame(.56,.8),frame(.77,.96),frame(1,1)],
    {duration:hit-16,delay:12,easing:'linear',fill:'backwards'});
  flights.add(a);
  const done=()=>{flights.delete(a);if(ghost)el.remove()};
  a.onfinish=a.oncancel=done;
 }
 function origins(map,event,instant){
  const sources=new Map();
  if(instant||fast||reduce.matches||state.final||event?.type!=='take'||event.won)return sources;
  const end=map.get(event.card?.id);
  if(!end)return sources;
  for(const [id,p] of map){
   const old=history.get(id);
   if(p.k==='entry'&&old?.k==='field')sources.set(id,old);
  }
  for(const group of state.w?.capturePiles||[]){
   // All cards in this run leave from its former exposed face. Only the
   // server's new top and remaining count stay at the seat.
   const ids=group.ids||[],o=ids.map(id=>history.get(id)).find(p=>p?.k==='pile'&&state.ids[p.owner]===group.pid);
   if(!o)continue;
   const visible=ids.filter(id=>map.get(id)?.k==='entry'&&!map.get(id).buried);
   for(const id of visible)sources.set(id,o);
   if(visible.length)continue;
   // A partial snapshot may omit this source. Represent its flight once.
   const el=document.createElement('div');
   el.className='piece pileFlight';el.setAttribute('aria-hidden','true');
   el.append(o.el.querySelector('.art').cloneNode(true));
   Object.assign(el.style,{...at(end.x,end.y),width:end.w+'px',pointerEvents:'none'});
   pieces.append(el);flight(el,o,{...end,a:0},true,event.hit);
  }
  return sources;
 }
 // A fast settlement can bring back a full field before the notice ends.
 function afterAward(L){
  if(!state.bid&&current&&position(L)>L.mjTop)hide();
 }
 return {clear,update,position,flight,origins,afterAward};
})();


// The signed amounts follow confirmed, visible pile changes, never a bid alone.
const ScoreFX=(()=>{
 const active=new Map();
 function remove(i){
  const item=active.get(i);if(!item)return;
  active.delete(i);item.anim.cancel();item.el.remove();
 }
 function clear(){for(const i of active.keys())remove(i)}
 function show(i,delta){
  remove(i);
  const el=document.createElement('div'),gain=delta>0;
  el.className='scoreDelta';el.dataset.seat=String(i);
  el.dir='ltr';el.dataset.sign=gain?'gain':'loss';
  el.textContent=(gain?'+':'−')+Math.abs(delta);
  el.setAttribute('aria-label',state.players[i].name+'، '+(gain?'زاد ':'نقص ')+Math.abs(delta)+' نقطة');
  el.setAttribute('role','status');
  board.append(el);
  const still=reduce.matches;
  const frames=still?[{opacity:1},{opacity:1}]:[
   {opacity:0,transform:'translateY(3px) scale(.84)'},
   {opacity:1,transform:'scale(1.08)',offset:.16},
   {opacity:1,transform:'scale(1)',offset:.28},
   {opacity:1,transform:'scale(1)',offset:.77},
   {opacity:0,transform:'translateY(-4px) scale(.96)'}
  ];
  const anim=el.animate(frames,{duration:1000,delay:still?0:gain?420:85,fill:'both'});
  active.set(i,{el,anim});
  anim.onfinish=()=>{if(active.get(i)?.el===el)remove(i)};
  // The winner already pulses when the captured cards arrive.
  if(!gain&&!still)later(()=>{if(active.get(i)?.el===el)impact({owner:i},true)},450);
 }
 function update(old,m,remap,event){
  if(remap||!old?.scoresVisible||!m.scoresVisible){clear();return}
  if(event?.won||event?.type==='take'){
   m.players.forEach((p,i)=>{
    const before=old.players[i];
    if(p.id==null||p.id!==before.id||!p.hasScore||!before.hasScore)return;
    const delta=p.points-before.points;
    if(delta<0&&p.count<before.count||delta>0&&event.won&&p.count>before.count)show(i,delta);
   });
  }
 }
 function position(){
  for(const [i,{el}] of active){
   const {W,H,d,rail}=layout,seat=seatNode(i);
   const width=el.offsetWidth,fit=i===0?Math.min(1,W*.087/Math.max(1,width)):1;
   const pad=width*fit*.54+3,h=el.offsetHeight*.57;
   let x=seat.offsetLeft,y=seat.offsetTop-d*.55-h-4;
   if(i===0){
    // The space immediately beside our portrait stays clear of playable cards.
    el.style.scale=fit<1?fit+' '+Math.max(.8,fit):'none';
    x+=d*.56+pad;
    y=Math.max(seat.offsetTop,H-rail+h+5);
   }else if(i===2){
    const header=$('header');
    if(y-h<header.offsetTop+header.offsetHeight+4){
     x-=d*.56+pad;
     y=seat.offsetTop;
    }
   }else if(y-h<layout.flashBottom||seat.querySelector('.seatMessage')){
    // A chat bubble or the move notice has occupied the row above this seat.
    const count=$('#allCards');
    x+=(i===1?-1:1)*(d*.56+pad);
    y=seat.offsetTop;
    if(!count.hidden&&Math.abs(count.offsetLeft-x)<count.offsetWidth*.5+pad)
     y=Math.min(y,count.offsetTop-count.offsetHeight*.5-h-3);
    if(y-h<layout.flashBottom){
     x=layout.pile[i][0]+(i===1?-1:1)*(layout.pW*.5+pad);
     y=layout.pile[i][1];
    }
   }
   Object.assign(el.style,at(Math.max(pad,Math.min(W-pad,x)),y));
  }
 }
 return {clear,update,position};
})();


// Keep the public projection and action dispatch independent from the classic layout.
// A device preference for each account. Never persist the row count inferred from a deal.
const HandPicker=(()=>{
 const choices=['single','arc','fan','wings','double','arcs'];
 const labels=['صف واحد','قوس خفيف','مروحة','ورق مقوس','صفّان','قوسان'];
 const trigger=$('[data-cmd=hand]');
 const panel=document.createElement('div');
 panel.id='handPicker';panel.hidden=true;panel.dir='rtl';
 panel.setAttribute('role','group');
 panel.setAttribute('aria-label','خيارات ترتيب الورق');
 trigger.setAttribute('aria-controls',panel.id);
 trigger.setAttribute('aria-expanded','false');
 trigger.innerHTML=icon('rows');
 function shapeIcon(k,stacked=false){
 const rects=[];
 const two=k===4||k===5||(k===3&&stacked);
 for(let r=0;r<(two?2:1);r++){
  const len=k===3?9:6;
  for(let i=0;i<len;i++){
   const t=2*i/(len-1)-1;
   const x=45+t*(k===3?28:26);
   const y=(two?15+r*12:22)+(k===0||k===4?0:(k===2?9:k===3?3:5)*(t*t-.45));
   const a=t*[0,0,27,stacked?12.6:16.5,0,12][k],w=k===3?18:15,h=two?20:k===3?29:25;
   rects.push('<g transform="translate('+x+' '+y+') rotate('+a+')"><rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" rx="1.75" fill="#fff7e8" stroke="#543122" stroke-width="1.1"/><path d="M'+(-w/2+3.1)+' '+(-h/2+2.6)+'l1.9 2.5-1.9 2.5-1.9-2.5Z" fill="'+(i%2?'#a11e2b':'#332323')+'"/></g>');
  }
 }
 return '<svg class="mj-icon" viewBox="0 0 90 44" aria-hidden="true">'+rects.join('')+'</svg><svg class="mj-check" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#185944"/><path d="m5.6 10 3 3.1 5.9-6.1" stroke="#fff9ea" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
 panel.innerHTML=`
  <div class="mj-title">
        <h2>ترتيب الورق</h2>
        <button type="button" class="mj-dismiss" aria-label="إغلاق الخيارات">
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
        </button>
      </div>
      <div class="mj-modes" role="group" aria-label="أشكال اليد"></div>
      <button type="button" class="mj-auto" role="switch" aria-checked="true" aria-label="ترتيب تلقائي صف حتى 12، وصفّان من 13">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="m10 3 2.3 6.7L19 12l-6.7 2.3L10 21l-2.3-6.7L1 12l6.7-2.3ZM19 0l1.3 3.7L24 5l-3.7 1.3L19 10l-1.3-3.7L14 5l3.7-1.3ZM20 16l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/></svg>
        تلقائي
        <small>صف حتى 12، وصفّان من 13</small><i></i>
      </button>
 `;
 board.append(panel);
 const modes=panel.querySelector('.mj-modes');
 modes.innerHTML=choices.map((shape,i)=>'<button type="button" class="mj-mode" data-shape="'+shape+'">'+shapeIcon(i)+'<span>'+labels[i]+'</span></button>').join('');
 const automatic=panel.querySelector('.mj-auto');
 const css=document.createElement('style');
 css.textContent=`
  #handPicker{
 position:absolute;z-index:89;left:3.7%;right:3.7%;border-radius:5.1cqw;
 padding:0 2.8cqw 1.3cqw;box-shadow:0 9px 28px #19090482,inset 0 0 0 3px #ffedcb0e;
 background:radial-gradient(ellipse at 50% -35%,#69422d 0%,transparent 65%),linear-gradient(180deg,#382319,#221613 87%);
 border:1px solid #e4b572c9
}
#handPicker:before{content:"";width:3.2cqw;height:3.2cqw;background:#3f281c;position:absolute;left:14%;top:-1px;transform:translateY(-50%) rotate(45deg);border-left:1px solid #e4b572c9;border-top:1px solid #e4b572c9;border-radius:2px 0 0}
#handPicker .mj-title{position:relative;display:flex;align-items:center;justify-content:center;height:clamp(44px,12.8cqw,62px)}
#handPicker h2{font-size:clamp(16px,4.85cqw,20px);font-weight:700;display:flex;align-items:center;gap:3cqw;margin:0;color:#fff2d6}
#handPicker h2:before,#handPicker h2:after{content:"";height:1.5cqw;width:1.5cqw;background:#edc985;box-shadow:0 0 0 2px #dfb16a30;transform:rotate(45deg)}
#handPicker .mj-dismiss{position:absolute;left:-1.8cqw;top:50%;transform:translateY(-50%);width:44px;height:44px;display:grid;place-items:center}
#handPicker .mj-dismiss svg{width:7cqw;height:7cqw;border-radius:50%;background:#1e100e8c;padding:1.25cqw;color:#f7dfbb}
#handPicker .mj-modes{display:grid;grid-template-columns:repeat(3,1fr);gap:1.6cqw}
#handPicker .mj-mode{position:relative;display:flex;align-items:center;flex-direction:column;justify-content:center;gap:.95cqw;height:clamp(55px,min(19.8cqw,10.25cqh),92px);border-radius:3cqw;border:1px solid #f3d59238;background:linear-gradient(155deg,#54382b,#39251e);font-size:clamp(11px,3.45cqw,14px);font-weight:550;box-shadow:inset 0 1px 0 #ffefa811,0 2px 3px #1e0d0954}
#handPicker .mj-mode[aria-pressed=true]{color:#301a0c;border-color:#ffe7bc;background:linear-gradient(160deg,#ffeab3,#e8b96d);font-weight:700}
#handPicker .mj-icon{width:22.4cqw;height:min(10.7cqw,5.5cqh);overflow:visible}
#handPicker .mj-check{position:absolute;top:1.2cqw;right:1.2cqw;width:4.1cqw;height:4.1cqw;display:none}
#handPicker .mj-mode[aria-pressed=true] .mj-check{display:block}
#handPicker .mj-auto{display:flex;align-items:center;justify-content:flex-start;width:100%;min-height:max(44px,12.5cqw);padding:0 1.5cqw;gap:1.45cqw;font-size:clamp(12px,3.7cqw,15px);font-weight:650}
#handPicker .mj-auto svg{width:4.6cqw;height:4.6cqw;color:var(--gold)}
#handPicker .mj-auto small{font-size:clamp(10px,3.05cqw,14px);color:#ddc8b4;font-weight:400}
#handPicker .mj-auto i{width:10.8cqw;height:6.2cqw;border-radius:50px;margin-right:auto;background:#746156;position:relative;transition:background .2s}
#handPicker .mj-auto i:after{content:"";position:absolute;width:4.8cqw;height:4.8cqw;left:.7cqw;top:.7cqw;background:#fff7e7;box-shadow:0 1px 3px #17070477;border-radius:50%;transition:transform .2s}
#handPicker .mj-auto[aria-checked=true] i{background:#55d7a3}
#handPicker .mj-auto[aria-checked=true] i:after{transform:translateX(4.6cqw);background:#113d30}
  #handPicker{color:#fff6e3;line-height:1.3}
  #handPicker button{line-height:1.3}
  #handPicker .mj-auto{background:transparent;gap:1.45cqw}
  #handPicker .mj-auto small{font-size:clamp(10px,3.05cqw,14px)}
  #handPicker .mj-auto i{flex:none}
  #handPicker .mj-dismiss{border:0;background:transparent}
  #handPicker .mj-title h2{padding:0}
  header button[data-cmd=hand][aria-expanded=true]{color:#402614;background:linear-gradient(#ffeab3,#e8b363);border-color:#fff0c2;box-shadow:0 0 0 2px #301109b3,0 0 15px #ffcf7990}
 `;
 shadow.appendChild(css);
 let ownerKey='',preference='auto';
 function read(){
  const uid=typeof FB!=='undefined'&&FB.user?.uid;
  const key='mj.handShape.v1.'+(uid?'user.'+uid:'guest');
  if(key!==ownerKey){
   ownerKey=key;preference='auto';
   try{
    const saved=localStorage.getItem(key);
    if(choices.includes(saved))preference=saved;
   }catch{}
  }
  return preference;
 }
 function resolve(n){
  const setting=read();
  return setting==='auto'?(n>=13?'double':'single'):setting;
 }
 function close(){
  panel.hidden=true;
  trigger.setAttribute('aria-expanded','false');
 }
 function update({own,dual,shape}){
  board.classList.toggle('paired',dual);
  const title='ترتيب الورق · '+(preference==='auto'?'تلقائي · ':'')+labels[choices.indexOf(shape)];
  trigger.title=title;trigger.setAttribute('aria-label',title);
  trigger.disabled=!own.length;
  if(trigger.disabled&&!panel.hidden)close();
  if(panel.hidden)return;
  const header=trigger.parentElement;
  panel.style.top=header.offsetTop+header.offsetHeight+10+'px';
  const wings=modes.querySelector('[data-shape=wings]'),stacked=own.length>10;
  if(wings.dataset.stacked!==String(stacked)){
   wings.dataset.stacked=String(stacked);
   wings.innerHTML=shapeIcon(3,stacked)+'<span>'+labels[3]+'</span>';
   wings.setAttribute('aria-label',labels[3]+(stacked?'، قوسان متراكبان':'، قوس واحد عريض'));
  }
  for(const button of modes.children)button.setAttribute('aria-pressed',String(button.dataset.shape===shape));
  automatic.setAttribute('aria-checked',String(preference==='auto'));
 }
 function toggle(){
  if(!panel.hidden){close();return}
  if(!state||!layout||trigger.disabled||gesture)return;
  if(socialUI.opened())socialUI.close();
  MajlisRanks.close();
  panel.hidden=false;
  trigger.setAttribute('aria-expanded','true');
  update(layout);
  fx('select');
  modes.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
 }
 panel.addEventListener('click',e=>{
  e.stopPropagation();
  const button=e.target.closest('button');
  if(!button||!state||panel.hidden)return;
  const next=button===automatic?(read()==='auto'?layout.shape:'auto'):button.dataset.shape;
  close();
  if(next==='auto'||choices.includes(next)){
   read();preference=next;
   try{localStorage.setItem(ownerKey,next)}catch{}
   lastTap=null;
   render(null,fast);
   fx('select');
  }
  trigger.focus({preventScroll:true});
 });
 function dismissOutside(e){
  if(!panel.hidden&&!panel.contains(e.target)&&!trigger.contains(e.target))close();
 }
 shadow.addEventListener('pointerdown',dismissOutside,true);
 shadow.addEventListener('focusin',dismissOutside);
 return {resolve,update,toggle,close,opened:()=>!panel.hidden};
})();
// Personal legacy layout. All actions still use the live table's legal moves.
const qadeemak=(()=>{
 const style=document.createElement('style');
 style.textContent=`
#qadThrow,.qad-points{display:none}
#app.qad #world{background:url('qadeemak/room.webp') center/100% 100% no-repeat}
#app.qad #board{--qad-gold:#efce89;--qad-border:1px solid #daba8180;--qad-unit:min(2.8cqw,1.45cqh)}
#app.qad #board header{left:3%;right:3%;top:max(.6cqh,env(safe-area-inset-top));height:5.6cqh;gap:2cqw}
#app.qad #board header>button{width:clamp(32px,5cqh,52px);height:clamp(32px,5cqh,52px);background:#122823e5;border:var(--qad-border);border-radius:12px}
#app.qad #board header #gameType{flex:1;max-width:none;box-shadow:none;background:none;border:0;text-shadow:1px 2px 4px #000,0 0 4px #000;font-size:min(4cqw,2cqh)}
#app.qad #board header #gameType span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
#app.qad #board header #score{position:absolute;inset:calc(100% + .6cqh) 0 auto 0;max-width:none;min-height:0;height:4.3cqh;background:none;box-shadow:none;border:0;padding:0;gap:2cqw}
#app.qad #board header #score i{display:none}
#app.qad #board header #score div{flex:1;justify-content:space-between;padding:0 2.5cqw;background:#123a30f5;border:var(--qad-border);border-radius:8cqw;height:100%;font-size:var(--qad-unit);color:white}
#app.qad #board header #score div:last-child{flex-direction:row-reverse;background:#253b52f5}
#app.qad #board header #score b{color:#ffda8e}
#app.qad #board header.solo #score{display:flex;gap:1cqw}
#app.qad #board header.solo #score div{padding:0 1cqw;gap:1cqw;background:#192b35f5}
#app.qad #board #stock,#app.qad #board #lastRound{top:var(--qad-top);left:7.3%;right:auto;transform:translate(-50%,-85%);width:min(10.5cqw,5cqh)}
#app.qad #board #lastRound{font-size:2.5cqw;width:14cqw;line-height:1.3;padding:4px;white-space:normal}
#app.qad #board .back{--back:#701f18;border:1px solid #ffe0aa;box-shadow:inset 0 0 0 2px #7b2615,inset 0 0 0 3px #dfb476,0 2px 3px #000a}
#app.qad #board #stock b{transform:translateX(-50%);background:#ffdd90;color:#213127;bottom:6%;font-weight:700;border-radius:5px}
#app.qad #board #strikeDock{top:var(--qad-top);right:1%;left:auto;transform:translateY(-70%);width:13cqw}
#app.qad #board #strikeDock button{flex-direction:column;gap:0;padding:3px 0;font-size:var(--qad-unit);min-height:43px}
#app.qad #board #strikeDock svg{width:38%}
#app.qad #board #strikeDock .strikeBalance{display:none}
#app #board #strikeDock .dinar{background:transparent url('ui-art/gold-coin.svg') center/contain no-repeat!important;width:1.2em;height:1.2em;box-shadow:none}
#app #board #strikeDock .dinar:before,#app #board #strikeDock .dinar:after{display:none}
/* Only the elected legacy scene uses these positions. The identity stays
   attached to its real seat when the timer, votes or rank change. */
#app.qad #board .seat{
 --q-name-x:50%;--q-name-y:139%;--q-rank-y:191%;--q-name-w:14.55cqw;
 --q-font:min(3.18cqw,calc(var(--d)*.26));--q-step:calc(var(--d)*.29);
 --q-rank-size:min(2.55cqw,calc(var(--d)*.214));--q-points-y:248%;
}
#app.qad #board .seat[data-id="2"]{
 --q-name-x:calc(50% - 25.5cqw);--q-name-y:5%;--q-rank-y:54%;--q-name-w:30cqw;
 --q-font:min(3.52cqw,calc(var(--d)*.29));--q-points-y:104%;--q-rank-size:calc(var(--d)*.225)
}
#app.qad #board .seat[data-id="0"]{
 --q-name-x:calc(50% - 17cqw);--q-name-y:27%;--q-rank-y:80%;--q-name-w:20.5cqw;
 --q-font:min(3.5cqw,calc(var(--d)*.27));--q-points-y:50%;--q-rank-size:calc(var(--d)*.22)
}
#app.qad #board .seat:before{
 content:"";position:absolute;z-index:-2;left:50%;transform:translateX(-50%);
 width:15.2cqw;top:-11%;height:300%;border-radius:min(3.6cqw,16px);
 background:linear-gradient(160deg,#4d3c52,#2c2432);border:1px solid #bd9cc89e;
 box-shadow:inset 0 1px #ffffff14,0 4px 10px #0003
}
#app.qad #board .seat[data-id="1"]:before{background:linear-gradient(160deg,#304657,#1c2935);border-color:#94b8d09e}
#app.qad #board .seat[data-id="2"]:before{display:none}
#app.qad #board #world:after{
 content:"";position:absolute;width:71cqw;height:calc(var(--d)*2.16);left:50%;top:var(--qad-top);
 transform:translate(-50%,-50%);background:linear-gradient(150deg,#584735,#332a20);
 border:1px solid #d6b67d9e;border-radius:16px;box-shadow:inset 0 1px #ffffff14,0 4px 10px #0003
}
#app.qad #board .seat[data-id="0"]:before{
 width:36cqw;height:128%;left:calc(50% - 11.2cqw);top:-14%;
 background:linear-gradient(150deg,#274c43,#142b26);border-color:#8ab8a29e
}
#app.qad #board .seat.active:before{border-color:#efc371}
#app.qad #board .seat .concealed{transform:scale(.84) translateY(-2%)}
#app.qad #board .seat[data-id] .mj-card,#app.qad #board .seat[data-id] .mj-card .tag{display:contents}
#app.qad #board .seat .mj-meter,#app.qad #board .seat .tag i,#app.qad #board .seat .mj-crown{display:none}
#app.qad #board .seat[data-id] .tag span{
 display:block;position:absolute;left:var(--q-name-x);top:var(--q-name-y);width:calc(var(--q-name-w)*var(--q-width,1));max-width:none;
 transform:translate(-50%,-50%) scaleX(var(--q-squeeze,1));text-align:center;
 font:700 var(--q-fit,var(--q-font))/var(--q-step) Arial,Tahoma,sans-serif;color:#fff5e0;
 text-shadow:0 1px 2px #0004;white-space:normal;text-wrap:balance;overflow-wrap:anywhere;overflow:visible;
 unicode-bidi:plaintext
}
#app.qad #board .seat[data-id] .tag em{color:#ffcfab;font-style:normal;white-space:nowrap}
#app.qad #board .seat[data-id] .tag b{
 display:block;position:absolute;z-index:5;left:-3%;top:1%;min-width:1.65em;text-align:center;
 padding:1px 2px;color:#fff7d5;background:#16372b;border:1px solid #efd79d99;border-radius:50%;
 font:700 calc(var(--d)*.22)/1.35 Arial,sans-serif
}
#app.qad #board .seat[data-id][data-rank] .mj-rank{
 display:flex;position:absolute;top:var(--q-rank-y);left:var(--q-name-x);transform:translate(-50%,-50%);
 width:max-content;max-width:var(--q-name-w);height:calc(var(--d)*.385);gap:.12em;padding:0 .25em;
 z-index:3;color:#2f302a;background:#fff6e4;border:1px solid var(--mj-tone);border-radius:5px;
 text-shadow:none;font:700 var(--q-rank-size)/1.1 Arial,Tahoma,sans-serif;white-space:nowrap;
}
#app.qad #board .seat[data-id][data-rank] .mj-rank:before{
 content:"";flex:none;width:1.22em;height:1.22em;background:var(--qad-icon) center/contain no-repeat
}
#app.qad #board .seat[data-id][data-rank].mj-chief .mj-rank{color:#ffda87;background:#201d18;border-color:#eac064}
#app.qad #board .seat.mj-chief:is([data-id="1"],[data-id="3"]){--q-rank-size:min(2.23cqw,calc(var(--d)*.19))}
#app.qad #board .seat .qad-points{
 display:flex;align-items:center;justify-content:center;direction:rtl;text-align:center;position:absolute;
 top:var(--q-points-y);left:var(--q-name-x);transform:translate(-50%,-50%);
 background:#101b25ba;color:#fff4dc;border:1px solid #fbe0ab65;border-radius:8px;
 padding:.13em .46em;font-size:var(--qad-unit);font-weight:650;line-height:1.3;width:max-content;gap:.32em;
}
#app.qad #board .seat .qad-points small{font-size:.8em}
#app.qad #board .seat:is([data-id="1"],[data-id="3"]) .qad-points{flex-direction:column;gap:0;min-width:10.5cqw}
#app.qad #board .seat[data-id="2"] .qad-points{background:#102d25;color:#ffe7b7}
#app.qad #board .seat[data-id="0"] .qad-points{left:calc(50% - 55cqw)}
#app.qad #board .seat.passed .vote{right:-2%;bottom:-4%;z-index:6}
#app.qad #board .seat .avatar{border:2px solid #f4e6cb;box-shadow:0 2px 5px #0005}
#app.qad #board .seat>.dial{background:none;box-shadow:none;--ring:calc(var(--d)*.058);font:700 calc(var(--d)*.29)/1.25 Arial;align-items:end}
#app.qad #board .seat>.dial span{border-radius:50%;background:var(--tint);color:#33281b;text-shadow:none;padding:0 .21em;min-width:1.38em;text-align:center;transform:translateY(10%)}
#app.qad #board .seat.on-turn>.dial[data-count]:after{display:none}
#app.qad #board .seat[data-id] .tag:after{
 position:absolute;bottom:126%;left:50%;transform:translateX(-50%);border-radius:10px;
 color:#192d24;background:#efce89;white-space:nowrap;direction:rtl;
 font:700 calc(var(--d)*.21)/1.56 Arial,Tahoma,sans-serif;padding:0 .52em;z-index:6;box-shadow:0 1px 4px #0006
}
#app.qad #board .seat[data-id="2"] .tag:after{bottom:110%;left:50%}
#app.qad #board .seat[data-id="0"] .tag:after{bottom:119%;left:57%;max-width:15cqw}
#app.qad #board .seat[data-id] .tag[data-status]:after{content:attr(data-status)}
#app.qad #board .seat[data-id]:has(.seatMessage):after,
#app.qad #board #moveFlash span:before,#app.qad #board #moveFlash span:after,
#app.qad #board #moveFlash>div:after{content:none}
#app.qad #board .seat[data-id] .seatMessage{
 top:var(--qm-y);left:var(--qm-x);bottom:auto;right:auto;transform:translateX(var(--qm-shift));
 max-width:var(--qm-w);padding:1.5px 6px;font-size:var(--qm-size);line-height:1.22;
 overflow-wrap:anywhere;text-align:center;white-space:normal;-webkit-line-clamp:var(--qm-lines);
 box-sizing:border-box;border-radius:10px;box-shadow:0 2px 4px #100a0550
}
#app.qad #board .seat[data-id="1"] .seatMessage{border-top-right-radius:2px}
#app.qad #board .seat[data-id="3"] .seatMessage{border-top-left-radius:2px}
#app.qad #board .seat[data-id="0"] .seatMessage{border-bottom-right-radius:2px;background:#d6f7e2;color:#153626}
#app.qad #board .seat[data-id="0"] .seatMessage:before{content:"أنت · ";color:#146b48;font-weight:750}
#app.qad #board .seat[data-id="2"] .seatMessage{border-top-left-radius:3px;border-top-right-radius:3px}
#app.qad #board #moveFlash>div{box-sizing:border-box;max-width:65cqw;padding-inline:.72em;font-size:clamp(10px,3.12cqw,15px)}
#app.qad #board #moveFlash>div:before{background:linear-gradient(105deg,#fff9ef,#f3e7cc);border:1px solid #bc995c;border-radius:11px;mask:none;-webkit-mask:none;box-shadow:0 2px 5px #0004}
#app.qad #board #moveFlash>div,#app.qad #board #moveFlash bdi{color:#253c32;text-shadow:none}
#app.qad #board #moveFlash[data-tone=enemy] bdi:first-child{color:#8e2818}
#app.qad #board #moveFlash[data-tone=ally] bdi:first-child{color:#006143}

#app.qad #board .piece.pile[data-owner] .count{transform:translateX(-50%);left:50%;right:auto;bottom:-32%;background:#112e25;border:var(--qad-border);color:#ffe6ad;border-radius:6px;font-size:var(--qad-unit);min-width:7.8cqw;line-height:1.38}
#app.qad #board .piece.pile[data-owner="0"] .count{bottom:33%;left:-52%}
#app.qad #board .piece .art:not(.skin){background-size:100% 100%;background-position:center}
#app.qad #board .piece .art.X99:not(.skin){background-image:url('court_JOKER_v352.png')}
#app.qad #board .art :is(b,i){display:none}
#app.qad #board #rail{background:linear-gradient(#071812da,#071914);height:clamp(50px,9.45cqh,108px);gap:2cqw;padding-inline:3.5cqw;border:0}
#app.qad #board #rail .tools{width:auto;flex:1;gap:1.3cqw}
#app.qad #board #rail .tools:nth-child(2){order:3}
#app.qad #board #rail .tools button{font-size:var(--qad-unit);min-width:10cqw;height:72%;flex:1;gap:3px;border-radius:30px}
#app.qad #board #rail .tools button:only-child{border:2px solid #d6e3ce69}
#app.qad #board #qadThrow{display:flex;align-items:center;justify-content:center;background:linear-gradient(#ffe7b9,#eabc65);color:#182718;font-size:min(3.8cqw,2.3cqh);border-radius:14px;height:61%;width:43%;order:2;font-weight:650}
#app.qad #board #qadThrow:disabled{opacity:.42}
#app.qad #board #note .bubble{font-size:clamp(10px,2.9cqw,16px);padding:4px 6px}
#app.qad #board #note .bubble:has(.tally){padding:4px 7px}
#app.qad #board #allCards{background:#142e24;color:#ffdf99;border:var(--qad-border);border-radius:7px}
#app.qad #board #qadThrow[hidden]{display:none}
#app.qad #board:has(#allCards[hidden]):has(#note .bubble) .seat[data-id="0"] .qad-points{display:none}
#app.qad #board:has(#allCards[hidden]) #note{left:42%!important;max-width:34cqw}
#app.qad #board:has(#allCards[hidden]) #note .bubble{max-width:34cqw;white-space:normal;text-align:center}


#app.qad #board .art.S2{background-image:url('cards/2S.png')}
#app.qad #board .art.S3{background-image:url('cards/3S.png')}
#app.qad #board .art.S4{background-image:url('cards/4S.png')}
#app.qad #board .art.S5{background-image:url('cards/5S.png')}
#app.qad #board .art.S6{background-image:url('cards/6S.png')}
#app.qad #board .art.S7{background-image:url('cards/7S.png')}
#app.qad #board .art.S8{background-image:url('cards/8S.png')}
#app.qad #board .art.S9{background-image:url('cards/9S.png')}
#app.qad #board .art.S10{background-image:url('cards/10S.png')}
#app.qad #board .art.S11{background-image:url('cards/JS.png')}
#app.qad #board .art.S12{background-image:url('cards/QS.png')}
#app.qad #board .art.S13{background-image:url('cards/KS.png')}
#app.qad #board .art.S14{background-image:url('cards/AS.png')}
#app.qad #board .art.H2{background-image:url('cards/2H.png')}
#app.qad #board .art.H3{background-image:url('cards/3H.png')}
#app.qad #board .art.H4{background-image:url('cards/4H.png')}
#app.qad #board .art.H5{background-image:url('cards/5H.png')}
#app.qad #board .art.H6{background-image:url('cards/6H.png')}
#app.qad #board .art.H7{background-image:url('cards/7H.png')}
#app.qad #board .art.H8{background-image:url('cards/8H.png')}
#app.qad #board .art.H9{background-image:url('cards/9H.png')}
#app.qad #board .art.H10{background-image:url('cards/10H.png')}
#app.qad #board .art.H11{background-image:url('cards/JH.png')}
#app.qad #board .art.H12{background-image:url('cards/QH.png')}
#app.qad #board .art.H13{background-image:url('cards/KH.png')}
#app.qad #board .art.H14{background-image:url('cards/AH.png')}
#app.qad #board .art.C2{background-image:url('cards/2C.png')}
#app.qad #board .art.C3{background-image:url('cards/3C.png')}
#app.qad #board .art.C4{background-image:url('cards/4C.png')}
#app.qad #board .art.C5{background-image:url('cards/5C.png')}
#app.qad #board .art.C6{background-image:url('cards/6C.png')}
#app.qad #board .art.C7{background-image:url('cards/7C.png')}
#app.qad #board .art.C8{background-image:url('cards/8C.png')}
#app.qad #board .art.C9{background-image:url('cards/9C.png')}
#app.qad #board .art.C10{background-image:url('cards/10C.png')}
#app.qad #board .art.C11{background-image:url('cards/JC.png')}
#app.qad #board .art.C12{background-image:url('cards/QC.png')}
#app.qad #board .art.C13{background-image:url('cards/KC.png')}
#app.qad #board .art.C14{background-image:url('cards/AC.png')}
#app.qad #board .art.D2{background-image:url('cards/2D.png')}
#app.qad #board .art.D3{background-image:url('cards/3D.png')}
#app.qad #board .art.D4{background-image:url('cards/4D.png')}
#app.qad #board .art.D5{background-image:url('cards/5D.png')}
#app.qad #board .art.D6{background-image:url('cards/6D.png')}
#app.qad #board .art.D7{background-image:url('cards/7D.png')}
#app.qad #board .art.D8{background-image:url('cards/8D.png')}
#app.qad #board .art.D9{background-image:url('cards/9D.png')}
#app.qad #board .art.D10{background-image:url('cards/10D.png')}
#app.qad #board .art.D11{background-image:url('cards/JD.png')}
#app.qad #board .art.D12{background-image:url('cards/QD.png')}
#app.qad #board .art.D13{background-image:url('cards/KD.png')}
#app.qad #board .art.D14{background-image:url('cards/AD.png')}
#app.qad #board #note .bubble .who{max-width:44cqw}
#app.qad #board #note .bubble:not(:has(.votes)) .who{white-space:normal;overflow-wrap:anywhere}
#app.qad #board #score div b{flex:none}
#app.qad #board header.solo #score div span{white-space:normal;line-height:1.12;font-size:min(2.38cqw,1.4cqh);text-align:center;overflow-wrap:anywhere}
#app.qad #board header.solo #score div b{font-size:min(3cqw,1.55cqh)}
#app.qad #board:has(#allCards[hidden]) #note .bubble{gap:1cqw}
#app.qad #board:has(#allCards[hidden]) #note .bubble button{font-size:inherit;padding-inline:2cqw}
#app.qad #board .seat.mj-sideways .concealed{display:block}
#app.qad #board .seat.mj-sideways .vote{right:-2%;left:auto}
#app.qad #board #rail button.soc svg{width:min(5.3cqw,2.65cqh)}
#app.qad #board #rail button.soc{font-size:clamp(9px,var(--qad-unit),16px)}
#app.qad #board #gameType small{font-size:.76em}
#app.qad #board #rail .tools button:not(:only-child){background:#05141196}
#app.qad #board #rail .tools button:only-child{justify-content:center}
#app.qad #board #stock .back,#app.qad #board .concealed .back{background:#6b1b12 url(ui-art/majlis-card-back-v460.webp) center/cover}
#app.qad #board .back:before,#app.qad #board .back:after{display:none}
#app.qad #board #note .bubble:has(.votes){white-space:nowrap}
#app.qad #board #score div span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;
 if(typeof PLAYER_RANKS!=="undefined"){
  style.textContent+=PLAYER_RANKS.map((rank,i)=>
   '#app.qad #board .seat[data-rank='+JSON.stringify(rank.name)+']{--qad-icon:url(ui-art/rank-'+i+'.svg)}'
  ).join('\n');
 }
 shadow.appendChild(style);
 const action=document.createElement('button');
 action.id='qadThrow';action.dataset.cmd='throw';action.textContent='رمي';action.disabled=true;
 $('#rail').append(action);
 const panels=[0,1,2,3].map(i=>{
  const plate=document.createElement('div');plate.className='qad-points';
  $('.seat[data-id="'+i+'"]').append(plate);return plate;
 });
 const on=()=>app.classList.contains('qad');
 function measure(L,handGeometry){
  const {W,H,cx,rail}=L;
  const geometry=handGeometry({...L,d:Math.min(W*.072,H*.04),rail:rail*.93});
  const top=Math.max(H*.12,$('#score').getBoundingClientRect().bottom-board.getBoundingClientRect().top+5);
  // Keep the side stacks clear of both the nameplates and a two-row hand.
  const bottomLimit=geometry.handTop-6;
  const d=Math.min(W*.13,H*.065,Math.max(20,(bottomLimit-top)/7.8));
  const pW=Math.min(W*.11,d*.85);
  const avatarY=top+d*1.1;
  const sideY=Math.max(H*.289,avatarY+d*1.64);
  const bottom=Math.min(H*.689,bottomLimit-pW*.88);
  const side=Math.max(sideY+d*3.21,Math.min(bottom-pW*1.85,H*.485));
  const place=[[W*.889,bottom],[W*.917,sideY],[W*.588,avatarY],[W*.083,sideY]];
  const pile=[[W*.195,bottom],[W*.93,side],[W*.755,avatarY-5],[W*.07,side]];
  const fieldTop=Math.max(H*.394,sideY+d*1.25);
  const fieldEnd=bottom-pW*.91;
  const center=(fieldTop+fieldEnd)*.5;
  const noteY=state.bid?Math.min(bottom-d*.7-25,center+H*.087):bottom;
  const tableY=state.bid?Math.min(center-H*.016,noteY-Math.max(29,H*.039)-Math.min(W*.137,H*(H<510?.047:H<600?.064:.074))*1.28):center;
  return {...L,...geometry,d,pW,place,pile,tableY,fieldTop,fieldEnd,noteY,mjTop:fieldTop};
 }
 function placeMessages(L){
  const {W,d,place}=L;
  const msgs=panels.map(el=>el.parentNode.querySelector('.seatMessage'));
  const rows=[[2],[3,1],[0]].map(row=>row.filter(i=>msgs[i])).filter(row=>row.length);
  if(!rows.length)return;
  const start=place[2][1]+d*1.1+4;
  const end=state.bid?L.tableY-Math.min(W*.137,L.H*.074)*.97-Math.max(24,W*.084):L.fieldTop-4;
  const gap=2,available=Math.max(16,(end-start)/rows.length-gap);
  const font=Math.min(15,W*.036,Math.max(10,(available-5)/1.22));
  const lines=Math.min(3,Math.max(1,Math.floor((available-5)/(font*1.22))));
  let spare=end-start-rows.length*(lines*font*1.22+gap+5.5);
  let y=start;
  for(const row of rows){
   // Let side-by-side messages use the spare line first.
   const extra=row.length>1&&lines<3&&spare>=font*1.22+1?1:0;
   if(extra)spare-=font*1.22;
   for(const i of row){
    const el=msgs[i],side=i===3?-1:i===1?1:0;
    const x=i===0?W*.82:W*(.5+side*.32);
    el.style.setProperty('--qm-x',(x-place[i][0]+d/2)+'px');
    el.style.setProperty('--qm-y',(y-place[i][1]+d/2)+'px');
    el.style.setProperty('--qm-w',(row.length>1?W*.312:W*.64)+'px');
    el.style.setProperty('--qm-shift',(i===0?-100:(side+1)*-50)+'%');
    el.style.setProperty('--qm-size',font+'px');
    el.style.setProperty('--qm-lines',lines+extra);
   }
   const height=Math.max(...row.map(i=>msgs[i].offsetHeight));
   if(row[0]===0){y=Math.max(y,end-height);msgs[0].style.setProperty('--qm-y',(y-place[0][1]+d/2)+'px');}
   y+=height+gap;
  }
  L.qadMessageBottom=y;
 }
 const fits=new WeakMap();
 function identity(el,tag,p,i){
  const mate=i===2&&state.member&&!state.duel&&state.v.mode==='team';
  const name=p.name||'لاعب';
  if(p.auto)tag.parentNode.dataset.status='تلقائي';
  else delete tag.parentNode.dataset.status;
  const key=[name,mate,layout.W,layout.H,layout.d].join('|');
  if(fits.get(tag)===key)return;
  tag.textContent=name;
  if(mate){
   const partner=document.createElement('em');partner.textContent=' (شريكك)';tag.append(partner);
  }
  // Wrap the actual name, measuring only when the occupant or available space changes.
  resetFit(tag);
  const style=getComputedStyle(tag),step=parseFloat(style.lineHeight);
  const start=parseFloat(style.fontSize),min=start*.8;
  if(tag.scrollHeight>step*2+1){
   for(let size=start-.5;size>=min;size-=.5){
    tag.style.setProperty('--q-fit',size+'px');
    if(tag.scrollHeight<=step*2+1)break;
   }
   if(tag.scrollHeight>step*2+1){
    // Only unusually wide strings need extra horizontal space. Keep the center fixed.
    let lo=1,scale=4;
    for(let n=0;n<5;n++){
     const trial=(lo+scale)/2;
     tag.style.setProperty('--q-width',trial);
     if(tag.scrollHeight>step*2+1)lo=trial;else scale=trial;
    }
    tag.style.setProperty('--q-width',scale);
    tag.style.setProperty('--q-squeeze',1/scale);
   }
  }
  fits.set(tag,key);
 }
 function resetFit(name){
  for(const prop of ['--q-fit','--q-width','--q-squeeze'])name.style.removeProperty(prop);
  fits.delete(name);
 }
 function clear(){
  for(const panel of panels){
   const tag=panel.parentNode.querySelector('.tag');
   delete tag.dataset.status;
   resetFit(tag.querySelector('span'));
  }
  board.style.removeProperty('--qad-top');
 }
 function paint(L){
  placeMessages(L);
  board.style.setProperty('--qad-top',L.place[2][1]+'px');
  panels.forEach((el,i)=>{
   const p=state.players[i];
   const value=state.v.hideScore?'—':String(p.points);
   if(el.dataset.value===value)return;
   el.dataset.value=value;el.textContent=value;
   if(!state.v.hideScore){
    const unit=document.createElement('small');unit.textContent='نقطة';el.append(unit);
   }
  });
 }
 function status(){
  action.hidden=!on()||!state.member;
  action.disabled=!on()||!!state.bid||!state.member||!!pending||expired||selected==null||
   !state.actions.some(a=>a.card===selected&&a.type==='throw');
 }
 return {measure,on,paint,status,identity,clear,messages:placeMessages};
})();

const ClassicTable=(()=>{
 const css=document.createElement('style');
 css.textContent=`
  :host(.classic-layout) .piece.hand .art{box-shadow:0 0 0 1px #3f241e80,-2px 1px 4px #1c0d064a,0 4px 7px #1c0d062b}
  :host(.classic-layout) .piece.hand.raised .art{box-shadow:0 0 0 2px #ffd98a,0 0 9px #f8b34685}
  :host(.classic-layout) .piece.pile .count{left:62%;bottom:-8%}
  :host(.classic-layout) .piece.pile:is([data-owner="0"],[data-owner="1"]) .count{left:auto;right:58%}
  /* Extra edges sit behind one real face. Their depth never shifts a hit target. */
  #board .piece:is(.pile,.entry)[data-depth]:before{
   content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;
   box-shadow:var(--paper-edges)
  }
  #board .piece.pile:not([data-depth]) .art{box-shadow:0 1px #98897d,0 2px #fff9ed,0 3px #877869,0 4px 5px #150a0655}
  #board .piece.pile[data-depth] .art{box-shadow:0 0 0 1px #37211388}
  #board #allCards{width:5.1em;padding-inline:.35em;box-sizing:border-box;font-variant-numeric:tabular-nums;white-space:nowrap}
  :host(.classic-layout) .piece.entry .art{box-shadow:0 0 0 1px #5338215c,0 3px 6px #25161052}
  :host(.classic-layout) .piece.entry.active .art{box-shadow:0 0 0 1px #43240f87,0 4px 9px #0e04054d}
 `;
 shadow.appendChild(css);

 // Build positions once, so pile clearance, drop boundary and animation targets agree.
 function handGeometry({shape,own,dual,H,W,rail,cx,d}){
  const n=own.length,split=Math.ceil(n/2),extra=Math.min(6,Math.max(0,n-10));
  const unit=Math.min(W/390,(H-rail)/695);
  if(shape==='wings'){
   // Original Khatfa fans meet the lower toolbar. Keep the field above them.
   const handW=dual?Math.min(W*.194,(H-rail)*.103):Math.min(W*(.275-.009*Math.max(0,n-10)),(H-rail)*.156);
   const handTop=H-rail-handW*(dual?2.11:1.23);
   return {handW,handTop};
  }
  const width={single:72-.55*extra,arc:72-.8*extra,fan:70-1.75*extra,
    double:60,arcs:57}[shape]*unit;
  const bottom=H-rail-Math.max(8,d*.36);
  const positions=[];
  let handTop=bottom;
  function row(count,x,base,span,depth=0,tilt=0){
   if(!count)return;
   const r=tilt*Math.PI/180;
   const extent=width*(.5*Math.cos(r)+.7*Math.sin(r));
   const step=Math.min(width+8*unit,(span-2*extent)/Math.max(1,count-1));
   const centerY=base-width*(.7*Math.cos(r)+.5*Math.sin(r));
   const bend=depth*unit*Math.min(1,(count-1)/4);
   for(let i=0;i<count;i++){
    const t=count>1?2*i/(count-1)-1:0;
    const y=centerY-bend*(1-t*t),angle=t*tilt;
    const a=Math.abs(angle)*Math.PI/180;
    handTop=Math.min(handTop,y-width*(.7*Math.cos(a)+.5*Math.sin(a)));
    positions.push({x:x+(i-(count-1)/2)*step,y,angle});
   }
  }
  if(dual){
   const arc=shape==='arcs';
   row(split,cx,bottom-(arc?47:51)*unit,W*.964,arc?16:0,arc?10:0);
   row(n-split,cx,bottom,W*.964,arc?16:0,arc?10:0);
  }else{
   row(n,cx,bottom,W*.964,shape==='arc'?24:shape==='fan'?33:0,shape==='fan'?19:0);
  }
  return {positions,handW:width,handTop:n?handTop:bottom-width*1.4};
 }

 function measure(L){
  if(qadeemak.on())return qadeemak.measure(L,handGeometry);
  const {W,H,rail,d,own}=L;
  const dual=L.dual;
  const geometry=handGeometry(L);
  const {handTop,handW}=geometry;
  const noteY=Math.min(handTop-Math.max(37,H*.05,handW*.225+W*.072),H*(state.group?.673:.717));
  const pW=Math.min(W*.103,H*(dual?.048:.055));
  const bottomY=Math.min(handTop-pW*.84-8,H*.708);
  const sideY=Math.min(H*.60,bottomY-pW*1.51-7);
  const pile=[[W*.933,bottomY],[W*.932,sideY],
    [L.cx+Math.max(d*1.35,W*.173),H*.164],[W*.068,sideY]];
  return {...L,...geometry,noteY,pW,pile};
 }
 function khatfaHand(L,put){
  const {W,cx,own,dual,handW:w,handTop}=L;
  const rows=dual?[own.slice(0,Math.ceil(own.length/2)),own.slice(Math.ceil(own.length/2))]:[own];
  rows.forEach((arr,row)=>{
   // Lay each top edge on a common circle, including after draws and plays.
   const n=arr.length,half=(n-1)*.5;
   const degrees=Math.min(dual?12.6:16.5,Math.max(0,half)*4.2);
   const edge=degrees*Math.PI/180;
   const span=Math.max(0,Math.min(W*.484-w*Math.cos(edge)*.5,half*w*(dual?.81:.67)));
   const radius=edge?span/Math.sin(edge):0;
   arr.forEach((c,j)=>{
    const a=half?(j-half)*degrees/half:-2,angle=a*Math.PI/180;
    const dy=selected===c.id?w*(dual?.145:.21):state.lift.has(c.id)?w*.046:0;
    const offset=.70*w-dy;
    const x=cx+Math.sin(angle)*(radius-offset);
    const y=handTop+(dual?row*.822*w:0)+offset+(radius-offset)*(1-Math.cos(angle));
    put(c,'hand',x,y,w,a,45+j+row*12,{owner:0});
   })
  });
 }
 function hand(L,put){
  if(L.shape==='wings')return khatfaHand(L,put);
  const {own,positions,handW:w}=L;
  own.forEach((c,i)=>{
   const {x,y,angle}=positions[i];
   const offset=selected===c.id?w*.225:state.bid&&state.actions.some(m=>m.card===c.id)?w*.14:state.lift.has(c.id)?w*.065:0;
   put(c,'hand',x,y-offset,w,angle,45+i,{owner:0});
  });
 }
 function field(L,put){
  // 2.2.128 showed each physical card, including duplicates, in balanced straight rows.
  const cards=state.field,n=cards.length;
  if(state.bid||!n)return;
  const {W,H,cx,noteY}=L;
  const width=W*(state.duel?.787:qadeemak.on()?.648:.604);
  const top=L.fieldTop??H*.267,bottom=L.fieldEnd??(noteY-Math.max(32,H*.058));
  const height=Math.max(1,bottom-top);
  const gap=Math.min(6,W*.012),ideal=Math.min(6,Math.max(4,Math.floor((width+gap)/Math.min(47,W*.12))));
  const rows=Math.ceil(n/ideal),cols=Math.ceil(n/rows);
  const gapY=Math.min(10,height/(rows*6));
  const w=Math.min(W*.122,(width-(cols-1)*gap)/cols,(height-(rows-1)*gapY)/rows/1.4);
  const step=Math.min(w+gap,(width-w)/Math.max(1,cols-1)),stride=w*1.4+gapY;
  const center=(top+bottom)*.5;
  let next=0;
  for(let r=0;r<rows;r++){
   const count=Math.floor(n/rows)+(r<n%rows?1:0);
   for(let i=0;i<count;i++){
    const c=cards[next++];
    const lift=selected!==null&&state.actions.some(a=>a.card===selected&&a.from===null&&a.rank===c.rank)?Math.min(7,gapY*.65):0;
    put(c,'field',cx+(i-(count-1)/2)*step,center+(r-(rows-1)/2)*stride-lift,w,0,4,{owner:null,count:1});
   }
  }
 }
 function piles(L,put){
  state.players.forEach((p,i)=>{
   if(p.top)put(p.top,'pile',...L.pile[i],L.pW,0,14,{owner:i,count:p.count});
  });
 }
 const axes=[{x:0,y:1},{x:1,y:0},{x:0,y:-1},{x:-1,y:0}];
 // Keep the direction of each play. The offset is stable across redraws.
 function uiBidPoseHash(card,index){
  const text=String(card&&card.id!=null?card.id:'')+'|'+Math.max(0,Math.floor(Number(index)||0));
  let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)>>>0;
  hash=Math.imul(hash^(hash>>>16),2246822507)>>>0;
  return (hash^(hash>>>13))>>>0;
}
function uiBidCardPose(card,index,direction={x:0,y:1}){
  const n=Math.max(0,Math.floor(Number(index)||0)),hash=uiBidPoseHash(card,n);
  const dx=Number(direction?.x)||0,dy=Number(direction?.y)||0;
  const side=Math.abs(dx)>Math.abs(dy),sign=(side?dx:dy)<0?-1:1;
  const tilt=(hash&1?-1:1)*(4+(hash>>>4)%7);
  const edge=(n%2?1:-1)*(4+(hash>>>9)%3);
  const reach=10+(hash>>>12)%4;
  const pose=side?{x:sign*reach,y:edge,angle:(sign<0?90:-90)+tilt}
    :{x:edge,y:sign*reach,angle:(sign<0?180:0)+tilt};
  return pose;
}
 // At 5, 8, 11, 14, 17 and 20, then one extra layer per ten cards.
 function depth(n){return n<5?0:n<20?1+Math.floor((n-5)/3):6+Math.floor((n-20)/10)}
 function edges(el,p){
  const level=p.k==='pile'?depth(p.count):p.depth||0;
  if(!level){
   if(el.dataset.depth){delete el.dataset.depth;el.style.removeProperty('--paper-edges')}
   return;
  }
  // Seat piles have less clearance than the central stack. Progressively
  // compress very deep stacks so the counter and hand always remain clear.
  const seat=p.k==='pile',n=Math.min(16,level),key=[n,p.w,p.a,seat].join('/');
  if(el.dataset.depth===key)return;
  el.dataset.depth=key;
  const h=seat?Math.min(9,p.w*.24,5+.37*n):p.w*(.032*Math.min(n,6)+.01*Math.max(0,n-6));
  const layers=Math.min(n+(seat?2:0),Math.max(1,Math.round(h/1.85)));
  const rad=p.a*Math.PI/180,offset=d=>(d*Math.sin(rad)).toFixed(2)+'px '+(d*Math.cos(rad)).toFixed(2)+'px ';
  const ink=[];
  for(let i=1;i<=layers;i++){
   ink.push(offset(h*(i-.52)/layers)+'#968374',offset(h*i/layers)+'#fff8ed');
  }
  ink.push(offset(h+1)+'0 #6b5547',offset(h+3)+'5px #210e0966');
  el.style.setProperty('--paper-edges',ink.join(','));
 }
 function returnedStack(cards,firstPlay,starter,anchor){
  const play=cards[firstPlay];
  if(anchor?.returned?.play===play.id)return anchor.returned;
  const groups=state.w.capturePiles||[];
  const ids=new Set(groups.flatMap(group=>group.ids||[]));
  // Older servers send only the source type and player IDs. Keep known
  // field cards separate on a sweep and use the exposed face if available.
  const base=cards.slice(0,firstPlay);
  if(!ids.size&&(state.w.src==='pile'||state.w.src==='both')){
   for(const card of base)if(history.get(card.id)?.k!=='field')ids.add(card.id);
  }
  if(ids.size<20)return null;
  const face=base.find(card=>ids.has(card.id)&&history.get(card.id)?.k==='pile')?.id??
    base.find(card=>ids.has(card.id))?.id;
  if(face==null)return null;
  const dir=starter===3?1:-1;
  return {ids,face,play:play.id,x:dir*.33,y:starter===0 ? .095 : .065,angle:dir*10};
 }
 function auction(L,put){
  const button=$('#allCards');
  button.hidden=!state.bid;
  if(!state.bid)return;
  const {cx,W,H,noteY}=L;
  const cards=cardsInPlay().map(e=>e.card);
  if(button.dataset.count!==String(cards.length)){
   button.dataset.count=String(cards.length);
   button.innerHTML=icon('cards')+cards.length;
   button.setAttribute('aria-label','عدد أوراق الأكلة '+cards.length);
  }
  const badgeH=button.offsetHeight,qad=qadeemak.on();
  const anchor=history.get(cards[0]?.id),prior=anchor?.k==='entry'&&anchor.bidFrame;
  const key=[W,H,L.d,L.rail,qad,state.group].join('/');
  let frame=prior&&prior.key===key?prior:null;
  if(!frame){
   const bottom=noteY-Math.max(28,H*.042);
   const high=Math.min(Math.max(H*.31,L.place[2][1]+L.d*1.36+8)+moveFont*2.2+5,bottom-34);
   const beside=bottom-badgeH-5-high<Math.min(W*.32,H*.17);
   const low=beside?bottom:bottom-badgeH-5;
   const w=qad?Math.min(W*.137,H*(H<510?.047:H<600?.064:.074),(noteY-L.tableY-23)/1.16):Math.min(W*.171,H*.086,(low-high)/2.68);
   const cy=L.tableY??(high+low)/2;
   const badge=qad?at(cx-w*1.06-button.offsetWidth*.5-4,cy):beside?at(cx+w*1.08+button.offsetWidth*.5+4,cy):
    at(cx,Math.min(low,cy+1.32*w)+5+badgeH*.5);
   frame={key,w,cy,badge};
  }
  const {w,cy}=frame;
  CaptureFX.position(L,cy-w*1.11-3); // Only the text adapts to the available space.
  Object.assign(button.style,frame.badge);
  // Local games without pass voting do not send a grab count.
  const firstPlay=Number.isInteger(state.w.grabs)?Math.max(0,cards.length-1-state.w.grabs):
    prior?anchor.firstPlay:Math.max(0,cards.length-1);
  const starter=state.ids.indexOf(cards[firstPlay]?.by);
  // Captured runs arrive exposed face first. A buried joker is not a new bid.
  // Anchor the block to the initial capture, never to the current high bidder.
  const returned=firstPlay>=20?returnedStack(cards,firstPlay,starter,anchor):null;
  for(let j=0;j<cards.length;j++){
   const c=cards[j],i=c.by==null?-1:state.ids.indexOf(c.by);
   const prev=prior&&history.get(c.id);
   const owner=i>=0?i:prev?.k==='entry'?prev.owner:starter>=0?starter:state.bid.holder;
   if(j<firstPlay&&returned?.ids.has(c.id)){
    const buried=c.id!==returned.face;
    put(c,'entry',cx+returned.x*w,cy+returned.y*w,w,returned.angle,buried?15:16,
      {owner,count:1,depth:buried?0:depth(cards.length),bidFrame:frame,firstPlay,returned,buried});
    continue;
   }
   const isField=j<firstPlay;
   const pose=entryPose(c,j,owner,isField,w);
   // Equal z-order in insertion order keeps even large stacks below the UI.
   put(c,'entry',cx+pose.x,cy+pose.y,w,pose.a,returned&&!isField?17:15,
      {top:j===cards.length-1,owner,count:1,depth:j||returned?0:depth(cards.length),bidFrame:frame,firstPlay,returned});
  }
 }
 // The replay uses the very same offsets, seat rotation and pile depth as the table.
 function entryPose(c,j,owner,isField,w){
  const pose=uiBidCardPose(c,j,axes[owner]||axes[0]);
  if(isField){pose.x=(j%2?1:-1)*(5+j%3);pose.y=j?(j%3-1)*3:14}
  const a=isField?0:pose.angle-(c.rank===99&&owner===2?180:0);
  const rise=Math.min(6,depth(j+1))*.014*w;
  return {x:pose.x*w/54,y:pose.y*w/54-rise,a,w};
 }
 function strikeAngle(card,index,owner){
  return uiBidCardPose(card,index,axes[owner]).angle-(card.rank===99&&owner===2?180:0);
 }
 return {measure,hand,field,piles,auction,strikeAngle,edges,entryPose,depth};
})();


function calc(){
 const W=board.clientWidth,H=board.clientHeight-$('#gestureInset').offsetHeight,cx=W/2,short=W/H>.88;
 const d=Math.min(W*.129,H*(short?.096:.071));
 const rail=$('#rail').offsetHeight;
 const sy=H-rail*.5-d*.29;
 const n=state.players[0].hand.length;
 const shape=HandPicker.resolve(n);
 const dual=shape==='wings'?n>10:n>1&&(shape==='double'||shape==='arcs');
 const sideY=H*(short?.473:dual?.465:.477),edge=W*.097;
 const place=[[cx,sy],[W-edge,sideY],[cx,H*(short?.195:.164)],[edge,sideY]];
 return {W,H,cx,d,place,own:state.players[0].hand,rail,dual,shape};
}
function cardsInPlay(){
 const b=state.bid;
 return !b?[]:b.base.map(card=>({card,seat:null})).concat(b.entries)
}
function playContact(e){
 if(e.slap)return fast?60:331;
 if(fast||reduce.matches)return 54;
 if(qadeemak.on())return e.type==='throw'?(e.release?258:350):(e.release?345:434);
 return e.release?222:298;
}
// A card already under the new one yields only when the latter lands.
function settleUnder(el,o,t,hit){
 const frame=(offset,bend,scale)=>({offset,transform:'translate(calc(-50% + '+((o.x-t.x)*bend)+'px),calc(-50% + '+((o.y-t.y)*bend)+'px)) rotate('+(t.a+(o.a-t.a)*bend)+'deg) scale('+scale+')'});
 return el.animate([frame(0,1,o.w/t.w),frame(.54,-.13,.985),frame(1,0,1)],
  {delay:hit-36,duration:146,fill:'backwards',easing:'ease-out'});
}
// Preserve the vintage spin and let the face settle where it actually lands.
function vintageThrow(el,o,t,seat,hit){
 const dx=o.x-t.x,dy=o.y-t.y,dist=Math.hypot(dx,dy)||1;
 const spin=t.k==='entry',sign=seat===1||seat===2?-1:1;
 const tilt=spin?0:[8,-18,-32,18][seat]||0;
 const start=Number.isFinite(o.a)?o.a:0;
 const angle=t.a+360*Math.round((start+(spin?sign*330:0)-t.a)/360);
 const lift=Math.min(8*t.w/54,dist*.04),stop=spin?0:4.2*t.w/54/dist;
 const frame=(offset,p,turn,zoom=1,rise=0,light=1)=>{
  const r=1-p,scale=(o.w/t.w*r+p)*zoom;
  const x=dx*(r+stop*p),y=dy*(r+stop*p)-rise;
  return {offset,filter:'brightness('+light+')',transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) rotate('+(start*r+angle*p+turn)+'deg) scale('+scale+')'};
 };
 const total=hit+124,r=hit/total;
 const frames=[frame(0,0,0),frame(r*.22,.27,tilt*.75,1.027,lift*.74),
  frame(r*.45,.58,tilt,1.05,lift),frame(r*.69,.84,tilt*.58,1.03,lift*.72),
  frame(r*.87,.965,tilt*.2,1.014,lift*.22),frame(r,1,0)];
 const last={offset:1,transform:'translate(-50%,-50%) rotate('+angle+'deg) scale(1)',filter:'brightness(1)'};
 frames.push({...last,offset:r+(1-r)*.32,transform:last.transform.replace('scale(1)','scale(1.02)'),filter:'brightness(1.06)'},last);
 return el.animate(frames,{duration:total,easing:'linear',fill:'backwards'});
}
function fly(el,o,t,ms,arc=0,delay=0,boardHeight){
 const dx=o.x-t.x,dy=o.y-t.y,sz=o.w/t.w;
 const lift=arc*Math.min((boardHeight??layout.H)*.059,Math.hypot(dx,dy)*.18);
 const key=(p,offset)=>{
   const r=1-p,hop=Math.sin(Math.PI*p);
   const x=dx*r+.32*hop*lift, y=dy*r-Math.abs(lift)*hop;
   const a=o.a*r+(t.a+360*Math.round((o.a-t.a)/360))*p;
   const z=sz*r+p+(arc?.095:.025)*hop;
   return {offset,transform:'translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px)) rotate('+a+'deg) scale('+z+')'}
 };
 const keys=arc?[key(0,0),key(.134,.1),key(.39,.24),key(.69,.41),key(.88,.56),key(.974,.7),key(1,.8),key(1.009,.88),key(1,1)]
   :t.k==='hand'&&o.stock?[key(0,0),key(.55,.28),key(.88,.55),key(1,.86),key(1,1)]
   :[key(0,0),key(1,1)];
 const a=el.animate(keys,{duration:fast||reduce.matches?80:ms,easing:arc||o.stock?'linear':'cubic-bezier(.22,.72,.23,1)',delay:fast?0:delay,fill:'backwards'});
 if(el.classList.contains('transient'))a.onfinish=a.oncancel=()=>el.remove();
 return a;
}
function impact(p,win=false){
 if(!p||fast||reduce.matches)return;
 const el=win?$('.seat[data-id="'+p.owner+'"] .avatar'):p.el?.querySelector('.art');
 if(el?.isConnected)el.animate([{scale:win?'1':'.989'},{scale:win?'1.085':'1.01'},{scale:'1'}],{duration:win?310:142,easing:'ease-out'});
}
function route(c,k,x,y,w,a,z,extra){return {c,k,x,y,w,a,z,...extra}}
// The final counter-bid can arrive as an already-awarded pile. Animate
// the public cards independently of the live turn, pile and input model.
const LastStrike=(()=>{
 let active=null;
 function clear(){
  const run=active;
  if(!run)return;
  active=null;
  if(run.timer){clearTimeout(run.timer);timers.delete(run.timer)}
  for(const p of run.cards){p.el.remove();for(const a of p.el.getAnimations())a.cancel()}
  if(run.pile)run.pile.style.opacity=run.opacity;
 }
 function make(c,x,y,w,a,z,tag,source){
  const el=document.createElement('div');
  el.className='piece transient '+tag+(c.rank>=11&&c.rank<=13?' court':'');
  el.setAttribute('aria-hidden','true');
  const art=source?.el.querySelector('.art')?.cloneNode(true)||document.createElement('i');
  if(!source)art.className='art '+c.suit+c.rank;
  if(!source)art.innerHTML='<i></i><b></b>';
  el.appendChild(art);
  const paper=document.createElement('i');paper.className='paper';el.appendChild(paper);
  Object.assign(el.style,{...at(x,y),width:w+'px',zIndex:z,pointerEvents:'none'});
  el.style.setProperty('--a',a+'deg');
  $('#float').appendChild(el);
  const p={c,x,y,w,a,el};
  if(!source&&c.rank===99)paintJoker(p);
  return p;
 }
 function start(event,map,L,instant){
  if(active&&(instant||document.hidden||reduce.matches||event?.card||event?.won||state.bid||
    state.key!==active.key||state.ticket!==active.ticket||state.ids[active.seat]!==active.id||
    map.get(active.top)?.owner!==active.seat||selected!=null))clear();
  if(!event?.lastStrike||instant||fast||reduce.matches||document.hidden)return;
  const {seat,card,won}=event;
  const dest=Array.from(map.values()).find(p=>p.k==='pile'&&p.owner===seat);
  const entries=won.slice(0,-1).map(c=>history.get(c.id)).filter(p=>p?.k==='entry'&&!p.buried);
  const top=entries.at(-1);
  if(!dest||!top||top.c.id!==won.at(-2).id)return;
  const old=history.get(card.id),pos=L.place[seat];
  const from=event.release||(old?.k==='hand'?old:{x:pos[0],y:pos[1],w:L.d*.64});
  const cards=entries.map((p,i)=>make(p.c,p.x,p.y,p.w,p.a,32,'lastGather',p));
  const landing=make(card,L.cx,top.y,top.w,ClassicTable.strikeAngle(card,won.length-1,seat),45,'lastStrike');
  cards.push(landing);
  const run=active={cards,landing,from,dest,seat,key:state.key,ticket:state.ticket,id:state.ids[seat],top:dest.c.id};
  return run;
 }
 function play(run,L){
  const {cards,landing,from,dest}=run,el=dest.el;
  run.pile=el;run.opacity=el.style.opacity;el.style.opacity='0';
  const descent=Strike.flight(landing.el,from,landing,L.W);
  // Start the hold on the actual last frame, even if the WebView was busy.
  descent.oncancel=()=>{if(active===run)clear()};
  descent.onfinish=()=>{if(active===run)run.timer=later(gather,300)};
  function gather(){
   if(run!==active)return;
   if(document.hidden||!landing.el.isConnected||reduce.matches){clear();return}
   fx('win',run.seat);
   for(const p of cards){
    Object.assign(p.el.style,{...at(dest.x,dest.y),width:dest.w+'px'});
    p.el.style.setProperty('--a',dest.a+'deg');
    const moving=fly(p.el,p,dest,450);
    if(p===landing){
     moving.onfinish=()=>{
      if(active!==run)return;
      clear();
      if(!document.hidden)impact(dest,true);
     };
     moving.oncancel=()=>{if(active===run)clear()};
    }
   }
  }
 }
 return {start,play,clear};
})();
function paintJoker(p){
 const path=window.MajabeedJokers?.face(p.c.raw),custom=path?.startsWith('ui-art/jokers-v2/');
 const art=p.el.querySelector('.art'),face=custom?path:'';
 if(art._jokerFace===face&&art.classList.contains('skin')===!!custom)return;
 art._jokerFace=face;art.classList.toggle('skin',!!custom);art.style.backgroundImage=custom?'url("'+path+'")':'';
}


// A two-row hand and the original table leave less space for receipts.
function fitDebit(){
 const el=byId('uiSessionFeeToast');
 if(!el||!state?.online||!layout||!host.isConnected)return;
 const low=layout.handTop-6;
 let high=0;
 for(const p of history.values())if(p.k==='field')high=Math.max(high,p.y+p.w*.7);
 const gap=low-high;
 el.classList.toggle('compact',gap<80);
 const y=board.getBoundingClientRect().top-el.parentNode.getBoundingClientRect().top;
 el.style.top='auto';
 el.style.bottom='calc(100% - '+Math.round(y+low)+'px)';
}
function render(event=null,instant=false){
 const L=layout=ClassicTable.measure(calc());
 const {W,H,cx,place,pile,pW}=L,map=new Map();
 const put=(...args)=>{const o=route(...args);map.set(o.c.id,o)};
 HandPicker.update(L);setSeats(L,!instant);
 ClassicTable.field(L,put);
 ClassicTable.piles(L,put);
 if(qadeemak.on())qadeemak.paint(L);else MajlisRanks.fit(L,map);
 CaptureFX.afterAward(L);
 ClassicTable.auction(L,put);
 ClassicTable.hand(L,put);
 // Reuse the hand node while awaiting the server. A rejected move simply
 // projects it back into the hand on the next render, with no extra copy.
 const held=pending?.release&&map.get(pending.card);
 if(held?.k==='hand')Object.assign(held,pending.release,{z:78,held:true});
 const acts=pending?[]:state.actions;
 targetList=acts.filter(m=>m.type==='take'&&m.card===selected);

 const isWin=event?.type==='settle',awarded=new Set(event?.won?.map(c=>c.id)),draw=new Set(event?.drawn?.map(c=>c.id));
 const stock=$('#stock').getBoundingClientRect(),bounds=board.getBoundingClientRect();
 const supply={x:stock.x+stock.width*.5-bounds.x,y:stock.y+stock.height*.5-bounds.y,w:pW,a:7,stock:true};
 const origins=CaptureFX.origins(map,event,instant);
 const closing=LastStrike.start(event,map,L,instant);
 // A recovered snapshot can contain both the prior settlement and a new bid.
 // Keep only cards in this snapshot. Settlement flights use detached clones below.
 for(const [id,old] of history)if(!map.has(id))old.el.remove();
 for(const [id,p] of map){
   const {c,k,x,y,w,a,z,owner,count,top}=p, old=history.get(id);
   let el=p.el=old?.el;
   if(el&&old.c.suit!==c.suit){el.remove();el=null}if(!el){
     el=p.el=document.createElement('button');
     el.dataset.card=id;el.innerHTML='<i class="art '+c.suit+c.rank+'"><i></i><b></b></i><i class="paper"></i>';
     pieces.appendChild(el);
   }else if(k==='entry'&&old.k!=='entry')pieces.appendChild(el);
   // Keep IDs for later bids and settlement but paint/animate one
   // exposed face with paper edges for the whole returned run.
   if(p.buried||old?.buried)el.style.visibility=p.buried?'hidden':'';
   ClassicTable.edges(el,p);
   if(el.dataset.count!==String(count)){
     el.querySelectorAll('.count').forEach(n=>n.remove());
     if(count>1)el.insertAdjacentHTML('beforeend','<span class="count">'+count+'</span>');
     el.dataset.count=count;
   }
   el.style.pointerEvents=p.held?'none':'';
   const clickable=!p.held&&k==='hand'&&acts.some(m=>m.card===id);
   const target=['field','pile'].includes(k)&&targetList.some(m=>m.from===owner&&(m.rank===c.rank||c.rank===99));
   const raised=selected===id,hot=clickable&&state.bid;
   const inspect=!pending&&(k==='field'||k==='pile')&&selected===null&&!state.bid&&state.ownTurn;
   el.className=['piece',k,c.rank>=11&&c.rank<=13?'court':'',clickable?'legal':'',inspect?'inspect':'',target?'target':'',raised||hot?'raised':'',top?'active':'',count>1&&k==='field'?'stack':'',(state.bid&&k==='hand'&&!hot||k==='field'&&(state.bid||selected!==null&&!target))?'inactive':''].join(' ');
   if(k==='hand')el.setAttribute('aria-pressed',String(raised));else el.removeAttribute('aria-pressed');
   if(k==='pile')el.dataset.owner=String(owner);else delete el.dataset.owner;
   el.dataset.zone=k;el.tabIndex=(clickable||target||inspect)?0:-1;
   el.setAttribute('aria-label',say(c)+' '+({hand:'بيدك',field:'بالميدان',pile:'كومة '+names[owner],entry:'مزايدة '+names[owner],base:'الأكلة'}[k]));
   Object.assign(el.style,{...at(x,y),width:w+'px',zIndex:(top?36:z)});
   el.style.setProperty('--a',a+'deg');
   const isCard=event?.card?.id===id;
   let origin=old,duration=(!event?250:315),delay=0;
   if(isCard){
     origin=event.release||old||{x:place[event.seat][0],y:place[event.seat][1],w:L.d*.64,a:[0,-72,20,72][event.seat]};
     duration=event.hit/.8;el.style.zIndex=78;
   }else if(draw.has(id)||event?.flipped?.id===id){origin=supply;delay=isWin?475+Array.from(draw).indexOf(id)*63:Array.from(draw).indexOf(id)*Math.min(30,320/Math.max(1,draw.size-1));duration=360}
   else if(k==='base'&&!old){origin=history.get(event?.sources?.find(g=>g.cards.includes(c))?.cards.at(-1)?.id)}
   else if(k==='entry'||k==='base')duration=387;
   // In reduced motion, switch the pile instantly.
   if(k==='entry'&&reduce.matches){
    origin=null;el.getAnimations().forEach(a=>a.cancel());
    el.style.zIndex=String(top?36:z);
   }
   if(qadeemak.on()&&draw.has(id)&&!fast&&!reduce.matches&&!isWin){
    const deal=!event?.type&&!old&&!history.size;
    if(deal){duration=280;delay=Array.from(draw).indexOf(id)*12;}
    else{duration=620;delay=Math.min(550,Array.from(draw).indexOf(id)*110);}
   }
   if(origins.has(id))origin=origins.get(id);
   if(isWin&&(!isCard||closing)&&k==='pile'&&owner===event.seat)origin=null;
   if(closing&&p===closing.dest)el.getAnimations().forEach(a=>a.cancel());
   if(instant||p.held||p.buried)el.getAnimations().forEach(a=>a.cancel());
   else if(origin&&(x!==origin.x||y!==origin.y||a!==origin.a||w!==origin.w)){
     el.getAnimations().forEach(a=>a.cancel());
     const anim=origins.has(id)?CaptureFX.flight(el,origin,p,false,event.hit):
       !isCard&&old?.k==='entry'&&k==='entry'&&event?.type==='bid'&&!fast&&!reduce.matches?settleUnder(el,origin,p,event.hit):
        isCard&&qadeemak.on()&&!fast&&!reduce.matches&&!event.slap&&(k==='field'||k==='entry')?vintageThrow(el,origin,p,event.seat,event.hit):
       isCard&&event.slap&&!fast?Strike.flight(el,origin,p,W):fly(el,origin,p,duration,isCard?(event.seat===1?-1:1):0,delay);
     if(isCard&&anim)anim.onfinish=()=>{if(history.get(id)===p)el.style.zIndex=String(top?36:z)};
   }
 }
 if(closing)LastStrike.play(closing,L);
 else if(isWin&&event.seat>=0&&!instant){
   const seat=event.seat,end={x:pile[seat][0],y:pile[seat][1],w:pW,a:-4,owner:seat};
   const winners=Array.from(history.values()).filter(o=>!o.buried&&awarded.has(o.c.id));
   winners.forEach((o,i)=>{
     const el=o.el.cloneNode(true);el.removeAttribute('data-card');el.className='piece transient';el.tabIndex=-1;el.setAttribute('aria-hidden','true');el.style.pointerEvents='none';
     el.querySelectorAll('span').forEach(n=>n.remove());Object.assign(el.style,{...at(end.x,end.y),width:pW+'px',zIndex:32});
     $('#float').appendChild(el);
     let ms=508;
     fly(el,o,end,ms,0,Math.min(i*18,120));

   });
   const pileCard=Array.from(map.values()).find(p=>p.k==='pile'&&p.owner===seat);
   if(pileCard&&!event.slap&&!fast)pileCard.el.animate([{opacity:0},{opacity:0,offset:.82},{opacity:1}],{duration:490});
   later(()=>impact(end,true),450);
   fx('win',seat,105);
   if(event.drawn.length)fx('draw',seat,535);
 }
 if(event?.slap){
   const hit=fast?60:331;
   if(closing)later(()=>{if(closing.landing.el.isConnected)fx('slap',event.seat)},hit-46);
   else fx('slap',event.seat,hit-46);
   const receipt=event.buyer,local=!state.online;
   later(()=>{
     if(document.hidden||!state)return;
     if(!closing||closing.landing.el.isConnected)Strike.land(closing?.landing||map.get(event.card.id),local?'تدريب مجاني':receipt?'ضربة':'');
     if(receipt&&receipt.room===ONL.room&&receipt.uid===FB.user?.uid&&receipt.pid===ONL.you&&ONL.active&&ONL.stateReady!==false){
       oSend({type:'strikeShown',match:receipt.match,id:receipt.id});
     }
   },hit)
 }else if(event?.card&&!isWin){
   const t=event.hit;
   fx(event.type==='take'?'play':event.type,event.seat,t);
   later(()=>impact(map.get(event.card.id)),t);
 }
 history=map;fitDebit();
 status();
 ScoreFX.position();
}

const seatNode=i=>$('.seat[data-id="'+i+'"]');
function srcAvatar(i){return byId((state.online?seatRefs:localRefs)[i])?.querySelector('.ava')}
// Uploaded photos on the hidden identity elements can stay deferred forever.
// Resolve the visible seat through the shared cache, even on a cold start.
function paintSeatPhoto(container,url,full,initial){
 const picture=document.createElement('img');
 picture.alt='';
 container.append(picture);
 const images=window.MajabeedImages;
 function loadPhoto(source,retry){
  function failed(){
   if(picture.parentNode!==container)return;
   if(retry)loadPhoto(retry,null);
   else picture.replaceWith(document.createTextNode(initial));
  }
  function paint(resolved){
   if(picture.parentNode!==container)return;
   picture.onerror=failed;
   picture.src=resolved;
  }
  if(!images?.storageURL(source)){paint(source);return}
  const ready=images.peek(source);
  if(ready)paint(ready);
  else images.load(source).then(paint,failed);
 }
 loadPhoto(url,full);
}
function avatars(){
 if(!state)return;
 state.players.forEach((p,i)=>{
  if(p.id==null)return;
  const src=srcAvatar(i),container=seatNode(i).querySelector('.avatar');
  const avatar=state.online?state.v.avatars?.[p.id]:G.players[i]?.ava;
  const img=src?.querySelector('img');
  const relative=typeof avatar==='string'&&/^avatars\/avatar_[0-9]+\.png$/.test(avatar);
  const images=window.MajabeedImages;
  const remote=img?.getAttribute('data-mj-avatar');
  const raw=!i&&(!state.online||p.id===ONL.you)?myAvatar():avatar;
  const original=remote&&typeof raw==='string'?images?.source(raw,128):null;
  const full=original&&original!==remote&&images.storageURL(original)?original:null;
  const url=remote||img?.getAttribute('src')||img?.currentSrc||(relative?avatar:null);
  const pro=typeof AV_PRO!=='undefined'?AV_PRO.find(e=>e.id===avatar):null;
  const fallback=src?.querySelector('span:not(.avaSec):not(.targetExpression)')?.textContent||(!state.online&&typeof avatar==='string'&&avatar.length<=6?avatar:p.name.slice(0,1));
  const signature=(remote?JSON.stringify([p.id,remote,full]):url)||(pro?'pro/'+pro.id:fallback);
  if(container.dataset.content!==signature){
   container.dataset.content=signature;
   const effect=container.querySelector('.portraitExpression');container.replaceChildren();
   if(url)paintSeatPhoto(container,url,full,p.name.slice(0,1));
   else if(pro)container.innerHTML=avatarSVG(pro,56);
   else container.textContent=fallback;
   if(effect)container.append(effect);
  }
  seatNode(i).classList.toggle('speaking',!!src?.closest('[data-mj-voice-speaking="true"]'));
 });
}
// Modern competitive, Cup and face-to-face tables can all be fee-free at
// room level. The player's actual assignment distinguishes the two team modes.
const tableTitles={friendly:'ودي',ranked:'تنافسي',cup:'كأس مجابيد',face:'وجه لوجه',training:'تدريب'};
function tableKind(m){
 if(!m.online)return 'training';
 const v=m.v,cup=ONL.cup,room=String(ONL.room||'');
 if(cup?.face)return 'face';
 if(cup?.rankedProtocol===1){
  const assigned=window.MajabeedRanked?.returnMode?.();
  if(assigned==='cup')return 'cup';
  if(assigned?.startsWith('face-')||m.duel)return 'face';
  return 'ranked';
 }
 if(cup||ONL.tournament||room.startsWith('cup-'))return 'cup';
 if(ONL.competitiveMatchId||ONL.league||room.startsWith('pub-'))return 'ranked';
 if(v.isFriendlySession===true||(v.isFriendlySession==null&&v.isFriendly===true))return 'friendly';
 return m.duel?'face':'ranked';
}
// The third pass can arrive with the settlement. Show its check for a moment
// without extending the bidding deadline or holding up the next player's turn.
let finalVotes=null;
function voteReceipt(m){return m.online?m.v.lastSettle:m.v.voteReceipt}
function updateVotes(old,m,remap){
 if(remap||m.bid)finalVotes=null;
 const receipt=voteReceipt(m);
 // An entire auction may fit between two snapshots. The settlement carries
 // the server-confirmed identities even when the bidding window was missed.
 const missed=m.online&&old&&!old.bid;
 if(!remap&&old&&(old.group||missed)&&!m.bid&&passTable(m)&&receipt&&
     (m.online?receipt.seq!==voteReceipt(old)?.seq:receipt!==voteReceipt(old))&&
     m.ids.includes(receipt.holder)&&(m.online||receipt.holder===old.w?.holder)&&Array.isArray(receipt.passed)){
   const seats=[...new Set(receipt.passed.filter(p=>p!==receipt.holder&&m.ids.includes(p)).map(p=>m.ids.indexOf(p)))];
   if(seats.length===3){
     finalVotes=seats;
     later(()=>{if(finalVotes===seats){finalVotes=null;schedule()}},missed?1150:640);
   }
 }
}
function paintVote(el,p,i){
 const marked=!!(state.bid?.passed||finalVotes)?.includes(i);
 const appeared=marked&&!el.classList.contains('passed');
 el.classList.toggle('passed',marked);
 const marker=el.querySelector('.vote');
 marker.setAttribute('aria-hidden','true');
 el.querySelector('.avatar').setAttribute('aria-label',p.name+(marked?'، تجاوز':''));
 if(appeared){
   if(!fast)marker.animate?.([{scale:'.4',opacity:0},{scale:'1.18',opacity:1,offset:.5},{scale:'1'}],{duration:230});
   fx('pass',i);
 }
}

const scoreBox=$('#score'),pairedMarkup=scoreBox.innerHTML;
shadow.querySelector('style').textContent+=`
#board header.solo #gameType{width:17%}
#board header.solo #score{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:1fr 1fr;
 min-width:0;max-width:48%;border-radius:13px;overflow:hidden;padding:0;align-items:stretch;
 height:clamp(43px,6.4cqh,65px);background:rgba(35,26,21,.96)}
#board header.solo #score div{min-width:0;display:flex;align-items:center;justify-content:center;gap:1.2cqw;
 color:#fff5df;font-size:clamp(10px,2.96cqw,16px);padding:0 1.15cqw;line-height:1.35}
#board header.solo #score div:nth-child(even){border-inline-start:1px solid #ffffff52}
#board header.solo #score div:nth-child(n+3){border-top:1px solid #ffffff30}
#board header.solo #score div.mine{background:#f7b94f2b;color:#ffda8e}
#board header.solo #score div span{display:block;overflow:hidden;white-space:nowrap;min-width:0;text-overflow:ellipsis}
#board header.solo #score div b{flex:none;font-size:1.1em;direction:ltr;font-weight:700;color:#ffda8e}
`;
function showScores(team,hidden){
 const solo=!team&&!state.duel;
 scoreBox.parentElement.classList.toggle('solo',solo);
 if(solo){
  const rows=state.players.map((p,i)=>({
   name:i===0&&state.member?'أنت':p.name,
   points:hidden?'—':String(p.points),mine:i===0&&state.member
  }));
  const key=JSON.stringify(rows);
  if(scoreBox._rows===key)return;
  scoreBox._rows=key;
  scoreBox.setAttribute('aria-label',rows.map(r=>r.name+' '+r.points).join('، '));
  scoreBox.replaceChildren(...rows.map(r=>{
   const cell=document.createElement('div'),label=document.createElement('span'),num=document.createElement('b');
   if(r.mine)cell.className='mine';
   label.textContent=r.name;num.textContent=r.points;cell.append(label,num);return cell;
  }));
  return;
 }
 if(scoreBox._rows){scoreBox.innerHTML=pairedMarkup;scoreBox.removeAttribute('aria-label');scoreBox._rows=null}
 const points=state.players.map(p=>p.points);
 $('#us').textContent=hidden?'—':points[0]+(team?points[2]:0);
 $('#them').textContent=hidden?'—':team?points[1]+points[3]:points[2];
 $('#us').previousElementSibling.textContent=!state.member?'الأول':team?'لنا':'أنت';
 $('#them').previousElementSibling.textContent=!state.member?'الثاني':team?'لهم':'الخصم';
}
shadow.querySelector('style').textContent+=`
/* Majlis plate. Keep the original tag intact for bots and unknown ranks. */
#board .mj-card{display:contents}
#board .mj-rank,#board .mj-meter,#board .mj-crown{display:none}
#board .seat .mjSeatFame{display:block;position:absolute;top:-10%;right:-10%;width:38%;height:38%;pointer-events:none;z-index:5;filter:drop-shadow(0 1px 2px #2a1504aa)}
#board .seat .mjSeatFame[hidden]{display:none}
#board .seat .mjSeatFame svg{width:100%;height:100%}
#board .seat[data-rank]{
 --mj-font:clamp(9px,min(2.8cqw,1.45cqh),16px);
 --mj-edge:#ffe9b6;--mj-type:white;
}
#board .seat[data-rank] .mj-card{
 display:flex;position:absolute;top:61%;left:50%;transform:translateX(-50%);flex-direction:column;
 align-items:center;gap:2px;width:min(18.4cqw,112px);padding:calc(var(--d)*.43) 2px 2px;
 border-radius:clamp(7px,2.7cqw,15px);border:1px solid var(--mj-edge);
 background:linear-gradient(145deg,#fff2cfba 0%,#ffffff04 37%,#160c1c5e 100%),linear-gradient(0deg,#10060f55 0%,transparent 87%),var(--mj-tone);
 box-shadow:inset 0 1px 2px #fff8,0 1.6px 0 #5f3519,0 3px 6px #100703a6;
}
#board .seat:is([data-id="0"],[data-id="2"])[data-rank] .mj-card{width:min(21cqw,115px)}
#board .seat[data-rank] .avatar{z-index:2;border:1.6px solid #f5cf87}
#board .seat[data-rank] .vote{z-index:6;pointer-events:none}
#board .seat[data-rank] .mj-rank{
 display:block;width:100%;min-width:0;white-space:nowrap;padding:0;
 font:680 var(--mj-font)/1.3 KhatfaReadex,Tahoma,sans-serif;color:var(--mj-type);
 text-shadow:0 1px 2px #180905c9;pointer-events:auto;
}
#board .seat[data-rank] .mj-rank:after{content:"";position:absolute;inset:0;border-radius:inherit}
#board .seat[data-rank] .mj-meter{
 display:block;height:clamp(2px,.76cqw,4px);width:67%;border-radius:9px;
 background:linear-gradient(to left,#ffe09b,#fff3c8) right center/var(--mj-fill) 100% no-repeat,#11090f80;
}
#board .seat[data-id][data-rank] .mj-card .tag{
 position:static;transform:none;min-width:0;max-width:none;width:100%;height:auto;display:flex;line-height:1.42;
 padding:0 2px;gap:2px;border-radius:clamp(4px,1.55cqw,10px);border:0;
 font-size:var(--mj-font);font-weight:580;box-shadow:0 -1px 2px #1b0c0252;
}
#board .seat[data-rank] .tag b{padding-right:.22em}
#board .seat[data-rank].mj-long .mj-rank{font-size:min(2.42cqw,calc(var(--mj-font)*.9))}
#board .seat.mj-light{--mj-type:#2e1903}
#board .seat.mj-light .mj-rank{text-shadow:0 1px 2px #ffd783}
#board .seat.mj-light .mj-card{background:linear-gradient(140deg,#fff2c0,var(--mj-tone) 50%,#cb8428)}
#board .seat.mj-chief .mj-card{
 --mj-edge:#ffdb70;background:linear-gradient(138deg,#b57a3e,#251c1a 37%,#100e10 74%,#816030);
 box-shadow:0 0 0 1px #291704,inset 0 0 0 1px #936433,0 2px 7px #1a0a04;
}
#board .seat.mj-chief .mj-rank{color:#ffdc84}
#board .seat.mj-chief .avatar{border:2px solid #171012;outline:1.6px solid #ffd878}
#board .seat.mj-chief.speaking .avatar{outline:3px solid #57edc2}
#board .seat.mj-chief.active:not(.speaking) .avatar{box-shadow:0 0 0 2.5px #291704,0 0 0 4.5px #ffe078,0 0 17px #ffa42f}
#board .seat.mj-chief .mj-crown{display:flex;position:absolute;width:46%;height:31%;left:27%;top:-24%;z-index:4;filter:drop-shadow(0 1px 2px #10080099);pointer-events:none}
#board .seat[data-id="2"][data-rank] .seatMessage{top:calc(100% + 3.3em)}
/* Keep simultaneous speech anchored to its own seat, clear of the last move. */
#board:has(.seat[data-id="1"] .seatMessage):has(.seat[data-id="3"] .seatMessage) .seat:is([data-id="1"],[data-id="3"]) .seatMessage{max-width:39cqw}
#board:has(.seat[data-id="2"] .seatMessage):has(.seat:is([data-id="1"],[data-id="3"]) .seatMessage) .seat:not([data-id="0"]) .seatMessage{
 max-width:26cqw;padding:4px 5px;line-height:1.3
}
#board:has(.seat[data-id="2"] .seatMessage):has(.seat:is([data-id="1"],[data-id="3"]) .seatMessage) .seat[data-id="2"] .seatMessage{max-width:31cqw}
@media(max-height:570px){
 #board .seat .seatMessage{-webkit-line-clamp:2;padding:4px 6px;line-height:1.3}
}
#board .seat[data-id="2"][data-rank]:has(.seatMessage):after{top:calc(100% + 3.3em - 9px)}
#board .seat[data-id="2"][data-rank] .concealed{transform:translateY(6%) scale(.88)}
#board .seat[data-id="0"][data-rank]{--mj-font:clamp(9px,min(2.58cqw,1.34cqh),14px)}
#board .seat[data-id="0"][data-rank] .mj-card{gap:1px}
#board #mjRankDetail:not([hidden]){
 position:absolute;top:max(1.5cqh,env(safe-area-inset-top));left:55.5%;transform:translateX(-50%);width:58cqw;pointer-events:none;
 padding:3px;z-index:88;text-align:center;background:#20160f;color:#fff7e7;
 font:500 clamp(9px,2.67cqw,16px)/1.48 KhatfaReadex,Tahoma,sans-serif;
 box-shadow:0 4px 13px #1b0d0580;border:1px solid #e3b36a;border-radius:13px;
}
#board #mjRankDetail strong{display:block;color:#ffdc92}
@container (max-height:680px){
 #board .seat[data-rank] .mj-card{gap:1px;padding-bottom:1px}
 #board .seat[data-id="2"][data-rank] .concealed{transform:translateY(12%) scale(.78)}
}
@container (max-height:500px){
 #board .seat[data-rank] .mj-card{top:56%;padding-top:calc(var(--d)*.45);gap:0}
 #board .seat[data-rank] .mj-meter{height:1.5px}
 #board .seat[data-rank] .mj-rank,#board .seat[data-rank][data-id] .mj-card .tag{line-height:1.2}
}
#board .seat[data-id="2"].mj-sideways .mj-card{left:100%;top:0;transform:none;padding:1px;gap:1px;width:18.7cqw}
#board .seat[data-id="2"].mj-sideways .concealed{display:none}
#board .seat[data-id="2"].mj-sideways .vote{right:auto;left:-10%}
/* A single countdown on the current portrait, below the crown and confirmed votes. */
#board .seat>.dial{
 --seconds:360deg;--tint:#ffd263;--ring:clamp(2.5px,1cqw,5px);
 position:absolute;inset:0;z-index:3;display:grid;place-items:center;
 background:rgb(0 0 0 / .57);border-radius:50%;direction:ltr;pointer-events:none;
 color:#fff;font:800 calc(var(--d)*.51)/1 Arial,sans-serif;
 font-variant-numeric:tabular-nums;text-shadow:0 1px 3px #0009;
 box-shadow:0 0 0 calc(var(--ring) + 1px) #271804,0 0 13px #ffbd42a6;
}
#board .seat>.dial:before{
 content:"";position:absolute;inset:calc(-1 * var(--ring));border-radius:50%;
 background:conic-gradient(var(--tint) var(--seconds),#675339 var(--seconds));
 -webkit-mask:radial-gradient(closest-side,transparent calc(100% - var(--ring) - .5px),#000 calc(100% - var(--ring)));
 mask:radial-gradient(closest-side,transparent calc(100% - var(--ring) - .5px),#000 calc(100% - var(--ring)));
}
#board .seat>.dial.low{--tint:#ff7856}
#board .seat.active.speaking .avatar{outline-offset:5px}
#board .seat.active:not([data-rank]) .tag{z-index:4}
#board .seat.on-turn .tag i,#board .seat.on-turn .tag b{display:none}
#board .seat.on-turn:not([data-rank]) .tag{max-width:23cqw;padding-inline:1cqw}
#board .seat:is([data-id="1"],[data-id="3"]).on-turn:not([data-rank]) .tag{max-width:18.2cqw}
#app:not(.qad) #board .seat:has(.tag[data-status]):before{
 content:"تلقائي";position:absolute;bottom:86%;left:50%;transform:translateX(-50%);
 background:#27221c;color:#ffe29f;border:1px solid #c99d58;border-radius:8px;
 font:650 clamp(9px,2.3cqw,13px)/1.45 KhatfaReadex,Tahoma,sans-serif;
 padding:0 .38em;white-space:nowrap;pointer-events:none;z-index:6
}
#board .seat.on-turn:not(.passed)>.dial[data-count]:after{
 content:attr(data-count);position:absolute;bottom:11%;left:-28%;border:1px solid #ffdc90;box-sizing:border-box;
 font:700 clamp(9px,calc(var(--d)*.205),15px)/1.45 Arial;
 color:#ffe7b8;background:#2c1f16;border-radius:9px;line-height:1.45;
 padding:0 .18em;min-width:1.6em;text-align:center;pointer-events:none;
}
#board .seat[data-id="3"].on-turn:not(.passed)>.dial[data-count]:after{left:auto;right:-28%}
#board #lastRound:not([hidden]){
 position:absolute;z-index:18;right:2.2cqw;pointer-events:none;
 top:max(calc(10cqh + 4px),calc(env(safe-area-inset-top,0px) + clamp(36px,6cqh,55px) + 5px));
 width:18.5cqw;padding:.55em 0 .5em;border-radius:3cqw;
 color:#ffe4a5;border:1px solid #ffc96b;background:linear-gradient(#512119,#2a1212);
 box-shadow:inset 0 0 0 2px #3a1812,inset 0 0 0 3px #e8aa5645,0 3px 8px #14070270;
 font-size:clamp(11px,3.3cqw,17px);font-weight:700;line-height:1.3;text-align:center;
}
#board #lastRound strong{display:block;color:#fff4dd;font-size:1.06em}
#board #stock[aria-hidden=true]{visibility:hidden}
#board #note:empty{display:none}
#board:has(#allCards:not([hidden])) #statement{
 left:var(--from-x,50%);top:var(--from-y,29.3%);max-width:var(--from-w,64cqw);
 white-space:nowrap;text-overflow:ellipsis;padding:1px 4px;
 font:600 clamp(10px,2.95cqw,13px)/1.35 KhatfaReadex,Tahoma,sans-serif
}
#app #board:has(#allCards:not([hidden])) .seat[data-id]:has(.seatMessage):after{content:none}
#app #board:has(#allCards:not([hidden])) .seat[data-id] .seatMessage[style*="--bid-x"]{
 left:var(--bid-x);top:var(--bid-y);bottom:auto;right:auto;transform:translateX(-50%);
 font-size:var(--bid-size);line-height:1.3;max-width:var(--bid-w);padding:2px 5px;
 box-sizing:border-box;-webkit-line-clamp:var(--bid-lines)
}
#board #note .bubble:has(.votes){
 gap:1.8cqw;padding:3px 3px 3px 2.65cqw;background:linear-gradient(#342822,#1e1816);
 border-color:#f8d19380;min-height:clamp(42px,6cqh,60px);
}
#board #note .bubble:has(.votes):not(:has(button)){padding-inline:3cqw}
#board #note .votes{display:grid;justify-items:center;gap:4px;min-width:13.5cqw}
#board #note .votes .tally{font:700 clamp(12px,3.92cqw,19px)/1 Arial,sans-serif;color:#fff}
#board #note .votes .progress{gap:1.05cqw}
#board #note .votes .progress i{width:clamp(5px,1.9cqw,10px)}
#board #note .votes .progress i.on{background:#71e2b7}
#board #note .bid-rank{min-width:1.55em;text-align:center;font-weight:700;line-height:1.5;color:#ffdf9b;border-left:1px solid #fff3;padding-left:1.4cqw}
#board #note .bubble:has(.votes) .bid-rank{order:2;border:0;border-right:1px solid #fff3;padding:0 1.4cqw 0 0}
#board #note .bubble button[data-cmd=vote]{
 order:-1;min-width:max(22cqw,66px);min-height:clamp(40px,5.45cqh,56px);margin:0;
 font-size:clamp(15px,4.45cqw,22px);font-weight:700;color:#331c08;
 background:linear-gradient(#ffeab4,#edb24f);
}
#board #note .bubble button[data-cmd=vote]:before{inset:50% 0 auto;transform:translateY(-50%)}
@container (max-height:560px){
 #board #note .bubble:has(.votes){min-height:36px;padding-block:2px}
 #board #note .bubble button[data-cmd=vote]{min-height:33px}
}
#board .scoreDelta{
 position:absolute;z-index:85;translate:-50% -50%;pointer-events:none;user-select:none;
 white-space:nowrap;direction:ltr;unicode-bidi:isolate;
 font:700 clamp(16px,min(5.25cqw,2.95cqh),24px)/1.2 KhatfaReadex,Arial,sans-serif;
 font-variant-numeric:tabular-nums;
 color:#89ffd2;--edge:#062d23;paint-order:stroke fill;-webkit-text-stroke:.18em var(--edge);
 text-shadow:0 .1em .13em #100704,0 0 .24em var(--edge)
}
#board .scoreDelta[data-sign=loss]{color:#ffad9e;--edge:#510c14}
#board .scoreDelta[data-seat="0"]{font-size:clamp(14px,4.55cqw,21px)}

/* The independent count stays visible after the notice times out. */
#allCards{font-weight:650;font-size:clamp(12px,3.9cqw,18px);padding:.7cqw 2.5cqw;line-height:1.2}
#moveFlash{
 position:absolute;z-index:39;pointer-events:none;user-select:none;left:0;width:100%;
 transform:translateY(-50%);display:flex;align-items:center;justify-content:center;
 color:#fff8e9;font:660 ${moveFont}px/1.78 KhatfaReadex,Tahoma,sans-serif;
 -webkit-text-size-adjust:100%;text-size-adjust:100%;
}
#moveFlash[hidden],#moveFlash :empty:not(div){display:none}
#moveFlash>div{
 position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;
 gap:.28em;white-space:nowrap;max-width:98%;padding:.21em 1.59em;
 text-shadow:0 .06em .12em #090503d6;
}
#moveFlash bdi{
 font-weight:700;min-width:0;overflow:hidden;text-overflow:ellipsis;
 padding:0 .1em;margin:0 -.1em;
}
#moveFlash[data-tone="ally"] bdi:first-child{color:#98efcf}
#moveFlash[data-tone="enemy"] bdi:first-child{color:#ffaf9f}
#moveFlash>div:before{
 content:"";position:absolute;inset:0;z-index:-1;
 background:linear-gradient(90deg,transparent,#160f0be8 15%,#1f1713f2 50%,#160f0be8 85%,transparent);
 -webkit-mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent);
 mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent)
}
#moveFlash>div:after{
 content:"";position:absolute;inset:7% 6%;z-index:-1;
 background:linear-gradient(90deg,transparent,#ffdf9b9c,transparent) top/100% 1px no-repeat,
 linear-gradient(90deg,transparent,#ffdf9b9c,transparent) bottom/100% 1px no-repeat;
}
#moveFlash span:before,#moveFlash span:after{
 content:"";position:absolute;width:.23em;height:.23em;top:50%;transform:translateY(-50%) rotate(45deg);
 background:#f4cb80;box-shadow:0 0 .18em #41200e
}
#moveFlash span:before{right:.78em}
#moveFlash span:after{left:.78em}
/* Gold marks the chosen card or drop target. Mint marks legal alternatives. */
#app #board .piece.hand.raised[aria-pressed="true"] .art,
#app #board .piece.ghost .art,
#app #board .piece:is(.pile,.field).aim .art {
 outline:2.5px solid #ffce58;
 outline-offset:0;
 box-shadow:0 0 0 4px #5a3208,0 2px 11px 2px #ffbf4699;
}
#app #board .piece.hand.raised[aria-pressed="false"] .art,
#app #board .piece:is(.pile,.field).target:not(.aim) .art {
 outline:2.5px solid #4ff1c2;
 outline-offset:0;
 box-shadow:0 0 0 4px #034136,0 2px 10px 2px #34c6a566;
}
#app #board .piece:is(.pile,.field).target:not(.aim) .paper,
#app #board .piece.hand.raised[aria-pressed="false"] .paper {
 background:linear-gradient(160deg,#4ff1c226,transparent 45%,#4ff1c224);
}
#app #board .piece.hand.raised[aria-pressed="true"] .paper,
#app #board .piece:is(.pile,.field).aim .paper {
 background:linear-gradient(150deg,#ffc24836,transparent 60%,#ffc24829);
}

`;
// Seat decoration is read-only. Keep server seat IDs separate from the rotated layout.
shadow.querySelector('style').textContent+="\n/* A fixed portrait fills the original circle. Reserve a separate text line below it. */\n#board .seat>.majlisPhoto{inset:0;border:0;box-sizing:border-box}\n#board .seat:has(.majlisPhoto)>.dial{align-items:center;padding:0;font-size:calc(var(--d)*.51)}\n#board .seat[data-id]>.majlisCaption{\n top:calc(100% + 1px);bottom:auto;margin:0;z-index:5;pointer-events:none;direction:rtl;\n line-height:1.35;font-size:clamp(9px,min(2.72cqw,var(--d)*.194),14px);\n padding:0 .34em;white-space:nowrap;box-sizing:border-box;\n}\n#board .seat[data-id=\"1\"]>.majlisCaption{margin-left:-1.5cqw}\n#board .seat[data-id=\"3\"]>.majlisCaption{margin-left:1.5cqw}\n#board .seat:not([data-rank]):has(.majlisPhoto) .tag{\n top:calc(100% + var(--react-line,18px));bottom:auto;padding-block:0;line-height:1.27\n}\n\n\n#board .seat[data-id=\"0\"]:not([data-rank]):has(.majlisPhoto) .tag{\n top:auto;bottom:calc(100% + 3px);font-size:clamp(9px,2.3cqw,14px);line-height:1.25;padding:0 .36em;border:0\n}\n#board .seat[data-id=\"0\"]:not([data-rank]):has(.majlisPhoto) .vote{bottom:54%;right:-12%}\n#board .seat[data-id=\"2\"]:not([data-rank]):has(.majlisPhoto) .seatMessage{top:calc(100% + var(--react-line,18px) + 1.75em)}\n#board .seat[data-id=\"2\"]:not([data-rank]):has(.majlisPhoto) .seatMessage:after{bottom:auto}\n@container (max-height:680px){\n #board .seat:not([data-rank]):has(.majlisPhoto):is([data-id=\"1\"],[data-id=\"3\"]) .tag{\n  top:auto;bottom:calc(100% + 2px);z-index:5\n }\n #board .seat:not([data-rank]):has(.majlisPhoto).passed:is([data-id=\"1\"],[data-id=\"3\"]) .vote{\n  bottom:51%;right:-13%\n }\n}\n\n";
shadow.querySelector('style').textContent+="\n/* Taj Najd · Khatfa shadow root. Keep the board, seats and HUD independent. */\n#modal, #board #socialShade {\n  background: linear-gradient(#00191185, #001812c9 50%, #0018118c);\n  backdrop-filter: blur(2.5px);\n}\n\n#modal > section,\n#board #social[data-kind]:not([hidden]),\n#board #handPicker,\n#board #mjRankDetail:not([hidden]) {\n  --gold: #f7d698;\n  --dim: #c6e2d4;\n  --tj-foil: linear-gradient(120deg, #98662e, #ffecb1 18%, #a16b2f 34%, #ffde92 60%, #ad7331 80%, #ffdd97 95%);\n  --tj-tint: linear-gradient(#fff3bf, #ffd885 45%, #efb259);\n  --tj-trim: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 16'%3E%3Cpath d='M0 8H46M76 8h24' stroke='%23ecc37b'/%3E%3Cpath fill='%23ecc37b' d='M43 8l5-4 5 4-5 4zM54 8l7-7 7 7-7 7zM69 8l5-4 5 4-5 4z'/%3E%3Cpath fill='%2391402e' d='M57 8l4-4 4 4-4 4z'/%3E%3C/svg%3E\");\n  color: #fff5df;\n  border-color: transparent;\n  background:\n    repeating-linear-gradient(-45deg, #ffffff05 0 1px, transparent 1px 4px) padding-box,\n    repeating-linear-gradient(45deg, #00000005 0 1px, transparent 1px 4px) padding-box,\n    radial-gradient(ellipse at 50% -12%, #226a53, #103f35 49%, #072a25 90%) padding-box,\n    var(--tj-foil) border-box;\n  box-shadow: inset 0 0 0 4px #0c2b21, inset 0 0 0 5px #edc88280,\n    0 22px 45px -8px #000b, 0 2px 0 #633b1a, 0 0 0 2px #291c12;\n}\n\n/* Keep the title and close control in reach while the list of scenes scrolls. */\n#modal > section {\n  display: flex;\n  flex-direction: column;\n  border-width: 2px;\n  overflow: hidden;\n}\n#modal #body {\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  touch-action: pan-y;\n}\n#modal #heading, #social #socialHeading, #board #handPicker h2 {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  color: #fff5df;\n  font-weight: 670;\n  text-shadow: 0 2px #042b22;\n  white-space: nowrap;\n}\n#modal #heading {\n  flex: none;\n  font-size: clamp(16px, 5vw, 20px);\n  padding-inline: 36px;\n}\n#social #socialHeading {\n  flex: 1;\n  min-width: 0;\n  padding-inline-start: 45px;\n}\n#social .sh button { flex: none }\n@container (max-width: 260px) {\n  #social #socialHeading {\n    font-size: 15px;\n    padding-inline-start: min(45px, 9cqw);\n    gap: 0;\n  }\n}\n#board #handPicker h2 {\n  width: 100%;\n  padding-inline: 40px;\n}\n#modal #heading::before, #modal #heading::after,\n#social #socialHeading::before, #social #socialHeading::after,\n#board #handPicker h2::before, #board #handPicker h2::after {\n  content: \"\";\n  flex: 1 1 0;\n  min-width: 0;\n  max-width: 76px;\n  height: 14px;\n  background: var(--tj-trim) center / contain no-repeat;\n  box-shadow: none;\n  transform: none;\n  opacity: .82;\n  pointer-events: none;\n}\n#modal #heading::before, #social #socialHeading::before, #board #handPicker h2::before {\n  transform: scaleX(-1);\n}\n#modal .dismiss, #social .sh button, #board #handPicker .mj-dismiss svg {\n  background: #02191485;\n  border-color: transparent;\n  box-shadow: inset 0 0 0 1px #ebcc8c59;\n  color: var(--gold);\n}\n\n#modal #body :is(button, .line) {\n  border-color: #ebcc8c42;\n  padding-inline: 8px;\n}\n#modal #body button svg { color: var(--gold) }\n#modal #body button svg:last-child { opacity: .75 }\n#modal #body [data-cmd=leave] {\n  color: #ffc6b8;\n  background: #612c2a4f;\n  border: 1px solid #ec938477;\n  border-radius: 14px;\n  margin-top: 6px;\n}\n#modal #body [data-cmd=leave] svg { color: inherit }\n#modal #body button[aria-pressed=true] {\n  color: #ffdf8c;\n  background: #efb2591a;\n  box-shadow: inset 0 0 0 1px #efc074;\n  border-radius: 13px;\n}\n#modal #body .line + p { margin-top: 10px }\n#modal #body p { color: #f3f6e9 }\n\n/* The hand picker has an anchor above it and needs its original hit areas. */\n#board #handPicker::before {\n  background: #185642;\n  border-color: #efcc8b;\n}\n#board #handPicker .mj-mode, #social #shortcuts button {\n  color: #fff5df;\n  border-color: #ebcc8c42;\n  background: linear-gradient(#ffffff0d, #0219144d);\n  box-shadow: inset 0 1px 0 #fff3bf14;\n}\n#board #handPicker .mj-mode { transition: filter .18s }\n#board #handPicker .mj-auto small { color: var(--dim) }\n#board #handPicker .mj-auto[aria-checked=false] i { background: #506e62 }\n#board #mjRankDetail:not([hidden]) {\n  box-shadow: 0 4px 13px #00140fb3, 0 0 0 1px #291c12;\n}\n\n/* Leave keyboard sizing, reaction artwork, scroll regions and disabled states intact. */\n#board #social[data-kind]:not([hidden]) { border-width: 2px }\n#social .chatTabs, #social .history {\n  background: #02191485;\n  box-shadow: inset 0 0 0 1px #ebcc8c38;\n}\n#social .chatTabs button { color: var(--dim) }\n#social form input {\n  background: #02191485;\n  color: #fff5df;\n  border-color: #ebcc8c59;\n}\n#social form input::placeholder { color: var(--dim) }\n#social form input:focus { border-color: var(--gold); outline: none }\n#social .targets { border-color: #ebcc8c42 }\n#social[data-kind=react] .exprGrid button span {\n  color: #fff5df;\n  background: linear-gradient(#205545, #082c24);\n}\n#board #handPicker .mj-mode[aria-pressed=true],\n#social .chatTabs button[aria-pressed=true],\n#social[data-kind=react] .exprGrid button[aria-pressed=true] span,\n#social form button, #social .expressSend {\n  color: #342107;\n  border-color: #fff1bc;\n  background: var(--tj-tint);\n  box-shadow: 0 2px 4px #0003, inset 0 0 0 1px #ffedb9;\n  text-shadow: 0 1px #fff6ac;\n}\n#social form button, #social .expressSend {\n  box-shadow: 0 3px 0 #9a652f, 0 5px 9px #0014107d,\n    inset 0 0 0 1px #fff1bc, inset 0 -2px 0 #ffe29c;\n}\n#modal button:focus-visible, #social button:focus-visible, #board #handPicker button:focus-visible {\n  outline: 2px solid #fff1bc;\n  outline-offset: -3px;\n}\n";
shadow.querySelector('style').textContent+=`
/* A reaction replaces only the portrait. Keep both counters anchored to that circle. */
#app:not(.qad) #board .seat[data-id]:has(>.majlisPhoto)>.dial{
 inset:0;inline-size:100%;block-size:100%;box-sizing:border-box;place-items:start end;
 padding:0;background:none;font-size:clamp(11px,calc(var(--d)*.295),22px)
}
#app:not(.qad) #board .seat.on-turn:not(.passed):has(>.majlisPhoto)>.dial[data-count]:after{
 top:auto;bottom:11%;height:max-content
}
#app:not(.qad) #board .seat[data-id]:has(>.majlisPhoto)>.dial>span{
 display:grid;place-items:center;min-width:1.45em;height:1.45em;padding-inline:.12em;
 border-radius:1em;background:#26190f;color:var(--tint);box-shadow:0 0 0 1.5px var(--tint);
 transform:translate(12%,-12%);font-variant-numeric:tabular-nums
}
#app:not(.qad) #board .seat[data-id]>.majlisCaption{
 top:auto;bottom:0;margin:0;max-width:21cqw;line-height:1.25
}
#app:not(.qad) #board .seat[data-id][data-rank]:not(.mj-sideways):has(>.majlisPhoto) .mj-rank{display:block}
#app:not(.qad) #board .seat[data-id]:not([data-rank]):has(>.majlisPhoto) .tag{top:calc(100% + 3px);bottom:auto}
`;
const MajlisRanks=(()=>{
 let match=null, openSeat=null,hideTimer;
 const panel=document.createElement('div');
 panel.id='mjRankDetail';panel.hidden=true;panel.dir='rtl';panel.setAttribute('role','status');
 panel.append(document.createElement('strong'),document.createElement('span'));board.append(panel);
 const tiles=Array.from({length:4},(_,i)=>{
  const el=seatNode(i),tag=el.querySelector('.tag'),plate=document.createElement('div');
  const button=document.createElement('button'),meter=document.createElement('div'),crown=document.createElement('div');
  plate.className='mj-card';button.className='mj-rank';button.type='button';
  button.dataset.cmd='majlisRank';button.dataset.index=i;button.setAttribute('aria-controls',panel.id);
  meter.className='mj-meter';meter.setAttribute('aria-hidden','true');
  crown.className='mj-crown';crown.setAttribute('aria-hidden','true');
  crown.innerHTML='<svg viewBox="0 0 40 25" width="100%" height="100%" fill="#ffc951" stroke="#35200c" stroke-width="1.6" stroke-linejoin="round"><path d="M5 18 2 5l10 6 8-10 8 10 10-6-3 13z"/><path d="M5 19h30v4H5z" fill="#fff0aa"/><path d="m20 7 3 5-3 4-3-4z" fill="#291811" stroke="none"/></svg>';
  tag.before(plate);plate.append(button,meter,tag);el.append(crown);
  return {el,plate,button,meter,points:null};
 });
 function close(){
  clearTimeout(hideTimer);openSeat=null;panel.hidden=true;
 }
 function reset(){close();if(match&&!match.online)tiles.forEach(t=>t.last=null);match=null}
 function detail(i){
  const t=tiles[i];if(!t||t.points===null||t.el.hidden)return;
  close();openSeat=i;
  const {cur,next,remainText}=rankProgressInfo(t.points);
  panel.firstElementChild.textContent=cur.name+'  ·  '+t.points.toLocaleString('en-US')+' نقطة تنافسية';
  panel.lastElementChild.textContent=next?remainText:'أعلى رتبة في مجابيد';
  panel.hidden=false;hideTimer=setTimeout(close,2850);
 }
 function paint(i,points){
  const t=tiles[i],{el,button,meter}=t;
  if(t.points===points)return;
  if(openSeat===i)close();t.points=points;
  if(points===null){
   delete el.dataset.rank;el.classList.remove('mj-chief','mj-long','mj-light');
   button.textContent='';button.removeAttribute('aria-label');return;
  }
  const {cur,next,pct}=rankProgressInfo(points);
  el.dataset.rank=cur.name;el.style.setProperty('--mj-tone',cur.color);
  el.classList.toggle('mj-chief',!next);
  el.classList.toggle('mj-long',cur.name.length>=9);
  el.classList.toggle('mj-light',cur.name==='نابغة');
  button.textContent=cur.name;button.setAttribute('aria-label',cur.name+'، '+points+' نقطة تنافسية');
  meter.style.setProperty('--mj-fill',pct+'%');
 }
 // A transport reconnect can change state.key during the same server round.
 // Keep only the four visible identities across a temporary table unmount.
 function scope(){
  return state.online?JSON.stringify([ONL.room,ONL.you,state.member,ONL.sessionMatch||state.key]):state.key;
 }
 function read(uid){
  const owner=match,prior=owner.ranks.get(uid);
  if(typeof prior==='number')return prior;
  if(prior&&(prior.tries>=2||Date.now()<prior.after))return null;
  const attempt={tries:(prior?.tries||0)+1,after:Infinity};
  owner.ranks.set(uid,attempt);
  const current=()=>owner===match&&state&&state.key===owner.key&&
   uiPlayerPanelsAccount()===owner.account&&scope()===owner.scope;
  // Deduplicate pending reads. Retry a transient failure on a later render
  // only once, respecting uiCostDoc's 60-second cache for resolved snapshots.
  Promise.resolve().then(()=>current()?uiCostDoc('players/'+uid):null).then(doc=>{
   if(!current())return;
   if(doc?.metadata?.fromCache||doc?.metadata?.hasPendingWrites){
    attempt.after=Date.now()+60000;return;
   }
   if(!doc?.exists)return;
   const rank=uiPlayerPanelRank(doc.data()?.rank);
   if(rank===null)return;
   owner.ranks.set(uid,rank);refresh();
  },error=>{
   if(current()&&error?.code!=='permission-denied')attempt.after=Date.now()+3000;
  });
  return null;
 }
 function identity(p,i,last){
  const {online,member,v}=state,self=member&&i===0,account=match.account;
  if(p.id==null||!online&&!self)return null;
  if(online&&(String(p.id).startsWith('bot-')||Array.isArray(v.humans)&&!v.humans.includes(p.id)))return null;
  const raw=online?v.uids?.[p.id]:account,uid=uiPlayerPanelUid(raw);
  if(raw!=null&&!uid||self&&account&&uid&&uid!==account)return null;
  const cup=online&&ONL.cup;
  const entry=cup?.rankedProtocol===1&&cup.room===ONL.room&&Array.isArray(cup.players)
   ?cup.players.find(r=>r.pid===p.id):null;
  const verified=uid||(self?account:null),entryUid=uiPlayerPanelUid(entry?.uid);
  const id=verified||entryUid;
  // A missing UID may reuse a confirmed seat only while its PID and name
  // still agree. An explicit new identity always invalidates the old rank.
  const same=last&&last.scope===match.scope&&last.account===account&&last.pid===p.id&&
   (id?last.uid===id:last.name===p.name);
  if(!self&&!Array.isArray(v.humans))return same?last:null;
  let points=null;
  if(self&&account){
   const receipt=typeof UI_WALLET==='undefined'?null:UI_WALLET.lastSnapshot;
   points=(receipt?.uid===account?uiPlayerPanelRank(receipt.rank):null)??uiPlayerPanelsSelfRank(account);
  }
  if(points===null&&entry&&(!entry.uid||entryUid&&(!verified||verified===entryUid))){
   points=uiPlayerPanelRank(entry.rank);
  }
  if(points===null&&same)points=last.points;
  if(points===null&&!self&&account&&uid&&uid!==account)points=read(uid);
  return {scope:match.scope,account,pid:p.id,uid:id||(same?last.uid:null),name:p.name,points};
 }
 function update(){
  if(!state||typeof uiPlayerPanelsAccount!=='function'||typeof rankProgressInfo!=='function')return false;
  const account=uiPlayerPanelsAccount(),round=scope();
  if(!match||match.key!==state.key||match.account!==account||match.scope!==round){
   close();match={key:state.key,account,scope:round,online:state.online,ranks:new Map()};
  }
  let changed=false;
  state.players.forEach((p,i)=>{
   const tile=tiles[i],last=tile.last,next=identity(p,i,last),points=next?.points??null;
   if(openSeat===i&&(!next||next.pid!==last?.pid||next.uid!==last?.uid||next.name!==last?.name))close();
   tile.last=next;
   globalThis.MjFame?.mark(tile.el,next?.uid,'mjSeatFame');
   if(tile.points!==points){paint(i,points);changed=true}
  });
  return changed;
 }
 function refresh(){
  if(!update())return;
  if(layout&&!qadeemak.on())fit(layout);
  if(!$('#allCards').hidden&&seatNode(2).querySelector('.seatMessage'))schedule();
 }
 function fit(L,map){
  // Measure clearance from the actual first field row and the side stacks.
  if(map){
   L.mjTop=L.H;
   for(const p of map.values())if(p.k==='field'&&Math.abs(p.x-L.cx)<L.W*.12+p.w*.5)
    L.mjTop=Math.min(L.mjTop,p.y-p.w*.71-4);
  }
  const upper=tiles[2];
  const compact=upper.points!==null&&L.H<540;
  upper.el.classList.toggle('mj-sideways',compact);
  upper.el.style.left=(L.cx-(compact?L.W*.128:0))+'px';
  const tops=tiles.map(({el,plate,points},i)=>{
   const y=L.place[i][1];
   if(points===null||el.hidden)return y;
   const limit=i===0?L.H-4:i===2?L.mjTop:L.pile[i][1]-L.pW*.76-4;
   const below=plate.offsetTop+plate.offsetHeight-L.d/2;
   if(i===2&&compact)return Math.min(y,limit-Math.max(L.d*.5,below));
   return Math.min(y,limit-below);
  });
  // The actual score spans two rows in singles. Account for the top safe inset
  // after ranks have adjusted the seat, in board coordinates.
  const bounds=board.getBoundingClientRect(),scoreRect=$('#score').getBoundingClientRect();
  if(scoreRect.height&&bounds.width&&L.W<L.H){
   const bottom=(scoreRect.bottom-bounds.top)*L.W/bounds.width;
   tops[2]=Math.max(tops[2],bottom+L.d*.5+Math.min(10,L.d*.19));
  }
  tiles.forEach(({el},i)=>{if(!el.hidden)el.style.top=tops[i]+'px'});
 }
 return {update,refresh,detail,fit,reset,close,opened:()=>!panel.hidden};
})();
function setSeats(L){
 const {d,place,cx,noteY}=L,v=state.v;
 board.style.setProperty('--d',d+'px');
 const onTurn=!state.bid&&state.phase==='turn';
 const active=state.final||state.w?.transit||!state.bid&&!onTurn?-1:state.bid?.holder??state.turn;
 const timed=active>=0&&state.players[active]?.id!=null&&(state.bid||state.deadline);
 if(timed){
  const owner=seatNode(active);
  if(seatClock.parentNode!==owner)owner.append(seatClock);
  if(onTurn&&active!==0)seatClock.dataset.count=state.players[active].hand.length;
  else delete seatClock.dataset.count;
  seatClock.setAttribute('aria-label',(state.bid?'وقت المزايدة · ':'وقت الدور · ')+state.players[active].name);
 }else seatClock.remove();

 state.players.forEach((p,i)=>{
  const el=seatNode(i),[x,y]=place[i];el.hidden=p.id==null;if(el.hidden)return;
  Object.assign(el.style,at(x,y));
  const currentTurn=onTurn&&i===active,me=i===0&&state.member;
  el.classList.toggle('active',i===active);el.classList.toggle('on-turn',currentTurn);paintVote(el,p,i);
  const tag=el.querySelector('.tag span');
  if(qadeemak.on())qadeemak.identity(el,tag,p,i);
  else{
   const name=me?'أنت':p.name||'لاعب';
   if(tag.textContent!==name)tag.textContent=name;
   if(p.auto)tag.parentNode.dataset.status='تلقائي';
   else delete tag.parentNode.dataset.status;
  }
  if(currentTurn)el.querySelector('.avatar').setAttribute('aria-label','دور '+p.name+(p.auto?'، تلقائي':''));
  if(i){
   const back=el.firstElementChild,n=p.hand.length;
   if(back.childElementCount!==n)back.innerHTML=Array.from({length:n},(_,j)=>'<i class="back" style="transform:translate(-50%,-115%) rotate('+((j-(n-1)/2)*Math.min(10,72/n))+'deg)"></i>').join('');
   el.querySelector('b').textContent=n;
  }
 });
 MajlisRanks.update();
 avatars();
 const team=!state.duel&&v.mode==='team';
 showScores(team,!!v.hideScore);
 // The live last round starts when the deck runs out. The result replay is separate.
 const closing=!state.final&&(state.phase==='turn'||state.phase==='waqf')&&
  (state.left===0||(state.left==null&&state.w?.endgame===true));
 lastRound.hidden=!closing;
 stock.setAttribute('aria-hidden',String(closing));
 stock.querySelector('b').textContent=state.left;stock.classList.toggle('empty',!state.left);
 Object.assign(note.style,at(cx,noteY));
 const tag=$('#gameType'),kind=tableKind(state);
 tag.dataset.kind=kind;
 tag.innerHTML='<span>'+(qadeemak.on()&&kind==='friendly'?'طاولة ودية':tableTitles[kind])+'<small dir="ltr">'+(state.duel?'1 × 1':team?'2 × 2':'فردي')+'</small></span>';
 const sound=$('[data-cmd=sound]');sound.innerHTML=icon(muted?'mute':'sound');sound.setAttribute('aria-pressed',String(!muted));sound.setAttribute('aria-label',muted?'تشغيل الصوت':'كتم الصوت');
 rail();if(modal==='details')showSheet(modal);
}
paths.headphonesOff='M3 15v-3q0-2.4 1-4.3M7.2 4.5A9 9 0 0 1 21 12v4M3 12h4v8H5a2 2 0 0 1-2-2ZM21 12h-4v2M17 18v2h2M2 2l20 20';
function tableVoice(){
 if(!state?.online||!state.member||state.final||tableKind(state)!=='friendly')return null;
 const bar=byId('mjFriendlyVoice');
 return bar?.dataset.game==='majabeed'&&bar.dataset.inline==='true'&&
  bar.dataset.enabled==='true'?bar:null;
}
// Speaker gestures live on the stable shadow root. The two tool rows can be
// replaced while speaking, so keep the slider and the gesture state outside them.
const TableVolume=(()=>{
 const panel=document.createElement('section');
 panel.id='tableVolume';panel.hidden=true;panel.dir='rtl';
 panel.setAttribute('role','group');panel.setAttribute('aria-labelledby','tableVolumeTitle');
 panel.innerHTML='<div class="volumeRow"><label id="tableVolumeTitle" for="tableVolumeRange">صوت اللاعبين</label>'+
  '<output for="tableVolumeRange" dir="ltr"></output><button type="button" aria-label="إغلاق مستوى الصوت">'+icon('close')+'</button></div>'+
  '<input id="tableVolumeRange" aria-label="مستوى صوت اللاعبين" dir="ltr" type="range" min="0" max="100" step="1">'+
  '<small hidden>السماعة مكتومة. اضغط عليها للتشغيل.</small>';
 board.append(panel);
 const slider=panel.querySelector('input'),value=panel.querySelector('output'),hint=panel.querySelector('small');
 const css=document.createElement('style');
 css.textContent=[
  '#board [data-cmd=listen]{touch-action:none;-webkit-touch-callout:none;user-select:none}',
  '#tableVolume[hidden],#tableVolume small[hidden]{display:none!important}',
  '#tableVolume{position:absolute;z-index:88;left:max(2.4cqw,env(safe-area-inset-left));width:min(68cqw,285px);padding:4px 13px 5px;box-sizing:border-box;',
  'color:#fff0cd;background:linear-gradient(140deg,#163d33,#0c241f 84%);border:1px solid #dfbe7b;box-shadow:0 5px 22px #100c09a8,inset 0 1px #fff2;border-radius:18px;pointer-events:auto}',
  '#tableVolume .volumeRow{display:flex;align-items:center;gap:9px;font-size:clamp(13px,3.65cqw,17px);font-weight:800;line-height:1.3}',
  '#tableVolume output{margin-inline-start:auto;color:#96efd0;font-weight:800;font-variant-numeric:tabular-nums}',
  '#tableVolume button{display:grid;place-items:center;width:40px;height:40px;margin-inline-end:-8px;color:#ffdfac;padding:9px;background:none;border:0}',
  '#tableVolume button svg{width:19px;height:19px}',
  '#tableVolume input{display:block;width:100%;height:39px;box-sizing:border-box;touch-action:none;margin:-3px 0 0;appearance:none;-webkit-appearance:none;cursor:pointer;background:none;border:0;padding:0;box-shadow:none}',
  '#tableVolume input::-webkit-slider-runnable-track{height:6px;background:linear-gradient(to right,#79dfb7 var(--level),#57736b var(--level));border-radius:8px}',
  '#tableVolume input::-webkit-slider-thumb{appearance:none;-webkit-appearance:none;width:22px;height:22px;margin-top:-8px;border-radius:50%;background:linear-gradient(#fff3ca,#eab665);border:2px solid #fff1cd;box-shadow:0 1px 6px #0009}',
  '#tableVolume small{display:block;color:#f9deaf;font-size:clamp(11px,3cqw,14px);line-height:1.45;text-align:center;padding-bottom:5px}',
  '#tableVolume :focus-visible{outline:2px solid #edcf93;outline-offset:1px;border-radius:9px}'
 ].join('');
 shadow.append(css);
 const trigger=()=>$('[data-cmd=listen]');
 let press=null,session=null,hideTimer=0,dragging=false,skip=null;
 function read(){
  if(!state||!tableVoice()||modal||document.hidden||socialUI.opened())return null;
  const c=window.MajabeedFriendlyVoice?.getController(),s=c?.snapshot();
  if(!s?.modern||!s.enabled||s.context?.game!=='majabeed'||!s.accepted||s.phase!=='joined'||s.context.accountId!==FB.user?.uid)return null;
  return {c,epoch:s.epoch,room:s.context.roomId,uid:s.context.accountId,sid:s.sessionId,s};
 }
 const same=(a,b)=>!!a&&!!b&&a.c===b.c&&a.epoch===b.epoch&&a.room===b.room&&a.uid===b.uid&&a.sid===b.sid;
 function close(focus=false){
  clearTimeout(hideTimer);session=null;dragging=false;panel.hidden=true;
  const t=trigger();t?.setAttribute('aria-expanded','false');
  if(focus)t?.focus({preventScroll:true});
 }
 function delay(){
  clearTimeout(hideTimer);
  if(!dragging)hideTimer=setTimeout(()=>close(),5500);
 }
 function paint(n,muted){
  slider.value=String(n);value.textContent=n+'%';
  slider.style.setProperty('--level',n+'%');slider.setAttribute('aria-valuetext',n+'%');
  hint.hidden=!muted;
  panel.style.bottom=(board.clientHeight-$('#rail').offsetTop+8)+'px';
 }
 function sync(){
  if(!session)return;
  const live=read();
  if(!same(session,live)){close();return}
  if(!dragging)paint(live.s.prefs.volume,!live.s.playback);
  trigger()?.setAttribute('aria-expanded','true');
 }
 function show(live,keyboard=false){
  HandPicker.close();MajlisRanks.close();
  session=live;panel.hidden=false;
  paint(live.s.prefs.volume,!live.s.playback);
  trigger()?.setAttribute('aria-expanded','true');
  if(keyboard)slider.focus({preventScroll:true});
  delay();
 }
 function consume(p){
  skip={until:performance.now()+850,id:p.id};
 }
 function cancel(){
  if(press){clearTimeout(press.timer);consume(press);press=null;}
 }
 function reset(){cancel();close()}
 shadow.addEventListener('pointerdown',e=>{
  const btn=e.target.closest?.('[data-cmd=listen]');
  skip=null;
  if(!panel.hidden&&!panel.contains(e.target))close();
  if(press){cancel();return}
  if(!btn||btn.disabled||e.button!==0||!e.isPrimary)return;
  const live=read();if(!live)return;
  const p=press={id:e.pointerId,x:e.clientX,y:e.clientY,live,held:false};
  p.timer=setTimeout(()=>{
   const now=read();
   if(press!==p)return;
   if(!same(p.live,now)||!trigger()||trigger().disabled){cancel();return}
   p.held=true;show(now);
  },480);
 },true);
 window.addEventListener('pointermove',e=>{
  if(press&&press.id===e.pointerId&&!press.held&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>12)cancel();
 },{capture:true,passive:true});
 function end(e){
  if(press?.id===e.pointerId){
   if(press.held||e.type==='pointercancel'||!same(press.live,read()))consume(press);
   clearTimeout(press.timer);press=null;
  }
  if(dragging){dragging=false;delay()}
 }
 for(const k of ['pointerup','pointercancel'])window.addEventListener(k,end,true);
 shadow.addEventListener('contextmenu',e=>{
  if(e.target.closest?.('[data-cmd=listen]'))e.preventDefault();
 },true);
 shadow.addEventListener('click',e=>{
  if(e.target.closest?.('[data-cmd=listen]')&&skip&&performance.now()<skip.until&&
     (e.detail>0||e.pointerId===skip.id)){skip=null;e.preventDefault();e.stopImmediatePropagation()}
 },true);
 shadow.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopImmediatePropagation();close(true);return}
  if(e.target===trigger()&&['ArrowUp','ArrowDown','ContextMenu'].includes(e.key)){
   const live=read();if(live){e.preventDefault();show(live,true)}
  }
 },true);
 slider.addEventListener('pointerdown',()=>{dragging=true;clearTimeout(hideTimer)});
 slider.addEventListener('input',()=>{
  const live=read();if(!same(session,live)){close();return}
  const n=Number(slider.value);
  paint(n,!live.s.playback);
  if(n!==live.s.prefs.volume)live.c.setPreference('volume',n);
  delay();
 });
 panel.querySelector('button').addEventListener('click',()=>close(true));
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
 return {reset,sync,close,opened:()=>!panel.hidden};
})();

function rail(){
 const glyph=pic=>pic==='chatOff'?icon(pic).replace('</svg>','<path stroke="#241b16" stroke-width="4.4" d="M2 2l20 20"/><path stroke="#ffab89" stroke-width="2.4" d="M2 2l20 20"/></svg>'):icon(pic);
 const tool=(id,pic,text,on=false,extra='')=>'<button class="soc'+(on?' on':'')+'" data-cmd="'+id+'" '+extra+'>'+glyph(pic)+text+'</button>';
 const member=state.online&&state.member,kind=tableKind(state);
 const chat=member&&byId('oChatWrap').style.display!=='none';
 const blocked=member&&(kind==='ranked'||(chat&&(kind==='cup'||kind==='face')));
 const chatItem=blocked?tool('chat','chatOff','الشات',false,'disabled aria-label="الشات محجوب في '+tableTitles[kind]+'"'):
  chat?tool('chat','chat','الشات',socialUI.opened('chat')):'';
 const reactions=member&&!byId('oReactBtn').disabled,voice=tableVoice();
 const mic=voice?.querySelector('[data-voice=mic]'),live=voice?.dataset.live==='true';
 const resume=member&&state.v.canResumeControl&&byId('uiResumeControl');
 const right=resume?tool('resume','play','استعادة التحكم'):chatItem+(reactions?tool('react','sparkle','تفاعل'):'');
 const speaker=voice?.querySelector('[data-voice=sound]');
 const listening=speaker?.getAttribute('aria-pressed')==='true';
 const joining=voice&&['connecting','reconnecting'].includes(voice.dataset.phase);
 const joined=voice?.dataset.phase==='joined';
 const listenText=joining?'يتصل…':!joined?'استماع':listening?'السماعة':'مكتومة';
 const voiceAttrs=(id,on,label,disabled)=>'data-voice="'+id+'" aria-pressed="'+on+'" aria-label="'+label+'"'+(disabled?' disabled':'');
 const left=mic&&speaker?
  tool('listen',listening||!joined?'group':'headphonesOff',listenText,listening,
   voiceAttrs('sound',listening,joining?'جارٍ الاتصال بالصوت':!joined?'تفعيل الاستماع':listening?'كتم صوت اللاعبين':'تشغيل صوت اللاعبين',speaker.disabled)+
   (joined&&voice.dataset.listen==='true'?' aria-controls="tableVolume" aria-expanded="false" aria-description="اضغط مطولًا لتعديل مستوى صوت اللاعبين"':''))+
  tool('mic',live?'mic':'off',live?'مفتوح':'مكتوم',live,
   voiceAttrs('mic',live,live?'كتم المايك':'فتح المايك',mic.disabled)):
  tool('scenes','scenes','الخلفية');
 const next=(right||tool('details','info',!state.member?'التفاصيل':'النتيجة'))+'|'+left;
 if(next!==lastRail){const nodes=$$('.tools');[nodes[0].innerHTML,nodes[1].innerHTML]=next.split('|');lastRail=next;socialUI.badge()}
 TableVolume.sync();
}
// A room may advertise the creator's verified illustration. It is only borrowed
// for this visit. Neither the gallery nor the local gift receives an entitlement.
let roomLook=null;
function visitLook(){
 const shared=state?.online&&state.v?.isFriendlySession===true&&ONL.active&&
  !!ONL.room&&!ONL.cup&&!ONL.league&&!ONL.tournament&&!ONL.competitiveMatchId&&
  window.KhatfaScenes.byKey?.(ONL.sessionScene);
 if(!shared){roomLook=null;return null}
 const key=JSON.stringify([FB.user?.uid,ONL.room,ONL.generation]);
 if(roomLook?.key!==key)roomLook={key,follow:null};
 roomLook.item=shared;
 return roomLook;
}
function following(look){
 const gallery=window.KhatfaScenes;
 return !!look&&!gallery.qadeemak?.()&&(look.follow??(gallery.current()===gallery.freeId));
}
function accountSurface(){
 const vintage=!!window.KhatfaScenes.qadeemak?.();
 if(!vintage&&qadeemak.on())qadeemak.clear();
 app.classList.toggle('qad',vintage);
 const look=visitLook(),prior=scene;
 scene=vintage?0:following(look)?look.item.id:window.KhatfaScenes.current();if(app.dataset.scene!==String(scene))app.dataset.scene=scene;
 if(modal==='scenes'&&(prior!==scene||($('#body').querySelector('[data-cmd=followScene]')?.dataset.shared||'')!==(look&&!vintage?look.item.key:'')||$('#body').querySelectorAll('[data-scene]').length!==scenes.filter((_,i)=>window.KhatfaScenes.access(i+1)).length+Number(!!window.KhatfaScenes.gift&&window.KhatfaScenes.access(0))))showSheet('scenes');
}
const menuItem=(cmd,label,k)=>'<button data-cmd="'+cmd+'">'+icon(k)+'<span>'+label+'</span>'+icon('next')+'</button>';
shadow.querySelector('style').textContent+=(window.MajabeedTicket?.detailStyle||'')+`
:host([data-sheet]){z-index:49!important}
#modal section:has(.mjStats){overscroll-behavior:contain;max-height:94cqh;width:min(92%,360px)}
#modal #body .mjStats~p{font-size:13px;line-height:1.5;color:#c9e1d7;text-align:start;font-weight:500;margin:6px 0 0}
#modal section:has(.mjStats) h2{margin-bottom:8px}
/* Keep all five rows visible on phones. The grid can still scroll for large fonts and short windows. */
#board #social[data-kind=react]:not([hidden]){max-height:95cqh;width:min(96%,470px)}
#board #social[data-kind=react] .exprGrid{gap:3px 4px;flex:0 1 auto;grid-template-rows:repeat(5,auto)}
#board #social[data-kind=react] .exprGrid button{padding:1px 0;min-height:46px}
#board #social[data-kind=react] .exprGrid button .expr{width:min(8cqh,88%)}
#board #social[data-kind=react] .targets{align-items:stretch;min-height:79px;padding:4px 0;margin:6px 0}
#board #social[data-kind=react] .targets [data-seat]{
 display:flex;flex-direction:column;align-items:center;justify-content:center;
 min-height:76px;padding:5px 3px;gap:4px;border-radius:14px
}
#board #social[data-kind=react] .targets bdi,#board #social[data-kind=react] .destination small{
 white-space:normal;overflow-wrap:anywhere;max-width:100%;font-size:12px;line-height:1.3
}
#board #social[data-kind=react] .targets bdi{text-align:center}
#board #social[data-kind=react] .destination small{line-height:1.45}
#board #social[data-kind=react] .destination>span{white-space:normal;overflow:visible}
#board #social[data-kind=react] .sendRow{min-height:66px}
@media(max-height:660px){
 #modal section:has(.mjStats){padding:13px 16px}
 #modal section:has(.mjStats) #heading{margin-bottom:5px}
 #modal .mjStats .mjGroup{margin-top:5px}
 #modal .mjStats .mjPoint{min-height:29px;padding:3px 7px}
 #modal .mjStats .mjMore{padding-top:6px;margin-top:4px;gap:2px 12px}
 #modal .mjStats .mjFacts{padding:5px 0}
 #board #social[data-kind=react] .exprGrid button .expr{width:7cqh}
 #board #social[data-kind=react] .exprGrid button span{font-size:10px;line-height:1.45;padding:1px 2px;min-width:0;box-sizing:border-box}
 #board #social[data-kind=react] .targets [data-seat]{padding:3px 1px;min-height:68px;gap:1px}
 #board #social[data-kind=react] .targets{min-height:71px}
 #board #social[data-kind=react] .sendRow{min-height:54px}
}
@media(max-width:350px){
 #board #social[data-kind=react]:not([hidden]){padding-inline:2cqw}
 #board #social[data-kind=react] .exprGrid{column-gap:2px;padding-inline:2px}
}
`;
function strikeOffered(s){
 return s.member&&!s.final&&(!s.online||s.v.khatfa?.version===1&&s.v.khatfa.price===100);
}
function showSheet(kind){
 const changed=kind!==modal;
 modal=kind;$('#modal').hidden=false;host.toggleAttribute('data-sheet',true);
 $('#heading').textContent=({menu:'قائمة اللعب',scenes:'خلفيات الجلسة',details:'تفاصيل المباراة'})[kind];
 let content='';
 if(kind==='menu'){
  content=menuItem('details','تفاصيل المباراة','cards')+menuItem('scenes','الخلفية','scenes')+menuItem('sound',muted?'تشغيل الصوت':'كتم الصوت',muted?'mute':'sound')+menuItem('leave','الخروج','close');
 }else if(kind==='scenes'){
  const gift=window.KhatfaScenes.gift;
  const look=visitLook(),follows=following(look);
  const shared=look&&!window.KhatfaScenes.qadeemak?.()?'<button data-cmd="followScene" data-shared="'+look.item.key+'" aria-pressed="'+follows+'"><i class="thumb" style="background-image:var(--s'+look.item.id+')"></i><span>خلفية المنشئ · '+look.item.name+'</span>'+(follows?icon('check'):'')+'</button>':'';
  const personal=gift&&window.KhatfaScenes.access(0)?'<button data-cmd="pick" data-scene="0" aria-pressed="'+(scene===0)+'"><i class="thumb" style="background-image:url(qadeemak/preview.webp)"></i><span>قديمك نديمك</span>'+(scene===0?icon('check'):'')+'</button>':'';
  content=shared+personal+scenes.map((name,i)=>!window.KhatfaScenes.access(i+1)?'':'<button data-cmd="pick" data-scene="'+(i+1)+'" aria-pressed="'+(!follows&&scene===i+1)+'"><i class="thumb" style="background-image:var(--'+('s'+(i+1))+')"></i><span>'+name+'</span>'+(!follows&&scene===i+1?icon('check'):'')+'</button>').join('');
 }else{
  const v=state.v;
  if(window.MajabeedTicket?.details){
   const players=state.players.map((p,i)=>({
    id:p.id,name:p.name,points:p.hasScore?p.points:null,mine:i===0&&state.member,team:i%2
   })).filter(p=>p.id!=null);
   content=window.MajabeedTicket.details({players,title:state.online&&ONL.tournament&&!ONL.cup?'بطولة مجابيد':tableTitles[tableKind(state)],
    team:v.mode==='team',duel:state.duel,online:state.online,view:v,hidden:!state.scoresVisible,
    watchers:state.online?ONL.spectators??0:null});
  }else{
   content=state.players.map((p,i)=>p.id==null?'':'<div class="line"><span>'+html(p.name)+(i===2&&!state.duel&&v.mode==='team'&&state.member?' · شريكك':'')+'</span><b>'+(!state.scoresVisible||!p.hasScore?'مخفي':Number(p.points)+' نقطة')+'</b></div>').join('');
   if(v.tierGoal)content+='<div class="line">هدف المباراة <b>'+Number(v.tierGoal)+'</b></div>';
   if(state.online)content+='<div class="line">المشاهدون <b>'+Number(ONL.spectators||0)+'</b></div>';
  }
  if(strikeOffered(state))content+=state.online
    ?'<p>ضربة الورقة اختيارية. تُخصم 100 ذهب عند قبول الورقة فقط.</p>'
    :'<p>ضربة الورقة مجانية في التدريب.</p>';
  if(state.member&&!state.final){
   if(v.isFriendlySession===true&&v.friendlyBidPassEnabled===false&&!state.duel)content+='<p>زايد بلمس الورقة أو سحبها.</p>';
   else if(passTable(state)&&(v.mode==='team'||state.group||!state.online))content+='<p>زايد بلمس الورقة أو سحبها. اختيار الثلاثة «يروح» يحسم الأكلة، وكل مزايدة تصفّر العلامات.</p>';
  }
 }
 const body=$('#body');
 if(changed||kind!=='details'||body._details!==content){
  body.innerHTML=content;
  body._details=kind==='details'?content:null;
  if(changed)body.parentElement.scrollTop=0;
 }
}
function closeSheet(){modal='';$('#modal').hidden=true;host.removeAttribute('data-sheet')}
function status(){
 qadeemak.status();
 const b=state.bid,ready=state.actions.some(a=>a.card!=null)&&!pending&&!expired;
 const play=$('[data-cmd=strike]');
 const paid=state.online,available=strikeOffered(state);
 const checking=paid&&window.uiWalletUnverified?.(),poor=paid&&(checking||ST.n('gold')<100);
 $('#strikeDock').hidden=!available;
 $('.strikeBalance').textContent=paid?(checking?'جارٍ التحقق':armed?'الورقة التالية':poor?'رصيد غير كافٍ':'100 ذهب للضربة'):'تدريب مجاني';
 if(!available||poor)armed=false;
 play.disabled=!ready||!available||poor;play.setAttribute('aria-pressed',String(armed));play.setAttribute('aria-label',armed?'إلغاء الضربة':paid?'تجهيز ضربة واحدة مقابل 100 ذهب':'ضربة تدريب مجانية');
 play.querySelector('strong').textContent=armed?'إلغاء':'ضربة';board.classList.toggle('strikeReady',armed);
 const btn=(cmd,s)=>'<button data-cmd="'+cmd+'">'+s+'</button>';
 const who=i=>'<b class="who">'+html(names[i]||'لاعب')+'</b>';
 let msg='';
 if(state.final)msg='ختام الجولة';
 else if(state.member&&state.online&&!allowed(state)){
  msg=state.players[0].auto?'تحكم تلقائي':'بانتظار العودة';
  if(state.players[0].auto&&b&&state.group){
   if(b.passed.includes(0))msg='تجاوز تلقائي';
   msg+='<span class="tally" aria-label="عدد التجاوزات" dir="ltr">'+b.passed.length+' / 3</span>';
  }
 }
 else if(expired)msg=b?'بانتظار الحسم':'انتهى الوقت';
 else if(pending?.checking)msg='<span role="status">نتحقّق من الحركة…</span>';
 else if(gesture?.dropHint)msg=gesture.dropHint;
 else if(b){
  const n=b.passed.length;
  const rank='<bdi class="bid-rank">'+label(b.rank)+'</bdi>';
  if(state.group){
   msg=rank+'<span class="votes"><span class="tally" aria-label="عدد التجاوزات" dir="ltr">'+n+' / 3</span><span class="progress" aria-hidden="true">'+[1,2,3].map(a=>'<i class="'+(a<=n?'on':'')+'"></i>').join('')+'</span></span>';
   if(state.canVote&&!pending)msg+=btn('vote','يروح');
   else if(pending?.vote)msg+='<span role="status">…</span>';
   else if(b.passed.includes(0)&&state.member)msg+='تجاوزت';
   else if(!state.member)msg+='تجاوزات';
   else if(b.holder===0)msg+='الأكلة معك';
  }else if(!state.w.transit)msg=rank+'المزايدة'+who(b.holder);
 }else if(selected!=null){
  const can=state.actions.some(a=>a.card===selected&&a.type==='throw');
  msg=can?(qadeemak.on()?'':btn('throw','ارمِ الورقة')):'اختر الأكلة';
  msg+=btn('cancel','إلغاء');
 }else if(armed)msg=paid?'الضربة جاهزة · 100 ذهب عند القبول':'الضربة جاهزة · تدريب مجاني';
 else if(state.ownTurn&&state.v.canPass)msg=btn('pass','مرّر الدور');
 else if(state.ownTurn&&!qadeemak.on())msg='اختر ورقة';
 const content=msg?'<div class="bubble">'+msg+'</div>':'';
 if(note.dataset.layout!==content){note.dataset.layout=content;note.innerHTML=content}
 tick();
}
function tick(){
 if(!state)return;
 const el=$('.dial');if(!el)return;
 const max=state.bid?5:state.online===false?TURN_SECONDS:10,left=Math.max(0,Math.min(max*1000,remaining(state)||0)),sec=Math.ceil(left/1000);
 if(el.hidden!==!sec)el.hidden=!sec;
 const sweep=360*left/(max*1000)+'deg';
 if(el.style.getPropertyValue('--seconds')!==sweep)el.style.setProperty('--seconds',sweep);el.classList.toggle('low',left<=2000);
 const digits=sec?String(sec):'…';
 if(el.firstChild.textContent!==digits)el.firstChild.textContent=digits;
 const key=state.ticket+'/'+sec;
 if(sec>0&&sec<=(state.bid?3:5)&&key!==lastTick){
  lastTick=key;
  if(!muted&&!document.hidden&&state.member&&(state.bid?!state.bid.passed.includes(0):state.ownTurn))SFX.turnWarning();
 }
 if(!left&&!expired){expired=true;armed=false;selected=null;stopDrag();schedule()}
}
function unmount(){
 TableVolume.reset();
 LastStrike.clear();
 MajlisRanks.reset();
 CaptureFX.clear();
 ScoreFX.clear();
 if(!state&&!host.parentNode)return;
 lastTap=null;stopDrag();clearInterval(clockId);timers.forEach(clearTimeout);timers.clear();FX.setEnabled(false);
 socialUI.reset();
 seatClock.remove();
 state?.root.classList.remove('kh-table');host.remove();closeSheet();history.clear();pieces.replaceChildren();$('#float').replaceChildren();
 finalVotes=null;state=null;HandPicker.close();lastTick='';lastRail='';armed=false;expired=false;selected=null;pending=null;lastSize='';stamp.hidden=true;
}
// Compare the actual view, not only its move number. A new action, clock
// deadline or seat change must still run the full projection and controls.
function cardFrame(m){
 if(!m.online||m.final||!m.v||pending||selected!=null||armed||expired||gesture)return null;
 const {now, ...view}=m.v;
 return JSON.stringify([view,m.key,m.players,m.actions,m.canVote,m.ownTurn,m.scoresVisible,
   scene,allowed(m),ONL.paymentPending,ONL.jokerStyle,ONL.jokerCosmetics,reduce.matches,fast]);
}
function sync(){
 const c=getContext();if(!c){unmount();return}
 if(c.key!==state?.key||c.root!==state.root){unmount()}
 const next=project(c),old=state;
 if(!old){
  c.root.append(host);c.root.classList.add('kh-table');
  clockId=setInterval(()=>{tick();if(state&&++frame%4===0){rail();avatars()}},100);
  window.GameSoundManager?.stopTimerTick?.();
 }
 state=next;names=state.players.map(p=>p.name);
 const changed=!old||old.ticket!==state.ticket,remap=!old||old.ids.some((p,i)=>state.ids[i]!==p);
 const event=changes(old,state);
 if(event?.card)event.hit=playContact(event);
 if(state.bid&&(!old?.bid||event?.won))$('#float').querySelectorAll('.transient').forEach(el=>el.remove());
 CaptureFX.update(old,state,remap,event);
 ScoreFX.update(old,state,remap,event);
 updateVotes(old,state,remap);
 if(remap)socialUI.reset();
 if(changed||!allowed(c)||state.bid?.passed.includes(0)){
  lastTap=null;selected=null;armed=false;stopDrag();pending=null;
 }
 if(selected!=null&&!state.actions.some(a=>a.card===selected))selected=null;
 if(pending&&pending.card!=null&&!state.players[0].hand.some(p=>p.id===pending.card))pending=null;
 expired=!!(state.online&&!state.w?.transit&&state.deadline&&remaining(state)<=0);
 if(expired){selected=null;armed=false;state.actions=[];state.lift.clear()}
 FX.setEnabled(!muted);accountSurface();
 const size=board.clientWidth+'x'+board.clientHeight,resized=lastSize&&lastSize!==size;lastSize=size;
 if(pending?.release&&(resized||remap||expired||document.hidden||reduce.matches))pending.release=null;
 const sameView=state.frameKey=cardFrame(state);
 state.controlsKey=JSON.stringify([ST.n('gold'),!!window.uiWalletUnverified?.(),qadeemak.on(),strikeOffered(state),state.member,expired]);
 state.audience=state.online?ONL.spectators:0;
 const unchanged=!!sameView&&old?.frameKey===sameView&&old.v!==state.v&&!resized&&!remap&&
  !changed&&!event?.type&&!event?.card&&!event?.drawn?.length&&!!layout;
 if(modal==='details'&&old&&old.audience!==state.audience)showSheet('details');
 if(unchanged){
  // Keep time, controls, connection badges and incoming chat live. In
  // particular don't replace history nodes while a card is in flight.
  if(state.controlsKey===old.controlsKey)tick();else status();
  // Avatar and voice changes also refresh on their independent 400 ms timer.
  rail();MajlisRanks.refresh();
 }else if(!old&&state.member&&state.players[0].hand.length&&!state.bid&&!fast){
  render({drawn:state.players[0].hand});fx('deal');
 }else render(event,!!resized||!old);
 for(const p of history.values())if(p.c.rank===99)paintJoker(p);
 socialUI.sync();
 if(event?.drawn?.length&&event.type!=='settle')fx('draw',0,125);
}
let frame=0;
function schedule(){
 if(queued||failed)return;queued=true;
 queueMicrotask(()=>{queued=false;try{sync()}catch(err){failed=true;unmount();console.error('Khatfa view failed',err)}});
}
// The Khatfa board owns the presentation. Original session controls retain moderation,
// identity, report handlers, permissions, VIP pricing, delivery and quick voice clips.
const socialUI=(()=>{
 const panel=$('#social'),shade=$('#socialShade'),notice=$('#statement');
 const opened=k=>!panel.hidden&&(!k||panel.dataset.kind===k);
 const effects=new Map(),bubbles=new Map();
 let reply=null,readOnly=false,tab='free',unread=0,chosen=null,destination=null,noticeTimer=0;
 let chatMatch=null;
 function trackChatMatch(){
  if(!state?.online||!state.member)return;
  const match=ONL.sessionMatch||ONL.friendlyMatchId||state.v.khatfa?.match||null;
  const user=FB.user?.uid||ONL.you;
  const same=chatMatch&&chatMatch.room===ONL.room&&chatMatch.user===user&&
   (match&&chatMatch.match?match===chatMatch.match:chatMatch.generation===ONL.generation);
  if(!same)tab='free';
  chatMatch={room:ONL.room,user,match:match||(same&&chatMatch.match)||null,generation:ONL.generation};
 }
 const permitted=()=>!!window.MajabeedSessionChat?.allows('majabeed',ONL);
 const canReact=()=>!!window.MajabeedSessionChat?.allowsReactions('majabeed',ONL);
 function here(){
  if(!state?.online||state.final||!host.isConnected)return false;
  const c=getContext();return c?.key===state.key&&c.v.seats.every(p=>state.ids.includes(p));
 }
 const seat=pid=>{const i=state?.ids.indexOf(pid);return i>=0&&pid!=null?seatNode(i):null};
 function badge(){
  const b=$('[data-cmd=chat]');if(!b||b.disabled)return;
  const dot=b.querySelector('.dot');
  if(!unread){dot?.remove();return}
  const i=dot||document.createElement('i');i.className='dot';i.textContent=unread>9?'9+':String(unread);if(!dot)b.append(i);
 }
 function placeNotice(){
  if(notice.hidden)return;
  notice.style.removeProperty('translate');
  if(!state||state.bid||!$('#allCards').hidden)return;
  const chat=seatNode(2)?.querySelector('.seatMessage');
  if(!chat)return;
  const a=chat.getBoundingClientRect(),b=notice.getBoundingClientRect();
  if(a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom+4>b.top)
    notice.style.translate='0 '+Math.ceil(a.bottom+4-b.top)+'px';
 }
 function clearBubble(pid){
  const m=bubbles.get(pid);if(!m)return;
  clearTimeout(m.t);m.node.remove();bubbles.delete(pid);placeNotice();
  if(state&&host.isConnected&&(qadeemak.on()||!$('#allCards').hidden))schedule();
 }
 function clearEffect(pid){
  const e=effects.get(pid);if(!e)return;
  clearTimeout(e.t);stopExpressionTrip(e);
  if(e.cover.classList.contains('majlisPhoto'))e.cover.parentElement?.style.removeProperty('--react-line');
  e.cover.remove();e.label.remove();
  effects.delete(pid);
 }
 function close(){
  if(panel.hidden)return;
  panel.hidden=shade.hidden=true;panel.querySelector('input')?.blur();panel.replaceChildren();
  chosen=destination=null;board.classList.remove('writing');if(state)rail();badge();
 }
 function reset(){
  close();unread=0;reply=null;badge();
  clearTimeout(noticeTimer);notice.hidden=true;
  for(const pid of bubbles.keys())clearBubble(pid);
  for(const pid of effects.keys())clearEffect(pid);
 }
 function history(latest){
  const box=$('#social .history');if(!box)return;
  const source=byId('oChatHistory');
  // Fast path only if the immediately preceding row belongs to this log.
  const append=!!(latest&&box._last&&box._last===latest.previousElementSibling&&box._last.parentNode===source);
  const rows=append?[latest]:source.querySelectorAll('.oChatMsgRow');
  const nearEnd=box.scrollTop+box.clientHeight>=box.scrollHeight-20;
  const scroll=box.scrollTop;if(!append)box.replaceChildren();
  for(const orig of rows){
   const row=document.createElement('div'),name=document.createElement('b'),text=document.createElement('bdi');
   const report=orig.querySelector('button'),mine=orig.dataset.mine==='1'||!report;
   row.classList.toggle('mine',mine);
   name.textContent=mine?'أنت':orig.querySelector('.oChatMsgName')?.textContent||'لاعب';
   text.textContent=orig.querySelector('.oChatMsgText')?.textContent||'';
   row.append(name,text);
   if(mine&&orig.dataset.delivery){
    const status=document.createElement('small');status.setAttribute('role','status');
    status.textContent=orig.dataset.delivery;orig._mirrorStatus=status;row.append(status);
   }
   if(!mine&&report){
    const reportBtn=document.createElement('button');reportBtn.className='report';reportBtn.setAttribute('aria-label','إبلاغ عن الرسالة');
    reportBtn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1"/></svg>';
    reportBtn.onclick=()=>{if(here()&&orig.isConnected){close();report.click()}};
    row.append(reportBtn);
   }
   box.append(row);
  }
  box._last=rows[rows.length-1]||null;
  if(!rows.length)box.textContent='لا رسائل بعد';
  box.scrollTop=nearEnd?box.scrollHeight:scroll;
 }
 function message(row,mine,from,text){
  row.dataset.mine=mine?'1':'0';
  if(!here()||!permitted())return;
  const pid=mine?ONL.you:from,anchor=seat(pid);if(!anchor)return;
  if(opened('chat'))history(row);else if(!mine&&state.member){unread++;badge()}
  clearBubble(pid);
  const node=document.createElement('div');node.className='seatMessage';node.setAttribute('role','status');
  node.setAttribute('aria-label',names[state.ids.indexOf(pid)]+'، '+text);
  node.dir='auto';node.textContent=text;anchor.append(node);
  if(qadeemak.on()&&layout)qadeemak.messages(layout);
  placeNotice();
  if(!$('#allCards').hidden)schedule();
  const entry={node,t:setTimeout(()=>clearBubble(pid),4000)};bubbles.set(pid,entry);
  if(!fast)node.animate([{opacity:0,translate:'0 6px',scale:'.88'},{opacity:1,translate:'0 0',scale:'1'}],{duration:170,easing:'ease-out'});
 }
 function setTab(next){
  tab=next;$$('[data-chat]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.chat===tab)));
  $('#freeChat').hidden=tab!=='free';$('#shortcuts').hidden=tab!=='quick';
  if(tab==='free'){history();const h=$('#social .history');h.scrollTop=h.scrollHeight}
 }
 function header(title){
  return '<div class="sh"><b id="socialHeading">'+title+'</b><button data-social="close" aria-label="إغلاق">'+icon('close')+'</button></div>';
 }
 function chat(){
  trackChatMatch();
  readOnly=!permitted();
  const log='<div class="history" role="log" aria-label="سجل الشات"></div>';
  panel.innerHTML=header(readOnly?'سجل الشات':'شات الجلسة')+(readOnly?log+'<p class="closed">الشات مغلق في هذه الجلسة</p>':
   '<div class="chatTabs"><button data-chat="free">محادثة حرة</button><button data-chat="quick">اختصارات</button></div>'+
   '<div id="freeChat">'+log+'<form><input maxlength="200" autocomplete="off" placeholder="اكتب رسالتك..." dir="auto" aria-label="نص الرسالة"><button type="submit">إرسال</button></form></div>'+
   '<div id="shortcuts" hidden>'+QUICK_PHRASES.map((ph,i)=>'<button data-phrase="'+i+'">'+icon('group')+'<span>'+html(ph.t)+'</span></button>').join('')+'</div>')+'<div class="feedback" role="status"></div>';
  unread=0;badge();
  if(readOnly){history();return}
  const input=$('#freeChat input');input.value=reply||'';
  input.oninput=()=>{reply=input.value};
  input.onkeydown=e=>{if(e.isComposing&&e.key==='Enter')e.preventDefault()};
  $('#freeChat form').onsubmit=e=>{e.preventDefault();send()};
  setTab(tab);
 }
 function ready(kind){
  return here()&&state.member&&uiOnlineCanPlay()&&!ONL.paymentPending&&ONL.stateReady!==false&&!window.UISessionReturn?.blocked('majabeed')
   &&(kind==='chat'?permitted():canReact());
 }
 function connected(){
  if(ONL.ws?.readyState===1&&ONL.transport!=='poll')return true;
  const error=$('#social .feedback');if(error)error.textContent='انتظر عودة الاتصال بالطاولة';
  return false;
 }
 function send(index){
  if(!opened('chat')||readOnly||!ready('chat')){close();return}
  if(!connected())return;
  if(index!=null){
   const ph=QUICK_PHRASES[index];if(!ph)return;
   if(sendQuickPhrase(ph,'oChatBubble','oChatPanel')!==false)close();return;
  }
  const input=$('#freeChat input'),native=byId('oChatInput');
  if(!input?.value.trim())return;
  native.value=input.value.slice(0,200);
  sendFreeChatText();
  if(!native.value){reply=null;close()}else native.value='';
 }
 function art(r){
  if(Number.isInteger(r.sprite))return expressionArt(r,'expr');
  return '<img src="'+html(r.img)+'" alt="">';
 }
 function reaction(msg,r,record=null,restoring=false){
  if(!here())return false;
  if(!canReact()||!r)return true;
  const pid=msg.targetPid??msg.from,src=seat(msg.from),dest=seat(pid);
  if(!dest||(!src&&!restoring))return true;
  const stamp=msg.id??msg.ts,prior=effects.get(pid);
  if(stamp!=null&&prior?.stamp===stamp&&prior.from===msg.from&&prior.id===r.id)return true;
  clearEffect(pid);
  const cover=document.createElement('span'),label=document.createElement('span');
  cover.className='portraitExpression';cover.innerHTML=art(r);
  label.className='reactionCaption';label.textContent=r.t;
  const avatar=dest.querySelector('.avatar');
  const e={cover,label,stamp,id:r.id,from:msg.from,record};effects.set(pid,e);
  const photo=Number.isInteger(r.sprite);
  const show=()=>{
   if(effects.get(pid)!==e||seat(pid)!==dest||!here()||!canReact())return;
   if(record&&(!currentExpression(pid,record)||TARGET_EXPRESSIONS.get(pid)!==record))return;
   if(photo){
    cover.classList.add('majlisPhoto');label.classList.add('majlisCaption');
    dest.append(cover,label);
    dest.style.setProperty('--react-line',Math.ceil(label.getBoundingClientRect().height+2)+'px');
   }else{avatar.append(cover);dest.append(label)}
  };
  e.t=setTimeout(()=>clearEffect(pid),record?Math.max(0,record.until-Date.now()):msg.targetPid==null?2600:20000);
  if(msg.targetPid==null||restoring){show();return true}
  const from=state.ids.indexOf(msg.from),to=state.ids.indexOf(pid);
  notice.textContent=(msg.from===ONL.you?'منك':'من '+names[from])+(pid===ONL.you?' إليك':' إلى '+names[to]);
  notice.hidden=false;clearTimeout(noticeTimer);placeNotice();
  if(state.bid)schedule();
  noticeTimer=setTimeout(()=>{notice.hidden=true;if(state?.bid)schedule()},2450);
  if(photo){
   travelExpression(board,src.querySelector('.avatar'),avatar,r.t,e,show);
   return true;
  }
  show();
  if(fast||!avatar.animate)return true;
  const a=src.querySelector('.avatar').getBoundingClientRect(),b=avatar.getBoundingClientRect(),box=board.getBoundingClientRect();
  const fly=e.fly=document.createElement('span'),side=Math.max(36,Math.min(b.width*1.22,62));
  fly.className='expressFlight';fly.innerHTML=art(r);
  Object.assign(fly.style,{...at(a.left+a.width/2-box.left-side/2,a.top+a.height/2-box.top-side/2),width:side+'px'});
  board.append(fly);
  const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
  e.motion=fly.animate([{transform:'scale(.7)'},{transform:'translate('+dx+'px,'+dy+'px) scale(1)'}],{duration:650,easing:'ease-in-out'});
  e.motion.onfinish=()=>fly.remove();
  cover.animate([{transform:'scale(.73)'},{transform:'scale(1.08)',offset:.68},{transform:'scale(1)'}],{duration:295,easing:'ease-out'});
  return true;
 }
 function reactions(){
  chosen=destination=null;
  const price=window.VipClient?.active()?'بلس · مجانًا':REACT_COST+' ذهب';
  panel.innerHTML=header('التفاعلات')+
   '<div class="exprGrid">'+EXPRESSIONS.map((r,i)=>'<button data-expr="'+i+'" aria-pressed="false">'+art(r)+'<span>'+html(r.t)+'</span></button>').join('')+'</div>'+
   '<div class="targets" aria-label="اختر اسم اللاعب"></div><div class="sendRow"><span class="destination" aria-live="polite">اختر الصورة ثم اسم اللاعب</span><button class="expressSend" disabled>إرسال · '+html(price)+'</button></div><div class="feedback" role="status"></div>';
  state.players.forEach((p,i)=>{
   if(p.id==null||p.id===ONL.you)return;
   const b=document.createElement('button');b.dataset.seat=i;b.disabled=true;b.setAttribute('aria-pressed','false');
   const icon=document.createElement('i'),photo=seatNode(i).querySelector('.avatar');
   for(const n of photo.childNodes)if(!n.classList?.contains('portraitExpression'))icon.append(n.cloneNode(true));
   const name=document.createElement('bdi');name.textContent=p.name;b.append(icon,name);$('.targets').append(b);
  });
 }
 function choose(b){
  if(b.dataset.expr!=null){
   chosen=EXPRESSIONS[Number(b.dataset.expr)];destination=null;
   $$('[data-expr]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  }else if(chosen)destination=state.ids[Number(b.dataset.seat)];
  updateRecipients();
 }
 function updateRecipients(){
  const buttons=$$('.targets [data-seat]');
  const v=ONL.view;
  if(!canSendExpression(chosen,destination,v))destination=null;
  for(const x of buttons){
   const pid=state.ids[Number(x.dataset.seat)];
   x.disabled=!canSendExpression(chosen,pid,v);
   x.setAttribute('aria-pressed',String(pid!=null&&pid===destination));
  }
  // Eligibility can change after selection. Refresh the live label and button together.
  const label=$('.destination'),name=destination==null?'اختر اسم اللاعب':'إلى '+html(names[state.ids.indexOf(destination)]);
  const markup=art(chosen)+'<span>'+html(chosen.t)+'<small>'+name+'</small></span>';
  if(label._targetMarkup!==markup){label.innerHTML=markup;label._targetMarkup=markup;}
  $('.expressSend').disabled=destination==null;
  $('.feedback').textContent=!chosen?.v2?'':v?.reactionVersion!==2?'يتطلب هذا التفاعل تحديث الطاولة':
   buttons.some(x=>x.disabled)?'هذا التفاعل متاح للاعبين المحدّثين فقط':'';
 }
 function open(kind){
  if(!here()||!state.member||!uiOnlineCanPlay()||state.final)return;
  if(kind==='react'&&!canReact()||kind==='chat'&&tableKind(state)!=='friendly')return;
  closeChatPanels();stopDrag();
  shade.hidden=panel.hidden=false;panel.dataset.kind=kind;panel.scrollTop=0;
  if(kind==='chat')chat();else reactions();
  rail();badge();$('.sh button')?.focus({preventScroll:true});
 }
 panel.addEventListener('click',e=>{
  e.stopPropagation();const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.social==='close'){close();return}
  if(b.dataset.chat){setTab(b.dataset.chat);return}
  if(b.dataset.phrase!=null){send(Number(b.dataset.phrase));return}
  if(b.dataset.expr!=null||b.dataset.seat!=null){choose(b);return}
  if(b.matches('.expressSend')&&chosen&&destination!=null&&ready('react')&&connected()){
   if(!canSendExpression(chosen,destination)){updateRecipients();return}
   if(state.ids.includes(destination)&&ONL.view.seats.includes(destination)&&destination!==ONL.you){
    b.disabled=true;sendReaction(chosen.id,destination);close();
   }
  }
 });
 shade.addEventListener('click',e=>{e.stopPropagation();close()});
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close()});
 panel.addEventListener('focusin',e=>{if(e.target.matches('input'))board.classList.add('writing')});
 panel.addEventListener('focusout',()=>board.classList.remove('writing'));
 function sync(){
  if(!state.online)return;
  trackChatMatch();placeNotice();
  if(!permitted()){reply=null;for(const pid of bubbles.keys())clearBubble(pid)}
  if(!canReact()){
   for(const pid of effects.keys())clearEffect(pid);
   notice.hidden=true;
   for(const e of TARGET_EXPRESSIONS.values()){clearTimeout(e.timer);stopExpressionTrip(e)}
   TARGET_EXPRESSIONS.clear();
  }else if(here()){
   // An accepted reaction follows the player, even when a viewer takes a seat.
   // Never replay a journey or resubmit a charge after the seat order changes.
   for(const [pid,record] of TARGET_EXPRESSIONS){
    if(!currentExpression(pid,record)){
     clearTimeout(record.timer);stopExpressionTrip(record);TARGET_EXPRESSIONS.delete(pid);
     if(effects.get(pid)?.record===record)clearEffect(pid);
    }else if(effects.get(pid)?.record!==record){
     stopExpressionTrip(record);
     reaction(record.msg,record.r,record,true);
    }
   }
  }
  if(!opened())return;
  if(!here()||!state.member||!uiOnlineCanPlay()||opened('react')&&!canReact()||opened('chat')&&tableKind(state)!=='friendly'){close();return}
  if(opened('chat')&&readOnly===permitted())chat();
  if(opened('react')&&chosen)updateRecipients();
 }
 return {opened,open,close,reset,sync,message,reaction,badge};
})();

// Reject stale taps. Pass through the existing transport and local game functions.
function current(){
 const c=getContext();
 if(!c||!state||state.key!==c.key||!allowed(c)||pending||expired)return null;
 const actual=project(c);
 if(actual.ticket!==state.ticket||actual.bid?.passed.includes(0)){schedule();return null}
 return actual;
}
function act(choice,release=null){
 const m=current();if(!m||!choice)return;
 const valid=choice.type==='vote'?m.canVote:m.actions.some(a=>a.card===choice.card&&a.type===choice.type&&a.from===choice.from&&a.rank===choice.rank);
 if(!valid)return;
 const card=m.players[0].hand.find(c=>c.id===choice.card)?.raw;
 const action=choice.type==='vote'?{t:'bidPass',deadline:m.w.deadline,holder:m.w.holder,grabs:m.w.grabs}:
  choice.type==='pass'?{t:'pass'}:choice.type==='take'?choice.from==null?{t:'eat',cardId:card.id,rank:choice.rank}:{t:'steal',cardId:card.id,from:m.ids[choice.from]}:{t:choice.type,cardId:card.id};
 const strike=!!(card&&armed),token={card:choice.card,strike,ticket:m.ticket,vote:choice.type==='vote',release};
 armed=false;selected=null;pending=token;
 if(m.online&&strike&&window.uiWaitForWallet?.()){pending=null;schedule();return}
 if(m.online&&strike&&m.v.khatfa?.version===1&&m.v.khatfa.price===100&&ST.n('gold')>=100)action.khatfaStrike={match:m.v.khatfa.match,cardId:card.id,deadline:m.deadline,...(m.bid?{holder:m.w.holder,grabs:m.w.grabs}:{})};
 if(action.t==='pass')fx('pass');
 if(m.online){
  ONL.sel=null;
  if(oAction(action)===false){reject();return}
  token.moveId=ONL.sentMoveId;
 }else{
  if(action.t==='bidPass'){if(!m.w.passBid?.(0,action.grabs)){reject();return}}
  else if(action.t==='bid')humanBid(card);
  else if(action.t==='pass')passTurn(0);
  else{
   G.sel=card;
   if(action.t==='throw'){
    // The hidden legacy button is disabled until the old hand UI renders a selection.
    if(G.busy||G.turn!==0||G.phase!=='turn'||!throwAllowed(0,card).ok){G.sel=null;reject();return}
    doThrow(0,card);
   }
   if(action.t==='steal')humanSteal(action.from);
   if(action.t==='eat')humanEatField(action.rank);
  }
 }
 // Holding a card is safer than repeating an unconfirmed move.
 const checkMove=()=>{
  if(pending!==token||!state||state.ticket!==token.ticket)return;
  if(m.online&&token.moveId&&typeof oMovePending==='function'&&oMovePending(token.moveId)){
   if(!token.checking){
    token.checking=true;status();
    if(typeof oMoveRecheck==='function')oMoveRecheck(token.moveId);
   }
   if(!expired)later(checkMove,300);
   return;
  }
  pending=null;schedule();
 };
 later(checkMove,1800);
 schedule();
}
let lastTap=null;
function pick(id,tapTime=null){
 const m=current();if(!m)return;
 const options=m.actions.filter(a=>a.card===id);
 if(!options.length)return;
 if(m.bid){act(options[0]);return}
 if(options.length===1&&options[0].type==='take'&&selected!==id){
  lastTap=null;closeChatPanels();act(options[0]);return;
 }
 const prev=lastTap;
 lastTap=null;
 const discard=options.find(a=>a.type==='throw');
 if(tapTime!==null&&discard&&!options.some(a=>a.type==='take')){
  if(selected===id&&prev?.id===id&&prev.ticket===m.ticket&&prev.key===m.key&&tapTime>=prev.at&&tapTime-prev.at<=420){
   act(discard);return;
  }
  lastTap={id,at:tapTime,key:m.key,ticket:m.ticket};
 }else if(selected===id){selected=null;fx('cancel');render();return}
 closeChatPanels();selected=id;fx('select');render();
}
function matching(id,p){
 const options=state.actions.filter(a=>a.card===id);
 if(state.bid)return options.find(a=>a.type==='bid');
 if(p&&['field','pile'].includes(p.k))return options.find(a=>a.type==='take'&&a.from===p.owner&&(a.rank===p.c.rank||p.c.rank===99));
 return options.find(a=>a.type==='throw');
}
function byPiece(el){
 const b=el?.closest?.('[data-card]');if(!b)return;
 return [...history.values()].find(p=>p.el===b);
}
function stopDrag(){
 const g=gesture;gesture=null;if(!g)return;
 g.ghost?.remove();g.el.classList.remove('dragging');g.aim?.classList.remove('aim');
 if(board.hasPointerCapture(g.pointer))board.releasePointerCapture(g.pointer);
 if(g.dropHint&&state&&layout&&g.ticket===state.ticket)status();
}
function targetAt(e){
 const nodes=shadow.elementsFromPoint(e.clientX,e.clientY);
 for(const node of nodes){
  if(node.closest?.('[data-cmd],#social,#modal'))return;
  const p=byPiece(node);if(p&&['field','pile'].includes(p.k))return p;
 }
}
function cardDrop(id,p,x,y){
 if(!layout||x<0||x>layout.W||y<0||y>layout.handTop)return null;
 const candidate=matching(id,p);
 // The opposite pile projects above the free-throw area. Only a legal
 // capture on the actual card may cross that boundary, never a loose throw.
 if(y<layout.H*.19&&!(p?.k==='pile'&&candidate?.type==='take'))return null;
 return {candidate};
}
function tapRadius(g){
 return Math.max(13,Math.min(16,g.w*.32));
}
function follow(e,g){
 lastTap=null;
 const r=board.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 if(!g.drag){
  // A different drag supersedes the old selection once it clears the tap threshold.
  if(selected!=null&&selected!==g.id){selected=null;render()}
  g.drag=true;g.ghost=g.el.cloneNode(true);g.ghost.removeAttribute('data-card');g.ghost.className='piece ghost';g.ghost.setAttribute('aria-hidden','true');
  if(g.ghost.querySelector('.art.X99'))g.ghost.style.transform='translate(-50%,-65%)';
  g.el.classList.add('dragging');$('#float').append(g.ghost);fx('select');
 }
 Object.assign(g.ghost.style,at(x,y));
 const p=targetAt(e),drop=cardDrop(g.id,p,x,y);
 const aim=drop?.candidate?.type==='take'?p?.el:null;
 if(g.aim!==aim){g.aim?.classList.remove('aim');g.aim=aim;g.aim?.classList.add('aim')}
 const hint=drop&&g.canThrow?(p?'ارمِ في مساحة فارغة':'أفلت هنا للرمي'):'';
 if(g.dropHint!==hint){g.dropHint=hint;status()}
}
board.addEventListener('pointerdown',e=>{
 const p=byPiece(e.target);
 if(!p||p.k!=='hand'||p.c.id!==lastTap?.id||e.button!==0||!e.isPrimary)lastTap=null;
 if(!p||e.button!==0||!e.isPrimary||gesture||modal||pending||socialUI.opened())return;
 if(p.k!=='hand'&&!(p.k==='field'||p.k==='pile'))return;
 if(p.k==='hand'&&!p.el.classList.contains('legal'))return;
 e.preventDefault();board.setPointerCapture(e.pointerId);
 gesture={began:e.timeStamp,id:p.c.id,w:p.w,dropHint:'',canThrow:p.k==='hand'&&!state.bid&&state.actions.some(a=>a.type==='throw'&&a.card===p.c.id),pointer:e.pointerId,x:e.clientX,y:e.clientY,el:p.el,ticket:state.ticket,k:p.k};
});
board.addEventListener('pointermove',e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId||g.k!=='hand')return;
 if(g.drag||Math.hypot(g.x-e.clientX,g.y-e.clientY)>tapRadius(g))follow(e,g);
});
board.addEventListener('pointerup',e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId)return;
 const target=targetAt(e),p=history.get(g.id);
 // Read the actual lifted face, including its finger offset, before removing it.
 let release=null;
 if(g.drag&&g.ghost&&!fast&&!reduce.matches){
  const r=g.ghost.getBoundingClientRect(),b=board.getBoundingClientRect();
  release={x:r.left+r.width/2-b.left,y:r.top+r.height/2-b.top,w:g.w,a:p?.c.rank===99?0:-4};
 }
 stopDrag();
 if(!state||!p||state.ticket!==g.ticket||p.el!==g.el||p.k!==g.k||modal)return;
 if(g.k!=='hand'){if(target===p&&selected!=null)act(matching(selected,p));return}
 if(!g.drag&&Math.hypot(g.x-e.clientX,g.y-e.clientY)<=tapRadius(g)){
  if(byPiece(shadow.elementFromPoint(e.clientX,e.clientY))===p)pick(g.id,e.timeStamp-g.began<=420?e.timeStamp:null);
  return;
 }
 const box=board.getBoundingClientRect(),y=e.clientY-box.top,x=e.clientX-box.left;
 const drop=cardDrop(g.id,target,x,y);
 if(!drop)return;
 const {candidate}=drop;
 if(candidate)act(candidate,release);
 else if(target&&g.canThrow){
  if(typeof toast==='function')toast('للرمي، أفلت الورقة في مساحة فارغة');
 }else if(!target){
  const opts=state.actions.filter(a=>a.card===g.id);
  if(opts.length===1)act(opts[0],release);else if(opts.length){selected=g.id;render()}
 }
});
for(const name of ['pointercancel','lostpointercapture'])board.addEventListener(name,e=>{
 if(gesture?.pointer===e.pointerId){lastTap=null;stopDrag();armed=false;selected=null;schedule()}
});
window.addEventListener('blur',()=>{if(state){lastTap=null;armed=false;stopDrag();schedule()}});
shadow.addEventListener('click',e=>{
 const card=byPiece(e.target);
 if(card&&e.detail===0){if(card.k==='hand')pick(card.c.id);else if(selected!=null)act(matching(selected,card));return}
 if(e.target===$('#modal')){closeSheet();return}
 const btn=e.target.closest('[data-cmd]');if(!btn||btn.disabled)return;
 lastTap=null;const cmd=btn.dataset.cmd,online=state.online;
 e.stopPropagation();
 if(['menu','scenes','details'].includes(cmd)){showSheet(cmd);return}
 if(cmd==='close'){closeSheet();return}
 if(cmd==='followScene'){
  const look=visitLook();
  if(!look||look.item.key!==btn.dataset.shared||window.KhatfaScenes.qadeemak?.()){showSheet('scenes');return}
  look.follow=true;closeSheet();schedule();return;
 }
 if(cmd==='pick'){
  const next=Number(btn.dataset.scene);
  if(!window.KhatfaScenes.access(next)){showSheet('scenes');return}
  const look=visitLook();
  const result=window.KhatfaScenes.equip(next);closeSheet();
  if(look)Promise.resolve(result).then(ok=>{
   if(ok&&look===roomLook){look.follow=next===window.KhatfaScenes.freeId?false:null;schedule()}
  });
  return;
 }
 if(cmd==='sound'){byId(online?'oSnd':'sndBtn').click();closeSheet();schedule();return}
 if(cmd==='hand'){HandPicker.toggle();return}
 if(cmd==='leave'){closeSheet();armed=false;byId(online?'oExit':'exitBtn').click();schedule();return}
 if(cmd==='strike'){if(current()){armed=!armed;fx(armed?'select':'cancel');status()}return}
 if(cmd==='throw'){act(state.actions.find(a=>a.card===selected&&a.type==='throw'));return}
 if(cmd==='cancel'){selected=null;armed=false;fx('cancel');render();return}
 if(cmd==='vote'||cmd==='pass'){act({type:cmd});return}
 if(cmd==='majlisRank'){MajlisRanks.detail(Number(btn.dataset.index));return}
 if(cmd==='player'){
  const i=Number(btn.dataset.index);
  if(i&&online&&state.v.uids?.[state.ids[i]])srcAvatar(i)?.click();else showSheet('details');
  return;
 }
 if(!online||!state.member)return;
 if(cmd==='resume')byId('uiResumeControl')?.click();
 if(cmd==='chat'||cmd==='react')socialUI.open(cmd);
 if(cmd==='listen'||cmd==='mic'){
  const action=cmd==='mic'?'mic':'sound';
  const control=tableVoice()?.querySelector('[data-voice='+action+']');
  if(control&&!control.disabled)control.click();
 }
});
function back(){
 if(!state||failed)return false;
 if(TableVolume.opened())TableVolume.close(true);
 else if(HandPicker.opened()){HandPicker.close();$('[data-cmd=hand]').focus({preventScroll:true})}
 else if(MajlisRanks.opened())MajlisRanks.close();
 else if(socialUI.opened())socialUI.close();
 else if(modal)closeSheet();
 else if(gesture||selected!=null||armed){lastTap=null;stopDrag();armed=false;selected=null;render()}
 else return false;
 return true;
}
shadow.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&back()){e.preventDefault();e.stopPropagation();return}
 if(['Enter',' '].includes(e.key)&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}
});

function reject(){if(state){if(arguments[0]&&pending?.moveId!==arguments[0])return;pending=null;armed=false;stopDrag();schedule()}}
// Detached replay surfaces never touch the game state, seat timers or input layer.
// Table unmount silences its audio graph. Reopen it for a user-started
// replay only, respecting app mute and foreground state.
function replayAudio(){
 if(state||document.hidden||muted||typeof uiAudioBlocked==='function'&&uiAudioBlocked())return false;
 FX.setEnabled(true);FX.unlock();return true;
}
const replay=Object.freeze({
 pose:ClassicTable.entryPose,edges:ClassicTable.edges,depth:ClassicTable.depth,
 faces:()=>shadow.querySelector('style').textContent.split(':host{',1)[0],
 enter:(el,from,to,seat,height)=>Strike.flight(el,from,to,Math.min(390,height*.62)),
 slap:seat=>{if(replayAudio())fx('slap',seat)},
 toss:seat=>{if(replayAudio())FX.play(5,'bid',[0,.77,0,-.77][seat]||0)},
 unlock:replayAudio,silence:()=>{if(!state)FX.setEnabled(false)},
 collect:(el,from,to,i,height)=>fly(el,from,to,508,0,Math.min(120,i*18),height)
});
window.MJKhatfa=Object.freeze({replay,fitDebit,schedule,reject,back,localStrike:id=>!!(state&&!state.online&&pending?.strike&&pending.card===id),active:()=>!!state&&!failed,message:socialUI.message,reaction:socialUI.reaction});

window.addEventListener('resize',schedule);
window.addEventListener('pagehide',unmount);
window.addEventListener('pageshow',schedule);
document.addEventListener('visibilitychange',schedule);
document.addEventListener('pointerdown',()=>{if(!muted&&(state||visible('home')||visible('onl')))FX.unlock()},{capture:true,passive:true});
new ResizeObserver(()=>{if(state)schedule()}).observe(host);
schedule();
})();
