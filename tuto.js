// Tutorial: a short first game with fixed dice, a scripted bot and one allowed action at a time.
// Each step points at something (at: CSS selector) and either waits for a tap on it (until) or shows a "next" button (next).
// top puts the bubble at the top of the screen, when it would hide what it talks about.
// auto steps are played for the bot. It uses the real rules and screens: nothing here is a copy of the game.
const TUTO_SEED=5;
function seeded(s,fn){
  const real=Math.random;
  Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  try{return fn()}finally{Math.random=real}
}
function tutoGame(name){
  const g=fresh({...MODES.beginner,truce:0},[name,"Bot"],{bot:{seat:1,level:0}});
  g.p=0;g.log=[["start",name]];
  Object.assign(g.w[0],{h:0,sym:0,c:["titan","angel","ogre","gargoyle","centaur"]});
  Object.assign(g.w[1],{h:6,sym:3,c:["titan","centaur","ogre"]});
  return g;
}
const ROLL=".actions .btn.main",GO=".actions .btn:not(.tool)",OK=".sheet footer .btn.main",landAt=j=>`[data-land="${j}"]`;
const botTurn=(die,to,rec)=>[{auto:n=>rollDie(n,die)},{auto:n=>moveBand(n,1,to)},...(rec?[{auto:n=>recruit(n,1,rec)}]:[]),{auto:n=>endTurn(n)}];
const TUTO=[
  {next:1,t:()=>tr("Bienvenue !","Welcome!"),x:()=>tr("Je vous guide dans une première partie très courte. Suivez le cadre magenta : c’est là qu’il faut toucher.","I will guide you through a very short first game. Follow the magenta frame: that is where to tap.")},
  {next:1,at:".dock .bands",t:()=>tr("Votre compagnie","Your warband"),x:()=>tr("Voici vos créatures. À gauche la force, à droite l’habileté. Le titan est votre chef : s’il meurt, vous perdez. Votre but est d’éliminer le titan adverse.","These are your creatures. Power on the left, skill on the right. The titan is your leader: if it dies, you lose. Your goal is to defeat the enemy titan.")},
  {at:landAt(6),until:(g,u)=>u.sel===1,t:()=>tr("L’adversaire","The enemy"),x:()=>tr("Le bot est ici, en bleu. Touchez sa compagnie.","The bot is here, in blue. Tap its warband.")},
  {next:1,at:".dock .bands",clear:1,t:()=>tr("Créatures cachées","Hidden creatures"),x:()=>tr("Vous voyez combien de créatures il a, mais pas lesquelles. Lui non plus ne voit pas les vôtres.","You see how many creatures it has, but not which ones. It cannot see yours either.")},
  {at:ROLL,die:2,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Chaque tour commence par le dé.","Every turn starts with the die.")},
  {at:landAt(2),until:g=>g.w[0].h===2,t:()=>tr("Avancez de 2","Move 2"),x:()=>tr("Vous avancez exactement du nombre du dé, en suivant les petites flèches. Les cases possibles brillent, et l’image montre ce que vous pourrez y recruter. Touchez le marais.","You move exactly the number rolled, following the small arrows. Possible lands glow, and the picture shows what you can recruit there. Tap the marsh.")},
  {at:".offer .tile",until:g=>!!g.w[0].r,t:()=>tr("Recrutez","Recruit"),x:()=>tr("Votre compagnie a bougé : elle peut recruter. Avec un ogre dans un marais, vous obtenez un autre ogre. Touchez-le.","Your warband moved, so it may recruit. With an ogre in a marsh you get another ogre. Tap it.")},
  {at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("C’est tout pour ce tour.","That is all for this turn.")},
  ...botTurn(2,8,"ogre"),
  {at:OK,top:1,until:(g,u)=>!u.sheet,t:()=>tr("Le tour du bot","The bot’s turn"),x:()=>tr("Après chaque tour du bot, ce résumé dit ce qu’il a fait.","After each of the bot’s turns, this summary says what it did.")},
  {at:ROLL,until:(g,u)=>!!u.parting,t:()=>tr("Compagnie pleine","Full warband"),x:()=>tr("× 2 veut dire que vous avez deux ogres. Avec 6 créatures, votre compagnie est pleine : il faut la scinder en deux.","× 2 means that you have two ogres. With 6 creatures your warband is full: it has to be split in two.")},
  {at:OK,top:1,until:g=>g.w.length>2,t:()=>tr("Deux groupes","Two groups"),x:()=>tr("D’un côté celles qui restent, de l’autre celles qui partent. Toucher une créature la change de groupe. Les groupes sont déjà prêts : confirmez.","Some stay, the others leave. Tapping a creature moves it to the other group. The groups are ready: confirm.")},
  {at:ROLL,die:1,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Vous avez maintenant deux compagnies. Un seul lancer sert aux deux.","You now have two warbands. One roll is used for both.")},
  {at:".tabs button:nth-child(2)",until:(g,u)=>u.sel===2,t:()=>tr("Choisissez une compagnie","Choose a warband"),x:()=>tr("Touchez son emblème pour choisir celle qui part. Votre titan reste à l’abri dans l’autre.","Tap its emblem to choose the one that leaves. Your titan stays safe in the other.")},
  {at:landAt(3),until:g=>g.w[2].h===3,t:()=>tr("Avancez de 1","Move 1"),x:()=>tr("Touchez la brousse. L’autre compagnie peut rester : une seule doit bouger à chaque tour.","Tap the brush. The other warband may stay: only one has to move each turn.")},
  {at:".offer .tile",until:g=>!!g.w[2].r,t:()=>tr("Recrutez","Recruit"),x:()=>tr("Votre gargouille en attire une autre.","Your gargoyle attracts another one.")},
  {at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("Au bot de jouer.","The bot plays next.")},
  ...botTurn(4,17),
  {at:OK,top:1,until:(g,u)=>!u.sheet,t:()=>tr("Il s’approche","It is getting closer"),x:()=>tr("Son titan est maintenant à votre portée !","Its titan is now within your reach!")},
  {next:1,at:".guides",t:()=>tr("Besoin d’aide ?","Need help?"),x:()=>tr("Ces boutons sont toujours là : les mouvements, les créatures, les recrues, et les dernières actions.","These buttons are always there: movement, creatures, recruits, and the latest actions.")},
  {at:ROLL,die:3,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Il vous faut un 3 pour l’atteindre…","You need a 3 to reach it…")},
  {at:".tabs button:nth-child(2)",until:(g,u)=>u.sel===2,t:()=>tr("Un 3 !","A 3!"),x:()=>tr("Choisissez la compagnie de l’ange, la plus proche.","Choose the angel’s warband, the closest one.")},
  {at:landAt(17),until:g=>g.w[2].h===17,t:()=>tr("Attaquez","Attack"),x:()=>tr("Arriver sur une case ennemie lance un combat. Touchez la compagnie du bot.","Landing on an enemy starts a battle. Tap the bot’s warband.")},
  {at:GO,skip:g=>g.ph!==1,until:g=>g.ph!==1,t:()=>tr("Terminez les déplacements","Finish moving"),x:()=>tr("Le combat vient ensuite.","The battle comes next.")},
  {at:".dock .scroll .btn.main",until:g=>g.win!==null,t:()=>tr("Au combat !","To battle!"),x:()=>tr("Dans ce mode, le combat se règle tout seul. Plus de force donne plus de dés.","In this mode the battle resolves by itself. More power means more dice.")},
  {at:OK,top:1,until:(g,u)=>!u.sheet,t:()=>tr("Le résultat","The result"),x:()=>tr("Les créatures barrées sont perdues. Le titan du bot est tombé !","Crossed out creatures are lost. The bot’s titan has fallen!")},
  {end:1,t:()=>tr("Bravo, vous avez gagné !","Well done, you won!"),x:()=>tr("Vous savez l’essentiel : lancer, bouger, combattre, recruter. Dans une vraie partie, tous les 100 points vous donnent un ange, et personne n’attaque pendant les premiers tours.","You know the basics: roll, move, fight, recruit. In a real game every 100 points gives you an angel, and nobody attacks during the first rounds.")}
];
const tutoShown=TUTO.filter(s=>!s.auto);

// The magenta frame and the bubble. While it is there, only its target can be tapped.
function Coach({step,go,skip,end}){
  const[box,setBox]=useState(null),[no,setNo]=useState(0);
  useEffect(()=>{
    const el=()=>step.at&&document.querySelector(step.at);
    const look=()=>{const e=el();if(!e)return setBox(null);const r=e.getBoundingClientRect(),b=[r.left,r.top,r.width,r.height].map(Math.round);setBox(o=>o&&o+""===b+""?o:b)};
    const first=el();if(first&&first.scrollIntoView&&!first.closest("svg"))first.scrollIntoView({block:"nearest"});
    look();const t=setInterval(look,150);
    const guard=e=>{
      const k=e.type==="keydown";if(k&&!["Enter"," ","Escape"].includes(e.key))return;
      const on=e.target;if(on.closest&&on.closest(".coach")&&e.key!=="Escape")return;
      const me=step.until&&el();if(me&&me.contains(on)&&e.key!=="Escape")return;
      e.preventDefault();e.stopPropagation();setNo(x=>x+1);
    };
    document.addEventListener("click",guard,true);document.addEventListener("keydown",guard,true);
    return()=>{clearInterval(t);document.removeEventListener("click",guard,true);document.removeEventListener("keydown",guard,true)};
  },[step]);
  if(step.auto)return null;
  const H=globalThis.innerHeight||800,W=globalThis.innerWidth||400,up=box&&box[1]>H-box[1]-box[3];
  // next to the target, on the roomier side; never outside the screen
  const wide=Math.min(360,W-24),left=box?Math.max(12,Math.min(W-wide-12,box[0]+box[2]/2-wide/2)):0;
  const place=box?{width:wide,left,...(step.top?{top:10}:up?{bottom:Math.min(H-190,H-box[1]+16)}:{top:Math.min(H-240,box[1]+box[3]+16)})}:undefined;
  if(step.at&&!box)return null;
  const n=tutoShown.indexOf(step)+1;
  return h("div",{className:"coach"+(box?"":" alone")},
    box&&h("div",{key:"r"+no,className:"ring"+(no?" no":""),style:{left:box[0]-6,top:box[1]-6,width:box[2]+12,height:box[3]+12}}),
    h("div",{key:"b",className:"bubble",style:place,role:"status"},h("small",null,n+" / "+tutoShown.length),h("h3",null,step.t()),h("p",null,step.x()),
      step.next&&h("button",{className:"btn main",onClick:go},tr("Suivant","Next")),step.end&&end,
      !step.end&&h("button",{className:"skip",onClick:skip},tr("Passer le tutoriel","Skip the tutorial"))));
}
