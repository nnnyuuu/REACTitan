// Screens: home, game (map or battle) and the sheets that slide over them.
const tally=l=>Object.entries(l.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{}));
const wide=()=>!globalThis.matchMedia||matchMedia("(min-width:900px)").matches;
const Btn=(label,onClick,cls,icon)=>h("button",{key:label,className:"btn "+(cls||""),onClick},icon&&(typeof icon==="string"?Icon(icon):icon),h("span",null,label));
// secondary actions: an icon with a short name under it on phones and a tooltip elsewhere, so that the bottom row always stays on one line
const Tool=(label,onClick,icon,short)=>h("button",{key:label,className:"btn tool",title:label,"aria-label":label,onClick},Icon(icon),h("small",{"aria-hidden":true},short||label));
const Switch=(label,on,flip)=>h("div",{className:"field-row",key:label},h("span",null,label),h("button",{className:"switch",role:"switch","aria-checked":!!on,"aria-label":label,onClick:flip},h("i")));
const Seg=(label,value,set,options)=>h("div",{className:"field-row",key:label},h("span",null,label),h("div",{className:"seg",role:"group","aria-label":label},options.map(([v,t])=>h("button",{key:v,className:v===value?"on":"","aria-pressed":v===value,onClick:()=>set(v)},t))));

const Slide=(label,value,set,min,max,step,text)=>h("label",{key:label,className:"field-row"},h("span",null,label),h("span",{className:"slide"},h("input",{type:"range",min,max,step,value,"aria-valuetext":text,onChange:e=>set(+e.target.value)}),h("output",null,text)));
// a volume, from silence on the left to full on the right
function Volume({label,kind}){
  const[v,setV]=useState(Sound.level(kind));
  return Slide(label,v,n=>{setV(n);Sound.set(kind,n)},0,100,5,v?v+" %":tr("Coupé","Off"));
}
// which music plays, for the whole game
function Track(){
  const[v,setV]=useState(Sound.track());
  return Seg(tr("Trame sonore","Soundtrack"),v,n=>{setV(n);Sound.choose(n)},[[1,tr("Ville","City")],[2,tr("Combat","Battle")]]);
}
// games with a bot: seconds each action stays on the screen, 0 for "until a tap", at the far right
const Pace=(v,set)=>Slide(tr("Temps entre les actions","Time between actions"),v||10.5,n=>set(n>10?0:n),.5,10.5,.5,v?(""+v).replace(".",tr(",","."))+" s":tr("Au clic","On tap"));

// the profile: a name and a favorite color. Asked once, before anything else (Door), then changed from the page of the player
function ProfileForm({go,label}){
  const[name,setName]=useState(myName()),[color,setColor]=useState(myColor()),[bad,setBad]=useState(false);
  return h("form",{className:"profile-form",onSubmit:e=>{e.preventDefault();if(!name.trim())return setBad(true);store("titan2Name",name.trim());store("titan2Color",""+color);go()}},
    h("label",{className:"field-row"},h("span",null,tr("Votre nom","Your name")),h("input",{value:name,maxLength:12,autoComplete:"off","aria-invalid":bad&&!name.trim(),onChange:e=>setName(e.target.value)})),
    h("div",{className:"field-row"},h("span",null,tr("Votre couleur","Your color")),h("div",{className:"swatches",role:"group","aria-label":tr("Votre couleur","Your color")},PALETTE.map(([c],k)=>h("button",{key:k,type:"button",className:"swatch"+(k===color?" on":""),style:{backgroundColor:c},"aria-pressed":k===color,"aria-label":colorName(k),title:colorName(k),onClick:()=>setColor(k)})))),
    bad&&!name.trim()&&h("p",{className:"bad",role:"alert"},tr("Entrez votre nom.","Enter your name.")),
    Btn(label,undefined,"main"));
}
function Door(){
  const[in_,setIn]=useState(!!myName()),[lang,setLang]=useState(()=>store("lang")||"fr");LANG=lang;
  if(in_)return h(App);
  return h("div",{className:"home"},h("div",{className:"brand"},h("div",{className:"crest"},h("img",{src:"art/titan.svg",alt:""})),h("h1",null,"REACTitan"),h("p",null,tr("Menez vos compagnies. Faites tomber le titan adverse.","Lead your warbands. Bring down the enemy titan."))),
    h("div",{className:"choices"},h(ProfileForm,{go:()=>setIn(true),label:tr("Entrer","Enter")}),h("p",{className:"soft"},tr("C’est votre profil, sans mot de passe. Le même nom sur un autre appareil retrouve vos résultats.","This is your profile, without a password. The same name on another device finds your results."))),
    h("div",{className:"langs"},[["fr","Français"],["en","English"]].map(([k,t])=>h("button",{key:k,className:k===lang?"on":"","aria-pressed":k===lang,onClick:()=>{store("lang",k);setLang(k)}},t))));
}

// ---- what happened
const Hits=(rolls,need)=>h("span",{className:"dice"},[...rolls].map((v,i)=>Face(+v,(+v>=need?"ok":"miss")+" pop",i)));
const real=e=>e[0]!=="turn"&&e[0]!=="quick";// "quick": only in games saved by an older version
// the log, newest first, cut into rounds (one turn of each player)
function rounds(g){let t=g.t;const out=[];g.log.forEach(e=>{if(!real(e))return t--;const n=Math.floor(t/2)+1,last=out[out.length-1];if(last&&last.n===n)last.l.push(e);else out.push({n,l:[e]})});return out}
// two letters for a player: the first two of the name, or one of each word ("Bot 1" and "Bot 2" must differ)
const initials=n=>{const w=n.trim().split(/\s+/);return(w.length>1?w[0][0]+w[w.length-1][0]:n.trim().slice(0,2)).toUpperCase()};
// a player's name in their color
const Who=(name,o)=>h("b",{key:"who"+o,className:"who",style:{color:COL[o]}},name);
// where each event keeps its player and the emblem of its warband
const OWNER={start:2,step:3,roll:3,rec:4,move:5,split:5,sum:3,hit:8,win:5},SIGNED={step:4,rec:5,move:6,split:6,sum:4,hit:9,win:6};
function Happened({e,brief}){
  const[k,a,b,c,d,r,hits,dead]=e;
  const sym=e[SIGNED[k]],mark=sym!==undefined&&Emblem({o:e[OWNER[k]],sym},"m");
  const line=(icon,...x)=>h("div",{className:"event"},mark,icon&&Icon(icon),h("div",null,...x));
  if(!real(e))return null;
  if(k==="start")return line("lord",Who(a,b),tr(" commence."," goes first."));
  if(k==="roll")return h("div",{className:"event"},h(Die,{value:b}),h("div",null,Who(a,c),tr(" lance le dé : "," rolls: "),h("b",null,b)));
  if(k==="rec")return h("div",{className:"event"},mark,h("span",{className:"mini"},Pic(b)),h("div",null,Who(a,d),tr(" recrute : "," recruits: "),h("b",null,nm(b))));
  if(k==="move")return line("foot",Who(a,r),(d?tr(" se téléporte : "," teleports: "):tr(" avance : "," moves: ")),h("b",null,nm(b)+" → "+nm(c)));
  if(k==="step"){// each creature is one piece, never cut: picture and name, or the picture alone from four kinds
    const l=tally(b),say=([n,x])=>nm(n)+(x>1?" × "+x:"");
    return h("div",{className:"event moved",role:"group","aria-label":a+tr(" bouge : "," moves: ")+l.map(say).join(", ")},mark,Icon("foot"),Who(a,c),l.map(([n,x])=>h("span",{key:n,className:"chip-of"+(l.length>3&&x<2?" alone":""),title:say([n,x])},h("span",{className:"mini"},Pic(n)),l.length<4&&nm(n),x>1&&h("em",null,"× "+x))));
  }
  if(k==="split")return line("split",Who(a,r),tr(" scinde une compagnie : "," splits a warband: "),h("b",null,c+" + "+d),hits!==undefined&&dead!==undefined&&Emblem({o:r,sym:dead},"new"));
  if(k==="sum")return line("lord",Who(a,c),tr(" appelle : "," summons: ")+nm(b));
  if(k==="cold")return line("skull",tr("Le froid blesse : ","The cold hurts: ")+a.map(nm).join(", "));
  if(k==="battle")return h("div",{className:"event"},b&&Emblem({o:b[0],sym:b[1]},"a"),Icon("fight"),c&&Emblem({o:c[0],sym:c[1]},"d"),h("div",null,tr("Combat ! Terrain : ","Battle! Land: ")+nm(a)));
  if(k==="draw")return line("skull",tr("Les deux compagnies sont détruites.","Both warbands are destroyed."));
  if(k==="win")return line("lord",Who(a,r),h("b",null,tr(" gagne le combat : +"," wins the battle: +")+b+" points."),({time:tr(" L’attaquant n’a plus de temps."," The attacker ran out of time."),flee:tr(" Le défenseur a fui."," The defender fled."),yield:tr(" L’adversaire a abandonné ce combat."," The opponent conceded this battle.")})[c]||"",d?tr(" Ange gagné : "," Angels gained: ")+d+".":"");
  if(brief)return line("fight",Who(a,e[8])," · "+nm(b)+" → "+nm(c)+" : "+hits+tr(hits>1?"\u00a0coups":"\u00a0coup",hits===1?"\u00a0hit":"\u00a0hits")+(dead.length?tr(", hors combat\u00a0: ",", slain: ")+dead.map(nm).join(", "):""));
  const rest=e[11]&&!dead.includes(c)?" · "+nm(c)+tr(" : vie ",": health ")+e[10]+"/"+e[11]:"";
  return h("div",{className:"event hit"},mark,h("span",{className:"mini"},Pic(b)),h("div",null,h("div",null,h("b",null,nm(b))," → "+nm(c)+" · "+tr("il faut ","needs ")+d+"+"),Hits(r,d),h("div",null,h("b",null,hits+tr(hits>1?"\u00a0coups réussis":"\u00a0coup réussi",hits===1?"\u00a0hit":"\u00a0hits")),rest,dead.length?" · "+tr("hors combat\u00a0: ","slain: ")+dead.map(nm).join(", "):"")));
}

// one line of any list of actions, always full width and read from left to right: the color tells who
const Said=({e,seat,brief})=>{const o=e[OWNER[e[0]]];return h("div",{className:"said"+(o===seat?" mine":o===1-seat?" theirs":""),style:{"--who":COL[o]}},h(Happened,{e,brief}))};

