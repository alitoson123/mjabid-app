"use strict";
(()=>{
let courtArt, Paper, foley;
;
/* Original two-way court engravings. All paths are local to a 70 by 106 field.
   Self-contained groups avoid collisions when several cards share an SVG. */
(() => {
  'use strict';
  const ink='#13161a', cream='#fffaf0', gold='#f7bd30', red='#bc1128', blue='#16417a',
        amber='#b57428', ivory='#fff3d9', none='none';
  const path = (d, fill=none, stroke=ink, w=.72) =>
    '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const line = (d, c=ink, w=.51) => path(d,none,c,w);
  const solid = (d, c=ink) => path(d,c,none,0);
  const group = (t, art) => '<g transform="'+t+'">'+art+'</g>';
  const at = (x,y,art) => group('translate('+x+' '+y+')', art);
  const scale = (s,art) => group('scale('+s+')',art);
  const rotate = (a,art) => group('rotate('+a+')',art);
  const flip = art => group('scale(-1 1)',art);
  const both = art => art + flip(art);
  const radial = (n,art) => Array.from({length:n},(_,i)=>rotate(i*360/n,art)).join('');
  const row = (n,step,art) => Array.from({length:n},(_,i)=>at(i*step,0,art)).join('');
  const circle = (x,y,r,c,b=ink,w=.55) => at(x,y,path('M-'+r+' 0a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 -'+2*r+' 0Z',c,b,w));
  const gem = (x,y,size,c=red) => at(x,y,scale(size,
    path('M0 -1.8L1.36 0 0 1.8 -1.36 0Z',c,ink,.43)+line('M-.62 -.05l.68 -.92',cream,.36)));
  const star = (x,y,r,c) => at(x,y,scale(r,solid('M0 -1Q.11 -.1 1 0Q.11 .1 0 1Q-.11 .1 -1 0Q-.11 -.1 0 -1',c)));
  const petal = path('M0 0C-1.6 -1 -1.3 -3.6 0 -3.6S1.6 -1 0 0',red,ink,.35)
              + line('M0 -.3V-2.75',cream,.31);
  const rose = (x,y,r) => at(x,y,scale(r,radial(6,petal)+circle(0,0,1.32,gold,ink,.43)+circle(0,0,.52,ink,none)));
  const suits = {
    H:'M0 -3C-7 -11 -12 -1 0 7C12 -1 7 -11 0 -3Z',
    D:'M0 -7.5Q2 -3 5.65 0Q2 3 0 7.5Q-2 3 -5.65 0Q-2 -3 0 -7.5Z',
    S:'M0 -7.6C-1.5 -5.4 -6.45 -2.8 -6.45 .8C-6.45 4.2 -2.65 5.75 -.62 2.5Q-.98 5.8 -3.25 7H3.25Q.98 5.8 .62 2.5C2.65 5.75 6.45 4.2 6.45 .8C6.45 -2.8 1.5 -5.4 0 -7.6Z',
    C:'M-1.5 -.97C-6.7 -5.6 -1.5 -9 1.48 -6.9C3.65 -5.56 3.6 -3.35 1.37 -.97C8.68 -4.3 8.5 7.25 2.5 4.15Q1 3.44 .55 2.25Q.7 5.8 3 7H-3Q-.7 5.8 -.55 2.25Q-1 3.44 -2.5 4.15C-8.5 7.25 -8.68 -4.3 -1.5 -.97Z'
  };
  const pip = (s,x,y,r) => at(x,y,scale(r,solid(suits[s],s==='H'||s==='D'?red:ink)));

  function robes(rank, main, second) {
    const ruff = path('M16 35Q21 32 25 32L42 28Q49 30 52 35L30 50Z',cream)
      + line('M19 35L30 46L48 32M22 34L30 43L45 31',ink,.8)
      + line('M20 34.6l.4 2.1 1.7 -.1 -.05 2 2 -.1 -.1 2 1.9 .1v2l2 .05v2l2 .6 2 -2.5h2v-2h2.5l.2 -2h2.1l.6 -2h2l.4 -2h2l.5 -1.9',ink,.55);
    const sleeve = path('M.9 63.7V48Q1 42 5 39L18 35L32 53L20 57.7Z',second)
      + line('M1.5 52Q6 43 17 43M1 55Q7 46 17 46M3 58L18 49M3 61L17 53',gold,1.1)
      + path('M1 56L15 46L20 51L5 62.3L1 63.6Z',gold)
      + at(3,58.1,rotate(-36,row(4,4.2,gem(0,0,.86,main))));
    const mantle = path('M29 54L44 30Q64 29 69.1 41.8L29 54.8Z',main)
       + path('M38 51L46 30Q51 29 57 32L47.4 48.8Z',gold)
       + line('M40 50L47 30M45.6 49L55.4 31.4',ink,.6)
       + at(50,33,rotate(25,row(1,0,gem(0,0,1,second))+gem(0,5,1,second)+gem(0,10,1,second)))
       + path('M52.5 47.3L60 33Q66.7 36 69 41.8Z',second)
       + star(61,39,3.6,cream)+circle(60.8,39,.95,gold)
       + line('M54 46.3L60.5 33.8M56 45.5L62 34.5M65.5 37L62 44',gold,.7);
    const bib=path('M14 36L19 34L30 46L47 31L50 32L37 52L28 55Z',main)
       + line('M16 35L29 50L48 32M21 42L28 53',gold,1)
       + path('M15 36L18 34L32 51L28 53Z',gold)
       + line('M18 36L28 49',second,1.1)
       + circle(30,49,4,gold)
       + (rank==='Q'?rose(30,49,.92):gem(30,49,1.65,second));
    return sleeve+mantle+ruff+bib;
  }

  function hair(rank) {
    const blonde=rank==='J';
    const locks=blonde?gold:ink, cut=blonde?ink:gold;
    const curl=path('M0 -3C3 -2 4 1 1.6 2.5C-1 4 -4 2 -2.25 .06Q-1 -1.4 .2 -.36Q1.6 1.2 -.32 1.38',locks,cut,.52);
    return path('M23 11Q16 17 21 23C18 28 22 30 19 34C27 36 28 31 33 33C38 39 44 35 48 36Q53 34 52 30Q57 29 53 25Q55 21 48 16Q47 12 41 10Z',locks)
      + line('M24 12Q18 17 23 22Q20 18 26 14M39 15C52 14 47 23 53 25M39 17C48 17 46 26 52 28M40 18C46 20 45 27 49 28M41 22Q44 31 48 31M41 25Q43 33 47 32M41 29Q42 34 45 34',cut,.6)
      + [ [49.8,28.4],[48.6,32.6],[43.9,33.2],[39.4,33.8] ].map(([x,y])=>at(x,y,scale(.88,curl))).join('');
  }

  function face(rank) {
    const king=rank==='K', queen=rank==='Q', jack=rank==='J';
    const skin=queen?cream:ivory;
    let head=path('M29 27L27.5 36L31 41L41.2 32L40 22Z',skin)
      + line('M29 36Q34 36 38 29M30 37Q35 36 38 31M30 38Q34 38 37 35')
      + path('M24 12L38 11L43 20Q41 28 36 30Q33 34.7 27.2 34.3C24.8 34 25 32 24.35 30.8L23.3 29.8L23.8 28Q20.8 27 22.5 25.6L24.4 22.6Q21.5 21 23 18.5Z',skin)
      + path('M38.6 22C41 16.8 46.2 21.4 40.5 26.1Q38.6 27.2 38 25.1',skin)
      + line('M39.5 22.7C40.4 20.4 43.6 21.2 40.1 24.25M24 18Q27 16.5 30 18M25 18.7Q27 17.8 28.3 18.4',ink,.46)
      + solid('M25.7 20Q29.25 16.7 34.5 20.05Q30.6 19 28 20.4L26 20.45Z')
      + path('M26.8 21.8Q29.1 19.4 32.7 21.5Q30 24.1 26.8 21.8Z',cream,ink,.56)
      + circle(29,21.67,1.17,ink,none)+circle(28.68,21.24,.3,cream,none)
      + line('M27 21.55Q29.4 19.8 32.9 21.4M27.9 23.54Q30.1 24.7 32.1 22.95M26 20.2Q26.1 22.85 24.6 24.75L23.5 26.25Q24.45 27.5 25.3 26.55Q26.1 25.8 27.05 26.75',ink,.59)
      + line('M35 23Q34 25.6 31 26.8M35.9 24Q34.9 26.1 32.5 27.6M36 25.8Q35.4 27 34.5 27.8',amber,.46);
    if (king) {
      head+=path('M22.8 29Q27 32 31 29Q36 27.5 37.6 20.4L39.5 19Q38 28.5 41 30.1Q41 35.1 35 38.4Q29 43.8 23 39Q19.7 36.8 22.8 29Z',ink)
        + line('M38 25Q35.8 32.5 31.1 32.4M37.8 27Q36 35.6 28.5 36.6M38 29.1Q36.25 37.5 28.4 38.45M38.8 30.4Q37.95 37.4 30.2 39.4M23 32Q20.4 37.1 25.4 38.5M24.6 31.7Q22.3 36.2 26.4 37.6M26.1 32Q25.2 35.3 27.6 36.3M27.5 32Q28.2 36.3 33.7 31.5',gold,.49)
        + path('M23 29Q25 28 29 30Q26.9 32.4 23 30.8Z',red,cream,.5)
        + path('M25 27Q28.2 26.6 30.3 29Q33 30.2 34 27.3Q35 32.7 29.4 31Q27 29.4 25.3 29Q20.4 31.7 20.2 28Q21 29.5 22 28Z',ink,ink,.5)
        + line('M21.4 29.15Q23.2 29.2 25 28Q26.5 27.95 29.8 29.85Q31.8 30.75 33.2 29.65',gold,.51);
    } else {
      head += path('M23.55 29.5L25.3 28.7L26.5 29L29.2 28.9Q27.4 31.9 24.8 30.8Z',red,red,.35)
        + line('M23.8 29.75Q25.4 30.1 28.5 29.33M25.85 32Q26.56 32.4 28 31.95',ink,.4);
      if (queen) head+=line('M32 21.28L33.55 20.75M31.3 20.92L32.6 20.25M31 20.7L31.95 20.09',ink,.55)
        + circle(40,26.35,1.28,gold)+gem(40,29.44,1.18)
        + line('M37.9 21Q37 25 40 29.4M36.75 21.1Q36.5 26.3 38.7 28.75',ink,.83)
        + [ [27.6,36.6],[29,37.9],[30.55,38.5],[32.1,38],[33.6,37.2],[35,36.1],[36.35,35],[37.6,33.85] ].map(([x,y])=>circle(x,y,.95,cream,ink,.45)).join('');
      if (jack) head+=solid('M25 27Q27.5 26.65 30 27.95Q32.4 28 32.5 26.2Q33.55 29.7 29 29.15L25 28.25Q20.5 30.1 21.15 27.45Q22 28.55 25 27')
         + line('M38.65 19.9Q37.35 24 38.85 26M37.25 19Q36.2 22.9 37.15 25.83',ink,.9);
    }
    return head;
  }

  function headwear(rank,main,second) {
    if(rank==='J') return path('M20 15C11 14 15 7 21 6Q35 -1 48 6Q54 9 48 14L43 18Z',main)
      + line('M19 13Q16 9 22 7M23 12Q21 6 27 5M32 12Q36 4 42 6M38 13Q44 6 47 8',gold,.95)
      + path('M29 12Q35 3 54 2L50 5L52 5Q44 12 29 12Z',cream)
      + line('M25 15Q39 6 49 4M33 10L37 6M38 8L42 5M35 9.2L41 9M40 7L45 7',ink,.59)
      + path('M18 13Q33 9 48 14L48 19Q29 14 18 17Z',gold)
      + line('M19 14.6Q31 11.9 47 16.3',second,1.35)+rose(25.8,13.45,1.15);
    return path('M20 14L16.2 4L24 9L26 3L32 8L35 2L39 9L45 4L45.5 10L51.5 6L47.2 17Z',gold)
      + path('M21 11L25.6 11L26.8 7.2L31.8 10.2L35 5.2L38.5 10.5L43.4 7.85L44 12L48.5 10L46.5 15Z',main,ink,.49)
      + path('M19.7 10.7Q32 9 48.3 13.2L47.6 18.8Q36 14.3 20 15.9Z',gold)
      + line('M20.4 11.75Q32 10 48 14.4M20.4 14.9Q34 13.35 47.5 17.5',ink,.47)
      + [ [16.3,4],[26,3.5],[35,2.7],[45,4],[51.6,6] ].map(([x,y])=>circle(x,y,1.18,cream)).join('')
      + [ [23,13],[28,12.87],[38,13.67],[43,14.83] ].map(([x,y])=>gem(x,y,.88,second)).join('')
      + (rank==='Q'?rose(32.8,12,.95):gem(32.92,12.83,1.76,red));
  }

  function prop(rank,main) {
    const top=rank==='Q'?
      path('M10.8 35Q8.6 23.4 4.7 21.5Q3.8 28.3 10.8 29.9M10.5 32.4Q12.45 24 17.7 24Q17.85 30.1 10.5 32.4',gold)
        + line('M10.7 36Q9.6 25.5 11.6 18.6',ink,1.12)+rose(11.4,17.4,2.12)
      :rank==='K'?
        path('M9.9 28Q10 22 6.1 18Q7 14.2 9 17L10.9 12L13 17Q15.6 14 16.4 18Q11.6 22 12.2 28Z',gold)
        + path('M7 23H15V26H7Z',main)+gem(11,18.8,1.47,red)+circle(11,10.8,2.3,gold)
        + line('M9 24.42H13',cream,.73):
        path('M11 31C8.8 25 2.1 21.6 5 12L7 13Q8 7.2 14.45 4L14.25 9L16.1 8Q20.6 16 11 31Z',main)
        + line('M10.9 31Q8.8 18 13.8 6M10.96 26L6 17M11 22L15.75 13M11.4 18L8.25 12M11.34 14L14.35 10',gold,.84);
    return path('M9.65 27H12.45V49H9.65Z',gold)+top+
      path('M18 43L14 44L7.85 40.7Q5.55 38.6 7.55 37Q6 35.2 8.2 34.1Q6.72 32 9 31.64L14 32.1Q17 34 16.8 38Z',ivory)
      + line('M8 34.1L13 34.7M7.5 37L13.1 37.7M8 39.4L13 40')
      + path('M17 39Q20.8 34 15.9 32L11.75 29Q10 28.95 10.85 31L14 34Q12.48 37 14.7 38.7',ivory)
      + path('M6 43L17 39L20.3 45L8 50Z',cream)
      + line('M8 46L17.5 42.2M9.1 48L18 44',ink,.6)
      + at(9,44.3,rotate(-21,row(3,3.25,gem(0,0,.83,main))));
  }

  function court(rank,s) {
    const redSuit=s==='H'||s==='D', main=redSuit?red:blue, second=redSuit?blue:red;
    let top=robes(rank,main,second)+hair(rank)+face(rank)+headwear(rank,main,second)
      +prop(rank,main)+pip(s,60,11,1.08)+pip(s,59.8,25,.52);
    const sash = path('M.8 60L69.2 38.5V46L.8 67.5Z',gold)
      + path('M.8 61.45L69.2 39.95V44.55L.8 66.05Z',ink,ink,.38)
      + at(4.5,62.58,rotate(-17.45,row(11,6.4,gem(0,0,1.16,red)+circle(3.19,0,.87,cream,none))));
    const art=top+at(70,106,rotate(180,top))+sash;
    return (s==='H'||s==='C'?at(70,0,flip(art)):art)
      +line('M.8 .8H69.2V105.2H.8Z',ink,1.32);
  }

  function ace() {
    const curl=line('M0 10C-1 2 -15 2 -18 14C-22 27 -6 28 -8 18C-9 14 -15 14 -14 18Q-13 21 -11 19',cream,.86)
      +solid('M-8 6Q-17 3 -21 18Q-20 2 -8 6M-4 7Q-7 3 -5 -3Q-1 2 -4 7M-5 20Q-2 15 -6 10Q-9 8 -12 10Q-4 10 -5 20',cream);
    const floret=path('M0 -12Q-7 -7 0 0Q7 -7 0 -12Z',ink,cream,.6)
      +solid('M0 -10Q-2 -5 0 -3Q2 -5 0 -10Z',cream);
    const flourish=solid('M0 -34C-9 -19 -23 -18 -25 2Q-21 -7 -15 -9Q-2 -14 0 -34',cream)
      +solid('M-1 -29Q-7 -18 -18 -11Q-12 -13 -6 -16Q-2 -20 -1 -29',ink)
      +line('M-2 -25Q-4 -15 -14 -11Q-22 -7 -22 -1',ink,.68);
    return at(35,51,
      path('M0 -42C-9 -24 -31 -19 -31 6C-31 28 -10 31 -3 17Q-4 32 -16 41H16Q4 32 3 17C10 31 31 28 31 6C31 -19 9 -24 0 -42Z',ink)
      +line('M0 -38C-10 -22 -29 -17 -29 6C-29 26 -10 29 -1.6 13Q-2 31 -12 39H12Q2 31 1.6 13C10 29 29 26 29 6C29 -17 10 -22 0 -38Z',cream,.9)
      +both(flourish+at(-3,-1.4,curl)+star(-23.7,5,2.8,cream)+star(-15.6,.76,1.76,cream))
      +at(0,-1,radial(8,floret)+circle(0,0,3.6,cream)+star(0,0,3.6,ink))
      +solid('M0 19Q0 29 -5 37L0 34L5 37Q0 29 0 19',cream)
      +both(star(-16,-29,2,ink)+star(-24,-21,1.35,ink)+star(-20,35,1.28,ink)));
  }

  function joker() {
    const hat=path('M19 15Q13 4 5.2 23Q6 -4 26 8Q32 -3 43 8Q63 .7 61 24Q55 9 48 17L43 21Z',red)
      +path('M22 16Q26 -3 39 5Q48 9 50 4Q49 13 41 12L37 17Z',blue)
      +line('M8 13Q14 6 22 13M29 12Q32 5 38 8M45 10Q53 6 58 13',gold,1.1)
      + path('M19 12Q33 10 48 16L44 20Q30 15 18 17Z',gold)
      +at(22,14.25,rotate(6.5,row(6,4.3,gem(0,0,1,blue))))
      + circle(5.1,23,2.53,gold)+circle(60.7,24.5,2.6,gold)+circle(50.1,4,1.96,gold);
    const half=robes('J',red,blue)+hair('J')+face('Q')+hat
      +path('M3 39L7 27L15 39L16 23L23 37L27 48L20 50Z',blue)
      +circle(7,27,1.7,gold)+circle(16,23,1.7,gold)+star(15,42,4.5,gold)
      +path('M22 28Q26 31 32 27Q28 34 23.4 31Z',red)
      +line('M24 30Q27 31 30 29',cream,.72)+circle(24,25.5,2.24,red)
      +star(64,8,3.22,red)+star(5,6,2.7,blue)+star(53,20,2.2,gold);
    return half+at(70,106,rotate(180,half))
      +path('M1 63.7L35 49L69 42.3L35 57Z',gold)
      +at(35,53,rotate(-17.45,at(-26,0,row(9,6.5,gem(0,0,1.2,red)))))
      +rose(35,53,1.65);
  }
  const cache=new Map();
  courtArt = function(rank,suit) {
    const key=rank+suit;
    if(!cache.has(key)) {
      const content=rank==='*'?joker():rank==='A'?ace():court(rank,suit);
      cache.set(key,'<g stroke-linecap="round" stroke-linejoin="round">'+content+'</g>');
    }
    return cache.get(key);
  };
})();

;// All faces and backs are printed on the same paper. No remote images or fonts.
(() => {
  const paths = {
    H: 'M0 10C-2.8 6-10-.5-10-5A5.25 5.25 0 0 1 0-6.4A5.25 5.25 0 0 1 10-5C10-.5 2.8 6 0 10Z',
    D: 'M0 -11 8.8 0 0 11-8.8 0Z',
    S: 'M0-11C-2.8-7-10-2.4-10 2.1C-10 8-3.5 9.4-.8 4.1Q-1 8-4 10H4Q1 8 .8 4.1C3.5 9.4 10 8 10 2.1C10-2.4 2.8-7 0-11Z',
    C: 'M-1 3.5C-4 10.2-11.1 7-10.8 2.4C-10.5-2.1-6.5-3.9-3.1-2.5A5.4 5.4 0 1 1 3.1-2.5C6.5-3.9 10.5-2.1 10.8 2.4C11.1 7 4 10.2 1 3.5Q1.2 8 4.2 10H-4.2Q-1.2 8-1 3.5Z'
  };
  function pip(s,x,y,k,flip=false) {
    return `<path transform="translate(${x} ${y}) scale(${k} ${flip ? -k : k})" d="${paths[s]}"/>`;
  }
  function pips(rank,s) {
    if(rank === 'A') return pip(s,50,72,1.82);
    const n=Number(rank), ys=n<4?[29,115]:n>=9?[28,57,87,116]:n<6?[29,115]:[29,72,115];
    let list=ys.flatMap(y=>n<=3?[[50,y]]:[[31.5,y],[68.5,y]]);
    if([3,5,9].includes(n)) list.push([50,72]);
    if(n===7||n===8) list.push([50,50.5]);
    if(n===8) list.push([50,93.5]);
    if(n===10) list.push([50,42.5],[50,101.5]);
    return list.map(([x,y])=>pip(s,x,y,n>=9?.92:n>=6?1.03:1.18,y>72)).join('');
  }
  const faceCache=new Map();
  function face({rank:r,suit:s}) {
    const key=r+s;
    if(faceCache.has(key))return faceCache.get(key);
    const court=['K','Q','J','*'].includes(r)||r==='A'&&s==='S';
    const middle=court?`<g transform="translate(19 19) scale(.886 1)">${courtArt(r,s)}</g>`:pips(r,s);
    const ink=['H','D'].includes(s)||r==='*'?'var(--red)':'#141518';
    const corner=r==='*'?`<text font-family="Georgia,serif" font-size="12" text-anchor="middle" font-weight="bold" x="9" y="14" style="writing-mode:vertical-rl">JOKER</text>`:
     `<text x="11.4" y="22" text-anchor="middle" font-family="Georgia,Times New Roman,serif" font-size="25" font-weight="bold" textLength="${r==='10'?19:16.5}" lengthAdjust="spacingAndGlyphs">${r}</text>${pip(s,11.4,32,.72)}`;
    const result=`<svg viewBox="0 0 100 144" fill="${ink}" aria-hidden="true">${middle}${corner}<g transform="rotate(180 50 72)">${corner}</g></svg>`;
    faceCache.set(key,result);
    return result;
  }
  const back=`<svg viewBox="0 0 100 144" aria-hidden="true">
    <rect x="5" y="5" width="90" height="134" rx="3" fill="#9c2235"/>
    <rect x="8" y="8" width="84" height="128" rx="2" stroke="#ffeed7" fill="none" stroke-width="1.6"/>
    <g fill="none" stroke="#ffe7cf" stroke-width="1.25">
    ${Array.from({length:21},(_,i)=>{
      const x=10+i*10, d=x<=90?0:x-90;
      return `<path d="M${x-d} ${10+d}l-${Math.min(x-10,80,132-d)} ${Math.min(x-10,80,132-d)}"/>`;
    }).join('')}
    ${Array.from({length:21},(_,i)=>{
      const x=90-i*10, d=x>=10?0:10-x;
      return `<path d="M${x+d} ${10+d}l${Math.min(90-x,80,124-d)} ${Math.min(90-x,80,124-d)}"/>`;
    }).join('')}</g>
    <g transform="translate(50 72)" fill="#9c2235" stroke="#ffead4">
     <path d="M0-28 8-18 18-18 18-8 27 0 18 8 18 18 8 18 0 28 -8 18 -18 18 -18 8 -27 0 -18-8 -18-18 -8-18Z" stroke-width="2"/>
     ${Array.from({length:12},(_,i)=>`<path d="M0-19Q-9-6 0 0Q9-6 0-19Z" transform="rotate(${30*i})" fill="none"/>`).join('')}
     <circle r="4" fill="#fff2dd"/>
    </g></svg>`;
  Paper = {face,back};
})();

;// Dry, close-miked card sounds. Each short mono sample is rendered once on first use.
(() => {
  'use strict';
  const rate = 24000, tau = 2 * Math.PI;
  const bank = new Map(), channels = new Map(), playing = new Set();
  function stop() {
    for(const source of playing) {
      try{source.stop();}catch(_){}
      try{source.disconnect();}catch(_){}
    }
    playing.clear();
  }
  let context, master, enabled = true;

  function render(name) {
    const length = {
      lift: .145, land: .164, slide: .225, gather: .34, pull: .48,
      deal: .103, tick: .104, turn: .24, finish: .58,
      snap: .106, slap: .155
    }[name];
    if (typeof length !== 'number') return;
    const clip = context.createBuffer(1, Math.ceil(rate * length), rate);
    const data = clip.getChannelData(0);

    // Two low-pass filters in parallel give a band of friction noise. Slowly
    // varying pressure breaks the hiss into irregular strokes on the fibres.
    function rub(start, duration, low, high, volume, attack, decay) {
      const offset = Math.round(start * rate);
      const n = Math.min(Math.floor(duration * rate), data.length - offset);
      const a = 1 - Math.exp(-tau * low / rate), b = 1 - Math.exp(-tau * high / rate);
      let l = 0, h = 0, pressure = 1, target = 1;
      for (let i = 0; i < n; i++) {
        if (!(i % 83)) target = .48 + Math.random();
        pressure += .04 * (target - pressure);
        const noise = 2 * Math.random() - 1;
        l += a * (noise - l);
        h += b * (noise - h);
        const t = i / n;
        const env = t < attack ? t / attack : ((1 - t) / (1 - attack)) ** decay;
        data[offset + i] += (h - l) * pressure * volume * env;
      }
    }

    // Short damped resonances model flexing paper, felted impacts and wood.
    function ring(start, hz, volume, fall, bend = 0) {
      const offset = Math.round(start * rate);
      const n = Math.min(data.length - offset, Math.ceil(7 * fall * rate));
      const fade = Math.exp(-1 / (fall * rate));
      let phase = 0, amp = volume;
      for (let i = 0; i < n; i++) {
        phase += (tau / rate) * (hz + bend);
        data[offset + i] += amp * Math.min(i / 32, 1) * Math.sin(phase);
        bend *= .989;
        amp *= fade;
      }
    }

    function edge(at, v) {
      rub(at, .019, 1700, 9400, .24 * v, .04, 2);
      rub(at + .003, .04, 570, 4300, .19 * v, .045, 3);
      ring(at, 790, .045 * v, .005, 460);
      ring(at, 390, .05 * v, .008, 190);
    }
    function impact(at, v) {
      edge(at, .7 * v);
      rub(at, .069, 135, 2050, .46 * v, .055, 2.9);
      ring(at, 142, .21 * v, .016, 125);
      ring(at + .003, 225, .093 * v, .011, 127);
      rub(at + .015, .082, 700, 5600, .072 * v, .11, 2);
    }
    function chime(at, hz, v, fall) {
      ring(at, hz, .112 * v, fall);
      ring(at, hz * 2.01, .038 * v, fall * .44);
      ring(at, hz * 3.87, .013 * v, fall * .23);
      rub(at, .028, 420, 4000, .066 * v, .1, 3);
    }
    switch (name) {
      case 'lift':
        rub(0, .127, 880, 7800, .138, .36, 1.9);
        edge(.042, .64);
        edge(.058, .32);
        break;
      case 'land':
        edge(0, .55);
        impact(.009, 1);
        edge(.035, .24);
        break;
      case 'snap':
        // The bent edge springs free of the thumb, then brushes the air.
        rub(0, .043, 850, 6900, .24, .19, 2.4);
        edge(.008, .83);
        ring(.009, 345, .095, .006, 420);
        rub(.013, .091, 330, 2700, .145, .22, 1.7);
        break;
      case 'slap': {
        // A corner lands first. The rest of the sheet flattens onto cloth
        // a few milliseconds later and the far edge flexes once more.
        const flat = .0016 + .0019 * Math.random();
        const rebound = flat + .012 + .009 * Math.random();
        edge(0, 1.03);
        rub(flat, .029, 725, 7900, .62, .027, 2.65);
        rub(flat, .066, 150, 2380, .71, .037, 3.9);
        ring(flat, 115, .318, .013, 160);
        ring(flat + .001, 248, .157, .008, 237);
        ring(flat + .002, 446, .078, .005, 127);
        edge(rebound, .46);
        rub(rebound, .115, 210, 3090, .165, .09, 2.65);
        rub(rebound + .007, .053, 1170, 5900, .065, .15, 2.2);
        break;
      }
      case 'slide':
        rub(0, .2, 170, 2120, .214, .32, 1.6);
        rub(.014, .152, 1150, 6200, .083, .37, 1.8);
        break;
      case 'gather':
        rub(0, .26, 210, 3320, .176, .4, 1.7);
        for (const at of [.009, .043, .065, .112, .127, .169, .201]) {
          edge(at, .38 + Math.random() * .36);
        }
        impact(.224, .79);
        break;
      case 'pull':
        rub(0, .38, 110, 1410, .277, .78, 1.3);
        rub(.053, .303, 900, 5120, .109, .81, 1.5);
        for (const at of [.043, .141, .219, .269, .303]) edge(at, .27);
        impact(.349, .88);
        break;
      case 'deal':
        rub(0, .082, 790, 6000, .106, .22, 1.6);
        edge(.016, .57);
        ring(.028, 220, .086, .009, 135);
        break;
      case 'tick':
        rub(0, .018, 250, 5750, .152, .08, 2.5);
        ring(0, 584, .107, .014, 30);
        ring(0, 1429, .053, .008);
        break;
      case 'turn':
        chime(0, 659.26, .87, .033);
        break;
      case 'finish':
        chime(0, 493.88, 1, .061);
        chime(.092, 659.26, 1, .07);
        chime(.191, 830.61, 1.03, .072);
        break;
    }
    if (name === 'slap' || name === 'snap') {
      // Keep the attack present on small speakers without letting random
      // coincident peaks make one strike noticeably louder than the next.
      const limit = name === 'slap' ? .84 : .42;
      for (let i = 0; i < data.length; i++) data[i] = limit * Math.tanh(1.35 * data[i] / limit);
    }
    return clip;
  }

  function unlock() {
    if (!enabled) return;
    try {
      if (!context || context.state === 'closed') {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        context = new Audio({ latencyHint: 'interactive' });
        master = context.createGain();
        master.gain.value = .52;
        master.connect(context.destination);
        channels.clear();
        bank.clear();
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {
      // Gameplay remains available if the browser cannot open an audio output.
      context = master = null;
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if(!enabled)stop();
    if (enabled) unlock();
    if (master) master.gain.setTargetAtTime(enabled ? .52 : 0, context.currentTime, .006);
  }

  function play(name, pan = 0, strength = 1) {
    if (!enabled || !master || context.state !== 'running' || !(strength > 0)) return;
    if (typeof uiAudioBlocked==='function' && uiAudioBlocked()) return;
    const key = name === 'slap' || name === 'snap' ? name + Math.floor(Math.random() * 4) : name;
    let clip = bank.get(key);
    if (!clip) {
      clip = render(name);
      if (!clip) return;
      bank.set(key, clip);
    }
    // Reuse a small set of positions for the four seats and in-between movement.
    const slot = Math.round(Math.max(-1, Math.min(1, +pan || 0)) * 8);
    let output = master;
    if (slot && context.createStereoPanner) {
      output = channels.get(slot);
      if (!output) {
        output = context.createStereoPanner();
        output.pan.value = slot / 8;
        output.connect(master);
        channels.set(slot, output);
      }
    }
    const source = context.createBufferSource();
    source.buffer = clip;
    if (name !== 'turn' && name !== 'finish' && name !== 'tick') {
      source.playbackRate.value = .935 + Math.random() * .13;
    }
    if (strength !== 1) {
      const gain = context.createGain();
      gain.gain.value = Math.min(1.5, strength);
      gain.connect(output);
      output = gain;
    }
    source.connect(output);
    playing.add(source);
    source.onended=()=>{playing.delete(source);try{source.disconnect();}catch(_){}};
    try{source.start();}catch(_){source.onended();}
  }

  foley = { unlock, setEnabled, play, stop };
})();

;
// Mount only the reference surface. The real game remains the sole source of play.
if (!window.MJReal || window.MJRealBoardReady || !Element.prototype.attachShadow) return;
const getHost=id=>document.getElementById(id);
const host=document.createElement('div');
host.id='mjPortraitHost';host.hidden=true;host.dir='rtl';
const shadow=host.attachShadow({mode:'open'});
shadow.innerHTML="<style>* {box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n.surface {color-scheme:dark;--ink:#25160e;--gold:#f5d9a0;--paper:#fffaf0;--shade:#f2e6cf;--red:#bd1226;--unit:16px}\n.surface[data-paper=\"snow\"] {--shade:#f3f3ed;--paper:#fff;--red:#cd1022}\n.surface[data-paper=\"aged\"] {--shade:#e2c89d;--paper:#fff3d7;--red:#a71924}\n.surface {width:100%;height:100%;margin:0;overflow:hidden;background:#0d2825;touch-action:none}\n.surface,button {font-family:Dubai,\"Segoe UI\",Tahoma,Arial,sans-serif;color:#fff7e5;font-size:var(--unit);line-height:1.35;font-weight:600}\n.surface {user-select:none;-webkit-user-select:none;overscroll-behavior:none;--surface:min(100vw,max(56.25dvh,min(320px,74dvh)));background:#051c1b}\n.surface:before,#rug {background:url(\"/real-v12/rug.png\") center/100% 100%}\n.surface:before{content:\"\";position:absolute;inset:0;background-size:cover;filter:blur(13px) brightness(.35);opacity:.55;pointer-events:none}\n.surface[data-format=\"full\"] {--surface:100vw}\nbutton {background:none;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;outline-offset:4px;touch-action:manipulation}\nbutton:focus-visible {outline:2px solid #ffd785}\nbutton[hidden], [hidden] {display:none!important}\nbutton:not(.playing) svg,.small-icon {width:1.38em;height:1.38em;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}\nbutton:not(.playing):active {filter:brightness(.82)}\n#table,#board,#rug,#cards,#labels,#hands {position:absolute;inset:0}\n#table {overflow:hidden;isolation:isolate;width:var(--surface);margin-inline:auto;box-shadow:0 0 0 1px #916f4073,0 0 52px #000b;container-type:size}\n#board {inset:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}\n#rug:before {content:\"\";position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(255,215,139,.085),rgba(0,0,0,.01) 50%,rgba(12,6,1,.34) 98%);box-shadow:inset 0 0 25px #000a}\n@container (aspect-ratio < 4/5) {#rug{inset:auto;left:50%;top:50%;width:100cqh;height:100cqw;transform:translate(-50%,-50%) rotate(90deg)}}\n#labels,#hands {pointer-events:none}\n#labels {z-index:60}\n#hands {z-index:180}\n#cards {direction:ltr}\n.playing {position:absolute;left:0;top:0;display:block;width:100px;height:144px;margin:-72px 0 0 -50px;border-radius:5.8px;transform-origin:50% 50%;pointer-events:none;touch-action:none}\n.playing.clickable {pointer-events:auto;cursor:pointer}\n.playing.movable {pointer-events:auto;cursor:grab}\n.playing.drag {cursor:grabbing}\n.face {width:100%;height:100%;position:absolute;inset:0;border-radius:inherit;overflow:hidden;transition:transform .16s ease-out,box-shadow .18s;box-shadow:0 1.6px 0 #baa88c,1px 3px 5px #170b0369,3px 6px 11px #12100838;background:linear-gradient(117deg,#fffffe2e,transparent 45%,#a58a680e 76%,transparent),radial-gradient(ellipse at 49% 48%,var(--paper) 46%,var(--shade) 114%);border:.8px solid #b5926640}\n.face:after {position:absolute;content:\"\";inset:0;box-shadow:inset 0 0 8px #a3753430,inset 0 1px 1px #fff9;border-radius:inherit;background:repeating-linear-gradient(37deg,transparent 0px,#94663508 1px,transparent 1.7px,transparent 4px);pointer-events:none}\n.face svg {display:block;width:100%;height:100%;stroke:none;pointer-events:none}\n.fan .face {box-shadow:0 1px 0 #a8957d,-2px 3px 6px #1006004a,0 5px 16px #13050038}\n.selected .face,.lifted .face {transform:translateY(-17px);box-shadow:0 0 0 2px #f9d182,-1px 12px 15px #0006}\n.match .face {box-shadow:0 0 0 3px #fcd488,0 0 24px 4px #ffd454ab,1px 6px 12px #0008}\n.eligible .face {transform:translateY(-13px);box-shadow:0 0 0 3px #ffc14b,0 0 20px #fcb13988,0 6px 18px #0007}\n.not-target .face {filter:brightness(.7)}\n.moving .face {transition:none}\n.wood,.circle,.plaque,.tag,.chip,.bidbar {background:linear-gradient(176deg,#173b35f5,#0b2422f7);box-shadow:inset 0 1px 1px #fff2,0 3px 10px #0c0b0675;border:1px solid #c1a366a8}\n.circle {border-radius:50%;width:2.66em;height:2.66em;color:#fff0ce}\n.tools,#score {position:absolute;z-index:210;top:var(--pad);left:var(--pad)}\n.tools {display:flex;gap:.5em;direction:ltr}\n#score {right:var(--pad);left:auto;display:flex;border-radius:1em;gap:.8em;align-items:center;padding:.35em .9em .42em;font-variant-numeric:tabular-nums}\n#score span {display:flex;flex-direction:column;color:#e4c994;font-size:.87em;min-width:2.2em}\n#score b {font:700 1.38em/1.13 Georgia,serif;color:#fff7e3;min-width:2ch}\n#score i {height:1.8em;width:1px;background:#b2915a91}\n.seat,.tag,.count,#status,#controls,#toast,.gain {position:absolute;transform:translate(-50%,-50%);white-space:nowrap}\n.seat {border-radius:2em;padding:.29em .78em .34em;display:flex;align-items:center;gap:.48em;color:#ffefcc;box-shadow:0 2px 10px #0007,inset 0 1px 1px #fff2;line-height:1.1;border:1px solid #c69d6099;background:linear-gradient(#1b322eea,#0b221ef5)}\n.seat .pip {background:#eaa885;display:inline-block;width:.46em;height:.46em;border-radius:50%;box-shadow:0 0 0 .16em #eaa88526}\n.seat.partner .pip {color:#7ce8ca;background:currentColor;box-shadow:0 0 0 .15em #7ce8ca29}\n.seat.hot {background:#f8dfaa;color:#2d2012;border-color:#f9ba5c}\n.seat.hot .pip {background:#a97324;box-shadow:0 0 .4em #fab73a}\n.seat small {font-weight:400;font-size:.81em;opacity:.8}\n.tag,.count {pointer-events:none;border-radius:.62em;line-height:1.15;font-size:.86em;padding:.21em .59em .28em;border:1px solid #dfc08e99;color:#ffedcd;background:#0d2925;z-index:62}\n.count {font:700 .81em/1.25 Georgia,serif;padding:.13em .4em;min-width:1.65em;text-align:center;border-radius:2em}\n#status,#controls,#toast {z-index:202;left:50%;display:flex;justify-content:center;align-items:center;text-align:center;pointer-events:none}\n#controls,#status {gap:.36em}\n#controls button {pointer-events:auto}\n.mjWipe~#status:not(:empty){text-shadow:0 1px 2px #061d13,0 -1px 2px #061d13,1px 0 2px #061d13,-1px 0 2px #061d13,0 2px 4px #061d13}#status {text-shadow:0 2px 5px #000c;color:#fffaeb;font-size:1.07em}\n#status .dot {display:inline-block;background:#ffdb89;width:.5em;height:.5em;border-radius:50%;box-shadow:0 0 9px 2px #f3ba515c}\n#status small {font-size:.84em;font-weight:400;color:#f0e7d7}\n#status .line {height:1px;width:1.6em;background:linear-gradient(90deg,#f4cb92,transparent)}\n#status .line:last-child {transform:scaleX(-1)}\n.chip,.bidbar {border-radius:2em;min-height:2.3em;gap:.5em;padding:.32em 1em .38em}\n.bidbar {position:relative;display:flex;align-items:center;justify-content:center;gap:.72em;padding:.25em .38em .25em 1em;min-height:3.15em;background:linear-gradient(#1b443e,#0b2824);border-color:#f0c67e}\n.dial {position:relative;display:grid;place-items:center;width:2.55em;height:2.55em;background:conic-gradient(from 0turn,var(--arc-color,#f7cd7f) var(--timer,100%),#63857a4d 0);border-radius:50%;color:#ffe4a9;font-variant-numeric:tabular-nums}\n.dial:before {content:\"\";position:absolute;inset:3px;border-radius:50%;background:#102e29}\n.dial b {position:relative;font:700 1.42em/1 Arial,sans-serif}\n.dial.urgent {--arc-color:#ff835a;color:#ffbea1}\n.bidbar .take-name {display:grid;gap:.14em;text-align:right;line-height:1.15}\n.take-name small {font-weight:400;font-size:.8em;color:#d2ded4}\n#controls .chip {min-height:2.66em}\n#controls .gold {min-width:5.15em}\n.gold {color:#38281a;background:linear-gradient(173deg,#ffeabe,#e7b256);border:1px solid #ffdf9c;box-shadow:0 3px 8px #0005,inset 0 1px 0 #fff8;text-shadow:0 1px 0 #fff4}\n#toast {z-index:220;top:58%;padding:.52em 1em;border-radius:1.1em;background:#182926ed;box-shadow:0 2px 8px #0006;opacity:0}\n.gain {z-index:201;pointer-events:none;font:700 1.5em Georgia;color:#ffe799;text-shadow:0 2px 5px #130b06,0 0 8px #180f0e99;direction:ltr}\n.hand,#hands::before {background:url(\"/real-v12/hand.png\") center/contain no-repeat}\n.hand.gather,#hands::after {background-image:url(\"/real-v12/gather.png\")}\n.hand {position:absolute;transform-origin:45% 7.4%;left:0;top:0;filter:drop-shadow(4px 9px 8px #13090366)}\n.hand.gather {transform-origin:46.6% 11.1%;filter:drop-shadow(2px 4px 4px #180b075c)}\n.hand.gather:after{left:24%;width:52.7%}\n.hand {will-change:transform}\n#hands::before,#hands::after {content:\"\";position:absolute;inset:0;width:1px;height:1px;opacity:.001;background-size:contain;pointer-events:none}\n.hand::after {content:\"\";position:absolute;top:calc(100% - 1px);left:24.45%;width:51.65%;height:100%;background:linear-gradient(90deg,#c9c3c0,#d9d4d1 19%,#e5e0de 34%,#ded8d5 58%,#dad5d3 78%,#cfcac8);border-radius:0 0 30% 30%}\n.focus-pot [data-zone=\"field\"]:not(.moving) .face {filter:brightness(.82) saturate(.88)}\n.playing[data-zone=\"pot\"]:not(.moving) .face {box-shadow:0 1px 0 #d4bea4,0 2px 5px #140a025e,0 6px 12px #0002}\n.playing[data-zone=\"pot\"]:not(.moving).winner .face {box-shadow:0 1px 0 #ffedc4,0 4px 10px #1e0c016b,0 0 0 2px #f3cc80,0 0 12px #efc17844}\n.playing[data-zone=\"deck\"] .face {box-shadow:0 1px 0 #a48665,0 2.2px 0 #ffeddc,0 3.2px 0 #8e7461,0 4px 5px #180d0866}\n.playing[data-zone=\"deck\"][style] {pointer-events:none}\n#deckTag {font-size:.91em;padding:.28em .68em .32em;border-color:#d9bc80;box-shadow:0 2px 5px #02160fc7;border-radius:1em}\ndialog {color:#f4e7cd;background:linear-gradient(155deg,#1b4039,#0d2824);border:1px solid #d8b881a6;max-width:min(92vw,390px);width:100%;max-height:90dvh;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;padding:1.3em 1.4em;border-radius:1.3em;box-shadow:0 20px 60px #0008}\ndialog::backdrop {background:#031813a1;backdrop-filter:blur(4px)}\n.sheet-head {display:flex;justify-content:space-between;align-items:center;gap:.5em;margin-bottom:.8em}\nh2 {font-size:1.4em;margin:0;color:#f7d79e}\n#close {height:2.1em;width:2.1em;border-radius:100%;background:#ffffff0e}\n#content {display:grid;gap:.82em}\n#content p {margin:0;font-weight:400;font-size:.96em;line-height:1.6}\n#content h3 {margin:0;font-size:1em}\n.tabs,.row {display:flex;gap:.28em;align-items:center;justify-content:space-between}\n.tabs {background:#06171375;border-radius:.8em;padding:.25em}\n.tabs button {font-size:.94em;flex:1;min-height:2.25em;border-radius:.58em;white-space:nowrap}\n.tabs button[aria-pressed=true] {background:#e5c184;color:#251b10}\n.toggle {min-width:3.2em;border-radius:2em;border:1px solid #d9bc80;padding:.25em .7em}\n.toggle[aria-pressed=true] {background:#e5c184;color:#231709}\n.wide {min-height:2.6em;border-radius:.75em;border:1px solid #e0bb7770}\n.muted {font-size:.88em;font-weight:400;color:#c4d4ca}\n.summary {display:flex;flex-direction:column;gap:.65em}\n.summary .row {border-bottom:1px solid #fff2;padding:.4em 0}\n.summary b {color:#f3d698;font-size:1.17em}\n@container (width <= 520px){#score{gap:.53em;padding-inline:.64em}.tools{gap:.32em}.seat{padding:.32em .64em}#status small{font-size:.83em}.chip{padding-inline:.72em}.circle{width:2.55em;height:2.55em}}\n@container (height < 560px){.circle{width:2.28em;height:2.28em}#score span{flex-direction:row;gap:.4em}.chip{min-height:2em}.seat{font-size:.9em}#score {gap:.45em;padding:.35em .65em}.bidbar{min-height:2.4em;font-size:.92em}#controls .chip {min-height:2.4em;min-width:4em}}\n@container (width < 326px) {#controls {font-size:.91em}.take-name small{display:none}.bidbar{gap:.38em;padding-inline:.2em .55em}#status .line{display:none}#status{font-size:.95em}#controls button{font-size:inherit}}\n@container (height < 445px) and (aspect-ratio < 4/5){.seat{padding:.21em .5em}#score{padding:.16em .46em;gap:.3em}#score span{font-size:.76em;flex-direction:column;gap:0}#score b{font-size:1.1em}.bidbar .take-name small{display:none}.dial{width:2em;height:2em}.dial b{font-size:1.17em}#deckTag{font-size:.76em}}\n\n\n.surface {direction:rtl;text-align:center;position:relative;isolation:isolate}\n.surface:before{will-change:transform}\n#mjResumeControl,#mjConnecting{\n  position:absolute;left:var(--pad);top:calc(var(--pad) + 7.05 * var(--unit));z-index:211;\n  font-size:.87em;max-width:34%;min-height:2.65em;line-height:1.2;white-space:normal;padding:.38em .72em;\n  background:#153831;color:#ffedc0;border:1px solid #e1bb74;box-shadow:0 2px 5px #0007\n}\n#mjResumeControl{transform:translateX(-50%);white-space:nowrap;max-width:90%;min-height:0;font-size:clamp(12px,.91em,17px);padding:.24em .88em}\n#mjResumeControl:enabled{background:#ffdc8e;color:#382810}\n#mjConnecting{pointer-events:none}\n@container (height<620px){#mjConnecting{top:calc(var(--pad) + 5.93 * var(--unit));font-size:.8em}}\n@container (aspect-ratio>=4/5){#mjConnecting{left:27%;top:var(--pad);max-width:20%}}\n@media(max-aspect-ratio:9/16){.surface:before{display:none}}\n.hand::after{height:max(100%,100dvh);border-radius:0}\n.playing.moving{will-change:transform}\n#board{contain:layout style}\n.face svg{pointer-events:none}\n.seat bdi,.take-name bdi,#status bdi{max-width:6em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:inline-block;vertical-align:middle}\n.seat:not(.partner) bdi{max-width:5em}\n#status small.clock {display:inline-block;font-variant-numeric:tabular-nums;color:#f8d490}\n#status small.clock.urgent{color:#ffb283}\n#sheet p{line-height:1.55}\n#sheet .row bdi{max-width:55%;overflow-wrap:anywhere}\n#sheet .row b{white-space:nowrap}\n#content .wide{padding:.38em .85em}\n#sheet .quit{color:#ffc5b1}\n#controls .chip:disabled{opacity:.75}\n#controls #resumeReply{font-size:.91em}\n@container(width<365px){.seat bdi{max-width:4.7em}.seat.partner bdi{max-width:3.8em}.bidbar bdi{max-width:4em}.take-name{font-size:.94em}}\n@container(width<300px){#controls{gap:.2em}.bidbar bdi{max-width:3.3em}#controls .chip{min-width:0;padding-inline:.47em}}\n@media(prefers-reduced-motion:reduce){.face{transition:none!important}}\n\n.seat[data-seat]{\n  --ring:#c69b61;--badge:#162f2a;--type:#ffedc9;\n  display:flex;flex-direction:column;align-items:center;justify-content:center;\n  color:var(--type);padding:0;line-height:1.15;font-size:var(--unit);\n  box-shadow:none;border:0;gap:0;background:none;overflow:visible;opacity:1;\n}\n.seat[data-seat]:enabled{pointer-events:auto;cursor:pointer}\n.seat[data-seat]:disabled{cursor:default}\n.seat.partner{--ring:#81cfb0;--badge:#153c33}\n.seat.hot{--ring:#ffd57c;--badge:#f4d59b;--type:#382810}\n.portFace{\n  position:relative;flex:none;width:var(--avatar);height:var(--avatar);border-radius:50%;padding:2px;\n  background:linear-gradient(150deg,#fff2c2,var(--ring) 60%,#95693a);box-shadow:0 2px 7px #000b,0 0 0 2px #10291ee6;\n}\n.portPhoto{\n  position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:100%;\n  border-radius:50%;overflow:hidden;color:#fff1d2;background:radial-gradient(ellipse at top,#305c50,#092d28);\n  font-size:calc(var(--avatar)*.53);border:1.5px solid #15302a;line-height:1.1;\n}\n.portPhoto img,.portPhoto svg{width:100%!important;height:100%!important;object-fit:cover;flex:none;display:block;stroke:initial!important}\n.seat.hot .portFace{box-shadow:0 0 0 2px #153129,0 0 0 3.5px #ffd579,0 0 18px #ffb53696,0 3px 6px #0007}\n.seat.hot .portFace:after{content:'';position:absolute;right:2%;bottom:7%;width:18%;aspect-ratio:1;border-radius:50%;background:#ffd16a;border:1.5px solid #503712}\n.portTag{\n  display:flex;align-items:center;justify-content:center;font-size:.85em;\n  line-height:1.24;gap:.4em;padding:.15em .46em .2em;background:var(--badge);color:var(--type);border-radius:1.6em;\n  position:relative;margin-top:-.15em;max-width:var(--rail-width);border:1px solid var(--ring);box-shadow:0 2px 6px #0008;\n}\n.seat[data-seat] .portTag bdi{display:block;overflow:hidden;text-overflow:ellipsis;max-width:100%;white-space:nowrap;min-width:0}\n.seat[data-seat=\"2\"]{flex-direction:row;width:47%;direction:rtl;pointer-events:none}\n.seat[data-seat=\"2\"]:enabled>*{pointer-events:auto}\n.seat[data-seat=\"2\"] .portFace{z-index:1}\n.seat[data-seat=\"2\"] .portTag{padding:.34em .9em .37em 1em;margin:0 -1em 0 0;max-width:calc(100% - var(--avatar) + .9em);padding-right:1.55em;font-size:.94em}\n.seat[data-seat=\"2\"] .portTag small{flex:none;font-weight:600}\n.seat[data-seat=\"0\"] .portTag{max-width:calc(var(--avatar)*1.86)}\n.mjAction{position:absolute;z-index:61;transform:translate(-50%,-50%);width:clamp(32px,var(--avatar),48px);height:clamp(32px,var(--avatar),48px);border-color:#dfbd77bb}\nbutton.mjAction svg{width:56%;height:56%}\n.mjAction:disabled{opacity:.5;cursor:default}\n.tools{display:grid;grid-template-columns:repeat(2,max-content);place-items:center}\n.tools #mjVoice,.tools #mjDetails{position:relative;inset:auto;transform:none;width:2.55em;height:2.55em}\n.tools #mjVoice{grid-column:1;grid-row:2}\n.tools #mjVoice span{position:absolute;clip-path:inset(50%);overflow:hidden;width:1px;height:1px}\nbutton#mjVoice svg{width:1.4em;height:1.4em;color:#ffcd70}\n#mjVoice.connected{border-color:#82cdb1;color:#b0f8d5}\n#mjVoice.broadcast{color:#04291d;background:#a1ebc1;border-color:#cfffe0}\n#mjVoice.broadcast svg{color:inherit}\n.seat[data-seat] .portFace.speaking{box-shadow:0 0 0 2px #1a5343,0 0 0 4px #67ffb6,0 0 18px #68edb496}\n@container (height<560px){.tools #mjVoice,.tools #mjDetails{width:2.28em;height:2.28em}}\n.mjAction.mjClosed::after{content:'';position:absolute;top:14%;left:12%;width:75%;height:2px;background:#f2c698;transform:rotate(44deg);box-shadow:0 0 0 1px #12332e}\n.mjSticker{position:absolute;inset:-5%;z-index:5;filter:drop-shadow(0 1px 3px #061a18a1)}\n.mjSticker:not([hidden])~*{visibility:hidden}\n.portFace:has(.mjSticker:not([hidden])) .portPhoto{visibility:hidden}\n.mjArt,.mjSticker img{display:block;width:100%;aspect-ratio:1;background-size:400% 200%;background-repeat:no-repeat;object-fit:contain}\n.mjSticker .mjPhrase{position:absolute;font-size:.69em;left:50%;transform:translateX(-50%);top:-1.05em;padding:.19em .62em;color:#392912;border-radius:1em;background:#ffeac3}\n\n#board>.mjBubble{\n  pointer-events:none;position:absolute;z-index:207;transform:translateY(-100%);\n  width:max-content;max-width:var(--limit);color:#18382e;text-align:center;\n  font-size:clamp(12px,.94em,17px);font-weight:700;line-height:1.55;\n  filter:drop-shadow(0 2px 4px #0007);white-space:normal;overflow-wrap:anywhere;\n  border:1px solid #dfbd7e;border-radius:1em;background:#fff4d9;padding:.09em .68em;\n}\n#board>.mjBubble *{pointer-events:none}\n#board>.mjBubble::after{\n  position:absolute;content:'';bottom:-5px;left:var(--tip);width:8px;height:8px;\n  border:solid #dfbd7e;border-width:0 1px 1px 0;background:#fff4d9;\n  transform:translateX(-50%) rotate(45deg);box-sizing:border-box;\n}\n#board>.mjBubble .mjPhrase{\n  display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;\n  -webkit-line-clamp:var(--lines,3);min-width:0;\n}\n#board>.mjBubble.hasArt{display:flex;align-items:center;gap:.32em}\n#board>.mjBubble :is(.mjArt,img){flex:none;width:calc(var(--avatar)*.83);aspect-ratio:1;object-fit:contain}\n#board>.mjBubble[data-seat=\"2\"]{font-size:clamp(12px,.89em,17px);padding:0 .58em}\n#board>.mjBubble[data-seat=\"2\"] :is(.mjArt,img){width:1.34em}\n#board>.mjBubble:is([data-seat=\"1\"],[data-seat=\"3\"]){--lines:2}\n.surface[data-format=landscape] #board>.mjBubble[data-seat=\"0\"]{--lines:1}\n.surface[data-format=landscape] #board>.mjBubble.hasArt{padding-inline:.34em}\n.surface[data-format=landscape] #board>.mjBubble :is(.mjArt,img){width:1.34em}\n#board.narrow .count.mjAboveMessage{translate:var(--mj-dx) var(--mj-dy)}\n.eligible .face{transform:translateY(-21px)}\n#controls:has(.bidbar){margin-top:calc(-.74 * var(--unit))}\n#controls .bidbar{pointer-events:none}\n.mjVeil{position:absolute;inset:-100vmax;background:#00110e4f;z-index:230;pointer-events:auto;touch-action:none}\n@container (height<600px){.portTag{font-size:.77em}.seat[data-seat=\"2\"] .portTag small{display:none}.seat[data-seat=\"2\"] .portTag{font-size:.79em}}\n@container (width<340px){.portTag{font-size:.79em}.seat[data-seat=\"2\"] .portTag{font-size:.84em}.mjAction{width:32px;height:32px}}\n@media(hover:hover){.seat:enabled:hover .portFace{filter:brightness(1.18)}.mjAction:enabled:hover{background:#255744}}\n\n/* The ring follows the avatar when the rails move. Keep the portrait clickable. */\n#mjTurnClock {\n  --ink:#ffe6a4;--rim:#ffcc64;--base:#132f29;\n  position:absolute;inset:-3px;z-index:6;pointer-events:none;direction:ltr;isolation:isolate;\n}\n#mjTurnClock[hidden]{display:none}\n#mjTurnClock > svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#10251f;stroke-width:3.5;transform:rotate(-90deg)}\n#mjTurnClock > svg circle+circle{stroke:var(--rim);stroke-dasharray:100 100}\n#mjTurnClock > b{\n  position:absolute;right:-7%;top:-7%;display:grid;place-items:center;z-index:1;\n  width:1.78em;height:1.78em;box-sizing:border-box;border-radius:50%;\n  font-size:clamp(10px,calc(var(--avatar)*.29),15px);font-weight:800;line-height:1;\n  font-variant-numeric:tabular-nums;letter-spacing:0;text-shadow:none;\n  color:var(--ink);background:var(--base);border:1.5px solid var(--rim);\n  box-shadow:0 1px 4px #000b;\n}\n.seat[data-seat=\"1\"] #mjTurnClock > b{right:auto;left:-7%}\n#mjTurnClock.urgent{--ink:#fff4e9;--rim:#ff855b;--base:#862d19}\n#mjTurnClock.thinking > svg{animation:mjTurnWait 1s linear infinite}\n#mjTurnClock.thinking > b{padding-bottom:.38em}\n@keyframes mjTurnWait{to{transform:rotate(270deg)}}\n@media(prefers-reduced-motion:reduce){#mjTurnClock.thinking > svg{animation:none}}\n\n/* The store's transparent edges are part of the burnt and torn card art.\n   Keep the existing motion, selection glow and pointer target on the face. */\n.face>.mjJokerArt{position:absolute;inset:0;width:100%;height:100%;visibility:hidden;pointer-events:none;user-select:none}\n.face.mjJokerReady{background:none;border-color:transparent}\n.face.mjJokerReady>.mjJokerArt{visibility:visible}\n.face.mjJokerReady>svg,.face.mjJokerReady::after{display:none}\n\n.surface[data-rug]:not([data-rug=\"theme-persian\"]) {\n  background:var(--mj-base,#0e2020);\n}\n.surface[data-rug]:not([data-rug=\"theme-persian\"]):before {\n  background-color:var(--mj-wool,#422719);\n  background-image:var(--mj-room,none);\n  background-position:center;background-size:cover;\n  filter:blur(9px) brightness(.56);opacity:.78;\n}\n.surface[data-rug]:not([data-rug=\"theme-persian\"]) #rug {\n  inset:0;width:100%;height:100%;transform:none;\n  background:var(--mj-wool,#173d36);\n}\n#rug canvas{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}\n.surface[data-rug]:not([data-rug=\"theme-persian\"]) #rug:before{\n  z-index:1;background:radial-gradient(ellipse at 47% 42%,#fff0ba09,transparent 51%,#190d0436 98%);\n  box-shadow:inset 0 0 9px #130800a6;\n}\n.surface[data-rug=\"theme-oasis\"] #status,.surface[data-rug=\"theme-oasis\"] #controls{\n  text-shadow:0 1px 4px #241605,0 0 8px #241605;\n}\n.surface[data-rug=\"theme-oasis\"] #status:not(:empty){\n  background:linear-gradient(90deg,transparent,#2b281bd9 22% 78%,transparent);\n  padding:.32em 2.4em;\n}\n\n.surface {--surface:min(var(--mj-w),max(calc(.5625 * var(--mj-h)),min(320px,calc(.74 * var(--mj-h)))))}\n.surface[data-format=landscape]{--surface:100%}\n.surface[data-rotate=right],.surface[data-rotate=left]{\n  width:var(--mj-w);height:var(--mj-h);position:absolute;\n  inset:auto;top:50%;left:50%;transform:translate(-50%,-50%) rotate(var(--mj-angle))\n}\n.surface[data-rotate=right]{--mj-angle:90deg}\n.surface[data-rotate=left]{--mj-angle:-90deg}\n.surface[data-rotate=right] #board{inset:env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left) env(safe-area-inset-top)}\n.surface[data-rotate=left] #board{inset:env(safe-area-inset-left) env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom)}\n.surface:not([data-rotate=none]) #sheet{position:fixed;inset:auto;left:50%;top:50%;margin:0;transform:translate(-50%,-50%) rotate(var(--mj-angle));max-width:min(calc(.94 * var(--mj-w)),390px);max-height:calc(.92 * var(--mj-h))}\n.surface[data-format=landscape] #sheet{\n  max-width:min(calc(.93 * var(--mj-w)),620px);max-height:calc(.94 * var(--mj-h));width:calc(.93 * var(--mj-w));\n  padding:.9em 1.1em;font-size:clamp(12px,calc(var(--mj-h)*.036),17px);text-align:start\n}\n.surface[data-format=landscape] #sheet .sheet-head{margin-bottom:.5em}\n.surface[data-format=landscape] #sheet #content{gap:.55em}\n.surface[data-format=landscape] #content:has(.tabs){grid-template-columns:1fr 1fr;column-gap:1.25em;align-items:center}\n.surface[data-format=landscape] #content h3:nth-of-type(2){grid-area:1/2}\n.surface[data-format=landscape] #content [data-key=paper]{grid-area:2/2}\n.surface[data-format=landscape] #content [data-key=speed]{grid-area:4/1}\n.surface[data-format=landscape] #content .row:not(.summary .row){grid-area:3/2/5/3;gap:1em}\n.surface[data-format=landscape] #content .toggle{min-height:2.6em}\n.surface[data-format=landscape] #content .tabs button{font-size:inherit;min-height:2.48em}\n.surface[data-format=landscape] #board .tools{gap:clamp(4px,1.45cqh,10px)}\n.surface[data-format=landscape] .tools .circle,.surface[data-format=landscape] .tools #mjVoice,.surface[data-format=landscape] .tools #mjDetails,.surface[data-format=landscape] .mjAction{\n  width:clamp(33px,10cqh,49px);height:clamp(33px,10cqh,49px)\n}\n.surface[data-format=landscape] #score{min-height:clamp(34px,10cqh,49px);font-size:1em}\n.surface[data-format=landscape] .portTag{font-size:.84em}\n.surface[data-format=landscape] .seat[data-seat=\"2\"]{width:25%}\n.surface[data-format=landscape] .seat[data-seat=\"2\"] .portTag{font-size:.92em}\n.surface[data-format=landscape] #status,.surface[data-format=landscape] #controls{left:73%;margin-top:0}\n.surface[data-format=landscape] #controls .chip{font-size:1em;min-height:2.6em;padding-inline:.74em}\n.surface[data-format=landscape] #controls .bidbar{font-size:1em;gap:.55em}\n.surface[data-format=landscape] #status{font-size:1em;flex-wrap:wrap;gap:.28em;line-height:1.2;width:20%}\n.surface[data-format=landscape] #status small{flex-basis:100%;white-space:normal;font-size:.88em}\n.surface[data-format=landscape] #status .line{display:none}\n.surface[data-format=landscape] #controls:not(:has(.bidbar)):has(>:nth-child(2)){left:50%;width:100%;justify-content:space-between;padding-inline:16%}\n.surface[data-format=landscape] #controls:has(>:nth-child(3))>:nth-child(2){margin-inline-start:auto}\n.surface[data-format=landscape] #mjConnecting{top:66.5%;left:27%;transform:translate(-50%,-50%);max-width:19%;font-size:.88em}\n.surface[data-format=landscape] #toast{top:57%}\n@container (height<335px) and (aspect-ratio>1){\n .surface[data-format=landscape] .portTag{font-size:10px}\n .surface[data-format=landscape] #controls .chip{padding-inline:.58em;min-width:0}\n .surface[data-format=landscape] .bidbar .take-name small {display:none}\n .surface[data-format=landscape] #board .tools{gap:3px}\n .surface[data-format=landscape] .tools .circle,.surface[data-format=landscape] .tools #mjVoice,.surface[data-format=landscape] .tools #mjDetails{width:31px;height:31px}\n}\n/* An eight-pixel lift, independent of card scale. Only native take actions\n   get this rim. Bidding has a separate, higher lift and dims non-bidders. */\n.playing.fan.eatable:not(.drag,.lifted,.selected) .face{\n  transform:translateY(var(--mj-lift,-8px));\n  box-shadow:0 0 0 2.6px #ffdb73,0 0 11px 3px #f6b84199,0 7px 11px #10060066\n}\n.playing.fan.eatable:not(.drag,.lifted,.selected) .face:before{\n  position:absolute;inset:0;content:\"\";box-shadow:inset 0 4px 7px #ffe19d88;z-index:1;pointer-events:none\n}\n.playing.fan.selected .face{transform:translateY(-20px)}\n.playing.fan.eligible .face{transform:translateY(-23px)}\n/* Keep the vignette and the weave in the background, even when a room\n   replaces the transformed Persian rug with a flat canvas mid-session. */\n#rug {isolation:isolate;z-index:0}\n#rug, #rug::before, #rug::after, #rug * {pointer-events:none!important}\n#board {z-index:1}\n\n\n.tools #mjDetails{grid-column:2;grid-row:2;color:#f6df9d;border-color:#d9bd779e}\n#mjDetails span{font:800 1.55em/1 var(--fb,Arial,sans-serif);pointer-events:none}\n#sheet[data-page=details]{\n  color:#fff1d2;background:linear-gradient(150deg,#234c3d,#0f2b22);\n  border:1px solid #d8bc7d99;box-shadow:0 15px 45px #0006;direction:rtl;\n  font-family:var(--fb,Arial,sans-serif);padding:15px 16px 16px;overscroll-behavior:contain\n}\n#sheet[data-page=details] .sheet-head{margin:0 0 11px}\n#sheet[data-page=details] #title{font:700 20px/1.45 var(--fb,Arial,sans-serif);color:#f9dfa1}\n#sheet[data-page=details] #close{width:42px;min-height:42px;border:1px solid #d4bd8155;border-radius:13px;color:#ffe5aa}\n#sheet[data-page=details] #content{gap:12px;text-align:start}\n.uiSessionDetailGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0}\n.uiSessionDetailGrid>div{padding:8px 6px;text-align:center;border:1px solid #c7b57d33;border-radius:11px;background:#061d173b}\n.uiSessionDetailGrid dt{font-size:12px;font-weight:500;color:#c6d5c4;margin-bottom:3px}\n.uiSessionDetailGrid dd{font-size:15px;font-weight:800;line-height:1.4;margin:0;color:#fff0ca}\n#content .uiSessionOrder h3{font-size:14px;line-height:1.55;margin:0 0 8px}\n.uiSessionOrder h3 span{font-size:12px;color:#e8d29c;font-weight:700;margin-inline-start:4px}\n.uiSessionRankPattern{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none;direction:rtl}\n.uiSessionRankPattern li{display:grid;place-items:center;min-width:27px;min-height:32px;padding:4px 6px;border:1px solid #d9c28b55;border-radius:8px;background:#f5eadb;color:#1b3b2d;font-weight:800;font-size:13px}\n.uiSessionRankPattern li.isPicture{background:#ebcc8e;color:#173c2b;min-width:37px;font-size:11px}\n#content .uiSessionPatternNote,#content .uiSessionDetailsLive{font-size:12px;line-height:1.65;color:#cedccf;margin:8px 0 0}\n#content .uiSessionDetailsLive{grid-column:1/-1;color:#e5cf99;text-align:center;border-top:1px solid #d5be8133;padding-top:10px;margin-top:0}\n.surface[data-format=landscape] #sheet[data-page=details]{padding:8px 14px 10px}\n.surface[data-format=landscape] #sheet[data-page=details] .sheet-head{margin-bottom:6px}\n.surface[data-format=landscape] #sheet[data-page=details] #content{grid-template-columns:1fr 1.1fr;align-items:start;gap:9px 14px}\n.surface[data-format=landscape] .uiSessionDetailGrid{gap:5px}\n.surface[data-format=landscape] .uiSessionDetailGrid>div{padding:4px}\n.surface[data-format=landscape] .uiSessionDetailGrid dt{margin:0}\n.surface[data-format=landscape] .uiSessionDetailGrid dd{font-size:13px}\n.surface[data-format=landscape] .uiSessionRankPattern li{min-height:27px}\n.surface[data-format=landscape] #content .uiSessionDetailsLive{padding-top:6px}\n.surface[data-format=landscape] #content .mjDetailsUnavailable{grid-column:1/-1}\n@container (height<620px){\n  #sheet[data-page=details] .sheet-head{margin-bottom:5px}\n  #sheet[data-page=details] #content{gap:8px}\n  .uiSessionDetailGrid>div{padding:5px}\n  .uiSessionDetailGrid{gap:5px}\n}\n\r\n\n</style><div class=\"surface\" dir=\"rtl\">\n<svg width=\"0\" height=\"0\" aria-hidden=\"true\" style=\"position:absolute\"><defs>\n  <symbol id=\"i-menu\" viewBox=\"0 0 24 24\"><path d=\"M4 6h16M4 12h16M4 18h16\"/></symbol>\n  <symbol id=\"i-close\" viewBox=\"0 0 24 24\"><path d=\"M6 6l12 12M6 18L18 6\"/></symbol>\n  <symbol id=\"i-sound\" viewBox=\"0 0 24 24\"><path d=\"M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 010 8M19 5a10 10 0 010 14\"/></symbol>\n  <symbol id=\"i-muted\" viewBox=\"0 0 24 24\"><path d=\"M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6l-6 6\"/></symbol>\n  <symbol id=\"i-deck\" viewBox=\"0 0 24 24\"><rect x=\"7.7\" y=\"3\" width=\"12\" height=\"16.5\" rx=\"2\" transform=\"rotate(9 13 11)\"/><path d=\"M5 7 3 6.8a1 1 0 0 0-1 .9l1 13q.1 1 1 1l10-.7\"/></symbol>\n</defs></svg>\n<main id=\"table\" aria-label=\"طاولة مجابيد\">\n  <div id=\"rug\"></div>\n  <div id=\"board\">\n    <div id=\"cards\" dir=\"ltr\"></div>\n    <div id=\"hands\" aria-hidden=\"true\"></div>\n    <div id=\"labels\"></div>\n    <div class=\"tools\">\n      <button id=\"menu\" class=\"circle\" aria-label=\"خيارات المجلس\" title=\"خيارات المجلس\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 6h16M4 12h16M4 18h16\"/></svg></button>\n      <button id=\"sound\" class=\"circle\" aria-label=\"كتم الصوت\" title=\"كتم الصوت\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9v6h4l5 4V5L7 9zM16 8a6 6 0 010 8M19 5a10 10 0 010 14\"/></svg></button>\n    </div>\n    <button id=\"score\" class=\"plaque\" aria-label=\"تفاصيل النقاط\">\n      <span>لنا<b dir=\"ltr\" id=\"us\">0</b></span><i></i><span>لهم<b dir=\"ltr\" id=\"them\">0</b></span>\n    </button>\n    <div id=\"deckTag\" class=\"tag\"></div>\n    <div id=\"status\" role=\"status\" aria-live=\"polite\"></div>\n    <div id=\"controls\"></div>\n    <button id=\"mjDetails\" type=\"button\" class=\"circle\" title=\"تفاصيل الجلسة\" aria-label=\"تفاصيل الجلسة، التوزيع والجواكر وطريقة الرص\" aria-controls=\"sheet\" aria-haspopup=\"dialog\" aria-expanded=\"false\"><span aria-hidden=\"true\">!</span></button>\n    <div id=\"toast\"></div>\n  </div>\n</main>\n<dialog id=\"sheet\" aria-labelledby=\"title\">\n  <div class=\"sheet-head\"><h2 id=\"title\">خيارات المجلس</h2><button id=\"close\" aria-label=\"إغلاق\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M6 6l12 12M6 18L18 6\"/></svg></button></div>\n  <section id=\"content\"></section>\n</dialog>\n</div>";
const surface=shadow.querySelector('.surface');

const MJ={
  ranks:['2','3','4','5','6','7','8','9','10','J','Q','K','A'],
  score:cards=>cards.reduce((sum,c)=>sum+(c.rank==='*'?50:['10','J','Q','K','A'].includes(c.rank)?10:0),0),
  moves:s=>s&&!s.spectating?webActions(s).moves:[]
};
const safeText=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function htmlName(s,p){return safeText(s.players[p]?.name||'لاعب')}
function visualPacket(before,after,from,p,previous){
  const gainCards=after.piles[p].filter(c=>!previous.has(c.id)&&from.has(c.id));
  const positions=new Set(gainCards.map(c=>c.id));
  const pending=before.bid.cards.filter(c=>!positions.has(c.id)&&from.has(c.id));
  return pending.concat(gainCards);
}

;
/* Presentation adapter for the browser board. No action dispatch, mutable host
 * references, timers, DOM writes or inference of private opponent faces. */
const mjSnapshotAdapter=(()=>{
  const localGames=new WeakMap();
  let nextMatch=0;
  const strings=new Map();
  function numberId(raw){
    // The actual local deck starts at id 0. The board reserves 0 for "no selection".
    const n=Number(raw);
    if(Number.isSafeInteger(n)&&n>=0&&n<1000000&&String(n)===String(raw))return n+1;
    const key=String(raw);
    if(!strings.has(key))strings.set(key,1000001+strings.size);
    return strings.get(key);
  }
  const suits={'♣':'C','♠':'S','♥':'H','♦':'D',S:'S',C:'C',H:'H',D:'D'};
  const rankNameOf=n=>({11:'J',12:'Q',13:'K',14:'A',99:'*'})[n]||String(n);
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=1024?n:0;
  const points=cards=>cards.reduce((sum,c)=>sum+(c.rank===99?50:c.rank>=10?10:0),0);
  const hidden=(bucket,i)=>({id:-((bucket+1)*2048+i+1),hidden:true,rawId:null,suit:'S',rank:'?'});
  const backs=(bucket,n)=>Array.from({length:count(n)},(_,i)=>hidden(bucket,i));
  function open(id){
    const node=document.getElementById(id);
    return !!node&&!node.hidden&&!node.classList.contains('hidden');
  }
  function table(stake,owner,cards,prior,seat){
    // capturePiles ids are public and ordered from the exposed top down.
    const ids=new Set(cards.map(c=>c.id)),held=new Set(),sources=[];
    for(const claim of stake.capturePiles||[]){
      const p=seat(claim.pid);
      if(p<0)continue;
      const group=[];
      for(const raw of claim.ids||[]){
        const id=numberId(raw);if(!ids.has(id)||held.has(id))continue;
        held.add(id);group.push({id,p,depth:group.length});
      }
      sources.push(...group.reverse());
    }
    const same=prior?.bid?.table?.throws?.every(x=>ids.has(x.id));
    if(!sources.length&&same){
      for(const x of prior.bid.table.base)if(x.p>=0&&ids.has(x.id)){
        held.add(x.id);sources.push({...x});
      }
    }
    // Older servers may omit capturePiles. Identify an exposed run from
    // a known top and the decrease in the owner's visible packet count.
    if(!sources.length&&prior&&!same){
      for(const pile of prior.piles){
        const p=prior.piles.indexOf(pile),top=pile.at(-1);
        if(!top||!ids.has(top.id))continue;
        const start=cards.findIndex(c=>c.id===top.id);
        const run=[top.id];
        for(let j=1;j<pile.length;j++){
          const c=pile.at(-1-j);
          if(!c||c.hidden||!ids.has(c.id)||cards[start+j]?.id!==c.id)break;
          run.push(c.id);
        }
        run.forEach((id,depth)=>{held.add(id);sources.push({id,p,depth});});
      }
    }
    const loose=cards.filter(c=>!held.has(c.id));
    if(!loose.length)return null;
    // Only the played cards are appended in bidding order. Field cards may
    // retain a 'by' value from earlier turns and are never inferred from it.
    let start=loose.length-1;
    if(same){
      const index=loose.findIndex(c=>c.id===prior.bid.table.throws[0]?.id);
      if(index>=0)start=index;
    }else if(Number.isInteger(stake.grabs)){
      start=Math.max(0,loose.length-1-stake.grabs);
    }else if(prior){
      const known=new Set(prior.field.map(c=>c.id));
      const first=loose.findIndex(c=>!known.has(c.id));
      if(first>=0)start=first;
    }
    const field=loose.slice(0,start).map((c,i)=>({id:c.id,p:-1,depth:start-i-1}));
    const base=field.concat(sources);
    if(!base.length)return null;
    const thrown=loose.slice(start).map(c=>{
      const old=same&&prior.bid.table.throws.find(x=>x.id===c.id);
      return {id:c.id,p:c===loose.at(-1)?owner:old?old.p:c.by??owner};
    });
    return {base,lead:base[0].p,throws:thrown};
  }
  function onlinePile(p,total,top,prior,settle,bid){
    if(!total)return [];
    const old=prior?.piles[p]||[];
    // Keep the actual cards on a settlement. Replacing them by anonymous
    // backs here would sever the identity connecting throw, sweep and pile.
    const won=!bid&&prior&&(settle?.owner===p&&settle.seq!==prior.settleSeq||
      prior.bid?.owner===p&&total>old.length);
    const gains=new Map();
    if(won){
      for(const c of prior.bid?.cards||[])gains.set(c.id,c);
      if(settle?.owner===p && settle.seq!==prior.settleSeq)
        for(const c of settle.cards)gains.set(c.id,c);
    }
    // The public pile top is definitive, including a natural card above
    // a buried joker, even when the server sends actions in play order.
    if(top){gains.delete(top.id);gains.set(top.id,top);}
    const suffix=[...gains.values()].slice(-total);
    const prefix=Array.from({length:total-suffix.length},(_,i)=>{
      const existing=old[i];
      if(existing&&!gains.has(existing.id))return {...existing};
      return hidden(p+5,i);
    });
    return prefix.concat(suffix);
  }
  function make(previous){
    const online=open('onl');
    const finale=online&&window.MajabeedFinale?.presentation()?.view;
    if(online){
      if(typeof ONL==='undefined'||!ONL.active||(!finale&&ONL.status!=='playing')||!ONL.view||
        open('oOver')||open('onlWait'))return null;
    }else if(!open('game')||open('results')||typeof G==='undefined'||G.players?.length!==4)return null;
    const src=online?(finale||ONL.view):G;
    if((!finale&&!['turn','waqf'].includes(src.phase))||!Array.isArray(src.field))return null;
    const order=online?src.seats:[0,1,2,3];
    if(!Array.isArray(order)||![2,4].includes(order.length)||new Set(order).size!==order.length)return null;
    const duel=order.length===2, meIndex=online?order.indexOf(ONL.you):0, start=Math.max(meIndex,0);
    const pids=[null,null,null,null];
    order.forEach((pid,i)=>{pids[(i-start+order.length)%order.length*(duel?2:1)]=pid;});
    const seat=pid=>pid==null?-1:pids.indexOf(pid);
    const seated=!online||(!ONL.spectateOnly&&meIndex>=0&&src.me===ONL.you&&
      (!src.viewerStatus||src.viewerStatus==='seated')&&
      (typeof uiOnlineCanPlay==='function'?uiOnlineCanPlay():!!src.humans?.includes(ONL.you)));
    const spectating=!seated;
    if(!online&&!localGames.has(src))localGames.set(src,++nextMatch);
    const identity=online?JSON.stringify(['online',ONL.room,ONL.generation,ONL.sessionMatch,pids,seated]):
      'local-'+localGames.get(src);
    const prior=previous?.identity===identity?previous:null;
    const card=c=>{
      const by=seat(c.by);
      return {id:numberId(c.id),rawId:c.id,suit:suits[c.suit]||'S',rank:rankNameOf(c.rank),
        ...(by>=0?{by}:{}),...(typeof c.jokerSkin==='string'?{jokerSkin:c.jokerSkin}:{})};
    };
    const hiddenScore=online?src.hideScore===true:src.opts?.hideScore===true;
    const hands=[],piles=[],players=[],field=src.field.map(card);
    const deck=backs(0,online?src.deckCount:src.deck.length);
    const active=src.waqf||(!online&&src._captureView)||null;
    const pending=!!active&&!src.waqf;
    const last=online?src.lastSettle:null;
    const settle=last&&seat(last.holder)>=0?{owner:seat(last.holder),seq:last.seq,
      rank:rankNameOf(last.rank),cards:(last.cards||[]).map(card)}:null;
    for(let p=0;p<4;++p){
      const pid=pids[p],empty=pid==null;
      if(empty){hands.push([]);piles.push([]);players.push({pid:null,name:'',score:0,count:0,handCount:0,empty:true});continue;}
      const local=online?null:src.players[p],raw=online?src.piles?.[pid]:null;
      const hand=p===0&&seated?(online?src.myHand||[]:local.hand).map(card):
        backs(1+p,online?src.handCounts?.[pid]:local.hand.length);
      hands.push(hand);
      const pile=online?onlinePile(p,count(raw?.count),raw?.top?card(raw.top):null,prior,settle,active):local.pile.map(card);
      piles.push(pile);
      const name=String((online?src.names?.[pid]:local.name)||(p===0&&seated?'أنت':'لاعب'));
      const score=hiddenScore?null:online?(Number.isFinite(raw?.points)?raw.points:0):points(local.pile);
      players.push({pid,name,score,count:pile.length,handCount:hand.length,empty:false});
    }
    // Automatic play after a timeout still accepts the same manual moves as the stock table.
    const meCanPlay=!finale&&seated&&(!online||!ONL.paymentPending&&ONL.stateReady!==false);
    const now=Date.now(),offset=online&&Number.isFinite(ONL.offset)?ONL.offset:0;
    let bid=null,canBid=false;
    if(active){
      const cards=(active.contested||[]).map(card);
      const owner=seat(active.holder??src.lastEater);
      if(owner<0||cards.length<2)return null;
      const positions=table(active,owner,cards,prior,seat);
      if(!positions)return null;
      const rank=active.rank!=null?rankNameOf(active.rank):cards.find(c=>c.rank!=='*')?.rank;
      if(!rank)return null;
      const done=!!(active.done||active.endgameGrabbed);
      // oTick displays five seconds of the six-second server deadline.
      const left=online?(active.deadline-offset-now-1000)/1000:active.t;
      const seconds=done?0:pending||!Number.isFinite(left)?5:Math.min(5,Math.max(0,left));
      const deadline=online&&Number.isFinite(active.deadline)?active.deadline-offset-1000:now+seconds*1000;
      const eligible=online?src.canBid===true:!active.endgame||active.onlyBidder==null||active.onlyBidder===0;
      canBid=meCanPlay&&eligible&&!pending&&!done&&owner!==0&&hands[0].some(c=>c.rank==='*'||c.rank===rank);
      bid={owner,rank,cards,table:positions,seconds,deadline,pending,done,canBid,endgame:!!active.endgame};
    }else if(src.phase==='waqf')return null;
    const turn=bid?bid.owner:seat(src.turn);
    if(turn<0)return null;
    const myTurn=meCanPlay&&!bid&&turn===0&&(online||!src.busy);
    const turnDeadline=online?Number(src.turnDeadline)-offset:src.turnDL;
    const feltKey=online?JSON.stringify([ONL.room,ONL.sessionMatch||ONL.generation]):identity;
    return {identity,feltKey,online,players,teams:!duel&&(online?src.mode:src.opts?.mode)==='team',duel,spectating,
      hands,piles,deck,field,bid,turn,over:false,hiddenScore,meCanPlay,canBid,myTurn,
      turnDeadline:Number.isFinite(turnDeadline)?turnDeadline:null,
      lastEater:seat(src.lastEater??last?.holder),settle,settleSeq:settle?.seq??null};
  }
  function origin(before,after){
    if(!before||!after||before.identity!==after.identity)return before;
    const known=new Set((before.bid?.cards||before.field).map(c=>c.id));
    const actions=after.bid?after.bid.table.throws.map(t=>({p:t.p,card:after.bid.cards.find(c=>c.id===t.id)})):
      after.field.map(c=>({p:c.by,card:c}));
    const hands=before.hands.slice();let changed=false;
    for(const {p,card} of actions){
      if(!card||known.has(card.id)||!hands[p]||hands[p].some(c=>c.id===card.id))continue;
      // Unknown hand slots are counted from the left. Peel from the right,
      // keeping every remaining back's stable id across the play.
      let slot=hands[p].length-1;
      while(slot>=0&&!hands[p][slot].hidden)slot--;
      if(slot<0)continue;
      hands[p]=hands[p].slice();hands[p][slot]={...card};changed=true;
    }
    return changed?{...before,hands}:before;
  }
  function settlement(before,after){
    if(!before?.bid||!after||before.identity!==after.identity||after.bid)return before;
    const latest=after.settle && after.settleSeq!==before.settleSeq?after.settle:null;
    const p=latest?.owner??(after.lastEater>=0?after.lastEater:before.bid.owner);
    const known=new Set([...before.bid.cards,...before.field,...before.piles[p]].map(c=>c.id));
    const extra=(latest?.cards||after.piles[p]).filter(c=>!c.hidden&&!known.has(c.id));
    if(!extra.length&&p===before.bid.owner)return before;
    const hands=before.hands.slice(),throws=before.bid.table.throws.slice();
    for(const c of extra){
      const actor=c===extra.at(-1)?p:c.by??p;
      const index=hands[actor].findIndex(o=>o.id===c.id);
      if(index>=0)hands[actor]=hands[actor].filter((_,i)=>i!==index);
      else if(hands[actor].at(-1)?.hidden)hands[actor]=hands[actor].slice(0,-1);
      throws.push({id:c.id,p:actor});
    }
    return {...before,turn:p,hands,canBid:false,bid:{...before.bid,owner:p,done:true,canBid:false,
      cards:before.bid.cards.concat(extra),table:{...before.bid.table,throws}}};
  }
  return {make,origin,settlement};
})();
function makeSnapshot(previous){return mjSnapshotAdapter.make(previous);}
function snapshotOrigin(before,after){return mjSnapshotAdapter.origin(before,after);}
function snapshotSettlement(before,after){return mjSnapshotAdapter.settlement(before,after);}

;
// The realistic table projects the original hand. Authorize each input against
// the live game again at release, including a grab arriving during a drag.
function webRankOf(value) {
  return value === JOKER ? '*' : ({11:'J',12:'Q',13:'K',14:'A'})[value] || String(value);
}
function webActions(s) {
  const result = {moves:[],pass:false};
  if (!s || s.over || s.spectating || s.meCanPlay === false || !s.hands?.[0]) return result;
  const online = s.online;
  const v = online ? ONL.view : G;
  if (!v) return result;
  if (online) {
    if (!ONL.active || ONL.status !== 'playing' || ONL.paymentPending || ONL.stateReady === false ||
        !uiOnlineCanPlay() ||
        window.UISessionReturn?.blocked('majabeed')) return result;
    if (s.players?.[0]?.pid != null && s.players[0].pid !== ONL.you) return result;
  } else if (!G.players?.[0]) return result;
  const hand = online ? v.myHand : G.players[0].hand;
  if (!hand) return result;
  const visibleHand = new Map(s.hands[0].map(c => [c.rawId,c]));
  const who = online ? ONL.you : 0;
  const w = v.waqf;
  if (v.phase === 'waqf') {
    if (!s.bid || s.canBid === false || !w || w.done || w.endgameGrabbed || w.holder === who) return result;
    if (online ? (!v.canBid || !Number.isFinite(w.deadline) || oNow()>=w.deadline)
               : (w.endgame && w.onlyBidder != null && w.onlyBidder !== who)) return result;
    for (const item of hand) {
      const card = visibleHand.get(item.id);
      if (card && (item.rank === w.rank || item.rank === JOKER)) {
        result.moves.push({kind:'bid',card,rank:webRankOf(w.rank)});
      }
    }
    return result;
  }
  if (s.bid || s.myTurn === false || v.phase !== 'turn' || v.turn !== who ||
      (!online && (G.busy || G.autoPass))) return result;
  // The local game queues its own pass. A second pass would skip a seat.
  result.pass = !!(online && v.canPass);
  const allowPartner = online ? v.allowPartner : turnState(0).allowPartner;
  const field = new Set(v.field.map(c => c.rank));
  if (field.size > 1) field.delete(JOKER);
  const pileTargets = [];
  for (let seat = 1; seat <= 3; ++seat) {
    const pid = online ? s.players?.[seat]?.pid : seat;
    if (pid == null || pid === who || (online && !v.seats.includes(pid))) continue;
    const top = online ? v.piles[pid]?.top : pileTop(G.players[seat]);
    if (!top) continue;
    const partner = online
      ? v.mode === 'team' && v.seats.indexOf(pid) % 2 === v.seats.indexOf(who) % 2
      : G.opts.mode === 'team' && !isOpp(0,seat);
    if (partner && !allowPartner) continue;
    pileTargets.push({seat,partner,rank:top.rank});
  }
  for (const item of hand) {
    const card = visibleHand.get(item.id);
    if (!card) continue;
    const start = result.moves.length;
    const joker = item.rank === JOKER;
    for (const rank of field) {
      if (joker || item.rank === rank) result.moves.push({
        kind:'take',card,rank:webRankOf(rank),target:-1,rawRank:rank
      });
    }
    for (const {seat,partner,rank} of pileTargets) {
      if (joker || item.rank === rank) result.moves.push({
        kind:'take',card,rank:webRankOf(rank),target:seat,partner
      });
    }
    // Online follows the #oThrow button. Training additionally allows
    // choosing between a partner capture and a discard in specific hands.
    if (online ? (!joker && result.moves.length === start) : throwAllowed(0,item).ok) {
      result.moves.push({kind:'throw',card,rank:card.rank});
    }
  }
  return result;
}

function webAct(s,move) {
  if (!move?.card) return false;
  const legal = webActions(s).moves.find(m => m.kind === move.kind &&
    m.card.id === move.card.id && m.card.rawId === move.card.rawId &&
    m.rank === move.rank && m.target === move.target);
  if (!legal) return false;
  const {kind,card,target,rawRank} = legal;
  if (s.online) {
    const cardId = card.rawId;
    // oAction is the normal, guarded player action. No substitute for a
    // server acknowledgement and no optimistic edits to the visible state.
    const action = kind !== 'take' ? {t:kind,cardId} : target === -1 ?
      {t:'eat',cardId,rank:rawRank} : {t:'steal',cardId,from:s.players[target].pid};
    oAction(action);
    ONL.sel = null;
    return true;
  }
  const raw = G.players[0].hand.find(c => c.id === card.rawId);
  if (!raw) return false;
  if (kind === 'bid') {
    humanBid(raw);
    return true;
  }
  // Select via the original training card so the stock controls update.
  const doc = window.document;
  if (G.sel?.id !== raw.id) {
    const stock = Array.from(doc.getElementById('hand')?.children || [])
      .find(n => n.dataset.id === String(raw.id));
    if (!stock?.onclick) return false;
    tableAudio.selectCard(stock);
  }
  if (G.sel?.id !== raw.id || G.phase !== 'turn' || G.turn !== 0 || G.busy) return false;
  if (kind === 'throw') {
    const button = doc.getElementById('throwBtn');
    if (!button || button.disabled) return false;
    button.click();
  } else if (target === -1) humanEatField(rawRank);
  else humanSteal(target);
  return true;
}
function webPass(s) {
  if (!webActions(s).pass) return false;
  oAction({t:'pass'});
  return true;
}
function webTimer(s) {
  if (!s || s.over || s.bid?.done) return null;
  if (s.online) {
    const v = ONL.view;
    if (!ONL.active || !v || ONL.status !== 'playing' || ONL.paymentPending) return null;
    const bid = v.phase === 'waqf';
    if (!!s.bid !== bid || (!bid && v.phase !== 'turn')) return null;
    // The transport can move on one frame before the board. A deadline belongs
    // to a player id, not a fixed screen position (especially in a duel).
    if (s.players[s.turn]?.pid !== (bid ? v.waqf?.holder : v.turn)) return null;
    const deadline = bid ? v.waqf?.deadline : v.turnDeadline;
    if (!Number.isFinite(deadline) || deadline <= 0 || (bid && (v.waqf.done || v.waqf.endgameGrabbed))) return null;
    // Drive the dial to the true deadline. The last second is a visual grace period.
    return Math.max(0,Math.min(bid ? 6 : 10,(deadline - oNow()) / 1000));
  }
  if (s.bid) {
    const w = G.waqf;
    if (G.phase !== 'waqf' || !w || w.done || w.endgameGrabbed || !Number.isFinite(w.t)) return null;
    return Math.max(0,w.t);
  }
  return G.phase === 'turn' && !G.busy && G.turn === s.turn && G.turn === 0 && Number.isFinite(G.turnDL)
    ? Math.max(0,(G.turnDL - Date.now()) / 1000) : null;
}
// Training bots are scheduled by the engine without a published turn deadline.
function webBotThinking(s) {
  return !s.online && !s.over && !s.bid && G.phase === 'turn' && !G.busy &&
    G.turn === s.turn && !!G.players[s.turn]?.isBot;
}
function webSound(s,enabled) {
  if (typeof enabled === 'boolean' && enabled !== !muted) {
    window.document.getElementById(s?.online ? 'oSnd' : 'sndBtn')?.click();
  }
  return !muted;
}

;
// Every visible card retains its identity while moving between seats.
const el = id => shadow.getElementById(id);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(x,y,k)=>x+(y-x)*k;
const rad=a=>a*Math.PI/180;
const noise=id=>Math.sin(id*17.343+7)*.5+Math.sin(id*8.7214)*.5;
const seats=[0,1,2,3], names=['أنت','ناصر','فهد','سعد'];
const rankName=r=>({'*':'جوكر',A:'إكّة',K:'شايب',Q:'بنت',J:'ولد'})[r]||r;
const cardName=card=>rankName(card.rank)+(card.rank==='*'?'':' '+({S:'سبيت',D:'ديمن',H:'هاص',C:'شيريا'})[card.suit]);
// Rotate inside the game when the phone is locked. Keep a natural landscape
// viewport upright, including the notch, and follow the next physical turn.
let requestedDirection=null,previousWide=null;
function chooseDirection(format){
  requestedDirection=format;
  resizeTable();
}
function applyDirection(){
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  const wide=w>h;
  const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
  if(mobile&&previousWide!==null&&wide!==previousWide)requestedDirection=null;
  previousWide=wide;
  const format=requestedDirection||(wide&&mobile?'landscape':'portrait');
  const landscape=format==='landscape';
  // Manual upright on a wide desktop remains a centered portrait table.
  const rotated=landscape&&!wide?'right':!landscape&&wide&&mobile?'left':'none';
  opts.format=format;
  surface.dataset.format=format;
  surface.dataset.rotate=rotated;
  if(rotated==='none')delete host.dataset.mjTurn;
  else host.dataset.mjTurn=rotated;
  surface.style.setProperty('--mj-w',(rotated==='none'?w:h)+'px');
  surface.style.setProperty('--mj-h',(rotated==='none'?h:w)+'px');
  if(sheet.open)for(const button of content.querySelectorAll('[data-key="format"] button')){
    button.setAttribute('aria-pressed',String(button.dataset.value===format));
  }
}
function fingerPosition(e,r){
  switch(surface.dataset.rotate){
    case 'right':return {x:e.clientY-r.top,y:r.right-e.clientX};
    case 'left':return {x:r.bottom-e.clientY,y:e.clientX-r.left};
    default:return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
}
// The short dimension limits the height of each trick. Leave room for a
// raised bid card, both opponent piles and a line of independent touch controls.
function wideLayout(W,H){
  const em=clamp(Math.min(H*.034,W*.021),11.5,19.5);
  const pad=clamp(H*.023,6,24);
  const cardW=Math.min(H*.117,W*.072,116),backW=cardW*.82;
  const humanW=Math.min(H*.19,W*.117,184),fanY=H-humanW*.316;
  const fieldY=H*.381,stack=cardW*.94;
  const deck={x:W*.105,y:H*.79,w:cardW*1.34,a:-7};
  const piles=[
    {x:W*.891,y:deck.y,w:stack,a:88},
    {x:W*.837,y:H*.4,w:stack,a:-5},
    {x:W*.679,y:H*.104,w:stack,a:92},
    {x:W*.163,y:H*.4,w:stack,a:5}
  ];
  const spots=[
    {x:W*.5,y:fanY,a:0},
    {x:W+.06*backW,y:H*.478,a:-90},
    {x:W*.5,y:-.17*backW,a:180},
    {x:-.06*backW,y:H*.478,a:90}
  ];
  const labels=[[W*.5,H*.663],[W*.922,H*.481],[W*.5,H*.12],[W*.078,H*.481]];
  const pot={x:W*.5,y:fieldY,w:cardW*1.06,a:0};
  return {W,H,wide:true,narrow:false,short:H<530,small:W<560,em,pad,cardW,humanW,backW,fanY,fieldY,deck,piles,spots,labels,pot,statusY:H*.665};
}
function priorityHand(cards){
  if(!cards.length||cards[0].hidden)return cards.slice();
  const wrapped=cards.map(card=>({card,rank:card.rank==='*'?99:MJ.ranks.indexOf(card.rank)+2}));
  // The same stable order as training & online. No change to the deck or IDs.
  return sortHandPriority(wrapped).map(item=>item.card);
}

const size=()=> {
  const W=el('board').clientWidth,H=el('board').clientHeight,q=W/H;
  if(surface.dataset.format==='landscape')return wideLayout(W,H);
  const narrow=q<.79,short=H<500,small=W<520;
  const em=clamp(Math.min(H*.025,W*.038),short?11.5:13,19.5);
  const pad=Math.max(7,Math.min(W*.049,H*(short?.018:.042),46));
  const cardW=Math.min(narrow?W*.14:W*.078,narrow?H*.071:H*.117,126);
  const humanW=Math.min(W*.235,H*.205,204);
  const backW=Math.min(cardW*.91,W*.105);
  const fanY=H-humanW*.405;
  const fieldY=H*(narrow?.394:short?.405:.422);
  const deck={x:W*(narrow?.158:.133),y:H*(narrow?.682:short?.71:.727),w:cardW*(narrow?1.35:1.21),a:-7};
  // The displayed seats and hands share the same coordinate system and origin as card throws.
  const stackW=cardW*(narrow?.94:.88),rail=narrow?.09:.072;
  const piles=[
    {x:narrow?W*.845:W*.82,y:deck.y,w:stackW,a:88},
    {x:W*(narrow?.91:.85),y:H*(narrow?.393:.412),w:narrow?cardW*.8:stackW,a:-4},
    {x:W*(narrow?.50:.652),y:H*(narrow?.183:.147),w:stackW,a:92},
    {x:W*(narrow?.09:.15),y:H*(narrow?.393:.412),w:narrow?cardW*.8:stackW,a:4}
  ];
  const spots=[
    {x:W*.5,y:fanY,a:0},
    {x:W+(narrow?.25:.12)*backW,y:H*.5,a:-90},
    {x:W*.5,y:-backW*.095,a:180},
    {x:-(narrow?.25:.12)*backW,y:H*.5,a:90}
  ];
  const labels=[
    [W*.5,narrow?deck.y:H*.676],
    [W*(1-rail),H*.5],
    [W*.5,narrow?H*.091:H*.151],
    [W*rail,H*.5]
  ];

  const pot={x:W*.50,y:fieldY,w:cardW*1.06,a:0};
  const statusY=H-(humanW*1.17+Math.max(em*1.92,H*.037));
  return {W,H,narrow,short,small,em,pad,cardW,humanW,backW,fanY,fieldY,deck,piles,spots,labels,pot,statusY};
};
let L;

const fieldSequence=['8','Q','4','A','6','10','3','K','2','9','J','5','7'];
// Keep physical sources and the order of play separate from scoring order.
function fieldSlot(rank) {
  const {W,narrow,cardW,fieldY}=L;
  const idx=fieldSequence.indexOf(rank);
  const widths=narrow?[5,4,4]:[7,6];
  let row=0,col=idx;
  while(row<widths.length-1&&col>=widths[row])col-=widths[row++];
  const x=W*.5+(col-(widths[row]-1)/2)*cardW*(L.wide?clamp((W*.53-cardW)/(6*cardW),1.06,1.48):narrow?1.112:1.12)+noise(idx*3+5)*cardW*.05;
  const y=fieldY+(row-(widths.length-1)/2)*cardW*(narrow?1.49:1.5)+noise(idx*7+37)*cardW*.081;
  return {x,y,w:cardW,a:noise(13+idx)*12,z:15+row*4};
}
function fieldCard(c,d) {
  const base=fieldSlot(c.rank);
  return {...base,c,x:base.x-d*2.3,y:base.y-d*1.3,a:base.a-d*7,z:base.z-d,zone:'field'};
}
function pileCard(c,p,d=0) {
  const pile=L.piles[p];
  return {...pile,c,x:pile.x+d*1.35,y:pile.y+d*1.18,a:pile.a+noise(c.id)*(d?4.6:2),zone:'pile',p,z:11-d,back:!!c.hidden};
}
function markCapture(before,after,m) {
  const bid=after.bid;
  if(m.kind==='take'){
    const captures=new Set(bid.cards.map(c=>c.id));
    const base=[];
    const add=(cards,p)=>{
      const picked=cards.filter(c=>captures.has(c.id));
      picked.forEach((c,i)=>base.push({id:c.id,p,depth:picked.length-1-i}));
    };
    add(before.field,-1);
    for(const q of [(m.p+1)%4,(m.p+3)%4,(m.p+2)%4])add(before.piles[q],q);
    bid.table={base,lead:base[0].p,throws:[]};
  }
  bid.table.throws.push({id:m.card.id,p:m.p});
}
function potLayout(bid,out){
  const {base,lead,throws}=bid.table;
  const byId=new Map(bid.cards.map(c=>[c.id,c]));
  const anchor=lead===-1?fieldSlot(bid.rank):L.piles[lead];
  for(const {id,p,depth} of base){
    const c=byId.get(id);
    const pos=p===-1?fieldCard(c,depth):pileCard(c,p,Math.min(depth,4));
    out.set(id,{...pos,zone:'pot',group:p,z:84+Math.max(0,5-depth)});
  }
  // Later plays never change earlier landing spots.
  throws.forEach(({id,p},i)=>{
    const c=byId.get(id),a=rad(L.spots[p].a),w=L.cardW*1.025;
    const variant=noise(id+23),drift=clamp(i,0,4);
    const across=(i%2?-1:1)*(.228+drift*.015)+variant*.039;
    const approach=.142+noise(id+10)*.069;
    const x=anchor.x+(Math.cos(a)*across-Math.sin(a)*approach)*w;
    const y=anchor.y+(Math.sin(a)*across+Math.cos(a)*approach)*w;
    const turn=(i%2?-1:1)*(18+6*variant)+(p%2?5:-3);
    out.set(id,{c,zone:'pot',group:lead,x:clamp(x,w*.61,L.W-w*.61),y:clamp(y,w*.82,L.H-w*.82),w,a:anchor.a+turn,z:91+i});
  });
}
function layout(s) {
  const {W,H,narrow,cardW,humanW,backW,deck,spots}=L;
  const out=new Map();
  const layers=Math.min(s.deck.length,Math.ceil(Math.sqrt(s.deck.length))+1,9);
  s.deck.slice(-layers).forEach((c,i,arr)=>{
    const d=arr.length-1-i;
    out.set(c.id,{...deck,c,x:deck.x-d*deck.w*.008,y:deck.y+d*deck.w*.017,a:deck.a+noise(i)*.65*(d?1:0),zone:'deck',back:true,z:i+1});
  });
  for(const rank of fieldSequence){
    const cards=s.field.filter(c=>c.rank===rank);
    cards.forEach((c,i)=>out.set(c.id,fieldCard(c,cards.length-1-i)));
  }
  for(const p of seats){
    const pos=spots[p], cards=p===0?priorityHand(s.hands[p]).reverse():s.hands[p];
    const len=cards.length, w=p?backW:humanW;
    cards.forEach((c,i)=>{
      const f=(i-(len-1)/2),u=len>1?2*f/(len-1):0;
      const spread=L.wide?Math.min((W*.712-w*1.27)/Math.max(1,len-1),w*.59):Math.min((W*.967-w*1.39)/Math.max(1,len-1),w*.47);
      const offset=p?Math.min(w*(narrow&&p!==2?.112:.2),H*.024)*f:spread*f;
      const curve=p?w*.13:L.wide?w*.176:Math.min(w*.294,W*.053);
      const dy=curve*u*u*Math.min(1,len/7);
      const x=pos.x+offset*Math.cos(rad(pos.a))-dy*Math.sin(rad(pos.a));
      const y=pos.y+offset*Math.sin(rad(pos.a))+dy*Math.cos(rad(pos.a));
      const a=pos.a+f*(p?3.9:L.wide?Math.min(3.4,32/len):Math.min(5,3.35+W/H*.7));
      out.set(c.id,{c,x,y,a,w,z:(p?26:68)+i,zone:'hand',p,back:p!==0||!!c.hidden});
    });
    s.piles[p].slice(-5).forEach((c,i,arr)=>out.set(c.id,pileCard(c,p,arr.length-1-i)));
  }
  if(s.bid)potLayout(s.bid,out);
  return out;
}
const nodes=new Map();
function nodeFor(pose) {
  const {c}=pose;
  let b=nodes.get(c.id);
  if(!b) {
    b=document.createElement('button');
    b.className='playing';
    b.tabIndex=-1;
    b.dataset.id=c.id;
    b.innerHTML='<span class="face"></span>';
    nodes.set(c.id,b);
    el('cards').appendChild(b);
  }
  tableJokers.print(b,pose);
  return b;
}
function position(n,v) {
  const {x,y,a,w,z,tilt=0,flip=0}=v;
  n.style.transform=`translate3d(${x}px,${y}px,0) rotate(${a}deg) perspective(650px) rotateX(${tilt}deg) rotateY(${flip}deg) scale(${w/100})`;
  if(n.style.zIndex!==String(z))n.style.zIndex=z;
}
let liveHand=null;
function place(pose,active=false){
  if(active&&liveHand?.generation===generation&&liveHand.ids.has(pose.c.id))return nodes.get(pose.c.id);
  const n=nodeFor(pose);
  position(n,pose);
  if(active){
    n.className='playing moving';
    n.tabIndex=-1;n.setAttribute('aria-hidden','true');
  }
  return n;
}
function prune(out) {
  for(const [id,n] of nodes)if(!out.has(id)){ n.remove();nodes.delete(id); }
}
function clearCards(){
  nodes.clear();el('cards').replaceChildren();el('hands').replaceChildren();
}
function renderLabels(s,hot) {
  const {W,H,em,pad,labels,deck,piles,statusY,cardW,short,narrow}=L;
  el('board').style.setProperty('--pad',pad+'px');
  surface.style.setProperty('--unit',em+'px');
  el('status').style.top=el('controls').style.top=statusY+'px';
  tableRug.size(L);
  felt.resize(L,s.feltKey);
  drawPlayers(s,hot);

  el('deckTag').style.left=deck.x+'px';
  el('deckTag').style.top=(deck.y+(s.deck.length?deck.w*.62:0))+'px';
  el('deckTag').textContent=s.deck.length?`${s.deck.length} ورقة`:'آخر اللعب';
  const pair=s.teams||s.duel;
  const rival=s.duel?2:[1,2,3].sort((a,b)=>s.players[b].score-s.players[a].score)[0];
  el('us').parentNode.firstChild.textContent=s.teams?'لنا':s.spectating?'الأول':'أنا';
  el('them').parentNode.firstChild.textContent=s.teams?'لهم':s.duel?'الخصم':'الأعلى';
  for(const p of [0,1]){
    const score=s.hiddenScore?'—':s.teams?s.players[p].score+s.players[p+2].score:s.players[p?rival:0].score;
    const b=el(p?'them':'us');
    if(b.textContent!==String(score)){
      b.textContent=score;
      b.animate([{color:'#ffcc6f',transform:'scale(1.27)'},{transform:'scale(1)'}],{duration:370});
    }
  }

}
;
// The game's store owns rental checks, local card history and the server's
// per-card online styles. Never use the viewer's selection for an opponent.
const tableJokers=(()=>{
  const art=/^ui-art\/jokers-v441\/(burnt|torn|hand|predator|falcon|bisht|wolf)\.png$/;
  const skins=new Map();
  function resolve(c){
    try{
      const src=window.MajabeedJokers?.face({id:c.rawId,rank:99,jokerSkin:c.jokerSkin});
      return art.exec(src)?.[1]||'default';
    }catch(_){return 'default';}
  }
  function print(button,{c,back}){
    back=back||c.hidden;
    const skin=!back&&c.rank==='*'?(skins.get(c.id)??resolve(c)):null;
    const custom=skin&&skin!=='default';
    const key=back?'back':c.rank+c.suit+(custom?':'+skin:'');
    if(button.dataset.print===key)return;
    button.dataset.print=key;
    if(skin)button.dataset.jokerSkin=skin;
    else delete button.dataset.jokerSkin;
    const face=button.firstElementChild;
    face.classList.remove('mjJokerReady');
    face.innerHTML=back?Paper.back:Paper.face(c);
    if(!custom)return;
    // Show the original paper joker while the full-size store image loads.
    // A flip or a new skin can detach this image before either event fires.
    const img=document.createElement('img');
    img.className='mjJokerArt';
    img.draggable=false;
    img.alt='';
    img.onload=()=>{if(img.parentNode===face)face.classList.add('mjJokerReady');};
    img.onerror=()=>{
      if(img.parentNode!==face)return;
      img.remove();
      button.dataset.jokerSkin='default';
    };
    face.appendChild(img);
    img.src='ui-art/jokers-v441/'+skin+'.png';
  }
  function sync(s){
    // Resolve once per snapshot, outside the motion loop. A rental can expire
    // or the server can change a face without a move or a new turn.
    skins.clear();
    for(const row of [s.hands[0],s.field,s.bid?.cards||[],...s.piles]){
      for(const c of row){
        if(c.hidden||c.rank!=='*'||skins.has(c.id))continue;
        skins.set(c.id,resolve(c));
        const button=nodes.get(c.id);
        if(button?.dataset.jokerSkin)print(button,{c});
      }
    }
  }
  return {sync,print};
})();

;
// Majabeed rugs. Draw the chosen room only, when its key or dimensions change.
// The catalogue ID is a view of ordinary play, never a new equipment preference.
const tableRug=(()=>{
  const palettes={
    // warp, pool, dark binding, light silk, brass, dyed accent, second accent
    midnight:['#102036','#294764','#091624','#f6dfab','#b98650','#50899c','#ac4934'],
    emerald: ['#022926','#0d544b','#031d22','#e6d6a1','#b99a53','#2c8b78','#a44430'],
    royal:   ['#311e19','#614436','#24191a','#efc58e','#be7740','#a43726','#64827b'],
    popular: ['#400e19','#862634','#180f19','#fff2c5','#db9348','#247574','#b72027'],
    hijaz:   ['#491e11','#995029','#311b13','#f9dba1','#ec9e46','#176d72','#973f20'],
    flight:  ['#141e35','#314669','#101c32','#e4edf6','#beaa84','#81a7ca','#58678e'],
    oasis:   ['#87623b','#dfbb7e','#382c1c','#ffedbc','#c9913e','#385839','#a35033'],
    najd:    ['#4d0c11','#9b1c22','#3c0c10','#ebc187','#d08138','#da9942','#872b1e']
  };
  // Fragments trace the corresponding Majabeed table ornaments, with new
  // embroidered outlines and fillings for their large-scale carpet repeat.
  const paths={
    midnight:'M0-26C-16-40-40-16-26 0C-40 16-16 40 0 26C16 40 40 16 26 0C40-16 16-40 0-26Z',
    emerald:'M-13-32H13L32-13V13L13 32H-13L-32 13V-13Z',
    royal:'M0-31L9-15L27-16L17 0L27 16L9 15L0 31L-9 15L-27 16L-17 0L-27-16L-9-15Z',
    popular:'M0-40L8-32H16V-24H24V-16L40 0L24 16V24H16V32H8L0 40L-8 32H-16V24H-24V16L-40 0L-24-16V-24H-16V-32H-8Z',
    hijaz:'M-24-24L0-34L24-24L34 0L24 24L0 34L-24 24L-34 0Z',
    flight:'M0-40C7-19 19-7 40 0Q10 9 0 40Q-10 9-40 0C-19-7-7-19 0-40Z',
    oasis:'M0-32Q29-29 32 0Q29 29 0 32Q-29 29-32 0Q-29-29 0-32M0-32Q-4-4-32 0Q-4 4 0 32Q4 4 32 0Q4-4 0-32Z',
    najd:'M0-38L10-28H20V-18H30V-8L38 0L30 8V18H20V28H10L0 38L-10 28H-20V18H-30V8L-38 0L-30-8V-18H-20V-28H-10Z'
  };
  const fallback='theme-persian';
  let selected='',layout,canvas,wool,lastSize='';
  function current(s){
    const api=window.MajabeedSessionTheme;
    const native=getHost(s.online?'onl':'game')?.dataset.majabeedTable;
    // Use the accepted room choice for friendly guests. Otherwise follow
    // the ordinary equipment after the game's read-only lease check.
    try{
      const shared=s.online&&api?.resolve('majabeed',ONL,null);
      const id=shared||native;
      if(!api?.valid(id)||id===fallback||!Object.prototype.hasOwnProperty.call(palettes,id.slice(6)))return fallback;
      if(!shared&&id!=='theme-midnight'&&(typeof uiThemeAccess!=='function'||!uiThemeAccess(id).active))return fallback;
      return id;
    }catch(_){return fallback;}
  }
  function sync(s){
    const id=current(s);
    if(id===selected)return;
    selected=id;
    surface.dataset.rug=id;
    if(id===fallback){
      canvas?.remove();canvas=null;lastSize='';
      for(const key of ['--mj-base','--mj-wool','--mj-room'])surface.style.removeProperty(key);
      return;
    }
    const colors=palettes[id.slice(6)];
    surface.style.setProperty('--mj-base',colors[2]);
    surface.style.setProperty('--mj-wool',colors[0]);
    const room=getHost(s.online?'onl':'game')?.style.backgroundImage;
    if(room)surface.style.setProperty('--mj-room',room);
    else surface.style.removeProperty('--mj-room');
    if(layout)size(layout);
  }
  function size(l){
    layout=l;
    if(!selected||selected===fallback)return;
    const w=Math.round(l.W),h=Math.round(l.H),key=selected+':'+w+'x'+h;
    if(!w||!h||lastSize===key)return;
    lastSize=key;
    try{
      canvas??=document.createElement('canvas');
      canvas.setAttribute('aria-hidden','true');
      const density=Math.min(2.65,Math.sqrt(2280000/(w*h)));
      canvas.width=Math.round(w*density);canvas.height=Math.round(h*density);
      const ctx=canvas.getContext('2d',{alpha:false});
      const unit=Math.min(canvas.width,canvas.height)/600;
      ctx.scale(unit,unit);
      embroider(ctx,selected.slice(6),canvas.width/unit,canvas.height/unit);
      if(!canvas.parentNode)el('rug').append(canvas);
    }catch(_){canvas?.remove();canvas=null;}
  }
  function makeTile(n){
    const c=document.createElement('canvas');c.width=c.height=n;
    return c.getContext('2d');
  }
  // Irregular dye lots, fine rows of knots and stray fibres. Independent of
  // #mjFelt so a change of wallpaper never wipes the card sweep tracks.
  function fibres(){
    const n=384,t=makeTile(n),img=t.createImageData(n,n);
    let state=74215;
    const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    const clouds=[4,12,32,96].map(k=>({k,v:Float32Array.from({length:k*k},()=>rnd()-.5)}));
    const noise=(x,y,{k,v})=>{
      const u=x*k/n,b=y*k/n,i=u|0,j=b|0;
      const a=(i+1)%k,c=(j+1)%k,s=u-i,r=b-j;
      return (v[j*k+i]*(1-s)+v[j*k+a]*s)*(1-r)+(v[c*k+i]*(1-s)+v[c*k+a]*s)*r;
    };
    const knots=Array.from({length:n},()=>rnd()-.5);
    for(let y=0,pos=0;y<n;y++){
      for(let x=0;x<n;x++,pos+=4){
        const satin=((x+((y>>1)&1)*2)%4===0?.23:-.06)+knots[y]*.46;
        const t=(rnd()-.53)*1.28+noise(x,y,clouds[0])*.6+noise(x,y,clouds[1])*.48+
                 noise(x,y,clouds[2])*.42+noise(x,y,clouds[3])*.56+satin;
        const a=img.data;
        a[pos]=t>0?255:13;a[pos+1]=t>0?233:6;a[pos+2]=t>0?202:4;
        a[pos+3]=Math.abs(t)*(t>0?36:64);
      }
    }
    t.putImageData(img,0,0);
    return t.canvas;
  }
  function embroider(g,name,W,H){
    const [base,field,ink,silk,gold,accent,red]=palettes[name];
    const stamp=new Path2D(paths[name]),kite=new Path2D('M0-27L27 0L0 27L-27 0Z');
    const dot=new Path2D('M-4-4H4V4H-4Z');
    const pi=Math.PI;
    const tribal=name==='popular'||name==='najd', arabesque=name==='hijaz'||name==='emerald';
    const sand=name==='oasis',sky=name==='flight';
    const foils=name==='royal'?6:name==='midnight'?4:8;
    function render(p,color,line,width=1){
      if(color){g.fillStyle=color;g.fill(p,'evenodd');}
      if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(p);}
    }
    function at(x,y,a,sc,fn){
      g.save();g.translate(x,y);g.rotate(a);g.scale(sc,sc);fn();g.restore();
    }
    function border(n,color,w){
      g.strokeStyle=color;g.lineWidth=w;g.strokeRect(n,n,W-2*n,H-2*n);
    }
    const ground=g.createRadialGradient(W*.5,H*.45,30,W*.5,H*.48,Math.max(W,H)*.75);
    ground.addColorStop(0,field);ground.addColorStop(.55,field);ground.addColorStop(1,base);
    g.fillStyle=ground;g.fillRect(0,0,W,H);
    const petals=new Path2D('M0-31Q13-21 0-10Q-13-21 0-31M0-15L0-26');
    const branch=new Path2D('M0-48V-32M48 0H32M0 48V32M-48 0H-32');
    const angle=new Path2D('M-48-48L-24-24M48-48L24-24M48 48L24 24M-48 48L-24 24');
    const rosette=(type)=>{
      render(stamp,type===1?accent:ink,gold,2.8);
      at(0,0,0,.85,()=>render(stamp,type===1?base:red,silk,1.6));
      for(let i=0;i<foils;i++)at(0,0,2*pi*i/foils,.7,()=>{
        if(tribal)at(0,-23,0,1,()=>render(dot,i%2?silk:gold));
        else render(petals,i%2?gold:accent,silk,.85);
      });
      at(0,0,0,.38,()=>render(kite,ink,silk,3.2));
      render(dot,gold);
    };
    // Tone-on-tone inner repeat.
    const pitch={midnight:86,emerald:81,royal:97,popular:69,hijaz:72,flight:110,oasis:99,najd:59}[name];
    g.save();g.globalAlpha=tribal?.21:sky?.14:.18;
    for(let i=-Math.ceil(W/2/pitch);i<=Math.ceil(W/2/pitch);i++)
      for(let j=-Math.ceil(H/2/pitch);j<=Math.ceil(H/2/pitch);j++){
        at(W/2+i*pitch,H/2+j*pitch,0,pitch/96,()=>{
          const outline=sand?ink:gold;
          render(stamp,(i+j)%2?base:null,outline,1.25);
          render(sand||tribal?angle:branch,false,outline,.9);
          if(arabesque||sky)render(angle,false,outline,.82);
          at(0,0,0,.58,()=>render(tribal?kite:stamp,false,outline,1.6));
          at(0,0,pi/4,.72,()=>render(dot,outline));
        });
      }
    g.restore();
    if(tribal){
      for(let y=H/2%24;y<H;y+=24){
        g.fillStyle=ink+'40';g.fillRect(0,y,W,2);g.fillRect(0,y+5,W,1);
        g.fillStyle=gold+'28';g.fillRect(0,y+3,W,.8);
      }
    }
    const medallion=(r,edge)=>{
      const outer=sand?accent:gold;
      const leaf=new Path2D('M0-47L-6-36L0-28L6-36ZM0-45V-29');
      const hook=new Path2D('M-6-35H-10V-40H-6M6-35H10V-40H6');
      at(0,0,0,r/48,()=>{
        g.globalAlpha*=edge?.77:tribal?.25:.29;
        if(!tribal){
          g.beginPath();g.arc(0,0,34,0,pi*2);g.strokeStyle=outer;g.lineWidth=.55;g.stroke();
        }
        const spokes=tribal?4:foils*2;
        for(let i=0;i<spokes;i++)at(0,0,i*2*pi/spokes,1,()=>{
          render(tribal?hook:leaf,tribal?false:i%2?base:accent,outer,.55);
          if(sand||!tribal)at(0,-19,0,.47,()=>render(petals,silk,base,.9));
        });
        at(0,0,0,.86,()=>render(stamp,ink,outer,.62));
        at(0,0,0,.78,()=>render(stamp,false,silk,.5));
        at(0,0,0,.64,()=>rosette(1));
      });
    };
    if(!tribal)at(W/2,H/2,0,1,()=>medallion(sky?188:156,false));
    else if(name==='popular'){
      for(const k of [-1,0,1])at(W/2,H/2+k*189,0,1,()=>medallion(94,false));
    }
    // Quarter medallions with extended ends, or a stepped corner on Najd.
    const band={midnight:42,emerald:47,royal:45,popular:58,hijaz:46,flight:34,oasis:45,najd:46}[name];
    for(const dx of [1,-1])for(const dy of [1,-1]){
      g.save();g.translate(dx>0?band:W-band,dy>0?band:H-band);g.scale(dx,dy);
      if(name==='najd'){
        for(let i=0;i<6;i++)for(let j=0;j<6-i;j++){
          const side=12,x=side*i,y=side*j;
          g.fillStyle=[gold,base,ink][(i+j)%3];g.fillRect(x,y,side,side);
        }
      }else{
        medallion(tribal?74:sky?106:131,true);
        for(let i=0;i<2;i++){
          const x=tribal?74:sky?106:131;
          at(11,x-7,0,.31,()=>rosette(0));
          g.transform(0,1,1,0,0,0);
        }
      }
      g.restore();
    }
    // A chain of dyed florets flanked by two guard stripes. The number of
    // repeats is fitted to each side so the corner knots meet cleanly.
    border(band/2,ink,band);
    border(band*.51,name==='najd'?red:sky?base:accent,band*.58);
    border(band*.51,name==='popular'?ink:base,band*.46);
    for(const [x,y,a,len] of [[0,0,0,W],[W,0,pi/2,H],[W,H,pi,W],[0,H,-pi/2,H]]){
      at(x,y,a,1,()=>{
        const n=Math.max(2,Math.round((len-band)/(band*.85)));
        const step=(len-band)/n,mid=band*.5;
        const saw=new Path2D('M-25-17L0 17L25-17Z');
        for(let i=0;i<n;i++){
          const center=mid+(i+.5)*step;
          at(center,mid,0,Math.min(step,band)/96,()=>{
            if(name==='najd'){
              at(-24,0,pi,1,()=>render(saw,gold,silk,2));
              at(24,0,0,1,()=>render(saw,gold,silk,2));
              at(24,-7,0,1,()=>render(dot,red));
              at(-24,7,0,1,()=>render(dot,red));
            }else{
              render(kite,accent,gold,2.5);
              at(0,0,0,tribal?.93:.84,()=>rosette(i%2));
              at(-48,0,0,.36,()=>render(kite,silk,ink,2));
              if(!tribal)at(-48,0,pi/2,.52,()=>render(petals,accent,gold,1.6));
            }
          });
        }
        for(const p of [.129,.882]){
          const n=Math.floor((len-2*band*p)/10);
          for(let i=0;i<n;i++){
            const c=band*p+(i+.5)*(len-2*band*p)/n;
            at(c,band*p,0,.105,()=>render(kite,i%2?silk:gold));
          }
        }
      });
    }
    for(const [x,y] of [[0,0],[W,0],[0,H],[W,H]]){
      const d=band*.51;
      at(x?x-d:d,y?y-d:d,0,band*.0085,()=>rosette(0));
    }
    for(const [p,c,s] of [[.03,gold,1.3],[.2,silk,.9],[.24,gold,1.5],[.77,gold,1.45],[.815,silk,.8],[.96,gold,1.4],[1.04,ink,2],[1.09,gold,1]])border(band*p,c,s);
    g.save();g.setLineDash([2.5,2]);border(band*1.15,sand?accent:gold,1.2);g.restore();
    // Fine-grained wool changes the colour of both field and border.
    wool??=fibres();
    g.save();g.scale(.77,.77);g.fillStyle=g.createPattern(wool,'repeat');g.fillRect(0,0,W/.77,H/.77);g.restore();
    const shade=g.createLinearGradient(0,0,W,0);
    shade.addColorStop(0,ink+'33');shade.addColorStop(.20,'#ffefb506');shade.addColorStop(.68,'#16090110');shade.addColorStop(1,ink+'48');
    g.fillStyle=shade;g.fillRect(0,0,W,H);
  }
  return {sync,size};
})();

;
// One inert bitmap behind the cards. Keep a small, normalized history for
// rotation and browser canvas eviction, never a second full-size bitmap.
const felt=(()=>{
  const surface=document.createElement('canvas');
  surface.id='mjFelt';
  surface.setAttribute('aria-hidden','true');
  surface.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none!important';
  let ctx;
  try{ctx=surface.getContext('2d');}catch(_){}
  if(!ctx)return {resize(){},beginSweep(){},stroke(){},finishLeg(){},clear(){}};
  el('board').insertBefore(surface,el('cards'));
  let seed=39219,knots,stamp,erase;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const tile=(w,h)=>{
    const n=document.createElement('canvas');n.width=w;n.height=h;
    return n.getContext('2d');
  };
  function weave(){
    // Alternating over/under yarn, slightly uneven stitches and stray ends.
    const n=192,t=tile(n,n),px=t.createImageData(n,n),a=px.data;
    const yarn=Array.from({length:n/4},()=>.65+rnd()*.55);
    for(let i=0;i<n*n;i++){
      const x=i%n,y=i/n|0,warp=((x>>2)+(y>>2))&1;
      const spine=warp?x:y,across=warp?y:x;
      const k=[-.63,.58,.22,-.35][spine%4]*yarn[spine>>2]+(rnd()-.5)*.9;
      const c=k>0?[182,207,165]:[0,6,7];
      a.set(c,4*i);a[4*i+3]=Math.abs(k)*(k>0?16:58)*(across%4===0?.62:1);
    }
    t.putImageData(px,0,0);
    t.lineCap='round';
    for(let i=0;i<1350;i++){
      const x=rnd()*n,y=rnd()*n,d=1+rnd()*4;
      t.strokeStyle=i%7===0?'#f5ca7c27':i%3===0?'#bce0cc24':'#02171752';
      t.lineWidth=.43+rnd()*.74;
      t.beginPath();t.moveTo(x,y);t.lineTo(x+.35+rnd()*1.6,y-d);t.stroke();
    }
    return t.canvas.toDataURL();
  }
  function brushes(){
    // Each row is a different clump of wool. Shared lengthwise pressure bands
    // leave fine continuous ridges, with darker fibres lying against the light.
    const t=tile(160,16*8),e=tile(160,16);
    const mask=e.createImageData(160,16),ink=t.createImageData(160,128);
    for(let x=0;x<160;x++){
      const u=x/159,edge=Math.min(u,1-u);
      const groove=Math.sin(x*.31)+.65*Math.cos(x*.095)+.5*Math.sin(x*.76);
      const rim=[16,19,45,95,137,138,145].includes(x);
      const depth=groove+2.6*(rnd()-.53);
      const shiny=rim||depth>.17;
      const color=shiny?(rim?[226,222,169]:[135,187,164]):[0,9,12];
      const strength=rim?.186:shiny?.028+.052*rnd():.086+.105*rnd();
      for(let y=0;y<128;y++){
        const pos=(y*160+x)*4;
        const pressure=(y%16===0||y%16===15?.52:1)*Math.min(1,edge*8);
        if(y<16)mask.data[pos+3]=Math.round(103*pressure);
        ink.data.set(color,pos);
        ink.data[pos+3]=535*pressure*strength*(.55+.8*rnd());
      }
    }
    e.putImageData(mask,0,0);t.putImageData(ink,0,0);
    stamp=t.canvas;erase=e.canvas;
  }

  const recent=[];
  // Count completed wins once, independent of hand paths, bids and redraws.
  const every=14,wipeMs=2000;
  let localWins=0,due=null,pass=null;
  function transition(a,b,settled){
    if(!a||a.feltKey!==b.feltKey)return;
    const before=a.settleSeq||0,after=b.settleSeq||0;
    if(b.online&&after<before){
      stopWipe();
      if(!after&&!b.bid&&b.piles.every(p=>!p.length))eraseTracks();
      return;
    }
    // A quick throw or bid can supersede collection before its last frame.
    // Start the saved pass now, independent of the next card animation.
    maybeWipe();
    if(!b.online&&settled)localWins=(localWins+1)%every;
    const crossed=b.online?Math.floor(after/every)>Math.floor(before/every):settled&&localWins===0;
    if(crossed)due=b.settle?.owner??a.bid?.owner??b.lastEater;
  }
  function cancelRestore(){
    if(frameId)cancelAnimationFrame(frameId);
    frameId=0;queue=[];
  }
  function eraseTracks(){
    // Leave the woven CSS background and the allocated canvas intact.
    cancelRestore();
    recent.length=0;tail=null;sweeps=0;
    if(lost)return;
    try{
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,surface.width,surface.height);
    }catch(_){unavailable=true;}
  }
  function stopWipe(){
    due=null;
    if(!pass)return;
    cancelAnimationFrame(pass.request);
    clearTimeout(pass.timeout);
    pass.hand.remove();
    pass.layer.remove();
    pass.layer.width=pass.layer.height=1;
    pass=null;
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWipe()});
  function maybeWipe(){
    if(due===null||pass)return;
    const seat=due;
    due=null;
    if(lost||unavailable||!W||!H||!opts.hands||reduced.matches||document.hidden||host.hidden){
      eraseTracks();return;
    }
    try{
      const angle=L.spots[seat]?.a??0;
      const cos=Math.round(Math.cos(rad(angle))),sin=Math.round(Math.sin(rad(angle)));
      const across=cos?W:H,depth=cos?H:W;
      const size=Math.max(unit*3.18,Math.min(W,H)*.325);
      let left=across,right=-across,far=depth,near=-depth;
      for(const path of recent)for(const part of path)for(let j=0;j<=2;j+=2){
        const x=(part[j]-.5)*W,y=(part[j+1]-.5)*H;
        const u=cos*x+sin*y,v=cos*y-sin*x;
        left=Math.min(left,u);right=Math.max(right,u);
        far=Math.min(far,v);near=Math.max(near,v);
      }
      // A very early next action can leave no sampled segments on this client.
      if(left>right){left=-across*.30;right=across*.30;far=-depth*.24;near=depth*.24;}
      cancelRestore();
      const span=Math.max((right-left)*.5,across*.25);
      const middle=(left+right)*.5;
      const lo=far-unit*.60,hi=near+unit*.60;
      const rows=clamp(Math.ceil((hi-lo)/(size*.87)),2,4),band=(hi-lo)/rows;
      const hand=document.createElement('div');
      hand.className='hand gather mjWipe';hand.setAttribute('aria-hidden','true');
      hand.style.cssText='width:'+size+'px;height:'+(size*1.5)+'px;pointer-events:none!important;z-index:0;filter:none;visibility:hidden';
      // Freeze only the old tracks. Later captures draw on the live felt and survive the wipe.
      const layer=document.createElement('canvas');
      layer.setAttribute('aria-hidden','true');
      layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none!important';
      layer.width=surface.width;layer.height=surface.height;
      const brush=layer.getContext('2d');
      if(!brush){eraseTracks();return;}
      brush.drawImage(surface,0,0);
      const job=pass={hand,layer,request:0,timeout:0};
      surface.after(layer);
      eraseTracks();
      el('board').insertBefore(hand,el('cards'));
      const duration=wipeMs;
      let start=null;
      let prev=null;
      function tick(now){
        if(pass!==job)return;
        try{
          if(start===null){
            start=now;
            job.timeout=setTimeout(()=>{if(pass===job)stopWipe();},duration);
          }
          const t=clamp((now-start)/duration);
          if(t>=1||document.hidden||host.hidden||lost||unavailable||!opts.hands||reduced.matches){
            stopWipe();return;
          }
          const travel=prog(t,.105,.91)*rows;
          const row=Math.min(rows-1,Math.floor(travel)),k=travel-row;
          const u=middle-span*Math.cos(travel*Math.PI);
          const v=lo+band*(row+.5+.13*Math.sin(Math.PI*k)+
            .5*(smooth(prog(k,.76,1))-(1-smooth(prog(k,0,.24)))));
          const x=W*.5+cos*u-sin*v,y=H*.5+sin*u+cos*v;
          const reach=smooth(prog(t,0,.12))*(1-smooth(prog(t,.9,1)));
          const bend=clamp(u/across*54,-25,25)+5*Math.sin(travel*Math.PI);
          const lift=(1-reach)*(depth*.5-v+size*.6);
          const dx=Math.sin(rad(angle+bend))*size*.24-sin*lift;
          const dy=-Math.cos(rad(angle+bend))*size*.24+cos*lift;
          hand.style.transform='translate3d('+(x+dx-size*.466)+'px,'+(y+dy-size*.1665)+'px,0) rotate('+(angle+bend)+'deg)';
          hand.style.visibility='visible';
          if(t>=.105&&t<=.93){
            // One rounded stroke per frame under the palm, even after a stall.
            brush.save();
            try{
              brush.setTransform(layer.width/W,0,0,layer.height/H,0,0);
              brush.globalAlpha=1;brush.globalCompositeOperation='destination-out';
              brush.lineCap='round';brush.lineWidth=Math.max(size*.73,band*1.36);
              brush.strokeStyle='#000';brush.beginPath();
              brush.moveTo(prev?.x??x,prev?.y??y);brush.lineTo(x,y);brush.stroke();
            }finally{brush.restore();}
            prev={x,y};
          }
          job.request=requestAnimationFrame(tick);
        }catch(_){stopWipe();}
      }
      // Paint the starting pose synchronously. The wipe has its own real-time
      // clock, never the slow card multiplier or the settlement generation.
      tick(performance.now());
    }catch(_){stopWipe();}
  }

  let identity,W=0,H=0,unit=0,tail=null,lost=false,unavailable=false,sweeps=0;
  let frameId=0,queue=[];
  function cancel(){
    stopWipe();
    cancelRestore();
  }
  function clear(){
    cancel();recent.length=0;tail=null;sweeps=localWins=0;identity=null;
    W=H=unit=0;unavailable=false;
    if(surface.width!==1||surface.height!==1)surface.width=surface.height=1;
  }
  function paint(segment,alpha=1){
    const [x,y,u,v,row]=segment;
    const dx=(u-x)*W,dy=(v-y)*H,len=Math.hypot(dx,dy);
    if(len<.001)return;
    const sx=surface.width/W,sy=surface.height/H;
    const a=dx/len,b=dy/len,span=unit*1.09,pad=Math.min(.95,len*.09);
    ctx.setTransform(b*sx,-a*sy,a*sx,b*sy,x*surface.width,y*surface.height);
    ctx.globalAlpha=alpha;
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(erase,-span*.5,-pad,span,len+2*pad);
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(stamp,0,row*16,160,16,-span*.5,-pad,span,len+2*pad);
  }
  function restoreBatch(){
    frameId=0;
    const end=performance.now()+2;
    try{
      // Repaint a few pieces at a time, leaving the turn clock and input live.
      for(let n=0;queue.length&&n<8;n++){
        const [part,alpha]=queue.pop();
        paint(part,alpha);
        if(performance.now()>=end)break;
      }
      if(queue.length)frameId=requestAnimationFrame(restoreBatch);
    }catch(_){cancel();unavailable=true;}
  }
  function restore(){
    cancelRestore();
    if(!W||!H||lost||!stamp)return;
    try{
      unavailable=false;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,surface.width,surface.height);
      for(let i=recent.length-1;i>=0;i--){
        const path=recent[i],alpha=Math.pow(.81,Math.floor((recent.length-1-i)/4));
        for(let j=path.length-1;j>=0;j--)queue.push([path[j],alpha]);
      }
      if(queue.length)frameId=requestAnimationFrame(restoreBatch);
    }catch(_){unavailable=true;}
  }
  surface.addEventListener('contextlost',()=>{lost=true;cancel()});
  surface.addEventListener('contextrestored',()=>{
    lost=false;
    // The browser may have reclaimed the tiny source textures as well.
    try{brushes();}catch(_){unavailable=true;return;}
    restore();
  });
  function resize({W:w,H:h,cardW},key){
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return;
    if(identity!==key){clear();identity=key;}
    const d=Math.min(1.5,Math.max(1.25,window.devicePixelRatio||1),Math.sqrt(1200000/(w*h)),4096/Math.max(w,h));
    const x=Math.max(1,Math.floor(w*d)),y=Math.max(1,Math.floor(h*d));
    if(surface.width===x&&surface.height===y&&W===w&&H===h)return;
    W=w;H=h;unit=cardW;tail=null;
    try{
      if(!knots){brushes();knots=weave();surface.style.backgroundImage='url('+knots+')';}
      const pitch=Math.max(88,Math.min(136,cardW*1.96));
      surface.style.backgroundSize=pitch+'px '+pitch+'px';
      surface.width=1;surface.height=y;surface.width=x;
      restore();
    }catch(_){unavailable=true;}
  }
  function beginSweep(){
    if(!W||!H)return;
    tail=null;
    // Old tracks soften every four pulls. Limit recovery work independently
    // from the length of the game. There are no timers while the table is idle.
    if(recent.length===24)recent.shift();
    recent.push([]);
    if(unavailable&&!lost)restore();
    if(++sweeps<4)return;
    sweeps=0;
    if(lost||unavailable)return;
    try{
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalCompositeOperation='destination-out';
      ctx.globalAlpha=.19;
      ctx.fillRect(0,0,surface.width,surface.height);
      ctx.globalCompositeOperation='source-over';
      ctx.globalAlpha=1;
    }catch(_){restore();}
  }
  function finishLeg(){
    if(!tail)return;
    const {x,y,u,v}=tail;
    tail=null;
    if(Math.hypot(u-x,v-y)<.01)return;
    const part=[x/W,y/H,u/W,v/H,rnd()*8|0];
    const path=recent.at(-1);
    if(!path)return;
    if(path.length===48)path.shift();
    path.push(part);
    if(lost||unavailable)return;
    try{paint(part);}catch(_){restore();}
  }
  function stroke(ax,ay,bx,by,width){
    if(!W||!H||!Number.isFinite(ax+ay+bx+by+width)||width<=0)return;
    if(!tail)tail={x:ax,y:ay};
    tail.u=bx;tail.v=by;
    // One elongated pretextured strip covers the distance travelled since
    // the previous sample. Never loop to catch up after a dropped frame.
    if(Math.hypot(bx-tail.x,by-tail.y)>=width*.31)finishLeg();
  }
  return {resize,beginSweep,stroke,finishLeg,clear,transition,maybeWipe,stopWipe};
})();

;
// Positions are measured in CSS pixels. Motion follows the same physical card
// throughout release, flight, contact, gathering, and the final pull.
const opts={speed:1,hands:true,audio:true,paper:'ivory',sets:8,format:'portrait'};
let generation=0,paused=false;
// A background tab can suspend animation frames for the whole countdown.
let visibleSince=0;
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)visibleSince=performance.now();
});
function frame(ms,draw,real=false,finished=null,throwPose=false) {
  const g=generation;
  return new Promise(resolve=>{
    let elapsed=0,prev=performance.now();
    function step(now) {
      if(g!==generation||finished?.())return resolve(false);
      const dt=Math.max(0,now-Math.max(prev,visibleSince));prev=now;
      if(!document.hidden) {
        const start=elapsed;elapsed+=dt*(real?1:opts.speed);if(throwPose&&start<ms*.22&&elapsed>ms*.71)elapsed=ms*.49;
        draw(clamp(elapsed/ms),elapsed);
        if(elapsed>=ms)return resolve(true);
      }
      requestAnimationFrame(step);
    }
    step(prev);
  });
}
const rest=(ms,real=false)=>frame(ms,()=>{},real);
const prog=(t,start,end)=>clamp((t-start)/(end-start));
const smooth=t=>t*t*(3-2*t);
const decel=t=>1-(1-t)**3;
const pan=p=>[0,.64,0,-.64][p]||0;
const play=(name,p,k)=>{if(!host.hidden && enabled() && opts.audio && !document.hidden)foley.play(name,pan(p),k)};
function tween(a,b,t,z) {
  return {...b,x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),w:mix(a.w,b.w,t),a:mix(a.a,b.a,t),z:z??b.z};
}
function lift(n,amt,dx=0) {
  n.firstElementChild.style.boxShadow=amt<=0?'':`${dx+amt*6}px ${3+amt*14}px ${5+amt*14}px #100b066b, 0 1.3px 0 #c6b89b`;
}
function grip(x,y,p,depth,twist=0,gather=false) {
  if(!opts.hands||depth<=.001){el('hands').replaceChildren();return;}
  let hand=el('hands').firstElementChild;
  if(!hand){
    hand=document.createElement('div');hand.className='hand';el('hands').appendChild(hand);
  }
  const {cardW:unit,W,H}=L;
  const a=L.spots[p].a,r=rad(a);
  hand.className=gather?'hand gather':'hand';
  const size=Math.max(unit*(gather?3.12:3.27),Math.min(W,H)*.282);
  const lateral=[x-W*.65,y-H*.57,W*.43-x,H*.45-y][p];
  const distance=[H-y,W-x,y,x][p];
  const bend=clamp(Math.atan2(lateral,Math.max(size*.6,distance))*180/Math.PI,-31,31);
  const angle=a+bend+twist*.43;
  const slide=(1-depth)*(Math.max(0,distance)+size*.19);
  const px=x-Math.sin(r)*slide,py=y+Math.cos(r)*slide;
  hand.style.width=size+'px';hand.style.height=size*1.5+'px';
  hand.style.transform=`translate3d(${px-(gather?.466:.45)*size}px,${py-(gather?.1665:.111)*size}px,0) rotate(${angle}deg)`;
}
function settleBoard(s) {
  L=size();
  for(const id of ['cards','labels','hands'])el(id).style.transform='';
  const out=layout(s);
  el('cards').classList.toggle('focus-pot',!!s.bid);
  prune(out);
  for(const v of out.values()){
    const n=place(v);
    lift(n,0);n.style.opacity='';
    n.className='playing'+(v.zone==='hand'&&!v.p?' fan':'');
    if(v.zone==='pot'&&v.c.id===s.bid.table.throws.at(-1).id)n.classList.add('winner');
    n.dataset.zone=v.zone;
    n.tabIndex=-1;n.setAttribute('aria-hidden','true');
  }
  el('hands').replaceChildren();
  renderLabels(s,s.turn);
  return out;
}
async function opening(s) {
  for(const id of ['cards','labels','hands'])el(id).style.transform='';
  const out=layout(s);
  const slots=[...out.values()].filter(v=>v.zone!=='deck').sort((a,b)=>{
    const order=v=>v.zone==='field'?v.c.id:15+s.hands[v.p].indexOf(v.c)*4+v.p;
    return order(a)-order(b);
  });
  renderLabels(s,-1);
  for(const v of out.values())if(v.zone==='deck')place(v,true);
  let soundAt=-1;
  await frame(1280,(t,time)=>{
    const k=Math.floor(time/88);
    if(k!==soundAt&&time<1030){play('deal',k%4,.32);soundAt=k;}
    const step=Math.min(18,875/slots.length);slots.forEach((v,i)=>{
      const f=prog(time,i*step,i*step+360);
      if(!f||f===1&&nodes.get(v.c.id)?.dataset.dealt)return;
      const a={...L.deck,a:L.deck.a+noise(i)*9};
      const b=tween(a,v,decel(f),f===1?v.z:100+i);
      b.y-=Math.sin(Math.PI*f)*L.cardW*.44;
      if(!v.back){b.back=f<.41;b.flip=f<.41?f*217:(f-1)*151;}
      const n=place(b,true);
      if(f===1)n.dataset.dealt='1';
    });
  });
}
// Reflow the hand only after the selected card leaves it. Replacement cards
// peel from the top of the deck and turn face up over the player's fan.
function changes(from,to,skip=new Set()) {
  const changes=[];
  for(const [id,b] of to){
    if(skip.has(id)||b.zone==='deck'||b.zone==='pot')continue;
    const a=from.get(id);
    const draw=(!a||a.zone==='deck')&&(b.zone==='hand'||b.zone==='field');
    if(draw)changes.push({a:{...b,...L.deck,back:true},b,draw:true});
    else if(a&&a.zone===b.zone&&(a.x!==b.x||a.y!==b.y||a.a!==b.a))changes.push({a,b,draw:false});
  }
  return changes;
}
function reflow(items,u,drawing=false) {
  for(const {a,b,draw} of items) {
    if(draw!==drawing)continue;
    const v=tween(a,b,draw?smooth(u):decel(u),draw&&u<1?86:b.z);
    if(draw&&!b.back) {v.back=u<.5;v.flip=180*(u-(v.back?0:1));}
    if(draw)v.y-=L.cardW*.61*Math.sin(Math.PI*u);
    place(v,true);
  }
}
async function replenish(items,p) {
  if(!items.some(d=>d.draw&&!liveHand?.ids.has(d.b.c.id)))return;
  play('deal',p,.8);
  await frame(320,t=>reflow(items,t,true));
}
// The leading edge meets the mat at CONTACT, then a short skid loses speed.
// A drag releases from the last visible position, never back at the fan.
const CONTACT=.747;
function flight(a,b,t,p,dragged,force) {
  const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)||1;
  const wind=dragged?0:.195;
  const u=prog(t,wind,CONTACT),slide=prog(t,CONTACT,1);
  const scoop=dragged?0:Math.sin(Math.PI*prog(t,0,.5));
  const k=t<wind?-.032*smooth(t/wind):mix(dragged?0:-.032,1,dragged?decel(u):u*u*(2.42-1.42*u));
  const height=(1-u*u*u)*(dragged?.51+.18*Math.sin(Math.PI*u):smooth(prog(t,0,.38)));
  const arc=Math.sin(Math.PI*u)*L.cardW*(dragged?.095:.285)*(noise(a.c.id)<0?-1:1);
  const skid=Math.min(.14*L.cardW*force,dist*.12)*smooth(u)*(1-decel(slide));
  const v=tween(a,b,k,154);
  v.x-=dy/dist*arc+dx/dist*skid;
  v.y+=dx/dist*arc-dy/dist*skid-scoop*.26*L.cardW;
  v.w=mix(a.w,b.w,smooth(prog(t,wind*.5,CONTACT)))*(1+height*.118);
  const flick=(noise(a.c.id*3+5)<0?-1:1);
  v.a=mix(a.a,b.a,smooth(prog(t,0,CONTACT)))+flick*(15*Math.sin(Math.PI*u)*height-4*smooth(u)*(1-decel(slide)));
  v.tilt=height*(-11-24*u)+Math.sin(Math.PI*slide*1.9)*(1-slide)*5;
  if(p){
    const turn=smooth(prog(t,.14,.604));
    v.back=turn<.5;v.flip=(turn-(v.back?0:1))*180;
  }else v.flip=flick*11*height;
  const n=place(v,true);
  lift(n,height,-2*height);
  if(!dragged&&t<.91){
    const r=rad(L.spots[p].a);
    const reach=smooth(prog(t,.012,.28))*(1-smooth(prog(t,.529,.905)));
    const d=v.w*(.48+.15*u);
    grip(v.x-Math.sin(r)*d,v.y+Math.cos(r)*d,p,reach,flick*(12-31*u));
  }else grip(0,0,p,0);
}
async function throwOrTake(before,after,m,fromDrag) {
  const from=layout(before),to=layout(after),id=m.card.id,p=m.p;
  const source=fromDrag||from.get(id),dest=to.get(id);
  const capture=m.kind!=='throw',counter=m.kind==='bid';
  const items=changes(from,to,new Set([id]));
  const shifting=items.filter(d=>!d.draw&&d.b.zone==='hand');
  const group=capture?[...to.values()].filter(v=>v.zone==='pot'&&v.group===dest.group&&v.c.id!==id):[];
  const force=counter?1.13:fromDrag?clamp(.85+(fromDrag.speed||0)*.16,.85,1.18):1.02+.065*noise(id);
  const duration=fromDrag?clamp(284-.048*Math.hypot(source.x-dest.x,source.y-dest.y)-(force-1)*170,186,310):counter?415:468;
  const snapAt=CONTACT-98*opts.speed/duration;
  let released=false,hit=false;
  if(!fromDrag)play('lift',p,.89);
  if(!await frame(duration,t=>{
    if(t>.19)reflow(shifting,prog(t,.19,.895));
    flight(source,dest,t,p,!!fromDrag,force);
    if(t>=snapAt&&!released){play('snap',p,.84*force);released=true;}
    if(t>=CONTACT&&!hit){
      play('slap',p,force);hit=true;
    }
    if(hit){
      const s=prog(t,CONTACT,1);
      const impact=Math.sin(Math.PI*s)*(1-s)*force;
      const r=rad(L.spots[p].a);
      for(const a of group){
        const j=impact*a.w*.096;
        place({...a,x:a.x+j*Math.sin(r),y:a.y-j*Math.cos(r),a:a.a+impact*3.9},true);
      }
    }
  },false,null,!fromDrag))return;
  // A live bid is just a stack of cards on the original target. The winning
  // hand is the only thing that will move that stack to a player's pile.
  if(!capture)await replenish(items,after.turn);
}
function gain(p,total) {
  if(!total)return;
  const pile=L.piles[p],n=document.createElement('div');
  n.className='gain';n.textContent='+'+total;
  n.style.left=(pile.x+(p===1?-1:p===3?1:0)*pile.w*.8)+'px';
  n.style.top=(pile.y+(p===2?.7:-.72)*pile.w)+'px';
  el('board').appendChild(n);
  n.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0',offset:.17},{opacity:1,translate:'0 -6px',offset:.61},{opacity:0,translate:'0 -20px'}],{duration:920}).onfinish=()=>n.remove();
}
// The winner reaches for the cards where they fell. For a steal that also
// captures an exposed run, sweep that packet into the main stack first.
async function collect(before,after) {
  const p=before.bid.owner,from=layout(before),to=layout(after);
  const previous=new Set(before.piles[p].map(c=>c.id));
  const taken=visualPacket(before,after,from,p,previous);
  const items=changes(from,to,new Set(taken.map(c=>c.id)));
  const end=L.piles[p],unit=L.cardW,lead=before.bid.table.lead;
  const parts=taken.map((c,i)=>{
    const a=from.get(c.id),b=to.get(c.id)||pileCard(c,p,4);
    return {a,b,i,key:a.zone==='field'?c.rank:a.group};
  });
  const groups=new Map();
  for(const part of parts) {
    if(!groups.has(part.key))groups.set(part.key,[]);
    groups.get(part.key).push(part);
  }
  const root=lead===-1?fieldSlot(before.bid.rank):L.piles[lead];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const extra=[...groups.keys()].filter(k=>k!==lead);
  const source=k=>k===lead?root:groups.get(k).at(-1).a;
  const route=[lead];
  while(extra.length){
    const next=source(route[0]);
    extra.sort((a,b)=>dist(source(a),next)-dist(source(b),next));
    route.unshift(extra.shift());
  }
  const r=rad(L.spots[p].a),sideX=Math.cos(r),sideY=Math.sin(r);
  const underPalm=(x,y,reach,twist,press)=>{
    const over=unit*(.18+press*.135);
    grip(x+sideY*over,y-sideX*over,p,reach,twist,true);
  };
  const start=source(route[0]);
  // Lower the fingers over the far edge. The pile stays still until contact.
  if(!await frame(272,(t)=>{
    underPalm(start.x+sideX*unit*.22*(1-t),start.y+sideY*unit*.22*(1-t),smooth(t),-17+12*t,t);
  }))return;
  felt.beginSweep();
  const moved=[];let traceX=start.x,traceY=start.y;const track=(x,y)=>{felt.stroke(traceX,traceY,x,y,unit);traceX=x;traceY=y;};
  for(let step=0;step<route.length-1;step++){
    const key=route[step],a=source(key),b=source(route[step+1]);
    const packet=moved.concat(groups.get(key));
    const base=packet.map(o=>o.staged||o.a);
    play('slide',p,.81);
    if(!await frame(clamp(224+dist(a,b)*.54,247,451),t=>{
      const u=smooth(t),arch=Math.sin(Math.PI*u);
      const x=mix(a.x,b.x,u)+sideX*unit*.18*arch,y=mix(a.y,b.y,u)+sideY*unit*.18*arch;
      for(const [i,o] of packet.entries()){
        const src=base[i],k=decel(u);
        const dx=mix(src.x-a.x,unit*.085*noise(o.a.c.id),k);
        const dy=mix(src.y-a.y,unit*.078*noise(o.a.c.id+6),k);
        const v={...src,x:x+dx,y:y+dy,a:src.a+arch*6,z:115+i};
        place(v,true);o.staged=v;
      }
      track(x,y);underPalm(x,y,1,-5-6*arch,1);
    }))return;
    felt.finishLeg();
    moved.push(...groups.get(key));
  }
  // First draw the long edges together, then bump the short ends square.
  // Keep the played card visible until the fingers are over the stack.
  const heading=end.a*.56+noise(taken.at(-1).id)*3.6;
  const order=parts.map(({a})=>a).sort((a,b)=>a.z-b.z);
  const startZ=new Map(order.map((a,i)=>[a.c.id,103+i]));
  play('gather',p,.95);
  if(!await frame(418,t=>{
    const pinch=smooth(prog(t,.04,.56)),tap=smooth(prog(t,.49,.89));
    const rock=Math.sin(Math.PI*prog(t,.49,.97));
    const across=unit*(.068*pinch-.135*tap+.055*rock);
    const along=unit*(.035*pinch-.075*rock);
    for(const o of parts){
      const a=o.staged||o.a,i=o.i;
      const lag=(i/parts.length)*.09;
      const u=smooth(prog(t,lag,.67)),v=smooth(prog(t,.3+lag,.92));
      const liftOff=Math.min(parts.length-1-i,5)*.72;
      const x=root.x+mix(a.x-root.x,liftOff*.45,u)+across;
      const y=root.y+mix(a.y-root.y,liftOff,v)+along;
      const pose={...a,x,y,a:mix(a.a,heading+noise(a.c.id)*.86,u)+rock*2.5,w:mix(a.w,unit*.99,v),z:t<.61?startZ.get(a.c.id):106+i};
      place(pose,true);o.square=pose;
    }
    underPalm(root.x+across+sideX*unit*.108*Math.sin(t*Math.PI*2),root.y+along+sideY*unit*.108*Math.sin(t*Math.PI*2),1,-5+14*pinch-17*tap,1-tap*.27);
  }))return;
  if(!await rest(82))return;
  // Carry as one aligned packet. Only the final release settles the edges.
  const deltaX=end.x-root.x,deltaY=end.y-root.y,len=dist(end,root)||1;
  const ms=clamp(306+len*.49,344,556);
  let placed=false;
  play('pull',p,.92);
  if(!await frame(ms,t=>{
    const u=smooth(prog(t,0,.88)),lifted=Math.sin(Math.PI*u);
    const leg=unit*(len<unit*.5?.28:.19)*lifted;
    const dx=-deltaY/len*leg,dy=deltaX/len*leg;
    const settle=Math.sin(Math.PI*prog(t,.834,1));
    for(const o of parts) {
      const v=tween(o.square,o.b,u,106+o.i);
      v.x+=dx;v.y+=dy-.03*unit*settle;v.a+=lifted*4;
      v.w*=1+lifted*.043;
      lift(place(v,true),lifted*.37);
    }
    if(t>.838&&!placed){play('land',p,.77);placed=true;}
    const x=mix(root.x-.067*unit,end.x,u)+dx,y=mix(root.y+.035*unit,end.y,u)+dy;
    track(x,y);underPalm(x,y,1,-8+12*u,.73-lifted*.19);
    reflow(items,u);
  }))return;
  felt.finishLeg();
  // Start when the pot lands, before the retreat and slow refill.
  felt.maybeWipe?.();
  for(const {b} of parts)if(!to.has(b.c.id))nodes.get(b.c.id)?.remove();
  renderLabels(after,after.turn);
  if(!after.hiddenScore)gain(p,MJ.score(taken));
  if(!await frame(226,t=>{
    const retreat=smooth(t);
    underPalm(end.x+sideX*unit*.21*retreat,end.y+sideY*unit*.21*retreat,1-retreat,4+retreat*18,.73*(1-t));
  }))return;
  await replenish(items,after.turn);
}

