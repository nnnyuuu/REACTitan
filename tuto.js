// Tutorial: a short first game with chosen dice, a scripted bot and one allowed action at a time.
// Each step points at something (at: CSS selector) and either waits for a tap on it (until) or shows a "next" button (next).
// first: the text comes in a popup of its own; after OK only the frame stays. For targets in tall windows, which a bubble would hide.
// free: the same popup, then the player does it alone, with nothing blocked, until (until) is true.
// pop steps are shown by the window of the main action (todo in app.js), with their text (x) in it.
// band: the warband whose creatures are shown, in the floating interface.
// auto steps are played for the bot; wait steps show nothing. It uses the real rules and screens: nothing here is a copy of the game.
// In the battle the player rolls well and the bot badly, whatever is played.
function tutoDice(g,fn){
  const real=Math.random;let k=g.log.length;
  Math.random=()=>((g.b&&g.b.striker===0?[6,4,5,2,6,3]:[2,1,4,3,1,5])[k++%6]-.5)/6;
  try{return fn()}finally{Math.random=real}
}
// the bot in the battle: it walks to the nearest enemy, or to the middle of the board
function tutoFoe(g){
  const b=g.b;if(b.phase!=="move")return battleStep(g,1);
  const u=b.u.find(u=>u.s===b.side&&!u.moved&&reach(b,u).length);
  if(u){const near=p=>{const l=on(b).filter(x=>x.s!==u.s).map(x=>hd(p,x.at));return l.length?Math.min(...l):hd(p,CENTER)};u.at=reach(b,u).sort((p,q)=>near(p)-near(q))[0];u.moved=1;return}
  advance(g);
}
function tutoGame(name){
  const g=fresh({...MODES.beginner,back:1,truce:0},[name,"Bot"],{bot:{seat:1,level:0}});
  g.p=0;g.log=[["start",name,0]];
  Object.assign(g.w[0],{h:4,sym:0,c:["titan","angel","ogre","gargoyle","ogre","centaur"]});
  Object.assign(g.w[1],{h:13,sym:3,c:["titan","ogre"]});
  return g;
}
// Practice: one battle between two random warbands of about the same worth. Each grew like in a game, one recruit at a time.
function practiceGame(name,hz){
  const g=fresh({...MODES.beginner,back:1,hz,truce:0},[name,tr("Bot facile","Easy bot")],{bot:{seat:1,level:0}}),any=l=>l[Math.floor(Math.random()*l.length)],worth=c=>c.reduce((t,n)=>t+C[n][0]*C[n][1],0);
  const band=()=>{const c=[...BASE,any(BASE)];while(c.length<7){const l=recruits({c},any(lands));if(l.length)c.push(any([l[l.length-1],any(l)]))}return c.sort((x,y)=>worth([y])-worth([x])).slice(0,5)};
  const mine=band();let its=band();for(let k=0;k<300&&Math.abs(worth(its)/worth(mine)-1)>.1;k++)its=band();
  const place=any(LAND.map((_,j)=>j).filter(j=>LAND[j]!=="tower"&&(!hz||HZ[LAND[j]].kinds.some(k=>["tree","bog","cliff"].includes(k)))));
  g.w.forEach((w,o)=>{w.h=place;w.c=[mine,its][o];w.from=any([0,1,2])});
  g.p=any([0,1]);g.ph=2;g.t=10;g.log=[];startBattle(g,g.p);settle(g);return g;
}
const ROLL=".actions .btn.main",GO=".actions .btn:not(.tool)",OK=".sheet footer .btn.main",READ=".dock .scene .btn.main",landAt=j=>`[data-land="${j}"]`;
const botTurn=(die,to,rec)=>[{auto:n=>rollDie(n,die)},{auto:n=>moveBand(n,1,to)},...(rec?[{auto:n=>recruit(n,1,rec)}]:[]),{auto:n=>endTurn(n)}];
const TUTO=[
  // round 1 (from a jungle, so that a tower is one step away in round 2): what is on the screen, then a first move
  {next:1,t:()=>tr("Bienvenue !","Welcome!"),x:()=>tr("Une partie très courte, en trois tours. Suivez le cadre magenta : c’est là qu’il faut regarder ou toucher. Pour quitter, utilisez le menu en haut à gauche.","A very short game, in three rounds. Follow the magenta frame: that is where to look or tap. To leave, use the menu at the top left.")},
  {next:1,at:landAt(4),t:()=>tr("Vous êtes ici","You are here"),x:()=>tr("Cet emblème mauve est votre compagnie, un groupe de créatures qui voyagent ensemble.","This purple emblem is your warband, a group of creatures that travel together.")},
  {next:1,at:".dock .bands,.troops",band:0,t:()=>tr("Vos créatures","Your creatures"),x:()=>tr("À gauche la force, à droite l’habileté. Le titan est votre chef : s’il meurt, vous perdez. Votre but est d’éliminer le titan adverse.","Power on the left, skill on the right. The titan is your leader: if it dies, you lose. Your goal is to defeat the enemy titan.")},
  {at:landAt(13),until:(g,u)=>u.sel===1,t:()=>tr("L’adversaire","The enemy"),x:()=>tr("Le bot est ici, en cyan. Touchez sa compagnie.","The bot is here, in cyan. Tap its warband.")},
  {next:1,at:".dock .bands,.troops",band:1,clear:1,t:()=>tr("Créatures cachées","Hidden creatures"),x:()=>tr("Vous voyez combien de créatures il a, mais pas lesquelles. Lui non plus ne voit pas les vôtres.","You see how many creatures it has, but not which ones. It cannot see yours either.")},
  {next:1,at:".guides button:nth-child(1)",t:()=>tr("Aide : Mouvement","Help: Movement"),x:()=>tr("Un doute sur un déplacement ou une flèche ? La réponse est ici.","Not sure about a move or an arrow? The answer is here.")},
  {next:1,at:".guides button:nth-child(2)",t:()=>tr("Aide : Créatures","Help: Creatures"),x:()=>tr("Toutes les créatures du jeu, avec leur force et leurs pouvoirs.","Every creature of the game, with its strength and powers.")},
  {next:1,at:".guides button:nth-child(3)",t:()=>tr("Aide : Recrutement","Help: Recruiting"),x:()=>tr("Quelle créature obtenir, sur quelle case.","Which creature you can get, and on which land.")},
  {next:1,at:".steps",t:()=>tr("Les étapes d’un tour","The steps of a turn"),x:()=>tr("Un tour suit toujours cet ordre : scinder si on veut, bouger avec le dé, puis recruter. Un combat s’ajoute quand une compagnie en attaque une autre. Commençons !","A turn always follows this order: split if you want, move with the die, then recruit. A battle is added when a warband attacks another. Let’s start!")},
  {pop:1,at:ROLL,die:3,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Votre tour commence toujours par un lancer.","Your turn always starts with a roll.")},
  {at:landAt(0),until:(g,u)=>u.aimed===0||g.w[0].h===0,t:()=>tr("Avancez de 3","Move 3"),x:()=>tr("Vous avancez exactement du nombre du dé, en suivant les petites flèches. Les cases possibles sont entourées de vert. Touchez cette plaine pour voir ce qu’elle offre.","You move exactly the number rolled, following the small arrows. Possible lands are outlined in green. Tap this plain to see what it offers.")},
  {at:GO,skip:g=>g.w[0].h===0,until:g=>g.w[0].h===0,t:()=>tr("Regardez avant d’y aller","Look before you go"),x:()=>tr("Voici tout ce que donne cette case. En couleur, ce que vous pourrez y recruter : ici, un centaure. Touchez « Y aller ». Toucher la case une deuxième fois fait la même chose.","This is all that this land gives. In color, what you could recruit there: here, a centaur. Tap “Go there”. Tapping the land a second time does the same.")},
  {pop:1,at:".offer .tile",until:g=>!!g.w[0].r,t:()=>tr("Recrutez","Recruit"),x:()=>tr("Votre compagnie a bougé : elle recrute. En plaine, un centaure en attire un autre.","Your warband moved: it recruits. On a plain, a centaur brings another one.")},
  {pop:1,at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("C’est tout pour ce premier tour.","That is all for this first round.")},
  ...botTurn(2,15),
  // round 2: latest actions, splitting, a tower
  {at:READ,until:(g,u)=>!u.sheet,t:()=>tr("Le tour du bot","The bot’s turn"),x:()=>tr("Après chaque tour adverse, ce résumé dit ce qui s’est passé.","After each enemy turn, this summary says what happened.")},
  {at:".guides .only",until:(g,u)=>!!u.sheet&&u.sheet.k==="log",t:()=>tr("Dernières actions","Latest actions"),x:()=>tr("Vous avez manqué quelque chose ? Touchez ce bouton.","Missed something? Tap this button.")},
  {at:".sheet .x",first:1,until:(g,u)=>!u.sheet,t:()=>tr("Tout est noté","It is all written down"),x:()=>tr("Les actions des deux joueurs, tour par tour, la plus récente en haut. Fermez la fenêtre.","The actions of both players, round by round, the most recent at the top. Close the window.")},
  {pop:1,at:ROLL,until:(g,u)=>!!u.parting,t:()=>tr("Compagnie pleine","Full warband"),x:()=>tr("× 2 veut dire deux créatures pareilles. Avec 7 créatures, votre compagnie est pleine et ne peut plus recruter. Il faut la scinder : deux compagnies recrutent deux fois plus.","× 2 means two creatures of a kind. With 7 creatures your warband is full and cannot recruit any more. It has to be split: two warbands recruit twice as much.")},
  {at:OK,first:1,until:g=>g.w.length>2,t:()=>tr("Deux groupes","Two groups"),x:()=>tr("En haut celles qui restent, en bas celles qui partent. Toucher une créature la change de groupe. Les groupes sont déjà prêts : confirmez.","Above, those that stay; below, those that leave. Tapping a creature moves it to the other group. The groups are ready: confirm.")},
  {pop:1,at:ROLL,die:1,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Vous avez maintenant deux compagnies. Un seul lancer sert aux deux.","You now have two warbands. One roll is used for both.")},
  {at:".crew .own button:nth-of-type(2)",until:(g,u)=>u.sel===2,t:()=>tr("Choisissez une compagnie","Choose a warband"),x:()=>tr("Toutes les compagnies sont à côté de la carte, avec leur nombre de créatures. Touchez celle qui part. Votre titan reste à l’abri dans l’autre.","All the warbands are next to the map, with their number of creatures. Tap the one that leaves. Your titan stays safe in the other.")},
  {at:landAt(1),until:g=>g.w[2].h===1,t:()=>tr("Entrez dans la tour","Enter the tower"),x:()=>tr("On s’arrête dans une tour seulement depuis une case voisine, avec un 1. C’est votre chance : touchez-la deux fois, pour voir puis pour y aller.","You stop in a tower only from a land next to it, with a 1. This is your chance: tap it twice, to look and then to go.")},
  {pop:1,at:GO,skip:g=>g.ph!==1,until:g=>g.ph!==1,t:()=>tr("L’autre peut rester","The other may stay"),x:()=>tr("Une seule compagnie doit bouger à chaque tour. Terminez les déplacements.","Only one warband has to move each turn. Finish moving.")},
  {pop:1,at:".offer .tiles",until:g=>!!g.w[2].r,t:()=>tr("Cadeau de la tour","A gift from the tower"),x:()=>tr("Une tour offre une créature gratuite. Touchez celle que vous voulez, puis recrutez-la.","A tower offers a free creature. Tap the one you want, then recruit it.")},
  {pop:1,at:GO,until:g=>g.p===1,t:()=>tr("Terminez le tour","End your turn"),x:()=>tr("Au bot de jouer.","The bot plays next.")},
  ...botTurn(3,3),
  // round 3: a small battle, won by the player
  {at:READ,until:(g,u)=>!u.sheet,t:()=>tr("Il s’approche","It is getting closer"),x:()=>tr("Le bot est maintenant à votre portée !","The bot is now within your reach!")},
  {pop:1,at:ROLL,die:2,until:g=>g.ph===1,t:()=>tr("Lancez le dé","Roll the die"),x:()=>tr("Il vous faut un 2 pour l’atteindre…","You need a 2 to reach it…")},
  {at:".crew .own button:nth-of-type(2)",until:(g,u)=>u.sel===2,t:()=>tr("Un 2 !","A 2!"),x:()=>tr("Choisissez la compagnie de la tour.","Choose the warband in the tower.")},
  {at:landAt(3),until:g=>g.w[2].h===3,t:()=>tr("Attaquez","Attack"),x:()=>tr("Arriver sur une case ennemie lance un combat. Vous êtes 4 contre 2 : touchez deux fois la compagnie du bot.","Landing on an enemy starts a battle. You are 4 against 2: tap the bot’s warband twice.")},
  {pop:1,at:GO,skip:g=>g.ph!==1,until:g=>g.ph!==1,t:()=>tr("Terminez les déplacements","Finish moving"),x:()=>tr("Le combat vient ensuite.","The battle comes next.")},
  {pop:1,battle:1,at:".dock .scroll .btn.main",until:g=>!!g.b,t:()=>tr("Au combat !","To battle!"),x:()=>tr("Touchez le bouton pour ouvrir le plateau de combat.","Tap the button to open the battle board.")},
  {wait:1,fight:1,until:g=>actor(g)===0},
  {free:1,fight:1,until:g=>!g.b||g.b.phase!=="move"||g.b.side!==0,t:()=>tr("Placez vos créatures","Place your creatures"),x:()=>tr("Touchez une case verte pour placer la créature choisie : vous entrez par le côté à votre couleur. Collez-la à un ennemi, puis passez à la suivante. Terminez quand elles sont toutes entrées. Sur chacune : sa vie à gauche, son habileté à droite.","Tap a green hex to place the chosen creature: you come in by the side in your color. Put it right next to an enemy, then do the next one. Finish when they are all in. On each one: health on the left, skill on the right.")},
  {wait:1,fight:1,until:g=>g.win!==null||(g.b&&actor(g)===0)},
  {free:1,fight:1,skip:g=>g.win!==null,until:g=>g.win!==null,t:()=>tr("Attaquez !","Attack!"),x:()=>tr("Touchez un ennemi en rouge pour le frapper, puis touchez les dés. « 4+ » sur lui veut dire : chaque dé de 4 ou plus est un coup réussi. Il riposte, puis on bouge et on frappe encore. Visez le titan !","Tap a red enemy to strike it, then tap the dice. “4+” on it means: each die of 4 or more is a hit. It strikes back, then you move and strike again. Aim for the titan!")},
  {at:OK,until:(g,u)=>!u.sheet,t:()=>tr("Combat gagné","Battle won"),x:()=>tr("Le titan du bot est tombé !","The bot’s titan has fallen!")},
  {end:1,t:()=>tr("Bravo, vous avez gagné !","Well done, you won!"),x:()=>tr("Vous savez l’essentiel : lancer, bouger, combattre, recruter. Dans une vraie partie, tous les 100 points vous donnent un ange, et personne n’attaque pendant les premiers tours.","You know the basics: roll, move, fight, recruit. In a real game every 100 points gives you an angel, and nobody attacks during the first rounds.")}
];
const tutoShown=TUTO.filter(s=>!s.auto&&!s.wait);

// Where the bubble goes: near the target, never on it, and if possible not on the part of the screen it talks about.
function tutoPlace(r,size,W,H,avoid){
  const[w,hi]=size,clamp=(v,m)=>Math.max(8,Math.min(m,v)),pad=16;
  const over=(x,y,o,p=0)=>Math.max(0,Math.min(x+w,o.right+p)-Math.max(x,o.left-p))*Math.max(0,Math.min(y+hi,o.bottom+p)-Math.max(y,o.top-p));
  const lefts=[clamp(r.left+r.width/2-w/2,W-w-8),r.left-pad-w,r.right+pad,...avoid.map(o=>o.left-w-10)].filter(x=>x>=8&&x+w<=W-8);
  let best=null;
  lefts.forEach(x=>{for(let y=8;y<=Math.max(8,H-hi-8);y+=6){
    const far=Math.max(0,r.top-y-hi,y-r.bottom)+Math.max(0,r.left-x-w,x-r.right);
    const v=over(x,y,r,pad)*100+avoid.reduce((k,o)=>k+over(x,y,o)*(o.weight||1),0)+far;
    if(!best||v<best.v)best={v,x,y};
  }});
  return best?[best.x,best.y]:[8,8];
}
// The magenta frame and the bubble. While they are there, only the target and the menu can be tapped.
function Coach({step,aside,go,end}){
  const[box,setBox]=useState(null),[no,setNo]=useState(0),[read,setRead]=useState(false),bubble=useRef(null);
  const popup=!step.at||(step.first&&!read),off=aside||step.auto||step.wait||(step.free&&read);
  useEffect(()=>{
    if(aside||(step.free&&read))return;
    const el=()=>!popup&&step.at&&document.querySelector(step.at);let last="",tries=0;
    // shown only once the target stands still: windows slide in. An animation that never ends must not block the player
    const look=()=>{
      const e=el(),win=e&&e.closest(".sheet");if(!e||(win&&tries++<15&&win.getAnimations&&win.getAnimations().some(x=>x.playState!=="finished"))){last="";return setBox(null)}
      const r=e.getBoundingClientRect(),W=innerWidth,H=innerHeight,now=[r.left,r.top,r.width,r.height,W,H].map(Math.round)+"";
      if(now!==last){last=now;return setBox(null)}
      const b=bubble.current,home=e.closest(".sheet,.dock,.stage,.guides,.crew,.troops"),menu=document.querySelector(W>=900?".side":".top"),rect=(x,weight)=>{const q=x.getBoundingClientRect();return{left:q.left,right:q.right,top:q.top,bottom:q.bottom,weight}};
      const own=b&&b.getBoundingClientRect(),at=b?tutoPlace(r,[own.width,own.height],W,H,[home&&!(W>=900&&home.matches(".stage"))&&rect(home,2),menu&&rect(menu,1)].filter(Boolean)):null;
      const next=[r.left,r.top,r.width,r.height,...(at||[])].map(Math.round);
      setBox(o=>o&&o+""===next+""?o:next);
    };
    const first=el();if(first&&first.scrollIntoView)first.scrollIntoView({block:"nearest",inline:"nearest"});
    look();const t=setInterval(look,90);
    const guard=e=>{
      const k=e.type==="keydown";if(k&&!["Enter"," ","Escape"].includes(e.key))return;
      const on=e.target,esc=k&&e.key==="Escape";
      if(!esc&&on.closest&&(on.closest(".coach")||on.closest(".top .x")))return;
      const me=step.until&&el();if(!esc&&me&&me.contains(on))return;
      e.preventDefault();e.stopPropagation();setNo(x=>x+1);
    };
    document.addEventListener("click",guard,true);document.addEventListener("keydown",guard,true);
    return()=>{clearInterval(t);document.removeEventListener("click",guard,true);document.removeEventListener("keydown",guard,true)};
  },[step,read,aside]);
  if(off)return null;
  const talk=!(step.first&&read);
  return h("div",{className:"coach"+(popup?" alone":"")},
    box&&h("div",{key:"r"+no,className:"ring"+(no?" no":""),style:{left:box[0]-6,top:box[1]-6,width:box[2]+12,height:box[3]+12}}),
    talk&&h("div",{key:"b",ref:bubble,className:"bubble",style:popup?undefined:box&&box.length>4?{left:box[4],top:box[5]}:{left:8,top:8,visibility:"hidden"},role:"status"},h("small",null,tutoShown.indexOf(step)+1+" / "+tutoShown.length),h("h3",null,step.t()),h("p",null,step.x()),
      step.next&&h("button",{className:"btn main",onClick:go},tr("Suivant","Next")),(step.first||step.free)&&h("button",{className:"btn main",onClick:()=>setRead(true)},"OK"),step.end&&end));
}
