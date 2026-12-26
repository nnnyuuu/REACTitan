// Computer player. botStep() plays one action, so the screen can show each of them.
// It never looks at what the other player's warbands contain, only at their size and place.
// level 0 easy, 1 hard.
const strength=(g,w)=>w.c.reduce((t,c)=>t+val(g,c,w.o),0);
// an enemy warband seen from outside: number of creatures times a likely value, growing with time
const guess=(g,w)=>w.c.length*(18+Math.min(10,g.t*.6));
const chance=(mine,theirs)=>1/(1+Math.exp(-9*(mine-theirs)/(mine+theirs)));
const masked=(g,me)=>({...g,w:g.w.map(w=>w.o===me?w:{...w,c:w.c.map(()=>"ogre")})});
const pickMax=(l,f)=>{let best=null,top=-Infinity;l.forEach(x=>{const v=f(x);if(v>top){top=v;best=x}});return best};
const anyOf=l=>l[Math.floor(Math.random()*l.length)];

function recruitWorth(g,w,c){
  let v=val(g,c,w.o);
  // one more of a kind that opens the next creature is worth more than its own strength
  const n=w.c.filter(x=>x===c).length+1;
  lands.forEach(k=>{const[,chain,need]=T[k],i=chain.indexOf(c);if(i>=0&&i<need.length)v+=(n===need[i]?.35:n<need[i]?.15:0)*val(g,chain[i+1],w.o)});
  return v;
}
// weight of the danger on the map for the hard bot: with twice as much it lost more games
const FEAR=.15;
// the bot stops splitting by choice once it has this many warbands (only matters on the big map)
const BANDS=5;
// how much a warband risks by standing on land j until its next turn
function danger(g,i,j){
  const w=g.w[i],mine=strength(g,w),stake=mine+(w.c.includes("titan")?350:0);
  const next={...g,p:1-w.o,ph:1,t:g.t+1,tp:1,w:g.w.map((x,k)=>k===i?{...x,h:j}:{...x,m:0})};
  let risk=0;
  g.w.forEach((e,k)=>{
    if(e.o===w.o||e.h===j)return;
    let hit=0;for(let r=1;r<=g.cfg.die;r++)if(paths({...next,roll:r},k)[j])hit++;
    if(hit)risk=Math.max(risk,hit/g.cfg.die*(1-chance(mine,guess(g,e)))*stake);
  });
  return risk;
}
function landScore(g,i,j,level){
  const w=g.w[i],k=foeAt(g,j,w.o),mine=strength(g,w),titan=w.c.includes("titan");
  // the easy bot grows bolder too, from round 9 to round 25: it accepts worse odds, comes closer, and its titan fights at last
  const late=Math.min(1,Math.max(0,g.t-16)/32);
  let v=Math.max(0,...recruits(w,LAND[j],cap(g)).map(c=>recruitWorth(g,w,c)));
  if(k>=0){
    const them=guess(g,g.w[k]),p=chance(mine,them);
    if(!level)return p>(.4+Math.random()*.3)*(1-late)&&(!titan||late>.6)?60:-60;
    // bolder as the game goes on, so that it comes to an end
    const push=Math.min(1,Math.max(0,g.t-8)/16);
    v=p*(them*1.3+20+g.t*1.5+push*80)-(1-p)*(mine*.7*(1-push*.5)+(titan?300:0)*(1-push*.7));
    if(titan&&p<.8-push*.3)v-=200*(1-push);
    return v;
  }
  if(level)return v-FEAR*danger(g,i,j);
  return v*.4+Math.random()*30-late*6*Math.min(...g.w.filter(x=>x.o!==w.o).map(x=>hd(POS[x.h],POS[j])));
}