;
let game,view=new Map(),mode='busy',selected=0,drag=null,bidChoice;
let firstTurn=true,hoveredId=null;
const status=message=>{
  el('status').innerHTML=message?`<i class="line"></i>${message}<i class="line"></i>`:'';
};
const controls=html=>el('controls').innerHTML=html;
const chip=(id,label,gold=false)=>`<button class="chip ${gold?'gold':''}" id="${id}">${label}</button>`;
let toastFx;
function toast(text) {
  const n=el('toast');n.textContent=text;toastFx?.cancel();
  toastFx=n.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.78},{opacity:0}],{duration:1500});
}
function resetInput() {
  liveHand=null;
  mode='busy';selected=0;hoveredId=null;drag=null;bidChoice=null;
  status('');controls('');
}
function humanCards(){return priorityHand(game.hands[0])}
let lastGesture=null,dispatchUntil=0,turnClock=null,clockSecond=-1,available=0;
const canTarget=(v,rank)=>!!v&&(v.zone==='field'||(v.zone==='pile'&&v.p!==0&&game.piles[v.p].at(-1)?.id===v.c.id))&&v.c.rank===rank;
const matchesTarget=(m,t)=>m.kind==='take'&&canTarget(t,m.rank)&&m.target===(t.zone==='field'?-1:t.p);
function ready(){
  const moves=MJ.moves(game);
  available=moves.length;
  const eats=new Set(mode==='turn'?moves.filter(m=>m.kind==='take').map(m=>m.card.id):[]);
  for(const [id,v] of view){
    const n=nodes.get(id);
    if(!n)continue;
    const hand=v.zone==='hand'&&v.p===0&&!v.back;
    const usable=hand&&moves.some(m=>m.card.id===id);
    const target=!!selected&&moves.some(m=>m.card.id===selected&&matchesTarget(m,v));
    n.classList.toggle('clickable',target||usable);
    n.classList.toggle('movable',usable&&mode==='turn');
    n.classList.toggle('selected',id===selected);
    n.classList.toggle('match',target);
    n.classList.toggle('eligible',mode==='bid'&&usable);
    const canEat=hand&&eats.has(id);
    n.classList.toggle('eatable',canEat);
    if(canEat)n.style.setProperty('--mj-lift',(-Math.min(8,L.H*.021)*100/v.w)+'px');
    n.classList.toggle('not-target',!!((mode==='bid'&&moves.length&&hand&&!usable)||(selected&&v.zone==='field'&&!target)));
    n.tabIndex=usable||target?0:-1;
    if(hand||target){
      n.removeAttribute('aria-hidden');
      n.setAttribute('aria-label',target?'أكل '+cardName(v.c):cardName(v.c)+(canEat?'، تقدر تأكل بها':''));
      n.setAttribute('aria-disabled',String(!usable&&!target));
    }else n.setAttribute('aria-hidden','true');
  }
}
function showTurn(){
  mode='turn';selected=0;controls('');ready();
  if(webActions(game).pass){
    status('');controls(chip('pass','تمرير',true));
    el('pass').onclick=()=>{if(game&&webPass(game))waitForGame();};
  }else{
    status('<i class="dot"></i> دورك <small>'+(firstTurn?'اضغط ورقة أو اسحبها للميدان':'العب ورقة')+'</small>');
  }
}
function choose(cardId){
  if(paused||sheet.open||!game)return;
  const moves=MJ.moves(game).filter(m=>m.card.id===cardId);
  if(!moves.length)return;
  if(mode==='bid'){doMove(moves[0]);return;}
  if(mode!=='turn')return;
  if(selected===cardId){showTurn();return;}
  if(moves.length===1){
    doMove(moves[0]);return;
  }
  selected=cardId;status('');ready();
  if(moves[0].card.rank==='*'||!moves.some(m=>m.kind==='throw')){
    controls('<span class="chip">'+(moves[0].card.rank==='*'?'اختر ورقة للجوكر':'اختر الكومة')+'</span>'+chip('cancel','إلغاء'));
  }else{
    controls(chip('eat','كُل من خويّك',true)+chip('discard','ارمِ')+chip('cancel','إلغاء'));
    el('eat').onclick=()=>doMove(moves.find(m=>m.kind==='take'));
    el('discard').onclick=()=>doMove(moves.find(m=>m.kind==='throw'));
  }
  el('cancel').onclick=showTurn;
}
function dropOn(id){
  const target=view.get(id);
  if(selected&&target)doMove(MJ.moves(game).find(m=>m.card.id===selected&&matchesTarget(m,target)));
}
function illuminate(id,on){
  if(mode!=='turn'||selected||drag||paused||!game)return;
  const moves=MJ.moves(game).filter(m=>m.card.id===id&&m.kind==='take');
  for(const [key,v] of view){
    const n=nodes.get(key);
    if(!n)continue;
    n.classList.toggle('lifted',on&&key===id);
    if(v.zone==='field'||v.zone==='pile'&&v.p!==0)
      n.classList.toggle('match',on&&moves.length===1&&matchesTarget(moves[0],v));
  }
  hoveredId=on?id:null;
}
function waitForGame(start=true){
  if(start)dispatchUntil=performance.now()+1600;
  mode='busy';drag=null;selected=0;
  for(const n of nodes.values())n.classList.remove('selected','lifted','match','clickable','movable','eatable','eligible');
  if(game?.bid){for(const btn of el('controls').querySelectorAll('button'))btn.disabled=true;}
  else {controls('');status('');}
  if(start)requestRefresh();
}
function doMove(m,pose){
  if(!m||!game||paused||mode==='busy'||dispatchUntil>performance.now()||sheet.open||socialOpen()||host.hidden)return;
  const s=game;
  if(webAct(s,m)){
    firstTurn=false;
    lastGesture={id:m.card.id,pose,at:performance.now()};
    waitForGame();
  }else{restoreUI();toast('تغيّر الدور');}
}
function renderBid(){
  const b=game.bid,owner=b.owner;
  mode='bid';selected=0;status('');
  if(b.done){
    controls('');status('حُسمت الأكلة '+(!owner?'لك':'لـ '+htmlName(game,owner)));return;
  }
  const who=owner||game.spectating?'<span>مع <bdi>'+htmlName(game,owner)+'</bdi></span>':'الأكلة لك';
  // Only a raised card can challenge. Silence leaves the auction to the original timer.
  controls('<div class="bidbar"><span class="dial" role="timer" aria-label="الثواني المتبقية"><b id="sec">5</b></span><span class="take-name">'+who+'<small>على '+safeText(rankName(b.rank))+'</small></span></div>');
  ready();tickClock();
}
function paintTurnClock(s,time){
  // The status line is replaced during card selection and animations. Keep
  // one clock on the active portrait instead, including after the deck empties.
  turnClock ??= el('mjTurnClock');
  const thinking=s && webBotThinking(s);
  if(!s || s.bid || (!thinking && !Number.isFinite(time))){
    if(turnClock && !turnClock.hidden)turnClock.hidden=true;
    return;
  }
  if(!turnClock){
    turnClock=document.createElement('span');
    turnClock.id='mjTurnClock';
    turnClock.setAttribute('role','timer');
    turnClock.append(document.createElement('b'));
    turnClock.insertAdjacentHTML('beforeend','<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="23"/><circle cx="25" cy="25" r="23" pathLength="100"/></svg>');
  }
  const place=places[s.turn];
  if(turnClock.parentNode!==place.face)place.face.insertBefore(turnClock,place.sticker);
  if(turnClock.hidden)turnClock.hidden=false;
  const digit=turnClock.firstElementChild;
  const value=thinking?'…':String(Math.ceil(time));
  if(digit.textContent!==value){
    digit.textContent=value;
    turnClock.setAttribute('aria-label',thinking?'اللاعب يفكّر':'الثواني المتبقية للدور '+value);
  }
  turnClock.classList.toggle('thinking',thinking);
  turnClock.classList.toggle('urgent',!thinking && time<=(s.online?3:5));
  const offset=thinking?'75':String(100-Math.round(clamp(time/(s.online?10:30),0,1)*100));
  const arc=turnClock.lastElementChild.lastElementChild;
  if(arc.getAttribute('stroke-dashoffset')!==offset)arc.setAttribute('stroke-dashoffset',offset);
}
function tickClock(){
  const s=game&&!host.hidden?game:null;
  const time=webTimer(s);
  paintTurnClock(s,time);
  tableAudio.turn(s,time);
  if(!s||!s.bid)return;
  const digit=el('sec');
  if(!digit)return;
  if(time==null&&!game.bid.pending)return;
  const grace=s.online&&!s.bid.pending?1:0;
  const remaining=clamp(time??5,0,5+grace);
  const left=Math.max(0,remaining-grace);
  const seconds=Math.ceil(Math.max(0,left-.00001));
  if(seconds!==clockSecond){
    if(seconds>0&&seconds<4&&clockSecond>seconds)play('tick',0,game.canBid?.56:.34);
    clockSecond=seconds;
  }
  const mark=seconds?String(seconds):'…';
  if(digit.textContent!==mark){
    digit.textContent=mark;
    digit.parentElement.setAttribute('aria-label',seconds?'الثواني المتبقية':'اللحظات الأخيرة');
  }
  digit.parentElement.classList.toggle('urgent',seconds<=2);
  digit.parentElement.style.setProperty('--timer',remaining*100/(5+grace)+'%');
}

