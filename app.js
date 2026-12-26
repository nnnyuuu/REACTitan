// Screens: home, game (map or battle) and the sheets that slide over them.
const tally=l=>Object.entries(l.reduce((m,c)=>(m[c]=(m[c]||0)+1,m),{}));
const wide=()=>!globalThis.matchMedia||matchMedia("(min-width:900px)").matches;
const Btn=(label,onClick,cls,icon)=>h("button",{key:label,className:"btn "+(cls||""),onClick},icon&&(typeof icon==="string"?Icon(icon):icon),h("span",null,label));
// secondary actions: an icon with a short name under it on phones and a tooltip elsewhere, so that the bottom row always stays on one line
const Tool=(label,onClick,icon,short)=>h("button",{key:label,className:"btn tool",title:label,"aria-label":label,onClick},Icon(icon),h("small",{"aria-hidden":true},short||label));
const Switch=(label,on,flip)=>h("div",{className:"field-row",key:label},h("span",null,label),h("button",{className:"switch",role:"switch","aria-checked":!!on,"aria-label":label,onClick:flip},h("i")));
const Seg=(label,value,set,options)=>h("div",{className:"field-row",key:label},h("span",null,label),h("div",{className:"seg",role:"group","aria-label":label},options.map(([v,t])=>h("button",{key:v,className:v===value?"on":"","aria-pressed":v===value,onClick:()=>set(v)},t))));

// a player of the new game: a square of their color, then the name (row). A tap on the square opens the colors; the one of the other player cannot be taken
const Player=(o,f,setF,name,row)=>h("div",{className:"player",key:"player"+o},h("div",{className:"player-row"},
  h("button",{className:"swatch",style:{background:PALETTE[f.col[o]][0]},"aria-expanded":f.pal===o,"aria-label":tr("Couleur : ","Color: ")+name+", "+colorName(f.col[o]),title:tr("Changer la couleur","Change the color"),onClick:()=>setF({...f,pal:f.pal===o?null:o})}),row),
  f.pal===o&&h("div",{className:"swatches",role:"group","aria-label":tr("Couleur : ","Color: ")+name},PALETTE.map(([c],k)=>h("button",{key:k,className:"swatch"+(k===f.col[o]?" on":""),style:{backgroundColor:c},disabled:k===f.col[1-o],"aria-pressed":k===f.col[o],"aria-label":colorName(k),title:colorName(k),onClick:()=>setF({...f,col:f.col.map((x,i)=>i===o?k:x),pal:null})}))));

// ---- what happened
const Hits=(rolls,need)=>h("span",{className:"dice"},[...rolls].map((v,i)=>Face(+v,(+v>=need?"ok":"miss")+" pop",i)));
const real=e=>e[0]!=="turn"&&e[0]!=="quick";// "quick": only in games saved by an older version
// the log, newest first, cut into rounds (one turn of each player)
function rounds(g){let t=g.t;const out=[];g.log.forEach(e=>{if(!real(e))return t--;const n=Math.floor(t/2)+1,last=out[out.length-1];if(last&&last.n===n)last.l.push(e);else out.push({n,l:[e]})});return out}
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
  if(k==="step")return h("div",{className:"event"},mark,Icon("foot"),h("div",null,Who(a,c),tr(" bouge : "," moves: "),h("b",null,tally(b).map(([n,x])=>nm(n)+(x>1?" × "+x:"")).join(", "))));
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

// one line of any list of actions, always full width: the player of this device on the left, the other on the right
const Said=({e,seat,brief})=>{const o=e[OWNER[e[0]]];return h("div",{className:"said"+(o===seat?" mine":o===1-seat?" theirs":""),style:{"--who":COL[o]}},h(Happened,{e,brief}))};

