// Profiles, ranking and statistics. A profile is a name and a favorite color, kept on the device: no account, no password.
// The same name on another device is the same player. Each finished game is one line in the database, at stats/<id of the game>,
// that everyone can read and nobody can change (database.rules.json). Everything shown is counted from these lines:
// {d: date, n: names, b: [seat, level] of the bot, w: winner (2: draw), t: rounds, q: given up}
// titan2Stats: the last ranking received, with the lines of this device still to send (without ok).
const myName=()=>(store("titan2Name")||"").trim();
const myColor=()=>PALETTE[+store("titan2Color")]?+store("titan2Color"):0;
const otherColor=c=>c===1?0:1;
// The player invited brings their own name and color. x.open holds the word that stood for the name until then.
// Both like the same color: the one who made the game keeps it
function joinGame(x,name,color){
  const was=x.open,c=x.cfg.col[0];delete x.open;x.n[1]=name;
  x.log=x.log.map(e=>e.map(v=>v===was?name:v));x.cfg.col=[c,color===c?otherColor(c):color];
}
const results=()=>{try{const l=JSON.parse(store("titan2Stats"));return Array.isArray(l)?l:[]}catch(e){return[]}};
const keepResults=l=>store("titan2Stats",JSON.stringify(l));
// a game counts once, even when it is opened again, and both devices of an online game send the same line. Not counted: given up
// in the first round, nobody came, or a player against themselves
function keepResult(g){
  if(g.win===null||g.open||(g.quit&&g.t<2)||(!g.bot&&g.n[0].trim().toLowerCase()===g.n[1].trim().toLowerCase()))return;
  const l=results(),id=g.id||[g.n,g.t,g.s,g.win].join();if(l.some(x=>x.id===lineId(id)||x.id===id))return;
  keepResults([...l,{id:lineId(id),d:Date.now(),n:g.n,...(g.bot?{b:[g.bot.seat,g.bot.level]}:{}),w:g.win,t:Math.floor(g.t/2)+1,...(g.quit?{q:1}:{})}]);
  syncResults().catch(()=>{});
}
const lineId=id=>id.replace(/[^\w-]/g,"_").slice(0,60);// the database refuses some characters
const toSend=()=>results().filter(x=>!x.ok);
// gets the ranking of everyone and sends the lines that wait here. A line that cannot be sent waits for the next time
async function syncResults(){
  if(!DB)throw Error("no database");
  const q=await fetch(DB+"/stats.json");if(!q.ok)throw q.status;
  const there=await q.json()||{};
  for(const x of toSend()){
    const{id,...line}=x,k=lineId(id);if(there[k])continue;
    const p=await fetch(DB+"/stats/"+k+".json",{method:"PUT",body:JSON.stringify(line)});if(p.ok)there[k]=line;
  }
  keepResults([...Object.entries(there).filter(([,x])=>x&&Array.isArray(x.n)).map(([id,x])=>({...x,id,ok:1})).sort((a,b)=>a.d-b.d),...toSend().filter(x=>!there[lineId(x.id)])]);
}
// the same name is the same profile, whatever the capitals. A bot is known by its level, in any language
const isBot=(x,o)=>!!x.b&&x.b[0]===o;
const whoIs=(x,o)=>isBot(x,o)?"#"+x.b[1]:x.n[o].trim().toLowerCase();
const nameOf=(x,o)=>isBot(x,o)?x.b[1]?tr("Bot difficile","Hard bot"):tr("Bot facile","Easy bot"):x.n[o].trim();
// one line per player, the best first: most games won, then the best share of games won. kind: 0 every game, 1 online, 2 against a bot.
// against: only the games of that player, seen from the others, bots included
function ranking(l,kind,against){
  const all={};
  l.filter(x=>!kind||!x.b===(kind===1)).forEach(x=>[0,1].forEach(o=>{
    if(against?whoIs(x,1-o)!==against:isBot(x,o))return;
    const k=whoIs(x,o),r=all[k]=all[k]||{k,bot:isBot(x,o),games:0,won:0,lost:0,draw:0,rounds:0};
    r.name=nameOf(x,o);r.games++;r.rounds+=x.t;r[x.w===2?"draw":x.w===o?"won":"lost"]++;
  }));
  return Object.values(all).sort((a,b)=>b.won-a.won||b.won/b.games-a.won/a.games||b.games-a.games);
}