// The accepted state owns the hand. A presentation frame must never retain a
// player's turn or bid. Pin only their own actual cards, including the new draw.
function armDuringMotion(s,g){
  if(g!==generation||s!==game||(!s.myTurn&&!s.canBid)||s.spectating)return;
  const layoutNow=layout(s),ids=new Set();
  for(const [id,v] of layoutNow){
    if(v.zone!=='hand'||v.p!==0||v.back)continue;
    const n=place(v);lift(n,0);n.style.opacity='';
    n.className='playing fan';n.dataset.zone='hand';
    ids.add(id);
  }
  liveHand={generation:g,ids};
  view=layoutNow;
  if(s.bid)renderBid();else showTurn();
  tickClock();
}
function finishForInput(e){
  if(!liveHand||liveHand.generation!==generation||!game)return;
  const card=e.target.closest?.('.playing');
  if(!card||!liveHand.ids.has(+card.dataset.id))return;
  generation++;
  restoreUI();
  felt.maybeWipe?.();
}
function activeButton(e){return e.target.closest?.('.playing');}
const board=el('cards');
board.addEventListener('pointerdown',finishForInput,true);
board.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')finishForInput(e)},true);
board.addEventListener('pointerover',e=>{
  const n=activeButton(e);
  if(e.pointerType==='mouse'&&n?.classList.contains('movable'))illuminate(+n.dataset.id,true);
});
board.addEventListener('pointerout',e=>{
  if(hoveredId&&!activeButton(e)?.contains(e.relatedTarget))illuminate(hoveredId,false);
});
function boardPoint(e) {
  const r=el('board').getBoundingClientRect();
  return fingerPosition(e,r);
}
board.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||drag||paused)return;
  const n=activeButton(e);
  if(!n){
    if(selected)showTurn();
    return;
  }
  const id=+n.dataset.id,v=view.get(id);
  if(!v||!n.classList.contains('clickable'))return;
  e.preventDefault();
  if(v.zone!=='hand'){dropOn(id);return;}
  if(mode==='bid'){choose(id);return;}
  if(mode!=='turn')return;
  if(hoveredId)illuminate(hoveredId,false);
  n.setPointerCapture(e.pointerId);
  const start=boardPoint(e);
  drag={n,id,v,start,finger:e.pointerId,active:false,prev:start,at:e.timeStamp,speed:0};
});
board.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.finger||paused)return;
  const xy=boardPoint(e),dx=xy.x-drag.start.x,dy=xy.y-drag.start.y;
  const {n,id,v}=drag;
  const dt=e.timeStamp-drag.at;
  if(dt>0){
    const speed=Math.hypot(xy.x-drag.prev.x,xy.y-drag.prev.y)/dt;
    drag.speed=mix(drag.speed,clamp(speed,0,3),.45);
    drag.at=e.timeStamp;drag.prev=xy;
  }
  if(!drag.active&&Math.hypot(dx,dy)<8)return;
  if(!drag.active){
    drag.active=true;selected=id;ready();controls('');status('');play('lift',0,.72);
    n.classList.remove('selected');n.classList.add('drag');
  }
  const up=clamp(-dy/(L.H*.28));
  const pose={...v,x:v.x+dx,y:v.y+dy-L.cardW*.24,w:mix(v.w,L.cardW*1.15,up),a:v.a*(1-up)+clamp(dx/11,-16,16),z:162};
  pose.speed=drag.speed;
  drag.pose=pose;
  position(n,pose);lift(n,1);
});
function stopDrag(e,cancel=false) {
  if(!drag||drag.finger!==e.pointerId)return;
  const {n,id,v,active,start,pose}=drag;
  drag=null;
  if(n.hasPointerCapture(e.pointerId))n.releasePointerCapture(e.pointerId);
  position(n,v);lift(n,0);n.classList.remove('drag');
  if(cancel||paused){if(mode==='turn')showTurn();return;}
  if(!active){choose(id);return;}
  const xy=boardPoint(e);
  if(start.y-xy.y<Math.max(L.cardW*.61,27)){showTurn();return;}
  const moves=MJ.moves(game,0).filter(m=>m.card.id===id);
  let m=moves.length===1?moves[0]:null;
  if(!m){
    let dist=Infinity;
    for(const t of view.values()){
      if(!canTarget(t,t.c.rank))continue;
      const d=Math.hypot(t.x-xy.x,t.y-xy.y);
      const found=moves.find(k=>matchesTarget(k,t));
      if(found&&d<dist&&d<t.w*.96){dist=d;m=found;}
    }
  }
  if(m){doMove(m,pose);return;}
  selected=0;choose(id);
}
board.addEventListener('pointerup',e=>stopDrag(e));
board.addEventListener('pointercancel',e=>stopDrag(e,true));
board.addEventListener('lostpointercapture',e=>stopDrag(e,true));
board.addEventListener('click',e=>{
  if(paused||e.detail!==0&&mode!=='bid')return;
  const n=activeButton(e);
  if(!n||!n.classList.contains('clickable'))return;
  const id=+n.dataset.id;
  if(view.get(id).zone==='hand')choose(id);else dropOn(id);
});