function botStep(g,level){
  if(g.b)return battleStep(g,level);
  const me=g.p,own=g.w.map((_,i)=>i).filter(i=>g.w[i].o===me);
  if(g.ph===0||g.ph===3){
    const rec=recruiting(g)[0];
    if(rec){const[i,l]=rec;return recruit(g,i,level?pickMax(l,c=>recruitWorth(g,g.w[i],c)):anyOf(l))}
  }
  if(g.ph===0){
    // a full warband cannot recruit any more: split it, even where the rules do not ask for it. Not beyond BANDS warbands: its turns would be long to follow
    const must=own.find(i=>mustSplit(g,i)||(g.w[i].c.length>=cap(g)&&canSplit(g,i)&&own.length<BANDS));
    if(must!==undefined)return splitBand(g,must,parting(g,must,level));
    return rollDie(g,1+Math.floor(Math.random()*g.cfg.die));
  }
  if(g.ph===1){
    const seen=masked(g,me),list=movable(g).flatMap(i=>Object.keys(paths(g,i)).map(j=>({i,j:+j})));
    if(!list.length)return endMove(g);
    const stay=new Map();
    const gain=m=>{if(!level)return landScore(seen,m.i,m.j,0);if(!stay.has(m.i))stay.set(m.i,-FEAR*danger(seen,m.i,g.w[m.i].h)-8);return landScore(seen,m.i,m.j,1)-stay.get(m.i)};
    list.forEach(m=>m.v=gain(m));
    const best=pickMax(list,m=>m.v);
    if(best.v<=0&&mayStop(g))return endMove(g);
    // two halves on one land have to part: prefer a move that does it
    if(best.v<=0){const crowd=list.filter(m=>own.some(k=>k!==m.i&&g.w[k].h===g.w[m.i].h));if(crowd.length){const m=pickMax(crowd,x=>x.v);return moveBand(g,m.i,m.j)}}
    return moveBand(g,best.i,best.j);
  }
  if(g.ph===2){
    const call=calling(g)[0];if(call&&level)return callAngel(g,...call);
    return fight(g,engs(g)[0]);
  }
  const call=calling(g)[0];
  if(call&&level&&!g.w[call[1]].c.includes("titan"))return callAngel(g,...call);
  endTurn(g);
}
// which creatures leave: the two weakest, the titan keeps the best guard
function parting(g,i,level){
  const w=g.w[i];
  if(isRaw(g,w)||!level)return half(w);
  const rank=w.c.map((c,k)=>[k,LORD.includes(c)?999:val(g,c,w.o)]).sort((a,b)=>a[1]-b[1]);
  return rank.slice(0,2).map(x=>x[0]);
}

// ---- battle
function hexScore(g,u,p,level){
  const b=g.b,old=u.at;u.at=p;
  const foesOn=on(b).filter(x=>x.s!==u.s),near=foes(b,u),mine=val(g,u.n,g.w[u.s?b.d:b.a].o),titan=u.n==="titan";
  let give=0,take=0;
  near.forEach(t=>{give=Math.max(give,strikeWorth(g,u,t));take+=hope(g,t,u)/pow(g,u)*mine*(titan?4:1)});
  if(!near.length&&SHOOT.includes(u.n))foesOn.forEach(t=>{const d=hd(p,t.at);if(d>1&&d<=C[u.n][1]-1&&(u.n==="warlock"||!LORD.includes(t.n)))give=Math.max(give,strikeWorth(g,u,t))});
  const far=foesOn.length?Math.min(...foesOn.map(t=>hd(p,t.at))):hd(p,CENTER);
  // friends already next to the same enemy make it a better fight
  const help=near.reduce((k,t)=>k+on(b).filter(x=>x!==u&&x.s===u.s&&hd(x.at,t.at)===1).length,0);
  let v=give*1.15-take*(level?.75:.2)+help*2-far*(titan?-.6:u.s===0?2:.7);
  if(ground(b,p)==="drift"&&!native(u.n,"drift"))v-=3;
  // leave the way in free while others still have to enter
  if(b.u.some(x=>x!==u&&x.s===u.s&&!x.at)&&ENTRY[b.e][u.s].some(q=>hd(q,p)===0))v-=12;
  u.at=old;
  return v+(level?0:Math.random()*8);
}
// moves one creature, so that the player can follow; false when all are done (still: it chose to stay)
function moveUnit(g,level){
  const b=g.b;
  const order=b.u.filter(u=>u.s===b.side&&!u.moved&&!u.still).sort((x,y)=>(!!x.at-!!y.at)||(x.n==="titan")-(y.n==="titan")||C[y.n][1]-C[x.n][1]);
  for(const u of order){
    const to=reach(b,u);if(!to.length)continue;
    const best=pickMax(u.at?[u.at,...to]:to,p=>hexScore(g,u,p,level));
    if(u.at&&hd(best,u.at)===0){u.still=1;continue}
    u.at=best;u.moved=1;return true;
  }
  return false;
}
function bringHelp(g,level){
  const b=g.b,extra=canReinf(g);if(extra.length)reinforce(g,pickMax(extra,c=>val(g,c,g.w[b.side?b.d:b.a].o)));
  const angel=callers(g)[0];if(angel&&level)callInBattle(g,...angel);
}
function battleStep(g,level){
  const b=g.b;
  if(b.phase==="move"){
    const who=b.side?b.d:b.a;
    if(b.side&&level&&canFlee(g)&&strength(g,g.w[who])<guess(g,g.w[b.a])*.25)return finish(g,1,"flee");
    bringHelp(g,level);
    return moveUnit(g,level)||advance(g);
  }
  const k=level?bestStrike(g):(l=>l.length?anyOf(l):null)(b.u.flatMap(u=>targets(g,u).map(t=>({u,t}))));
  if(k)strike(g,k.u,k.t);else advance(g);
}