// ---- scenes: what happens is shown one thing at a time (a roll of the dice, an action of the other side), each with the board as it was then.
// They play in the bottom panel, so that the map or the board stays in sight. pop: the few that come in a window over the game
const FIGHT=["hit","step"];
let sceneNo=0;
// the other side starts a battle: l is what it did on the map before
const battleScene=(from,to,l)=>({id:++sceneNo,k:"battle",pop:1,g:from,a:to.w[to.b.a],d:to.w[to.b.d],l:l.filter(e=>["move","split","rec","sum","win","draw"].includes(e[0])).slice(-6)});
// a battle is over: who won, the points and the angels they bring
const resultScene=(g,l,seat,pop)=>{const e=l.find(x=>x[0]==="win"),w=e&&e[5];return{id:++sceneNo,k:"told",pop,g,l,o:w,won:l.filter(x=>x[0]==="win"&&x[4]>0),title:!e?tr("Égalité","Draw"):seat<0?tr("Fin du combat","End of the battle"):w===seat?tr("Combat gagné !","Battle won!"):tr("Combat perdu","Battle lost")}};
// seconds a scene stays once it has told its story: the player has nothing to do and sees the list again at the start of their turn
// pace: the same time for every action, chosen for the games with a bot
const stay=(s,pause,pace)=>s.pop?pause:pace!==undefined?pace:Math.min(pause||9,s.k==="hit"?3.5:s.k==="told"&&s.l[0][0]==="step"?1.4:2.5);
// a bot moves one creature in a battle, or a reinforcement joins it (help): g is the board right after, u the creature, from the hex it left
const walkScene=(g,u,from,help)=>({id:++sceneNo,k:"walk",g,u,from,help,w:g.w[g.b.u[u].s?g.b.d:g.b.a]});
// where it happens on the map: the land of the warband that acts
// whose scene it is: the color of the band on the left of the panel
const ownerOf=s=>s.k==="hit"?s.e[8]:s.k==="roll"?s.e[3]:s.k==="walk"?s.w.o:s.k==="battle"?s.a.o:s.o;
const spotOf=(g,s)=>{const e=s&&s.k==="told"&&s.l[0],w=e&&SIGNED[e[0]]&&g.w.find(w=>w.o===e[OWNER[e[0]]]&&w.sym===e[SIGNED[e[0]]]);return w?{at:w.h,o:w.o}:null};
// deeds: also one scene for each other action (those of the other side)
const DEED={move:()=>tr("Déplacement","Move"),step:()=>tr("Déplacement","Move"),split:()=>tr("Compagnie scindée","Warband split"),rec:()=>tr("Recrutement","Recruiting"),sum:()=>tr("Ange appelé","Angel summoned")};
function diceScenes(from,to,ev,deeds){
  let was=from;
  return ev.filter(e=>e[0]==="hit"||e[0]==="roll"||(deeds&&DEED[e[0]])).map(e=>{
    if(DEED[e[0]])return{id:++sceneNo,k:"told",g:to,l:[e],o:e[OWNER[e[0]]],title:DEED[e[0]]()};
    const q=e[12],before=was;let g=to;
    if(from.b&&q&&q[2].length===from.b.u.length){g=clone(from);g.b.u.forEach((u,i)=>u.dmg=q[2][i]);if(g.b.u[q[0]])g.b.u[q[0]].done=1}
    was=g;
    if(e[0]==="roll")return{id:++sceneNo,k:"roll",g:before,after:g,e};
    // the board shows the wounds only once the dice are rolled (after)
    return{id:++sceneNo,k:"hit",g:before,after:g,e,back:!!from.b&&g.w[from.b.side?from.b.d:from.b.a].o!==e[8]};
  });
}
// seat -1: a game between two bots, nobody taps anything. The player taps the dice to roll their own (on the map a first window asks for it: s.ask, then the roll starts at once); those of the other side roll by themselves after a short pause; then the window closes with OK, or by itself after `pause` seconds (0: never)
const Blank=i=>h("svg",{key:i,viewBox:"0 0 30 30",className:"die","aria-hidden":true},h("rect",{x:1,y:1,width:28,height:28,rx:6}),h("text",{x:15,y:21.5,textAnchor:"middle"},"?"));
// auto: seconds before the dice of the player roll by themselves; later: other choices, under the button; tool: an icon next to it
// lead: milliseconds before the other side rolls; flat: in the bottom panel; hold: another window is open, nothing happens by itself; skip: a tap on the map moves on once the result is there
function Scene({s,seat,ok,pause,auto,lead,reveal,later,tool,note,flat,hold,skip}){
  const g=s.g,b=g.b,hit=s.k==="hit",die=s.k==="roll",own=(hit||die)&&s.e[hit?8:3]===seat,btn=useRef(null),[phase,setPhase]=useState(hit?0:die?own&&!s.ask?1:0:2),[,spin]=useState(0),[away,setAway]=useState(()=>typeof document!=="undefined"&&!!document.hidden),run=useRef(null);// 0 to roll, 1 rolling, 2 result
  if(skip)skip.current=()=>phase===2&&ok();
  const secs=away||hold?0:phase===0?own?auto||0:0:phase===2?pause||0:0;// nothing happens by itself while the page is hidden
  useEffect(()=>{btn.current&&btn.current.focus({preventScroll:true});const f=()=>setAway(!!document.hidden);document.addEventListener("visibilitychange",f);return()=>document.removeEventListener("visibilitychange",f)},[]);
  useEffect(()=>{
    if(phase===0&&!own){const t=setTimeout(()=>setPhase(1),lead||1100);return()=>clearTimeout(t)}
    if(phase===1){const i=setInterval(()=>spin(x=>x+1),90),t=setTimeout(()=>{reveal();setPhase(2)},hit?1500:1000);return()=>{clearInterval(i);clearTimeout(t)}}
    if(secs){const t=setTimeout(()=>run.current(),secs*1000);return()=>clearTimeout(t)}
  },[phase,secs]);
  // what is heard: a scene without a number is only a question to the player
  useEffect(()=>{
    if(!s.id)return;
    if(phase===1)return Sound.roll(hit?s.e[5].length:1,hit);
    if(phase<2||die)return;
    if(s.k==="walk")return Sound.play("hop");
    if(hit){const q=s.e[12],u=q&&b&&b.u,x=u&&u[q[0]],y=u&&u[q[1]];return Sound.blows(s.e[2],!!(x&&y&&x.at&&y.at)&&hd(x.at,y.at)>1,s.e[6],s.e[7].length>0)}
    if(s.k==="battle")return Sound.play("battle");
    if(s.won)return Sound.end(s.o!==undefined&&(seat<0||s.o===seat),false,s.won.length>0);
    Sound.deed(s.l[0]);
  },[phase]);
  const go=()=>phase===0?s.ask?ok():setPhase(1):phase===2?ok():undefined;run.current=go;
  const press=h("button",{className:"btn main",ref:btn,"aria-disabled":phase===1||(phase===0&&!own),onClick:go},s.k==="do"?[s.icon&&h(React.Fragment,{key:"i"},Icon(s.icon)),h("span",{key:"t"},s.btn)]:s.k==="battle"?[Icon("fight"),h("span",{key:"t"},tr("Au combat !","To battle!"))]:phase===2||!own||(die&&!s.ask)?"OK":die?tr("Lancer le dé","Roll the die"):tr("Lancer les dés","Roll the dice"));
  const timer=secs>0&&h("i",{key:"timer"+phase,className:"timer",style:{animationDuration:secs+"s"}}),more=(later||[]).map(([t,f])=>Btn(t,f,"quiet")),free=phase===2&&!["battle","do"].includes(s.k);
  // what the other side did is not repeated here: one tap away, in the latest actions
  const did=s.did&&!s.extra&&h("button",{key:"did",className:"btn before",onClick:s.did},Icon("log"),h("span",null,tr("Voir ce qu’a fait ","See what ")+g.n[1-seat]+tr(""," did")));
  const box=(o,label,...x)=>flat?h("div",{className:"scene box "+s.k,role:"group","aria-label":label,"aria-live":"polite",style:{"--who":COL[o]}},h("div",{className:"body",onClick:free?ok:undefined},...x,did),h("div",{className:"row"},press,tool&&Tool(...tool),more),timer)
    :h("div",{className:"veil mid",onClick:free?ok:undefined},h("div",{className:"scene "+s.k,role:"dialog","aria-modal":true,"aria-label":label,style:{"--who":COL[o]},onClick:e=>e.stopPropagation()},...x,did,h("div",{className:"row"},press,tool&&Tool(...tool)),more,timer));
  if(hit){
    const[,name,a,t,need,rolls,hits,dead,o,sym,left,full]=s.e,title=s.back?tr("Riposte","Strikes back"):tr("Attaque","Attack");
    const card=(n,who)=>h("div",{className:"fighter",style:{"--who":COL[who]}},h("span",{className:"mini"},Pic(n)),h("b",null,nm(n)));
    return box(o,title,h("h2",null,Emblem({o,sym}),h("span",null,title," · ",Who(o===seat?tr("Vous","You"):name,o))),
      h("div",{className:"versus"},card(a,o),h("div",{className:"middle"},
        phase===2?Hits(rolls,need):h("button",{className:"dice cup"+(phase||!own?" rolling":""),"aria-label":tr("Lancer les dés","Roll the dice"),onClick:go},[...rolls].map((_,i)=>phase?Face(1+Math.floor(Math.random()*6),"spin",i):Blank(i))),
        phase<2?h("p",{className:"outcome soft"},rolls.length+tr(" dés, chaque "," dice, each ")+(need<6?need+tr(" ou plus"," or more"):"6")+tr(" réussit."," hits.")):h("p",{className:"outcome"},h("b",null,hits+tr(hits>1?" coups réussis":" coup réussi",hits===1?" hit":" hits")),h("span",null,dead.length?dead.map(nm).join(", ")+tr(" : hors combat"," slain"):nm(t)+tr(" : vie ",": health ")+left+"/"+full))),card(t,1-o)));
  }
  // in the panel, short: the emblem goes on the line of the title
  if(s.k==="do"&&flat)return box(s.o,s.title,h("h2",null,s.w&&Emblem(s.w),h("span",null,s.title,s.small&&" · "+s.small)),(note||s.text)&&h("p",{className:note?"note":"soft"},note||s.text),s.extra);
  if(s.k==="do")return box(s.o,s.title,s.small&&h("small",null,s.small),s.w&&Emblem(s.w),h("h2",null,s.title),(note||s.text)&&h("p",{className:note?"note":"soft"},note||s.text),s.extra);
  if(s.k==="battle"){
    const{a,d}=s,title=seat>=0&&a.o!==seat?g.n[a.o]+tr(" vous attaque !"," attacks you!"):tr("Combat !","Battle!");
    const camp=w=>h("div",{className:"fighter"},Emblem(w),Who(w.o===seat?tr("Vous","You"):g.n[w.o],w.o),h("small",null,w.c.length+tr(w.c.length>1?" créatures":" créature",w.c.length>1?" creatures":" creature")));
    return box(a.o,title,h("h2",null,title),h("div",{className:"versus"},camp(a),Icon("fight"),camp(d)),
      note?h("p",{className:"note"},note):h("p",{className:"soft"},tr("Terrain : ","Land: ")+nm(LAND[a.h])+". "+(d.o===seat?tr("Vous placez vos créatures en premier.","You place your creatures first."):g.n[d.o]+tr(" place ses créatures en premier."," places their creatures first."))),
      s.l&&s.l.length>0&&h("div",{className:"feed"},s.l.map((e,i)=>h(Said,{key:i,e,seat,brief:1}))));
  }
  if(s.k==="walk"){
    const n=b.u[s.u].n,title=s.help?tr("Renfort","Reinforcement"):s.from?tr("Déplacement","Move"):tr("Entrée au combat","Joining the battle");
    return box(s.w.o,title,h("h2",null,Emblem(s.w),h("span",null,title," · ",Who(s.w.o===seat?tr("Vous","You"):g.n[s.w.o],s.w.o))),
      h("div",{className:"event"},h("span",{className:"mini"},Pic(n)),h("div",null,h("b",null,nm(n)),h("div",{className:"soft"},s.help?tr("vient aider la défense.","comes to help the defence."):s.from?tr("change de case.","moves to another hex."):tr("prend place sur le terrain.","takes its place on the board.")))));
  }
  if(s.k==="told"){const title=s.title||tr("Résultat","Result");return box(s.o===undefined?g.p:s.o,title,h("h2",null,h("span",null,title,s.o!==undefined&&[" · ",h("span",{key:"w"},Who(s.o===seat?tr("Vous","You"):g.n[s.o],s.o))])),h("div",{className:"feed"},s.l.map((e,i)=>h(Said,{key:i,e,seat:seat<0?0:seat}))),(s.won||[]).map((e,i)=>h("section",{key:"a"+i,className:"won"},h("h3",null,e[5]===seat?tr("Votre compagnie gagne une créature !","Your warband gains a creature!"):g.n[e[5]]+tr(" gagne une créature"," gains a creature")),h("div",{className:"tiles"},wonAngels(g,e).map((n,k)=>h(Tile,{key:k,n}))))))}
  if(die){
    const[,name,v,o]=s.e,title=s.ask?tr("Lancez le dé","Roll the die"):tr("Lancer du dé","Roll of the die");
    return box(o,title,h("h2",null,h("span",null,title,!s.ask&&[" · ",h("span",{key:"w"},Who(o===seat?tr("Vous","You"):name,o))])),
      note&&h("p",{className:"note"},note),
      h("div",{className:"beside"},s.ask?h("button",{className:"dice cup","aria-label":tr("Lancer le dé","Roll the die"),onClick:go},Blank(0)):h("span",{className:"dice"},phase===2?Face(v,"ok pop"):phase?Face(1+Math.floor(Math.random()*g.cfg.die),"spin"):Blank(0)),
      phase<2?!s.ask&&h("p",{className:"outcome soft"},"…"):h("p",{className:"outcome"},h("b",null,v),h("span",null,tr("Chaque compagnie qui bouge avance de ","Each warband that moves goes ")+v+tr(v>1?" cases.":" case.",v>1?" lands.":" land.")))));
  }
}

// ---- guides
const land=(k,...x)=>h("section",{key:k,className:"land-card",style:{"--land":T[k][0]}},h("h3",null,ART[k]&&h("img",{src:ART[k],alt:""}),nm(k)),...x);
const Step=(n,note)=>h("div",{key:n,className:"step"},h("span",{className:"mini"},Pic(n)),h("b",null,nm(n)),h("small",null,note||C[n].join("-")));
function Recruiting(){
  return h("div",null,h("p",null,tr("À la fin de votre tour, chaque compagnie qui a bougé peut recruter une créature sur sa case.","At the end of your turn, each warband that moved may recruit one creature on its land.")),
    h("p",null,tr("× 2 → veut dire : il en faut 2 pour obtenir la suivante. Vous gardez toutes vos créatures. Avec une seule créature de la case, vous pouvez aussi reprendre la même, ou une plus faible.","× 2 → means: you need 2 of them to get the next one. You keep all your creatures. With one creature of that land you can also take the same again, or a weaker one.")),
    h("div",{className:"lands"},land("tower",h("div",{className:"chain"},BASE.map(n=>Step(n,tr("gratuit","free")))),h("div",{className:"chain"},Step("guardian",tr("3 identiques","3 of a kind")),Step("warlock",tr("avec le titan","with the titan")))),
      lands.map(k=>land(k,h("div",{className:"chain"},T[k][1].flatMap((n,i)=>[Step(n),T[k][2][i]&&h("span",{key:"x"+i,className:"need-n"},"×",T[k][2][i],Icon("arrow"))]))))));
}
const where=n=>[BASE.includes(n)&&["tower",tr("gratuit","free")],n==="guardian"&&["tower",tr("avec 3 créatures identiques","with 3 identical creatures")],n==="warlock"&&["tower",tr("avec le titan","with the titan")],...lands.map(k=>{const i=T[k][1].indexOf(n);return i>=0&&[k,i?tr("avec ","with ")+T[k][2][i-1]+" × "+nm(T[k][1][i-1]):tr("avec un identique","with one of its kind")]})].filter(Boolean);
const origin=n=>({titan:tr("Votre chef. S’il meurt, vous perdez. Il gagne 1 en force tous les 100 points.","Your leader. If it dies, you lose. It gains 1 power every 100 points."),angel:tr("Gagné tous les 100 points.","Gained every 100 points."),archangel:tr("Gagné tous les 500 points.","Gained every 500 points.")})[n];
function Creature({n}){
  return h("div",{className:"creature"},h("div",{className:"portrait"},Pic(n)),h("dl",null,h("dt",null,Icon("power"),tr("Force","Power")),h("dd",null,C[n][0]+(n==="titan"?"+":"")," ",h("small",null,tr("dés lancés et points de vie","dice rolled and health"))),h("dt",null,Icon("skill"),tr("Habileté","Skill")),h("dd",null,C[n][1]," ",h("small",null,tr("déplacement et précision","movement and accuracy"))),traits(n).map(([k,t])=>[h("dt",{key:k},Icon(k)),h("dd",{key:k+"d"},t)])),
    origin(n)&&h("p",null,origin(n)),where(n).map(([k,t])=>h("p",{key:k,className:"from"},h("i",{style:{background:T[k][0]}}),h("b",null,nm(k))," : "+t)));
}
// how battles work, in the order they are played
const Fighting=()=>{
  const need=(x,y)=>Math.min(6,Math.max(1,4-C[x][1]+C[y][1]));
  const Duel=(x,y)=>h("div",{key:x+y,className:"duel"},h("span",{className:"mini"},Pic(x)),Icon("arrow"),h("span",{className:"mini"},Pic(y)),h("span",null,nm(x)+tr(" frappe "," strikes ")+nm(y)+" : ",h("b",null,C[x][0]+tr(" dés, "," dice, ")+need(x,y)+(need(x,y)<6?"+":""))));
  return h("ol",{className:"how"},[
    [tr("Entrer sur le plateau","Entering the board"),tr("Le défenseur place ses créatures en premier, puis l’attaquant. Chacun entre par son côté. Une créature laissée dehors à son premier tour est perdue.","The defender places creatures first, then the attacker. Each enters from their own side. A creature left outside on its first turn is lost.")],
    [tr("Bouger","Moving"),tr("L’habileté donne le nombre de pas. Une créature au contact d’un ennemi ne peut plus bouger. Celles qui volent passent par-dessus les autres.","Skill is the number of steps. A creature touching an enemy cannot move. Flyers pass over the others.")],
    [tr("Frapper","Striking"),tr("Une créature au contact lance autant de dés que sa force. À habileté égale, chaque 4 ou plus est un coup réussi. Plus habile que l’ennemi, c’est plus facile ; moins habile, plus difficile.","A creature in contact rolls as many dice as its power. With equal skill, each 4 or more hits. More skill than the enemy makes it easier, less makes it harder."),[Duel("angel","ogre"),Duel("ogre","centaur")]],
    [tr("La vie","Health"),tr("Sur le plateau, chaque créature montre sa vie à gauche et son habileté à droite. Touchez-la pour voir sa fiche. Elle tombe quand elle a reçu autant de coups que sa force. Les coups en trop peuvent passer à un autre ennemi au contact.","On the board each creature shows its health on the left and its skill on the right. Tap it to see its card. It falls after as many hits as its power. Extra hits can go to another enemy in contact.")],
    [tr("La riposte","Striking back"),tr("Après vos attaques, chaque ennemi au contact riposte, même celui qui vient de tomber.","After your strikes, every enemy in contact strikes back, even one that just fell.")],
    [tr("Tirer","Shooting"),tr("Une créature qui tire peut viser un ennemi éloigné, avec la moitié de ses dés, si personne ne la touche. Titans et anges ne peuvent être visés que par un sorcier.","A shooter can aim at a distant enemy with half its dice, if nobody touches it. Only a warlock can target titans and angels.")],
    [tr("Finir","Ending"),tr("On gagne en éliminant toute la compagnie ennemie, ou son titan. L’attaquant perd si le combat dure trop : 5 manches en Débutant, 7 dans les autres modes.","You win by defeating the whole enemy warband, or its titan. The attacker loses if it takes too long: 5 rounds in Beginner, 7 in the other modes.")],
    [tr("Conseil","Tip"),tr("Attaquez à plusieurs la même créature. Gardez votre titan derrière les autres.","Gang up on one creature. Keep your titan behind the others.")]
  ].map(([t,x,more])=>h("li",{key:t},h("b",null,t),h("p",null,x),more)));
};
const Moving=()=>h("ol",{className:"how"},
  h("li",null,h("b",null,tr("Le but","The goal")),h("p",null,tr("Éliminez le titan adverse, et protégez le vôtre.","Defeat the enemy titan, and protect yours."))),
  h("li",null,h("b",null,tr("Votre tour","Your turn")),h("p",null,tr("1. Scindez une compagnie si vous voulez, puis lancez le dé.\n2. Bougez au moins une compagnie.\n3. Combattez si vous arrivez sur un ennemi.\n4. Recrutez une créature par compagnie qui a bougé.","1. Split a warband if you like, then roll the die.\n2. Move at least one warband.\n3. Fight if you land on an enemy.\n4. Recruit one creature for each warband that moved."))),
  h("li",null,h("b",null,tr("Les signes entre les cases","The signs between lands")),[["triple",tr("À suivre si vous êtes en chemin","Must follow if already moving")],["arrow",tr("Au départ ou en chemin","Start or continue here")],["arch",tr("Au départ seulement","Only as your first step")],["block",tr("Sortie obligatoire si vous partez de cette case","Must exit this way if you start here")]].filter(([t])=>E.some(e=>e[2]===t)).map(([t,x])=>h("p",{key:t,className:"sign-key"},h("svg",{viewBox:"-16 -16 32 32","aria-hidden":true},Sign(t)),x))),
  [
  [tr("Sur la carte","On the map"),tr("Chaque compagnie avance exactement du nombre du dé, sans demi-tour. Elle s’arrête dès qu’elle rencontre un ennemi, et l’attaque. Touchez une case entourée de vert (rouge : attaque, violet : téléportation) pour voir ce qui vous y attend, puis une deuxième fois pour y aller. Au moins une compagnie doit bouger.","Each warband moves exactly the number rolled, without turning back. It stops as soon as it meets an enemy, and attacks. Tap a land outlined in green (red: attack, purple: teleport) to see what waits there, then a second time to go. At least one warband has to move.")],
  [tr("Tours","Towers"),tr("Pour s’arrêter dans une tour, il faut partir d’une case voisine et faire 1 au dé, ou se téléporter. Avec 2 ou plus, une compagnie qui part d’une case voisine peut la traverser.","To stop in a tower, start from a land next to it and roll a 1, or teleport. With 2 or more, a warband that starts next to it can pass through.")],
  [tr("Scinder","Splitting"),tr("Une compagnie est pleine à 7 créatures. Elle se scinde avant de lancer le dé. Les deux moitiés doivent ensuite se séparer, si c’est possible.","A warband is full at 7 creatures. It splits before the die is rolled. The two halves then have to part, if they can.")],
  [tr("Trêve","Truce"),tr("Pendant les premiers tours, personne n’attaque. Si votre déplacement finit sur un ennemi, vous vous arrêtez juste avant.","During the first rounds nobody attacks. If your move ends on an enemy, you stop just before.")],
  [tr("Téléportation","Teleport"),tr("Sur un 6, une compagnie avec un titan, un ange ou un archange peut se téléporter depuis une tour. À 400 points, votre titan peut aussi se téléporter sur un ennemi. Une seule téléportation par tour.","On a 6, a warband with a titan, angel or archangel can teleport from a tower. At 400 points your titan can also teleport onto an enemy. Only one teleport per turn.")]
  ].map(([t,x])=>h("li",{key:t},h("b",null,t),h("p",null,x))));