;
// Keep the four seats mounted across redraws so focus, profile pictures and stickers persist.
const nativeSeats=['oIdent','oSeatR','oSeat','oSeatL'];
const at=(n,x,y)=>{n.style.left=x+'px';n.style.top=y+'px';};
const makeElement=(tag,css,parent)=>{
  const n=document.createElement(tag);n.className=css;parent.append(n);return n;
};
const places=seats.map(p=>{
  const labels=el('labels'),node=makeElement('button','seat',labels);
  node.type='button';node.dataset.seat=p;
  const face=makeElement('span','portFace',node);
  const portrait=makeElement('span','portPhoto',face);
  const sticker=makeElement('span','mjSticker',face);sticker.hidden=true;
  const tag=makeElement('span','portTag',node);
  const name=makeElement('bdi','',tag),partner=makeElement('small','',tag);
  partner.textContent='خويّك';
  const count=makeElement('span','count',labels);
  // A higher z-index inside #labels cannot clear a bid or a moving hand.
  // Give messages their own stacking level with no touch interception.
  const bubble=makeElement('span','mjBubble',el('board'));
  bubble.dataset.seat=p;bubble.hidden=true;bubble.dir='auto';bubble.setAttribute('role','status');
  node.onclick=()=>showPlayer(p);
  return {node,face,portrait,sticker,name,partner,count,bubble};
});
function lookupPlayer(s,p){
  const entry=s.players[p],pid=entry.pid;
  const self=p===0&&!s.spectating;
  const online=s.online?ONL.view:null;
  if(s.online&&(!online||!online.seats?.includes(pid)))return null;
  const human=online?.humans?.includes(pid);
  const account=typeof FB!=='undefined'?FB.user?.uid:null;
  let uid=self&&account?account:human?online.uids?.[pid]:null;
  if(typeof uid!=='string'||!uid||uid.length>128||/[\x00-\x1f/]/.test(uid))uid=null;
  const raw=online?online.avatars?.[pid]:G.players[p]?.ava;
  const ava=self?(online?.avatars?.[pid]||myAvatar()):raw;
  const name=online&&online.names&&typeof uiPlayerName==='function'?uiPlayerName(online,pid):entry.name;
  return {pid,uid,ava:typeof ava==='string'?ava:'',name:String(name||'لاعب')};
}
function paintPortrait(place,ava,name){
  if(place.lastAvatar===ava&&place.lastName===name)return;
  place.lastAvatar=ava;place.lastName=name;
  place.name.textContent=name;
  const photo=place.portrait;
  photo.replaceChildren();
  const initial=()=>{photo.textContent=Array.from(name.trim())[0]||'•';};
  // Use the game's resolver for avatar paths and its local catalogue of SVG avatars.
  if(/^(https?:\/\/|avatars\/|data:image\/)/i.test(ava)||typeof AV_PRO!=='undefined'&&AV_PRO.some(v=>v.id===ava)){
    const tpl=document.createElement('template');
    tpl.innerHTML=avatarHTML(ava,68);
    const pic=tpl.content.firstElementChild;
    if(pic?.matches('img,svg')){
      if(pic.localName==='img'){
        pic.alt='';pic.loading='eager';
        pic.addEventListener('error',()=>{if(pic.parentElement===photo)initial();},{once:true});
      }
      photo.append(pic);
      if(pic.hasAttribute('data-mj-avatar'))window.MajabeedImages?.prepare?.(pic);
      return;
    }
  }
  if(ava&&ava.length<=18)photo.textContent=ava;else initial();
}
function drawPlayers(s,hot){
  const {W,H,em,narrow,piles,labels}=L;
  const avatar=L.wide?Math.min(H*.097,W*.062,58):Math.min(em*3.12,W*(narrow?.117:.085),H*(narrow?.061:.089));
  const board=el('board');

  labels[2][1]=Math.max(labels[2][1],avatar*.5+Math.max(32,em*2.4));
  board.style.setProperty('--avatar',avatar+'px');
  board.style.setProperty('--rail-width',Math.min(W*.152,avatar*1.43)+'px');
  board.classList.toggle('narrow',narrow);
  for(const p of seats){
    const a=places[p],pile=piles[p];
    at(a.node,...labels[p]);
    a.node.classList.toggle('hot',hot===p);
    a.node.classList.toggle('partner',p===2&&s.teams);
    a.partner.hidden=!(p===2&&s.teams&&!L.short);
    const total=s.players[p].count;
    a.count.hidden=!total;
    a.count.textContent=total;
    if(total){
      if(narrow&&p%2){
        // In portrait the side count is normally just above the speaker's head.
        // Keep it next to the upper corner of the card while their message is up.
        a.count.style.setProperty('--mj-dx',p===1?Math.min(pile.w*.72,W-18-pile.x+pile.w*.36)+'px':'0px');
        a.count.style.setProperty('--mj-dy',(-1.42*pile.w)+'px');
      }
      at(a.count,pile.x+pile.w*(p===1?-.36:p===3?.36:.53),pile.y+pile.w*(p%2?.6:.41));
    }
  }
  const gap=L.wide?Math.max(39,Math.min(W*.083,avatar*1.7)):Math.min(W*.162,avatar*1.48);
  at(el('mjChat'),labels[0][0]-gap,labels[0][1]);
  at(el('mjReact'),labels[0][0]+gap,labels[0][1]);
  // Use board coordinates, including when the phone stays rotation-locked.
  // Reserve the full bid dial below the profile. On shorter tables put the
  // action on the foot of the fan so raised cards remain playable.
  const buttonH=clamp(em*2.5,34,48);
  const below=labels[0][1]+avatar*.5+em*.7+7;
  const fits=!L.wide&&below+buttonH+em*2.4+5<=L.statusY;
  const top=fits?below:H-buttonH-clamp(L.humanW*.1,5,15);
  at(resumeControl,labels[0][0],top);
  resumeControl.style.height=buttonH+'px';
  syncPlayers(s);
}
function syncPlayers(s){
  for(const p of seats){
    const place=places[p],data=s.players[p].empty?null:lookupPlayer(s,p);
    if(!data){place.node.hidden=true;place.bubble.hidden=true;continue;}
    const {uid,name,ava}=data;
    if(place.node.hidden)place.node.hidden=false;
    const allowed=!!uid&&typeof MiniProfile!=='undefined';
    if(place.node.disabled===allowed)place.node.disabled=!allowed;
    const title=allowed?'عرض ملف '+name:name;
    if(place.node.title!==title){
      place.node.title=title;place.node.setAttribute('aria-label',title);
    }
    paintPortrait(place,ava,name);
  }
  syncSocial(s);
}
function showPlayer(p){
  if(!game||host.hidden||sheet.open||game.players[p].empty||typeof MiniProfile==='undefined')return;
  const data=lookupPlayer(game,p);
  if(!data?.uid)return;
  dismissSocial();
  const slot=game.online&&getHost(nativeSeats[p])?.querySelector('.ava');
  if(p>0&&slot?.onclick)slot.click();
  else MiniProfile.open(data.uid,data.name,data.ava,'majabeed');
  const panel=getHost('miniProfileOverlay');
  if(panel&&!panel.classList.contains('hidden')){
    if(game.online)tableVoice.attach(data.uid,getHost('mpVoiceActions'));
    raiseSocial(panel,places[p].node);
  }
}

