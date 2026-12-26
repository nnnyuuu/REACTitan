const h=React.createElement,{useState,useEffect,useRef}=React;
// [power, skill]
const C={titan:[6,4],angel:[6,4],archangel:[9,4],guardian:[12,2],warlock:[5,4],ogre:[6,2],centaur:[3,4],gargoyle:[4,3],lion:[5,3],troll:[8,2],cyclops:[9,2],ranger:[4,4],gorgon:[6,3],minotaur:[4,4],warbear:[6,3],griffon:[5,4],wyvern:[7,3],behemoth:[8,3],unicorn:[6,4],giant:[7,4],dragon:[9,3],hydra:[10,3],serpent:[18,2],colossus:[10,4]};
const FLY=["angel","archangel","guardian","gargoyle","ranger","gorgon","griffon","wyvern","dragon"],SHOOT=["warlock","ranger","gorgon","minotaur","giant","dragon","hydra"],LORD=["titan","angel","archangel"],BASE=["ogre","centaur","gargoyle"];
// terrain: [color, creatures from weakest to strongest, how many of each are needed to recruit the next]
const T={plains:["#e0c04c",["centaur","lion","ranger"],[2,2]],woods:["#a3ad4a",["centaur","warbear","unicorn"],[3,2]],brush:["#7cc062",["gargoyle","cyclops","gorgon"],[2,2]],jungle:["#3f9d62",["gargoyle","cyclops","behemoth","serpent"],[2,3,2]],marsh:["#b99a78",["ogre","troll","ranger"],[2,2]],hills:["#c07f45",["ogre","minotaur","unicorn"],[3,2]],desert:["#eda063",["lion","griffon","hydra"],[3,2]],swamp:["#6f9bd0",["troll","wyvern","hydra"],[3,2]],mountains:["#c9675c",["lion","minotaur","dragon","colossus"],[2,2,2]],tundra:["#c3dcea",["troll","warbear","giant","colossus"],[2,2,2]],tower:["#cfc8b8"]};
const COL=["#ff5a52","#2fd4e8"],NAMES=["Red","Cyan"];
const grid=n=>{const a=[];for(let r=-n;r<=n;r++)for(let q=-n;q<=n;q++)if(Math.abs(q+r)<=n)a.push([q,r]);return a};
const hd=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[0]+a[1]-b[0]-b[1]));
const xy=([q,r],s)=>[s*1.73*(q+r/2),s*1.5*r];
const hex=(x,y,s)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/180*(60*i-90);return (x+s*Math.cos(a))+","+(y+s*Math.sin(a))}).join(" ");
const SYM=["◆","▲","●","★","♣","♠","♥","☀","☾","✚"],lands=Object.keys(T).filter(k=>k!=="tower");
// Exits: block = must start here, arch = may start here, arrow = may start or continue, triple = must continue here
const LAY={2:["tower plains marsh brush desert jungle tower plains marsh brush swamp jungle","woods hills mountains woods hills tundra"],3:["tower plains brush marsh desert jungle swamp marsh brush tower plains brush marsh desert jungle swamp marsh brush","woods hills desert woods hills swamp woods hills desert woods hills swamp","mountains tundra mountains tundra mountains tundra"]};
let POS,LAND,E;
function setMap(R){const cells=grid(R),ang=p=>Math.atan2(xy(p,1)[1],xy(p,1)[0]);
const rings=[...Array(R+1)].map((_,d)=>cells.filter(p=>hd(p,[0,0])===d).sort((a,b)=>ang(a)-ang(b)));POS=rings.slice().reverse().flat();E=[];const id=p=>POS.indexOf(p);
for(let d=R;d>0;d--){const r=rings[d],n=r.length,out=d===R,dir=(R-d)%2?n-1:1;r.forEach((p,i)=>{const a=id(p),q=id(rings[d-1].find(x=>hd(p,x)===1)),k=i%(n/2);if(out&&k===0){E.push([a,id(r[(i+1)%n]),"arrow"],[a,id(r[(i+n-1)%n]),"arrow"],[a,q,"arrow"])}else{E.push([a,id(r[(i+dir)%n]),out?"triple":"arrow"]);
if(out&&k===Math.floor(n/4))E.push([a,q,"block"]);else if((d===1?i:k)%2)E.push([a,q,"arch"])}if(d===1?i%2===0:i%3===2)E.push([q,a,"arrow"])})}

LAND=[...LAY[R].flatMap(s=>s.split(" ")),"tower"]}
function fresh(cfg={size:2,die:4,truce:3,max:3},names=NAMES,keep){setMap(cfg.size);const n=!keep&&Math.random()<.5?[names[1],names[0]]:[...names],side=Math.random()<.5?1:0,p=Math.random()<.5?1:0,s=Math.floor(Math.random()*10);
return{v:6,cfg,n,t:0,p,ph:0,roll:0,s:[0,0],win:null,b:null,log:[["start",n[p]]],w:[0,1].map(o=>({o,sym:(s+o*3)%10,h:(o^side)*3*cfg.size,c:["titan","angel",...BASE,...BASE]}))}}
const enc=g=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({...g,log:g.log.slice(0,Math.max(8,g.news||0))}))));
const read=s=>{const g=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0))));if(g.v!==6)throw 0;return g};
let fromLink=false;
function load(){fromLink=false;if(location.hash)try{const g=read(location.hash.slice(1));history.replaceState(null,"",location.pathname+location.search);fromLink=true;return g}catch(e){}try{return read(localStorage.getItem("clash6"))}catch(e){return null}}
// Turn phases (g.ph): 0 split then roll, 1 move, 2 fight, 3 recruit
const power=(g,n,o)=>n==="titan"?6+Math.floor(g.s[o]/100):C[n][0];
const foeAt=(g,h,o)=>g.w.findIndex(x=>x.h===h&&x.o!==o);
const engs=g=>g.w.map((x,i)=>i).filter(i=>g.w[i].o===g.p&&foeAt(g,g.w[i].h,g.p)>=0);
function paths(g,i){const w=g.w[i],out={};if(g.ph!==1||w.m)return out;const truce=g.t<2*g.cfg.truce,foe=at=>foeAt(g,at,w.o)>=0,mate=at=>g.w.some((x,k)=>k!==i&&x.h===at&&x.o===w.o);
const put=p=>{let k=p.length-1;if(truce)while(k>0&&foe(p[k]))k--;if(k>0&&!mate(p[k]))out[p[k]]=p.slice(0,k+1)};
const go=(at,left,path)=>{if(path.length>1&&(!left||(!truce&&foe(at)))){put(path);return}const all=E.filter(e=>e[0]===at),of=t=>all.filter(e=>e[2]===t),bl=of("block"),tr3=of("triple");(path.length===1?(bl.length?bl:all):tr3.length?tr3:of("arrow")).forEach(e=>e[1]!==path[path.length-2]&&go(e[1],left-1,[...path,e[1]]))};go(w.h,g.roll,[w.h]);
if(g.roll===g.cfg.die&&!g.tp){const jump=j=>{if(!out[j]){out[j]=[w.h,j];out[j].tp=1}};
if(LAND[w.h]==="tower"&&w.c.some(c=>LORD.includes(c)))POS.forEach((p,j)=>{if(!g.w.some(x=>x.h===j)&&(LAND[j]==="tower"||hd(p,POS[w.h])<=g.cfg.size))jump(j)});
if(!truce&&w.c.includes("titan")&&g.s[w.o]>=400)g.w.forEach(x=>{if(x.o!==w.o&&!mate(x.h))jump(x.h)})}return out}
const movable=g=>g.w.map((x,i)=>i).filter(i=>g.w[i].o===g.p&&Object.keys(paths(g,i)).length);
// At least one warband must move, and the two halves of a split must separate, whenever a legal move exists
function mayStop(g){const mv=movable(g).filter(i=>Object.values(paths(g,i)).some(p=>!p.tp));return!mv.length||(g.w.some(x=>x.o===g.p&&x.m)&&!mv.some(i=>g.w.some((x,k)=>k!==i&&x.o===g.p&&x.h===g.w[i].h)))}
function endMove(g){g.w=g.w.filter((x,i)=>{const k=g.w.findIndex(y=>y.h===x.h&&y.o===x.o);if(k<i){g.w[k].c.push(...x.c);return false}return true});g.ph=engs(g).length?2:3}
function startBattle(g,a){const d=foeAt(g,g.w[a].h,g.p),two=[g.w[a],g.w[d]];g.b={a,d,tower:LAND[two[0].h]==="tower",side:1,phase:"move",round:1,first:[1,1],start:two.map(x=>x.c.reduce((t,c)=>t+val(g,c,x.o),0)),u:two.flatMap((x,s)=>x.c.map(c=>({n:c,s,at:null,dmg:0})))};g.log.unshift(["battle",LAND[two[0].h]])}
function recruits(w,land){if(w.c.length>=7)return[];const n=x=>w.c.filter(c=>c===x).length;
if(land==="tower")return[...BASE,...(n("guardian")||w.c.some(c=>!LORD.includes(c)&&c!=="warlock"&&n(c)>=3)?["guardian"]:[]),...(n("titan")||n("warlock")?["warlock"]:[])];const[,ch,need]=T[land];
return ch.filter((x,i)=>ch.slice(i).some(n)||(i&&n(ch[i-1])>=need[i-1]))}
// Battle
const FIELD=grid(3),pow=(g,u)=>power(g,u.n,g.w[u.s?g.b.d:g.b.a].o);
const on=b=>b.u.filter(u=>u.at),foes=(b,u)=>on(b).filter(x=>x.s!==u.s&&hd(x.at,u.at)===1);
const free=(b,p)=>!on(b).some(u=>hd(u.at,p)===0);
function reach(b,u){if(u.moved||(u.at&&foes(b,u).length))return[];const seen=new Map();let front=u.at?[u.at]:[null];const deploy=b.tower&&u.s&&!u.at&&!u.rf;
for(let s=1;s<=(deploy?1:C[u.n][1]);s++){const next=[];front.forEach(f=>FIELD.filter(p=>f?hd(f,p)===1:deploy?hd(p,[0,0])<=1:p[0]===(u.s?3:-3)).forEach(p=>{const k=p+"";if(!seen.has(k)&&(FLY.includes(u.n)||free(b,p))){seen.set(k,p);next.push(p)}}));front=next}
return[...seen.values()].filter(p=>free(b,p))}
const clear=(b,a,z,n)=>n===1?hd(a,z)===1:FIELD.some(p=>hd(a,p)===1&&hd(p,z)===n-1&&free(b,p)&&clear(b,p,z,n-1));
function targets(g,u){const b=g.b;if(!u.at||u.s!==b.striker||u.done)return[];const live=x=>x.dmg<pow(g,x),near=foes(b,u);if(near.length)return near.filter(live);
if(u.s!==b.side||!SHOOT.includes(u.n))return[];return on(b).filter(x=>{const d=hd(u.at,x.at);return x.s!==u.s&&live(x)&&d>1&&d<=C[u.n][1]-1&&(u.n==="warlock"||(!LORD.includes(x.n)&&clear(b,u.at,x.at,d)))})}
const far=(u,d)=>d===3&&u.n!=="warlock"?1:0;
const num=(u,t,pen)=>Math.min(6,Math.max(2,4-(C[u.n][1]-pen)+C[t.n][1]));
function strike(g,u,t){const d=hd(u.at,t.at),need=num(u,t,far(u,d)),dice=d>1?Math.floor(pow(g,u)/2):pow(g,u),rolls=[...Array(dice)].map(()=>1+Math.floor(Math.random()*6));
let hits=rolls.filter(r=>r>=need).length;const total=hits,dead=[],give=x=>{const k=Math.min(hits,pow(g,x)-x.dmg);if(k<=0)return;x.dmg+=k;hits-=k;if(x.dmg>=pow(g,x))dead.push(x.n)};give(t);
if(d===1)foes(g.b,u).filter(x=>x!==t&&num(u,x,0)<=need).forEach(give);u.done=1;g.log.unshift(["hit",g.n[g.w[u.s?g.b.d:g.b.a].o],u.n,t.n,need,rolls.join(""),total,dead])}
// loser: 0 attacker, 1 defender, 2 both. how: undefined, "time", "flee" or "yield"
function finish(g,loser,how){const b=g.b;b.u=b.u.filter(u=>u.dmg<pow(g,u));const both=[g.w[b.a],g.w[b.d]];both.forEach((w,s)=>{const keep=b.u.filter(u=>u.s===s).map(u=>u.n);w.dead=w.c.includes("titan")&&(!keep.includes("titan")||loser===s||loser===2);w.c=keep});
if(loser===2){both.forEach(w=>w.c=[]);g.log.unshift(["draw"])}else{const L=both[loser],W=both[1-loser],pts=how==="time"?0:how==="flee"?Math.floor(b.start[1]/2):b.start[loser],old=g.s[W.o];L.c=[];g.s[W.o]+=pts;let ang=0;for(let k=Math.floor(old/100);k<Math.floor(g.s[W.o]/100)&&W.c.length<7;k++){W.c.push((k+1)%5?"angel":"archangel");ang++}
if(loser===0&&!b.reinf&&!(how==="yield"&&b.first[0]))W.due=1;if(loser===1&&how!=="flee"&&b.sum!==2)W.sm=1;g.log.unshift(["win",g.n[W.o],pts,how||"",ang])}
const out=[...new Set(both.filter(x=>x.dead).map(x=>x.o))];if(out.length)g.win=out.length>1?2:1-out[0];both.forEach(x=>delete x.dead);g.w=g.w.filter(x=>x.c.length&&!out.includes(x.o));g.b=null;g.ph=engs(g).length?2:3}
function advance(g){const b=g.b;if(b.phase==="move"){if(b.side===0&&b.sum===1)b.sum=3;if(b.first[b.side]){b.u.forEach(u=>{if(u.s===b.side&&!u.at&&u.rf)b.start[u.s]-=val(g,u.n,g.w[u.s?b.d:b.a].o)});b.u=b.u.filter(u=>u.s!==b.side||u.at);b.first[b.side]=0}b.phase="strike";b.striker=b.side;b.u.forEach(u=>u.done=0)}
else if(b.striker===b.side)b.striker=1-b.side;
else{if(!b.sum&&b.u.some(u=>u.s===1&&u.dmg>=pow(g,u)))b.sum=1;b.u=b.u.filter(u=>u.dmg<pow(g,u));b.phase="move";b.side=1-b.side;b.u.forEach(u=>u.moved=0);if(b.side===1)b.round++}
const slain=[b.a,b.d].map((k,s)=>g.w[k].c.includes("titan")&&!b.u.some(u=>u.s===s&&u.n==="titan"));if(slain[0]||slain[1])return finish(g,slain[0]&&slain[1]?2:slain[0]?0:1);
const has=s=>b.u.some(u=>u.s===s);if(b.phase==="move"&&(!has(0)||!has(1)))return finish(g,has(0)?1:has(1)?0:2);if(b.round>7)finish(g,0,"time")}
let LANG="fr";const tr=(f,e)=>LANG==="fr"?f:e,ART={};
const FR={titan:"titan",angel:"ange",archangel:"archange",guardian:"gardien",warlock:"sorcier",ogre:"ogre",centaur:"centaure",gargoyle:"gargouille",lion:"lion",troll:"troll",cyclops:"cyclope",ranger:"rôdeur",gorgon:"gorgone",minotaur:"minotaure",warbear:"ours",griffon:"griffon",wyvern:"vouivre",behemoth:"béhémoth",unicorn:"licorne",giant:"géant",dragon:"dragon",hydra:"hydre",serpent:"serpent",colossus:"colosse",plains:"plaine",woods:"bois",brush:"brousse",jungle:"jungle",marsh:"marais",hills:"colline",desert:"désert",swamp:"marécage",mountains:"montagne",tundra:"toundra",tower:"tour"};
const nm=k=>LANG==="fr"?FR[k]:k;
const actor=g=>g.b?g.w[(g.b.phase==="move"?g.b.side:g.b.striker)?g.b.d:g.b.a].o:g.p;
const reinf=g=>recruits({c:g.b.u.filter(u=>u.s===1).map(u=>u.n)},LAND[g.w[g.b.d].h]);
const val=(g,c,o)=>power(g,c,o)*C[c][1];
// Angels that the attacker (warband `to`) may call from other warbands: one per turn
const helpers=(g,to)=>g.sumd?[]:g.w.flatMap((x,i)=>i!==to&&x.o===g.p&&foeAt(g,x.h,x.o)<0?["archangel","angel"].filter(c=>x.c.includes(c)).map(c=>[i,c]):[]);
const callers=g=>{const b=g.b;return b&&b.phase==="move"&&b.side===0&&b.sum===1&&b.u.filter(u=>u.s===0).length<7?helpers(g,b.a):[]};
const takeFrom=(g,i,c)=>{g.w[i].c.splice(g.w[i].c.indexOf(c),1);g.sumd=1;g.log.unshift(["sum",g.n[g.p],c])};
const canReinf=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===4&&!b.reinf?reinf(g):[]};
const canFlee=g=>{const b=g.b;return b.phase==="move"&&b.side===1&&b.round===1&&!b.u.some(u=>u.at)&&!b.u.some(u=>u.s===1&&LORD.includes(u.n))};
function settle(g){while(g.b){const b=g.b;if(b.phase==="strike"?b.u.some(u=>targets(g,u).length):b.u.some(u=>u.s===b.side&&(u.moved||reach(b,u).length))||canReinf(g).length||callers(g).length)break;advance(g)}}
function auto(g){let k=0;while(g.b&&k++<300){const b=g.b;b.u.forEach(u=>{if(b.phase==="strike"){const t=targets(g,u);if(t[0])strike(g,u,t[0])}else if(u.s===b.side){const near=p=>Math.min(9,...on(b).filter(e=>e.s!==u.s).map(e=>hd(p,e.at)))*10+hd(p,[0,0]),r=reach(b,u).sort((p,q)=>near(p)-near(q));if(r[0]){u.at=r[0];u.moved=1}}});advance(g)}}
const SIGN={arrow:["#111","M-7,-7L9,0L-7,7L-3,0Z"],triple:["#111","M-11,-7L-3,0L-11,7ZM-3,-7L5,0L-3,7ZM5,-7L13,0L5,7Z"],arch:["#2563eb","M-5,-8Q14,0 -5,8Z"],block:["#dc2626","M-7,-7H7V7H-7Z"]};
const glyph=t=>h("path",{d:SIGN[t][1],fill:SIGN[t][0],stroke:"#fff",strokeWidth:3,paintOrder:"stroke"});
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const Die=(v,key,cls)=>h("svg",{key,viewBox:"0 0 30 30",className:"die "+(cls||"")},h("rect",{x:1.5,y:1.5,width:27,height:27,rx:6,fill:"#fff",stroke:"#000",strokeWidth:2.5}),PIPS[v].map(i=>h("circle",{key:i,cx:8+7*(i%3),cy:8+7*Math.floor(i/3),r:2.7,fill:"#000"})));
function Ev(e,i){const[k,a,b,c,d,r,hits,dead]=e,box=(cls,...x)=>h("div",{key:i,className:"ev "+cls},...x);
if(k==="start")return box("",a+tr(" commence."," goes first."));
if(k==="roll")return box("",a+tr(" lance le dé : "," rolls: "),Die(b,"d","big-die"),h("b",null," "+b));
if(k==="rec")return box("",a+tr(" recrute : "," recruits: ")+nm(b));
if(k==="sum")return box("",a+tr(" appelle : "," summons: ")+nm(b));
if(k==="battle")return box("","⚔ "+tr("Combat ! Terrain : ","Battle! Terrain: ")+nm(a));
if(k==="draw")return box("",tr("Les deux bandes sont détruites. Aucun point.","Both warbands destroyed. No points."));
if(k==="win")return box("win","🏆 "+a+tr(" gagne le combat : +"," wins the battle: +")+b+" points.",({time:tr(" L’attaquant n’a plus de temps."," The attacker ran out of time."),flee:tr(" Le défenseur a fui : moitié des points."," The defender fled: half points."),yield:tr(" L’adversaire a abandonné le combat."," The opponent conceded.")})[c]||"",d?tr(" Ange gagné : "," Angels gained: ")+d:"");
return box("hit",h("div",null,h("b",null,a)," : "+nm(b)+tr(" attaque "," attacks ")+nm(c)),h("div",{className:"hint"},tr("Dés lancés : ","Dice rolled: ")+r.length+" · "+tr("il faut ","needs ")+d+"+"),h("div",null,[...r].map((v,j)=>Die(+v,j,+v>=d?"ok":"miss"))),h("div",null,h("b",null,hits+tr(" touche(s)"," hit(s)")),dead.length?" · ☠ "+tr("hors combat : ","slain: ")+dead.map(nm).join(", "):""))}
const tally=l=>Object.entries(l.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{}));
const dot=k=>h("span",{className:"dot",style:{background:T[k][0]}});
const where=n=>[BASE.includes(n)&&["tower",tr("gratuit","free")],n==="guardian"&&["tower",tr("3 créatures identiques","3 identical creatures")],n==="warlock"&&["tower",tr("avec le titan","with the titan")],...lands.map(k=>{const i=T[k][1].indexOf(n);return i>=0&&[k,i?T[k][2][i-1]+"× "+nm(T[k][1][i-1]):tr("avec un identique","with one of its kind")]})].filter(Boolean);
const traits=n=>[LORD.includes(n)&&tr("seigneur","lord"),n==="warlock"&&tr("magie","magic"),FLY.includes(n)&&tr("vole","flies"),SHOOT.includes(n)&&n!=="warlock"&&tr("tire","shoots")].filter(Boolean).join(", ");
const cardBg=n=>{const c=lands.filter(k=>T[k][1].includes(n)).map(k=>T[k][0]);return"linear-gradient(#fff9,#fff9),linear-gradient(135deg,"+(c[0]||"#e9c75a")+" 50%,"+(c[1]||c[0]||"#e9c75a")+" 50%)"};
const Card=({n,qty,sel,click,power})=>h("button",{className:"card"+(sel?" on":""),onClick:click,style:{backgroundImage:cardBg(n)}},h("span",{className:"qty"},qty),h("b",null,nm(n)),ART[n]?h("img",{src:ART[n],alt:""}):h("i",null,nm(n)[0]),h("small",null,traits(n)||" "),h("span",{className:"atk"},power||C[n][0]),h("span",{className:"mv"},C[n][1]));
const btn=(label,onClick,cls)=>h("button",{key:label,className:cls,onClick},label);
// art/<name>.png wins over .jpg, which wins over the bundled .svg: drop a file in to replace one
function useArt(on){const[,up]=useState(0);useEffect(()=>{let live=true;Object.keys(ART).forEach(k=>delete ART[k]);up(k=>k+1);if(on)[...Object.keys(C),...Object.keys(T)].forEach(n=>{const go=x=>{if(!x.length)return;const im=new Image();im.onload=()=>{if(live){ART[n]=im.src;up(k=>k+1)}};im.onerror=()=>go(x.slice(1));im.src="art/"+n+"."+x[0]};go(["png","jpg","svg"])});return()=>{live=false}},[on])}
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const pref=()=>store("lang")||"fr";
// Online play: one record per game at games/<secret code> = {r: revision, s: encoded game}. The database rules refuse any write that is not revision + 1.
const DB=(globalThis.FIREBASE_URL||"").trim().replace(/\/+$/,"");
const api=code=>DB+"/games/"+code+".json";
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,"0")).join("");
function loadLive(){if(!DB)return null;const m=/^#g=([0-9a-f]{40})&s=([01])$/.exec(location.hash);if(m){const l={code:m[1],seat:+m[2]};store("crownsLive",JSON.stringify(l));history.replaceState(null,"",location.pathname+location.search);return l}
if(location.hash.length>1){store("crownsLive",null);return null}try{return JSON.parse(store("crownsLive"))}catch(e){return null}}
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
let saved;
function App(){const[live,setLive]=useState(loadLive),[synced,setSynced]=useState(false),[net,setNet]=useState("off"),wire=useRef(null),[art,setArt]=useState(()=>store("art")==="1");const[g,set]=useState(()=>{saved=load();return saved||fresh()}),[lang,setLang]=useState(pref),[sel,pick]=useState(null),[split,setSplit]=useState(null),[pop,setPop]=useState(()=>live?null:!saved?"new":fromLink&&saved.news?{ev:saved.log.slice(0,saved.news).reverse(),since:1}:null),[menu,setMenu]=useState(false),[debug,setDebug]=useState(false),[handed,setHand]=useState(false),[link,setLink]=useState(""),past=useRef([]);
const[f,setF]=useState({a:"",b:"",size:2,die:4,truce:3,max:3});LANG=lang;setMap(g.cfg.size);useArt(art);
const reset=()=>{pick(null);setSplit(null);setLink("")};
useEffect(()=>{try{localStorage.setItem("clash6",enc(g))}catch(e){}},[g]);
useEffect(()=>{store("lang",lang);document.documentElement.lang=lang},[lang]);
useEffect(()=>{if(!live)return;setSynced(false);setNet("off");wire.current=connect(live.code,(x,first)=>{past.current=[];setHand(false);reset();set(x);setSynced(true);setPop(p=>p==="invite"?p:x.news&&!x.acc&&(actor(x)===live.seat||x.win!==null)?{ev:x.log.slice(0,x.news).reverse(),since:1}:null)},setNet);return()=>wire.current.close()},[live&&live.code,live&&live.seat]);
const send=x=>{if(live&&wire.current)wire.current.push(x)};
const goLive=async seat=>{const code=newCode();setNet("off");try{const q=await put(code,1,g);if(!q.ok)throw q.status}catch(e){setNet(e===401||e===403?"deny":"off");return setPop({fail:e===401||e===403})}const l={code,seat};store("crownsLive",JSON.stringify(l));setLive(l);setPop("invite")};
const leave=()=>{store("crownsLive",null);setLive(null);setPop(null)};
useEffect(()=>{const fn=()=>{const l=loadLive();setLive(l);if(l)return;const x=load();if(x){set(x);past.current=[];setHand(false);setPop(x.news?{ev:x.log.slice(0,x.news).reverse(),since:1}:null);reset()}};addEventListener("hashchange",fn);return()=>removeEventListener("hashchange",fn)},[]);
const act=(fn,undo)=>{const n=structuredClone(g);fn(n);settle(n);const add=n.log.length-g.log.length,over=actor(n)!==actor(g)&&n.win===null,ev=n.log.slice(0,add).reverse();n.acc=(g.acc||0)+add;if(over){n.news=n.acc;n.acc=0}n.log=n.log.slice(0,30);past.current=!undo||(live&&over)?[]:over?[g]:[...past.current,g];if(over){setHand(true);pick(null)}set(n);send(n);setSplit(null);setLink("");if(ev.some(e=>e[0]!=="rec"))setPop({ev})};
const undo=()=>{const x=past.current.pop();set(x);send(x);setHand(false);reset()};
const share=()=>{const u=location.href.split("#")[0]+(live?"#g="+live.code+"&s="+(1-live.seat):"#"+enc(g));setLink(u);navigator.clipboard&&navigator.clipboard.writeText(u).catch(()=>{})};
const b=g.b,me=actor(g),name=g.n[me],hand=live?!synced||me!==live.seat:handed,who=live?live.seat:g.p,mineIds=g.w.map((x,i)=>i).filter(i=>g.w[i].o===who);
const cur=!b&&(g.w[sel]?sel:mineIds[0]),w=!b&&g.w[cur],mine=w&&w.o===g.p&&!hand&&g.win===null,P=mine&&!split?paths(g,cur):{};
const canStop=g.ph===1&&mayStop(g),canMove=movable(g).length>0,moved=mineIds.some(i=>g.w[i].m),band8=mineIds.find(i=>g.w[i].c.length===8),fights=g.ph===2&&!b?engs(g):[],fair=!w||w.c.length!==8||!split||(Object.values(split).reduce((x,n)=>x+n,0)===4&&(split.titan||0)+(split.angel||0)===1),truce=g.t<2*g.cfg.truce,round=Math.floor(g.t/2)+1;
const recs=b||hand?[]:mineIds.filter(i=>g.ph===3?g.w[i].m&&!g.w[i].r:g.ph===0&&g.w[i].due).flatMap(i=>recruits(g.w[i],LAND[g.w[i].h]).map(c=>[i,c]));
const calls=b||hand||g.ph<2?[]:mineIds.filter(i=>g.w[i].sm&&g.w[i].c.length<7).flatMap(i=>helpers(g,i).map(([k,c])=>[i,k,c]));
const step=g.ph;
const roll=()=>{const v=1+Math.floor(Math.random()*g.cfg.die);act(n=>{n.roll=v;if(n.ph===1)n.mul=1;n.ph=1;n.w.forEach(x=>delete x.due);n.log.unshift(["roll",name,v])});pick(mineIds.find(i=>Object.keys(paths({...g,roll:v,ph:1},i)).length)??mineIds[0])};
const end=()=>act(n=>{n.p=1-n.p;n.t++;n.roll=0;n.ph=0;delete n.tp;delete n.sumd;n.w.forEach(x=>{delete x.m;delete x.r;delete x.sm})},true);
function tap(j){if(split)return;const path=P[j];if(!path){const all=g.w.map((x,i)=>i).filter(i=>g.w[i].h===j);if(all.length)pick(all[(all.indexOf(cur)+1)%all.length]);return}
act(n=>{const a=n.w[cur];a.h=j;a.m=1;if(path.tp)n.tp=1;if(!movable(n).length)endMove(n)},true)}
const su=b&&b.u[sel],R=su&&!hand&&b.phase==="move"&&su.s===b.side?reach(b,su):[],TG=su&&!hand&&b.phase==="strike"?targets(g,su):[];
const ready=u=>!hand&&(b.phase==="move"?u.s===b.side&&reach(b,u).length:targets(g,u).length);
const doneMoving=()=>{if(callers(g).length)pick(null);const lost=b.first[b.side]?b.u.filter(u=>u.s===b.side&&!u.at).length:0;if(lost)setPop({lost});else{act(advance,true);pick(null)}};
const msg=b?(b.phase==="move"?tr("Touchez une créature entourée de pointillés, puis une case blanche.","Tap a creature with a dashed ring, then a white hex."):tr("Touchez votre créature en pointillés, puis un ennemi cerclé de rouge. Le chiffre est le minimum à obtenir.","Tap your dashed creature, then a red enemy. The number is the minimum to roll.")):
[band8>=0?tr("Séparez votre bande de départ en deux groupes de 4, avec un seigneur (titan ou ange) dans chacun.","Split your starting band into two groups of 4, with one lord (titan or angel) in each."):(recs.length?tr("Votre défense victorieuse peut recruter. ","Your victorious defenders may recruit. "):"")+tr("Scindez une bande si vous voulez, puis lancez le dé.","Split a warband if you wish, then roll the die.")+(truce?tr(" Trêve : aucune attaque pour l’instant."," Truce: no attacks yet."):""),
!canMove?tr("Aucun déplacement possible.","No legal move."):!canStop?tr("Touchez une case brillante. Vous devez déplacer au moins une bande, et séparer celles qui partagent une case.","Tap a glowing hex. You must move at least one warband, and separate any that share a hex."):tr("Déplacez une autre bande, ou terminez les déplacements.","Move another warband, or finish moving."),
tr("Choisissez le combat à livrer.","Choose which battle to fight."),recs.length?tr("Choisissez une recrue par bande déplacée, ou terminez le tour.","Pick one recruit per warband that moved, or end your turn."):tr("Terminez votre tour.","End your turn.")][step];
let status;
if(g.win!==null)status=[h("h2",{key:1},g.win===2?tr("Égalité !","Draw!"):"🏆 "+g.n[g.win]+tr(" gagne la partie !"," wins the game!")),btn(tr("Nouvelle partie","New game"),()=>setPop("new"),"big")];
else if(live&&hand)status=[h("h2",{key:1},synced?tr("En attente de ","Waiting for ")+name+"…":tr("Connexion…","Connecting…")),btn(tr("Copier le lien d’invitation","Copy invite link"),share),link&&h("textarea",{key:3,readOnly:true,rows:2,value:link,onFocus:e=>e.target.select()})];
else if(hand)status=[h("h2",{key:1},tr("C’est à "+name+" de jouer","It’s "+name+"’s move")),btn(tr("Copier le lien pour ","Copy link for ")+name,share,"big"),h("div",{key:2},past.current.length>0&&btn(tr("Annuler","Undo"),undo),btn(tr("Même appareil : continuer","Same device: continue"),()=>{setHand(false);past.current=[];setLink("")})),
link&&h("textarea",{key:3,readOnly:true,rows:2,value:link,onFocus:e=>e.target.select()}),link&&h("p",{key:4},location.protocol==="file:"?tr("Ce lien ne marche que sur cet ordinateur. Hébergez le jeu (GitHub Pages) pour l’envoyer.","This link only works on this computer. Host the game on GitHub Pages to send it."):tr("Lien copié. Collez-le dans un SMS.","Copied. Paste it into a text message."))];
else status=[h("h2",{key:1},b?"⚔ "+name+" : "+(b.phase==="move"?tr("déplacement","movement"):tr("attaque","strike")):tr("Au tour de "+name,name+"’s turn")),
!b&&h("ol",{key:2,className:"steps"},[tr("Dé","Roll"),tr("Bouger","Move"),tr("Combat","Fight"),tr("Recruter","Recruit")].map((s,i)=>h("li",{key:s,className:i===step?"now":""},s))),
h("p",{key:3},msg),!b&&step===0&&!(band8>=0)&&btn(tr("Lancer le dé","Roll die"),roll,"big"),!b&&g.roll>0&&h("div",{key:"r",className:"rolled"},tr("Votre dé : ","Your die: "),Die(g.roll,"d")),
band8>=0&&!split&&btn(tr("Scinder la bande","Split warband"),()=>{pick(band8);setSplit({angel:1,ogre:1,centaur:1,gargoyle:1})},"big"),band8>=0&&split&&w.c.length===8&&fair&&btn(tr("Confirmer la séparation","Confirm split"),()=>doSplit(),"big"),
recs.map(([i,c])=>h("button",{key:i+c,className:"big",onClick:()=>act(n=>{n.w[i].c.push(c);n.w[i].r=1;delete n.w[i].due;n.log.unshift(["rec",name,c])},true)},SYM[g.w[i].sym]+tr(" Recruter : "," Recruit: ")+nm(c))),
!b&&step===1&&g.t<2&&!g.mul&&!moved&&btn(tr("Relancer le dé (une fois)","Reroll (once)"),roll),
!b&&step===1&&canStop&&btn(tr("Fin des déplacements","Finish moving"),()=>act(endMove,true),"big"),
fights.map(i=>btn("⚔ "+SYM[g.w[i].sym]+" "+tr("Combattre : ","Fight: ")+nm(LAND[g.w[i].h]),()=>{act(n=>startBattle(n,i));pick(null)},"big")),
calls.map(([i,k,c])=>btn(SYM[g.w[i].sym]+tr(" Appeler : "," Summon: ")+nm(c)+" ("+SYM[g.w[k].sym]+")",()=>act(n=>{n.w[i].c.push(c);delete n.w[i].sm;takeFrom(n,k,c);n.w=n.w.filter(x=>x.c.length)},true))),
!b&&step===3&&btn(tr("Terminer le tour","End turn"),end,recs.length?"":"big"),
b&&b.phase==="move"&&btn(tr("Fin du déplacement","Done moving"),doneMoving,"big"),b&&canReinf(g).map(c=>btn(tr("Renfort : ","Reinforce: ")+nm(c),()=>act(n=>{n.b.u.push({n:c,s:1,at:null,dmg:0,rf:1});n.b.start[1]+=val(n,c,n.w[n.b.d].o);n.b.reinf=1;n.b.first[1]=1},true))),
callers(g).map(([k,c])=>btn(tr("Appeler : ","Summon: ")+nm(c)+" ("+SYM[g.w[k].sym]+")",()=>act(n=>{n.b.u.push({n:c,s:0,at:null,dmg:0,rf:1});n.b.start[0]+=val(n,c,n.p);n.b.sum=2;n.b.first[0]=1;takeFrom(n,k,c)},true))),
b&&canFlee(g)&&btn(tr("Fuir (l’ennemi gagne la moitié des points)","Flee (enemy scores half)"),()=>setPop({quit:"flee"})),b&&btn(tr("Abandonner ce combat","Concede this battle"),()=>setPop({quit:"yield"})),
b&&debug&&btn(tr("Résoudre automatiquement","Auto-resolve"),()=>act(auto)),past.current.length>0&&btn(tr("Annuler","Undo"),undo),btn("💡 "+tr("Indice","Hint"),()=>setPop("hint"))];
const W=78*(2*g.cfg.size+1),H=45*(3*g.cfg.size+2),lit=(a,z)=>Object.values(P).some(p=>p.some((v,k)=>v===a&&p[k+1]===z));
const map=!b&&h("svg",{viewBox:`${-W/2} ${-H/2} ${W} ${H}`},POS.map((p,j)=>{const[x,y]=xy(p,45),here=g.w.map((v,i)=>[v,i]).filter(v=>v[0].h===j);return h("g",{key:j,onClick:()=>tap(j)},h("polygon",{points:hex(x,y,43),fill:T[LAND[j]][0],className:P[j]?"go":""}),ART[LAND[j]]&&h("image",{href:ART[LAND[j]],x:x-22,y:y-12,width:44,height:44}),h("text",{x,y:y-5,className:"land"},nm(LAND[j])),
here.map(([v,i],k)=>{const cx=x-(here.length-1)*14+k*28,cy=y+14;return h("g",{key:i},h("circle",{cx,cy,r:13,fill:COL[v.o],stroke:i===cur?"#fff":"#0b2030",strokeWidth:3}),h("text",{x:cx,y:cy+6,className:"sym"},SYM[v.sym]),h("circle",{cx:cx+12,cy:cy-9,r:7,fill:"#0b2030"}),h("text",{x:cx+12,y:cy-5,className:"num"},v.c.length))}))}),
E.map(([a,z,t],i)=>{const[x,y]=xy(POS[a],45),[X,Y]=xy(POS[z],45);return h("g",{key:i,transform:`translate(${x+(X-x)*.37},${y+(Y-y)*.37}) rotate(${Math.atan2(Y-y,X-x)*180/Math.PI}) scale(.75)`,style:{pointerEvents:"none"}},lit(a,z)&&h("circle",{r:13,fill:"#fff200"}),glyph(t))}));
const field=b&&h("svg",{viewBox:"-190 -165 380 330"},FIELD.map(p=>{const[x,y]=xy(p,30),u=b.u.find(v=>v.at&&hd(v.at,p)===0),ok=R.some(q=>hd(q,p)===0),tg=u&&TG.includes(u),i=b.u.indexOf(u);
return h("g",{key:p+"",onClick:()=>{if(ok)act(n=>{n.b.u[sel].at=p;n.b.u[sel].moved=1},true);else if(tg){act(n=>strike(n,n.b.u[sel],n.b.u[i]));pick(null)}else if(u)pick(i)}},h("polygon",{points:hex(x,y,29),fill:ok?"#fff":T[LAND[g.w[b.d].h]][0],className:tg?"tg":""}),
u&&h("circle",{cx:x,cy:y,r:22,fill:COL[g.w[u.s?b.d:b.a].o],stroke:i===sel?"#fff200":"#0b2030",strokeWidth:i===sel?5:3,strokeDasharray:ready(u)?"5 3":null}),u&&(ART[u.n]?h("image",{href:ART[u.n],x:x-14,y:y-19,width:28,height:28}):h("text",{x,y,className:"unit"},nm(u.n))),u&&h("text",{x,y:y+15,className:"unit"},"♥"+Math.max(0,pow(g,u)-u.dmg)),
tg&&h("g",null,h("rect",{x:x-13,y:y-34,width:26,height:16,rx:4,fill:"#c1121f"}),h("text",{x,y:y-22,className:"need"},num(su,u,far(su,hd(su.at,u.at)))+"+")))}));
const info=b&&h("div",null,su&&h("p",{className:"info"},h("b",null,nm(su.n))," · "+tr("dés ","dice ")+pow(g,su)+" · "+tr("mouvement ","move ")+C[su.n][1]+(traits(su.n)?" · "+traits(su.n):"")),
b.phase==="move"&&b.u.some(u=>!u.at&&u.s===b.side)&&h("div",null,h("h3",null,tr("En attente d’entrer (les plus rapides d’abord)","Waiting to enter (fastest first)")),h("div",{className:"cards"},b.u.map((u,i)=>!u.at&&u.s===b.side&&h(Card,{key:i+u.n,n:u.n,qty:1,sel:i===sel,power:pow(g,u),click:()=>pick(i)})))),
[0,1].map(s=>{const o=g.w[s?b.d:b.a].o;return h("div",{key:s,className:"chips",style:{borderColor:COL[o]}},h("b",null,g.n[o]+" ("+(s?tr("défense","defender"):tr("attaque","attacker"))+") "),b.u.map((u,i)=>u.s===s&&h("span",{key:i,onClick:()=>pick(i)},nm(u.n)+" ♥"+Math.max(0,pow(g,u)-u.dmg)+"/"+pow(g,u))))}));
const ups=w?lands.flatMap(k=>{const[,c,need]=T[k];return need.map((_,i)=>({k,need:need[i],to:c[i+1],from:c[i],have:w.c.filter(x=>x===c[i]).length})).filter(u=>u.have)}).sort((p,q)=>q.have/q.need-p.have/p.need):[];
const upList=ups.map(u=>h("div",{key:u.k+u.to,className:"up"+(u.have>=u.need?" ok":""),style:{borderColor:T[u.k][0]}},dot(u.k),u.have>=u.need?tr("Prêt ! Allez en ","Ready! Move to ")+nm(u.k)+" : "+nm(u.to):u.have+"/"+u.need+" "+nm(u.from)+" → "+nm(u.to)+" ("+nm(u.k)+")"));
const whole=w&&w.c.length===8,canSplit=mine&&g.ph===0&&(whole||(g.t>=2&&w.c.length>=4&&mineIds.length<g.cfg.max)),out=split?Object.values(split).reduce((s,n)=>s+n,0):0;
const doSplit=()=>act(n=>{const a=n.w[cur],left={...split},go=[],stay=[];a.c.forEach(c=>left[c]>0?(left[c]--,go.push(c)):stay.push(c));a.c=stay;n.w.push({o:a.o,h:a.h,sym:SYM.map((x,k)=>(a.sym+1+k)%10).find(k=>!n.w.some(x=>x.sym===k))??n.w.length%10,c:go})},true);
const seen=w&&(w.o===who||debug);
const band=w&&(!hand||live)&&!seen?h("section",null,h("p",null,SYM[w.sym]+" "+g.n[w.o]+" : "+w.c.length+tr(" créatures, contenu secret."," creatures, contents hidden.")),btn(tr("Voir mes bandes","Show my warbands"),()=>pick(mineIds[0]))):w&&(!hand||live)&&h("section",null,h("div",null,mineIds.map(i=>h("button",{key:i,className:i===cur?"tab on":"tab",onClick:()=>{pick(i);setSplit(null)}},SYM[g.w[i].sym]+tr(" Bande "," Warband ")+"("+g.w[i].c.length+")"))),
h("div",{className:"cards"},tally(w.c).map(([c,q])=>h(Card,{key:c,n:c,power:c==="titan"?6+Math.floor(g.s[w.o]/100):0,qty:split&&split[c]?(q-split[c])+" | "+split[c]:q,sel:split&&split[c],click:()=>split&&setSplit({...split,[c]:((split[c]||0)+1)%(q+1)})}))),
h("p",{className:"hint"},tr("En bas à gauche : dés d’attaque et points de vie. À droite : mouvement et habileté.","Bottom left: attack dice and health. Bottom right: movement and skill.")),
canSplit&&!split&&btn(tr("Scinder la bande","Split warband"),()=>setSplit(whole?{angel:1,ogre:1,centaur:1,gargoyle:1}:{}),whole?"big":""),split&&h("div",null,h("p",null,tr("Touchez les cartes à envoyer dans la nouvelle bande (2 minimum de chaque côté).","Tap cards to move to a new warband (at least 2 on each side).")),out>=2&&w.c.length-out>=2&&fair&&btn(tr("Confirmer","Confirm split"),doSplit,"big"),btn(tr("Abandonner","Cancel"),()=>setSplit(null))),
h("h3",null,tr("Évolutions","Upgrades")),upList);
const legend=!b&&h("aside",null,h("h3",null,tr("Déplacement","Moving")),h("ul",null,[["triple",tr("Triple flèche : à suivre si vous êtes en chemin","Triple arrow: must follow if already moving")],["arrow",tr("Flèche : au départ ou en chemin","Arrow: start or continue here")],["arch",tr("Arche : au départ seulement","Arch: only as your first step")],["block",tr("Bloc : sortie obligatoire si vous partez de cette case","Block: must exit this way if you start here")]].map(([t,s])=>h("li",{key:t},h("svg",{viewBox:"-12 -12 24 24",className:"ic"},glyph(t)),s))),h("p",{className:"hint"},tr("Avancez exactement du nombre du dé, sans demi-tour. Au maximum du dé, une bande avec un seigneur peut se téléporter depuis une tour. À 400 points, le titan peut aussi se téléporter sur un ennemi.","Move exactly your roll, no turning back. On the highest roll, a warband with a lord can teleport from a tower. At 400 points your titan can also teleport onto an enemy.")),
h("h3",null,tr("Recrutement","Recruiting")),h("ul",null,h("li",null,dot("tower"),h("b",null,nm("tower"))," : "+BASE.map(nm).join(", "),h("div",null,tr("3 identiques → gardien","3 identical → guardian")),h("div",null,tr("titan → sorcier","titan → warlock"))),lands.map(k=>{const[,c,n]=T[k];return h("li",{key:k},dot(k),h("b",null,nm(k)),n.map((q,i)=>h("div",{key:i},q+"× "+nm(c[i])+" → "+nm(c[i+1]))))})));
const hint=()=>h("div",null,h("h2",null,"💡 "+tr("Indice","Hint")),h("p",null,msg),b?h("p",null,b.phase==="move"?tr("Une créature au contact d’un ennemi ne peut plus bouger. Les volantes passent par-dessus les autres. Au premier tour, faites entrer les plus rapides d’abord : celles qui restent dehors sont perdues.","A creature touching an enemy cannot move. Flyers pass over others. On your first move, bring in the fastest first: any left outside are lost."):tr("Chaque dé égal ou supérieur au chiffre touche. À habileté égale il faut 4+ ; chaque point d’avance baisse le chiffre de 1 (entre 2 et 6). Les tireurs non engagés lancent la moitié de leurs dés.","Each die at or above the number hits. Equal skill needs 4+; each point of advantage lowers it by 1 (between 2 and 6). Unengaged shooters roll half their dice.")):
h("div",null,Object.keys(P).length>0&&h("div",null,h("h3",null,tr("Où aller","Where to go")),Object.keys(P).map(j=>h("div",{key:j},dot(LAND[j]),nm(LAND[j])+" : "+(g.w.some(x=>x.h===+j&&x.o!==g.p)?tr("combat !","battle!"):recruits(w,LAND[j]).map(nm).join(", ")||tr("aucune recrue","no recruit"))))),h("h3",null,tr("Évolutions","Upgrades")),upList,truce&&h("p",{className:"hint"},tr("Trêve : vous survolez l’ennemi, et vous vous arrêtez juste avant si votre déplacement finit sur lui.","Truce: you pass over the enemy, and stop just before if your move ends on them."))));
const opt=(k,label,o)=>h("label",null,label,h("select",{value:f[k],onChange:e=>setF({...f,[k]:+e.target.value})},o.map(([v,t])=>h("option",{key:v,value:v},t))));
const modal=()=>pop==="new"?h("div",null,h("h2",null,tr("Nouvelle partie","New game")),["a","b"].map((k,i)=>h("label",{key:k},tr("Joueur ","Player ")+(i+1),h("input",{value:f[k],maxLength:14,placeholder:live?g.n[i]:tr("Prénom","Name"),onChange:e=>setF({...f,[k]:e.target.value})}))),
opt("size",tr("Carte","Map"),[[2,tr("Petite (19 cases)","Small (19)")],[3,tr("Grande (37 cases)","Large (37)")]]),opt("die",tr("Dé","Die"),[[4,tr("d4 (calme)","d4 (calmer)")],[6,tr("d6 (rapide)","d6 (faster)")]]),opt("truce",tr("Tours de trêve","Truce turns"),[0,1,2,3,4,5].map(v=>[v,v])),opt("max",tr("Bandes maximum","Max warbands"),[[2,2],[3,3],[4,4],[6,6],[12,"12 (Titan)"]]),
h("p",{className:"hint"},tr("Couleurs, départs et premier joueur sont tirés au sort.","Colors, corners and first player are random.")),btn(tr("Commencer","Start game"),()=>{const{a,b,...cfg}=f;const x=fresh(cfg,[a.trim()||(live?g.n[0]:tr("Joueur 1","Player 1")),b.trim()||(live?g.n[1]:tr("Joueur 2","Player 2"))],!!live);set(x);send(x);past.current=[];setHand(false);setPop(null);reset()},"big")):
pop==="guide"?h("table",null,h("tbody",null,h("tr",null,[tr("Créature","Creature"),tr("Dés / vie","Dice / health"),tr("Mouv. / habileté","Move / skill"),tr("Type","Type"),tr("Recrutement","Recruited on")].map(x=>h("th",{key:x},x))),Object.keys(C).map(n=>h("tr",{key:n},h("td",null,nm(n)),h("td",null,C[n][0]),h("td",null,C[n][1]),h("td",null,traits(n)),h("td",null,where(n).map(([k,t])=>h("div",{key:k},dot(k),nm(k)+", "+t)),n==="angel"?tr("tous les 100 points","every 100 points"):n==="archangel"&&tr("tous les 500 points","every 500 points")))))):
pop==="hint"?hint():pop==="live"?h("div",null,h("h2",null,tr("Jouer en ligne","Play online")),h("p",null,tr("Qui joue sur cet appareil ?","Who plays on this device?")),[0,1].map(i=>btn(g.n[i],()=>goLive(i),"big"))):
pop==="invite"?h("div",null,h("h2",null,tr("Partie en ligne","Online game")),h("p",null,tr("Envoyez ce lien une seule fois à l’autre joueur. Ensuite, tout se met à jour tout seul. Gardez-le privé : il donne accès à la partie.","Send this link once to the other player. After that everything updates by itself. Keep it private: it gives access to the game.")),btn(tr("Copier le lien","Copy link"),share,"big"),link&&h("textarea",{readOnly:true,rows:3,value:link,onFocus:e=>e.target.select()})):
"fail"in pop?h("p",null,pop.fail?tr("La base de données a refusé la partie. Vérifiez ses règles.","The database refused the game. Check its rules."):tr("Connexion impossible à la base de données.","Could not reach the database.")):
pop.quit?h("div",null,h("p",null,pop.quit==="flee"?tr("Toute votre bande est éliminée et l’ennemi gagne la moitié de sa valeur.","Your whole warband is eliminated and the enemy scores half its value."):tr("Toute votre bande est éliminée et l’ennemi gagne tous ses points. Si votre titan est là, vous perdez la partie.","Your whole warband is eliminated and the enemy scores all its points. If your titan is there, you lose the game.")),btn(tr("Confirmer","Confirm"),()=>{const q=pop.quit;setPop(null);act(n=>finish(n,q==="flee"?1:me===n.w[n.b.d].o?1:0,q));pick(null)},"big")):pop.lost?h("div",null,h("p",null,tr("Créatures pas encore entrées : ","Creatures not yet on the field: ")+pop.lost+tr(". Elles seront perdues."," . They will be lost.")),btn(tr("Finir quand même","Finish anyway"),()=>{setPop(null);act(advance,true);pick(null)},"big")):
h("div",null,h("h2",null,pop.since?tr("Depuis votre dernier tour","Since your last turn"):tr("Résultat","Result")),pop.ev.map(Ev));
return h("div",null,h("header",null,btn("☰",()=>setMenu(!menu),"burger"),h("h1",null,"Clash of Crowns"),[0,1].map(o=>h("span",{key:o,className:"pill",style:{borderColor:COL[o]}},g.n[o]+" "+g.s[o]))),
menu&&h("div",{className:"veil left",onClick:()=>setMenu(false)},h("nav",null,btn(tr("Nouvelle partie","New game"),()=>setPop("new")),btn(tr("Guide des créatures","Creature guide"),()=>setPop("guide")),DB&&!live&&btn(tr("Jouer en ligne","Play online"),()=>setPop("live")),live&&btn(tr("Inviter l’autre joueur","Invite the other player"),()=>setPop("invite")),live&&btn(tr("Quitter le mode en ligne","Leave online mode"),leave),!live&&btn(tr("Copier le lien de la partie","Copy game link"),share),btn(tr("Images : ","Pictures: ")+(art?"ON":"OFF"),()=>{store("art",art?"0":"1");setArt(!art)}),btn(lang==="fr"?"English":"Français",()=>setLang(lang==="fr"?"en":"fr")),btn(tr("Mode debug : ","Debug mode: ")+(debug?"ON":"OFF"),()=>setDebug(!debug)),link&&h("p",null,tr("Lien copié.","Link copied.")))),
live&&h("div",{className:"net "+net},({ok:tr("● En ligne","● Online"),off:tr("○ Connexion à la base… vos coups seront envoyés dès le retour du réseau.","○ Connecting… your moves will be sent once the network is back."),deny:tr("✕ La base de données refuse l’accès. Vérifiez ses règles.","✕ The database refuses access. Check its rules."),gone:tr("✕ Partie introuvable.","✕ Game not found.")})[net]),
h("div",{className:"app"+(b?" solo":"")},h("main",null,h("div",{className:"round"},tr("Manche ","Round ")+round+(b?" · ⚔ "+tr("Combat en ","Battle in the ")+nm(LAND[g.w[b.d].h])+" · "+tr("tour de combat ","battle round ")+b.round+"/7":truce?" · "+tr("Trêve","Truce"):"")),
h("div",{className:"status",style:{borderColor:COL[me]}},status),h("div",{className:"board"},b?field:map),info,band,
debug&&h("section",null,g.w.map((x,i)=>h("p",{key:i,style:{color:COL[x.o]}},SYM[x.sym]+" "+g.n[x.o]+", "+nm(LAND[x.h])+" : "+tally(x.c).map(([c,q])=>q+" "+nm(c)).join(", ")))),
h("section",null,h("h3",null,tr("Derniers événements","Recent events")),g.log.slice(0,4).map(Ev))),legend),
pop&&h("div",{className:"veil",onClick:()=>setPop(null)},h("div",{className:"pop",onClick:e=>e.stopPropagation()},modal(),btn(pop==="new"?tr("Fermer","Close"):"OK",()=>setPop(null)))))}
if(typeof document!=="undefined")ReactDOM.createRoot(document.getElementById("root")).render(h(App));
