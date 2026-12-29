// Profiles, ranking and statistics. A profile is only a name: no account, no password, nothing sent anywhere.
// Each finished game is one line on this device (titan2Stats), and everything shown is counted from these lines.
// {id, d: date, n: names, b: [seat, level] of the bot, w: winner (2: draw), t: rounds, q: given up}
const results=()=>{try{const l=JSON.parse(store("titan2Stats"));return Array.isArray(l)?l:[]}catch(e){return[]}};
// a game counts once, even when it is opened again. Given up in the first round, it does not count
function keepResult(g){
  if(g.win===null||(g.quit&&g.t<2))return;
  const l=results(),id=g.id||[g.n,g.t,g.s,g.win].join();
  if(!l.some(x=>x.id===id))store("titan2Stats",JSON.stringify([...l,{id,d:Date.now(),n:g.n,...(g.bot?{b:[g.bot.seat,g.bot.level]}:{}),w:g.win,t:Math.floor(g.t/2)+1,...(g.quit?{q:1}:{})}].slice(-1000)));
}
// the same name is the same profile, whatever the capitals. A bot is known by its level, in any language
const isBot=(x,o)=>!!x.b&&x.b[0]===o;
const whoIs=(x,o)=>isBot(x,o)?"#"+x.b[1]:x.n[o].trim().toLowerCase();
const nameOf=(x,o)=>isBot(x,o)?x.b[1]?tr("Bot difficile","Hard bot"):tr("Bot facile","Easy bot"):x.n[o].trim();
// one line per player, the best first: most games won, then the best share of games won. against: only the games of that player, seen from the others
function ranking(l,against){
  const all={};
  l.forEach(x=>[0,1].forEach(o=>{
    if(against&&whoIs(x,1-o)!==against)return;
    const k=whoIs(x,o),r=all[k]=all[k]||{k,bot:isBot(x,o),games:0,won:0,lost:0,draw:0,rounds:0};
    r.name=nameOf(x,o);r.games++;r.rounds+=x.t;r[x.w===2?"draw":x.w===o?"won":"lost"]++;
  }));
  return Object.values(all).sort((a,b)=>b.won-a.won||b.won/b.games-a.won/a.games||b.games-a.games);
}
// the names already used by people, the most recent first
const knownNames=()=>{const m=new Map();results().reverse().forEach(x=>[0,1].forEach(o=>{const k=whoIs(x,o);if(!isBot(x,o)&&!m.has(k))m.set(k,nameOf(x,o))}));return[...m.values()]};