;
// Leave chat content, profile loading, player rights and paid reaction confirmations to Majabeed.
const makeSocialButton=(id,title,art)=>{
  const btn=makeElement('button','mjAction circle',el('board'));
  btn.type='button';btn.id=id;btn.title=title;btn.setAttribute('aria-label',title);
  btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+art+'</svg>';
  return btn;
};
const chatControl=makeSocialButton('mjChat','شات الجلسة','<path d="M6 17.8c-2.2-1.6-3.5-3.8-3.5-6.4C2.5 6.5 6.6 3 12 3s9.5 3.5 9.5 8.4-4.2 8.1-9.5 8.1c-.9 0-1.8-.1-2.6-.3L5 21.3Z"/><path d="M8.2 10h7.6m-7.6 3.4h4.6"/>');
const reactControl=makeSocialButton('mjReact','التعبيرات','<circle cx="12" cy="12" r="9.5"/><path d="M8 14c1.8 3.7 6.2 3.7 8 0M8.7 9.2v.9m6.6-.9v.9"/>');
const veil=makeElement('div','mjVeil',el('board'));
veil.hidden=true;
let floating=null;
const socialOpen=()=>!!floating;
const isChatPanel=n=>n?.id==='oChatPanel'||n?.id==='chatPanel';
// The IME may resize the WebView, the visual viewport, or both. Only
// the floating chat should follow it. Keep the felt, seats and hand in
// their original coordinate space, including while the IME slides out.
let chatViewport=null,releaseChatTimer=0;
function releaseChatViewport(){
  clearTimeout(releaseChatTimer);
  chatViewport=null;
  host.style.removeProperty('min-height');
  el('board').style.removeProperty('inset');
}
function pinChatViewport(){
  clearTimeout(releaseChatTimer);
  if(chatViewport||host.hidden||!host.clientHeight)return;
  chatViewport={width:innerWidth,height:host.clientHeight};
  // Android can also drop the bottom safe area while the keyboard is up.
  // Freeze the four already rotated insets, not the chat's visible bounds.
  const field=el('board'),edges=getComputedStyle(field);
  field.style.inset=[edges.top,edges.right,edges.bottom,edges.left].join(' ');
  host.style.setProperty('min-height',chatViewport.height+'px','important');
}
function trackChatViewport(){
  if(!chatViewport)return;
  const changed=Math.abs(innerWidth-chatViewport.width)>2;
  if(changed||innerHeight>chatViewport.height){
    releaseChatViewport();
    if(isChatPanel(floating?.panel))pinChatViewport();
  }else if(!isChatPanel(floating?.panel))unpinAfterKeyboard();
}
function unpinAfterKeyboard(){
  if(!chatViewport)return;
  if(innerHeight>=chatViewport.height)return releaseChatViewport();
  clearTimeout(releaseChatTimer);
  // On touch devices a delayed keyboard can survive the close animation.
  // Follow the actual resize, including intermediate IME animation frames.
  // A small residual difference may be the system bars changing height.
  if(chatViewport.height-innerHeight>=96)return;
  releaseChatTimer=setTimeout(releaseChatViewport,350);
}
window.addEventListener('resize',trackChatViewport);
function fitSocial(){
  if(!floating)return;
  const {panel}=floating;
  const vv=window.visualViewport;
  const h=vv?.height||innerHeight,w=vv?.width||innerWidth;
  const left=vv?.offsetLeft||0,top=vv?.offsetTop||0;
  const style=panel.style;
  style.setProperty('--mj-center',left+w*.5+'px');
  style.setProperty('--mj-screen-top',top+'px');
  style.setProperty('--mj-screen-h',h+'px');
  style.setProperty('--mj-screen-w',w+'px');
  if(!isChatPanel(panel))return;
  const rotated=!!host.dataset.mjTurn;
  panel.toggleAttribute('data-mj-compact',(rotated?w:h)<235);
  // Resolve flex height before the first focus, including rotated WebKit viewports.
  const limit=Math.min(350,(rotated?w:h)-26);
  style.setProperty('--mj-chat-h',Math.max(0,limit)+'px');
  const anchor=chatControl.getBoundingClientRect().top;
  const y=Math.min(top+h-12,Math.max(top+limit+10,anchor-10));
  style.setProperty('--mj-chat-y',y+'px');
}
function stopSocialClick(e){e.stopPropagation();}
function dismissSocial(){
  if(!floating)return;
  const {panel,source,placeholder,up,header,note}=floating;
  floating=null;
  if(isChatPanel(panel))unpinAfterKeyboard();
  layerObserver.disconnect();
  source.setAttribute('aria-expanded','false');
  veil.hidden=true;
  if(panel.id==='miniProfileOverlay'&&!panel.classList.contains('hidden'))MiniProfile.close();
  if(isChatPanel(panel))panel.classList.add('hidden');
  if(up){
    try{if(panel.matches(':popover-open'))panel.hidePopover();}catch(_){}
    panel.removeAttribute('popover');
  }
  if(placeholder){
    panel.removeEventListener('click',stopSocialClick);
    if(panel.isConnected)placeholder.replaceWith(panel);else placeholder.remove();
  }
  if(panel.id==='reactBackdrop')panel.remove();
  panel.removeAttribute('data-mj-layer');
  panel.removeAttribute('data-mj-compact');
  for(const key of ['center','screen-top','screen-h','screen-w','chat-y','chat-h'])panel.style.removeProperty('--mj-'+key);
  header?.remove();note.remove();
  if(!host.hidden&&source.isConnected&&!source.hidden)source.focus({preventScroll:true});
}
const layerObserver=new MutationObserver(()=>{
  if(floating&&(!floating.panel.isConnected||floating.panel.classList.contains('hidden')))dismissSocial();
});
function raiseSocial(panel,source){
  if(!panel||panel.classList.contains('hidden')||!panel.isConnected)return;
  const chat=isChatPanel(panel);
  panel.dataset.mjLayer=chat?'chat':'modal';
  let up=false,placeholder=null,header=null;
  if(chat){
    pinChatViewport();
    header=document.createElement('div');header.className='mjChatHead';
    header.innerHTML='<strong>شات الجلسة</strong><button type="button" aria-label="إغلاق الشات">×</button>';
    header.querySelector('button').onclick=dismissSocial;
    panel.prepend(header);
  }
  // The top layer avoids clipping by the stock, scaled game frame, without
  // cloning a single message or creating duplicate send handlers.
  if(typeof panel.showPopover==='function'){
    try{panel.setAttribute('popover','manual');panel.showPopover();up=true;}
    catch(_){panel.removeAttribute('popover');}
  }
  if(!up){
    placeholder=document.createComment('mj table panel');panel.before(placeholder);
    document.body.append(panel);
    if(chat)panel.addEventListener('click',stopSocialClick);
  }
  const note=makeElement('span','mjNote',panel);note.setAttribute('role','status');note.hidden=true;
  floating={panel,source,placeholder,up,header,note};veil.hidden=false;
  source.setAttribute('aria-expanded','true');
  fitSocial();
  layerObserver.observe(panel,{attributes:true,attributeFilter:['class']});
  if(panel.parentElement)layerObserver.observe(panel.parentElement,{childList:true});
  if(chat){
    const history=getHost('oChatHistory');
    if(history&&panel.contains(history))history.scrollTop=history.scrollHeight;
    header.querySelector('button').focus({preventScroll:true});
  }else panel.querySelector('.expressionClose,#mpClose')?.focus({preventScroll:true});
}
veil.onclick=dismissSocial;
window.addEventListener('resize',fitSocial);
window.visualViewport?.addEventListener('resize',fitSocial);
window.visualViewport?.addEventListener('scroll',fitSocial);
window.addEventListener('keydown',e=>{
  if(!floating||e.key!=='Escape')return;
  e.preventDefault();e.stopPropagation();dismissSocial();
},true);
function socialPermissions(s){
  const user=!s.spectating&&(!s.online||uiOnlineCanPlay()&&!ONL.paymentPending&&ONL.stateReady!==false);
  const chatButton=getHost(s.online?'oChatBtn':'chatBtn'),reactButton=getHost('oReactBtn');
  const policy=window.MajabeedSessionChat;
  const allowed=!!user&&!!chatButton&&(!s.online||(!ONL.cup&&getHost('onl')?.dataset.cupChatDisabled!=='true'));
  const closed=s.online&&(chatButton?.dataset.chatClosed==='true'||policy?.allows('majabeed',ONL)===false);
  const react=!!user&&s.online&&!!reactButton;
  const locked=!react||reactButton.disabled||policy?.allowsReactions('majabeed',ONL)===false;
  return {chatButton,reactButton,allowed,closed,react,locked};
}
chatControl.onclick=()=>{
  if(!game||host.hidden||sheet.open||floating)return;
  const {allowed,chatButton}=socialPermissions(game);
  if(!allowed)return;
  const panel=getHost(game.online?'oChatPanel':'chatPanel');
  if(panel?.classList.contains('hidden'))chatButton.click();
  raiseSocial(panel,chatControl);
};
reactControl.onclick=()=>{
  if(!game||host.hidden||sheet.open||floating)return;
  const {reactButton,locked}=socialPermissions(game);
  if(locked)return;
  reactButton.click();raiseSocial(getHost('reactBackdrop'),reactControl);
};
function showBubble(node,source,sticker=false){
  if(!source||source.classList.contains('hidden')){
    if(!node.hidden){node.hidden=true;node.replaceChildren();node._source=null;}
    return;
  }
  const art=source.querySelector('.expressionArt'),imageNode=source.querySelector('img');
  const text=source.textContent.trim();
  const key=[text,art?.style.backgroundPosition,imageNode?.src].join('|');
  if(node._source===key&&!node.hidden)return;
  node._source=key;node.replaceChildren();
  if(art){
    const icon=makeElement('span','mjArt',node);
    icon.style.backgroundImage=getComputedStyle(art).backgroundImage;
    icon.style.backgroundPosition=art.style.backgroundPosition;
  }else if(imageNode){
    const photo=imageNode.cloneNode(false);
    node.append(photo);
  }
  if(text)makeElement('span','mjPhrase',node).textContent=text;
  node.classList.toggle('hasArt',!!(art||imageNode));
  node.hidden=!node.childElementCount;
  if(!sticker&&!node.hidden&&!reduced.matches){
    node.animate([{opacity:.1,translate:'0 3px'},{opacity:1,translate:'0 0'}],{duration:155,easing:'ease-out'});
  }else if(!node.hidden&&!reduced.matches)node.animate([{opacity:.1,scale:sticker?'.58':'.92'},{opacity:1,scale:'1.05',offset:.71},{opacity:1,scale:'1'}],{duration:295,easing:'ease-out'});
}
// Offset coordinates belong to the board even when the entire surface is
// turned by 90 degrees. The top portrait moves with its name and partner tag.
function placeSpeech(slot,p){
  const {node,face,bubble}=slot;
  if(bubble.hidden||node.hidden||!L){
    slot.layout=null;slot.phrase=null;return;
  }
  const {W,wide,labels,em,piles}=L;
  if(slot.layout===L&&slot.phrase===bubble._source&&slot.speaker===slot.lastName&&
     slot.isPartner===slot.partner.hidden)return;
  slot.layout=L;slot.phrase=bubble._source;slot.speaker=slot.lastName;slot.isPartner=slot.partner.hidden;
  const x=labels[p][0]-node.offsetWidth/2+face.offsetLeft+face.offsetWidth/2;
  const y=labels[p][1]-node.offsetHeight/2+face.offsetTop-9;
  const top=p===2,margin=5;
  const min=top?el('menu').parentElement.offsetLeft+el('menu').parentElement.offsetWidth+margin:margin;
  const max=top?Math.min(el('score').offsetLeft-margin,wide?W*.63:W):W-margin;
  const side=wide?Math.max(66,piles[3].x-piles[3].w*.58-2*margin):W*.345;
  const width=Math.min(max-min,top?W*.5:p%2?side:W*(wide?.205:.44),em*17);
  const font=clamp(em*.89,12,17);
  bubble.style.setProperty('--limit',Math.max(48,width)+'px');
  if(top)bubble.style.setProperty('--lines',String(clamp(Math.floor((y-3)/(font*1.55)),1,3)));
  const w=bubble.offsetWidth;
  const left=clamp(x-w/2,min,max-w);
  at(bubble,left,y);
  bubble.style.setProperty('--tip',clamp(x-left-1,9,w-11)+'px');
}
// Reuse the sticker created by the classic event handler. Work in board
// coordinates so the flight rotates with the table and follows the viewer's seats.
const reactionLabels=new Map();
function clearReactionLabels(){
  for(const {label,timer} of reactionLabels.values()){clearTimeout(timer);label.remove();}
  reactionLabels.clear();
  shadow.querySelectorAll('.mjReactionFlight').forEach(n=>n.remove());
}
window.MJRealReaction=msg=>{
  if(host.hidden||!game?.online||!L||!enabled()||game.over)return false;
  const seat=pid=>game.players.findIndex(p=>!p.empty&&p.pid===pid);
  const from=seat(msg.from),to=seat(msg.targetPid);
  if(from<0||to<0||from===to)return false;
  const source=getHost(nativeSeats[to])?.querySelector('.targetExpression');
  if(!source)return false;
  const at=p=>{
    const {node,face}=places[p];
    return [L.labels[p][0]-node.offsetWidth/2+face.offsetLeft+face.offsetWidth/2,
            L.labels[p][1]-node.offsetHeight/2+face.offsetTop+face.offsetHeight/2];
  };
  const [x0,y0]=at(from),[x1,y1]=at(to);
  const board=el('board'),slot=places[to];
  const previous=reactionLabels.get(to);
  if(previous){clearTimeout(previous.timer);previous.label.remove();}
  const label=makeElement('span','mjReactionRoute',board);
  label.setAttribute('role','status');label.dir='rtl';
  label.style.cssText='position:absolute;z-index:86;pointer-events:none;display:flex;gap:4px;align-items:center;white-space:nowrap;max-width:55%;padding:3px 9px;border-radius:16px;color:#ffe3a3;background:#062a24f2;border:1px solid #d5aa5d;box-shadow:0 2px 6px #0005;font:700 12px/1.5 system-ui';
  for(const [prefix,p] of [['من',from],['إلى',to]]){
    label.append(document.createTextNode(prefix));
    const name=makeElement('bdi','',label);
    name.style.cssText='min-width:0;overflow:hidden;text-overflow:ellipsis;color:white';
    name.textContent=game.players[p].name||'لاعب';
  }
  const gap=slot.face.offsetHeight/2+8;
  label.style.left=clamp(x1-label.offsetWidth/2,5,L.W-label.offsetWidth-5)+'px';
  label.style.top=clamp(to===0?y1-gap-label.offsetHeight:y1+gap,4,board.clientHeight-label.offsetHeight-4)+'px';
  const timer=setTimeout(()=>{label.remove();reactionLabels.delete(to);},2450);
  reactionLabels.set(to,{label,timer});
  if(!reduced.matches&&board.animate){
    const fly=makeElement('span','mjReactionFlight',board);
    const size=clamp(slot.face.offsetWidth,38,62);
    fly.style.cssText='position:absolute;pointer-events:none;z-index:85;filter:drop-shadow(0 2px 3px #0006);width:'+size+'px;height:'+size+'px;left:'+(x0-size/2)+'px;top:'+(y0-size/2)+'px';
    showBubble(fly,source,true);
    fly.querySelector('.mjPhrase')?.remove();
    const move=fly.animate([{transform:'translate(0,0) scale(.7)'},{transform:'translate('+(x1-x0)+'px,'+(y1-y0)+'px) scale(1)'}],{duration:650,easing:'ease-in-out'});
    move.onfinish=move.oncancel=()=>fly.remove();
  }
  return true;
};
function syncSocial(s){
  const {allowed,closed,react,locked}=socialPermissions(s);
  if(chatControl.hidden===allowed)chatControl.hidden=!allowed;
  if(reactControl.hidden===react)reactControl.hidden=!react;
  if(reactControl.disabled!==locked)reactControl.disabled=locked;
  chatControl.classList.toggle('mjClosed',closed);
  const title=closed?'الشات مغلق، عرض السجل':s.online?'شات الجلسة':'اختصارات المحادثة';
  if(chatControl.title!==title){chatControl.title=title;chatControl.setAttribute('aria-label',title);}
  if(floating&&((floating.source===chatControl&&!allowed)||(floating.source===reactControl&&locked)))dismissSocial();
  for(const p of seats){
    const slot=places[p];
    const native=s.online&&getHost(nativeSeats[p]);
    const source=s.players[p].empty?null:getHost(s.online?['oChatBubble','oChatBubbleR','oChatBubbleT','oChatBubbleL'][p]:p?'':'chatBubble');
    showBubble(slot.bubble,source);
    if(p%2)slot.count.classList.toggle('mjAboveMessage',!slot.bubble.hidden);
    placeSpeech(slot,p);
    showBubble(slot.sticker,native?.querySelector?.('.targetExpression'),true);
  }
}
function socialMessage(records){
  if(!game||host.hidden||!enabled())return;
  for(const {target} of records){
    const node=target.nodeType===1?target:target.parentElement;
    if(!node?.classList.contains('show')||!node.textContent)continue;
    if(!floating)toast(node.textContent);
    else{
      const note=floating.note;
      note.textContent=node.textContent;note.hidden=false;
      clearTimeout(note._timer);note._timer=setTimeout(()=>note.hidden=true,2500);
    }
    break;
  }
}
const notificationObserver=new MutationObserver(socialMessage);
function observeMessages(){
  for(const id of ['toastGTxt','oToastTxt']){
    const n=getHost(id);if(n)notificationObserver.observe(n,{childList:true,attributes:true,attributeFilter:['class']});
  }
}

