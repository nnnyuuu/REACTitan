// Tutorial: a short first game with fixed dice, a scripted bot and one allowed action at a time.
// Each step points at something (at: CSS selector) and either waits for a tap on it (until) or shows a "next" button (next).
// top puts the bubble at the top of the screen, when it would hide what it talks about.
// auto steps are played for the bot. It uses the real rules and screens: nothing here is a copy of the game.
const TUTO_SEED=6;
function seeded(s,fn){
  const real=Math.random;
  Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  try{return fn()}finally{Math.random=real}
}
function tutoGame(name){
  const g=fresh({...MODES.beginner,truce:0},[name,"Bot"],{bot:{seat:1,level:0}});
  g.p=0;g.log=[["start",name,0]];
  Object.assign(g.w[0],{h:0,sym:0,c:["titan","angel","ogre","gargoyle","centaur"]});
  Object.assign(g.w[1],{h:6,sym:3,c:["titan","ogre"]});
  return g;
}
const ROLL=".actions .btn.main",GO=".actions .btn:not(.tool)",OK=".sheet footer .btn.main",landAt=j=>`[data-land="${j}"]`;
const botTurn=(die,to,rec)=>[{auto:n=>rollDie(n,die)},{auto:n=>moveBand(n,1,to)},...(rec?[{auto:n=>recruit(n,1,rec)}]:[]),{auto:n=>endTurn(n)}];
const TUTO=[
  // round 1: what is on the screen, then a first move
  {next:1,t:()=>tr("Bienvenue !","Welcome!"),x:()=>tr("Je vous guide dans une partie très courte, en trois tours. Suivez le cadre magenta : c’est là qu’il faut regarder ou toucher.","I will guide you through a very short game of three rounds. Follow the magenta frame: that is where to look or tap.")},
  {next:1,at:landAt(0),t:()=>tr("Vous êtes ici","You are here"),x:()=>tr("Cet emblème rouge est votre compagnie, un groupe de créatures qui voyagent ensemble.","This red emblem is your warband, a group of creatures that travel together.")},
  {next:1,at:".dock .bands",t:()=>tr("Vos créatures","Your creatures"),x:()=>tr("À gauche la force, à droite l’habileté. Le titan est votre chef : s’il meurt, vous perdez. Votre but est d’éliminer le titan adverse.","Power on the left, skill on the right. The titan is your leader: if it dies, you lose. Your goal is to defeat the enemy titan.")},
  {at:landAt(6),until:(g,u)=>u.sel===1,t:()=>tr("L’adversaire","The enemy"),x:()=>tr("Le bot est ici, en bleu. Touchez sa compagnie.","The bot is here, in blue. Tap its warband.")},
  {next:1,at:".dock .bands",clear:1,t:()=>tr("Créatures cachées","Hidden creatures"),x:()=>tr("Vous voyez combien de créatures il a, mais pas lesquelles. Lui non plus ne voit pas les vôtres.","You see how many creatures it has, but not which ones. It cannot see yours either.")},
  {next:1,at:".guides button:nth-child(1)",t:()=>tr("Aide : Mouvement","Help: Movement"),x:()=>tr("Un doute sur un déplacement ou une flèche ? La réponse est ici.","Not sure about a move or an arrow? The answer is here.")},
  {next:1,at:".guides button:nth-child(2)",t:()=>tr("Aide : Créatures","Help: Creatures"),x:()=>tr("Toutes les créatures du jeu, avec leur force et leurs pouvoirs.","Every creature of the game, with its strength and powers.")},
  {next:1,at:".guides button:nth-child(3)",t:()=>tr("Aide : Recrutement","Help: Recruiting"),x:()=>tr("Quelle créature obtenir, sur quelle case.","Which creature you can get, and on which land.")},
  {next:1,at:".steps",t:()=>tr("Les étapes d’un tour","The steps of a turn"),x:()=>tr("Un tour suit toujours cet ordre : dé, déplacement, combat, recrutement. Commençons !","A turn always follows this order: die, move, battle, recruit. Let’s start!")},
  {at:ROLL,die:4,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Touchez le bouton.","Tap the button.")},
  {at:landAt(15),until:g=>g.w[0].h===15,t:()=>tr("Avancez de 4","Move 4"),x:()=>tr("Vous avancez exactement du nombre du dé, en suivant les petites flèches. Les cases possibles brillent, et l’image montre ce que vous pourrez y recruter. Touchez ce bois.","You move exactly the number rolled, following the small arrows. Possible lands glow, and the picture shows what you can recruit there. Tap these woods.")},
  {at:".offer .tile",until:g=>!!g.w[0].r,t:()=>tr("Recrutez","Recruit"),x:()=>tr("Votre compagnie a bougé : elle peut recruter. Avec un centaure dans un bois, vous obtenez un autre centaure. Touchez-le.","Your warband moved, so it may recruit. With a centaur in the woods you get another centaur. Tap it.")},
  {at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("C’est tout pour ce premier tour.","That is all for this first round.")},
  ...botTurn(2,5),
  // round 2: latest actions, splitting, a tower
  {at:OK,top:1,until:(g,u)=>!u.sheet,t:()=>tr("Le tour du bot","The bot’s turn"),x:()=>tr("Après chaque tour adverse, ce résumé dit ce qui s’est passé.","After each enemy turn, this summary says what happened.")},
  {at:".guides .only",until:(g,u)=>!!u.sheet,t:()=>tr("Dernières actions","Latest actions"),x:()=>tr("Vous avez manqué quelque chose ? Touchez ce bouton.","Missed something? Tap this button.")},
  {at:".sheet .x",until:(g,u)=>!u.sheet,t:()=>tr("Tout est noté","It is all written down"),x:()=>tr("Les actions des deux joueurs, tour par tour, la plus récente en haut. Fermez la fenêtre.","The actions of both players, round by round, the most recent at the top. Close the window.")},
  {at:ROLL,top:1,until:(g,u)=>!!u.parting,t:()=>tr("Compagnie pleine","Full warband"),x:()=>tr("× 2 veut dire que vous avez deux centaures. Avec 6 créatures, votre compagnie est pleine et ne peut plus recruter. Il faut la scinder : deux compagnies recrutent deux fois plus.","× 2 means that you have two centaurs. With 6 creatures your warband is full and cannot recruit any more. It has to be split: two warbands recruit twice as much.")},
  {at:OK,top:1,until:g=>g.w.length>2,t:()=>tr("Deux groupes","Two groups"),x:()=>tr("En haut celles qui restent, en bas celles qui partent. Toucher une créature la change de groupe. Les groupes sont déjà prêts : confirmez.","Above, those that stay; below, those that leave. Tapping a creature moves it to the other group. The groups are ready: confirm.")},
  {at:ROLL,die:1,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Vous avez maintenant deux compagnies. Un seul lancer sert aux deux.","You now have two warbands. One roll is used for both.")},
  {at:".tabs button:nth-child(2)",until:(g,u)=>u.sel===2,t:()=>tr("Choisissez une compagnie","Choose a warband"),x:()=>tr("Touchez son emblème pour choisir celle qui part. Votre titan reste à l’abri dans l’autre.","Tap its emblem to choose the one that leaves. Your titan stays safe in the other.")},
  {at:landAt(18),until:g=>g.w[2].h===18,t:()=>tr("Entrez dans la tour","Enter the tower"),x:()=>tr("On entre dans une tour seulement depuis une case voisine, avec un 1. C’est votre chance : touchez-la.","You enter a tower only from a land next to it, with a 1. This is your chance: tap it.")},
  {at:GO,skip:g=>g.ph!==1,until:g=>g.ph!==1,t:()=>tr("L’autre peut rester","The other may stay"),x:()=>tr("Une seule compagnie doit bouger à chaque tour. Terminez les déplacements.","Only one warband has to move each turn. Finish moving.")},
  {at:".offer .tiles",until:g=>!!g.w[2].r,t:()=>tr("Cadeau de la tour","A gift from the tower"),x:()=>tr("Une tour offre une créature gratuite. Touchez celle que vous voulez.","A tower offers a free creature. Tap the one you want.")},
  {at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("Au bot de jouer.","The bot plays next.")},
  ...botTurn(2,14),
  // round 3: a small battle, won by the player
  {at:OK,top:1,until:(g,u)=>!u.sheet,t:()=>tr("Il s’approche","It is getting closer"),x:()=>tr("Le bot est maintenant à votre portée !","The bot is now within your reach!")},
  {at:ROLL,die:2,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Il vous faut un 2 pour l’atteindre…","You need a 2 to reach it…")},
  {at:".tabs button:nth-child(2)",until:(g,u)=>u.sel===2,t:()=>tr("Un 2 !","A 2!"),x:()=>tr("Choisissez la compagnie de la tour.","Choose the warband in the tower.")},
  {at:landAt(14),until:g=>g.w[2].h===14,t:()=>tr("Attaquez","Attack"),x:()=>tr("Arriver sur une case ennemie lance un combat. Vous êtes 4 contre 2 : touchez la compagnie du bot.","Landing on an enemy starts a battle. You are 4 against 2: tap the bot’s warband.")},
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
