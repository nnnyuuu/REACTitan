const h=React.createElement,{useState,useEffect,useRef}=React;
// [power, skill]
const C={titan:[6,4],angel:[6,4],archangel:[9,4],guardian:[12,2],warlock:[5,4],ogre:[6,2],centaur:[3,4],gargoyle:[4,3],lion:[5,3],troll:[8,2],cyclops:[9,2],ranger:[4,4],gorgon:[6,3],minotaur:[4,4],warbear:[6,3],griffon:[5,4],wyvern:[7,3],behemoth:[8,3],unicorn:[6,4],giant:[7,4],dragon:[9,3],hydra:[10,3],serpent:[18,2],colossus:[10,4]};
const FLY=["angel","archangel","guardian","gargoyle","ranger","gorgon","griffon","wyvern","dragon"],SHOOT=["warlock","ranger","gorgon","minotaur","giant","dragon","hydra"],LORD=["titan","angel","archangel"],BASE=["ogre","centaur","gargoyle"];
// terrain: [color, creatures from weakest to strongest, how many of each are needed to recruit the next]
const T={plains:["#e3c12f",["centaur","lion","ranger"],[2,2]],woods:["#8ccf93",["centaur","warbear","unicorn"],[3,2]],brush:["#94913a",["gargoyle","cyclops","gorgon"],[2,2]],jungle:["#2f7a50",["gargoyle","cyclops","behemoth","serpent"],[2,3,2]],marsh:["#6b469c",["ogre","troll","ranger"],[2,2]],hills:["#7a5230",["ogre","minotaur","unicorn"],[3,2]],desert:["#e8803a",["lion","griffon","hydra"],[3,2]],swamp:["#3a6cc4",["troll","wyvern","hydra"],[3,2]],mountains:["#bd3a2c",["lion","minotaur","dragon","colossus"],[2,2,2]],tundra:["#aedcea",["troll","warbear","giant","colossus"],[2,2,2]],tower:["#d3d4da"]};
const COL=["#ff5a52","#2fd4e8"],NAMES=["Red","Cyan"];
const grid=n=>{const a=[];for(let r=-n;r<=n;r++)for(let q=-n;q<=n;q++)if(Math.abs(q+r)<=n)a.push([q,r]);return a};
const hd=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[0]+a[1]-b[0]-b[1]));
const xy=([q,r],s)=>[s*1.73*(q+r/2),s*1.5*r];
const hex=(x,y,s)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/180*(60*i-90);return (x+s*Math.cos(a))+","+(y+s*Math.sin(a))}).join(" ");
// company emblems, 24x24: shield, sword, axe, tower, crown, hammer, banner, spear, helm, cross
const SYM=["M12 2L21 5V12Q20 19 12 23Q4 19 3 12V5Z","M11 1H13L14.5 4V15H18V17.5H13.5V22H10.5V17.5H6V15H9.5V4Z","M10.8 2H13.2V22H10.8ZM14.5 4Q21 3 22 10 18 13 14.5 12ZM9.5 4Q3 3 2 10 6 13 9.5 12Z","M4 2H8V5H10V2H14V5H16V2H20V9H18V22H14V16Q12 13 10 16V22H6V9H4Z","M2 6L7 11 12 3 17 11 22 6 20 20H4Z","M4 3H20V10H13.5V22H10.5V10H4Z","M4 1H6.5V3H21L16.5 8.5 21 14H6.5V23H4Z","M12 1L16 9H13.3V23H10.7V9H8Z","M4 10Q4 2 12 2T20 10V22H13.2V13H17V10.5H7V13H10.8V22H4Z","M8 2H16L14 10 22 8V16L14 14 16 22H8L10 14 2 16V8L10 10Z"];
// hz: 0 no terrain effects, 1 all, 2 obstacles only. top: largest company. last: battle rounds.
// lax: no split on turn 1, then only a full company has to split. Otherwise Titan's forced split on turn 1.
const MODES={simple:{size:2,die:6,truce:3,max:3,hz:0,top:7,last:7,lax:1},mobile:{size:2,die:6,truce:2,max:3,hz:2,top:5,last:5,lax:1},desktop:{size:5,die:6,truce:3,max:12,hz:1,top:7,last:7,lax:0}};
const cap=g=>g.cfg.top||7,lastRound=g=>g.cfg.last||7;
// the starting company, before its forced split
const isRaw=(g,w)=>!g.cfg.lax&&(!!w.raw||w.c.length===8);
const mustSplit=(g,i)=>{const w=g.w[i];return isRaw(g,w)||(!!g.cfg.lax&&g.t>=2&&w.c.length>=cap(g)&&g.w.filter(x=>x.o===w.o).length<g.cfg.max)};
const lands=Object.keys(T).filter(k=>k!=="tower");
// Exits: block = must start here, arch = may start here, arrow = may start or continue, triple = must continue here
const LAY={2:["tower plains marsh brush desert jungle tower plains marsh brush swamp jungle","woods hills mountains woods hills tundra"],3:["tower plains brush marsh desert jungle swamp marsh brush tower plains brush marsh desert jungle swamp marsh brush","woods hills desert woods hills swamp woods hills desert woods hills swamp","mountains tundra mountains tundra mountains tundra"]};
// Original map (size 5), 96 lands, transcribed from the board: 6 towers, inner ring 1000-6000, middle track 1-42, outer track 101-142.
// It is a hex tiling where every third cell is a void. The layout of signs repeats every 60 degrees, counterclockwise from the top.
const BIG=5,WORLD={middle:"plains woods brush hills jungle plains desert marsh hills brush woods jungle marsh swamp",outer:"plains brush marsh jungle plains brush desert marsh brush plains swamp marsh brush jungle plains brush marsh desert plains brush swamp marsh brush plains jungle marsh brush desert plains brush marsh swamp plains brush jungle marsh brush plains desert marsh brush swamp"};
let POS,LAND,E,MAP;
function setWorld(){const turn=(p,k)=>k?turn([p[0]+p[1],-p[0]],k-1):p,six=l=>[0,1,2,3,4,5].flatMap(k=>l.map(p=>turn(p,k)));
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
function setMap(R){if(R===MAP)return;MAP=R;if(R===BIG)return setWorld();const cells=grid(R),ang=p=>Math.atan2(xy(p,1)[1],xy(p,1)[0]);
const rings=[...Array(R+1)].map((_,d)=>cells.filter(p=>hd(p,[0,0])===d).sort((a,b)=>ang(a)-ang(b)));POS=rings.slice().reverse().flat();E=[];const id=p=>POS.indexOf(p);
for(let d=R;d>0;d--){const r=rings[d],n=r.length,out=d===R,dir=(R-d)%2?n-1:1;r.forEach((p,i)=>{const a=id(p),q=id(rings[d-1].find(x=>hd(p,x)===1)),k=i%(n/2);if(out&&k===0){E.push([a,id(r[(i+1)%n]),"arrow"],[a,id(r[(i+n-1)%n]),"arrow"],[a,q,"arrow"])}else{E.push([a,id(r[(i+dir)%n]),out?"triple":"arrow"]);
if(out&&k===Math.floor(n/4))E.push([a,q,"block"]);else if((d===1?i:k)%2)E.push([a,q,"arch"])}if(d===1?i%2===0:i%3===2)E.push([q,a,"arrow"])})}

LAND=[...LAY[R].flatMap(s=>s.split(" ")),"tower"]}
function fresh(cfg=MODES.simple,names=NAMES,keep){setMap(cfg.size);const n=!keep&&Math.random()<.5?[names[1],names[0]]:[...names],side=Math.random()<.5?1:0,p=Math.random()<.5?1:0,s=Math.floor(Math.random()*10);
return{v:7,cfg,n,t:0,p,ph:0,roll:0,s:[0,0],win:null,b:null,log:[["start",n[p]]],w:[0,1].map(o=>({o,sym:(s+o*3)%10,h:(o^side)*3*(cfg.size===BIG?1:cfg.size),raw:cfg.lax?0:1,c:["titan","angel",...BASE,...(cfg.top===5?["ogre"]:BASE)]}))}}
const enc=g=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({...g,log:g.log.slice(0,Math.max(8,g.news||0))}))));
const read=s=>{const g=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));if(g.v!==7)throw 0;return g};
function load(){try{return read(store("reactitan1"))}catch(e){return null}}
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
function startBattle(g,a){const d=foeAt(g,g.w[a].h,g.p),two=[g.w[a],g.w[d]];const land=LAND[two[0].h];g.b={a,d,land,hz:g.cfg.hz,e:land==="tower"?2:two[0].from||0,tower:land==="tower",side:1,phase:"move",round:1,first:[1,1],start:two.map(x=>x.c.reduce((t,c)=>t+val(g,c,x.o),0)),u:two.flatMap((x,s)=>x.c.map(c=>({n:c,s,at:null,dmg:0})))};g.log.unshift(["battle",LAND[two[0].h]])}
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
function reach(b,u){if(u.moved||(u.at&&foes(b,u).length))return[];if(b.tower&&u.s&&!u.at&&!u.rf)return FIELD.filter(p=>hd(p,CENTER)<=1&&free(b,p));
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
if(d===1)foes(g.b,u).filter(x=>x!==t&&(o=>o.num<=need&&o.dice>=dice)(odds(g,u,x))).forEach(give);u.done=1;g.log.unshift(["hit",g.n[g.w[u.s?g.b.d:g.b.a].o],u.n,t.n,need,rolls.join(""),total,dead])}
// loser: 0 attacker, 1 defender, 2 both. how: undefined, "time", "flee" or "yield"
function finish(g,loser,how){const b=g.b;b.u=b.u.filter(u=>u.dmg<pow(g,u));const both=[g.w[b.a],g.w[b.d]];both.forEach((w,s)=>{const keep=b.u.filter(u=>u.s===s).map(u=>u.n);w.dead=w.c.includes("titan")&&(!keep.includes("titan")||loser===s||loser===2);w.c=keep});
if(loser===2){both.forEach(w=>w.c=[]);g.log.unshift(["draw"])}else{const L=both[loser],W=both[1-loser],pts=how==="time"?0:how==="flee"?Math.floor(b.start[1]/2):b.start[loser],old=g.s[W.o];L.c=[];g.s[W.o]+=pts;let ang=0;for(let k=Math.floor(old/100);k<Math.floor(g.s[W.o]/100)&&W.c.length<cap(g);k++){W.c.push((k+1)%5?"angel":"archangel");ang++}
if(loser===0&&!b.reinf&&!(how==="yield"&&b.first[0]))W.due=1;if(loser===1&&how!=="flee"&&b.sum!==2)W.sm=1;g.log.unshift(["win",g.n[W.o],pts,how||"",ang])}
const out=[...new Set(both.filter(x=>x.dead).map(x=>x.o))];if(out.length)g.win=out.length>1?2:1-out[0];both.forEach(x=>delete x.dead);g.w=g.w.filter(x=>x.c.length&&!out.includes(x.o));g.b=null;g.ph=engs(g).length?2:3}
function advance(g){const b=g.b;if(b.phase==="move"){if(b.side===0&&b.sum===1)b.sum=3;if(b.first[b.side]){b.u.forEach(u=>{if(u.s===b.side&&!u.at&&u.rf)b.start[u.s]-=val(g,u.n,g.w[u.s?b.d:b.a].o);if(u.s===b.side&&u.s&&!u.at&&u.rf)b.reinf=0});b.u=b.u.filter(u=>u.s!==b.side||u.at);b.first[b.side]=0}b.phase="strike";b.striker=b.side;b.u.forEach(u=>u.done=0);const cold=b.u.filter(u=>u.at&&ground(b,u.at)==="drift"&&!native(u.n,"drift"));cold.forEach(u=>u.dmg++);if(cold.length)g.log.unshift(["cold",cold.map(u=>u.n)])}
else if(b.striker===b.side)b.striker=1-b.side;
else{if(!b.sum&&b.u.some(u=>u.s===1&&u.dmg>=pow(g,u)))b.sum=1;b.u=b.u.filter(u=>u.dmg<pow(g,u));b.phase="move";b.side=1-b.side;b.u.forEach(u=>u.moved=0);if(b.side===1)b.round++}
const slain=[b.a,b.d].map((k,s)=>g.w[k].c.includes("titan")&&!b.u.some(u=>u.s===s&&u.n==="titan"));if(slain[0]||slain[1])return finish(g,slain[0]&&slain[1]?2:slain[0]?0:1);
const has=s=>b.u.some(u=>u.s===s);if(b.phase==="move"&&(!has(0)||!has(1)))return finish(g,has(0)?1:has(1)?0:2);if(b.round>lastRound(g))finish(g,0,"time")}
let LANG="fr";const tr=(f,e)=>LANG==="fr"?f:e,ART={};
const FR={titan:"titan",angel:"ange",archangel:"archange",guardian:"gardien",warlock:"sorcier",ogre:"ogre",centaur:"centaure",gargoyle:"gargouille",lion:"lion",troll:"troll",cyclops:"cyclope",ranger:"rôdeur",gorgon:"gorgone",minotaur:"minotaure",warbear:"ours",griffon:"griffon",wyvern:"vouivre",behemoth:"béhémoth",unicorn:"licorne",giant:"géant",dragon:"dragon",hydra:"hydre",serpent:"serpent",colossus:"colosse",plains:"plaine",woods:"bois",brush:"brousse",jungle:"jungle",marsh:"marais",hills:"colline",desert:"désert",swamp:"marécage",mountains:"montagne",tundra:"toundra",tower:"tour"};
const nm=k=>LANG==="fr"?FR[k]:k;
const actor=g=>g.b?g.w[(g.b.phase==="move"?g.b.side:g.b.striker)?g.b.d:g.b.a].o:g.p;
const reinf=g=>recruits({c:g.b.u.filter(u=>u.s===1).map(u=>u.n)},LAND[g.w[g.b.d].h],cap(g));
const val=(g,c,o)=>power(g,c,o)*C[c][1];
// Angels that the attacker (warband `to`) may call from other warbands: one per turn
const helpers=(g,to)=>g.sumd?[]:g.w.flatMap((x,i)=>i!==to&&x.o===g.p&&foeAt(g,x.h,x.o)<0?["archangel","angel"].filter(c=>x.c.includes(c)).map(c=>[i,c]):[]);
const callers=g=>{const b=g.b;return b&&b.phase==="move"&&b.side===0&&b.sum===1&&b.u.filter(u=>u.s===0).length<cap(g)?helpers(g,b.a):[]};
const takeFrom=(g,i,c)=>{g.w[i].c.splice(g.w[i].c.indexOf(c),1);g.sumd=1;g.log.unshift(["sum",g.n[g.p],c])};
const canReinf=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===Math.ceil(lastRound(g)/2)&&!b.reinf?reinf(g):[]};
const canFlee=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===1&&!b.u.some(u=>u.at)&&!b.u.some(u=>u.s===1&&LORD.includes(u.n))};
function settle(g){while(g.b){const b=g.b;if(b.phase==="strike"?b.u.some(u=>targets(g,u).length):b.u.some(u=>u.s===b.side&&(u.moved||reach(b,u).length))||canReinf(g).length||callers(g).length)break;advance(g)}}
function auto(g){let k=0;while(g.b&&k++<300){const b=g.b;b.u.forEach(u=>{if(b.phase==="strike"){const t=targets(g,u);if(t[0])strike(g,u,t[0])}else if(u.s===b.side){const near=p=>Math.min(9,...on(b).filter(e=>e.s!==u.s).map(e=>hd(p,e.at)))*10+hd(p,CENTER),r=reach(b,u).sort((p,q)=>near(p)-near(q));if(r[0]){u.at=r[0];u.moved=1}}});advance(g)}}
const SIGN={arrow:"M-4,-5L5,0L-4,5Z",triple:"M-4,-13L5,-9L-4,-5ZM-4,-4.5L5,0L-4,4.5ZM-4,5L5,9L-4,13Z",arch:"M4,0A4,4 0 1 1 -4,0A4,4 0 1 1 4,0Z",block:"M0,-6H5V6H0Z"};
const glyph=t=>h("g",null,h("rect",{x:-7,y:t==="triple"?-15:-8.5,width:14,height:t==="triple"?30:17,rx:2,fill:"#17120f",stroke:"#6b5a45",strokeWidth:1}),h("path",{d:SIGN[t],fill:"#f6f1e6"}));
const ink=k=>["jungle","marsh","hills","swamp","mountains"].includes(k)?"#fff":"#1d1510";
const Bow=()=>h("svg",{viewBox:"0 0 12 20",className:"mini"},h("path",{d:"M3 1Q12 10 3 19ZM0 10H12M9 7L12 10 9 13",fill:"none",stroke:"currentColor",strokeWidth:1.5}));
const Wing=()=>h("svg",{viewBox:"0 0 20 14",className:"mini"},h("path",{d:"M1 1Q12 0 19 8L14 8 15 12 10 9 9 13 6 8Q3 6 1 1Z",fill:"currentColor"}));
// hazard drawings, for a hex of radius 29 centered on 0,0
const GROUND={tree:["#2c1c22","M0 0L0 -20M0 0L17 -10M0 0L17 10M0 0L0 20M0 0L-17 10M0 0L-17 -10M0 -10L6 -17M0 -10L-6 -17M9 5L17 1M9 5L10 14M-9 5L-17 1M-9 5L-10 14","#e9d3a2"],bramble:["","M-18 -8L-6 -16M-14 -17L-10 -6M4 -20L10 -8M0 -12L14 -16M12 0L22 4M14 8L20 -4M-20 4L-10 10M-18 12L-13 1M-4 8L8 16M0 19L4 4M-4 -4L5 0","#2c1c14"],bog:["","M-14 -6V-15M-14 -7L-19 -12M-14 -7L-9 -12M-20 -5H-8M6 -10V-19M6 -11L1 -16M6 -11L11 -16M0 -9H12M-6 9V0M-6 8L-11 3M-6 8L-1 3M-12 10H0M13 8V-1M13 7L8 2M13 7L18 2M7 9H19M2 21V13M2 20L-2 16M2 20L6 16M-4 22H8","#3a2a4a"],sand:["","M-18 -6h1M-10 -14h1M-2 -8h1M6 -17h1M14 -9h1M20 0h1M10 -1h1M2 3h1M-7 1h1M-15 5h1M-9 12h1M0 13h1M8 9h1M15 10h1M5 20h1M-4 20h1M-20 1h1M0 -20h1M-12 -5h1M7 -9h1","#6b3a1c"],drift:["","M-20 -6Q-10 -14 0 -7T20 -8M-23 0Q-10 -7 0 0T23 -1M-21 7Q-9 0 1 7T21 6M-15 14Q-6 8 2 14T15 13M-12 -13Q-4 -19 4 -14T13 -15","#7a5238"],volcano:["#e7b25a","M-9 -4L-16 -11M-4 -9L-6 -19M4 -9L8 -19M9 -3L18 -8M9 4L18 10M3 9L5 20M-4 9L-9 18M-9 3L-19 6","#a3301c"]};
const Ground=k=>{const[f,d,c]=GROUND[k];return h("g",{pointerEvents:"none"},f&&h("polygon",{points:flat(0,0,27),fill:f,stroke:"none"}),h("path",{d,stroke:c,strokeWidth:k==="sand"?3:2,strokeLinecap:"round",fill:"none"}))};
const SIDE={slope:[-12,-9,-6,-3,0,3,6,9,12].map(y=>"M24,"+y+"L"+(y%2?18:20)+","+y).join(""),dune:[-11,-5.5,0,5.5,11].map(y=>"M21.5,"+y+"h.1").join(""),cliff:[-9,0,9].map(y=>"M19,"+(y-4)+"L24.5,"+y+"L19,"+(y+4)+"Z").join(""),wall:"M23,-13V13M19,-12V-8M19,-4V0M19,4V8M19,11V13"};
const Side=(k,i)=>h("path",{key:k+i,d:SIDE[k],transform:"rotate("+(60*i-90)+")",stroke:"#2c1810",strokeWidth:{slope:1.3,dune:4.5,cliff:1,wall:4}[k],strokeLinecap:k==="dune"?"round":"butt",fill:k==="cliff"?"#2c1810":"none",pointerEvents:"none"});
const flat=(x,y,s)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i;return(x+s*Math.cos(a))+","+(y+s*Math.sin(a))}).join(" ");
const place=([q,r],s)=>[s*1.5*(q+.5),s*1.732*(r+q/2+.5)];
const hzName=k=>({tree:tr("Arbre","Tree"),bramble:tr("Ronces","Bramble"),bog:tr("Tourbière","Bog"),sand:tr("Sable","Sand"),dune:tr("Dune","Dune"),drift:tr("Congère","Drift"),volcano:tr("Volcan","Volcano"),slope:tr("Pente","Slope"),cliff:tr("Falaise","Cliff"),wall:tr("Muraille","Wall")})[k];
const hzText=k=>({tree:tr("infranchissable, sauf en vol. Bloque les tirs.","impassable except by flying. Blocks shots."),bramble:tr("coûte 2 pas. Les natifs y sont plus durs à toucher, les autres y perdent 1 en habileté.","costs 2 steps. Natives inside are harder to hit, others lose 1 skill."),bog:tr("réservée aux natifs.","natives only."),sand:tr("coûte 2 pas, sauf natifs et volants.","costs 2 steps, except natives and flyers."),dune:tr("vers le bas, +2 dés aux natifs. Vers le haut, -1 dé aux autres.","striking down, natives get +2 dice. Striking up, others lose 1 die."),drift:tr("coûte 2 pas et blesse de 1 à chaque attaque, sauf natifs.","costs 2 steps and deals 1 hit each strike phase, except to natives."),volcano:tr("dragons seulement, +2 dés.","dragons only, +2 dice."),slope:tr("vers le bas, +1 dé aux natifs. Monter coûte 2 pas et 1 en habileté aux autres.","striking down, natives get +1 die. Going up costs others 2 steps and 1 skill."),cliff:tr("aucun passage ni coup au travers, sauf en vol.","no crossing or striking across, except flying over."),wall:tr("vers le bas, +1 en habileté. Vers le haut, -1, et monter coûte 2 pas.","striking down, +1 skill. Striking up, -1, and climbing costs 2 steps.")})[k];
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const Die=(v,key,cls)=>h("svg",{key,viewBox:"0 0 30 30",className:"die "+(cls||"")},h("rect",{x:1.5,y:1.5,width:27,height:27,rx:6,fill:"#fff",stroke:"#000",strokeWidth:2.5}),PIPS[v].map(i=>h("circle",{key:i,cx:8+7*(i%3),cy:8+7*Math.floor(i/3),r:2.7,fill:"#000"})));
function Ev(e,i){const[k,a,b,c,d,r,hits,dead]=e,box=(cls,...x)=>h("div",{key:i,className:"ev "+cls},...x);
if(k==="start")return box("",a+tr(" commence."," goes first."));
if(k==="roll")return box("",a+tr(" lance le dé : "," rolls: "),Die(b,"d","big-die"),h("b",null," "+b));
if(k==="rec")return box("",a+tr(" recrute : "," recruits: ")+nm(b));
if(k==="sum")return box("",a+tr(" appelle : "," summons: ")+nm(b));
if(k==="cold")return box("","❄ "+tr("Le froid blesse : ","The cold hurts: ")+a.map(nm).join(", "));
if(k==="battle")return box("","⚔ "+tr("Combat ! Terrain : ","Battle! Terrain: ")+nm(a));
if(k==="draw")return box("",tr("Les deux compagnies sont détruites. Aucun point.","Both warbands destroyed. No points."));
if(k==="win")return box("win","🏆 "+a+tr(" gagne le combat : +"," wins the battle: +")+b+" points.",({time:tr(" L’attaquant n’a plus de temps."," The attacker ran out of time."),flee:tr(" Le défenseur a fui : moitié des points."," The defender fled: half points."),yield:tr(" L’adversaire a abandonné le combat."," The opponent conceded.")})[c]||"",d?tr(" Ange gagné : "," Angels gained: ")+d:"");
return box("hit",h("div",null,h("b",null,a)," : "+nm(b)+tr(" attaque "," attacks ")+nm(c)),h("div",{className:"hint"},tr("Dés lancés : ","Dice rolled: ")+r.length+" · "+tr("il faut ","needs ")+d+"+"),h("div",null,[...r].map((v,j)=>Die(+v,j,+v>=d?"ok":"miss"))),h("div",null,h("b",null,hits+tr(" touche(s)"," hit(s)")),dead.length?" · ☠ "+tr("hors combat : ","slain: ")+dead.map(nm).join(", "):""))}
const tally=l=>Object.entries(l.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{}));
const dot=k=>h("span",{className:"dot",style:{background:T[k][0]}});
const where=n=>[BASE.includes(n)&&["tower",tr("gratuit","free")],n==="guardian"&&["tower",tr("3 créatures identiques","3 identical creatures")],n==="warlock"&&["tower",tr("avec le titan","with the titan")],...lands.map(k=>{const i=T[k][1].indexOf(n);return i>=0&&[k,i?T[k][2][i-1]+"× "+nm(T[k][1][i-1]):tr("avec un identique","with one of its kind")]})].filter(Boolean);
const traits=n=>[LORD.includes(n)&&tr("seigneur","lord"),n==="warlock"&&tr("magie","magic"),FLY.includes(n)&&tr("vole","flies"),SHOOT.includes(n)&&n!=="warlock"&&tr("tire","shoots")].filter(Boolean).join(", ");
const Ico=(d,t)=>h("span",{key:t,className:"ico",role:"img","aria-label":t,title:t},h("svg",{viewBox:"0 0 24 24"},h("path",{d,fill:"currentColor"})));
const POWER=()=>Ico(SYM[1],tr("Force : dés lancés en attaque et points de vie","Power: attack dice and health")),SKILL=()=>Ico("M7 2H14V12L21 16V20H7Z",tr("Habileté : déplacement en combat et précision","Skill: battle movement and accuracy"));
const TRAIT={lord:()=>Ico(SYM[4],tr("Seigneur : ange, archange ou titan","Lord: angel, archangel or titan")),fly:()=>Ico("M1 4Q14 3 23 13L17 13 18 18 12 14 11 20 7 12Q3 9 1 4Z",tr("Vole","Flies")),shoot:()=>Ico("M4 1Q15 12 4 23L3 21Q10 12 3 3ZM0 11H17V7L23 12 17 17V13H0Z",tr("Tire à distance","Shoots")),magic:()=>Ico("M12 1L14.5 9.5 23 12 14.5 14.5 12 23 9.5 14.5 1 12 9.5 9.5Z",tr("Magie : tire même sur les seigneurs","Magic: can also shoot lords"))};
const marks=n=>[LORD.includes(n)&&TRAIT.lord(),n==="warlock"&&TRAIT.magic(),FLY.includes(n)&&TRAIT.fly(),SHOOT.includes(n)&&TRAIT.shoot()];
const key=i=>h("li",{key:i.key},i,i.props?i.props.title:"");
// one box per land, laid out like the printed chart: number needed, creature, power-skill
const Chart=()=>{const row=(n,q,note)=>h("div",{key:n,className:"row"},h("b",null,q||""),h("span",null,nm(n),note&&h("small",null,note)),h("i",null,(n==="titan"?"6+":C[n][0])+"-"+C[n][1],marks(n).slice(1)));
const box=(k,color,c,...x)=>h("div",{key:k,className:"land-box",style:{background:color,color:c}},h("h4",null,k),...x);
return h("div",{className:"chart"},box(nm("tower"),T.tower[0],ink("tower"),BASE.map(n=>row(n,"",tr("gratuit","free"))),row("guardian","",tr("avec 3 créatures identiques","with 3 identical creatures")),row("warlock","",tr("avec le titan","with the titan"))),
lands.map(k=>box(nm(k),T[k][0],ink(k),T[k][1].map((n,i)=>row(n,T[k][2][i])))),
box(tr("seigneurs","lords"),"#d08a4e","#1d1510",row("angel","",tr("tous les 100 points","every 100 points")),row("archangel","",tr("tous les 500 points","every 500 points")),row("titan","",tr("+1 de force tous les 100 points","+1 power every 100 points"))))};
const Recruiting=g=>h("div",null,h("h2",null,tr("Guide de recrutement","Recruiting guide")),h("ol",{className:"how"},
h("li",null,tr("À la fin de votre tour, chaque compagnie qui s’est déplacée peut recruter une créature sur sa case, si elle en a moins de ","At the end of your turn, each warband that moved may recruit one creature on its land, if it has fewer than ")+cap(g)+"."),
h("li",null,tr("Le chiffre devant une créature dit combien il en faut pour obtenir celle de la ligne suivante. En plaine : 2 centaures donnent 1 lion, puis 2 lions donnent 1 rôdeur.","The number before a creature is how many you need to get the one on the next line. On plains: 2 centaurs give 1 lion, then 2 lions give 1 ranger.")),
h("li",null,tr("Vous gardez toutes vos créatures : la recrue s’ajoute.","You keep all your creatures: the recruit is added.")),
h("li",null,tr("Avec une seule créature de la case, vous pouvez aussi en prendre une identique, ou une de ses lignes au-dessus.","With a single creature of that land, you can also take another of the same, or any from the lines above it.")),
h("li",null,tr("Dans une tour, l’ogre, le centaure et la gargouille sont gratuits.","In a tower, ogres, centaurs and gargoyles are free."))),
h("p",{className:"hint"},tr("À droite : force-habileté. Exemple : 5-3 = 5 dés et 5 points de vie, habileté 3.","On the right: power-skill. Example: 5-3 = 5 dice and 5 health, skill 3.")),h(Chart));
const Creatures=()=>h("div",null,h("h2",null,tr("Guide des créatures","Creature guide")),h("ul",{className:"keys"},[POWER(),SKILL(),TRAIT.lord(),TRAIT.fly(),TRAIT.shoot(),TRAIT.magic()].map(key)),
h("table",{className:"guide"},h("thead",null,h("tr",null,h("th",null,tr("Créature","Creature")),h("th",null,POWER()),h("th",null,SKILL()),h("th",null,"Type"),h("th",null,tr("Recrutement","Recruited on")))),h("tbody",null,Object.keys(C).map(n=>h("tr",{key:n},h("td",null,h("div",{className:"who"},ART[n]&&h("img",{src:ART[n],alt:""}),nm(n))),h("td",null,C[n][0]+(n==="titan"?"+":"")),h("td",null,C[n][1]),h("td",null,h("div",{className:"types"},marks(n))),h("td",null,where(n).map(([k,t])=>h("div",{key:k},dot(k),nm(k)+" : "+t)),n==="angel"?tr("tous les 100 points","every 100 points"):n==="archangel"?tr("tous les 500 points","every 500 points"):n==="titan"&&tr("au départ","at the start")))))));
const Card=({n,qty,sel,click,power})=>h("button",{className:"card"+(sel?" on":"")+(LORD.includes(n)?" lord":""),onClick:click,title:traits(n)},h("b",null,nm(n)),qty!==1&&h("span",{className:"qty"},"×"+qty),ART[n]?h("img",{src:ART[n],alt:""}):h("i",null,nm(n)[0]),h("span",{className:"atk"},SHOOT.includes(n)&&Bow(),power||C[n][0]),h("span",{className:"mv"},FLY.includes(n)&&Wing(),C[n][1]));
// suggested half of a company: every other creature, which gives one lord to each side of a starting one
const half=w=>w.c.map((_,i)=>i).filter(i=>i%2);
// why a warband that moved gets no recruit
const whyNot=(g,w)=>w.c.length>=cap(g)?tr("compagnie pleine","warband full"):tr("aucune créature de cette case","no creature from this land");
const Cnt=w=>h("span",{className:"cnt",style:{background:COL[w.o]}},h("svg",{viewBox:"0 0 24 24",className:"emb","aria-hidden":true},h("path",{d:SYM[w.sym]})));
// button that starts with the emblem of the company it acts on
const tbtn=(key,w,onClick,cls,...label)=>h("button",{key,className:"with "+cls,onClick},Cnt(w),h("span",null,...label));
const btn=(label,onClick,cls)=>h("button",{key:label,className:cls,onClick},label);
// art/<name>.png wins over .jpg, which wins over the bundled .svg: drop a file in to replace one
function useArt(){const[,up]=useState(0);useEffect(()=>{let live=true;Object.keys(ART).forEach(k=>delete ART[k]);up(k=>k+1);[...Object.keys(C),...Object.keys(T)].forEach(n=>{const go=x=>{if(!x.length)return;const im=new Image();im.onload=()=>{if(live){ART[n]=im.src;up(k=>k+1)}};im.onerror=()=>go(x.slice(1));im.src="art/"+n+"."+x[0]};go(["png","jpg","svg"])});return()=>{live=false}},[])}
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const pref=()=>store("lang")||"fr";
// Online play: one record per game at games/<secret code> = {r: revision, s: encoded game}. The database rules refuse any write that is not revision + 1.
const DB=(globalThis.FIREBASE_URL||"").trim().replace(/\/+$/,"");
const api=code=>DB+"/games/"+code+".json";
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,"0")).join("");
// Each tab keeps its own seat (sessionStorage), so two tabs can play each other. localStorage reopens the last game in a new tab.
const tabStore=v=>{try{if(v===undefined)return sessionStorage.getItem("reactitanLive");v===null?sessionStorage.removeItem("reactitanLive"):sessionStorage.setItem("reactitanLive",v)}catch(e){return null}};
const keepLive=l=>{const v=JSON.stringify(l);tabStore(v);store("reactitanLive",v)};
// a game that was given up (g.quit) is closed for good: this device forgets it, and its link only says that it is over
const forget=code=>{if((tabStore()||"").includes(code))tabStore(null);if((store("reactitanLive")||"").includes(code))store("reactitanLive",null)};
function loadLive(){const m=/^#g=([0-9a-f]{40})&s=([01])$/.exec(location.hash);if(m){const l={code:m[1],seat:+m[2]};keepLive(l);history.replaceState(null,"",location.pathname+location.search);return l}
try{return JSON.parse(tabStore()||store("reactitanLive"))}catch(e){return null}}
const put=(code,r,g)=>fetch(api(code),{method:"PUT",body:JSON.stringify({r,s:enc(g)})});
function connect(code,onGame,onState){const N={r:0,ready:false,busy:false,next:null,dead:false};let es;
const take=d=>{if(N.dead)return;if(!d||typeof d.s!=="string")return onState("gone");let x;try{x=read(d.s)}catch(e){return onState("gone")}
onState("ok");if(d.r<=N.r)return;const first=!N.ready;N.r=d.r;N.ready=true;N.next=null;onGame(x,first)};
const pull=()=>fetch(api(code)).then(q=>{if(!q.ok)throw 0;return q.json()});
const flush=async()=>{if(N.dead||N.busy||!N.next)return;const x=N.next,r=N.r+1;N.next=null;N.busy=true;N.r=r;
try{const q=await put(code,r,x);if(q.status===401||q.status===403){const d=await pull();if(d&&d.r===r&&d.s===enc(x))onState("ok");else{N.r=r-1;if(d&&d.r>N.r)take(d);else onState("deny")}}else if(!q.ok)throw 0;else onState("ok")}
catch(e){N.r=r-1;if(!N.next)N.next=x;onState("off");setTimeout(flush,4000)}
N.busy=false;if(N.next&&N.r===r)flush()};
const open=()=>{if(es)es.close();es=new EventSource(api(code));es.addEventListener("put",e=>{const m=JSON.parse(e.data);if(m.path==="/")take(m.data);else pull().then(take,()=>onState("off"))});es.addEventListener("cancel",()=>onState("deny"));es.onerror=()=>{if(!N.dead)onState("off")}};
const wake=()=>{if(!N.dead&&!document.hidden&&(!es||es.readyState!==1))open()};
open();const timer=setInterval(wake,15000);document.addEventListener("visibilitychange",wake);addEventListener("online",wake);
return{push:g=>{N.next=g;flush()},close:()=>{N.dead=true;es.close();clearInterval(timer);document.removeEventListener("visibilitychange",wake);removeEventListener("online",wake)}}}
const PC=()=>!globalThis.matchMedia||matchMedia("(min-width:900px)").matches;
let saved;
function App(){const[live,setLive]=useState(loadLive),[synced,setSynced]=useState(false),[net,setNet]=useState("off"),wire=useRef(null);const[g,set]=useState(()=>{saved=load();return saved||{...fresh(),idle:1}}),[lang,setLang]=useState(pref),[sel,pick]=useState(null),[split,setSplit]=useState(null),[pop,setPop]=useState(null),[menu,setMenu]=useState(false),[debug]=useState(()=>/[?&]debug/.test(location.search||"")),[link,setLink]=useState(""),past=useRef([]);
const[f,setF]=useState({a:"",b:"",mode:"simple",...MODES.simple,same:1}),[away,setHome]=useState(false),[join,setJoin]=useState({v:"",bad:false}),home=away||!live;LANG=lang;setMap(g.cfg.size);useArt();
const reset=()=>{pick(null);setSplit(null);setLink("")};
useEffect(()=>{if(!g.idle)store("reactitan1",enc(g))},[g]);
useEffect(()=>{store("lang",lang);document.documentElement.lang=lang},[lang]);
useEffect(()=>{if(!live)return;setSynced(false);setNet("off");wire.current=connect(live.code,(x,first)=>{past.current=[];reset();if(x.quit){forget(live.code);if(first){setLive(null);setPop({ended:[x.n[1-x.win],x.n[x.win]]});return}}set(x);setSynced(true);setPop(p=>typeof p==="string"?p:x.news&&!x.acc&&(actor(x)===live.seat||x.win!==null)?{ev:x.log.slice(0,x.news).reverse(),since:1}:null)},setNet);return()=>wire.current.close()},[live&&live.code,live&&live.seat,live&&live.n]);
const send=x=>{if(live&&wire.current)wire.current.push(x)};
useEffect(()=>{if(live&&synced&&!hand&&g.win===null)document.title=tr("● À vous de jouer","● Your turn");else document.title="REACTitan"});
const goLive=async(seat,x)=>{const code=newCode();setPop("wait");try{const q=await put(code,1,x);if(!q.ok)throw q.status}catch(e){return setPop({fail:e===401||e===403})}const l={code,seat};keepLive(l);past.current=[];reset();set(x);setLive(l);setHome(false);setPop("invite")};
const start=()=>{const{a,b,same,...cfg}=f,keep=!!(live&&same&&synced&&!g.quit),A=a.trim()||(keep?g.n[0]:tr("Joueur 1","Player 1")),B=b.trim()||(keep?g.n[1]:tr("Joueur 2","Player 2")),x=fresh(cfg,[A,B],keep);if(!keep)return goLive(x.n[0]===A?0:1,x);past.current=[];reset();set(x);setHome(false);setPop(null);send(x)};
const enter=()=>{const v=join.v.trim(),k=v.slice(v.indexOf("#")+1);if(!v.includes("#")||!/^g=[0-9a-f]{40}&s=[01]$/.test(k))return setJoin({v,bad:true});setJoin({v:"",bad:false});setPop(null);location.hash=k};
useEffect(()=>{const fn=()=>{const l=loadLive();past.current=[];reset();setLive(l&&{...l,n:Date.now()});if(l)setHome(false)};addEventListener("hashchange",fn);return()=>removeEventListener("hashchange",fn)},[]);
const act=(fn,undo)=>{const n=structuredClone(g);fn(n);settle(n);const add=n.log.length-g.log.length,over=actor(n)!==actor(g)&&n.win===null,ev=n.log.slice(0,add).reverse();n.acc=(g.acc||0)+add;if(over){n.news=n.acc;n.acc=0}n.log=n.log.slice(0,30);past.current=!undo||over?[]:[...past.current,g];if(over)pick(null);set(n);send(n);setSplit(null);setLink("");if(ev.some(e=>e[0]!=="rec"))setPop({ev})};
const undo=()=>{const x=past.current.pop();set(x);send(x);reset()};
const share=()=>{const u=location.href.split("#")[0]+"#g="+live.code+"&s="+(1-live.seat);setLink(u);navigator.clipboard&&navigator.clipboard.writeText(u).catch(()=>{})};
const b=g.b,me=actor(g),name=g.n[me],hand=!live||!synced||me!==live.seat,who=live?live.seat:g.p,mineIds=g.w.map((x,i)=>i).filter(i=>g.w[i].o===who);
const cur=!b&&(g.w[sel]?sel:mineIds[0]),w=!b&&g.w[cur],mine=w&&w.o===g.p&&!hand&&g.win===null,P=mine&&!split?paths(g,cur):{};
const canStop=g.ph===1&&mayStop(g),canMove=movable(g).length>0,moved=mineIds.some(i=>g.w[i].m),band8=g.ph===0&&!b&&!hand?mineIds.find(i=>mustSplit(g,i)):undefined,raw8=band8>=0&&isRaw(g,g.w[band8]),fights=g.ph===2&&!b?engs(g):[],out=split?split.length:0,splitOk=split&&w&&out>=2&&w.c.length-out>=2&&(isRaw(g,w)?out===w.c.length/2&&split.filter(i=>LORD.includes(w.c[i])).length===1:Math.max(out,w.c.length-out)<=cap(g)),truce=g.t<2*g.cfg.truce,round=Math.floor(g.t/2)+1;
const recs=b||hand?[]:mineIds.filter(i=>g.ph===3?g.w[i].m&&!g.w[i].r:g.ph===0&&g.w[i].due).flatMap(i=>recruits(g.w[i],LAND[g.w[i].h],cap(g)).map(c=>[i,c]));
const calls=b||hand||g.ph<2?[]:mineIds.filter(i=>g.w[i].sm&&g.w[i].c.length<cap(g)).flatMap(i=>helpers(g,i).map(([k,c])=>[i,k,c]));
const step=g.ph;
const roll=()=>{const v=1+Math.floor(Math.random()*g.cfg.die);act(n=>{n.roll=v;n.ph=1;n.w.forEach(x=>delete x.due);n.log.unshift(["roll",name,v])});pick(mineIds.find(i=>Object.keys(paths({...g,roll:v,ph:1},i)).length)??mineIds[0])};
const end=()=>act(n=>{n.p=1-n.p;n.t++;n.roll=0;n.ph=0;delete n.tp;delete n.sumd;n.w.forEach(x=>{delete x.m;delete x.r;delete x.sm})},true);
function tap(j){if(split)return;let next;const path=P[j];if(!path){const all=g.w.map((x,i)=>i).filter(i=>g.w[i].h===j);if(all.length)pick(all[(all.indexOf(cur)+1)%all.length]);return}
act(n=>{const a=n.w[cur];a.h=j;a.m=1;const pre=POS[path[path.length-2]],dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];a.from=path.tp?0:dirs.findIndex(d=>pre[0]+d[0]===POS[j][0]&&pre[1]+d[1]===POS[j][1])%3;if(path.tp)n.tp=1;const left=movable(n);if(left.length)next=left[0];else endMove(n)},true);if(next>=0)pick(next)}
const su=b&&b.u[sel],R=su&&!hand&&b.phase==="move"&&su.s===b.side?reach(b,su):[],TG=su&&!hand&&b.phase==="strike"?targets(g,su):[];
const ready=u=>!hand&&(b.phase==="move"?u.s===b.side&&reach(b,u).length:targets(g,u).length);
const doneMoving=()=>{if(callers(g).length)pick(null);const lost=b.first[b.side]?b.u.filter(u=>u.s===b.side&&!u.at).length:0;if(lost)setPop({lost});else{act(advance,true);pick(null)}};
const msg=b?(b.phase==="move"?tr("Touchez une créature entourée de pointillés, puis une case blanche.","Tap a creature with a dashed ring, then a white hex."):tr("Touchez votre créature en pointillés, puis un ennemi cerclé de rouge. Exemple : 6🎲3+ = 6 dés, chaque 3 ou plus touche.","Tap your dashed creature, then a red enemy. Example: 6🎲3+ = 6 dice, each 3 or more hits.")):
[band8>=0?(raw8?tr("Séparez votre compagnie de départ en deux moitiés égales, avec un seigneur (titan ou ange) dans chacune.","Split your starting warband into two equal halves, with one lord (titan or angel) in each."):tr("Cette compagnie est pleine : scindez-la avant de lancer le dé.","This warband is full: split it before rolling.")):(recs.length?tr("Votre défense victorieuse peut recruter. ","Your victorious defenders may recruit. "):"")+(g.t>=2&&mineIds.length<g.cfg.max&&mineIds.some(i=>g.w[i].c.length>=4)?tr("Scindez une compagnie si vous voulez, puis lancez le dé.","Split a warband if you wish, then roll the die."):tr("Lancez le dé.","Roll the die."))+(truce?tr(" Trêve : aucune attaque pour l’instant."," Truce: no attacks yet."):""),
!canMove?tr("Aucun déplacement possible.","No legal move."):!canStop?tr("Touchez une case brillante. Vous devez déplacer au moins une compagnie, et séparer celles qui partagent une case.","Tap a glowing hex. You must move at least one warband, and separate any that share a hex."):tr("Déplacez une autre compagnie, ou terminez les déplacements.","Move another warband, or finish moving."),
tr("Choisissez le combat à livrer.","Choose which battle to fight."),(recs.length?tr("Choisissez une recrue par compagnie déplacée, ou terminez le tour.","Pick one recruit per warband that moved, or end your turn."):tr("Terminez votre tour.","End your turn."))+(g.ph===3?mineIds.filter(i=>g.w[i].m&&!g.w[i].r&&!recs.some(r=>r[0]===i)).map(i=>" "+nm(LAND[g.w[i].h])+tr(" : pas de recrue, ",": no recruit, ")+whyNot(g,g.w[i])+".").join(""):"")][step];
let status;
if(g.win!==null)status=[h("h2",{key:1},g.win===2?tr("Égalité !","Draw!"):"🏆 "+g.n[g.win]+tr(" gagne la partie !"," wins the game!")),btn(tr("Nouvelle partie","New game"),()=>setPop("new"),"big")];
else if(hand)status=[h("h2",{key:1},synced?tr("En attente de ","Waiting for ")+name+"…":tr("Connexion…","Connecting…")),g.t<2&&btn(tr("Copier le lien d’invitation","Copy invite link"),share),link&&h("textarea",{key:3,readOnly:true,rows:2,value:link,onFocus:e=>e.target.select()})];
else status=[h("h2",{key:1},b?"⚔ "+name+" : "+(b.phase==="move"?tr("déplacement","movement"):tr("attaque","strike")):tr("Au tour de "+name,name+"’s turn")),
!b&&h("ol",{key:2,className:"steps"},[tr("Dé","Roll"),tr("Bouger","Move"),tr("Combat","Fight"),tr("Recruter","Recruit")].map((s,i)=>h("li",{key:s,className:i===step?"now":""},s))),
h("p",{key:3},msg),!b&&step===0&&!(band8>=0)&&btn(tr("Lancer le dé","Roll die"),roll,"big"),!b&&g.roll>0&&h("div",{key:"r",className:"rolled"},tr("Votre dé : ","Your die: "),Die(g.roll,"d")),
band8>=0&&btn(tr("Scinder la compagnie","Split warband"),()=>{pick(band8);setSplit(half(g.w[band8]))},"big"),
recs.map(([i,c])=>tbtn(i+c,g.w[i],()=>act(n=>{n.w[i].c.push(c);n.w[i].r=1;delete n.w[i].due;n.log.unshift(["rec",name,c])},true),"big",tr("Recruter : ","Recruit: ")+nm(c))),
!b&&step===1&&canStop&&btn(tr("Fin des déplacements","Finish moving"),()=>act(endMove,true),"big"),
fights.map(i=>tbtn("f"+i,g.w[i],()=>{act(n=>startBattle(n,i));pick(null)},"big",tr("Combattre : ","Fight: ")+nm(LAND[g.w[i].h]))),
calls.map(([i,k,c])=>tbtn("s"+i+k+c,g.w[i],()=>act(n=>{n.w[i].c.push(c);delete n.w[i].sm;takeFrom(n,k,c);n.w=n.w.filter(x=>x.c.length)},true),"",tr("Appeler : ","Summon: ")+nm(c)+tr(", venant de ",", from "),Cnt(g.w[k]))),
!b&&step===3&&btn(tr("Terminer le tour","End turn"),end,recs.length?"":"big"),
b&&b.phase==="move"&&btn(tr("Fin du déplacement","Done moving"),doneMoving,"big"),b&&canReinf(g).map(c=>tbtn("r"+c,g.w[b.d],()=>act(n=>{n.b.u.push({n:c,s:1,at:null,dmg:0,rf:1});n.b.start[1]+=val(n,c,n.w[n.b.d].o);n.b.reinf=1;n.b.first[1]=1},true),"",tr("Renfort : ","Reinforce: ")+nm(c))),
callers(g).map(([k,c])=>tbtn("c"+k+c,g.w[b.a],()=>act(n=>{n.b.u.push({n:c,s:0,at:null,dmg:0,rf:1});n.b.start[0]+=val(n,c,n.p);n.b.sum=2;n.b.first[0]=1;takeFrom(n,k,c)},true),"",tr("Appeler : ","Summon: ")+nm(c)+tr(", venant de ",", from "),Cnt(g.w[k]))),
b&&canFlee(g)&&btn(tr("Fuir (l’ennemi gagne la moitié des points)","Flee (enemy scores half)"),()=>setPop({quit:"flee"})),b&&btn(tr("Abandonner ce combat","Concede this battle"),()=>setPop({quit:"yield"})),
b&&debug&&btn(tr("Résoudre automatiquement","Auto-resolve"),()=>act(auto)),past.current.length>0&&btn(tr("Annuler","Undo"),undo),btn("💡 "+tr("Indice","Hint"),()=>setPop("hint"))];
const big=g.cfg.size===BIG,W=big?1060:78*(2*g.cfg.size+1),H=big?950:45*(3*g.cfg.size+2);
const map=!b&&h("svg",{viewBox:`${-W/2} ${-H/2} ${W} ${H}`},POS.map((p,j)=>{const[x,y]=mid(p),k=LAND[j],here=g.w.map((v,i)=>[v,i]).filter(v=>v[0].h===j);return h("g",{key:j,onClick:()=>tap(j)},h("polygon",{points:outline(p),fill:T[k][0],className:P[j]?"go":""}),ART[k]&&!here.length&&h("image",{href:ART[k],x:x-17,y:y-8,width:34,height:34,opacity:.8}),h("text",{x,y:y-14,className:"land",style:{fill:ink(k)}},nm(k)),
here.map(([v,i],m)=>{const cx=x-(here.length-1)*16+m*32,cy=y+9;return h("g",{key:i},h("rect",{x:cx-15,y:cy-15,width:30,height:30,rx:5,fill:"#f6f0e2",stroke:i===cur?"#fff":"#1a0c0e",strokeWidth:i===cur?4:1.5}),h("rect",{x:cx-12,y:cy-12,width:24,height:24,rx:3,fill:COL[v.o]}),h("path",{d:SYM[v.sym],transform:`translate(${cx-9.6},${cy-9.6}) scale(.8)`,fill:"#1a0c0e",pointerEvents:"none"}))}))}),
E.map(([a,z,t],i)=>{const[x,y]=mid(POS[a]),[X,Y]=mid(POS[z]),at=big?.5:.42;return h("g",{key:i,transform:`translate(${x+(X-x)*at},${y+(Y-y)*at}) rotate(${Math.atan2(Y-y,X-x)*180/Math.PI}) ${big&&t!=="triple"?"translate(0,-10) ":""}scale(${big?.7:.62})`,style:{pointerEvents:"none"}},glyph(t))}));
const field=b&&h("div",{className:"parch",style:{borderColor:T[b.land][0]}},h("svg",{viewBox:"-150 -165 300 330"},FIELD.map(p=>{const[x,y]=place(p,30),u=b.u.find(v=>v.at&&hd(v.at,p)===0),ok=R.some(q=>hd(q,p)===0),tg=u&&TG.includes(u),i=b.u.indexOf(u),k=ground(b,p),o=tg&&odds(g,su,u),sides=HZ[b.land].side[p+""];
return h("g",{key:p+"",onClick:()=>{if(ok)act(n=>{n.b.u[sel].at=p;n.b.u[sel].moved=1},true);else if(tg){act(n=>strike(n,n.b.u[sel],n.b.u[i]));pick(null)}else if(u)pick(i)}},h("polygon",{points:flat(x,y,29),fill:ok?"#fff":"#e6dfd0",className:"bh"+(tg?" tg":"")}),h("g",{transform:`translate(${x},${y})`,opacity:ok?.45:1},k&&Ground(k),sides&&Object.entries(sides).filter(([,m])=>shown(b,m)).map(([d,m])=>Side(m,+d))),
u&&h("rect",{x:x-17,y:y-19,width:34,height:38,rx:5,fill:"#f7ebc4",stroke:i===sel?"#ffe14d":COL[g.w[u.s?b.d:b.a].o],strokeWidth:i===sel?5:3.5,strokeDasharray:ready(u)?"6 3":null}),u&&(ART[u.n]?h("image",{href:ART[u.n],x:x-13,y:y-18,width:26,height:26}):h("text",{x,y:y-2,className:"unit"},nm(u.n).slice(0,7))),u&&h("text",{x,y:y+16,className:"unit life"},Math.max(0,pow(g,u)-u.dmg)+"/"+pow(g,u)),
tg&&h("g",null,h("rect",{x:x-21,y:y-32,width:42,height:16,rx:4,fill:"#b3141f"}),h("text",{x,y:y-20,className:"need"},o.dice+"🎲"+o.num+(o.num<6?"+":""))))})));
const present=b?HZ[b.land].kinds.filter(k=>shown(b,k)):[];
const info=b&&h("div",null,present.length>0&&h("details",{className:"hz"},h("summary",null,tr("Effets du terrain : ","Terrain effects: ")+present.map(hzName).join(", ")),present.map(k=>h("p",{key:k},h("b",null,hzName(k))," : "+hzText(k)+(NATIVE[k]&&k!=="volcano"?" "+tr("Natifs : ","Natives: ")+NATIVE[k].map(nm).join(", ")+".":"")))),su&&h("p",{className:"info"},h("b",null,nm(su.n))," · "+tr("dés ","dice ")+pow(g,su)+" · "+tr("mouvement ","move ")+C[su.n][1]+(traits(su.n)?" · "+traits(su.n):"")),
b.phase==="move"&&b.u.some(u=>!u.at&&u.s===b.side)&&h("div",null,h("h3",null,tr("En attente d’entrer (les plus rapides d’abord)","Waiting to enter (fastest first)")),h("div",{className:"cards"},b.u.map((u,i)=>!u.at&&u.s===b.side&&h(Card,{key:i+u.n,n:u.n,qty:1,sel:i===sel,power:pow(g,u),click:()=>pick(i)})))),
[0,1].map(s=>{const o=g.w[s?b.d:b.a].o;return h("div",{key:s,className:"chips",style:{borderColor:COL[o]}},h("b",null,g.n[o]+" ("+(s?tr("défense","defender"):tr("attaque","attacker"))+") "),b.u.map((u,i)=>u.s===s&&h("span",{key:i,onClick:()=>pick(i)},nm(u.n)+" "+Math.max(0,pow(g,u)-u.dmg)+"/"+pow(g,u))))}));
const whole=w&&cur===band8,canSplit=mine&&g.ph===0&&(whole||(g.t>=2&&w.c.length>=4&&mineIds.length<g.cfg.max));
const goTo=Object.keys(P).length>0&&h("div",{className:"goto"},h("h3",null,tr("Où aller","Where to go")),Object.keys(P).map(j=>h("button",{key:j,onClick:()=>tap(+j)},dot(LAND[j]),h("span",null,h("b",null,nm(LAND[j]))," : "+(g.w.some(x=>x.h===+j&&x.o!==g.p)?tr("combat !","battle!"):recruits(w,LAND[j],cap(g)).map(nm).join(", ")||tr("aucune recrue","no recruit"))))));
const doSplit=()=>act(n=>{const a=n.w[cur];delete a.raw;const go=a.c.filter((_,i)=>split.includes(i));a.c=a.c.filter((_,i)=>!split.includes(i));n.w.push({o:a.o,h:a.h,sym:SYM.map((x,k)=>(a.sym+1+k)%10).find(k=>!n.w.some(x=>x.sym===k))??n.w.length%10,c:go})},true);
const seen=w&&(w.o===who||debug);
const card=(c,i)=>h(Card,{key:i,n:c,qty:1,power:c==="titan"?6+Math.floor(g.s[w.o]/100):0,click:()=>split&&setSplit(split.includes(i)?split.filter(x=>x!==i):[...split,i])});
// two groups, tap a creature to send it to the other one
const group=(t,go)=>h("section",{className:"group"},h("h3",null,t+" ("+w.c.filter((_,i)=>split.includes(i)===go).length+")"),h("div",{className:"cards"},w.c.map((c,i)=>split.includes(i)===go&&card(c,i))));
const parting=split&&w&&h("div",{className:"veil",onClick:()=>setSplit(null)},h("div",{className:"pop",role:"dialog","aria-modal":true,onClick:e=>e.stopPropagation()},h("h2",null,tr("Scinder la compagnie","Split the warband")),h("p",null,tr("Touchez une créature pour la changer de groupe.","Tap a creature to move it to the other group.")+" "+(isRaw(g,w)?tr("Il faut deux moitiés égales, avec un seigneur (titan ou ange) dans chacune.","You need two equal halves, with one lord (titan or angel) in each."):tr("Il faut au moins 2 créatures par groupe.","Each group needs at least 2 creatures."))),group(tr("Restent","Stay"),false),group(tr("Partent","Leave"),true),h("div",{className:"duo"},h("button",{className:"big",disabled:!splitOk,onClick:doSplit},tr("Scinder","Split")),btn(tr("Annuler","Cancel"),()=>setSplit(null)))));
const band=w&&!seen?h("section",null,h("p",{className:"foe"},Cnt(w)," "+g.n[w.o]+" : "+w.c.length+tr(" créatures, contenu secret."," creatures, contents hidden.")),btn(tr("Voir mes compagnies","Show my warbands"),()=>pick(mineIds[0]))):w&&h("section",null,h("div",null,mineIds.map(i=>h("button",{key:i,className:"with "+(i===cur?"tab on":"tab"),onClick:()=>{pick(i);setSplit(null)}},Cnt(g.w[i]),tr("Compagnie ","Warband ")+"("+g.w[i].c.length+")"))),
goTo,h("div",{className:"cards"},w.c.map(card)),
h("p",{className:"hint"},tr("En bas à gauche : dés d’attaque et points de vie. À droite : mouvement et habileté.","Bottom left: attack dice and health. Bottom right: movement and skill.")),
canSplit&&!whole&&btn(tr("Scinder la compagnie","Split warband"),()=>setSplit([]),""));
const legend=!b&&h("aside",null,h("h3",null,tr("Déplacement","Moving")),h("ul",null,[["triple",tr("À suivre si vous êtes en chemin","Must follow if already moving")],["arrow",tr("Au départ ou en chemin","Start or continue here")],["arch",tr("Au départ seulement","Only as your first step")],["block",tr("Sortie obligatoire si vous partez de cette case","Must exit this way if you start here")]].map(([t,s])=>h("li",{key:t},h("svg",{viewBox:"-16 -16 32 32",className:"ic"},glyph(t)),s))),h("p",{className:"hint"},tr("Avancez exactement du nombre du dé, sans demi-tour. Au maximum du dé, une compagnie avec un seigneur peut se téléporter depuis une tour. À 400 points, le titan peut aussi se téléporter sur un ennemi.","Move exactly your roll, no turning back. On the highest roll, a warband with a lord can teleport from a tower. At 400 points your titan can also teleport onto an enemy.")));
const hint=()=>h("div",null,h("h2",null,"💡 "+tr("Indice","Hint")),h("p",null,msg),b?h("p",null,b.phase==="move"?tr("Une créature au contact d’un ennemi ne peut plus bouger. Les volantes passent par-dessus les autres. Au premier tour, faites entrer les plus rapides d’abord : celles qui restent dehors sont perdues.","A creature touching an enemy cannot move. Flyers pass over others. On your first move, bring in the fastest first: any left outside are lost."):tr("Chaque dé égal ou supérieur au chiffre touche. À habileté égale il faut 4+ ; chaque point d’avance baisse le chiffre de 1 (entre 2 et 6). Les tireurs non engagés lancent la moitié de leurs dés.","Each die at or above the number hits. Equal skill needs 4+; each point of advantage lowers it by 1 (between 2 and 6). Unengaged shooters roll half their dice.")):
h("div",null,truce&&h("p",{className:"hint"},tr("Trêve : vous survolez l’ennemi, et vous vous arrêtez juste avant si votre déplacement finit sur lui.","Truce: you pass over the enemy, and stop just before if your move ends on them."))));
const opt=(k,label,o)=>h("label",null,label,h("select",{value:f[k],onChange:e=>setF({...f,[k]:+e.target.value})},o.map(([v,t])=>h("option",{key:v,value:v},t))));
const modal=()=>pop==="new"?h("div",null,h("h2",null,tr("Nouvelle partie","New game")),h("a",{className:"mode v2",href:"../v2/"},h("b",null,tr("Version 2 (nouvelle)","Version 2 (new)")),h("small",null,tr("Pensée pour le téléphone, en ligne ou contre le bot.","Made for phones, online or against the computer."))),h("div",{className:"modes"},[["simple",tr("Simplifié","Simplified"),tr("Petite carte, combats sans terrain. Pour apprendre.","Small map, battles without terrain. To learn.")],["mobile",tr("Classique mobile","Classic mobile"),tr("Partie rapide : petite carte, 6 créatures au départ, 5 par compagnie. Combats en 5 tours avec obstacles, sans bonus.","Quick game: small map, 6 starting creatures, 5 per warband. 5-round battles with obstacles, no bonuses.")],["desktop",tr("Classique","Classic"),tr("Carte originale de 96 cases, compagnies de 7. Tous les effets de terrain.","Original 96-land map, warbands of 7. All terrain effects.")]].filter(([k])=>k!=="desktop"||PC()).map(([k,t,d])=>h("button",{key:k,className:"mode"+(f.mode===k?" on":""),"aria-pressed":f.mode===k,onClick:()=>setF({...f,mode:k,...MODES[k]})},h("b",null,t),h("small",null,d)))),["a","b"].map((k,i)=>h("label",{key:k},tr("Joueur ","Player ")+(i+1)+(live&&synced&&f.same?"":i?tr(" (adversaire)"," (opponent)"):tr(" (vous)"," (you)")),h("input",{value:f[k],maxLength:14,placeholder:live&&synced&&f.same?g.n[i]:tr("Prénom","Name"),onChange:e=>setF({...f,[k]:e.target.value})}))),
live&&synced&&!g.quit&&opt("same",tr("Adversaire","Opponent"),[[1,tr("Le même (même lien)","Same (same link)")],[0,tr("Nouvelle invitation","New invite")]]),h("details",{className:"adv"},h("summary",null,tr("Options avancées","Advanced options")),opt("size",tr("Carte","Map"),[[2,tr("Petite (19 cases)","Small (19)")],...(PC()?[[3,tr("Grande (37 cases)","Large (37)")],[5,tr("Originale (96 cases)","Original (96)")]]:[])]),opt("die",tr("Dé","Die"),[[4,tr("d4 (calme)","d4 (calmer)")],[6,tr("d6 (rapide)","d6 (faster)")]]),opt("truce",tr("Tours de trêve","Truce turns"),[0,1,2,3,4,5].map(v=>[v,v])),opt("hz",tr("Terrain en combat","Battle terrain"),[[1,tr("Complet (effets de Titan)","Full (Titan effects)")],[2,tr("Obstacles seulement","Obstacles only")],[0,tr("Simple (sans effet)","Simple (no effects)")]]),opt("max",tr("Compagnies maximum","Max warbands"),[[2,2],[3,3],[4,4],[6,6],[12,"12 (Titan)"]])),
h("p",{className:"hint"},tr("Couleurs, départs et premier joueur sont tirés au sort.","Colors, corners and first player are random.")),btn(tr("Commencer","Start game"),start,"big")):
pop==="join"?h("div",null,h("h2",null,tr("Rejoindre une partie","Join a game")),h("p",null,tr("Collez le lien d’invitation reçu.","Paste the invite link you received.")),h("textarea",{rows:3,value:join.v,"aria-label":tr("Lien d’invitation","Invite link"),onChange:e=>setJoin({v:e.target.value,bad:false})}),join.bad&&h("p",{className:"bad"},tr("Ce lien n’est pas valide. Copiez-le en entier.","This link is not valid. Copy the whole link.")),btn(tr("Rejoindre","Join"),enter,"big")):
pop==="guide"?Creatures():pop==="recruit"?Recruiting(g):
pop==="hint"?hint():pop==="wait"?h("p",null,tr("Création de la partie…","Creating the game…")):
pop==="invite"?h("div",null,h("h2",null,tr("Partie en ligne","Online game")),h("p",null,tr("Envoyez ce lien une seule fois à l’autre joueur. Ensuite, tout se met à jour tout seul. Gardez-le privé : il donne accès à la partie.","Send this link once to the other player. After that everything updates by itself. Keep it private: it gives access to the game.")),btn(link?tr("Lien copié ✓","Link copied ✓"):tr("Copier le lien","Copy link"),share,"big"),link&&h("textarea",{readOnly:true,rows:3,value:link,onFocus:e=>e.target.select()})):
pop.ended?h("div",null,h("h2",null,tr("Partie terminée","Game over")),h("p",null,pop.ended[0]+tr(" a abandonné. Victoire : "," gave up. Winner: ")+pop.ended[1]+".")):
"fail"in pop?h("p",null,pop.fail?tr("La base de données a refusé la partie. Vérifiez ses règles.","The database refused the game. Check its rules."):tr("Connexion impossible à la base de données.","Could not reach the database.")):
pop.quit==="game"?h("div",null,h("h2",null,tr("Abandonner la partie ?","Give up the game?")),h("p",null,g.n[1-live.seat]+tr(" gagnera la partie."," will win the game.")),btn(tr("Abandonner","Give up"),()=>{setPop(null);act(n=>{n.b=null;n.win=1-live.seat;n.quit=1});forget(live.code);pick(null)},"big")):pop.quit?h("div",null,h("p",null,pop.quit==="flee"?tr("Toute votre compagnie est éliminée et l’ennemi gagne la moitié de sa valeur.","Your whole warband is eliminated and the enemy scores half its value."):tr("Toute votre compagnie est éliminée et l’ennemi gagne tous ses points. Si votre titan est là, vous perdez la partie.","Your whole warband is eliminated and the enemy scores all its points. If your titan is there, you lose the game.")),btn(tr("Confirmer","Confirm"),()=>{const q=pop.quit;setPop(null);act(n=>finish(n,q==="flee"?1:me===n.w[n.b.d].o?1:0,q));pick(null)},"big")):pop.lost?h("div",null,h("p",null,tr("Créatures pas encore entrées : ","Creatures not yet on the field: ")+pop.lost+tr(". Elles seront perdues.",". They will be lost.")),btn(tr("Finir quand même","Finish anyway"),()=>{setPop(null);act(advance,true);pick(null)},"big")):
h("div",null,h("h2",null,pop.since?tr("Depuis votre dernier tour","Since your last turn"):tr("Résultat","Result")),pop.ev.map(Ev));
const wide=g.cfg.size>=3,board=h("div",{className:"board"},b?field:map);
const veil=pop&&h("div",{className:"veil",onClick:()=>setPop(null)},h("div",{className:"pop"+(["new","guide","recruit","hint"].includes(pop)?" large":""),onClick:e=>e.stopPropagation()},modal(),pop!=="wait"&&btn(pop.quit||pop.lost?tr("Annuler","Cancel"):typeof pop==="string"?tr("Fermer","Close"):"OK",()=>setPop(null))));
const langs=h("div",{className:"langs"},["fr","en"].map(l=>h("button",{key:l,className:l===lang?"on":"","aria-pressed":l===lang,onClick:()=>setLang(l)},l.toUpperCase())));
if(home)return h("div",{className:"home"},h("h1",null,"REACTitan"),live&&!g.quit&&btn(tr("Continuer la partie","Continue game"),()=>setHome(false),"big"),btn(tr("Nouvelle partie","New game"),()=>setPop("new"),"big"),btn(tr("Rejoindre une partie","Join a game"),()=>setPop("join"),"big"),h("a",{className:"tov2",href:"../v2/"},tr("Essayer la version 2","Try version 2")),langs,veil);
return h("div",null,h("header",null,btn("☰",()=>setMenu(!menu),"burger"),h("h1",null,"REACTitan"),[0,1].map(o=>h("span",{key:o,className:"pill",style:{borderColor:COL[o]}},g.n[o]+" "+g.s[o]))),
menu&&h("div",{className:"veil left",onClick:()=>setMenu(false)},h("nav",null,btn(tr("Guide des créatures","Creature guide"),()=>setPop("guide")),btn(tr("Guide de recrutement","Recruiting guide"),()=>setPop("recruit")),!g.quit&&btn(tr("Copier le lien de la partie","Copy game link"),()=>{share();setPop("invite")}),h("hr"),btn(tr("Accueil","Home"),()=>setHome(true)),g.win===null&&synced&&btn(tr("Abandonner la partie","Give up the game"),()=>setPop({quit:"game"})),langs)),
live&&h("div",{className:"net "+net},({ok:tr("● En ligne","● Online"),off:tr("○ Connexion à la base… vos coups seront envoyés dès le retour du réseau.","○ Connecting… your moves will be sent once the network is back."),deny:tr("✕ La base de données refuse l’accès. Vérifiez ses règles.","✕ The database refuses access. Check its rules."),gone:tr("✕ Partie introuvable.","✕ Game not found.")})[net]),
h("div",{className:"app"+(wide?" wide"+(b?" fight":""):b?" solo":"")},h("main",null,h("div",{className:"round"},tr("Manche ","Round ")+round+(b?" · "+tr("Combat en ","Battle in the ")+nm(LAND[g.w[b.d].h])+" · "+tr("tour de combat ","battle round ")+b.round+"/"+lastRound(g):truce?" · "+tr("Trêve","Truce"):"")),
h("div",{className:"status",style:{borderColor:COL[me]}},status),!wide&&board,info,band,
debug&&h("section",null,g.w.map((x,i)=>h("p",{key:i,style:{color:COL[x.o]}},Cnt(x)," "+g.n[x.o]+", "+nm(LAND[x.h])+" : "+tally(x.c).map(([c,q])=>q+" "+nm(c)).join(", ")))),
h("section",null,h("h3",null,tr("Derniers événements","Recent events")),g.log.slice(0,4).map(Ev))),wide&&board,legend),
veil,parting)}
if(typeof document!=="undefined")ReactDOM.createRoot(document.getElementById("root")).render(h(App));