;
// Reuse the native session, its permission flow and native media transport.
const tableVoice=(()=>{
const voice=window.MajabeedFriendlyVoice;
const voiceDock=makeSocialButton('mjVoice','المجموعة الصوتية','<path d="M4 13v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="11" width="4" height="8" rx="2"/><rect x="18" y="11" width="4" height="8" rx="2"/><path d="M9 13v4m3-7v10m3-7v4"/>');
voiceDock.hidden=true;voiceDock.dataset.voice='panel';
// Keep details under sound, even on tables without voice.
el('menu').parentElement.append(voiceDock,el('mjDetails'));
const voiceTitle=makeElement('span','',voiceDock);voiceTitle.textContent='المجموعة الصوتية';
voiceDock.onclick=()=>{
 if(!floating&&!host.hidden&&!voiceDock.hidden&&!sheet.open)voice?.openTablePanel(voiceDock);
};
const makeDirect=(id,action)=>{
 const b=makeSocialButton(id,'','');
 b.classList.add('mjAudio');b.dataset.voice=action;
 b.removeAttribute('aria-expanded');b.removeAttribute('aria-haspopup');b.hidden=true;
 b.onclick=()=>{if(!floating&&!host.hidden&&!sheet.open)voice?.direct?.(action,b);};
 el('menu').parentElement.append(b);return b;
};
const mic=makeDirect('mjMic','mic'),sound=makeDirect('mjListen','sound');
let hintUntil=0,lastMic=false;
const audience=makeElement('button','mjAudioHint',el('board'));
audience.type='button';audience.hidden=true;audience.setAttribute('aria-live','polite');
audience.onclick=()=>{if(!host.hidden&&!sheet.open&&!floating)voice?.direct?.('sound',audience);};
function directState(button,label,on,art,lock){
 if(button.title!==label){
  button.title=label;button.setAttribute('aria-label',label);
 }
 if(button.dataset.art!==art){button.innerHTML=voice.icon(art);button.dataset.art=art;}
 button.setAttribute('aria-pressed',String(on));
 button.disabled=lock;
}
const styles=makeElement('style','',shadow);
styles.textContent=".mjVoiceBadge{position:absolute;bottom:0;right:0;display:grid;place-items:center;box-sizing:border-box;\n width:16px;height:16px;z-index:9;pointer-events:none;line-height:1;background:#0a392d;color:#ffdf90;\n border:1px solid #f0cb83;border-radius:50%;box-shadow:0 1px 3px #0006}\n.mjVoiceBadge svg{width:11px!important;height:11px!important;display:block;fill:none;stroke:currentColor;stroke-width:2.3}\n.mjVoiceBadge[data-status=mic]{background:#a9f1bf;color:#062b1b}\n.mjVoiceBadge:is([data-status=muted],[data-status=soundOff]){background:#462625;color:#ffb6a1;border-color:#d6937e}\n.mjVoiceBadge[data-status=unknown]:after{content:\"؟\";font:700 11px/1 Arial}\n.mjVoiceBadge[data-status=away]{background:#c3cbc9;width:10px;height:10px;border-color:#143232}\n\n.tools .mjAudio{position:relative;inset:auto;transform:none;grid-row:3;width:2.55em;height:2.55em;touch-action:none;user-select:none;-webkit-touch-callout:none}\n.tools .mjAudio[hidden],.mjAudioHint[hidden]{display:none!important}\n.tools .mjAudio[aria-pressed=true]{background:#255941;color:#ffde97;border-color:#ffd47c}\n.tools #mjMic[aria-pressed=true]{background:#b9f1c7;color:#102f1e}\n.tools button.mjAudio svg{display:block;width:1.38em;height:1.38em;stroke:currentColor;fill:none}\n.tools .mjAudio:disabled{opacity:.65}\n.mjAudioHint{position:absolute;z-index:80;left:50%;transform:translateX(-50%);bottom:23%;max-width:80%;padding:5px 12px;border-radius:24px;color:#ffdead;background:#092e28f2;border:1px solid #eac07d;font:700 12px/1.4 system-ui}\n.mjAudioHint.readOnly{pointer-events:none}\n.portFace .mjVoiceBadge{right:-2px;bottom:-2px}\n.surface[data-format=landscape] .tools button.mjAudio{width:31px;height:31px}\n.surface[data-format=landscape] .mjAudioHint{bottom:22%;left:66%;font-size:11px}\n@media(max-width:360px){.tools button.mjAudio{width:2.28em;height:2.28em}}\n";
function displayVoice(s){
 const ok=!!window.MajabeedVoiceCore?.visible(s)&&!!getHost("mjFriendlyVoice")&&game?.online&&!game.spectating&&!host.hidden&&s.context.roomId===ONL.room;
 const modern=ok&&s.modern&&s.enabled;
 mic.hidden=sound.hidden=!modern;
 if(modern&&s.microphone&&(!lastMic||audience.textContent!==voice.audience(s)))hintUntil=Date.now()+4400;
 lastMic=!!(modern&&s.microphone);
 audience.hidden=!modern||s.accepted&&(!s.microphone||Date.now()>=hintUntil);
 if(modern){
  const lock=!!s.pending||s.phase==='reconnecting';
  const playing=s.phase==='joined'&&s.playback&&s.prefs.volume>0;
  directState(mic,s.prefs.hold?'اضغط باستمرار للتحدث':s.microphone?'إغلاق المايك':'تشغيل المايك',s.microphone,s.microphone?'mic':'off',lock);
  directState(sound,playing?'كتم السماعة':'تشغيل السماعة',playing,playing?'sound':'soundOff',lock);
  if(!audience.hidden){
   const hint=voice.audience(s);
   if(audience.textContent!==hint)audience.textContent=hint;
   audience.disabled=s.accepted;audience.classList.toggle('readOnly',s.accepted);
  }
  if(!voiceDock.dataset.mixer){voiceDock.querySelector('svg')?.remove();voiceDock.insertAdjacentHTML('afterbegin',voice.icon('mix'));voiceDock.dataset.mixer='1';}
 }
 voiceDock.hidden=!ok;
 voiceDock.classList.toggle('connected',!!ok&&s.phase==='joined');
 voiceDock.classList.toggle('broadcast',!modern&&!!ok&&s.microphone);
 const label=modern?'إعدادات الصوت':s.microphone?'المايك يعمل':s.phase==='joined'?'متصل بالصوت':'المجموعة الصوتية';
 if(voiceTitle.textContent!==label){
   voiceTitle.textContent=label;
   voiceDock.title=label;
   voiceDock.setAttribute('aria-label',label==='المجموعة الصوتية'?label:'المجموعة الصوتية، '+label);
 }
 voiceDock.setAttribute('aria-expanded',String(!!getHost("mjVoicePanel")));
 for(const p of seats){
   const speaking=ok&&getHost(nativeSeats[p])?.querySelector('[data-mj-voice-speaking="true"]');
   places[p].face.classList.toggle('speaking',!!speaking);
   if(voice?.mark){
    const person=modern&&s.participants.find(user=>user.playerId===game.players[p]?.pid);
    voice.mark(places[p].face,person?voice.badge(s,person):'');
   }
 }
}
return {
 sync(){displayVoice(voice?.getController()?.snapshot()||{});},
 attach(uid,container){voice?.mountPlayerActions(uid,container);},
 stop(){mic.hidden=sound.hidden=audience.hidden=voiceDock.hidden=true;voice?.closeTablePanel();},
 open:()=>!!getHost('mjVoicePanel')
};
})();
const sheet=el('sheet'),content=el('content');
const btn=(id,text,primary=false)=>'<button class="wide '+(primary?'gold':'')+'" id="'+id+'">'+text+'</button>';
const tabs=(key,choices)=>'<div class="tabs" data-key="'+key+'">'+choices.map(([value,label])=>'<button aria-pressed="'+(opts[key]===value)+'" data-value="'+value+'">'+label+'</button>').join('')+'</div>';
function closeSheet(){ if(sheet.open)sheet.close(); }
el('close').onclick=closeSheet;
sheet.addEventListener('click',e=>{
  const rect=sheet.getBoundingClientRect();
  if(e.target===sheet&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))closeSheet();
});

