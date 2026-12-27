// Rules of the game, without any display. Checked against the owner's copy of Titan.
// Game state g: v version, cfg options, n names, t turn, p active player, ph phase (0 split and roll, 1 move, 2 fight, 3 recruit),
// roll, s scores, w warbands (o owner, h land, c creatures, sym emblem), b battle or null, win null | 0 | 1 | 2 (draw), log newest first,
// bot {seat, level} in solo games.
const VERSION=24;
// [power, skill]
const C={titan:[6,4],angel:[6,4],archangel:[9,4],guardian:[12,2],warlock:[5,4],ogre:[6,2],centaur:[3,4],gargoyle:[4,3],lion:[5,3],troll:[8,2],cyclops:[9,2],ranger:[4,4],gorgon:[6,3],minotaur:[4,4],warbear:[6,3],griffon:[5,4],wyvern:[7,3],behemoth:[8,3],unicorn:[6,4],giant:[7,4],dragon:[9,3],hydra:[10,3],serpent:[18,2],colossus:[10,4]};
const FLY=["angel","archangel","guardian","gargoyle","ranger","gorgon","griffon","wyvern","dragon"],SHOOT=["warlock","ranger","gorgon","minotaur","giant","dragon","hydra"],LORD=["titan","angel","archangel"],BASE=["ogre","centaur","gargoyle"];
// terrain: [color, creatures from weakest to strongest, how many of each are needed to recruit the next]
const T={plains:["#e3c12f",["centaur","lion","ranger"],[2,2]],woods:["#8ccf93",["centaur","warbear","unicorn"],[3,2]],brush:["#94913a",["gargoyle","cyclops","gorgon"],[2,2]],jungle:["#2f7a50",["gargoyle","cyclops","behemoth","serpent"],[2,3,2]],marsh:["#6b469c",["ogre","troll","ranger"],[2,2]],hills:["#7a5230",["ogre","minotaur","unicorn"],[3,2]],desert:["#e8803a",["lion","griffon","hydra"],[3,2]],swamp:["#3a6cc4",["troll","wyvern","hydra"],[3,2]],mountains:["#bd3a2c",["lion","minotaur","dragon","colossus"],[2,2,2]],tundra:["#aedcea",["troll","warbear","giant","colossus"],[2,2,2]],tower:["#d3d4da"]};
// colors of the players, chosen for each new game (cfg.col: two different places in PALETTE): the color, and a deeper one for the markers of the picture pack
const PALETTE=[["#b07be8","#6a3a9c"],["#35b6c9","#14707c"],["#e5534b","#9a1c22"],["#5b8def","#2747a0"],["#5dbb63","#2b6e35"],["#f0893a","#a34f10"]];
const COL=["",""],DEEP=["",""];
function setColors(c){(c||[0,1]).forEach((k,o)=>{[COL[o],DEEP[o]]=PALETTE[k]||PALETTE[o]})}
setColors();
const hd=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[0]+a[1]-b[0]-b[1]));
const xy=([q,r],s)=>[s*1.73*(q+r/2),s*1.5*r];
const hex=(x,y,s)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/180*(60*i-90);return (x+s*Math.cos(a))+","+(y+s*Math.sin(a))}).join(" ");
// company emblems, 24x24: shield, sword, axe, tower, crown, hammer, banner, spear, helm, cross
const SYM=["M12 2L21 5V12Q20 19 12 23Q4 19 3 12V5Z","M11 1H13L14.5 4V15H18V17.5H13.5V22H10.5V17.5H6V15H9.5V4Z","M10.8 2H13.2V22H10.8ZM14.5 4Q21 3 22 10 18 13 14.5 12ZM9.5 4Q3 3 2 10 6 13 9.5 12Z","M4 2H8V5H10V2H14V5H16V2H20V9H18V22H14V16Q12 13 10 16V22H6V9H4Z","M2 6L7 11 12 3 17 11 22 6 20 20H4Z","M4 3H20V10H13.5V22H10.5V10H4Z","M4 1H6.5V3H21L16.5 8.5 21 14H6.5V23H4Z","M12 1L16 9H13.3V23H10.7V9H8Z","M4 10Q4 2 12 2T20 10V22H13.2V13H17V10.5H7V13H10.8V22H4Z","M8 2H16L14 10 22 8V16L14 14 16 22H8L10 14 2 16V8L10 10Z"];
// size: map (2 = 30 lands, 5 = original 96). truce: rounds without attacks; with a half, the player who did not start may attack first. max: warbands per player.
// hz: 0 no terrain effects, 1 all, 2 obstacles only. last: battle rounds. start: starting creatures.
// lax: only a full warband has to split; otherwise Titan's forced split on turn 1.
// back: strikes back are rolled automatically.
// back (automatic strikes back) is chosen for each new game, not by mode
const MODES={
  beginner:{size:2,die:6,truce:3,max:3,start:5,hz:0,last:5,lax:1},
  medium:{size:2,die:6,truce:2.5,max:4,start:6,hz:2,last:7,lax:1},
  advanced:{size:5,die:6,truce:3,max:12,start:8,hz:1,last:7,lax:0,back:0}
};
// chosen for a new game, over any mode: a single warband each, never split, without a limit. Its battle decides the game, so it is longer.
const ONE={one:1,top:99,last:12};
// largest warband: 7 in every mode, as in Titan (top: only with ONE, and in games saved by an older version)
const cap=g=>g.cfg.top||7,lastRound=g=>g.cfg.last||7;
// the starting company, before its forced split
const isRaw=(g,w)=>!g.cfg.one&&!g.cfg.lax&&(!!w.raw||w.c.length===8);
const mustSplit=(g,i)=>{const w=g.w[i];return isRaw(g,w)||(!g.cfg.one&&!!g.cfg.lax&&g.t>=2&&w.c.length>=cap(g)&&g.w.filter(x=>x.o===w.o).length<g.cfg.max)};
const lands=Object.keys(T).filter(k=>k!=="tower");
// Exits: block = must start here, arch = may start here, arrow = may start or continue, triple = must continue here
// Small map (size 2), 30 lands: nine wheels of six lands side by side, all empty in the middle, like the original where every third cell is a void.
// RIM: the 22 lands of the outer edge, counterclockwise; the inner ring turns clockwise, the other passages go both ways.
// WHEEL: for each sixth of the center, the spoke, the two outer lands after it and the inner land; then the three lands added on the left, and on the right.
// Four towers, all on the outer edge: top and bottom (where the players start), left and right. Two or three of each terrain.
const WHEEL="plains tower marsh mountains jungle desert swamp brush hills plains marsh tundra plains tower marsh mountains jungle desert swamp brush hills jungle woods tundra tower brush woods tower hills woods".split(" ");
const RIM=[0,1,2,4,5,6,24,25,26,9,10,12,13,14,16,17,18,27,28,29,21,22];
// Original map (size 5), 96 lands, transcribed from the board: 6 towers, inner ring 1000-6000, middle track 1-42, outer track 101-142.
// It is a hex tiling where every third cell is a void. The layout of signs repeats every 60 degrees, counterclockwise from the top.
const BIG=5,WORLD={middle:"plains woods brush hills jungle plains desert marsh hills brush woods jungle marsh swamp",outer:"plains brush marsh jungle plains brush desert marsh brush plains swamp marsh brush jungle plains brush marsh desert plains brush swamp marsh brush plains jungle marsh brush desert plains brush marsh swamp plains brush jungle marsh brush plains desert marsh brush swamp"};
let POS,LAND,E,MAP;
const turn=(p,k)=>k?turn([p[0]+p[1],-p[0]],k-1):p;// k sixths of a turn, counterclockwise
function setWheels(){
  POS=[];for(let k=0;k<6;k++)POS.push(...[[2,-2],[2,-3],[1,-3],[1,-1]].map(p=>turn(p,k)));POS.push([-3,-1],[-4,0],[-4,1],[3,1],[4,0],[4,-1]);
  LAND=[...WHEEL];E=[];
  // a tower is entered by an arch only, and left by an arrow on each side
  const tw=j=>LAND[j]==="tower",way=(a,b)=>E.push([a,b,tw(b)?"arch":"arrow"]),both=(a,b)=>{way(a,b);way(b,a)},I=k=>3+4*(k%6);
  RIM.forEach((a,i)=>{const b=RIM[(i+1)%22];if(tw(a)||tw(b))both(a,b);else{way(a,b);E.push([b,a,"arch"])}});
  for(let k=0;k<6;k++){way(I(k+1),I(k));both(4*k,I(k))}
  [[6,8],[8,9],[18,20],[20,21]].forEach(([a,b])=>both(a,b));
}
function setWorld(){const six=l=>[0,1,2,3,4,5].flatMap(k=>l.map(p=>turn(p,k)));
POS=[...six([[0,-4]]),...six([[0,-1]]),...six([[0,-2],[-1,-2],[-1,-3],[-2,-3],[-3,-2],[-3,-1],[-2,-1]]),...six([[0,-5],[-1,-5],[-2,-4],[-3,-4],[-4,-3],[-4,-2],[-5,-1]])];
const mid=WORLD.middle.split(" ");LAND=[...Array(6).fill("tower"),...[0,1,2].flatMap(()=>["mountains","tundra"]),...mid,...mid,...mid,...WORLD.outer.split(" ")];E=[];
const T=k=>(k+6)%6,I=k=>6+(k+6)%6,M=n=>12+(n+41)%42,O=n=>54+(n+41)%42;
for(let n=1;n<=42;n++)E.push([M(n),M(n+1),"triple"],[O(n+1),O(n),"triple"]);
for(let k=0;k<6;k++){const m=n=>M(n+7*k),o=n=>O(n+7*k);E.push([I(k),I(k+1),"arrow"],[I(k+1),I(k),"arrow"],[I(k),m(1),"block"],[m(1),I(k),"arch"],[m(2),m(7),"arch"],[m(7),m(2),"arch"],
[m(4),o(3),"block"],[o(3),m(4),"arch"],[m(5),o(6),"block"],[o(6),m(5),"arch"],...[o(1),m(3),M(7*k-1)].flatMap(a=>[[T(k),a,"arrow"],[a,T(k),"arch"]]))}}
// lands within n steps of a, ignoring the signs
function around(a,n){const seen=new Set([a]);let at=[a];while(n--){const next=[];E.forEach(e=>{if(at.includes(e[0])&&!seen.has(e[1])){seen.add(e[1]);next.push(e[1])}});at=next}return seen}
// drawing: center and outline of a land
const mid=p=>MAP===BIG?[67.5*p[0],77.94*(p[1]+p[0]/2)]:xy(p,45);
const outline=p=>{const[x,y]=mid(p);if(MAP!==BIG)return hex(x,y,40);const odd=(p[0]-p[1]+300)%3===1;
return[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i,v=Math.PI/3*i+(((i%2===0)===odd)?-1:1)*Math.PI/6,px=45*Math.cos(a),py=45*Math.sin(a),k=.27;return(x+(px+(77.94*Math.cos(v)-px)*k)*.97)+","+(y+(py+(77.94*Math.sin(v)-py)*k)*.97)}).join(" ")};
function setMap(R){if(R===MAP)return;MAP=R;R===BIG?setWorld():setWheels()}
function fresh(cfg,names,opts={}){
  setMap(cfg.size);
  const side=Math.random()<.5?1:0,p=Math.random()<.5?1:0,s=Math.floor(Math.random()*10);
  const c=["titan","angel",...BASE,...(cfg.start===8?BASE:cfg.start===6?["ogre"]:[])];
  return{v:VERSION,cfg,n:[...names],t:0,p,ph:0,roll:0,s:[0,0],win:null,b:null,...opts,log:[["start",names[p],p]],
    w:[0,1].map(o=>({o,sym:(s+o*3)%10,h:(cfg.size===BIG?[0,3]:[1,13])[o^side],raw:cfg.lax?0:1,c:[...c]}))};
}
// Turn phases (g.ph): 0 split then roll, 1 move, 2 fight, 3 recruit
const power=(g,n,o)=>n==="titan"?6+Math.floor(g.s[o]/100):C[n][0];
const foeAt=(g,h,o)=>g.w.findIndex(x=>x.h===h&&x.o!==o);
const engs=g=>g.w.map((x,i)=>i).filter(i=>g.w[i].o===g.p&&foeAt(g,g.w[i].h,g.p)>=0);
function paths(g,i){const w=g.w[i],out={};if(g.ph!==1||w.m)return out;const truce=g.t<2*g.cfg.truce,foe=at=>foeAt(g,at,w.o)>=0,mate=at=>g.w.some((x,k)=>k!==i&&x.h===at&&x.o===w.o);
const put=p=>{let k=p.length-1;if(truce)while(k>0&&foe(p[k]))k--;if(k>0&&!mate(p[k]))out[p[k]]=p.slice(0,k+1)};
const go=(at,left,path)=>{if(path.length>1&&(!left||(!truce&&foe(at)))){put(path);return}const all=E.filter(e=>e[0]===at),of=t=>all.filter(e=>e[2]===t),bl=of("block"),tr3=of("triple");(path.length===1?(bl.length?bl:all):tr3.length?tr3:of("arrow")).forEach(e=>e[1]!==path[path.length-2]&&go(e[1],left-1,[...path,e[1]]))};go(w.h,g.roll,[w.h]);
if(g.roll===g.cfg.die&&!g.tp){const jump=j=>{if(!out[j]){out[j]=[w.h,j];out[j].tp=1}};
if(LAND[w.h]==="tower"&&w.c.some(c=>LORD.includes(c))){const zone=g.cfg.size===BIG?around(w.h,6):null;POS.forEach((p,j)=>{if(!g.w.some(x=>x.h===j)&&(LAND[j]==="tower"||(zone?zone.has(j):hd(p,POS[w.h])<=g.cfg.size)))jump(j)})}
if(!truce&&w.c.includes("titan")&&g.s[w.o]>=400)g.w.forEach(x=>{if(x.o!==w.o&&!mate(x.h))jump(x.h)})}return out}
const movable=g=>g.w.map((x,i)=>i).filter(i=>g.w[i].o===g.p&&Object.keys(paths(g,i)).length);
// At least one warband must move, and the two halves of a split must separate, whenever a legal move exists
function mayStop(g){const mv=movable(g).filter(i=>Object.values(paths(g,i)).some(p=>!p.tp));return!mv.length||(g.w.some(x=>x.o===g.p&&x.m)&&!mv.some(i=>g.w.some((x,k)=>k!==i&&x.o===g.p&&x.h===g.w[i].h)))}
function endMove(g){g.w=g.w.filter((x,i)=>{const k=g.w.findIndex(y=>y.h===x.h&&y.o===x.o);if(k<i){g.w[k].c.push(...x.c);return false}return true});g.ph=engs(g).length?2:3}
function startBattle(g,a){const d=foeAt(g,g.w[a].h,g.p),two=[g.w[a],g.w[d]];const land=LAND[two[0].h];g.b={a,d,land,hz:g.cfg.hz,one:g.cfg.one?1:0,e:land==="tower"?2:two[0].from||0,tower:land==="tower",side:1,phase:"move",round:1,first:[1,1],start:two.map(x=>x.c.reduce((t,c)=>t+val(g,c,x.o),0)),u:two.flatMap((x,s)=>x.c.map(c=>({n:c,s,at:null,dmg:0})))};g.log.unshift(["battle",LAND[two[0].h],...two.map(x=>[x.o,x.sym])])}
function recruits(w,land,max=7){if(w.c.length>=max)return[];const n=x=>w.c.filter(c=>c===x).length;
if(land==="tower")return[...BASE,...(n("guardian")||w.c.some(c=>!LORD.includes(c)&&c!=="warlock"&&n(c)>=3)?["guardian"]:[]),...(n("titan")||n("warlock")?["warlock"]:[])];const[,ch,need]=T[land];
return ch.filter((x,i)=>ch.slice(i).some(n)||(i&&n(ch[i-1])>=need[i-1]))}
// Battle
// Battle boards: 27 flat-top hexes in columns A-F, numbered from the top. Marks on a hex side belong to the higher hex ("top").
// Sides are 0 N, 1 NE, 2 SE, 3 S, 4 SW, 5 NW.
const OFF=[0,-1,-2,-3,-3,-3],DIR=[[0,-1],[1,-1],[1,0],[0,1],[-1,1],[-1,0]],CENTER=[0,-1];
const spot=c=>{const q=c.charCodeAt(0)-65;return[q-3,+c[1]+OFF[q]]};
const FIELD=[3,4,5,6,5,4].flatMap((n,q)=>[...Array(n)].map((_,i)=>[q-3,i+OFF[q]]));
const BOARDS={plains:"",woods:"tree A0 C2 E0 E2 D5",brush:"bramble A0 B2 C1 D1 D4 D5 E2 F0",jungle:"tree B0 D3 F1;bramble A1 C0 C2 C4 D2 E3 F0",marsh:"bog A0 D1 C2 C3 E2 E4",swamp:"bog B2 C0 D3 D5 F2;tree C1 C3 E1",tundra:"drift A2 B2 C0 C1 C3 D3 E1 E4 F2",
desert:"sand A1 A2 B2 D0 D1 D2 D5 E0 E1 E4 F0;dune A1:01 B2:012 D1:4 D2:25 E1:23 E4:15 D5:05;cliff B2:3 D2:34 E4:0",
hills:"tree C1 C3 F2;slope D0:234 B1:012345 E2:012345 D4:012345 B3:0125",
mountains:"volcano D2;slope D0:23 C0:234 B0:34 C1:34 D2:01235 D3:2345 E2:3 F0:345 F2:035 F3:45 B2:0125 A2:0 B3:025 C4:012;cliff D2:4 F2:4 B3:1",
tower:"wall D2:012345 D1:015 D3:234 C1:045 C2:345 E1:012 E2:123"};
const HZ=Object.fromEntries(Object.entries(BOARDS).map(([k,v])=>{const hex={},side={},kinds=[];v.split(";").filter(Boolean).forEach(g=>{const[h,...l]=g.split(" ");kinds.push(h);l.forEach(x=>{const[c,d]=x.split(":"),p=spot(c)+"";if(d)[...d].forEach(i=>{(side[p]=side[p]||{})[i]=h});else hex[p]=h})});return[k,{hex,side,kinds}]}));
const NATIVE={bramble:["gargoyle","cyclops","gorgon","behemoth","serpent"],bog:["ogre","troll","ranger","wyvern","hydra"],sand:["lion","griffon","hydra"],dune:["lion","griffon","hydra"],drift:["troll","warbear","giant","colossus"],slope:["ogre","lion","minotaur","unicorn","dragon","colossus"],volcano:["dragon"]};
const native=(n,h)=>(NATIVE[h]||[]).includes(n);
const shown=(b,k)=>k&&(b.hz===1||(b.hz===2&&["tree","bog","cliff"].includes(k)))?k:undefined;
const ground=(b,p)=>shown(b,HZ[b.land].hex[p+""]);
const edge=(b,top,low)=>shown(b,(HZ[b.land].side[top+""]||{})[DIR.findIndex(d=>top[0]+d[0]===low[0]&&top[1]+d[1]===low[1])]);
const cliff=(b,p,q)=>edge(b,p,q)==="cliff"||edge(b,q,p)==="cliff";
// Entry sides for the three possible approaches: attacker on a 4-hex side, defender on the 3-hex side facing it
const ENTRY=[["F0 F1 F2 F3","A0 A1 A2"],["A0 B0 C0 D0","D5 E4 F3"],["A2 B3 C4 D5","D0 E0 F0"]].map(e=>e.map(x=>x.split(" ").map(spot)));
const pow=(g,u)=>power(g,u.n,g.w[u.s?g.b.d:g.b.a].o);
const on=b=>b.u.filter(u=>u.at),foes=(b,u)=>on(b).filter(x=>x.s!==u.s&&hd(x.at,u.at)===1&&!cliff(b,x.at,u.at));
const free=(b,p)=>!on(b).some(u=>hd(u.at,p)===0);
// b.one: too many creatures for the way in. The titan comes in first, and is lost if left outside, so that it cannot hide there; the others may wait there and come in later.
function reach(b,u){if(u.moved||(u.at&&foes(b,u).length))return[];if(b.one&&!u.at&&u.n!=="titan"&&b.u.some(x=>x.s===u.s&&x.n==="titan"&&!x.at))return[];if(b.tower&&u.s&&!u.at&&!u.rf)return FIELD.filter(p=>hd(p,CENTER)<=1&&free(b,p));
const max=C[u.n][1],fly=FLY.includes(u.n),best=new Map(),out=new Map(),todo=[[u.at,0]],go=(p,c)=>{if(c<=max&&c<(best.get(p+"")??9)){best.set(p+"",c);todo.push([p,c])}};
while(todo.length){todo.sort((x,y)=>x[1]-y[1]);const[f,c]=todo.shift();(f?FIELD.filter(p=>hd(f,p)===1):ENTRY[b.e][u.s]).forEach(p=>{const h=ground(b,p),up=f&&edge(b,p,f),nat=native(u.n,h);if(h==="volcano"&&!nat)return;
const slow=!nat&&(h==="bramble"||h==="drift"||(h==="sand"&&!fly)),shut=h==="tree"||(h==="bog"&&!nat)||!free(b,p);
if(fly){if(!shut&&c+(slow?2:1)<=max)out.set(p+"",p);go(p,c+1)}
else if(!shut&&!(f&&cliff(b,f,p))){const z=c+(slow||up==="wall"||(up==="slope"&&!native(u.n,"slope"))?2:1);if(z<=max)out.set(p+"",p);go(p,z)}})}return[...out.values()]}
// Straight line between two hexes; the two nudges give both choices when it runs along a side
const line=(a,z,n,e)=>[...Array(n+1)].map((_,i)=>{const q=a[0]+(z[0]-a[0])*i/n+e,r=a[1]+(z[1]-a[1])*i/n+2*e,t=-q-r;let Q=Math.round(q),V=Math.round(r),S=Math.round(t);const dq=Math.abs(Q-q),dr=Math.abs(V-r),ds=Math.abs(S-t);if(dq>dr&&dq>ds)Q=-V-S;else if(dr>ds)V=-Q-S;return[Q,V]});
// Number to roll and dice for u striking t, or null when no clear shot exists
function odds(g,u,t){const b=g.b,n=hd(u.at,t.at),def=C[t.n][1],P=pow(g,u);let skill=C[u.n][1],dice=P,plus=0;const here=ground(b,u.at),there=ground(b,t.at);
if(n>1&&u.n==="warlock")return{num:def,dice:Math.floor(P/2)};
if(n===1){const down=edge(b,u.at,t.at),up=edge(b,t.at,u.at);if(down==="slope"&&native(u.n,"slope"))dice++;if(up==="slope"&&!native(u.n,"slope"))skill--;if(down==="dune"&&native(u.n,"dune"))dice+=2;if(up==="dune"&&!native(u.n,"dune"))dice--;if(down==="wall")skill++;if(up==="wall")skill--;if(here==="bramble"&&!native(u.n,"bramble"))skill--}
else{const ways=[.001,-.001].map(e=>line(u.at,t.at,n,e)).filter(l=>l.slice(1,-1).every(p=>free(b,p)&&ground(b,p)!=="tree")&&l.slice(1).every((p,i)=>{const q=l[i],far=n===3&&(hd(u.at,CENTER)===0||hd(t.at,CENTER)===0);return[[q,p,i===0],[p,q,i===n-1]].every(([top,low,end])=>{const m=edge(b,top,low);return!m||end||(m==="wall"&&far)})})).map(l=>l.slice(1).reduce((k,p,i)=>k+(edge(b,p,l[i])==="wall"?1:0)+(i<n-1&&ground(b,p)==="bramble"&&!native(u.n,"bramble")?1:0),0));
if(!ways.length)return null;skill-=Math.min(...ways)+(n===3?1:0);dice=Math.floor(P/2);if(there==="volcano")plus++}
if(here==="volcano")dice+=2;if(there==="bramble"&&native(t.n,"bramble")&&!native(u.n,"bramble"))plus++;
return{num:Math.min(6,Math.min(6,Math.max(1,4-Math.max(1,skill)+def))+plus),dice}}
function targets(g,u){const b=g.b;if(!u.at||u.s!==b.striker||u.done)return[];const live=x=>x.dmg<pow(g,x),near=foes(b,u);if(near.length)return near.filter(live);
if(u.s!==b.side||!SHOOT.includes(u.n))return[];return on(b).filter(x=>{const d=hd(u.at,x.at);return x.s!==u.s&&live(x)&&d>1&&d<=C[u.n][1]-1&&(u.n==="warlock"||!LORD.includes(x.n))&&!!odds(g,u,x)})}
function strike(g,u,t){const d=hd(u.at,t.at),{num:need,dice}=odds(g,u,t),rolls=[...Array(dice)].map(()=>1+Math.floor(Math.random()*6));
let hits=rolls.filter(r=>r>=need).length;const total=hits,dead=[],give=x=>{const k=Math.min(hits,pow(g,x)-x.dmg);if(k<=0)return;x.dmg+=k;hits-=k;if(x.dmg>=pow(g,x))dead.push(x.n)};give(t);
if(d===1)foes(g.b,u).filter(x=>x!==t&&(o=>o.num<=need&&o.dice>=dice)(odds(g,u,x))).forEach(give);u.done=1;g.log.unshift(["hit",g.n[g.w[u.s?g.b.d:g.b.a].o],u.n,t.n,need,rolls.join(""),total,dead,g.w[u.s?g.b.d:g.b.a].o,g.w[u.s?g.b.d:g.b.a].sym,Math.max(0,pow(g,t)-t.dmg),pow(g,t),[g.b.u.indexOf(u),g.b.u.indexOf(t),g.b.u.map(x=>x.dmg)]])}
// loser: 0 attacker, 1 defender, 2 both. how: undefined, "time", "flee" or "yield"
function finish(g,loser,how){const b=g.b;b.u=b.u.filter(u=>u.dmg<pow(g,u));const both=[g.w[b.a],g.w[b.d]];both.forEach((w,s)=>{const keep=b.u.filter(u=>u.s===s).map(u=>u.n);w.dead=w.c.includes("titan")&&(!keep.includes("titan")||loser===s||loser===2);w.c=keep});
if(loser===2){both.forEach(w=>w.c=[]);g.log.unshift(["draw"])}else{const L=both[loser],W=both[1-loser],pts=how==="time"?0:how==="flee"?Math.floor(b.start[1]/2):b.start[loser],old=g.s[W.o];L.c=[];g.s[W.o]+=pts;let ang=0;for(let k=Math.floor(old/100);k<Math.floor(g.s[W.o]/100)&&W.c.length<cap(g);k++){W.c.push((k+1)%5?"angel":"archangel");ang++}
if(loser===0&&!b.reinf&&!(how==="yield"&&b.first[0]))W.due=1;if(loser===1&&how!=="flee"&&b.sum!==2)W.sm=1;g.log.unshift(["win",g.n[W.o],pts,how||"",ang,W.o,W.sym])}
const out=[...new Set(both.filter(x=>x.dead).map(x=>x.o))];if(out.length)g.win=out.length>1?2:1-out[0];both.forEach(x=>delete x.dead);g.w=g.w.filter(x=>x.c.length&&!out.includes(x.o));g.b=null;g.ph=engs(g).length?2:3}
function advance(g){const b=g.b;if(b.phase==="move"){const gone=b.u.filter(u=>u.s===b.side&&u.at&&u.moved),band=g.w[b.side?b.d:b.a];if(gone.length)g.log.unshift(["step",g.n[band.o],gone.map(u=>u.n),band.o,band.sym]);if(b.side===0&&b.sum===1)b.sum=3;if(b.first[b.side]&&b.one){b.u=b.u.filter(u=>u.s!==b.side||u.at||u.n!=="titan");b.first[b.side]=0}if(b.first[b.side]){b.u.forEach(u=>{if(u.s===b.side&&!u.at&&u.rf)b.start[u.s]-=val(g,u.n,g.w[u.s?b.d:b.a].o);if(u.s===b.side&&u.s&&!u.at&&u.rf)b.reinf=0});b.u=b.u.filter(u=>u.s!==b.side||u.at);b.first[b.side]=0}b.phase="strike";b.striker=b.side;b.u.forEach(u=>u.done=0);const cold=b.u.filter(u=>u.at&&ground(b,u.at)==="drift"&&!native(u.n,"drift"));cold.forEach(u=>u.dmg++);if(cold.length)g.log.unshift(["cold",cold.map(u=>u.n)])}
else if(b.striker===b.side)b.striker=1-b.side;
else{if(!b.sum&&b.u.some(u=>u.s===1&&u.dmg>=pow(g,u)))b.sum=1;b.u=b.u.filter(u=>u.dmg<pow(g,u));b.phase="move";b.side=1-b.side;b.u.forEach(u=>{u.moved=0;delete u.still});if(b.side===1)b.round++}
const slain=[b.a,b.d].map((k,s)=>g.w[k].c.includes("titan")&&!b.u.some(u=>u.s===s&&u.n==="titan"));if(slain[0]||slain[1])return finish(g,slain[0]&&slain[1]?2:slain[0]?0:1);
const has=s=>b.u.some(u=>u.s===s);if(b.phase==="move"&&(!has(0)||!has(1)))return finish(g,has(0)?1:has(1)?0:2);if(b.round>lastRound(g))finish(g,0,"time")}
const actor=g=>g.b?g.w[(g.b.phase==="move"?g.b.side:g.b.striker)?g.b.d:g.b.a].o:g.p;
const reinf=g=>recruits({c:g.b.u.filter(u=>u.s===1).map(u=>u.n)},LAND[g.w[g.b.d].h],cap(g));
const val=(g,c,o)=>power(g,c,o)*C[c][1];
// Angels that the attacker (warband `to`) may call from other warbands: one per turn
const helpers=(g,to)=>g.sumd?[]:g.w.flatMap((x,i)=>i!==to&&x.o===g.p&&foeAt(g,x.h,x.o)<0?["archangel","angel"].filter(c=>x.c.includes(c)).map(c=>[i,c]):[]);
const callers=g=>{const b=g.b;return b&&b.phase==="move"&&b.side===0&&b.sum===1&&b.u.filter(u=>u.s===0).length<cap(g)?helpers(g,b.a):[]};
const takeFrom=(g,i,c)=>{g.w[i].c.splice(g.w[i].c.indexOf(c),1);g.sumd=1;g.log.unshift(["sum",g.n[g.p],c,g.p,g.w[i].sym])};
const canReinf=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===Math.ceil(lastRound(g)/2)&&!b.reinf?reinf(g):[]};
const canFlee=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===1&&!b.u.some(u=>u.at)&&!b.u.some(u=>u.s===1&&LORD.includes(u.n))};
// ---- actions: every change to a game goes through these
const clone=g=>structuredClone(g);
// expected hits of one strike, limited to what the target can still take
const hope=(g,u,t)=>{const o=odds(g,u,t);return o?Math.min(o.dice*(7-o.num)/6,pow(g,t)-t.dmg):0};
const strikeWorth=(g,u,t)=>{const left=pow(g,t)-t.dmg,e=hope(g,u,t);return e/pow(g,t)*val(g,t.n,g.w[t.s?g.b.d:g.b.a].o)*(t.n==="titan"?3:1)*(e>=left*.9?1.6:1)};
function bestStrike(g){let best=null;g.b.u.forEach(u=>targets(g,u).forEach(t=>{const x=strikeWorth(g,u,t);if(!best||x>best.x)best={u,t,x}}));return best}
// skip whatever leaves no choice, up to the next decision
function settle(g){
  while(g.b){
    const b=g.b;
    if(b.phase==="strike"){
      if(g.cfg.back&&b.striker!==b.side){let k;while((k=bestStrike(g)))strike(g,k.u,k.t)}
      else if(b.u.some(u=>targets(g,u).length))break;
    }else if(b.u.some(u=>u.s===b.side&&(u.moved||reach(b,u).length))||canReinf(g).length||callers(g).length)break;
    advance(g);
  }
}
const half=w=>w.c.map((_,i)=>i).filter(i=>i%2);
function canSplit(g,i){const w=g.w[i];return!g.cfg.one&&g.ph===0&&w.o===g.p&&(mustSplit(g,i)||(g.t>=2&&w.c.length>=4&&g.w.filter(x=>x.o===w.o).length<g.cfg.max))}
function splitOk(g,i,go){
  const w=g.w[i],n=go.length,m=w.c.length-n;
  if(n<2||m<2)return false;
  return!isRaw(g,w)||(n===m&&go.filter(k=>LORD.includes(w.c[k])).length===1);
}
function splitBand(g,i,go){
  const a=g.w[i],used=g.w.map(x=>x.sym),free=SYM.map((_,k)=>(a.sym+1+k)%SYM.length).find(k=>!used.includes(k));
  delete a.raw;g.log.unshift(["split",g.n[g.p],LAND[a.h],a.c.length-go.length,go.length,g.p,a.sym,free??g.w.length%SYM.length]);
  g.w.push({o:a.o,h:a.h,sym:free??g.w.length%SYM.length,c:a.c.filter((_,k)=>go.includes(k))});
  a.c=a.c.filter((_,k)=>!go.includes(k));
}
function rollDie(g,v){g.roll=v;g.ph=1;g.w.forEach(x=>delete x.due);g.log.unshift(["roll",g.n[g.p],v,g.p])}
function moveBand(g,i,j){
  const path=paths(g,i)[j],a=g.w[i];
  const pre=POS[path[path.length-2]],dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
  g.log.unshift(["move",g.n[g.p],LAND[a.h],LAND[j],path.tp?1:0,g.p,a.sym]);
  a.h=j;a.m=1;a.from=path.tp?0:dirs.findIndex(d=>pre[0]+d[0]===POS[j][0]&&pre[1]+d[1]===POS[j][1])%3;
  if(path.tp)g.tp=1;
  if(!movable(g).length)endMove(g);
}
// where a recruit may be taken now: [warband index, creatures]
const recruiting=g=>g.b?[]:g.w.map((w,i)=>[i,w.o===g.p&&(g.ph===3?w.m&&!w.r:g.ph===0&&w.due)?recruits(w,LAND[w.h],cap(g)):[]]).filter(x=>x[1].length);
function recruit(g,i,c){const w=g.w[i];w.c.push(c);w.r=1;delete w.due;g.log.unshift(["rec",g.n[g.p],c,LAND[w.h],g.p,w.sym])}
// angels a victorious warband may call after a battle: [warband, helper, creature]
const calling=g=>g.b||g.ph<2?[]:g.w.flatMap((w,i)=>w.o===g.p&&w.sm&&w.c.length<cap(g)?helpers(g,i).map(([k,c])=>[i,k,c]):[]);
function callAngel(g,i,k,c){g.w[i].c.push(c);delete g.w[i].sm;takeFrom(g,k,c);g.w=g.w.filter(x=>x.c.length)}
function callInBattle(g,k,c){g.b.u.push({n:c,s:0,at:null,dmg:0,rf:1});g.b.start[0]+=val(g,c,g.p);g.b.sum=2;g.b.first[0]=1;takeFrom(g,k,c)}
function reinforce(g,c){g.b.u.push({n:c,s:1,at:null,dmg:0,rf:1});g.b.start[1]+=val(g,c,g.w[g.b.d].o);g.b.reinf=1;g.b.first[1]=1}
// ["turn"] marks where a turn ends in the log; only the list of latest actions shows it
function endTurn(g){g.log.unshift(["turn"]);g.p=1-g.p;g.t++;g.roll=0;g.ph=0;delete g.tp;delete g.sumd;g.w.forEach(x=>{delete x.m;delete x.r;delete x.sm})}
const fight=startBattle;
// the log never goes back further than the round before this one: older recruits stay secret
function lately(g){let left=g.t%2+3;const i=g.log.findIndex(e=>e[0]==="turn"&&!--left);return(i<0?g.log:g.log.slice(0,i)).slice(0,60)}
const encode=g=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({...g,log:lately(g)}))));
function decode(s){const g=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));if(g.v!==VERSION)throw Error("other version");return g}