// what the other side did just before this turn, oldest first
// at the start of a turn on the map: their whole turn, even cut by battles (which are told by their result only)
function theirTurn(g){
  if(g.acc)return[];
  if(g.b||g.ph)return g.log.slice(0,g.news||0).filter(real).reverse();
  if(!g.log.length||g.log[0][0]!=="turn")return[];
  const l=g.log.slice(1),j=l.findIndex(e=>e[0]==="turn");return(j<0?l:l.slice(0,j)).filter(e=>real(e)&&!["hit","step","cold"].includes(e[0])).reverse();
}
// the angels won with the points of a battle, from its "win" event: one every 100 points, an archangel every 500
function wonAngels(g,e){const n=Math.floor((g.s[e[5]]-e[2])/100);return[...Array(e[4]||0)].map((_,i)=>(n+i+1)%5?"angel":"archangel")}
// computers: the players and their warbands, larger than the rest, but never cut by the height of the window
const crewSize=(g,tall,scale)=>{const rows=[0,1].reduce((k,o)=>{const n=g.w.filter(w=>w.o===o).length;return k+Math.ceil(n/(n<5?1:n<9?2:3))},0);return Math.max(.7,Math.min(1.25*scale,(tall-188+58*scale)/(112+44*rows)))};

function Sheet({title,close,big,children,foot}){
  const box=useRef(null);
  useEffect(()=>{const was=document.activeElement;box.current&&box.current.focus();const k=e=>{if(e.key==="Escape"&&close)close()};addEventListener("keydown",k);return()=>{removeEventListener("keydown",k);was&&was.focus&&was.focus()}},[]);
  return h("div",{className:"veil",onClick:close||undefined},h("div",{className:"sheet"+(big?" large":""),role:"dialog","aria-modal":true,"aria-label":title,tabIndex:-1,ref:box,onClick:e=>e.stopPropagation()},h("header",null,h("h2",null,title),close&&h("button",{className:"x",onClick:close,"aria-label":tr("Fermer","Close")},Icon("close"))),h("div",{className:"body"},children),foot&&h("footer",null,foot)));
}