// Use the classic read-only renderer inside the table's own dialog. Opening
// the classic backdrop directly would make the live game inert and hide it.
function sessionInfo(){
  if(!game)return null;
  const classic=window.UISessionDetails;
  if(!game.online){
    if(typeof G==='undefined'||!G.players||typeof MajabeedDeckCore==='undefined')return null;
    return classic?.describe?.({
      seats:G.players,handCards:HAND-1,deckOrder:MajabeedDeckCore.normalizeDeckSettings(),
      hideScore:game.hiddenScore,friendlyChatEnabled:true
    });
  }
  const v=ONL.view;
  if(!v?.seats)return null;
  const enabled=v.friendlyChatEnabled!==false&&ONL.friendlyChatEnabled!==false;
  const info=classic?.describe?.(v);
  if(info)return {...info,chatEnabled:enabled};
  // Classic currently describes four seats only. A duel uses the same
  // public dealing fields. Never infer settings from a depleted hand or pile.
  const integer=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max?x:null;
  const dealerCards=integer(v.handCards,7,15)!==null?v.handCards+1:integer(v.handLimit,8,16);
  const order=v.deckOrder||{},r=order.ranks;
  const ranks=Array.isArray(r)&&r.length===13&&new Set(r).size===13&&r.every(n=>integer(n,2,14)!==null)?r:null;
  return {players:v.seats.length,dealerCards:dealerCards??'غير متاح',
    jokerCount:integer(order.jokerCount,0,100),basras:integer(order.basraCount,5,32),
    ranks,mode:['fixed','custom','random'].includes(order.mode)?order.mode:null,
    hideScore:v.hideScore===true,chatEnabled:enabled};
}
let detailsKey='';
function renderSessionDetails(){
  let info=null,body='';
  try{
    info=sessionInfo();
    const key=JSON.stringify(info);
    if(key===detailsKey&&content.querySelector('.uiSessionDetailGrid'))return;
    body=window.UISessionDetails?.detailsHTML?.(info);
    detailsKey=key;
  }catch(_){}
  if(body)content.innerHTML=body;
  else if(!content.querySelector('.mjDetailsUnavailable')){
    content.innerHTML='<p class="mjDetailsUnavailable">تفاصيل هذه الجلسة غير متاحة حاليًا.</p>';
  }
}