// ---- scenes: what happens is shown one thing at a time (a roll of the dice, a change of turn), each with the board as it was then
const FIGHT=["hit","step"];
let sceneNo=0;
const turnScene=g=>({id:++sceneNo,k:"turn",g});
// the other side starts a battle: l is what it did on the map before
const battleScene=(from,to,l)=>({id:++sceneNo,k:"battle",g:from,a:to.w[to.b.a],d:to.w[to.b.d],l:l.filter(e=>["move","split","rec","sum","win","draw"].includes(e[0])).slice(-6)});
// deeds: also one window for each other action (the bot’s)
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
function Scene({s,seat,ok,pause,auto,reveal,later,tool,note}){
  const g=s.g,b=g.b,hit=s.k==="hit",die=s.k==="roll",own=(hit||die)&&s.e[hit?8:3]===seat,btn=useRef(null),[phase,setPhase]=useState(hit?0:die?own&&!s.ask?1:0:2),[,spin]=useState(0),[away,setAway]=useState(()=>typeof document!=="undefined"&&!!document.hidden),run=useRef(null);// 0 to roll, 1 rolling, 2 result
  const secs=away?0:phase===0?own?auto||0:0:phase===2?pause||0:0;// nothing happens by itself while the page is hidden
  useEffect(()=>{btn.current&&btn.current.focus({preventScroll:true});const f=()=>setAway(!!document.hidden);document.addEventListener("visibilitychange",f);return()=>document.removeEventListener("visibilitychange",f)},[]);
  useEffect(()=>{
    if(phase===0&&!own){const t=setTimeout(()=>setPhase(1),1100);return()=>clearTimeout(t)}
    if(phase===1){const i=setInterval(()=>spin(x=>x+1),90),t=setTimeout(()=>{reveal();setPhase(2)},900);return()=>{clearInterval(i);clearTimeout(t)}}
    if(secs){const t=setTimeout(()=>run.current(),secs*1000);return()=>clearTimeout(t)}
  },[phase,secs]);
  const go=()=>phase===0?s.ask?ok():setPhase(1):phase===2?ok():undefined;run.current=go;
  const box=(o,label,...x)=>h("div",{className:"veil mid"+(later?" late":""),onClick:phase===2&&!["battle","do"].includes(s.k)?ok:undefined},h("div",{className:"scene "+s.k+(die&&own&&!s.ask?" mine":""),role:"dialog","aria-modal":true,"aria-label":label,style:{"--who":COL[o]},onClick:e=>e.stopPropagation()},...x,h("div",{className:"row"},h("button",{className:"btn main",ref:btn,"aria-disabled":phase===1||(phase===0&&!own),onClick:go},s.k==="do"?[s.icon&&h(React.Fragment,{key:"i"},Icon(s.icon)),h("span",{key:"t"},s.btn)]:s.k==="battle"?[Icon("fight"),h("span",{key:"t"},tr("Au combat !","To battle!"))]:phase===2||!own||(die&&!s.ask)?"OK":die?tr("Lancer le dé","Roll the die"):tr("Lancer les dés","Roll the dice")),tool&&Tool(...tool)),(later||[]).map(([t,f])=>Btn(t,f,"quiet")),secs>0&&h("i",{key:"timer"+phase,className:"timer",style:{animationDuration:secs+"s"}})));
  if(hit){
    const[,name,a,t,need,rolls,hits,dead,o,sym,left,full]=s.e,title=s.back?tr("Riposte","Strikes back"):tr("Attaque","Attack");
    const card=(n,who)=>h("div",{className:"fighter",style:{"--who":COL[who]}},h("span",{className:"mini"},Pic(n)),h("b",null,nm(n)));
    return box(o,title,h("h2",null,Emblem({o,sym}),h("span",null,title,h("small",null,Who(o===seat?tr("Vous","You"):name,o)))),
      h("div",{className:"versus"},card(a,o),Icon("fight"),card(t,1-o)),
      h("p",{className:"soft"},rolls.length+tr(" dés. Chaque "," dice. Each ")+(need<6?need+tr(" ou plus"," or more"):"6")+tr(" est un coup réussi."," is a hit.")),
      phase===2?Hits(rolls,need):h("button",{className:"dice cup"+(phase||!own?" rolling":""),"aria-label":tr("Lancer les dés","Roll the dice"),onClick:go},[...rolls].map((_,i)=>phase?Face(1+Math.floor(Math.random()*6),"spin",i):Blank(i))),
      phase<2?h("p",{className:"outcome soft"},phase?"…":own?tr("Touchez les dés pour les lancer.","Tap the dice to roll them."):name+tr(" lance les dés…"," rolls the dice…")):h("p",{className:"outcome"},h("b",null,hits+tr(hits>1?" coups réussis":" coup réussi",hits===1?" hit":" hits")),h("span",null,dead.length?dead.map(nm).join(", ")+tr(dead.length>1?" : hors combat":" : hors combat"," slain"):nm(t)+tr(" : vie ",": health ")+left+"/"+full)));
  }
  if(s.k==="do")return box(s.o,s.title,s.small&&h("small",null,s.small),s.w&&Emblem(s.w),h("h2",null,s.title),(note||s.text)&&h("p",{className:note?"":"soft"},note||s.text),s.extra);
  if(s.k==="battle"){
    const{a,d}=s,title=seat>=0&&a.o!==seat?g.n[a.o]+tr(" vous attaque !"," attacks you!"):tr("Combat !","Battle!");
    const camp=w=>h("div",{className:"fighter"},Emblem(w),Who(w.o===seat?tr("Vous","You"):g.n[w.o],w.o),h("small",null,w.c.length+tr(w.c.length>1?" créatures":" créature",w.c.length>1?" creatures":" creature")));
    return box(a.o,title,h("h2",null,title),h("div",{className:"versus"},camp(a),Icon("fight"),camp(d)),
      note?h("p",null,note):h("p",{className:"soft"},tr("Terrain : ","Land: ")+nm(LAND[a.h])+". "+(d.o===seat?tr("Vous placez vos créatures en premier.","You place your creatures first."):g.n[d.o]+tr(" place ses créatures en premier."," places their creatures first."))),
      s.l&&s.l.length>0&&h("div",{className:"feed"},s.l.map((e,i)=>h(Said,{key:i,e,seat,brief:1}))));
  }
  if(s.k==="told"){const title=s.title||tr("Résultat","Result");return box(s.o===undefined?g.p:s.o,title,h("h2",null,h("span",null,title,s.o!==undefined&&h("small",null,Who(g.n[s.o],s.o)))),h("div",{className:"feed"},s.l.map((e,i)=>h(Said,{key:i,e,seat:seat<0?0:seat}))))}
  if(die){
    const[,name,v,o]=s.e,title=s.ask?tr("Lancez le dé","Roll the die"):tr("Lancer du dé","Roll of the die");
    return box(o,title,h("h2",null,h("span",null,title,h("small",null,Who(o===seat?tr("Vous","You"):name,o)))),
      note&&h("p",null,note),
      s.ask?h("button",{className:"dice cup","aria-label":tr("Lancer le dé","Roll the die"),onClick:go},Blank(0)):h("span",{className:"dice"},phase===2?Face(v,"ok pop"):phase?Face(1+Math.floor(Math.random()*g.cfg.die),"spin"):Blank(0)),
      phase<2?h("p",{className:"outcome soft"},phase?"…":s.ask?tr("Touchez le dé pour le lancer.","Tap the die to roll it."):name+tr(" lance le dé…"," rolls the die…")):h("p",{className:"outcome"},h("b",null,v),h("span",null,tr("Chaque compagnie qui bouge avance de ","Each warband that moves goes ")+v+tr(v>1?" cases.":" case.",v>1?" lands.":" land."))));
  }
  const o=actor(g),me=o===seat,side=b&&(b.phase==="move"?b.side:b.striker),w=b&&g.w[side?b.d:b.a],back=b&&b.phase==="strike"&&b.striker!==b.side;
  return box(o,g.n[o],h("small",null,b?tr("Combat, manche ","Battle, round ")+b.round+tr(" sur "," of ")+lastRound(g):tr("Tour ","Round ")+(Math.floor(g.t/2)+1)),
    w&&Emblem(w),h("h2",null,me?back?tr("À vous de riposter","Your turn to strike back"):tr("À vous de jouer","Your turn"):[tr("Au tour de ","The turn of "),Who(g.n[o],o)]),
    (b||seat>=0)&&h("p",{className:"soft"},!b?me?tr("Lancez le dé.","Roll the die."):tr("Votre tour est terminé.","Your turn is over."):back?tr("Chaque créature au contact peut riposter.","Each creature in contact can strike back."):me?b.first[b.side]?tr("Placez vos créatures, puis attaquez.","Place your creatures, then attack."):tr("Bougez vos créatures, puis attaquez.","Move your creatures, then attack."):tr("Ses créatures bougent, puis attaquent.","Their creatures move, then attack.")));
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
  [tr("Sur la carte","On the map"),tr("Chaque compagnie avance exactement du nombre du dé, sans demi-tour. Elle s’arrête dès qu’elle rencontre un ennemi, et l’attaque. Touchez une case entourée de vert (rouge : attaque, violet : téléportation). Au moins une compagnie doit bouger.","Each warband moves exactly the number rolled, without turning back. It stops as soon as it meets an enemy, and attacks. Tap a land outlined in green (red: attack, purple: teleport). At least one warband has to move.")],
  [tr("Tours","Towers"),tr("On entre dans une tour seulement depuis une case voisine, avec un 1 au dé, ou par téléportation. On ne la traverse jamais.","You enter a tower only from a land next to it, with a 1 on the die, or by teleport. You never pass through it.")],
  [tr("Scinder","Splitting"),tr("Une compagnie se scinde avant de lancer le dé. Les deux moitiés doivent ensuite se séparer, si c’est possible.","A warband splits before the die is rolled. The two halves then have to part, if they can.")],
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
// a game against the bot opened again at the start of the player's turn: the summary they may not have read
function unread(g){const l=g&&g.bot&&!g.bot.both&&g.win===null&&actor(g)!==g.bot.seat?theirTurn(g):[];return l.length&&(!g.b||l.some(e=>e[0]==="battle"))?{k:"report",l,bot:1}:null}
// the angels won with the points of a battle, from its "win" event: one every 100 points, an archangel every 500
function wonAngels(g,e){const n=Math.floor((g.s[e[5]]-e[2])/100);return[...Array(e[4]||0)].map((_,i)=>(n+i+1)%5?"angel":"archangel")}
function Sheet({title,close,big,children,foot}){
  const box=useRef(null);
  useEffect(()=>{const was=document.activeElement;box.current&&box.current.focus();const k=e=>{if(e.key==="Escape"&&close)close()};addEventListener("keydown",k);return()=>{removeEventListener("keydown",k);was&&was.focus&&was.focus()}},[]);
  return h("div",{className:"veil",onClick:close||undefined},h("div",{className:"sheet"+(big?" large":""),role:"dialog","aria-modal":true,"aria-label":title,tabIndex:-1,ref:box,onClick:e=>e.stopPropagation()},h("header",null,h("h2",null,title),close&&h("button",{className:"x",onClick:close,"aria-label":tr("Fermer","Close")},Icon("close"))),h("div",{className:"body"},children),foot&&h("footer",null,foot)));
}

function App(){
  const[lang,setLang]=useState(()=>store("lang")||"fr");LANG=lang;
  const after=useRef(null);// what the player wanted before a compulsory tutorial
  const[session,setSession]=useState(()=>{learnLink();const l=fromHash();if(mustLearn()){after.current=l?{live:1}:null;return{type:"tuto"}}if(l)return l;const bot=savedBot(),live=savedLive();if(store("titan2Last")==="bot"&&bot&&bot.win===null)return{type:"bot"};return live?{...live,type:"live"}:bot&&bot.win===null?{type:"bot"}:null});
  const[now,set]=useState(()=>(session&&session.type==="bot"&&savedBot())||(session&&session.type==="tuto"&&tutoGame(store("titan2Name")||tr("Joueur","Player")))||fresh(MODES.beginner,["",""]));
  const[home,setHome]=useState(!session),[synced,setSynced]=useState(false),[net,setNet]=useState("off");
  const[sel,pick]=useState(null),[parting,setParting]=useState(null),[sheet,setSheet]=useState(()=>session&&session.type==="bot"?unread(now):null),[feed,setFeed]=useState({k:0,l:[]}),[pack,setPack]=useState([0,0]),[copied,setCopied]=useState("");
  const[f,setF]=useState(()=>({mode:"beginner",level:0,a:store("titan2Name")||"",b:"",duel:false,learn:true,back:1,col:[0,1]})),[step,setStep]=useState(0),[look,setLook]=useState(null);
  const[scenes,setScenes]=useState([]),[off,setOff]=useState([]),[want,setWant]=useState(""),[choice,setChoice]=useState(["",0]),[pause,setPause]=useState(()=>+(store("titan2Pause")||10)),last=useRef(null);last.current=now;
  const g=scenes.length?scenes[0].g:now;// the game on the screen: late by the scenes still to show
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
  const gotKey=key=>{if(!key||key===packKey()||fetching.current===key)return;fetching.current=key;return fetchPack(key).then(usePack).finally(()=>{fetching.current=null})};
  const getPack=()=>{const m=PACKLINK.exec(location.hash);if(!m)return;history.replaceState(null,"",location.pathname+location.search);const k=gotKey(m[1]);if(k)k.catch(()=>setSheet({k:"lost"}))};
  useEffect(()=>{usePack(null);localPack().then(p=>p||loadPack()).then(p=>p&&usePack(p));getPack()},[]);
  useEffect(()=>{const fn=()=>{learnLink();getPack();const l=fromHash();if(mustLearn())return startTuto(l&&{live:1});if(l){clear();setSession({...l,at:Date.now()});setHome(false);setSheet(null)}};addEventListener("hashchange",fn);return()=>removeEventListener("hashchange",fn)},[]);

  const practice=!!session&&session.type==="practice";// one battle, never saved
  const live=session&&session.type==="live",seat=live?session.seat:0,over=g.win!==null;
  const duel=!!(session&&session.type==="bot"&&g.bot&&g.bot.both);// two bots play each other, seen from the first one's side
  const me=actor(g),wait=over||duel||me!==seat||(live&&!synced);
  const clear=()=>{hist.current=[];setOff([]);setWant("");setScenes([]);setLook(null);pick(null);setParting(null);setFeed({k:0,l:[]})};
  const show=all=>{const l=all.filter(real);return l.length&&setFeed(x=>({k:x.k+1,l}))};

  useEffect(()=>{
    if(!live)return;setSynced(false);setNet("off");
    wire.current=connect(session.code,(x,first)=>{
      const pics=gotKey(x.pk);if(pics)pics.catch(()=>{});
      if(x.quit){forget(session.code);if(first){clear();setSession(null);setHome(true);return setSheet({k:"ended",n:[x.n[1-x.win],x.n[x.win]]})}}
      const prev=last.current;last.current=x;
      pick(null);setParting(null);set(x);setSynced(true);
      if(prev.win!==null&&x.win===null)setOff([]);
      const moved=actor(x)!==actor(prev),k=first?0:Math.max(0,(moved||x.win!==null?x.news||0:x.acc||0)-(prev.acc||0)),ev=x.log.slice(0,k).reverse(),ends=ev.filter(e=>["win","draw"].includes(e[0]));
      const seen=!first?diceScenes(prev,x,ev):[];
      const whole=actor(x)===session.seat&&!x.b&&!x.ph?theirTurn(x):[],news=whole.length?whole:x.news?x.log.slice(0,x.news).filter(e=>real(e)&&(first||!FIGHT.includes(e[0]))).reverse():[];
      // the other player's turn is told in one popup, like the bot's; battles on the board are followed scene by scene
      const told=news.length>0&&(x.win!==null||(actor(x)===session.seat&&(first||(moved&&!(prev.b&&x.b)))));
      const result=!first&&prev.b&&ends.length>0,starts=!first&&!!x.b&&!prev.b&&x.w[x.b.a].o!==session.seat,report=result||(told&&!starts);
      if(starts)seen.push(battleScene(prev,x,news));
      if(!first&&moved&&x.win===null&&!report&&!starts&&(actor(x)!==session.seat||(!x.b&&x.ph)))seen.push(turnScene(x));
      if(seen.length)setScenes(s=>[...s,...seen]);
      if(result)setSheet({k:"report",l:told?news:ends});
      else if(report)setSheet(s=>s&&s.k==="invite"&&x.t<1?s:{k:"report",l:news,foe:1,fight:x.b&&x.b.round});
      else if(told||x.b||x.acc)show(x.log.slice(0,x.acc||x.news||0).reverse());
      else if(!first)setSheet(s=>s&&s.k==="invite"?null:s);
    },setNet);
    return()=>wire.current.close();
  },[live&&session.code,live&&session.seat,live&&session.at]);
  useEffect(()=>{document.title=!home&&session&&!wait?tr("● À vous de jouer","● Your turn"):"REACTitan"});

  // every move: change a copy, skip forced steps, save or send, and show what happened
  const act=fn=>{
    if(scenes.length)return;
    const n=clone(g),play=()=>{fn(n);settle(n)};if(tuto)tutoDice(n,play);else play();if(tuto&&!g.b&&n.b)before.current=g;if(live&&packKey())n.pk=n.pk||packKey();
    const add=Math.max(0,n.log.length-g.log.length),ev=n.log.slice(0,add).reverse(),botDid=g.bot&&!duel&&actor(g)===g.bot.seat,turn=actor(n)!==actor(g)&&n.win===null;
    n.acc=(g.acc||0)+add;if(turn||n.win!==null){n.news=Math.min(30,n.acc);n.acc=0}
    n.log=lately(n);
    set(n);setParting(null);
    // the card of the creature the other side just moved
    const walked=g.b&&n.b&&actor(g)!==seat&&g.b.u.length===n.b.u.length?n.b.u.findIndex((u,i)=>u.at+""!==g.b.u[i].at+""):-1;setLook(walked<0?null:walked);if(turn){pick(null);setCopied("")}
    if(live&&wire.current)wire.current.push(n);
    // no need to repeat what the player just did on the map
    show(ev.filter(e=>!(["move","split","step"].includes(e[0])&&e[OWNER[e[0]]]===seat)));
    const ends=ev.filter(e=>["win","draw"].includes(e[0])),seen=diceScenes(g,n,ev,duel||(g.bot&&actor(g)===g.bot.seat));
    // what the bot did on the map since its turn began; battles are followed scene by scene
    const theirs=g.bot&&actor(g)===g.bot.seat;hist.current=theirs?[...hist.current,...ev.filter(e=>real(e)&&!FIGHT.includes(e[0]))]:[];
    const starts=!!n.b&&!g.b&&(duel||actor(g)!==seat);
    let win=null;
    // two bots: everything is a scene that closes by itself
    if(starts){seen.push(battleScene(g,n,duel?[]:hist.current));hist.current=[]}
    else if(duel){if(ends.length)seen.push({id:++sceneNo,k:"told",g:n,l:ends})}
    else if(practice&&!n.b)win={k:"practiced",l:ends};
    else if(g.b&&ends.length){win={k:"report",l:ends};hist.current=[]}
    else if(botDid&&turn&&!n.b&&!n.ph&&theirTurn(n).length)win={k:"report",l:theirTurn(n),bot:1};
    else if(botDid&&turn&&hist.current.length&&!(g.b&&n.b))win={k:"report",l:hist.current,bot:1};
    else if(ends.length)win={k:"report",l:ends};
    if(turn&&!win&&!starts&&(duel||actor(n)!==seat||(n.b?tuto:n.ph)))seen.push(turnScene(n));
    if(seen.length)setScenes(seen);if(win)setSheet(win);
  };

  // the computer plays one action at a time so that it can be followed
  const bot=session&&(session.type==="bot"||(practice&&g.b))&&g.bot;
  useEffect(()=>{
    if(!bot||home||sheet||scenes.length||over||(!duel&&me!==bot.seat))return;
    const t=setTimeout(()=>act(n=>botStep(n,bot.level)),g.b?1300:1000);
    return()=>clearTimeout(t);
  },[g,home,!!sheet,scenes.length,session]);

  // ---- practice
  const startPractice=()=>{clear();setSession({type:"practice"});const x=practiceGame(store("titan2Name")||tr("Vous","You"),f.hz?2:0);set(x);setScenes(actor(x)===0?[]:[turnScene(x)]);setHome(false);setSheet(null)};
  const endPractice=()=>{clear();setSheet(null);setSession(null);setHome(true)};

  // ---- tutorial
  const startTuto=next=>{after.current=next||null;clear();setStep(0);setSession({type:"tuto"});set(tutoGame(store("titan2Name")||tr("Joueur","Player")));setHome(false);setSheet(null)};
  const endTuto=next=>{store("titan2Learn",null);store("titan2Learned","1");const w=after.current||next;after.current=null;clear();setStep(0);setSheet(null);if(w&&w.live&&savedLive()){setHome(false);const l=savedLive();setSession({...l,type:"live"});return}setSession(null);setHome(true);if(w&&w.vs)setSheet({k:"new",vs:w.vs})};
  const held=!!tuto&&(scenes.length>0||!!sheet&&["menu","settings","ask"].includes(sheet.k)),aside=held||(!!tuto&&!!tuto.pop&&!sheet&&!parting);// the tutorial waits behind these windows
  const quitTuto=()=>setSheet({k:"ask",title:tr("Quitter le tutoriel ?","Leave the tutorial?"),text:tr("Vous pourrez le refaire quand vous voulez, depuis l’accueil.","You can do it again whenever you like, from the home page."),yes:tr("Quitter","Leave"),go:()=>endTuto()});
  const nextStep=()=>{if(tuto.clear)pick(null);setStep(step+1)};
  useEffect(()=>{
    if(!tuto||held)return;
    // the bot's side of the battle; a lost battle starts again
    if(g.b&&actor(g)===1){if(sheet)return;const t=setTimeout(()=>act(tutoFoe),900);return()=>clearTimeout(t)}
    if(tuto.fight&&!g.b&&g.win===null){pick(null);setSheet(null);set(before.current);return setStep(TUTO.findIndex(s=>s.battle))}
    if(tuto.auto){if(sheet)return;const t=setTimeout(()=>{act(tuto.auto);setStep(step+1)},1300);return()=>clearTimeout(t)}
    if((tuto.skip&&tuto.skip(g))||(tuto.until&&tuto.until(g,{sel,sheet,parting})))setStep(step+1);
  },[g,sel,sheet,parting,step,!!tuto,scenes.length]);
  const play=vs=>mustLearn()?startTuto({vs}):setSheet({k:"new",vs});

  // ---- starting
  const names=other=>[f.a.trim(),other];
  const playBot=(level,cfg)=>{if(!f.duel)store("titan2Name",f.a.trim());const x=fresh(cfg,f.duel?["Bot 1","Bot 2"]:names(tr("Bot","Bot")+(level?tr(" difficile"," hard"):tr(" facile"," easy"))),{bot:{seat:1,level,...(f.duel?{both:1}:{})}});clear();store("titan2Last","bot");setSession({type:"bot"});set(x);setHome(false);setSheet(null);show(x.log)};
  const playLive=async cfg=>{
    if(LOCAL&&pics.current&&!packKey()){setSheet({k:"wait"});await sharePack(pics.current).catch(()=>{})}
    store("titan2Name",f.a.trim());const x=fresh(cfg,names(f.b.trim()),packKey()?{pk:packKey()}:{}),code=newCode();setSheet({k:"wait"});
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
  const resume=type=>{if(type==="bot"){const x=savedBot();if(!x)return;clear();store("titan2Last","bot");setSession({type});set(x);setSheet(unread(x))}else{const l=savedLive();if(!(live&&session.code===l.code)){clear();setSession({...l,type:"live"})}keepLive(l)}setHome(false)};

  // ---- map
  const b=g.b,mine=g.w.map((_,i)=>i).filter(i=>g.w[i].o===seat);
  const full=!wait&&!b&&g.ph===0?mine.find(i=>mustSplit(g,i)):undefined;
  const cur=b?-1:g.w[sel]?sel:full??(!wait&&g.ph===1?movable(g)[0]:undefined)??mine[0],w=g.w[cur],own=w&&w.o===seat;
  const P=!wait&&!b&&own&&g.ph===1?paths(g,cur):{},moving=!wait&&!b&&g.ph===1?movable(g):[];
  const roll=()=>act(n=>rollDie(n,tuto?tuto.die:1+Math.floor(Math.random()*n.cfg.die)));
  const tap=j=>{
    if(P[j]){pick(null);return act(n=>moveBand(n,cur,j))}
    const here=g.w.map((_,i)=>i).filter(i=>g.w[i].h===j);if(here.length)pick(here[(here.indexOf(cur)+1)%here.length]);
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
    setLook(i);if(canAct(u))pick(i);
  };
  // the strike to come, with the real numbers of the chosen creature
  const aimText=()=>{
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
  const giveUp=()=>setSheet({k:"ask",title:tr("Abandonner la partie ?","Give up the game?"),text:g.n[1-seat]+tr(" gagnera la partie."," will win the game."),yes:tr("Abandonner","Give up"),go:()=>{setSheet(null);act(n=>{n.b=null;n.win=1-seat;n.quit=1});if(live)forget(session.code);else store("titan2Bot",null);setHome(true)}});

  // ---- bottom panel
  const news=!scenes.length&&feed.l.length>0&&h("div",{className:"feed",key:"feed"+feed.k,"aria-live":"polite"},feed.l.slice(-3).map((e,i)=>h(Said,{key:i,e,seat})));
  const strip=own&&!b&&h("div",{className:"bands offer"},mine.length>1&&Emblem(w,"which"),h("div",{className:"tiles"},tally(w.c).map(([n,count])=>h(Tile,{key:n,n,count,power:n==="titan"?power(g,n,w.o):0,click:()=>setSheet({k:"creature",n})}))));
  const foe=w&&!own&&!b&&h("div",{className:"bands"},h("p",{className:"hidden-band"},Emblem(w),h("span",null,h("b",null,g.n[w.o])," · "+w.c.length+tr(" créatures cachées"," hidden creatures"))),h("div",{className:"tiles"},w.c.map((_,i)=>h("div",{key:i,className:"tile back"},Emblem(w)))),mine.length>0&&Btn(tr("Revenir à mes compagnies","Back to my warbands"),()=>pick(null),"quiet"));
  // every warband, next to the map: yours, then the enemy's
  const crew=!b&&h("nav",{className:"crew","aria-label":tr("Compagnies","Warbands")},[seat,1-seat].map(o=>h("div",{key:o,className:o===seat?"own":"foes"},g.w.map((x,i)=>x.o===o&&h("button",{key:i,className:(i===cur?"on":"")+(moving.includes(i)?" ready":""),style:{"--who":COL[o]},"aria-pressed":i===cur,"aria-label":tr("Compagnie de ","Warband of ")+g.n[o]+", "+nm(LAND[x.h])+", "+x.c.length+tr(" créatures"," creatures"),title:nm(LAND[x.h]),onClick:()=>{pick(i);setParting(null)}},Emblem(x),h("small",null,x.c.length))))));
  let title,text,main=[],lines=[];
  if(over){
    title=g.win===2?tr("Égalité","Draw"):duel?tr("Partie terminée","Game over"):g.win===seat?tr("Victoire !","Victory!"):tr("Défaite","Defeat");text=g.win===2?tr("Les deux titans sont tombés.","Both titans have fallen."):g.n[g.win]+tr(" gagne la partie."," wins the game.");
    main=[(!g.quit||!live)&&Btn(tr("Revanche","Rematch"),again,"main"),g.quit&&live?Btn(tr("Accueil","Home"),()=>setHome(true),"main"):Tool(tr("Accueil","Home"),()=>setHome(true),"home")];
    if(g.quit)text=g.n[1-g.win]+tr(" a abandonné. "," gave up. ")+text;
  }else if(wait){
    title=live&&!synced?tr("Connexion…","Connecting…"):bot||tuto?g.n[me]+tr(" joue…"," is playing…"):tr("Au tour de ","Waiting for ")+g.n[me];
    if(live&&synced&&g.t<2&&seat===0)main=[Btn(tr("Envoyer l’invitation","Send the invite"),()=>{setCopied("");setSheet({k:"invite"})},"main","online")];
    else if(live&&synced&&net==="ok")main=[Btn(copied==="told"?tr("Message copié","Message copied"):tr("Prévenir mon adversaire","Tell my opponent"),tell,"","online")];
    if(live&&synced)text=tr("Vous pouvez fermer la page : la partie est enregistrée.","You can close the page: the game is saved.");
  }else if(b){
    title=b.phase==="move"?b.first[b.side]?tr("Placez vos créatures","Place your creatures"):tr("Bougez vos créatures","Move your creatures"):b.striker===b.side?tr("Attaquez","Strike"):tr("Ripostez","Strike back");
    text=b.phase==="move"?outside?tr("Touchez une case verte pour faire entrer la créature choisie.","Tap a green hex to bring in the chosen creature."):tr("Touchez une case verte, ou terminez.","Tap a green hex, or finish."):aimText();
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
    if(full!==undefined){text=tr("Cette compagnie est pleine : scindez-la avant de lancer le dé.","This warband is full: split it before rolling.");main=[Btn(tr("Scinder la compagnie","Split the warband"),()=>{pick(full);setParting(half(g.w[full]))},"main","split")]}
    else{main=[Btn(tr("Lancer le dé","Roll the die"),()=>setWant("roll"+g.t),"main",Face(5,"in"))];if(own&&canSplit(g,cur))main.push(Tool(tr("Scinder","Split"),()=>setParting([]),"split"))}
    if(due.length)text=tr("Votre défense a tenu : elle peut recruter.","Your defence held: it may recruit.");
  }else if(g.ph===1){
    const stop=mayStop(g);title=h("span",{className:"with-die"},tr("Avancez de ","Move ")+g.roll,Face(g.roll,"in"));
    text=!moving.length?tr("Aucun déplacement possible.","No legal move."):stop?tr("Bougez une autre compagnie, ou terminez.","Move another warband, or finish."):tr("Touchez une case entourée de vert.","Tap a land outlined in green.")+(Object.values(P).some(p=>p.tp)?tr(" En violet : téléportation, grâce au 6."," Purple: teleport, thanks to the 6."):"");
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
  const steps=!b&&!over&&h("ol",{className:"steps","aria-label":tr("Étapes du tour","Turn steps")},[tr("Dé","Roll"),tr("Bouger","Move"),tr("Combat","Fight"),tr("Recruter","Recruit")].map((x,i)=>h("li",{key:i,className:i===g.ph?"on":i<g.ph?"done":"","aria-current":i===g.ph?"step":undefined},x)));
  const enter=b&&!wait&&b.phase==="move"&&outside>0&&h("div",{className:"tiles"},tally(b.u.filter(u=>u.s===b.side&&!u.at).map(u=>u.n)).map(([n,count])=>{const i=b.u.findIndex(u=>u.s===b.side&&!u.at&&u.n===n);return h(Tile,{key:n,n,count,power:pow(g,b.u[i]),on:!!su&&!su.at&&su.n===n,click:()=>pick(i)})}));
  const shownU=b&&(b.u[look]||(su&&su.at?su:null)),life=shownU?Math.max(0,pow(g,shownU)-shownU.dmg):0,its=shownU&&g.w[shownU.s?b.d:b.a];
  const about=shownU&&h("div",{key:"about",className:"about",style:{"--who":COL[its.o]}},h("span",{className:"mini"},Pic(shownU.n)),h("div",null,h("h3",null,nm(shownU.n),Emblem(its)),h("p",null,
    h("span",{className:life<pow(g,shownU)?"hurt":""},tr("Vie ","Health "),h("b",null,life+"/"+pow(g,shownU))),h("span",null,Icon("power"),tr("Attaque ","Attack "),h("b",null,pow(g,shownU)+tr(" dés"," dice"))),h("span",null,Icon("skill"),tr("Mouvement et défense ","Move and defence "),h("b",null,C[shownU.n][1])),traits(shownU.n).filter(t=>t[0]!=="lord").map(([k,t])=>h("span",{key:k},Icon(k),t)))));
  const kinds=b?HZ[b.land].kinds.filter(k=>shown(b,k)):[];
  const dock=h("section",{className:"dock"},steps,h("div",{className:"say"},h("h2",null,title),text&&h("p",null,text)),h("div",{className:"scroll"},about,news,calls,lines,offers,none,enter,!(offers&&offers.length)&&(strip||foe)),h("div",{className:"actions"},main));

  // the main action of the moment comes in a window, which does it by itself after the delay of the settings (still: never by itself).
  // It opens once nothing else is left to do; what is optional stays in the bottom panel. off: windows the player closed; want: one asked for from the panel
  let todo=null;const hide=id=>{setOff(l=>[...l.slice(-9),id]);setWant("")},seeMap=id=>[b?tr("Voir le plateau","See the board"):tr("Voir la carte","See the map"),()=>hide(id)];
  const offer=(id,s,ok,more)=>{todo={id,s:{k:"do",o:seat,g,...s},ok,later:[seeMap(id)],...more}};
  // a window with several creatures to choose from: the best one is ready, a tap takes another
  const pickOne=(id,s,list,label,run,no)=>{const k=choice[0]===id&&list[choice[1]]?choice[1]:0;offer(id,{...s,btn:label+nm(list[k].n),extra:h("div",{className:"tiles"},list.map((x,i)=>h("div",{key:i,className:"pick"},h(Tile,{n:x.n,on:i===k&&list.length>1,click:()=>setChoice([id,i])}),x.w&&Emblem(x.w))))},()=>run(list[k]),{later:[[no,()=>hide(id)]]})};
  const byWorth=l=>l.slice().sort((x,y)=>val(g,y,seat)-val(g,x,seat)).map(n=>({n}));
  if(over){
    const bye=g.quit&&live;if(!tuto&&!practice)offer("over"+g.t,{o:g.win===2?seat:g.win,title,text,btn:bye?tr("Accueil","Home"):tr("Revanche","Rematch")},bye?()=>setHome(true):again,{still:1,later:[!bye&&[tr("Accueil","Home"),()=>setHome(true)],seeMap("over"+g.t)].filter(Boolean)});
  }else if(!wait&&b){
    const id=[g.t,b.a,b.d,b.round,b.side,b.phase,b.striker].join("."),move=b.phase==="move",first=move&&b.first[b.side],back=!move&&b.striker!==b.side,small=tr("Combat, manche ","Battle, round ")+b.round+tr(" sur "," of ")+lastRound(g),its=g.w[(move?b.side:b.striker)?b.d:b.a];
    const help=move?canReinf(g):[],angels=move?callers(g):[],left=(k,l)=>l.length>0&&!off.includes(k+id);
    if(left("reinf",help))pickOne("reinf"+id,{small,w:its,title:tr("Un renfort arrive","Reinforcement"),text:tr("Votre défense tient bon : une créature peut vous rejoindre.","Your defence holds: one creature may join you.")},byWorth(help),tr("Renfort : ","Reinforce: "),x=>act(n=>reinforce(n,x.n)),tr("Sans renfort","No reinforcement"));
    else if(left("angel",angels))pickOne("angel"+id,{small,w:its,title:tr("Appelez un ange","Summon an angel"),text:tr("Il quitte une autre compagnie pour rejoindre ce combat.","It leaves another warband to join this battle.")},angels.map(([k,n])=>({n,k,w:g.w[k]})),tr("Appeler : ","Summon: "),x=>act(n=>callInBattle(n,x.k,x.n)),tr("Ne pas appeler","Do not summon"));
    else if(move&&!b.u.some(canAct))offer("done"+id,{small,w:its,title:tr("Déplacement terminé","Moves done"),text:outside?tr("Plus aucune créature ne peut entrer.","No other creature can enter."):tr("Toutes vos créatures ont joué.","All your creatures have moved."),btn:tr("Passer à l’attaque","Go on to the attack"),icon:"fight"},doneMoving,{still:first&&outside>0});
    // the first window of the player's turn in a battle tells what the other side did, and waits; in the tutorial the bubble says it
    else if(!tuto&&(move||b.u.some(canAct))){const all=theirTurn(g),did=all.some(e=>e[0]==="battle")||off.some(x=>x.startsWith("go"+[g.t,b.a,b.d,b.round,b.side,"move"].join(".")))?[]:all;offer("go"+id,{small,extra:did.length>0&&h("div",{className:"feed told"},did.map((e,i)=>h(Said,{key:i,e,seat,brief:1}))),w:its,title:move?first?tr("Placez vos créatures","Place your creatures"):tr("Bougez vos créatures","Move your creatures"):back?tr("Ripostez","Strike back"):tr("Attaquez","Strike"),
      text:move?first?tr("Une créature laissée dehors est perdue.","A creature left outside is lost."):tr("Amenez-les au contact de l’ennemi.","Bring them next to the enemy."):tr("Choisissez qui frappe qui.","Choose who strikes whom."),
      btn:move?first?tr("Placer","Place"):tr("Bouger","Move"):back?tr("Riposter","Strike back"):tr("Attaquer","Strike")},()=>hide("go"+id),{still:did.length>0,later:move&&canFlee(g)?[[tr("Fuir","Flee"),()=>giveBattle("flee")]]:[],tool:move?[tr("Placer pour moi","Place for me"),forMe,"bot",tr("Pour moi","For me")]:[tr("Jouer pour moi","Play for me"),forMe,"bot",tr("Pour moi","For me")]})}
  }else if(!wait){
    const calls=calling(g),callId="call"+g.t+"."+calls.length,recs=recruiting(g).filter(([i])=>!off.includes("rec"+g.t+"."+i)),clash=g.ph===2?engs(g):[],can=mine.filter(i=>canSplit(g,i)),gone=mine.filter(i=>g.w[i].m).length;
    if(g.ph===0&&full!==undefined)offer("full"+g.t+"."+full,{w:g.w[full],title:tr("Compagnie pleine","Full warband"),text,btn:tr("Scinder la compagnie","Split the warband"),icon:"split"},()=>{hide("full"+g.t+"."+full);pick(full);setParting(half(g.w[full]))});
    else if(calls.length&&!off.includes(callId))pickOne(callId,{w:g.w[calls[0][0]],title:tr("Appelez un ange","Summon an angel"),text:tr("Combat gagné : un ange d’une autre compagnie peut rejoindre celle-ci.","Battle won: an angel of another warband may join this one.")},calls.map(([i,k,n])=>({n,i,k,w:g.w[k]})),tr("Appeler : ","Summon: "),x=>act(n=>callAngel(n,x.i,x.k,x.n)),tr("Ne pas appeler","Do not summon"));
    else if(recs.length&&(g.ph===3||(g.ph===0&&want!=="roll"+g.t))){const[i,l]=recs[0];pickOne("rec"+g.t+"."+i,{w:g.w[i],small:nm(LAND[g.w[i].h]),title:tr("Recrutez","Recruit"),text:g.ph?tr("Cette compagnie a bougé : elle gagne une créature.","This warband moved: it gains one creature."):tr("Votre défense a tenu : elle peut recruter.","Your defence held: it may recruit.")},byWorth(l),tr("Recruter : ","Recruit: "),x=>act(n=>recruit(n,i,x.n)),tr("Ne pas recruter","Do not recruit"))}
    else if(g.ph===0){const id="roll"+g.t;offer(id,{k:"roll",ask:1,e:["roll",g.n[seat],0,seat]},roll,{later:tuto?[]:[can.length?[tr("Scinder d’abord","Split first"),()=>{if(can.length>1)return hide(id);pick(can[0]);setParting([])}]:seeMap(id)]})}
    else if(g.ph===1&&mayStop(g)){const id="stop"+g.t+"."+gone,more=moving.length>0&&!tuto,end=()=>act(endMove);// with another warband to move, the time only closes the window: the player moves it, or ends
      offer(id,{title:more?tr("Une autre compagnie peut bouger","Another warband can move"):moving.length?tr("Avez-vous fini de bouger ?","Done moving?"):tr("Déplacements terminés","Moves done"),text:moving.length?tr("Elle peut avancer de ","It can move ")+g.roll+".":gone?"":text,btn:more?tr("Bouger une autre compagnie","Move another warband"):tr("Terminer les déplacements","Finish moving")},more?()=>hide(id):end,more?{later:[[tr("Terminer les déplacements","Finish moving"),end]]}:{})}
    // a warband stands on an enemy: the window leads to the battle
    else if(clash.length){const id="clash"+g.t+"."+clash.length,i=clash[0];offer(id,{k:"battle",a:g.w[i],d:g.w[foeAt(g,g.w[i].h,g.p)]},()=>{pick(null);act(n=>fight(n,i))},{later:tuto?[]:[clash.length>1?[tr("Choisir un autre combat","Choose another battle"),()=>hide(id)]:seeMap(id)]})}
    else if(g.ph===3)offer("end"+g.t,{title:tr("Fin du tour","End of turn"),text:recruiting(g).length?tr("Vous pouvez encore recruter une créature.","You can still recruit a creature."):none&&none.length?"":tr("Vous avez tout joué.","You have nothing left to do."),extra:!tuto&&none&&none.length>0&&h("div",{className:"why"},none),btn:tr("Terminer le tour","End turn")},()=>{pick(null);act(endTurn)});
  }
  if(todo&&tuto&&tuto.pop)todo.later=[];
  const asking=!!todo&&!home&&!!session&&!scenes.length&&!sheet&&!parting&&(!off.includes(todo.id)||want===todo.id)&&(!tuto||!!(tuto.pop||tuto.free));

  // ---- sheets
  const shut=()=>setSheet(null);
  const modes=["beginner","medium","advanced"].filter(k=>k!=="advanced"||wide());
  const sheetView=()=>{
    const k=sheet.k;
    if(k==="new"){const solo=sheet.vs==="bot",auto=solo&&f.duel,lack=!auto&&(!f.a.trim()||(!solo&&!f.b.trim())),hz=f.land===undefined?MODES[f.mode].hz:f.land,cfg={...MODES[f.mode],hz,back:auto||f.back?1:0,col:f.col};return h(Sheet,{title:solo?tr("Contre le bot","Against the bot"):tr("Partie en ligne","Online game"),close:shut,foot:Btn(tr("Commencer","Start"),()=>lack?setF({...f,bad:true}):solo?playBot(f.level,cfg):playLive(cfg),"main")},
      h("div",{className:"modes",role:"group"},modes.map(m=>h("button",{key:m,className:m===f.mode?"on":"","aria-pressed":m===f.mode,onClick:()=>setF({...f,mode:m,land:undefined})},h("b",null,modeName(m)),h("span",null,modeText(m))))),
      solo&&Seg(tr("Difficulté","Difficulty"),f.level,v=>setF({...f,level:v}),[[0,tr("Facile","Easy")],[1,tr("Difficile","Hard")]]),
      solo&&Switch(tr("Deux bots s’affrontent","Two bots play each other"),f.duel,()=>setF({...f,duel:!f.duel})),
      auto?h("p",{className:"soft"},tr("Vous regardez la partie du côté du Bot 1. Ouvrez le menu pour faire une pause.","You watch the game from Bot 1’s side. Open the menu to pause.")):null,
      Player(0,f,setF,auto?"Bot 1":tr("Vous","You"),auto?h("b",null,"Bot 1"):h("label",{className:"field-row"},h("span",null,tr("Votre nom","Your name")),h("input",{value:f.a,maxLength:12,required:true,"aria-invalid":!!f.bad&&!f.a.trim(),onChange:e=>setF({...f,a:e.target.value})}))),
      Player(1,f,setF,auto?"Bot 2":solo?"Bot":tr("Adversaire","Opponent"),solo?h("b",null,auto?"Bot 2":"Bot"):h("label",{className:"field-row"},h("span",null,tr("Adversaire","Opponent")),h("input",{value:f.b,maxLength:12,required:true,"aria-invalid":!!f.bad&&!f.b.trim(),onChange:e=>setF({...f,b:e.target.value})}))),f.bad&&lack&&h("p",{className:"bad",role:"alert"},!f.a.trim()?tr("Entrez votre nom.","Enter your name."):tr("Entrez le nom de votre adversaire.","Enter your opponent’s name.")),
      !auto&&[Seg(tr("Ripostes","Strikes back"),f.back?1:0,v=>setF({...f,back:v}),[[1,tr("Automatiques","Automatic")],[0,tr("À la main","By hand")]]),h("p",{key:"backs",className:"soft"},f.back?tr("Le jeu choisit la meilleure cible pour chaque riposte.","The game picks the best target for each strike back."):tr("Après l’attaque, chaque joueur choisit qui ses créatures frappent en retour.","After an attack, each player chooses whom their creatures strike back."))],
      Seg(tr("Terrain des combats","Battle terrain"),hz,v=>setF({...f,land:v}),[[0,tr("Aucun","None")],[2,"Obstacles"],[1,tr("Complet","Full")]]),h("p",{key:"lands",className:"soft"},[tr("Un plateau vide, le plus simple.","An empty board, the simplest."),tr("Tous les effets du jeu original : obstacles, murs, dunes, volcan, ronces…","All the effects of the original game: obstacles, walls, dunes, volcano, brambles…"),tr("Arbres, tourbières et falaises gênent les déplacements.","Trees, bogs and cliffs get in the way.")][hz]))}
    if(k==="invite")return h(Sheet,{title:tr("Invitez votre adversaire","Invite your opponent"),close:shut,foot:Btn(copied?tr("Lien copié","Link copied"):tr("Envoyer le lien","Send the link"),copy,"main","online")},h("p",null,tr("Envoyez ce lien une seule fois. Ensuite, chaque tour arrive tout seul sur les deux appareils.","Send this link once. After that every turn shows up by itself on both devices.")),h("p",{className:"soft"},tr("Gardez-le privé : il donne accès à la partie.","Keep it private: it gives access to the game.")),g.pk?h("p",{className:"soft"},tr("Ce lien apporte aussi les images sur l’autre appareil.","This link also brings the pictures to the other device.")):LOCAL&&pics.current&&h("p",{className:"bad"},tr("Les images n’ont pas pu être envoyées : l’autre appareil verra les dessins.","The pictures could not be sent: the other device will show the drawings.")),copied&&h("textarea",{readOnly:true,rows:3,value:copied,"aria-label":tr("Lien d’invitation","Invite link"),onFocus:e=>e.target.select()}));
    if(k==="share"){const key=packKey();return h(Sheet,{title:tr("Partager le jeu","Share the game"),close:shut,foot:!sheet.busy&&Btn(copied?tr("Lien copié","Link copied"):tr("Envoyer le lien","Send the link"),()=>{const l=[key&&"p="+key,f.learn&&"tuto"].filter(Boolean).join("&");send(page()+(l&&"#"+l))},"main","online")},sheet.busy?h("p",null,tr("Préparation des images…","Preparing the pictures…")):[h("p",{key:"a"},tr("Ce lien ouvre l’accueil du jeu, pour jouer contre le bot autant qu’on veut.","This link opens the home page of the game, to play against the bot as much as you like.")),h("p",{key:"b",className:key?"soft":"bad"},key?tr("Il apporte aussi les images. Gardez-le entre vous.","It also brings the pictures. Keep it between you."):tr("Sans les images : cet appareil ne peut pas les envoyer.","Without the pictures: this device cannot send them.")),h("div",{key:"learn"},Switch(tr("Commencer par le tutoriel","Start with the tutorial"),f.learn,()=>{setCopied("");setF({...f,learn:!f.learn})}),h("p",{className:"soft"},f.learn?tr("Il passe avant la première partie. On peut le sauter.","It comes before the first game. It can be skipped."):tr("Le tutoriel reste offert sur l’accueil.","The tutorial stays available on the home page."))),copied&&h("textarea",{key:"c",readOnly:true,rows:3,value:copied,"aria-label":tr("Lien du jeu","Game link"),onFocus:e=>e.target.select()})])}
    if(k==="wait")return h(Sheet,{title:tr("Création de la partie…","Creating the game…")});
    if(k==="error")return h(Sheet,{title:tr("Partie non créée","Game not created"),close:shut},h("p",null,sheet.deny?tr("La base de données a refusé la partie. Vérifiez ses règles.","The database refused the game. Check its rules."):tr("La base de données ne répond pas. Vérifiez votre connexion, puis réessayez.","The database does not answer. Check your connection, then try again.")));
    // no timer and no other way out: it must be read before the turn begins
    if(k==="report")return h(Sheet,{title:sheet.fight?tr("Combat, manche ","Battle, round ")+sheet.fight:sheet.bot?tr("Le tour du bot","The bot’s turn"):sheet.foe?tr("Le tour de ","The turn of ")+g.n[1-seat]:tr("Résultat","Result"),foot:sheet.fight?Btn(tr("Au combat !","To battle!"),shut,"main","fight"):Btn(tr("Continuer","Continue"),shut,"main")},sheet.l.map((e,i)=>h(Said,{key:i,e,seat})),sheet.l.filter(e=>e[0]==="win"&&e[4]>0).map((e,i)=>h("section",{key:"a"+i,className:"won"},h("h3",null,e[5]===seat?tr("Votre compagnie gagne une créature !","Your warband gains a creature!"):g.n[e[5]]+tr(" gagne une créature"," gains a creature")),h("div",{className:"tiles"},wonAngels(g,e).map((n,k)=>h(Tile,{key:k,n}))),h("p",{className:"soft"},tr("Une tous les 100 points : ","One every 100 points: ")+g.s[e[5]]+" points."))));
    if(k==="ended")return h(Sheet,{title:tr("Partie terminée","Game over"),close:shut,foot:Btn(tr("Fermer","Close"),shut,"main")},h("p",null,sheet.n[0]+tr(" a abandonné. Victoire : "," gave up. Winner: ")+sheet.n[1]+"."));
    if(k==="ask")return h(Sheet,{title:sheet.title,close:shut,foot:[Btn(sheet.yes,sheet.go,"main"),Btn(tr("Annuler","Cancel"),shut,"quiet")]},h("p",null,sheet.text));
    if(k==="creature")return h(Sheet,{title:nm(sheet.n),close:sheet.from?()=>setSheet({k:sheet.from}):shut},h(Creature,{n:sheet.n}));
    if(k==="creatures")return h(Sheet,{title:tr("Guide des créatures","Creature guide"),close:shut,big:true},h("p",{className:"legend"},h("span",null,Icon("power"),tr("à gauche : force (dés et vie)","left: power (dice and health)")),h("span",null,Icon("skill"),tr("à droite : habileté (déplacement et précision)","right: skill (movement and accuracy)")),h("span",null,Icon("fly"),tr("vole","flies")),h("span",null,Icon("shoot"),tr("tire","shoots")),h("span",null,Icon("magic"),tr("magie","magic"))),h("div",{className:"tiles all"},Object.keys(C).map(n=>h(Tile,{key:n,n,click:()=>setSheet({k:"creature",n,from:"creatures"})}))));
    if(k==="recruiting")return h(Sheet,{title:tr("Guide de recrutement","Recruiting guide"),close:shut,big:true},h(Recruiting));
    if(k==="fighting")return h(Sheet,{title:tr("Guide de combat","Battle guide"),close:shut,big:true,foot:(home||!session)&&[Switch(tr("Avec des obstacles","With obstacles"),f.hz,()=>setF({...f,hz:!f.hz})),Btn(tr("S’entraîner","Practice"),startPractice,"main","fight")]},h(Fighting));
    if(k==="practiced"){const e=sheet.l.find(x=>x[0]==="win"||x[0]==="draw")||[],won=e[0]==="win"&&e[5]===seat;return h(Sheet,{title:e[0]!=="win"?tr("Égalité","Draw"):won?tr("Combat gagné !","Battle won!"):tr("Combat perdu","Battle lost"),close:endPractice,foot:[Btn(tr("Autre combat","Another battle"),startPractice,"main","fight"),Btn(tr("Accueil","Home"),endPractice,"quiet")]},sheet.l.map((e,i)=>h(Said,{key:i,e,seat})))}
    if(k==="moving")return h(Sheet,{title:tr("Guide de mouvement","Movement guide"),close:shut,big:true},h(Moving));
    if(k==="terrain")return h(Sheet,{title:tr("Terrain : ","Land: ")+nm(b.land),close:shut},kinds.map(x=>h("p",{key:x},h("b",null,hzName(x))," — ",hzText(x),NATIVE[x]&&x!=="volcano"?" "+tr("Natifs : ","Natives: ")+NATIVE[x].map(nm).join(", ")+".":"")));
    if(k==="log")return h(Sheet,{title:tr("Dernières actions","Latest actions"),close:shut},h("p",{className:"soft"},tr("Les deux derniers tours. La plus récente est en haut.","The last two rounds. The most recent is at the top.")),rounds(g).map(r=>h("section",{key:r.n,className:"feed"},h("h3",{className:"round-line"},tr("Tour ","Round ")+r.n),r.l.map((e,i)=>h(Said,{key:i,e,seat,brief:1})))));
    if(k==="settings")return h(Sheet,{title:tr("Configurations","Settings"),close:shut},Seg(tr("Langue","Language"),lang,setLang,[["fr","Français"],["en","English"]]),Seg(tr("Créatures","Creatures"),pack[0]===2?2:1,v=>{if(v===2&&!pics.current)return setSheet({k:"nopics"});store("titan2Drawn",v===1?"1":null);paint()},[[2,tr("Images","Pictures")],[1,tr("Dessins","Drawings")]]),Seg(tr("Fermeture des fenêtres","Windows close after"),pause,v=>{store("titan2Pause",v===0?"0":""+v);setPause(v)},[[3,"3 s"],[5,"5 s"],[10,"10 s"],[0,tr("Avec OK","With OK")]]),h("p",{className:"soft"},tr("Après ce délai, la fenêtre se ferme et l’action proposée se fait toute seule. « Avec OK » : rien ne se fait sans vous. Le résumé du tour adverse attend toujours votre lecture.","After this time the window closes and the action it offers is done by itself. “With OK”: nothing happens without you. The summary of the other side’s turn always waits for you.")));
    if(k==="nopics")return h(Sheet,{title:tr("Images pas encore reçues","Pictures not received yet"),close:()=>setSheet({k:"settings"}),foot:Btn(tr("Fermer","Close"),()=>setSheet({k:"settings"}),"main")},h("p",null,tr("Cet appareil n’a que les dessins. Il recevra les images en ouvrant le lien d’une partie créée sur un appareil qui les a déjà, puis il les gardera.","This device only has the drawings. It gets the pictures by opening the link of a game made on a device that has them, then keeps them.")));
    if(k==="lost")return h(Sheet,{title:tr("Images non reçues","Pictures not received"),close:shut},h("p",null,tr("Vérifiez la connexion, puis ouvrez le lien à nouveau.","Check the connection, then open the link again.")));
    const item=(t,go,icon)=>Btn(t,go,"row",icon);
    if(tuto)return h(Sheet,{title:"Menu",close:shut},h("nav",null,item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),h("hr",{key:"a"}),item(tr("Quitter le tutoriel","Leave the tutorial"),quitTuto,"flag")));
    if(practice)return h(Sheet,{title:"Menu",close:shut},h("nav",null,item(tr("Guide de combat","Battle guide"),()=>setSheet({k:"fighting"}),"fight"),item(tr("Guide des créatures","Creature guide"),()=>setSheet({k:"creatures"}),"dragon"),item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),h("hr",{key:"a"}),item(tr("Autre combat","Another battle"),startPractice,"undo"),item(tr("Quitter l’entraînement","Leave practice"),endPractice,"flag")));
    return h(Sheet,{title:"Menu",close:shut},h("nav",null,
      item(tr("Accueil","Home"),()=>{setSheet(null);setHome(true)},"home"),
      item(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"gear"),
      live&&!g.quit&&item(tr("Copier le lien de la partie","Copy game link"),()=>{setCopied("");setSheet({k:"invite"})},"online"),
      h("hr",{key:"a"}),
      item(tr("Guide des créatures","Creature guide"),()=>setSheet({k:"creatures"}),"dragon"),
      item(tr("Guide de recrutement","Recruiting guide"),()=>setSheet({k:"recruiting"}),"recruit"),
      item(tr("Guide de mouvement","Movement guide"),()=>setSheet({k:"moving"}),"foot"),
      item(tr("Guide de combat","Battle guide"),()=>setSheet({k:"fighting"}),"fight"),
      !over&&h("hr",{key:"b"}),
      b&&!wait&&item(tr("Abandonner ce combat","Concede this battle"),()=>giveBattle("yield"),"fight"),
      !over&&(!live||synced)&&item(tr("Abandonner la partie","Give up the game"),giveUp,"flag")));
  };

  // splitting: two groups, tap a creature to send it to the other one
  const group=(t,go)=>h("section",{className:"group"},h("h3",null,t,h("small",null,w.c.filter((_,i)=>parting.includes(i)===go).length)),h("div",{className:"tiles"},w.c.map((n,i)=>parting.includes(i)===go&&h(Tile,{key:i,n,power:n==="titan"?power(g,n,w.o):0,click:()=>setParting(go?parting.filter(x=>x!==i):[...parting,i])}))));
  const cutting=parting&&w&&h(Sheet,{title:tr("Scinder la compagnie","Split the warband"),close:()=>setParting(null),foot:[h("button",{key:"ok",className:"btn main",disabled:!splitOk(g,cur,parting),onClick:()=>{act(n=>splitBand(n,cur,parting));setOff([])}},tr("Scinder","Split")),Btn(tr("Annuler","Cancel"),()=>setParting(null),"quiet")]},h("p",null,tr("Touchez une créature pour la changer de groupe.","Tap a creature to move it to the other group.")),group(tr("Restent","Stay"),false),group(tr("Partent","Leave"),true),h("p",{className:"soft"},isRaw(g,w)?tr("Deux moitiés égales, avec un seigneur dans chacune.","Two equal halves, with one lord in each."):tr("Au moins 2 créatures par groupe.","At least 2 creatures in each group.")));

  if(home||!session){
    const solo=savedBot(),pair=savedLive();
    return h("div",{className:"home"},h("div",{className:"brand"},h("div",{className:"crest"},Pic("titan")),h("h1",null,"REACTitan"),h("p",null,tr("Menez vos compagnies. Faites tomber le titan adverse.","Lead your warbands. Bring down the enemy titan."))),
      h("div",{className:"choices"},solo&&solo.win===null&&Btn(tr("Continuer contre le bot","Continue against the bot"),()=>resume("bot"),"main","bot"),pair&&Btn(tr("Continuer la partie en ligne","Continue the online game"),()=>resume("live"),"main","online"),
        Btn(tr("Jouer une partie à deux","Play a two-player game"),()=>play("live"),solo&&solo.win===null||pair?"":"main","online"),Btn(tr("Jouer contre un bot","Play against a bot"),()=>play("bot"),"","bot"),Btn(tr("Tutoriel","Tutorial"),()=>startTuto(),"","learn"),Btn(tr("Guide de combat","Battle guide"),()=>setSheet({k:"fighting"}),"","fight"),h("div",{key:"apart",className:"apart"},Btn(tr("Configurations","Settings"),()=>setSheet({k:"settings"}),"","gear"))),
      h("div",{className:"links"},h("button",{onClick:shareGame},tr("Partager le jeu","Share the game"))),sheet&&h(React.Fragment,{key:sheet.k+(sheet.n||"")},sheetView()));
  }
  const chip=o=>h("div",{key:o,className:"chip"+(!over&&me===o?" on":""),style:{"--who":COL[o]}},h("span",null,g.n[o]),h("b",null,g.s[o]));
  const round=Math.floor(g.t/2)+1,truce=g.t<2*g.cfg.truce;
  return h("div",{className:"game"+(b?" in-battle":"")+(g.cfg.size===BIG?" original":"")},
    h("header",{className:"top"},h("button",{className:"x",onClick:()=>setSheet({k:"menu"}),"aria-label":"Menu"},Icon("menu")),chip(seat),h("div",{className:"round"},b?tr("Combat ","Battle ")+b.round+"/"+lastRound(g):tr("Tour ","Round ")+round,h("small",null,b?nm(b.land):truce?tr("Trêve","Truce"):"")),chip(1-seat)),
    h("nav",{className:"guides","aria-label":tr("Guides","Guides")},[b?["fighting","fight",tr("Combat","Battle")]:["moving","foot",tr("Mouvement","Movement")],["creatures","dragon",tr("Créatures","Creatures")],["recruiting","recruit",tr("Recrutement","Recruiting")]].map(([k,icon,t])=>h("button",{key:k,onClick:()=>setSheet({k})},Icon(icon),t)),h("button",{key:"log",className:"only",title:tr("Dernières actions","Latest actions"),"aria-label":tr("Dernières actions","Latest actions"),onClick:()=>setSheet({k:"log"})},Icon("log"))),
    live&&net!=="ok"&&h("div",{className:"net "+net,role:"status"},({off:tr("Connexion… vos coups partiront au retour du réseau.","Connecting… your moves will be sent when the network is back."),deny:tr("La base de données refuse l’accès.","The database refuses access."),gone:tr("Partie introuvable. Elle vient peut-être d’une autre version.","Game not found. It may come from another version.")})[net]),
    h("main",{className:"stage"},crew,b?h(Field,{g,sel:unit,look:b.u[look],moves,aims,hot,ready:canAct,tap:tapHex}):h(World,{g,P,cur,ready:moving,tap}),kinds.length>0&&h("button",{className:"terrain",onClick:()=>setSheet({k:"terrain"})},tr("Effets du terrain","Terrain effects"))),
    dock,cutting,asking&&h(Scene,{key:todo.id,s:todo.s,seat,pause:tuto||todo.still?0:pause,auto:tuto||todo.still?0:pause,ok:todo.ok,tool:todo.tool,later:todo.later||[],note:tuto&&tuto.pop?tuto.x():undefined}),scenes.length>0&&h(Scene,{key:"scene"+scenes[0].id,s:scenes[0],seat:duel?-1:seat,pause:scenes[0].k==="battle"&&!duel?0:pause,auto:tuto?0:pause,ok:()=>setScenes(l=>l.slice(1)),reveal:()=>setScenes(l=>l.length?[{...l[0],g:l[0].after},...l.slice(1)]:l)}),!scenes.length&&sheet&&h(React.Fragment,{key:sheet.k+(sheet.n||"")},sheetView()),
    tuto&&h(Coach,{key:"coach"+step,step:tuto,aside,go:nextStep,end:after.current?Btn(tr("Commencer ma partie","Start my game"),()=>endTuto(),"main"):[Btn(tr("Jouer contre un bot","Play against a bot"),()=>endTuto({vs:"bot"}),"main","bot"),Btn(tr("Accueil","Home"),()=>endTuto(),"quiet")]}));
}
if(typeof document!=="undefined"&&globalThis.ReactDOM)ReactDOM.createRoot(document.getElementById("root")).render(h(App));