function App(){
  const[lang,setLang]=useState(()=>store("lang")||"fr");LANG=lang;
  const after=useRef(null);// what the player wanted before a compulsory tutorial
  const[session,setSession]=useState(()=>{learnLink();const l=fromHash();if(mustLearn()){after.current=l?{live:1}:null;return{type:"tuto"}}if(l)return l;const bot=savedBot(),live=savedLive();if(store("titan2Last")==="bot"&&bot&&bot.win===null)return{type:"bot"};return live?{...live,type:"live"}:bot&&bot.win===null?{type:"bot"}:null});
  const[now,set]=useState(()=>(session&&session.type==="bot"&&savedBot())||(session&&session.type==="tuto"&&tutoGame(myName()))||fresh(MODES.beginner,["",""]));
  const[home,setHome]=useState(!session),[synced,setSynced]=useState(false),[net,setNet]=useState("off");
  const[sel,pick]=useState(null),[parting,setParting]=useState(null),[sheet,setSheet]=useState(null),[feed,setFeed]=useState({k:0,l:[]}),[pack,setPack]=useState([0,0]),[copied,setCopied]=useState("");
  const[f,setF]=useState(()=>({mode:"beginner",level:0,duel:false,learn:true,back:1})),[step,setStep]=useState(0),[look,setLook]=useState(null);
  const[aim,setAim]=useState(null);// the land tapped once: [turn, warband, land]
  const[scenes,setScenes]=useState([]),[off,setOff]=useState([]),[choice,setChoice]=useState(["",0]),[pause,setPause]=useState(()=>+(store("titan2Pause")||10)),[pace,setPace]=useState(()=>{const v=store("titan2Pace");return v===null||v===undefined||isNaN(+v)?2:+v}),last=useRef(null),skip=useRef(null);last.current=now;
  // computers: the map takes the whole screen and everything floats over it. Phones: the panel is under the map
  const[desk,setDesk]=useState(()=>!!globalThis.matchMedia&&matchMedia("(min-width:900px)").matches);
  useEffect(()=>{const m=matchMedia("(min-width:900px)"),f=()=>setDesk(m.matches);m.addEventListener("change",f);return()=>m.removeEventListener("change",f)},[]);
  const[help,setHelp]=useState(false),card=useRef(null);
  // the size of what floats around the map (icons, steps, players), chosen in the settings: never the card of the actions nor the windows (--ui, used by style.css)
  const[ui,setUi]=useState(()=>+store("titan2Size")||1),[tall,setTall]=useState(()=>globalThis.innerHeight||0),scale=desk?ui:1;
  useEffect(()=>{const f=()=>setTall(innerHeight);addEventListener("resize",f);return()=>removeEventListener("resize",f)},[]);
  useEffect(()=>{document.documentElement.style.setProperty("--ui",""+scale)},[scale]);
  useEffect(()=>{if(!help)return;const f=e=>{if(!e.target.closest(".help,.guides"))setHelp(false)};document.addEventListener("pointerdown",f);return()=>document.removeEventListener("pointerdown",f)},[help]);
  const[opened,setOpened]=useState(null);
  const[mapped,setMapped]=useState(false);// during a battle: the player looks at the map
  const g=scenes.length?scenes[0].g:now;// the game on the screen: late by the scenes still to show
  // the shared ranking is read when it is opened; the results that wait on this device are sent at each opening of the game
  const[ranks,setRanks]=useState(""),inRanks=!!sheet&&["stats","profile"].includes(sheet.k);
  useEffect(()=>{if(!inRanks)return;let on=true;setRanks("busy");syncResults().then(()=>on&&setRanks("ok"),()=>on&&setRanks("off"));return()=>{on=false}},[inRanks]);
  useEffect(()=>{if(toSend().length)syncResults().catch(()=>{})},[]);
  const wire=useRef(null),before=useRef(null),hist=useRef([]);
  const tuto=session&&session.type==="tuto"&&!home?TUTO[step]:null;
  setMap(g.cfg.size);setColors(g.cfg.col);

  useEffect(()=>{store("lang",lang);document.documentElement.lang=lang},[lang]);
  useEffect(()=>{if(session&&session.type==="bot")store("titan2Bot",now.quit?null:encode(now))},[now,session]);
  // bundled drawings first, then the private pack when this device has one
  const pics=useRef(null);
  const paint=()=>{Object.keys(ART).forEach(n=>delete ART[n]);[...Object.keys(C),...Object.keys(T)].forEach(n=>ART[n]="art/"+n+".svg");const real=pics.current&&!store("titan2Drawn");if(real)Object.assign(ART,pics.current);setPack(k=>[real?2:1,k[1]+1])};
  const usePack=p=>{pics.current=p;paint()};
  const fetching=useRef(null);
  // pictures that do not come never stop the game, and no window says so: it goes on with the drawings, keeps the key and tries again at the next opening
  const loaded=useRef(null);
  const gotKey=async key=>{
    await loaded.current;if(!key||fetching.current===key||(key===packKey()&&pics.current))return;
    fetching.current=key;
    try{usePack(await fetchPack(key))}catch(e){if(!pics.current)store("titan2Pack",key)}finally{fetching.current=null}
  };
  const getPack=async()=>{const m=PACKLINK.exec(location.hash);if(!m)return;history.replaceState(null,"",location.pathname+location.search);await gotKey(m[1])};
  // at each opening: get the pictures still missing here, or put them back in the database if it was emptied
  const keepPack=async()=>{await loaded.current;const key=packKey();if(!key)return;if(!pics.current)return gotKey(key);if(!await packThere(key))await sharePack(pics.current,key)};
  useEffect(()=>{usePack(null);loaded.current=localPack().then(p=>p||loadPack()).then(p=>p&&usePack(p));getPack().then(keepPack).catch(()=>{})},[]);
  useEffect(()=>{const fn=()=>{learnLink();getPack();const l=fromHash();if(mustLearn())return startTuto(l&&{live:1});if(l){clear();setSession({...l,at:Date.now()});setHome(false);setSheet(null)}};addEventListener("hashchange",fn);return()=>removeEventListener("hashchange",fn)},[]);

  const practice=!!session&&session.type==="practice";// one battle, never saved
  const live=session&&session.type==="live",seat=live?session.seat:0,over=g.win!==null;
  const duel=!!(session&&session.type==="bot"&&g.bot&&g.bot.both);// two bots play each other, seen from the first one's side
  const me=actor(g),wait=over||duel||me!==seat||(live&&!synced);
  const clear=()=>{hist.current=[];setAim(null);setOff([]);setScenes([]);setLook(null);pick(null);setParting(null);setFeed({k:0,l:[]})};
  const show=all=>{const l=all.filter(real);return l.length&&setFeed(x=>({k:x.k+1,l}))};

  useEffect(()=>{
    if(!live)return;setSynced(false);setNet("off");
    wire.current=connect(session.code,(x,first)=>{
      gotKey(x.pk);
      // the player invited: the name and the color of their profile. They are sent when it is their turn to act, so that they never cross a move of the other player
      const joins=!!x.open&&session.seat===1;if(joins)joinGame(x,myName(),myColor());
      keepResult(x);
      if(x.quit){forget(session.code);if(first){clear();setSession(null);setHome(true);return setSheet({k:"ended",n:[x.n[1-x.win],x.n[x.win]]})}}
      const prev=last.current;last.current=x;
      pick(null);setParting(null);set(x);setSynced(true);
      if(joins&&x.win===null&&actor(x)===1)wire.current.push(x);
      if(prev.win!==null&&x.win===null)setOff([]);
      const moved=actor(x)!==actor(prev);
      // page hidden: the bell at once, in a battle too. Otherwise it waits for the scenes (heardTurn)
      if(!first&&moved&&actor(x)===session.seat&&x.win===null&&document.hidden)Sound.play("turn");
      const k=first?0:Math.max(0,(moved||x.win!==null?x.news||0:x.acc||0)-(prev.acc||0)),ev=x.log.slice(0,k).reverse(),ends=ev.filter(e=>["win","draw"].includes(e[0]));
      const deeds=ev.filter(e=>DEED[e[0]]&&e[OWNER[e[0]]]!==session.seat).length,seen=!first?diceScenes(prev,x,ev,deeds>0&&deeds<7):[];
      if(!first&&prev.b&&x.b&&prev.b.u.length===x.b.u.length){const i=x.b.u.findIndex((u,i)=>u.at+""!==prev.b.u[i].at+"");setLook(i<0?null:i)}
      const whole=actor(x)===session.seat&&!x.b&&!x.ph?theirTurn(x):[],news=whole.length?whole:x.news?x.log.slice(0,x.news).filter(e=>real(e)&&(first||!FIGHT.includes(e[0]))).reverse():[];
      const result=!first&&prev.b&&ends.length>0&&x.win===null,starts=!first&&!!x.b&&!prev.b&&x.w[x.b.a].o!==session.seat;
      if(result)seen.push(resultScene(x,ends,session.seat,1));
      // attacked: a window says so; the rest of the turn is listed in the first box of the player's own turn
      if(starts)seen.push(battleScene(prev,x,news));
      if(seen.length)setScenes(s=>[...s,...seen]);
      show(x.log.slice(0,x.acc||x.news||0).reverse());
      if(!first)setSheet(s=>s&&s.k==="invite"&&(x.t>0||!news.length)?null:s);
    },setNet);
    return()=>wire.current.close();
  },[live&&session.code,live&&session.seat,live&&session.at]);
  useEffect(()=>{document.title=!home&&session&&!wait?tr("● À vous de jouer","● Your turn"):"REACTitan"});

  // every move: change a copy, skip forced steps, save or send, and show what happened
  const act=fn=>{
    if(scenes.length)return;
    // a bot plays: mid is the board right after it moved a creature, before the game goes on by itself
    const botActs=!!g.bot&&!tuto&&(duel||actor(g)===g.bot.seat);let mid=null;
    const n=clone(g),play=()=>{fn(n);if(botActs&&g.b&&g.b.phase==="move"&&n.b&&n.b.phase==="move"&&n.b.side===g.b.side)mid=clone(n);settle(n)};if(tuto)tutoDice(n,play);else play();if(tuto&&!g.b&&n.b)before.current=g;if(live&&packKey())n.pk=n.pk||packKey();
    const add=Math.max(0,n.log.length-g.log.length),ev=n.log.slice(0,add).reverse(),botDid=g.bot&&!duel&&actor(g)===g.bot.seat,turn=actor(n)!==actor(g)&&n.win===null;
    n.acc=(g.acc||0)+add;if(turn||n.win!==null){n.news=Math.min(30,n.acc);n.acc=0}
    n.log=lately(n);
    if(!tuto&&!practice&&!duel)keepResult(n);
    set(n);setParting(null);
    // the card of the creature the other side just moved
    const walked=g.b&&n.b&&(duel||actor(g)!==seat)&&g.b.u.length===n.b.u.length?n.b.u.findIndex((u,i)=>u.at+""!==g.b.u[i].at+""):-1;setLook(walked<0?null:walked);if(turn){pick(null);setCopied("")}
    if(live&&wire.current)wire.current.push(n);
    // what the player does has no scene: it is heard at once
    if(actor(g)===seat&&!duel){ev.filter(e=>e[0]!=="step").forEach(Sound.deed);if(g.b&&n.b&&g.b.u.some((u,i)=>n.b.u[i]&&n.b.u[i].at&&u.at+""!==n.b.u[i].at+""))Sound.play("hop")}
    // no need to repeat what the player just did on the map
    show(ev.filter(e=>!(["move","split","step"].includes(e[0])&&e[OWNER[e[0]]]===seat)));
    const ends=ev.filter(e=>["win","draw"].includes(e[0])),seen=diceScenes(mid||g,n,botActs?ev.filter(e=>e[0]!=="step"):ev,duel||(g.bot&&actor(g)===g.bot.seat));
    // each creature a bot moves has its own scene, before the strikes that follow
    if(mid){
      const was=g.b.u,to=mid.b.u.findIndex((u,i)=>u.at&&(!was[i]||u.at+""!==was[i].at+"")),k=seen.findIndex(s=>s.k!=="told"),walks=[];
      if(mid.b.u.length>was.length&&!ev.some(e=>e[0]==="sum"))walks.push(walkScene(mid,was.length,null,1));
      if(to>=0){walks.push(walkScene(mid,to,was[to]&&was[to].at));setLook(to)}
      seen.splice(k<0?seen.length:k,0,...walks);
    }
    // what the bot did on the map since its turn began; battles are followed scene by scene
    const theirs=g.bot&&actor(g)===g.bot.seat;hist.current=theirs?[...hist.current,...ev.filter(e=>real(e)&&!FIGHT.includes(e[0]))]:[];
    const starts=!!n.b&&!g.b&&(duel||actor(g)!==seat);
    if(starts){const s=battleScene(g,n,duel?[]:hist.current);seen.push(duel?{...s,pop:0}:s);hist.current=[]}
    // the tutorial keeps a summary of its own; elsewhere it is in the first box of the player's turn
    else if(practice&&!n.b)setSheet({k:"practiced",l:ends});
    else if(ends.length&&tuto)setSheet({k:"report",l:ends});
    else if(ends.length&&n.win===null){seen.push(resultScene(n,ends,duel?-1:seat,!duel));hist.current=[]}
    else if(tuto&&botDid&&turn&&!n.b&&theirTurn(n).length)setSheet({k:"report",l:theirTurn(n),turn:1});
    if(seen.length)setScenes(seen);
  };

  // the computer plays one action at a time so that it can be followed
  const bot=session&&(session.type==="bot"||(practice&&g.b))&&g.bot;
  useEffect(()=>{
    if(!bot||home||sheet||scenes.length||over||(!duel&&me!==bot.seat))return;
    const t=setTimeout(()=>act(n=>botStep(n,bot.level)),g.b?30:150);
    return()=>clearTimeout(t);
  },[g,home,!!sheet,scenes.length,session]);// the scenes give the pace

  // ---- practice
  const startPractice=()=>{clear();setSession({type:"practice"});const x=practiceGame(myName(),f.hz?2:0);x.cfg.col=cols();set(x);setHome(false);setSheet(null)};
  const endPractice=()=>{clear();setSheet(null);setSession(null);setHome(true)};

  // ---- tutorial
  const startTuto=next=>{after.current=next||null;clear();setStep(0);setSession({type:"tuto"});set(tutoGame(myName()));setHome(false);setSheet(null)};
  const endTuto=next=>{store("titan2Learn",null);store("titan2Learned","1");const w=after.current||next;after.current=null;clear();setStep(0);setSheet(null);if(w&&w.live&&savedLive()){setHome(false);const l=savedLive();setSession({...l,type:"live"});return}setSession(null);setHome(true);if(w&&w.vs)setSheet({k:"new",vs:w.vs})};
  const held=!!tuto&&(scenes.length>0||!!sheet&&!["report","log"].includes(sheet.k)),aside=held||(!!tuto&&!!tuto.pop&&!sheet&&!parting);// the tutorial waits behind every window that is not its own: it would block the buttons that close it
  const quitTuto=()=>setSheet({k:"ask",title:tr("Quitter le tutoriel ?","Leave the tutorial?"),text:tr("Vous pourrez le refaire quand vous voulez, depuis l’accueil.","You can do it again whenever you like, from the home page."),yes:tr("Quitter","Leave"),go:()=>endTuto()});
  const nextStep=()=>{if(tuto.clear){pick(null);setOpened(null)}setStep(step+1)};
  useEffect(()=>{
    if(!tuto||held)return;
    // the bot's side of the battle; a lost battle starts again
    if(g.b&&actor(g)===1){if(sheet)return;const t=setTimeout(()=>act(tutoFoe),900);return()=>clearTimeout(t)}
    if(tuto.fight&&!g.b&&g.win===null){pick(null);setSheet(null);set(before.current);return setStep(TUTO.findIndex(s=>s.battle))}
    if(tuto.auto){if(sheet)return;const t=setTimeout(()=>{act(tuto.auto);setStep(step+1)},1300);return()=>clearTimeout(t)}
    if((tuto.skip&&tuto.skip(g))||(tuto.until&&tuto.until(g,{sel:desk&&seen>=0&&g.w[seen].o!==seat?seen:sel,sheet,parting,aimed:aim?aim[2]:null})))setStep(step+1);
  },[g,sel,sheet,parting,aim,step,!!tuto,scenes.length,opened]);
  // the end of the game, or of a battle told in a window (tutorial, practice), once the scenes are over
  const finale=home||!session||scenes.length?"":over?"game":sheet&&(sheet.k==="practiced"||(sheet.k==="report"&&!sheet.turn))?"battle":"";
  useEffect(()=>{if(!finale)return;const e=finale==="battle"&&sheet.l.find(x=>x[0]==="win");Sound.end(finale==="game"?g.win!==2&&(duel||g.win===seat):!!e&&e[5]===seat,finale==="game")},[finale]);
  // the turn passes, once the scenes are over: two notes going down when the player (or a bot of a two-bot game) is done, going up when it is the player's turn
  const heardTurn=useRef(null),settled=!home&&!!session&&!scenes.length&&!(live&&!synced);
  useEffect(()=>{
    if(home||!session||(live&&!synced)){heardTurn.current=null;return}
    if(!settled)return;
    const was=heardTurn.current;heardTurn.current=[session,g.t];
    if(was&&was[0]===session&&g.t>was[1]&&!over)Sound.play(!duel&&g.p===seat?"turn":"pass",.1);
  },[g.t,settled,session]);
  // time to recruit: heard once, when the player may choose, not at each creature recruited
  const hiring=settled&&!wait&&!over&&!g.b&&(g.ph===3||g.ph===0)&&recruiting(g).length?g.t+"."+g.ph:"",hired=useRef("");
  useEffect(()=>{if(hiring&&hiring!==hired.current){hired.current=hiring;Sound.play("recruit",g.ph?0:.8)}},[hiring]);
  const fightRound=!home&&g.b?g.b.round:0;
  useEffect(()=>{if(fightRound>1)Sound.play("round")},[fightRound]);
  const play=vs=>mustLearn()?startTuto({vs}):setSheet({k:"new",vs});

  // ---- starting
  const names=other=>[myName(),other],cols=()=>[myColor(),otherColor(myColor())];
  const playBot=(level,cfg)=>{const x=fresh(cfg,f.duel?["Bot 1","Bot 2"]:names(tr("Bot","Bot")+(level?tr(" difficile"," hard"):tr(" facile"," easy"))),{bot:{seat:1,level,...(f.duel?{both:1}:{})}});clear();store("titan2Last","bot");setSession({type:"bot"});set(x);setHome(false);setSheet(null);show(x.log)};
  const playLive=async cfg=>{
    if(LOCAL&&pics.current&&!packKey()){setSheet({k:"wait"});await sharePack(pics.current).catch(()=>{})}
    const open=tr("Adversaire","Opponent"),x=fresh(cfg,names(open),{open,...(packKey()?{pk:packKey()}:{})}),code=newCode();setSheet({k:"wait"});
    try{const q=await put(code,1,x);if(!q.ok)throw q.status}catch(e){return setSheet({k:"error",deny:e===401||e===403})}
    const l={type:"live",code,seat:0};keepLive(l);clear();set(x);setSession(l);setHome(false);setCopied("");setSheet({k:"invite"});
  };
  const again=()=>{const x=fresh(g.cfg,g.n,g.bot?{bot:g.bot}:g.pk?{pk:g.pk}:{});clear();set(x);setSheet(null);if(live)wire.current.push(x);show(x.log)};
  const send=u=>{setCopied(u);if(navigator.share&&!wide())navigator.share({title:"REACTitan",url:u}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(u).catch(()=>{})};
  const copy=()=>send(inviteLink(session.code,1-session.seat));
  // a link to the game itself, to try it against the bot: it brings the pictures but no online game
  const shareGame=async()=>{setCopied("");if(LOCAL&&pics.current&&!packKey()){setSheet({k:"share",busy:1});await sharePack(pics.current).catch(()=>{})}setSheet({k:"share"})};
  // the player sends this message by hand: there are no notifications
  const tell=()=>{const text=tr("À toi de jouer !","Your turn to play!"),url=inviteLink(session.code,1-session.seat);if(navigator.share&&!wide())navigator.share({text,url}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(text+" "+url).then(()=>setCopied("told"),()=>{})};
  const resume=type=>{if(type==="bot"){const x=savedBot();if(!x)return;clear();store("titan2Last","bot");setSession({type});set(x);setSheet(null)}else{const l=savedLive();if(!(live&&session.code===l.code)){clear();setSession({...l,type:"live"})}keepLive(l)}setHome(false)};

  // ---- map
  // a battle takes the whole screen (board). One button goes to the map and back: there the battle waits, nothing is done for the player
  const b=g.b,onMap=!!b&&mapped,board=!!b&&!onMap;
  useEffect(()=>{if(!b)setMapped(false)},[!b]);
  const mine=g.w.map((_,i)=>i).filter(i=>g.w[i].o===seat);
  const full=!wait&&!b&&g.ph===0?mine.find(i=>mustSplit(g,i)):undefined;
  const cur=b?-1:g.w[sel]?sel:full??(!wait&&g.ph===1?movable(g)[0]:undefined)??mine[0],w=g.w[cur],own=w&&w.o===seat;
  const P=!wait&&!b&&own&&g.ph===1?paths(g,cur):{},moving=!wait&&!b&&g.ph===1?movable(g):[];
  const roll=()=>act(n=>rollDie(n,tuto?tuto.die:1+Math.floor(Math.random()*n.cfg.die)));
  // a first tap shows what waits on a land, a second one goes there: there is no undo
  const aimed=aim&&aim[0]===g.t&&aim[1]===cur&&P[aim[2]]?aim[2]:null,march=()=>{pick(null);setAim(null);setOpened(null);act(n=>moveBand(n,cur,aimed))};
  // computers: a warband that is tapped, in the list or on the map, shows its creatures in a card next to the list (opened: owner and emblem). An enemy is only looked at, not chosen
  const seen=!desk||board?-1:tuto&&tuto.band!==undefined?tuto.band:opened?g.w.findIndex(x=>x.o+"."+x.sym===opened):-1;
  const choose=(i,again)=>{const x=g.w[i];if(!b&&(!desk||x.o===seat))pick(i);if(desk)setOpened(again&&seen===i?null:x.o+"."+x.sym)};
  const tap=j=>{
    if(P[j])return j===aimed?march():setAim([g.t,cur,j]);
    setAim(null);
    const here=g.w.map((_,i)=>i).filter(i=>g.w[i].h===j);if(here.length)choose(here[(here.indexOf(cur)+(here.length>1||seen<0?1:0)+here.length)%here.length]);else setOpened(null);
  };

  // ---- battle
  const canAct=u=>!wait&&b&&(b.phase==="move"?u.s===b.side&&reach(b,u).length>0:targets(g,u).length>0);
  const unit=b?(b.u[sel]&&(wait||canAct(b.u[sel])||!b.u.some(canAct))?sel:Math.max(0,b.u.findIndex(canAct))):-1,su=b&&b.u[unit];
  const moves=su&&!wait&&b.phase==="move"&&su.s===b.side?reach(b,su):[],aims=su&&!wait&&b.phase==="strike"?targets(g,su):[];
  const hot=b&&!wait&&b.phase==="strike"?[...new Set(b.u.flatMap(u=>targets(g,u)))]:[];
  const tapHex=(p,u,go)=>{
    if(go){pick(null);return act(n=>{n.b.u[unit].at=p;n.b.u[unit].moved=1})}
    if(!u)return;const i=b.u.indexOf(u);
    if(hot.includes(u)){
      // no chosen striker for this enemy: take the one with the best odds
      const from=aims.includes(u)?unit:b.u.map((x,k)=>[k,targets(g,x).includes(u)?hope(g,x,u):-1]).sort((x,y)=>y[1]-x[1])[0][0];
      pick(null);return act(n=>strike(n,n.b.u[from],n.b.u[i]));
    }
    // any creature can be tapped to see its card
    setLook(desk&&i===look&&!canAct(u)?null:i);if(canAct(u))pick(i);
  };
  // the strike to come, with the real numbers of the chosen creature
  const aimText=()=>{
    if(desk)return aims.length?nm(su.n)+tr(" lance "," rolls ")+odds(g,su,aims[0]).dice+tr(" dés : touchez un ennemi en rouge."," dice: tap a red enemy."):tr("Touchez un ennemi en rouge.","Tap a red enemy.");
    const must=n=>n<6?n+tr(" ou plus"," or more"):"6",l=[...new Map(aims.map(t=>{const o=odds(g,su,t);return[t.n+o.dice+o.num,{...o,n:t.n}]})).values()];
    if(!l.length)return tr("Touchez un ennemi en rouge.","Tap a red enemy.");
    const same=l.every(o=>o.dice===l[0].dice);
    if(same&&l.every(o=>o.num===l[0].num))return tr("Touchez un ennemi en rouge : ","Tap a red enemy: ")+nm(su.n)+tr(" lance "," rolls ")+l[0].dice+tr(" dés, chaque "," dice, each ")+must(l[0].num)+tr(" est un coup réussi."," is a hit.");
    return tr("Touchez un ennemi en rouge. ","Tap a red enemy. ")+nm(su.n)+(same?tr(" lance "," rolls ")+l[0].dice+tr(" dés. Coup réussi\u00a0: "," dice. A hit is "):tr(" réussit un coup avec\u00a0: "," hits with: "))+l.map(o=>must(o.num)+tr(" contre "," against ")+nm(o.n)+(same?"":" ("+o.dice+tr(" dés)"," dice)"))).join(", ")+".";
  };
  const outside=b?b.u.filter(u=>u.s===b.side&&!u.at).length:0;
  const doneMoving=()=>{const go=()=>{pick(null);setSheet(null);act(advance)};if(b.first[b.side]&&outside)setSheet({k:"ask",title:tr("Des créatures sont restées dehors","Some creatures are still outside"),text:outside+tr(" créature(s) n’ont pas rejoint le combat. Elles seront perdues."," creature(s) did not join the battle. They will be lost."),yes:tr("Finir quand même","Finish anyway"),go});else go()};
  const forMe=()=>act(n=>{const who=actor(n);if(n.b.phase==="move"){bringHelp(n,1);while(moveUnit(n,1));return advance(n)}let k;while(n.b&&(k=bestStrike(n))&&actor(n)===who)strike(n,k.u,k.t);advance(n)});
  const giveBattle=how=>setSheet({k:"ask",title:how==="flee"?tr("Fuir ce combat ?","Flee this battle?"):tr("Abandonner ce combat ?","Concede this battle?"),text:how==="flee"?tr("Votre compagnie est perdue, mais l’ennemi ne gagne que la moitié des points.","Your warband is lost, but the enemy scores only half the points."):tr("Votre compagnie est perdue et l’ennemi gagne tous ses points. Si votre titan est là, vous perdez la partie.","Your warband is lost and the enemy scores all its points. If your titan is there, you lose the game."),yes:tr("Confirmer","Confirm"),go:()=>{setSheet(null);pick(null);act(n=>finish(n,how==="flee"?1:seat===n.w[n.b.d].o?1:0,how))}});
  // leaving ends the game for good, even while an action is being shown: it starts from the real game, not from the one on the screen
  const leave=()=>{
    const n=clone(last.current);n.b=null;n.win=1-seat;n.quit=1;n.news=Math.min(30,n.acc||0);n.acc=0;
    if(!duel)keepResult(n);
    clear();setSheet(null);setHome(true);
    if(live){set(n);if(wire.current)wire.current.push(n);forget(session.code)}else{store("titan2Bot",null);setSession(null)}
  };
  const giveUp=()=>setSheet({k:"ask",title:tr("Quitter la partie ?","Leave the game?"),text:(duel?tr("La partie entre les deux bots s’arrête ici, sans gagnant.","The game between the two bots ends here, without a winner."):tr("Quitter, c’est abandonner : ","Leaving means giving up: ")+g.n[1-seat]+tr(" gagnera la partie."," will win the game."))+" "+tr("Pour la reprendre plus tard, choisissez plutôt Accueil dans le menu.","To come back to it later, choose Home in the menu instead."),yes:duel?tr("Terminer la partie","End the game"):tr("Abandonner et quitter","Give up and leave"),go:leave});

  // ---- bottom panel
  const busy=scenes.length>0,theirs=tuto||wait||busy?[]:theirTurn(g);// until the player acts, all that the other side did
  const news=!busy&&(theirs.length||feed.l.length)>0&&h("div",{className:"feed",key:"feed"+feed.k,"aria-live":"polite"},(theirs.length?theirs:feed.l.slice(-3)).map((e,i)=>h(Said,{key:i,e,seat})));
  const strip=own&&!b&&h("div",{className:"bands offer"},mine.length>1&&Emblem(w,"which"),h("div",{className:"tiles"},tally(w.c).map(([n,count])=>h(Tile,{key:n,n,count,power:n==="titan"?power(g,n,w.o):0,click:()=>setSheet({k:"creature",n})}))));
  // the land tapped once: the enemy that waits, and all that the land gives
  const rival=aimed!==null&&g.w[foeAt(g,aimed,seat)],joins=aimed!==null?recruits(w,LAND[aimed],cap(g)):[];
  const peek=aimed!==null&&h(Ways,{key:"ways"+aimed,w,land:LAND[aimed],max:cap(g),click:n=>setSheet({k:"creature",n})});
  const foe=w&&!own&&!b&&h("div",{className:"bands"},h("p",{className:"hidden-band"},Emblem(w),h("span",null,h("b",null,g.n[w.o])," · "+w.c.length+tr(" créatures cachées"," hidden creatures"))),h("div",{className:"tiles"},w.c.map((_,i)=>h("div",{key:i,className:"tile back"},Emblem(w)))),mine.length>0&&Btn(tr("Revenir à mes compagnies","Back to my warbands"),()=>pick(null),"quiet"));
  const band1=g.w[seen],troops=band1&&h("aside",{key:"troops",className:"troops",style:{"--who":COL[band1.o],"--beside":Math.max(100,...[0,1].map(o=>{const n=g.w.filter(x=>x.o===o).length;return n<5?0:n<9?124:186}))},"aria-label":tr("Compagnie de ","Warband of ")+g.n[band1.o]},
    h("header",null,Emblem(band1),h("h3",null,nm(LAND[band1.h]),h("small",null,band1.c.length+tr(band1.c.length>1?" créatures":" créature",band1.c.length>1?" creatures":" creature")+(band1.o===seat?"":tr(band1.c.length>1?" cachées":" cachée"," hidden")))),h("button",{className:"x","aria-label":tr("Fermer","Close"),onClick:()=>setOpened(null)},Icon("close"))),
    band1.o===seat&&tally(band1.c).map(([n,count])=>h("button",{key:n,className:"troop",onClick:()=>setSheet({k:"creature",n})},h("span",{className:"mini"},Pic(n)),h("span",null,nm(n),count>1&&h("b",null," × "+count)),h("i",null,n==="titan"?power(g,n,band1.o):C[n][0]),h("i",null,C[n][1]))));
  // every warband, next to the map: yours, then the enemy's
  // in a battle: still there on computers, next to the window of the battle, but only to look at
  const crew=h("nav",{className:"crew",onClickCapture:e=>touch(e),"aria-label":tr("Compagnies","Warbands")},[seat,1-seat].map(o=>h("div",{key:o,className:o===seat?"own":"foes"},g.w.map((x,i)=>x.o===o&&h("button",{key:i,disabled:!!b&&!(onMap&&desk),className:(i===cur||(b&&(i===b.a||i===b.d))?"on":"")+(moving.includes(i)?" ready":""),style:{"--who":COL[o]},"aria-pressed":i===cur,"aria-label":tr("Compagnie de ","Warband of ")+g.n[o]+", "+nm(LAND[x.h])+", "+x.c.length+tr(" créatures"," creatures"),title:nm(LAND[x.h]),onClick:()=>{choose(i,1);setParting(null)}},Emblem(x),h("small",null,x.c.length))))));
  let title,text,main=[],lines=[];
  if(over){
    title=g.win===2?tr("Égalité","Draw"):duel?tr("Partie terminée","Game over"):g.win===seat?tr("Victoire !","Victory!"):tr("Défaite","Defeat");text=g.win===2?tr("Les deux titans sont tombés.","Both titans have fallen."):g.n[g.win]+tr(" gagne la partie."," wins the game.");
    main=[(!g.quit||!live)&&Btn(tr("Revanche","Rematch"),again,"main"),g.quit&&live?Btn(tr("Accueil","Home"),()=>setHome(true),"main"):Tool(tr("Accueil","Home"),()=>setHome(true),"home")];
    if(g.quit)text=g.n[1-g.win]+tr(" a abandonné. "," gave up. ")+text;
  }else if(wait){
    title=live&&!synced?tr("Connexion…","Connecting…"):bot||tuto?g.n[me]+tr(" joue…"," is playing…"):g.open?tr("En attente de votre adversaire","Waiting for your opponent"):tr("Au tour de ","Waiting for ")+g.n[me];
    if(live&&synced&&g.t<2&&seat===0)main=[Btn(tr("Envoyer l’invitation","Send the invite"),()=>{setCopied("");setSheet({k:"invite"})},"main","online")];
    else if(live&&synced&&net==="ok")main=[Btn(copied==="told"?tr("Message copié","Message copied"):tr("Prévenir mon adversaire","Tell my opponent"),tell,"","online")];
    if(live&&synced)text=tr("Vous pouvez fermer la page : la partie est enregistrée.","You can close the page: the game is saved.");
  }else if(b){
    title=b.phase==="move"?b.first[b.side]?tr("Placez vos créatures","Place your creatures"):tr("Bougez vos créatures","Move your creatures"):b.striker===b.side?tr("Attaquez","Strike"):tr("Ripostez","Strike back");
    text=b.phase==="move"?outside?tr("Touchez une case verte pour la placer.","Tap a green hex to place it."):tr("Touchez une case verte, ou terminez.","Tap a green hex, or finish."):aimText();
    if(b.phase==="move"){
      canReinf(g).forEach(c=>lines.push(Btn(tr("Renfort : ","Reinforce: ")+nm(c),()=>act(n=>reinforce(n,c)),"",h("span",{className:"mini"},Pic(c)))));
      callers(g).forEach(([k,c])=>lines.push(h("button",{key:"call"+k+c,className:"btn",onClick:()=>act(n=>callInBattle(n,k,c))},Emblem(g.w[k]),h("span",null,tr("Appeler : ","Summon: ")+nm(c)))));
      main.push(Btn(tr("Terminer le déplacement","Finish moving"),doneMoving,"main"));
    }
    main.push(b.phase==="move"?Tool(tr("Placer pour moi","Place for me"),forMe,"bot",tr("Placer","Place")):Btn(tr("Jouer pour moi","Play for me"),forMe,"","bot"));
    if(b.phase==="move"&&canFlee(g))main.push(Tool(tr("Fuir","Flee"),()=>giveBattle("flee"),"flag"));
  }else if(g.ph===0){
    const due=recruiting(g);
    title=tr("À vous de jouer","Your turn");
    if(full!==undefined){text=tr("Cette compagnie est pleine : scindez-la avant de lancer le dé.","This warband is full: split it before rolling.");main=[Btn(tr("Scinder","Split"),()=>{pick(full);setParting(half(g.w[full]))},"main","split")]}
    else{main=[Btn(tr("Lancer le dé","Roll the die"),roll,"main",Face(5,"in"))];if(!desk&&own&&canSplit(g,cur))main.push(Tool(tr("Scinder","Split"),()=>setParting([]),"split"))}
    if(due.length)text=tr("Votre défense a tenu : elle peut recruter.","Your defence held: it may recruit.");
  }else if(g.ph===1&&aimed!==null){
    title=nm(LAND[aimed]);
    text=(P[aimed].tp?tr("Téléportation, grâce au 6. ","Teleport, thanks to the 6. "):"")+(rival?tr("Compagnie ennemie de ","Enemy warband of ")+rival.c.length+tr(". Y aller lance un combat.",". Going there starts a battle.")+(joins.length?tr(" Si vous gagnez, recrues en couleur :"," If you win, recruits in color:"):""):joins.length>1?tr("Recrues possibles en couleur, une au choix :","Possible recruits in color, one of your choice:"):joins.length?tr("Recrue possible en couleur :","Possible recruit in color:"):tr("Pas de recrue ici : ","No recruit here: ")+(w.c.length>=cap(g)?tr("compagnie pleine.","warband full."):tr("aucune créature de cette case.","no creature from this land.")));
    main=[Btn(rival?tr("Attaquer","Attack"):tr("Y aller","Go there"),march,"main",rival?"fight":"foot"),Tool(tr("Annuler","Cancel"),()=>setAim(null),"close")];
  }else if(g.ph===1){
    const stop=mayStop(g);title=h("span",{className:"with-die"},tr("Avancez de ","Move ")+g.roll,Face(g.roll,"in"));
    text=!moving.length?tr("Aucun déplacement possible.","No legal move."):stop?tr("Bougez une autre compagnie, ou terminez.","Move another warband, or finish."):tr("Touchez une case verte pour voir ses recrues, puis encore pour y aller.","Tap a green land to see its recruits, then again to go there.")+(Object.values(P).some(p=>p.tp)?tr(" En violet : téléportation, grâce au 6."," Purple: teleport, thanks to the 6."):"");
    if(stop)main=[Btn(tr("Terminer les déplacements","Finish moving"),()=>act(endMove),"main")];
  }else if(g.ph===2){
    title=tr("Combat !","Battle!");text=tr("Choisissez le combat à livrer.","Choose the battle to fight.");
    lines=engs(g).map(i=>h("button",{key:i,className:"btn main",onClick:()=>{pick(null);act(n=>fight(n,i))}},Emblem(g.w[i]),h("span",null,tr("Combattre : ","Fight: ")+nm(LAND[g.w[i].h])),Icon("fight")));
  }else{
    title=recruiting(g).length?tr("Recrutez","Recruit"):tr("Fin du tour","End of turn");text=recruiting(g).length?tr("Une créature par compagnie qui a bougé.","One creature for each warband that moved."):"";
    main=[Btn(tr("Terminer le tour","End turn"),()=>{pick(null);act(endTurn)},recruiting(g).length?"":"main")];
  }
  const offers=!wait&&!b&&(g.ph===0||g.ph===3)&&recruiting(g).map(([i,l])=>h("div",{key:"o"+i,className:"offer"},Emblem(g.w[i]),h("div",{className:"tiles"},l.slice().sort((x,y)=>val(g,y,seat)-val(g,x,seat)).map(c=>h(Tile,{key:c,n:c,tag:"+",click:()=>act(n=>recruit(n,i,c))})))));
  // say why a warband that moved gets nobody
  const none=!wait&&!b&&g.ph===3&&mine.filter(i=>g.w[i].m&&!g.w[i].r&&!recruits(g.w[i],LAND[g.w[i].h],cap(g)).length).map(i=>h("p",{key:"n"+i,className:"hidden-band soft"},Emblem(g.w[i]),h("span",null,nm(LAND[g.w[i].h])+tr(" : pas de recrue, ",": no recruit, ")+(g.w[i].c.length>=cap(g)?tr("compagnie pleine.","warband full."):tr("aucune créature de cette case.","no creature from this land.")))));
  const calls=!wait&&!b&&calling(g).map(([i,k,c])=>h("button",{key:"c"+i+k+c,className:"btn",onClick:()=>act(n=>callAngel(n,i,k,c))},Emblem(g.w[i]),h("span",null,tr("Appeler : ","Summon: ")+nm(c)),Emblem(g.w[k])));
  if(onMap){title=tr("Combat en cours","Battle under way");text=nm(b.land)+tr(", manche ",", round ")+b.round+tr(" sur "," of ")+lastRound(g)+".";lines=[];main=desk?[]:[Btn(tr("Retour au combat","Back to the battle"),()=>setMapped(false),"main","fight")]}// on computers the button is at the top
  // the steps at the top: those of the turn on the map, those of the round in a battle, in the color of the side that acts
  // splitting is always there, and it is a button when the player can do it: before the roll. Rolling is part of moving
  const cuts=!wait&&!busy&&!b&&g.ph===0?mine.filter(i=>canSplit(g,i)):[],blow=busy&&scenes[0].k==="hit"?scenes[0]:null;
  const cutNow=()=>{const i=full!==undefined?full:cuts.includes(cur)?cur:cuts[0];setAim(null);pick(i);setParting(full!==undefined?half(g.w[i]):[])};
  const stage=board?blow?blow.back?2:1:b.phase==="move"?0:b.striker===b.side?1:2:full!==undefined?0:g.ph<2?1:2,past=board?stage:g.ph>1?2:0;
  const steps=!over&&h("ol",{className:"steps"+(board?" of-battle":""),style:board?{"--who":COL[blow?blow.e[8]:me]}:undefined,"aria-label":board?tr("Étapes du combat","Battle steps"):tr("Étapes du tour","Turn steps")},(board?[b.phase==="move"&&b.first[b.side]?tr("Placer","Place"):tr("Bouger","Move"),tr("Attaquer","Strike"),tr("Riposter","Strike back")]:[tr("Scinder","Split"),tr("Bouger","Move"),tr("Recruter","Recruit")]).map((x,i)=>{
    const on=i===stage&&(board||g.ph!==2);
    return h("li",{key:i,className:on?"on":!board&&!i?cuts.length?"can":"no":i<past?"done":"","aria-current":on?"step":undefined},!board&&!i?h("button",{disabled:!cuts.length,title:tr("Avant de lancer le dé, une compagnie d’au moins 4 créatures peut se scinder.","Before the roll, a warband of 4 creatures or more can split."),onClick:cutNow},x):x)}));
  const enter=b&&!wait&&b.phase==="move"&&outside>0&&h("div",{className:"tiles"},tally(b.u.filter(u=>u.s===b.side&&!u.at).map(u=>u.n)).map(([n,count])=>{const i=b.u.findIndex(u=>u.s===b.side&&!u.at&&u.n===n);return h(Tile,{key:n,n,count,power:pow(g,b.u[i]),on:!!su&&!su.at&&su.n===n,click:()=>pick(i)})}));
  const shownU=b&&(b.u[look]||(!desk&&su&&su.at?su:null)),life=shownU?Math.max(0,pow(g,shownU)-shownU.dmg):0,its=shownU&&g.w[shownU.s?b.d:b.a];
  const about=shownU&&h("div",{key:"about",className:"about",style:{"--who":COL[its.o]}},h("span",{className:"mini"},Pic(shownU.n)),h("div",null,h("h3",null,nm(shownU.n),Emblem(its)),h("p",null,
    h("span",{className:life<pow(g,shownU)?"hurt":""},tr("Vie ","Health "),h("b",null,life+"/"+pow(g,shownU))),h("span",null,Icon("power"),tr("Attaque ","Attack "),h("b",null,pow(g,shownU)+tr(" dés"," dice"))),h("span",null,Icon("skill"),tr("Mouvement et défense ","Move and defence "),h("b",null,C[shownU.n][1])),traits(shownU.n).filter(t=>t[0]!=="lord").map(([k,t])=>h("span",{key:k},Icon(k),t)))));
  const kinds=b?HZ[b.land].kinds.filter(k=>shown(b,k)):[];

  // the main action of the moment comes in a box in the bottom panel, which does it by itself after the delay of the settings (still: never by itself).
  // pop: a window over the game, only for what matters most. off: boxes the player closed, by a tap on the map or on "not yet"; the panel then offers the same actions, without a delay
  let todo=null;const hide=id=>setOff(l=>[...l.slice(-9),id]),notYet=id=>[tr("Pas tout de suite","Not yet"),()=>hide(id)],did=!b&&g.ph===0?theirs:[];
  // the first box of the turn waits: a player who was away must have the time to look at what the other side did
  const offer=(id,s,ok,more)=>{todo={id,s:{k:"do",o:seat,g,did:did.length&&!desk?()=>setSheet({k:"log"}):null,...s},ok,later:[notYet(id)],...more};if(did.length)todo.still=1};
  // a window with several creatures to choose from: the best one is ready, a tap takes another
  const pickOne=(id,s,list,label,run,no,pop)=>{const k=choice[0]===id&&list[choice[1]]?choice[1]:0;offer(id,{...s,btn:label,extra:h("div",{className:"tiles"},list.map((x,i)=>h("div",{key:i,className:"pick"},h(Tile,{n:x.n,on:i===k&&list.length>1,click:()=>setChoice([id,i])}),x.w&&Emblem(x.w))))},()=>run(list[k]),{pop,later:[[no,()=>hide(id)]]})};
  const byWorth=l=>l.slice().sort((x,y)=>val(g,y,seat)-val(g,x,seat)).map(n=>({n}));
  if(onMap);
  else if(over){
    const bye=g.quit&&live;if(!tuto&&!practice)offer("over"+g.t,{o:g.win===2?seat:g.win,title,text,btn:bye?tr("Accueil","Home"):tr("Revanche","Rematch")},bye?()=>setHome(true):again,{still:1,pop:1,later:[!bye&&[tr("Accueil","Home"),()=>setHome(true)],[tr("Voir la carte","See the map"),()=>hide("over"+g.t)]].filter(Boolean)});
  }else if(!wait&&b){
    const id=[g.t,b.a,b.d,b.round,b.side,b.phase,b.striker].join("."),move=b.phase==="move",first=move&&b.first[b.side],back=!move&&b.striker!==b.side,small=tr("Combat, manche ","Battle, round ")+b.round+tr(" sur "," of ")+lastRound(g),its=g.w[(move?b.side:b.striker)?b.d:b.a];
    const help=move?canReinf(g):[],angels=move?callers(g):[],left=(k,l)=>l.length>0&&!off.includes(k+id);
    if(left("reinf",help))pickOne("reinf"+id,{small,w:its,title:tr("Un renfort arrive","Reinforcement"),text:tr("Votre défense tient bon : une créature peut vous rejoindre.","Your defence holds: one creature may join you.")},byWorth(help),tr("Faire venir","Bring in"),x=>act(n=>reinforce(n,x.n)),tr("Sans renfort","No reinforcement"),1);
    else if(left("angel",angels))pickOne("angel"+id,{small,w:its,title:tr("Appelez un ange","Summon an angel"),text:tr("Il quitte une autre compagnie pour rejoindre ce combat.","It leaves another warband to join this battle.")},angels.map(([k,n])=>({n,k,w:g.w[k]})),tr("Appeler","Summon"),x=>act(n=>callInBattle(n,x.k,x.n)),tr("Ne pas appeler","Do not summon"),1);
    else if(move&&!b.u.some(canAct))offer("done"+id,{small,w:its,title:tr("Déplacement terminé","Moves done"),text:outside?tr("Plus aucune créature ne peut entrer.","No other creature can enter."):tr("Toutes vos créatures ont joué.","All your creatures have moved."),btn:tr("Passer à l’attaque","Go on to the attack"),icon:"fight"},doneMoving,{still:first&&outside>0});
  }else if(!wait){
    const calls=calling(g),callId="call"+g.t+"."+calls.length,recs=recruiting(g).filter(([i])=>!off.includes("rec"+g.t+"."+i)),clash=g.ph===2?engs(g):[],can=mine.filter(i=>canSplit(g,i)),gone=mine.filter(i=>g.w[i].m).length;
    if(g.ph===0&&full!==undefined)offer("full"+g.t+"."+full,{w:g.w[full],title:tr("Compagnie pleine","Full warband"),text:tr("Scindez-la avant de lancer le dé.","Split it before rolling the die."),btn:tr("Scinder","Split"),icon:"split"},()=>{hide("full"+g.t+"."+full);pick(full);setParting(half(g.w[full]))});
    else if(calls.length&&!off.includes(callId))pickOne(callId,{w:g.w[calls[0][0]],title:tr("Appelez un ange","Summon an angel"),text:tr("Combat gagné : un ange d’une autre compagnie peut rejoindre celle-ci.","Battle won: an angel of another warband may join this one.")},calls.map(([i,k,n])=>({n,i,k,w:g.w[k]})),tr("Appeler","Summon"),x=>act(n=>callAngel(n,x.i,x.k,x.n)),tr("Ne pas appeler","Do not summon"),1);
    else if(recs.length&&(g.ph===3||g.ph===0)){const[i,l]=recs[0];pickOne("rec"+g.t+"."+i,{w:g.w[i],small:nm(LAND[g.w[i].h]),title:tr("Recrutez","Recruit"),text:g.ph?tr("Cette compagnie a bougé : elle gagne une créature.","This warband moved: it gains one creature."):tr("Votre défense a tenu : elle peut recruter.","Your defence held: it may recruit.")},byWorth(l),tr("Recruter","Recruit"),x=>act(n=>recruit(n,i,x.n)),tr("Ne pas recruter","Do not recruit"))}
    // a recruit left aside: the usual panel shows it with the next action, and no delay may lose it
    else if(recruiting(g).length);
    else if(g.ph===0){const id="roll"+g.t;offer(id,{k:"roll",ask:1,e:["roll",g.n[seat],0,seat]},roll,{later:tuto?[]:[can.length&&!desk?[tr("Scinder d’abord","Split first"),()=>{if(can.length>1)return hide(id);pick(can[0]);setParting([])}]:notYet(id)]})}
    // while another warband can move, the panel says so and nothing presses the player
    else if(g.ph===1&&mayStop(g)&&(tuto||!moving.length))offer("stop"+g.t+"."+gone,{title:moving.length?tr("Avez-vous fini de bouger ?","Done moving?"):tr("Déplacements terminés","Moves done"),text:moving.length?tr("L’autre compagnie peut aussi avancer de ","The other warband can also move ")+g.roll+".":gone?"":text,btn:tr("Terminer les déplacements","Finish moving")},()=>act(endMove));
    // a warband stands on an enemy: the window leads to the battle
    else if(clash.length){const id="clash"+g.t+"."+clash.length,i=clash[0];offer(id,{k:"battle",a:g.w[i],d:g.w[foeAt(g,g.w[i].h,g.p)]},()=>{pick(null);act(n=>fight(n,i))},{later:tuto?[]:[clash.length>1?[tr("Choisir un autre combat","Choose another battle"),()=>hide(id)]:notYet(id)]})}
    else if(g.ph===3)offer("end"+g.t,{title:tr("Fin du tour","End of turn"),text:none&&none.length?"":tr("Vous avez tout joué.","You have nothing left to do."),extra:!tuto&&none&&none.length>0&&(desk&&none.length>1?h("p",{className:"soft"},none.length+tr(" compagnies n’ont pas de recrue."," warbands get no recruit.")):h("div",{className:"why"},none)),btn:tr("Terminer le tour","End turn")},()=>{pick(null);act(endTurn)});
  }
  if(todo&&tuto&&tuto.pop)todo.later=[];
  const asking=!!todo&&!home&&!!session&&!scenes.length&&!sheet&&!parting&&!off.includes(todo.id)&&(!tuto||!!(tuto.pop||tuto.free));
  // what fills the bottom panel: what is happening, then what to do, else the usual panel
  const scene=busy&&scenes[0],ending=!!sheet&&["report","practiced"].includes(sheet.k),sum=ending&&sheet.turn&&!busy;// ending: a window that waits for the scenes
  const open=s=>{if(!ending)setSheet(s)};
  const timed=!!g.bot&&!tuto?pace:undefined,walker=scene&&scene.k==="walk"&&b&&b.u[scene.u];
  const play1=scene&&h(Scene,{key:"scene"+scene.id,s:scene,flat:!scene.pop,seat:duel?-1:seat,pause:scene.k==="battle"&&scene.pop?0:stay(scene,pause,timed),lead:timed?Math.min(1100,timed*550):0,auto:tuto?0:pause,hold:!!sheet&&!ending,skip,ok:()=>setScenes(l=>l.slice(1)),reveal:()=>setScenes(l=>l.length?[{...l[0],g:l[0].after},...l.slice(1)]:l)});
  const wait1=tuto||(todo&&todo.still)?0:pause,ask1=asking&&h(Scene,{key:todo.id,s:todo.s,flat:!todo.pop,seat,pause:wait1,auto:wait1,ok:todo.ok,tool:todo.tool,later:todo.later||[],note:tuto&&tuto.pop?tuto.x():undefined});
  const inPanel=play1&&!scene.pop?play1:sum?h(Scene,{key:"sum"+g.t,s:{k:"told",g,l:sheet.l,o:1-seat,title:tr("Son tour","Their turn")},flat:1,seat,pause:0,ok:()=>setSheet(null)}):asking&&!todo.pop?ask1:null;
  const whose=inPanel?inPanel===play1?ownerOf(scene):sum?1-seat:ownerOf(todo.s):over?g.win:me,band=COL[whose]||COL[me];
  // computers: what the player put aside comes back with one button, instead of a list in the card
  const again1=(k,l,t)=>l&&l.length>0&&Btn(t,()=>setOff(o=>o.filter(id=>!id.startsWith(k+g.t+"."))),"main");
  // computers: what a land gives is shown next to that land, off the other lands in reach
  const near=desk&&!b&&aimed!==null&&!busy&&!asking;
  useEffect(()=>{
    const e=card.current;if(!e||!near)return;let last="";
    const put=()=>{
      const land=document.querySelector(".goal.aimed");if(!land)return;const box=x=>x.getBoundingClientRect(),r=box(land),own=box(e),now=[r.left,r.top,r.width,own.width,own.height,innerWidth,innerHeight].map(Math.round)+"";if(now===last)return;last=now;
      const avoid=[...[...document.querySelectorAll(".goal:not(.aimed)")].map(x=>[x,3]),...[...document.querySelectorAll(".side button,.side .chip,.steps,.help,.zoom,.troops")].map(x=>[x,6])].map(([x,weight])=>{const q=box(x);return{left:q.left,right:q.right,top:q.top,bottom:q.bottom,weight}}),[x,y]=tutoPlace(r,[own.width,own.height],innerWidth,innerHeight,avoid);
      e.style.marginLeft=x+"px";e.style.marginTop=y+"px";
    };
    put();const t=setInterval(put,120);return()=>{clearInterval(t);e.style.marginLeft=e.style.marginTop=""};
  },[near,aimed,scale]);
  // a window in the middle says how the game or the battle ended: the panel does not say it again
  const blank=!busy&&((over&&asking)||(ending&&!sum));
  const dock=h("section",{ref:card,className:"dock"+(near?" near":"")+(blank?" blank":""),style:{"--who":band}},!desk&&steps,inPanel||[h("div",{key:"say"+(b?[b.phase,b.striker,me].join("."):""),className:"say"+(b&&!wait?" turn":"")},h("h2",null,title),text&&h("p",null,text)),h("div",{key:"scroll",className:"scroll"},over&&desk?null:desk?[lines,board&&(about||enter),aimed!==null&&peek]:[lines,board&&enter,board&&about,offers,none,calls,!(offers&&offers.length)&&(aimed!==null?peek:strip||foe),aimed===null&&news]),h("div",{key:"actions",className:"actions"},desk&&!over&&aimed===null&&[again1("call",calls,tr("Appeler un ange","Summon an angel")),again1("rec",offers,tr("Recruter","Recruit"))],main)]);
  // the map while a box is open: a tap moves on once the result is there, or closes the box to play by hand
  const touch=e=>{if(e.target.closest(".zoom,.guides,.help,.swap"))return;if(busy){e.stopPropagation();if(skip.current)skip.current()}else if(asking&&!todo.pop){if(tuto&&tuto.pop)e.stopPropagation();else hide(todo.id)}};
  const hitting=scene&&scene.k==="hit"&&b&&scene.e[12],acting=spotOf(g,scene);

  // ---- sheets
  const shut=()=>setSheet(null),keepPace=v=>{store("titan2Pace",""+v);setPace(v)};
  const modes=["beginner","medium","advanced"].filter(k=>k!=="advanced"||wide());
  const sheetView=()=>{
    const k=sheet.k;
    if(k==="new"){const solo=sheet.vs==="bot",auto=solo&&f.duel,hz=f.land===undefined?MODES[f.mode].hz:f.land,cfg={...MODES[f.mode],hz,back:auto||f.back?1:0,col:cols()};return h(Sheet,{title:solo?tr("Contre le bot","Against the bot"):tr("Partie en ligne","Online game"),close:shut,foot:Btn(tr("Commencer","Start"),()=>solo?playBot(f.level,cfg):playLive(cfg),"main")},
      h("div",{className:"modes",role:"group"},modes.map(m=>h("button",{key:m,className:m===f.mode?"on":"","aria-pressed":m===f.mode,onClick:()=>setF({...f,mode:m,land:undefined})},h("b",null,modeName(m)),h("span",null,modeText(m))))),
      solo&&Seg(tr("Difficulté","Difficulty"),f.level,v=>setF({...f,level:v}),[[0,tr("Facile","Easy")],[1,tr("Difficile","Hard")]]),
      solo&&Switch(tr("Deux bots s’affrontent","Two bots play each other"),f.duel,()=>setF({...f,duel:!f.duel})),
      auto?h("p",{className:"soft"},tr("Vous regardez la partie du côté du Bot 1. Ouvrez le menu pour faire une pause.","You watch the game from Bot 1’s side. Open the menu to pause.")):null,
      solo&&[Pace(pace,keepPace),h("p",{key:"pace",className:"soft"},pace?tr("Chaque action reste affichée ce temps-là. Touchez la carte pour passer plus vite. Modifiable en cours de partie.","Each action stays on the screen for that long. Tap the map to go faster. You can change it during the game."):tr("Rien n’avance sans vous : touchez la carte ou OK après chaque action.","Nothing moves on without you: tap the map or OK after each action."))],
      !solo&&h("p",{key:"join",className:"soft"},tr("Votre adversaire apporte son nom et sa couleur en ouvrant le lien.","Your opponent brings their name and color when they open the link.")),
      !auto&&[Seg(tr("Ripostes","Strikes back"),f.back?1:0,v=>setF({...f,back:v}),[[1,tr("Automatiques","Automatic")],[0,tr("À la main","By hand")]]),h("p",{key:"backs",className:"soft"},f.back?tr("Le jeu choisit la meilleure cible pour chaque riposte.","The game picks the best target for each strike back."):tr("Après l’attaque, chaque joueur choisit qui ses créatures frappent en retour.","After an attack, each player chooses whom their creatures strike back."))],
      Seg(tr("Terrain des combats","Battle terrain"),hz,v=>setF({...f,land:v}),[[0,tr("Aucun","None")],[2,"Obstacles"],[1,tr("Complet","Full")]]),h("p",{key:"lands",className:"soft"},[tr("Un plateau vide, le plus simple.","An empty board, the simplest."),tr("Tous les effets du jeu original : obstacles, murs, dunes, volcan, ronces…","All the effects of the original game: obstacles, walls, dunes, volcano, brambles…"),tr("Arbres, tourbières et falaises gênent les déplacements.","Trees, bogs and cliffs get in the way.")][hz]))}
    // the ranking, the same on every device. A tap on a line shows the player
    const kinds=[tr("Toutes","All"),tr("En ligne","Online"),tr("Contre bot","Bots")],tab=sheet.tab||0,offline=ranks==="off"&&h("p",{key:"off",className:"soft"},tr("Classement partagé injoignable pour l’instant : voici ce que cet appareil connaît.","The shared ranking cannot be reached for now: this is what this device knows."));
    if(k==="stats"){const l=ranking(results(),tab);return h(Sheet,{title:tr("Classement","Ranking"),close:shut},
      h("div",{className:"tabs",role:"tablist"},kinds.map((t,i)=>h("button",{key:i,role:"tab","aria-selected":tab===i,className:tab===i?"on":"",onClick:()=>setSheet({k,tab:i})},t))),
      l.length?h("table",{className:"ranks"},h("thead",null,h("tr",null,h("th",{scope:"col"},tr("Joueur","Player")),[tr("Parties","Games"),tr("Gagnées","Won"),tr("Perdues","Lost"),tr("Nulles","Draws"),tr("Tours","Rounds")].map(t=>h("th",{key:t,scope:"col"},t)))),
        h("tbody",null,l.map((r,i)=>h("tr",{key:r.k,className:r.k===myName().toLowerCase()?"mine":"",onClick:()=>setSheet({k:"profile",who:r.k,tab})},h("th",{scope:"row"},h("button",null,h("i",null,i+1),h("span",null,r.name))),h("td",null,r.games),h("td",{className:"good"},r.won),h("td",null,r.lost),h("td",null,r.draw),h("td",null,r.rounds)))))
      :h("p",null,ranks==="busy"?tr("Chargement…","Loading…"):tr("Aucune partie terminée pour l’instant.","No finished game yet.")),
      l.length>0&&h("p",{className:"soft"},tr("Touchez un joueur pour voir ses statistiques.","Tap a player to see their statistics.")),offline)}
    // a player: every game, online and against a bot, side by side, then each opponent
    if(k==="profile"){const all=results(),none={games:0,won:0,lost:0,draw:0,rounds:0},c=[0,1,2].map(t=>ranking(all,t).find(x=>x.k===sheet.who)||none),own=sheet.who===myName().toLowerCase(),foes=ranking(all,0,sheet.who).sort((x,y)=>y.games-x.games);
      return h(Sheet,{title:own?myName():c[0].name,close:()=>sheet.home?shut():setSheet({k:"stats",tab}),foot:own&&Btn(tr("Changer mon nom ou ma couleur","Change my name or color"),()=>setSheet({k:"myself"}),"quiet")},
        h("table",{className:"ranks split"},h("thead",null,h("tr",null,h("th",null),kinds.map(t=>h("th",{key:t,scope:"col"},t)))),h("tbody",null,[[tr("Parties jouées","Games played"),x=>x.games],[tr("Gagnées","Won"),x=>x.won],[tr("Perdues","Lost"),x=>x.lost],[tr("Nulles","Draws"),x=>x.draw],[tr("Victoires","Win rate"),x=>x.games?Math.round(100*x.won/x.games)+" %":"–"],[tr("Tours joués","Rounds played"),x=>x.rounds]].map(([t,v])=>h("tr",{key:t},h("th",{scope:"row"},t),c.map((x,i)=>h("td",{key:i},v(x))))))),
        foes.length>0&&h("h3",null,tr("Face à chaque adversaire","Against each opponent")),
        foes.map(x=>h("p",{key:x.k,className:"versus-line"},x.bot&&Icon("bot"),h("b",null,x.name),h("span",null,x.lost+tr(x.lost>1?" gagnées":" gagnée"," won")+" · "+x.won+tr(x.won>1?" perdues":" perdue"," lost")+(x.draw?" · "+x.draw+tr(x.draw>1?" nulles":" nulle",x.draw>1?" draws":" draw"):"")))),offline)}
    if(k==="myself")return h(Sheet,{title:tr("Mon profil","My profile"),close:shut},h(ProfileForm,{label:tr("Enregistrer","Save"),go:shut}),h("p",{className:"soft"},tr("Un autre nom est un autre profil : les résultats déjà notés restent à l’ancien nom. La couleur sert à partir de la prochaine partie.","Another name is another profile: the results already kept stay under the old name. The color is used from the next game on.")));
    if(k==="invite")return h(Sheet,{title:tr("Invitez votre adversaire","Invite your opponent"),close:shut,foot:Btn(copied?tr("Lien copié","Link copied"):tr("Envoyer le lien","Send the link"),copy,"main","online")},h("p",null,tr("Envoyez ce lien une seule fois. Ensuite, chaque tour arrive tout seul sur les deux appareils.","Send this link once. After that every turn shows up by itself on both devices.")),h("p",{className:"soft"},tr("Gardez-le privé : il donne accès à la partie.","Keep it private: it gives access to the game.")),g.pk?h("p",{className:"soft"},tr("Ce lien apporte aussi les images sur l’autre appareil.","This link also brings the pictures to the other device.")):LOCAL&&pics.current&&h("p",{className:"bad"},tr("Les images n’ont pas pu être envoyées : l’autre appareil verra les dessins.","The pictures could not be sent: the other device will show the drawings.")),copied&&h("textarea",{readOnly:true,rows:3,value:copied,"aria-label":tr("Lien d’invitation","Invite link"),onFocus:e=>e.target.select()}));
    if(k==="share"){const key=packKey();return h(Sheet,{title:tr("Partager le jeu","Share the game"),close:shut,foot:!sheet.busy&&Btn(copied?tr("Lien copié","Link copied"):tr("Envoyer le lien","Send the link"),()=>{const l=[key&&"p="+key,f.learn&&"tuto"].filter(Boolean).join("&");send(page()+(l&&"#"+l))},"main","online")},sheet.busy?h("p",null,tr("Préparation des images…","Preparing the pictures…")):[h("p",{key:"a"},tr("Ce lien ouvre l’accueil du jeu, pour jouer contre le bot autant qu’on veut.","This link opens the home page of the game, to play against the bot as much as you like.")),h("p",{key:"b",className:key?"soft":"bad"},key?tr("Il apporte aussi les images. Gardez-le entre vous.","It also brings the pictures. Keep it between you."):tr("Sans les images : cet appareil ne peut pas les envoyer.","Without the pictures: this device cannot send them.")),h("div",{key:"learn"},Switch(tr("Commencer par le tutoriel","Start with the tutorial"),f.learn,()=>{setCopied("");setF({...f,learn:!f.learn})}),h("p",{className:"soft"},f.learn?tr("Il passe avant la première partie. On peut le sauter.","It comes before the first game. It can be skipped."):tr("Le tutoriel reste offert sur l’accueil.","The tutorial stays available on the home page."))),copied&&h("textarea",{key:"c",readOnly:true,rows:3,value:copied,"aria-label":tr("Lien du jeu","Game link"),onFocus:e=>e.target.select()})])}
    if(k==="wait")return h(Sheet,{title:tr("Création de la partie…","Creating the game…")});
    if(k==="error")return h(Sheet,{title:tr("Partie non créée","Game not created"),close:shut},h("p",null,sheet.deny?tr("La base de données a refusé la partie. Vérifiez ses règles.","The database refused the game. Check its rules."):tr("La base de données ne répond pas. Vérifiez votre connexion, puis réessayez.","The database does not answer. Check your connection, then try again.")));
    if(k==="report")return h(Sheet,{title:tr("Résultat","Result"),foot:Btn(tr("Continuer","Continue"),shut,"main")},sheet.l.map((e,i)=>h(Said,{key:i,e,seat})));
    if(k==="ended")return h(Sheet,{title:tr("Partie terminée","Game over"),close:shut,foot:Btn(tr("Fermer","Close"),shut,"main")},h("p",null,sheet.n[0]+tr(" a abandonné. Victoire : "," gave up. Winner: ")+sheet.n[1]+"."));
    if(k==="ask")return h(Sheet,{title:sheet.title,close:shut,foot:[Btn(sheet.yes,sheet.go,"main"),Btn(tr("Annuler","Cancel"),shut,"quiet")]},h("p",null,sheet.text));
    if(k==="creature")return h(Sheet,{title:nm(sheet.n),close:sheet.from?()=>setSheet({k:sheet.from}):shut},h(Creature,{n:sheet.n}));
    if(k==="creatures")return h(Sheet,{title:tr("Guide des créatures","Creature guide"),close:shut,big:true},h("p",{className:"legend"},h("span",null,Icon("power"),tr("à gauche : force (dés et vie)","left: power (dice and health)")),h("span",null,Icon("skill"),tr("à droite : habileté (déplacement et précision)","right: skill (movement and accuracy)")),h("span",null,Icon("fly"),tr("vole","flies")),h("span",null,Icon("shoot"),tr("tire","shoots")),h("span",null,Icon("magic"),tr("magie","magic"))),h("div",{className:"tiles all"},Object.keys(C).map(n=>h(Tile,{key:n,n,click:()=>setSheet({k:"creature",n,from:"creatures"})}))));
    if(k==="recruiting")return h(Sheet,{title:tr("Guide de recrutement","Recruiting guide"),close:shut,big:true},h(Recruiting));
    if(k==="fighting")return h(Sheet,{title:tr("Guide de combat","Battle guide"),close:shut,big:true},h(Fighting));
    if(k==="training")return h(Sheet,{title:tr("S’entraîner au combat","Battle practice"),close:shut,foot:Btn(tr("Commencer","Start"),startPractice,"main","fight")},h("p",null,tr("Un seul combat contre le bot facile, avec deux compagnies tirées au hasard.","A single battle against the easy bot, with two random warbands.")),Switch(tr("Avec des obstacles","With obstacles"),f.hz,()=>setF({...f,hz:!f.hz})));
    if(k==="practiced"){const e=sheet.l.find(x=>x[0]==="win"||x[0]==="draw")||[],won=e[0]==="win"&&e[5]===seat;return h(Sheet,{title:e[0]!=="win"?tr("Égalité","Draw"):won?tr("Combat gagné !","Battle won!"):tr("Combat perdu","Battle lost"),close:endPractice,foot:[Btn(tr("Autre combat","Another battle"),startPractice,"main","fight"),Btn(tr("Accueil","Home"),endPractice,"quiet")]},sheet.l.map((e,i)=>h(Said,{key:i,e,seat})))}
    if(k==="moving")return h(Sheet,{title:tr("Guide de mouvement","Movement guide"),close:shut,big:true},h(Moving));
    if(k==="terrain")return h(Sheet,{title:tr("Terrain : ","Land: ")+nm(b.land),close:shut},kinds.map(x=>h("p",{key:x},h("b",null,hzName(x))," — ",hzText(x),NATIVE[x]&&x!=="volcano"?" "+tr("Natifs : ","Natives: ")+NATIVE[x].map(nm).join(", ")+".":"")));
    if(k==="log")return h(Sheet,{title:tr("Dernières actions","Latest actions"),close:shut},h("p",{className:"soft"},tr("Les deux derniers tours. La plus récente est en haut.","The last two rounds. The most recent is at the top.")),rounds(g).map(r=>h("section",{key:r.n,className:"feed"},h("h3",{className:"round-line"},tr("Tour ","Round ")+r.n),r.l.map((e,i)=>h(Said,{key:i,e,seat,brief:1})))));
    // three pages, one at a time: everything stays in sight on a phone, without scrolling
    if(k==="settings"){const page=sheet.page||0;return h(Sheet,{title:tr("Configurations","Settings"),close:shut},
      h("div",{key:"tabs",className:"tabs",role:"tablist"},[["gear",tr("Globale","General")],["die",tr("Jeu","Game")],["sound",tr("Son","Sound")]].map(([icon,t],i)=>h("button",{key:i,role:"tab","aria-selected":page===i,className:page===i?"on":"",onClick:()=>setSheet({k:"settings",page:i})},Icon(icon),t))),
      h("div",{key:page,className:"page",role:"tabpanel"},page===0?[Seg(tr("Langue","Language"),lang,setLang,[["fr","Français"],["en","English"]]),Seg(tr("Créatures","Creatures"),pack[0]===2?2:1,v=>{if(v===2&&!pics.current)return setSheet({k:"nopics"});store("titan2Drawn",v===1?"1":null);paint()},[[2,tr("Images","Pictures")],[1,tr("Dessins","Drawings")]]),desk&&Seg(tr("Taille des icônes","Icon size"),ui,v=>{store("titan2Size",""+v);setUi(v)},[1,1.15,1.3,1.5].map(v=>[v,Math.round(v*100)+" %"]))]
      :page===1?[!home&&!!g.bot&&!tuto&&Pace(pace,keepPace),Seg(tr("Jouer pour moi après","Act for me after"),pause,v=>{store("titan2Pause",v===0?"0":""+v);setPause(v)},[[3,"3 s"],[5,"5 s"],[10,"10 s"],[0,tr("Jamais","Never")]]),h("p",{key:"note",className:"soft"},tr("Après ce délai, l’action proposée se fait toute seule. « Jamais » : rien ne se fait sans vous. Touchez la carte pour arrêter le délai. Au début de votre tour, rien ne presse : le jeu vous attend.","After this time the action offered is done by itself. “Never”: nothing happens without you. Tap the map to stop the clock. At the start of your turn there is no rush: the game waits for you."))]
      :[h(Track,{key:"track"}),h(Volume,{key:"music",label:tr("Musique","Music"),kind:"music"}),h(Volume,{key:"fight",label:tr("Combats","Battles"),kind:"fight"}),h(Volume,{key:"ui",label:"Interface",kind:"ui"})]));}
    if(k==="nopics")return h(Sheet,{title:tr("Images pas encore reçues","Pictures not received yet"),close:()=>setSheet({k:"settings"}),foot:Btn(tr("Fermer","Close"),()=>setSheet({k:"settings"}),"main")},h("p",null,tr("Cet appareil n’a que les dessins. Il recevra les images en ouvrant le lien d’une partie créée sur un appareil qui les a déjà, puis il les gardera.","This device only has the drawings. It gets the pictures by opening the link of a game made on a device that has them, then keeps them.")));
    const item=(t,go,icon)=>Btn(t,go,"row",icon);
    if(tuto)return h(Sheet,{title:"Menu",close:shut},h("nav",null,item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),h("hr",{key:"a"}),item(tr("Quitter le tutoriel","Leave the tutorial"),quitTuto,"flag")));
    if(practice)return h(Sheet,{title:"Menu",close:shut},h("nav",null,!desk&&item(tr("Guide de combat","Battle guide"),()=>setSheet({k:"fighting"}),"fight"),!desk&&item(tr("Guide des créatures","Creature guide"),()=>setSheet({k:"creatures"}),"dragon"),item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),h("hr",{key:"a"}),item(tr("Autre combat","Another battle"),startPractice,"undo"),item(tr("Quitter l’entraînement","Leave practice"),endPractice,"flag")));
    return h(Sheet,{title:"Menu",close:shut},h("nav",null,
      item(tr("Accueil","Home"),()=>{setSheet(null);setHome(true)},"home"),
      item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),
      live&&!g.quit&&item(tr("Copier le lien de la partie","Copy game link"),()=>{setCopied("");setSheet({k:"invite"})},"online"),
      // computers have them under "?"
      !desk&&[h("hr",{key:"a"}),
      item(tr("Guide des créatures","Creature guide"),()=>setSheet({k:"creatures"}),"dragon"),
      item(tr("Guide de recrutement","Recruiting guide"),()=>setSheet({k:"recruiting"}),"recruit"),
      item(tr("Guide de mouvement","Movement guide"),()=>setSheet({k:"moving"}),"foot"),
      item(tr("Guide de combat","Battle guide"),()=>setSheet({k:"fighting"}),"fight")],
      !over&&h("hr",{key:"b"}),
      b&&!wait&&item(tr("Abandonner ce combat","Concede this battle"),()=>giveBattle("yield"),"fight"),
      !over&&(!live||synced)&&item(tr("Quitter la partie","Leave the game"),giveUp,"flag")));
  };

  // splitting: two groups, tap a creature to send it to the other one
  const group=(t,go)=>h("section",{className:"group"},h("h3",null,t,h("small",null,w.c.filter((_,i)=>parting.includes(i)===go).length)),h("div",{className:"tiles"},w.c.map((n,i)=>parting.includes(i)===go&&h(Tile,{key:i,n,power:n==="titan"?power(g,n,w.o):0,click:()=>setParting(go?parting.filter(x=>x!==i):[...parting,i])}))));
  const cutting=parting&&w&&h(Sheet,{title:tr("Scinder la compagnie","Split the warband"),close:()=>setParting(null),foot:[h("button",{key:"ok",className:"btn main",disabled:!splitOk(g,cur,parting),onClick:()=>{act(n=>splitBand(n,cur,parting));setOff([])}},tr("Scinder","Split")),Btn(tr("Annuler","Cancel"),()=>setParting(null),"quiet")]},h("p",null,tr("Touchez une créature pour la changer de groupe.","Tap a creature to move it to the other group.")),group(tr("Restent","Stay"),false),group(tr("Partent","Leave"),true),h("p",{className:"soft"},isRaw(g,w)?tr("Deux moitiés égales, avec un seigneur dans chacune.","Two equal halves, with one lord in each."):tr("Au moins 2 créatures par groupe.","At least 2 creatures in each group.")));

  if(home||!session){
    const solo=savedBot(),pair=savedLive();
    return h("div",{className:"home"},h("div",{className:"brand"},h("div",{className:"crest"},Pic("titan")),h("h1",null,"REACTitan"),h("button",{className:"myself",title:tr("Mon profil","My profile"),onClick:()=>setSheet({k:"profile",who:myName().toLowerCase(),home:1})},h("i",{style:{background:PALETTE[myColor()][0]}}),h("b",null,myName()),h("span",null,tr("Mon profil","My profile")))),
      h("div",{className:"choices"},solo&&solo.win===null&&Btn(tr("Continuer contre le bot","Continue against the bot"),()=>resume("bot"),"main","bot"),pair&&Btn(tr("Continuer la partie en ligne","Continue the online game"),()=>resume("live"),"main","online"),
        Btn(tr("Jouer une partie à deux","Play a two-player game"),()=>play("live"),solo&&solo.win===null||pair?"":"main","online"),Btn(tr("Jouer contre un bot","Play against a bot"),()=>play("bot"),"","bot"),Btn(tr("Tutoriel","Tutorial"),()=>startTuto(),"","learn"),Btn(tr("S’entraîner au combat","Battle practice"),()=>setSheet({k:"training"}),"","fight"),h("div",{key:"apart",className:"apart"},Btn(tr("Classement","Ranking"),()=>setSheet({k:"stats"}),"","rank"),Btn(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"","gear"))),
      h("div",{className:"links"},h("button",{onClick:shareGame},tr("Partager le jeu","Share the game"))),sheet&&h(React.Fragment,{key:sheet.k+(sheet.n||"")},sheetView()));
  }
  const chip=o=>h("div",{key:o,className:"chip"+(!over&&me===o?" on":""),style:{"--who":COL[o]},title:g.n[o]+tr(" : "," : ")+g.s[o]+" points"},h("span",null,g.n[o]),h("i",{"aria-hidden":true},initials(g.n[o])),h("b",null,g.s[o]));
  const fightName=b&&tr("Combat ","Battle ")+b.round+"/"+lastRound(g);
  const swap=b&&!tuto&&!practice&&h("button",{key:"swap",className:"swap",title:onMap?tr("Retour au combat","Back to the battle"):tr("Voir la carte","See the map"),"aria-label":onMap?tr("Retour au combat","Back to the battle"):tr("Voir la carte","See the map"),onClick:()=>{setOpened(null);setMapped(!onMap)}},Icon(onMap?"fight":"map"),h("span",null,onMap?tr("Retour au combat","Back to the battle"):tr("Voir la carte","See the map")));
  const round=Math.floor(g.t/2)+1,truce=g.t<2*g.cfg.truce;
  return h("div",{className:"game"+(board?" in-battle":"")+(g.cfg.size===BIG?" original":""),style:desk?{"--crew":crewSize(g,tall,scale)}:undefined},
    desk&&steps,desk&&swap,
    // on computers a column on the right: each player above their warbands. On phones a thin bar, then a row of warbands
    h("aside",{className:"side"},h("header",{className:"top"},h("button",{className:"x",onClick:()=>open({k:"menu"}),"aria-label":"Menu",title:"Menu"},Icon(desk?"gear":"menu")),chip(seat),h("div",{className:"round"},board&&h("span",{className:"fight-round"},fightName,h("small",null,nm(b.land))),h("span",{className:"game-round"},tr("Tour ","Round ")+round,h("small",null,truce?tr("Trêve","Truce"):""))),chip(1-seat)),crew),
    live&&net!=="ok"&&h("div",{className:"net "+net,role:"status"},({off:tr("Connexion… vos coups partiront au retour du réseau.","Connecting… your moves will be sent when the network is back."),deny:tr("La base de données refuse l’accès.","The database refuses access."),gone:tr("Partie introuvable. Elle vient peut-être d’une autre version.","Game not found. It may come from another version.")})[net]),
    h("main",{className:"stage",onClickCapture:touch},h(MapView,{points:b?[g.w[b.a],g.w[b.d]].filter(Boolean).map(x=>x.h):acting?[acting.at]:w?[w.h,...Object.keys(P).map(Number)]:[],draw:style=>h(World,{g,P,cur,ready:moving,tap,spot:b?{at:g.w[b.d].h,o:g.w[b.a].o}:acting,aimed,style})}),
      // the battle: the whole place, instead of the map
      board&&h("div",{className:"arena"},h(Field,{g,sel:hitting?hitting[0]:busy?-1:unit,look:walker||b.u[hitting?hitting[1]:look],from:walker?scene.from:null,moves:busy?[]:moves,aims:busy?[]:aims,hot:busy?[]:hot,ready:busy?()=>false:canAct,tap:tapHex}),kinds.length>0&&h("button",{className:"terrain",onClick:()=>setSheet({k:"terrain"})},tr("Effets du terrain","Terrain effects"))),
      desk&&h("button",{key:"help",className:"help",title:tr("Aide","Help"),"aria-label":tr("Aide","Help"),"aria-expanded":help,onClick:()=>setHelp(!help)},"?"),
      h("nav",{className:"guides"+(help||(tuto&&/^\.guides button/.test(tuto.at||""))?" open":""),"aria-label":tr("Guides","Guides"),onClick:()=>setHelp(false)},[board?["fighting","fight",tr("Combat","Battle")]:["moving","foot",tr("Mouvement","Movement")],["creatures","dragon",tr("Créatures","Creatures")],["recruiting","recruit",tr("Recrutement","Recruiting")],desk&&(board?["moving","foot",tr("Mouvement","Movement")]:["fighting","fight",tr("Combat","Battle")])].filter(Boolean).map(([k,icon,t])=>h("button",{key:k,title:t,"aria-label":t,onClick:()=>open({k})},Icon(icon))),h("button",{key:"log",className:"only",title:tr("Dernières actions","Latest actions"),"aria-label":tr("Dernières actions","Latest actions"),onClick:()=>open({k:"log"})},Icon("log"))),!desk&&(board||busy)&&swap),
    dock,troops,cutting,asking&&todo.pop&&ask1,play1&&scene.pop&&play1,sheet&&!sum&&!(busy&&ending)&&h(React.Fragment,{key:sheet.k+(sheet.n||"")},sheetView()),
    tuto&&h(Coach,{key:"coach"+step,step:tuto,aside,go:nextStep,end:after.current?Btn(tr("Commencer ma partie","Start my game"),()=>endTuto(),"main"):[Btn(tr("Jouer contre un bot","Play against a bot"),()=>endTuto({vs:"bot"}),"main","bot"),Btn(tr("Accueil","Home"),()=>endTuto(),"quiet")]}));
}
if(typeof document!=="undefined"&&globalThis.ReactDOM)ReactDOM.createRoot(document.getElementById("root")).render(h(Door));