function openSheet(page='options'){
  if(!game)return;
  let name='إعدادات الطاولة';
  sheet.dataset.page=page;
  el('mjDetails').setAttribute('aria-expanded',String(page==='details'));
  if(page==='details'){
    name='تفاصيل الجلسة';
    renderSessionDetails();
  }else if(page==='score'){
    name='نقاط الجولة';
    content.innerHTML='<div class="summary">'+game.players.map((p,i)=>p.empty?'':'<div class="row"><bdi>'+htmlName(game,i)+'</bdi><small>'+p.count+' ورقة</small><b>'+(game.hiddenScore?'—':Number(p.score)+' نقطة')+'</b></div>').join('')+'</div>'+
      '<p class="muted">'+(game.hiddenScore?'النقاط مخفية حسب إعداد الجلسة.':'المتبقّي في الرزمة '+game.deck.length+' ورقة.')+'</p>'+btn('resume','رجوع للطاولة',true);

  }else{
    content.innerHTML='<h3>اتجاه اللعب</h3>'+tabs('format',[['portrait','لعب طولي'],['landscape','لعب عرضي']])+
      '<h3>لون الورق</h3>'+tabs('paper',[['ivory','عاجي'],['snow','أبيض'],['aged','معتّق']])+
      '<h3>سرعة حركة الورق</h3>'+tabs('speed',[[.68,'بطيئة'],[1,'طبيعية'],[1.55,'سريعة']])+
      '<div class="row">ظهور اليد عند اللعب<button class="toggle" id="handToggle" aria-pressed="'+opts.hands+'">'+(opts.hands?'مفعّل':'متوقف')+'</button></div>'+

      '<div style="margin:14px 0 10px;border-top:1px solid #f4cd793b;padding-top:12px">'+btn('leave','خروج من الطاولة')+'</div>'+btn('resume','أكمل اللعب',true);

    el('leave').classList.add('quit');
    el('leave').onclick=()=>{
      const native=getHost(game.online?'oExit':'exitBtn');
      if(!native)return;
      closeSheet();native.click();requestRefresh();
    };
    el('handToggle').onclick=()=>{
      opts.hands=!opts.hands;window.MajlisUI?.setPref('hands',opts.hands);
      el('handToggle').setAttribute('aria-pressed',String(opts.hands));
      el('handToggle').textContent=opts.hands?'مفعّل':'متوقف';
      if(!opts.hands)el('hands').replaceChildren();
    };
    content.querySelectorAll('[data-value]').forEach(b=>b.onclick=()=>{
      const key=b.parentElement.dataset.key;
      opts[key]=key==='speed'?Number(b.dataset.value):b.dataset.value;
      window.MajlisUI?.setPref(key,opts[key]);if(key==='paper')surface.dataset.paper=opts.paper;
      if(key==='format'){chooseDirection(opts.format);}
      for(const x of b.parentElement.children)x.setAttribute('aria-pressed',String(x===b));
    });
  }
  if(el('resume'))el('resume').onclick=closeSheet;
  el('title').textContent=name;
  if(!sheet.open)sheet.showModal();
  sheet.scrollTop=0;
}
function setSound(enabled){
  opts.audio=enabled;foley.setEnabled(enabled);
  const title=enabled?'كتم الصوت':'تشغيل الصوت';
  const n=el('sound');n.title=title;n.setAttribute('aria-label',title);
  n.querySelector('svg').innerHTML=el(enabled?'i-sound':'i-muted').innerHTML;
}
el('sound').onclick=()=>setSound(webSound(game,!opts.audio));
el('score').onclick=()=>openSheet('score');
el('menu').onclick=()=>openSheet();
el('mjDetails').onclick=()=>openSheet('details');
sheet.addEventListener('close',()=>{
  if(!sheet.open){el('mjDetails').setAttribute('aria-expanded','false');delete sheet.dataset.page;}
});
shadow.addEventListener('pointerdown',()=>{if(opts.audio)foley.unlock();},{passive:true});
shadow.addEventListener('click',e=>e.stopPropagation());
window.addEventListener('keydown',e=>{
  if(host.hidden||host.inert||sheet.open||socialOpen()||tableVoice.open()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||
     e.composedPath().some(t=>t.isContentEditable||/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)))return;
  if(e.key==='Escape'){
    if(selected)showTurn();else openSheet();
  }else if(/^\d$/.test(e.key)){
    if(opts.audio)foley.unlock();
    const c=humanCards()[e.key==='0'?9:+e.key-1];
    if(c)choose(c.id);
  }
});

;
// Return, recovery and the renderer own separate UI states. No simulated
// reconnect, permission or turn. Only delegate to the ordinary table action.
const resumeControl=makeElement('button','chip',el('board'));
resumeControl.id='mjResumeControl';resumeControl.type='button';resumeControl.hidden=true;
const connecting=makeElement('span','chip',el('board'));
connecting.id='mjConnecting';connecting.hidden=true;connecting.setAttribute('role','status');
connecting.textContent='بانتظار الاتصال…';
function mustReturnToNative(){
  return !!(window.UISessionReturn?.blocked('majabeed')||getHost('uiReturnPrompt')||
    getHost('uiSessionDetailsDialog')||getHost('onl')?.inert||ONL.paymentPending);
}
function dismissRecovery(){
  resumeControl.hidden=connecting.hidden=true;
}
function syncRecovery(s){
  touchGuard.refresh();
  const lost=s.online&&ONL.stateReady===false;
  connecting.hidden=!lost;
  const native=s.online&&getHost('uiResumeControl');
  const can=!!(native&&!lost&&!s.spectating&&uiOnlineCanPlay()&&
      ONL.view.autoControlled?.[ONL.you]&&ONL.view.canResumeControl===true);
  resumeControl.hidden=!can;
  if(!can)return;
  const title=native.textContent.trim()||'أستعيد التحكم';
  if(resumeControl.textContent!==title)resumeControl.textContent=title;
  resumeControl.disabled=!!native.disabled||title.startsWith('جار');
}
resumeControl.onclick=()=>{
  if(!game?.online||host.hidden||sheet.open||socialOpen()||mustReturnToNative())return;
  syncRecovery(game);
  if(resumeControl.hidden||resumeControl.disabled)return;
  getHost('uiResumeControl')?.click();
  syncRecovery(game);
};

;
// Keep the actual table outside any locks that were active while the lobby
// was loading. Never clear the game's locks or simulate an action for a player.
const touchGuard=(()=>{
  const loader=getHost('pageLoader');
  const syncLoader=()=>{
    // A connection loss can skip the final hide after the 260ms fade.
    // The next entry/exit raises opacity back to 1. Re-arm immediately,
    // including when the real board has yielded to a native dialog.
    if(!loader)return;
    const transparent=!loader.hidden&&!loader.classList.contains('hidden')&&loader.style.opacity==='0';
    loader.toggleAttribute('data-mj-faded',transparent);
  };
  const loading=new MutationObserver(syncLoader);
  function watch(){
    if(loader)loading.observe(loader,{attributes:true,attributeFilter:['style','hidden','class']});
    syncLoader();
  }
  function stop(){
    loading.disconnect();
    loader?.removeAttribute('data-mj-faded');
    clearTap();
  }
  function attach(){
    // Only attach once a live, validated table exists. In particular the saved
    // mode cannot be a sibling locked by a login or lobby popup during boot.
    host.removeAttribute('inert');
    host.style.removeProperty('pointer-events');
    nextProbe=0;
    document.body.append(host);
  }
  function detach(){
    clearTap();
    host.remove();
    liftedOver=null;
    host.style.removeProperty('z-index');
    veil.hidden=true;
  }
  const modal=()=>visible('quitConfirm')||sheet.open||socialOpen()||tableVoice.open()||
    document.body.classList.contains('mjTutorialOpen')||getHost('frame')?.inert||
    !!document.querySelector('dialog[open],.mjEntryOffer:not([hidden])');
  let nextProbe=0,liftedOver=null;
  function refresh(){
    if(!host.isConnected)attach();
    if(liftedOver&&(!liftedOver.isConnected||getComputedStyle(liftedOver).opacity!=='0')){
      liftedOver=null;host.style.removeProperty('z-index');
    }
    if(document.hidden||host.hidden||modal())return;
    // A prior UI can leave this one node inert. Don't change the parent
    // frame, prompt or any other sibling.
    if(host.hasAttribute('inert'))host.removeAttribute('inert');
    if(!veil.hidden)veil.hidden=true;
    if(performance.now()<nextProbe||drag)return;
    nextProbe=performance.now()+900;
    const blockedBy=key=>{
      const rect=el(key).getBoundingClientRect();
      const n=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
      if(!n||n===host||n.closest('dialog,[role=dialog],[aria-modal=true],iframe'))return null;
      for(let a=n;a&&a!==document.body;a=a.parentElement){
        // Ignore any visible UI. Only compensate for an entirely transparent
        // site layer covering both corners of the table, below the social UI.
        if(getComputedStyle(a).opacity==='0')return a;
      }
      return null;
    };
    const layer=blockedBy('menu');
    if(layer&&blockedBy('score')===layer){
      const z=Number(getComputedStyle(layer).zIndex);
      if(z>=690&&z<10100){
        host.style.setProperty('z-index',String(z+1),'important');
        liftedOver=layer;
      }
    }
  }

  // Android can send a complete touch sequence without the follow-up click.
  // Use the same control once. No replay for a scroll, drag, canceled touch,
  // a different screen, or any card already handled by the pointer path.
  let pick=null,pending=0,late=null,handled=null;
  function clearTap(){
    clearTimeout(pending);pending=0;pick=null;late=null;handled=null;
  }
  const control=e=>e.composedPath().find(n=>n?.matches?.('button,.playing.clickable'));
  const capture={capture:true,passive:true};
  shadow.addEventListener('pointerdown',e=>{
    clearTap();
    if(e.pointerType==='touch')handled=control(e);
  },capture);
  shadow.addEventListener('touchstart',e=>{
    const node=control(e),hadPointer=handled===node;
    clearTap();
    if(!e.isTrusted||!node||node.disabled||e.touches.length!==1||!game||host.hidden)return;
    const card=node.classList.contains('playing');
    if(card&&hadPointer)return;
    const t=e.touches[0];
    pick={node,card,x:t.clientX,y:t.clientY,at:e.timeStamp,identity:game.identity,
      key:lastState,open:sheet.open,token:t.identifier};
  },capture);
  const near=(a,t)=>t&&t.identifier===a.token&&Math.hypot(t.clientX-a.x,t.clientY-a.y)<11;
  shadow.addEventListener('touchmove',e=>{
    if(pick&&!near(pick,e.touches[0]))clearTap();
  },capture);
  for(const type of ['pointercancel','touchcancel'])shadow.addEventListener(type,clearTap,capture);
  shadow.addEventListener('touchend',e=>{
    const a=pick,t=e.changedTouches[0];
    if(!a||!e.isTrusted||e.touches.length||e.timeStamp-a.at>600||!near(a,t)){clearTap();return;}
    pending=setTimeout(()=>{
      pick=null;pending=0;
      if(!game||game.identity!==a.identity||document.hidden||host.hidden||!enabled()||
         sheet.open!==a.open||!a.node.isConnected||a.node.disabled||drag||
         (!sheet.open&&modal())||document.elementFromPoint(a.x,a.y)!==host||
         !a.node.contains(shadow.elementFromPoint(a.x,a.y)))return;
      if(a.card){
        if(a.key!==lastState||!a.node.classList.contains('clickable'))return;
        const id=+a.node.dataset.id;
        if(view.get(id)?.zone==='hand')choose(id);else dropOn(id);
      }else a.node.click();
      late={node:a.node,until:performance.now()+550};
    },210);
  },capture);
  shadow.addEventListener('click',e=>{
    const duplicate=late&&e.isTrusted&&e.detail!==0&&late.node===control(e)&&performance.now()<late.until;
    clearTap();
    if(duplicate){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('visibilitychange',()=>{clearTap();nextProbe=0;});
  return {watch,stop,attach,detach,refresh};
})();

// Keep the reference renderer downstream of the stock game. Never simulate a turn,
// settle an auction locally, or delay a server move on account of an animation.
let failed=null,refresh=0,poll=0,raf=0,lastState='',lastBid='',lastLayout='';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const enabled=()=>window.MJReal?.enabled?.()===true&&document.body.classList.contains('mj-real');
const visible=id=>{const node=getHost(id);return node&&!node.hidden&&!node.classList.contains('hidden');};
function stateKey(s){
  return JSON.stringify([s.identity,s.turn,s.myTurn,s.canBid,s.meCanPlay,s.deck.length,s.hiddenScore,s.settleSeq,
    s.players.map((p,i)=>[p.name,p.score,p.count,p.handCount,s.piles[i].at(-1)?.id]),
    s.field.map(c=>c.id),s.hands[0].map(c=>c.id),s.online&&!!ONL.view?.allowPartner,
    s.bid&&[s.bid.owner,s.bid.cards.map(c=>c.id),s.bid.done,s.bid.pending],s.online&&!!ONL.view?.canPass]);
}
// Keep the board behind the existing result instead of falling through to the classic table.
// Keep the stock confirmation, including its warnings and leave handler.
// A pending exit is still a live game. Allow state updates behind the dialog.
function syncQuit(open){
  const frame=getHost('frame');
  if(!frame||frame.hasAttribute('data-mj-quit')===open)return;
  frame.toggleAttribute('data-mj-quit',open);
  host.inert=open;
  if(open){
    dismissSocial();closeSheet();
    host.style.removeProperty('z-index');
    getHost('quitCancelBtn')?.focus({preventScroll:true});
  }else if(!host.hidden&&!finishing)el('menu').focus({preventScroll:true});
}
let finishing=null;
function layoutResult(){
  const frame=getHost('frame');
  if(!frame||!finishing)return;
  const rotation=surface.dataset.rotate||'none';
  const shape=rotation==='none'?[host.clientWidth,host.clientHeight]:[host.clientHeight,host.clientWidth];
  frame.dataset.mjFinish=game.online?'online':'local';
  finishing.dataset.mjResult=rotation;
  finishing.dataset.mjShape=shape[0]>shape[1]?'wide':'tall';
  window.dispatchEvent(new Event('mj-result-layout'));
}
function showResult(){
  if(finishing)return;
  finishing=getHost(game.online?'oOver':'results');
  if(!finishing)return;
  generation++;
  dismissRecovery();dismissSocial();closeSheet();tableVoice.stop();
  notificationObserver.disconnect();
  resetInput();
  host.inert=true;
  host.style.removeProperty('z-index');
  if(raf)cancelAnimationFrame(raf);raf=0;
  status('');controls('');
  layoutResult();
}
function endResult(){
  if(!finishing)return;
  getHost('frame')?.removeAttribute('data-mj-finish');
  finishing.removeAttribute('data-mj-result');
  finishing.removeAttribute('data-mj-shape');
  finishing=null;host.inert=false;
}

function removeBoard(){
  syncQuit(false);
  endResult();
  tableVoice.stop();
  tableAudio.reset();
  dismissRecovery();
  dismissSocial();releaseChatViewport();notificationObserver.disconnect();
  clearReactionLabels();closeSheet();host.hidden=true;touchGuard.detach();
  if(raf)cancelAnimationFrame(raf);raf=0;
  generation++;felt.stopWipe?.();resetInput();clearCards();
  view=new Map();game=null;lastState='';lastBid='';
  lastGesture=null;turnClock=null;firstTurn=true;dispatchUntil=0;
  el('board').querySelectorAll('.gain').forEach(n=>n.remove());
}
function hideTable(nativeView=false){
  // Initial watchMode runs inside the loading script before the loader commits.
  if(enabled())document.body.classList.toggle('mj-real-entry',!failed&&!nativeView);
  if(game||!host.hidden)removeBoard();
}
function fallback(err){
  console.warn('Majabeed portrait fallback',err?.message||'frame');
  failed=game?.identity||'current';hideTable();
}
function frameClock(){
  if(host.hidden||finishing||!enabled()){raf=0;return;}
  try{tickClock();}catch(_){}
  raf=requestAnimationFrame(frameClock);
}
function paint(){
  view=settleBoard(game);
  lastLayout=L.W+'x'+L.H;
}
function restoreUI(){
  if(!game||host.hidden)return;
  resetInput();paint();
  if(dispatchUntil>performance.now()){
    if(game.bid)renderBid();
    waitForGame(false);return;
  }
  if(game.bid){renderBid();return;}
  if(game.myTurn){
    showTurn();tickClock();
  }else{
    mode='bot';
    status('دور <bdi>'+htmlName(game,game.turn)+'</bdi>');
  }
}
function resizeTable(){
  if(host.hidden||!game)return;
  applyDirection();
  if(finishing){layoutResult();return;}
  const next=size();
  if(next.W+'x'+next.H===lastLayout)return;
  if(drag)stopDrag({pointerId:drag.finger},true);
  generation++;
  restoreUI();
  felt.maybeWipe?.();
}
function makeThrow(a,b){
  let item,card,kind;
  if(b.bid){
    item=b.bid.table.throws.at(-1);
    if(!item||a.bid?.cards.some(c=>c.id===item.id))return;
    card=b.bid.cards.find(c=>c.id===item.id);
    kind=a.bid?'bid':'take';
  }else if(!a.bid){
    card=b.field.find(c=>!a.field.some(old=>old.id===c.id));
    if(!card)return;
    item={p:card.by??a.turn};kind='throw';
  }
  if(!item||!card)return;
  const m={kind,p:item.p,card,rank:b.bid?.rank??card.rank};
  let before=snapshotOrigin(a,b);
  if(!before.hands[m.p]?.some(c=>c.id===card.id)){
    if(m.p===0&&!a.spectating)return;
    before={...before,hands:before.hands.slice()};
    before.hands[m.p]=[...before.hands[m.p],card];
  }
  return [before,b,m];
}
function stepsFor(a,b){
  const steps=[];
  if(!a||a.identity!==b.identity)return steps;
  if(a.bid&&!b.bid){
    const mid=snapshotSettlement(a,b);
    if(mid.bid.table.throws.length>a.bid.table.throws.length){
      const final=makeThrow(a,mid);if(final)steps.push(final);
    }
    if(b.piles[mid.bid.owner]?.length)steps.push([mid,b,{kind:'settle'}]);
  }else{
    const step=makeThrow(a,b);
    if(step)steps.push(step);
  }
  return steps;
}
async function playSteps(steps,g,pose){
  for(const [a,b,m] of steps){
    if(g!==generation)return;
    view=settleBoard(a);
    // settleBoard resets the buttons. Re-arm the real player's stationary
    // cards immediately, while the opponent's card is still in flight.
    if(game.myTurn||game.canBid)armDuringMotion(game,g);
    else if(b===game&&b.bid&&m.kind!=='settle')renderBid();
    if(m.kind==='settle')await collect(a,b);
    else await throwOrTake(a,b,m,pose?.id===m.card?.id?pose.pose:null);
    if(g!==generation)return;
    view=settleBoard(b);
  }
}
async function moveTo(a,b,fresh){
  const g=++generation;
  resetInput();turnClock=null;dispatchUntil=0;
  const key=b.bid?JSON.stringify(b.bid.table.throws.map(t=>t.id)):'';
  if(key!==lastBid){clockSecond=-1;lastBid=key;}
  const steps=stepsFor(a,b),pose=lastGesture;
  felt.transition?.(a,b,steps.at(-1)?.[2].kind==='settle');
  lastGesture=null;
  const noFx=reduced.matches||document.hidden;
  // Reduced motion omits hand tweens. Keep one contact or sweep cue for
  // the resulting state without running a second renderer.
  if(reduced.matches&&!document.hidden&&steps.length){
    const action=steps.at(-1)[2];
    play(action.kind==='settle'?'pull':'slap',action.p??b.lastEater,.84);
  }
  if(fresh){
    L=size();lastLayout=L.W+'x'+L.H;
    if(!noFx&&!b.bid&&b.piles.every(p=>!p.length)&&b.field.length===13){
      armDuringMotion(b,g);
      await opening(b);
    }
  }else if(steps.length&&!noFx){
    try{
      await playSteps(steps,g,pose&&performance.now()-pose.at<2200?pose:null);
    }catch(e){console.warn('Majabeed skipped animation',e.message);}
  }
  if(g!==generation)return;
  restoreUI();
  felt.maybeWipe?.();
  if(!fresh&&b.myTurn&&!a?.myTurn)play('turn',0,.66);
}
function sync(){
  if(!enabled())return;
  tableVoice.sync();
  const online=visible('onl'),local=visible('game');
  if(!online&&!local){
    felt.clear();
    failed=null;hideTable();return;
  }
  // Preserve same-game tracks through temporary overlays and quit cancellation.
  const resultShown=online?visible('oOver'):visible('results');
  const resolving=online?ONL.active&&ONL.status==='over'&&!window.MajabeedFinale?.presentation():G?.phase==='end';
  if(resultShown||resolving){
    if(getHost('frame')?.hasAttribute('data-mj-quit')){
      getHost('quitConfirm')?.classList.add('hidden');
      syncQuit(false);
    }
    if(game&&!host.hidden&&game.online===online)showResult();
    return;
  }
  if(finishing)hideTable();
  if(online&&mustReturnToNative()||
     visible('onlWait')&&online||
     visible('forceUpdate')||getHost('frame')?.dataset.majabeedGame==='baloot'){
    hideTable();return;
  }

  if(failed){hideTable();return;}
  let s;
  try{s=makeSnapshot(game);}catch(e){fallback(e);return;}
  if(!s){
    if(game&&online&&ONL.status==='over'&&window.MajabeedFinale?.presentation())return;
    hideTable(online&&ONL.status==='playing'&&!!ONL.view);return;
  }
  tableJokers.sync(s);
  tableRug.sync(s);
  if(sheet.open&&sheet.dataset.page==='details')renderSessionDetails();
  const key=stateKey(s);
  if(game&&key===lastState){
    syncQuit(!!visible('quitConfirm'));
    syncRecovery(s);
    syncPlayers(s);
    if(dispatchUntil&&performance.now()>=dispatchUntil){
      dispatchUntil=0;
      restoreUI();
    }else if(s.online&&!dispatchUntil&&!drag&&
             (mode==='turn'||mode==='bid'&&!s.bid?.done)&&
             webActions(s).moves.length!==available){
      // A short input hold can expire without a new server snapshot.
      if(mode==='bid')renderBid();else showTurn();
    }
    return;
  }
  if(sheet.open&&s.bid&&!game?.bid)closeSheet();
  const fresh=host.hidden||!game||game.identity!==s.identity;
  if(fresh){
    removeBoard();
    touchGuard.attach();host.hidden=false;applyDirection();
    document.body.classList.remove('mj-real-entry');
    observeMessages();
    tableAudio.clearClassic();
    setSound(webSound(s));
  }
  const old=game;game=s;lastState=key;
  syncQuit(!!visible('quitConfirm'));
  syncRecovery(s);
  if(fresh)tableVoice.sync();
  if(!raf)raf=requestAnimationFrame(frameClock);
  moveTo(old,s,fresh).catch(fallback);
}
function requestRefresh(){
  if(!enabled()||refresh)return;
  refresh=requestAnimationFrame(()=>{refresh=0;try{sync();}catch(e){fallback(e);}});
}
// Real-table effects have a single owner. Keep spoken rank and joker calls,
// chat clips, invitations, wins, and the group microphone on their normal paths.
const tableAudio=(()=>{
  const classicClips=new Set(['drop1','drop2','arrive','deckSingle','deckRefill','deckDeal','tick','fastTick']);
  const paperClips=new Set(['dragSound','throwSound','dropSound','eatSound']);
  const restore=[];
  let lastTurnSecond=null,selecting=false;

  function owns(){
    if(!enabled()||failed||getHost('frame')?.dataset.majabeedGame==='baloot')return false;
    if(!host.hidden)return true;
    // Native deal sounds can be emitted synchronously, before the portrait
    // observer gets its first animation frame.
    if(visible('quitConfirm')||visible('results')||visible('forceUpdate'))return false;
    if(visible('onl'))return typeof ONL!=='undefined'&&ONL.active&&ONL.status==='playing'&&
      !!ONL.view&&!visible('oOver')&&!visible('onlWait')&&!mustReturnToNative();
    return visible('game')&&typeof G!=='undefined'&&G.players?.length===4;
  }
  // The training adapter clicks a hidden card to call the original selection
  // handler. Its synthetic click is redundant; chat and button taps are not.
  function selectCard(card){
    selecting=true;
    try{card.click();}finally{selecting=false;}
  }
  function route(object,key,match){
    const original=object?.[key];
    if(typeof original!=='function')return;
    function routed(...args){
      if((!match||match(args[0]))&&owns())return null;
      return original.apply(this,args);
    }
    object[key]=routed;
    restore.push(()=>{if(object[key]===routed)object[key]=original;});
  }
  function clearClassic(){
    // Invalidate only outstanding paper decodes. stopAll() would also cancel
    // unrelated voice/rank cues and affect the shared sound manager.
    const manager=window.GameSoundManager;
    if(manager){
      for(const channel of ['action','arrive','deck']){
        if(manager._requests?.[channel])manager._requests[channel]++;
      }
      if(manager.timerInterval||manager.currentTimerSource)manager.stopTimerTick?.();
      for(const source of manager.activeSources||[]){
        if(!source.buffer||![...classicClips].some(key=>manager.buffers?.[key]===source.buffer))continue;
        try{source.stop();}catch(_){}
        try{source.disconnect();}catch(_){}
      }
    }
    for(const key of paperClips){
      const clip=typeof _voiceCache!=='undefined'&&_voiceCache[key];
      if(!clip)continue;
      const state=typeof _voicePlayback!=='undefined'&&_voicePlayback.get(key);
      if(state){state.pending.length=0;state.current=null;}
      try{clip.pause();clip.currentTime=0;}catch(_){}
    }
  }
  function reset(){
    foley.stop();lastTurnSecond=null;clockSecond=-1;
  }
  function modeChanged(){
    reset();
    if(!enabled()){
      while(restore.length)restore.pop()();
      return;
    }
    if(restore.length)return;
    const sfx=typeof SFX!=='undefined'?SFX:null;
    for(const name of ['turnWarning','tickdown','waqfOpen','throw','eat','steal','draw','settleSweep','settle'])route(sfx,name);
    route(sfx,'tick',()=>selecting);
    route(window.GameSoundManager,'_playSound',name=>classicClips.has(name));
    route(window.GameSoundManager,'startTimerTick');
    route(window,'playVoice',name=>paperClips.has(name));
    if(owns())clearClassic();
  }
  function turn(s,time){
    if(!s||s.bid||!s.myTurn||!Number.isFinite(time)){
      lastTurnSecond=null;return;
    }
    const second=Math.ceil(time);
    if(second>0&&second<=5&&lastTurnSecond!==null&&second<lastTurnSecond)play('tick',0,.48);
    lastTurnSecond=second;
  }
  function unlock(){
    if(enabled()&&!document.hidden&&typeof muted!=='undefined'&&!muted)foley.unlock();
  }
  function visibleAgain(){
    if(document.hidden)reset();
    else if(!host.hidden&&opts.audio)unlock();
  }
  // iOS requires a trusted gesture to open an audio context. Unlock on the
  // menu tap that enters the table, not just after the first card is played.
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
  document.addEventListener('visibilitychange',visibleAgain);
  document.addEventListener('pause',reset);
  document.addEventListener('resume',visibleAgain);
  window.addEventListener('pagehide',reset);
  return {modeChanged,turn,reset,clearClassic,selectCard};
})();

function watchMode(){
  touchGuard.stop();
  tableAudio.modeChanged();
  observer.disconnect();clearInterval(poll);poll=0;
  if(refresh)cancelAnimationFrame(refresh);refresh=0;
  failed=null;
  if(!enabled()){tableVoice.stop();hideTable();felt.clear();host.remove();return;}
  touchGuard.watch();
  for(const key of ['game','waqf','onl','quitConfirm','onlWait','oOver','results','forceUpdate','pageLoader']){
    const target=getHost(key);
    if(target)observer.observe(target,{attributes:true,attributeFilter:['class','hidden','inert','data-majabeed-table',...(key==='pageLoader'?['style']:[])]});
  }
  const frame=getHost('frame');
  if(frame)observer.observe(frame,{childList:true});
  for(const key of ['field','oField','hand','oHand','contested','oWaqfStack']){
    const target=getHost(key);
    if(target)observer.observe(target,{childList:true});
  }
  // Covers transport acknowledgements without a DOM mutation. The deadline
  // is painted independently by frameClock and always comes from the live game.
  poll=setInterval(()=>{if(!document.hidden&&(visible('game')||visible('onl')||game))requestRefresh();},180);
  requestRefresh();
}
const observer=new MutationObserver(requestRefresh);
if(typeof ResizeObserver==='function'){
  const geometry=new ResizeObserver(resizeTable);
  geometry.observe(host);
  geometry.observe(el('board'));
}
function loadPreferences(e){
 const p=window.MajlisUI?.prefs;if(!p)return;
 opts.speed=Number(p.speed);opts.hands=p.hands==='true';opts.paper=p.paper;surface.dataset.paper=opts.paper;
 if(!e||e.detail?.key==='format'){
  requestedDirection=p.format==='auto'?null:p.format;
  if(!host.hidden&&game)resizeTable();
 }
}
window.addEventListener('mj-pref-change',loadPreferences);
loadPreferences();
window.addEventListener('mj-real-change',watchMode);
window.addEventListener('mj-real-refresh',()=>{if(enabled()&&host.hidden&&!game)watchMode();});
window.addEventListener('resize',resizeTable);
window.addEventListener('pageshow',watchMode);
window.addEventListener('pagehide',()=>{
  touchGuard.stop();tableVoice.stop();observer.disconnect();clearInterval(poll);hideTable();
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestRefresh();});
watchMode();

;
window.MJRealBoardReady=true;
})();