// Sounds and music. Everything is computed here, on the device: no file to load, nothing recorded, so nothing to license.
// Two volumes, chosen in the settings: `music` and `fx` (dice, battles, moves, buttons). Browsers only allow sound after a first tap.
const Sound=(()=>{
  const RATE=32000,TAU=2*Math.PI,rnd=(a,b)=>a+Math.random()*(b-a);

  // ---- drawing sounds: each function adds to the samples `o`, from the second `at`, with the level `v`
  const make=(s,rate)=>new Float32Array(Math.ceil(s*(rate||RATE)));
  // something struck that rings: [frequency, seconds to fade, level]
  const ring=(o,at,v,modes)=>modes.forEach(([f,fade,a])=>{const i0=Math.round(at*RATE),n=Math.min(o.length-i0,fade*7*RATE),k=Math.exp(-1/(fade*RATE)),w=TAU*f/RATE;let e=a*v;for(let i=0;i<n;i++){o[i0+i]+=e*Math.sin(w*i);e*=k}});
  // air: noise around a frequency that goes from f0 to f1; peak: when it is the loudest (0 to 1)
  const air=(o,at,v,dur,f0,f1,q,peak)=>{const i0=Math.round(at*RATE),n=Math.min(o.length-i0,Math.round(dur*RATE)),k=1/(q||1),p=peak||.02;let a=0,b=0;for(let i=0;i<n;i++){const x=i/n,g=Math.tan(Math.PI*Math.min(.45,f0*(f1/f0)**x/RATE)),t=1/(1+g*(g+k)),y=Math.random()*2-1,c=t*(a+g*(y-b)),d=b+g*c;a=2*c-a;b=2*d-b;o[i0+i]+=v*k*c*(x<p?x/p:((1-x)/(1-p))**2)}};
  // a dull blow, on a skin or on the ground: the pitch falls. tanh adds the overtones that the small speaker of a phone can play
  const thud=(o,at,v,dur,f0,f1)=>{const i0=Math.round(at*RATE),n=Math.min(o.length-i0,Math.round(dur*RATE));let p=0;for(let i=0;i<n;i++){const x=i/n;p+=TAU*(f1+(f0-f1)*Math.exp(-7*x))/RATE;o[i0+i]+=v*.85*Math.tanh(2.2*Math.sin(p))*Math.min(1,i/40)*(1-x)**2.5}};
  // the throat of a beast
  const growl=(o,at,v,dur,f0,f1)=>{const i0=Math.round(at*RATE),n=Math.min(o.length-i0,Math.round(dur*RATE));let p=0,a=0,b=0,j=0;for(let i=0;i<n;i++){const x=i/n;j+=(Math.random()-.5-j)*.004;p+=TAU*(f0*(f1/f0)**x)*(1+j*3)/RATE;const y=Math.tanh(2.5*Math.sin(p)+1.2*Math.sin(p/2)+(Math.random()-.5)*.7)*(1+.5*Math.sin(TAU*29*i/RATE));a+=(y-a)*.11;b+=(a-b)*.11;o[i0+i]+=v*b*Math.sin(Math.PI*x**.6)}};
  // a horn: the louder, the brighter
  const horn=(o,at,v,dur,f)=>{const i0=Math.round(at*RATE),n=Math.min(o.length-i0,Math.round((dur+.12)*RATE));let p=0;for(let i=0;i<n;i++){const t=i/RATE,e=Math.min(1,t/.06)*Math.min(1,Math.max(0,(dur+.12-t)/.16))*(1-.25*t/dur);p+=TAU*f*(1-.02*Math.exp(-t*40)+.003*Math.sin(TAU*5*t)*Math.min(1,t))/RATE;const c=2*Math.cos(p);let y=0,a=1,s=Math.sin(p),q=0;for(let k=1;k<8;k++){y+=a*s;a*=.72*e;const z=c*s-q;q=s;s=z}o[i0+i]+=v*.4*e*y}};
  const bell=(o,at,v,f)=>ring(o,at,v,[[f,.45,.6],[f*2.01,.28,.22],[f*3.02,.14,.12],[f*4.2,.06,.07]]);
  const clack=(o,at,v,f)=>{ring(o,at,v,[[2300*f,.011,.5],[3450*f,.007,.35],[5200*f,.004,.2],[430*f,.028,.4]]);air(o,at,v*.9,.012,3600,2500,.7)};
  const drum=(o,at,v,f)=>{thud(o,at,v,.32,f||135,(f||135)*.6);air(o,at,v*.35,.06,1100,500,.7)};
  const D3=146.83,G3=196,A3=220,D4=293.66,F4=349.23,G4=392,A4=440,D5=587.33;

  const FX={
    tap(){const o=make(.09);ring(o,0,.5,[[640,.014,.6],[1290,.008,.3]]);return o},
    // many dice shaken in the hands, one die that rolls, and the end of both on the table
    rattle(){const o=make(.9);for(let t=.01;t<.8;t+=rnd(.03,.075))clack(o,t,rnd(.3,.65),rnd(.85,1.25));return o},
    tumble(){const o=make(.9);[0,.17,.31,.43,.53,.62,.7,.77].forEach((t,i)=>clack(o,t+rnd(0,.02),.75-i*.06,rnd(.9,1.12)));return o},
    land(){const o=make(.45);[0,.05,.12,.17,.21,.24].forEach((t,i)=>clack(o,t+rnd(0,.012),.8*.74**i,rnd(.88,1.1)));thud(o,0,.4,.12,190,120);return o},
    // blows
    blade(){const o=make(1.1),f=rnd(930,1080);air(o,0,.8,.05,5200,3000,.7);ring(o,0,.5,[[f,.2,.5],[f*1.47,.17,.42],[f*2.09,.14,.38],[f*2.56,.1,.3],[f*3.39,.07,.24],[f*4.1,.05,.18],[f*5.3,.03,.12]]);thud(o,0,.6,.16,130,60);return o},
    club(){const o=make(.5);thud(o,0,.8,.3,140,50);air(o,0,1,.09,900,260,.6);clack(o,.004,.35,.5);return o},
    claw(){const o=make(.6);[0,.035,.07].forEach(t=>air(o,t,.8,.1,1500,3800,1.2,.3));thud(o,.05,.6,.18,125,55);growl(o,0,.42,.42,115,80);return o},
    arrow(){const o=make(.6);ring(o,0,.4,[[190,.05,.6],[385,.03,.35],[770,.015,.2]]);air(o,.02,.8,.2,2600,1300,2,.6);thud(o,.2,.8,.14,170,75);clack(o,.2,.5,.6);return o},
    fire(){const o=make(.85);air(o,0,1.6,.75,380,900,.6,.35);air(o,.05,.5,.6,1800,2600,.7,.4);for(let t=.1;t<.65;t+=rnd(.02,.07))air(o,t,rnd(.3,.8),.012,3000,2000,1);thud(o,.18,.5,.3,90,45);return o},
    miss(){const o=make(.34);air(o,0,1,.3,600,1900,1.6,.55);return o},
    fall(){const o=make(1);growl(o,0,.5,.6,150,62);thud(o,.42,.75,.28,95,40);air(o,.42,.8,.12,600,220,.6);thud(o,.58,.5,.2,85,42);return o},
    // on the map
    steps(){const o=make(1);[0,.16,.33,.49,.66].forEach((t,i)=>{const v=.45-i*.05;thud(o,t,v,.1,i%2?105:92,52);air(o,t+.008,v*.7,.07,i%2?1500:1250,700,.8,.15)});return o},
    hop(){const o=make(.32);[0,.13].forEach((t,i)=>{thud(o,t,.42,.1,i?105:92,52);air(o,t+.008,.45,.07,1400,700,.8,.15)});return o},
    split(){const o=make(.8);drum(o,0,.45);drum(o,.14,.32,150);drum(o,.28,.6,115);return o},
    recruit(){const o=make(1);drum(o,0,.45);horn(o,.02,.35,.16,D4);horn(o,.22,.45,.45,A4);return o},
    magic(){const o=make(1.9);[D4*2,F4*2,A4*2,D5*2,F4*4].forEach((f,i)=>bell(o,i*.075,.42,f));air(o,0,.25,.7,1500,5000,2,.5);return o},
    angel(){const o=make(2.4);[D5,A4*2,D5*2,A4*4].forEach((f,i)=>bell(o,i*.13,.45,f));return o},
    battle(){const o=make(1.9);drum(o,0,.8,110);drum(o,.36,.8,110);drum(o,.54,.5,110);drum(o,.72,.9,100);horn(o,0,.5,.3,D3);horn(o,.36,.55,1.1,A3);horn(o,.36,.35,1.1,D3);return o},
    win(){const o=make(1.7);horn(o,0,.4,.13,D4);horn(o,.17,.42,.13,G4);horn(o,.34,.45,.13,A4);horn(o,.51,.5,.8,D5);horn(o,.51,.28,.8,A4);drum(o,0,.5);drum(o,.51,.8,110);return o},
    lose(){const o=make(2.2);horn(o,0,.4,.3,A3);horn(o,.38,.38,.3,G3);horn(o,.76,.42,1.1,D3);drum(o,.76,.7,85);return o},
    triumph(){const o=make(3.6);[[0,.2,D4],[.26,.1,D4],[.4,.1,D4],[.54,.36,A4],[.98,.16,G4],[1.18,.16,A4],[1.4,1.6,D5]].forEach(([t,d,f])=>{horn(o,t,.42,d,f);if(t>.5)horn(o,t,.24,d,f*.75);drum(o,t,.55,115)});horn(o,1.4,.3,1.6,D3);[D5,A4*2,D5*2].forEach((f,i)=>bell(o,1.5+i*.16,.22,f));return o},
    turn(){const o=make(1.8);bell(o,0,.5,A4*2);bell(o,.19,.55,D5*2);return o}
  };
  const TUNED=["recruit","magic","angel","battle","win","lose","triumph","turn"];// the others change a little each time
  const FIRE=["dragon","hydra","warlock"],BLADE=["titan","angel","archangel","guardian","centaur","ranger","warlock"],CLUB=["ogre","troll","cyclops","giant","colossus","minotaur","behemoth"];

  // ---- music: an original tune in D dorian, three beats a bar, for lute, recorder, a low drone and a frame drum
  const BEAT=.66,BAR=3;
  const hz=n=>{const[,l,o]=/^([A-G])(\d)$/.exec(n);return 440*2**(({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[l]+12*o-57)/12)};
  const CHORDS={Dm:"D3 A3 D4 F4",C:"C3 G3 C4 E4",Am:"A2 E3 A3 C4",F:"F2 C3 F3 A3",G:"G2 D3 G3 B3"};
  // one bar after another: a note and its length in beats
  const TUNES={
    A:["Dm C Dm Am F C G Dm","D4 1 F4 .5 G4 .5 A4 1  G4 1.5 F4 .5 E4 1  F4 1 A4 .5 B4 .5 C5 1  A4 3  C5 1.5 D5 .5 C5 1  G4 1 A4 .5 G4 .5 E4 1  G4 1 F4 .5 E4 .5 D4 1  D4 3"],
    B:["F C Dm Am F G Am Dm","A4 1 C5 1 D5 1  E5 1.5 D5 .5 C5 1  D5 1 A4 1 F4 1  E4 2 A4 1  C5 1 A4 .5 C5 .5 D5 1  B4 1.5 A4 .5 G4 1  A4 1 G4 .5 F4 .5 E4 1  D4 3"],
    C:["Dm Dm C C G G Am Dm","A4 3  D5 2 C5 1  G4 3  E4 2 G4 1  B4 2 A4 1  G4 2 D4 1  E4 1 G4 1 E4 1  D4 3"]
  };
  // each time through: the tune, who plays it (f recorder, l lute), how the lute goes with it (0 quiet, 1 flowing), the drum
  const FORM=[["A","l",0,0],["A","f",1,0],["B","f",1,1],["A","l",1,1],["C","f",0,0],["B","l",1,0],["A","fl",1,1]];
  // the whole piece: [beat, instrument, frequency, beats, level], in the order of time
  const score=()=>{
    const out=[];let at=0;
    const chord=(c,flow)=>{const[a,b,d,e]=CHORDS[c].split(" ").map(hz);out.push([at,"l",a,0,.62]);if(flow)[b,d,e,d,b].forEach((f,i)=>out.push([at+.5+i*.5,"l",f,0,i===1||i===3?.34:.26]));else[[1,d],[1.04,e],[2,b],[2.04,d]].forEach(([t,f])=>out.push([at+t,"l",f,0,.27]))};
    for(let i=0;i<2;i++){chord("Dm",i);at+=BAR}
    FORM.forEach(([k,who,flow,beaten])=>{
      const[chords,notes]=TUNES[k],l=notes.split(/\s+/),from=at;
      out.push([from,"d",0,0,.2]);
      chords.split(" ").forEach(c=>{chord(c,flow);if(beaten)out.push([at,"t",0,0,.3],[at+2,"t",0,0,.14]);at+=BAR});
      for(let i=0,t=from;i<l.length;i+=2){const n=+l[i+1];if(who.includes("f"))out.push([t,"f",hz(l[i]),n,.32]);if(who.includes("l"))out.push([t,"l",hz(l[i])*2,0,who==="l"?.55:.22]);t+=n}
    });
    out.push([at,"l",hz("D3"),0,.6],[at+.08,"l",hz("A3"),0,.4],[at+.16,"l",hz("D4"),0,.4]);
    return{notes:out.sort((a,b)=>a[0]-b[0]),beats:at+12};
  };
  // a plucked string (Karplus-Strong): a short noise that goes round and softens; the filter with c keeps it in tune
  const pluck=f=>{
    const len=RATE/f-.5,N=Math.floor(len-.1),d=len-N,c=(1-d)/(1+d),keep=.001**(1/(f*(f<200?3.4:2.6))),o=make(f<200?2.8:2.1),s=new Float32Array(N);
    let a=0,b=0,m=0;for(let i=0;i<N*2;i++){a+=(Math.random()*2-1-a)*.38;b+=(a-b)*.5;if(i>=N){s[i-N]=b;m+=b/N}}
    const pick=Math.max(1,Math.round(N*.22)),w=s.map((x,i)=>x-m-.8*(s[(i+N-pick)%N]-m));
    let last=0,x1=0,y1=0,top=0;for(let i=0,j=0;i<o.length;i++){const x=w[j],y=keep*.5*(x+last);last=x;const z=c*y+x1-c*y1;x1=y;y1=z;w[j]=z;j=j+1===N?0:j+1;o[i]=x*Math.min(1,i/30);top=Math.max(top,Math.abs(o[i]))}
    return done(o.map(x=>x*.8/top));
  };
  const pipe=(f,beats)=>{
    const dur=beats*BEAT*.96,o=make(dur+.12);let p=0,a=0;
    for(let i=0;i<o.length;i++){const t=i/RATE,e=Math.min(1,t/.075)*Math.min(1,Math.max(0,(dur+.12-t)/.16)),v=Math.min(1,Math.max(0,(t-.25)/.4));p+=TAU*f*(1+.0035*v*Math.sin(TAU*4.8*t)-.012*Math.exp(-t*45))/RATE;a+=(Math.random()*2-1-a)*.25;o[i]=e*(.5+.05*v*Math.sin(TAU*4.8*t))*(Math.sin(p)+.16*Math.sin(2*p)+.09*Math.sin(3*p)+.035*a)}
    return o;
  };
  // the drone lasts eight bars and overlaps the next one
  const drone=()=>{const rate=RATE/2,long=(8*BAR+2)*BEAT,o=make(long,rate);[[D3,1],[A3,.6]].forEach(([f,v])=>[-.35,.3].forEach(off=>{for(let k=1;k<6;k++){const w=TAU*(f+off)*k/rate,a=.16*v/k**1.4,c=2*Math.cos(w);let y=a*Math.sin(k),z=a*Math.sin(k-w);for(let i=0;i<o.length;i++){o[i]+=y;const n=c*y-z;z=y;y=n}}}));for(let i=0;i<o.length;i++){const t=i/rate;o[i]*=Math.min(1,t/1.3,(long-t)/1.3)}return o};
  const skin=()=>{const o=make(.5);thud(o,0,.8,.42,105,68);air(o,0,.25,.07,600,300,.6);return o};
  // no click at the end
  const done=o=>{const n=Math.min(400,o.length);for(let i=0;i<n;i++)o[o.length-1-i]*=i/n;return o};
  const draw={fx:k=>done(FX[k]()),l:pluck,f:pipe,d:drone,t:skin};

  // ---- playing
  const KEY={music:"titan2Music",fx:"titan2Effects"},START={music:40,fx:70},FULL={music:1.6,fx:1.1};
  const vol={};for(const k in KEY){const v=store(KEY[k]);vol[k]=v===null||v===undefined||isNaN(+v)?START[k]:Math.max(0,Math.min(100,+v))}
  const gain=k=>FULL[k]*(vol[k]/100)**2;// the ear hears it as regular
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext,hidden=()=>document.hidden,bank={},lastAt={};
  let ctx=null,out=null,woke=0,piece=null,next=0,zero=0,clock=0,sample=0;
  const load=(id,rate,fn)=>{if(!bank[id]){const s=fn(),b=ctx.createBuffer(1,s.length,rate);b.getChannelData(0).set(s);bank[id]=b}return bank[id]};
  const start=(b,to,at,v,speed)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=speed||1;g.gain.value=v;s.connect(g);g.connect(to);s.start(at)};
  const build=()=>{
    ctx=new Ctx();
    const end=ctx.createDynamicsCompressor(),hall=ctx.createConvolver(),n=Math.round(1.7*ctx.sampleRate),room=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const o=room.getChannelData(c);let a=0;for(let i=0;i<n;i++){a+=(Math.random()*2-1-a)*(.5-.35*i/n);o[i]=a*(1-i/n)**3.2}}
    hall.buffer=room;hall.connect(end);end.connect(ctx.destination);out={};
    for(const[k,wet]of[["music",.4],["fx",.14]]){out[k]=ctx.createGain();out[k].gain.value=k==="fx"?gain(k):0;const w=ctx.createGain();w.gain.value=wet;out[k].connect(end);out[k].connect(w);w.connect(hall)}
  };
  // the notes are sent a little ahead, so that a busy page does not break the rhythm
  const feed=()=>{
    const now=ctx.currentTime;
    while(true){
      const[beat,who,f,beats,v]=piece.notes[next];let at=zero+beat*BEAT;
      if(at<now){zero+=now+.05-at;at=now+.05}
      if(at>now+1.3)return;
      start(load(who+f+"."+beats,who==="d"?RATE/2:RATE,()=>draw[who](f,beats)),out.music,at+(who==="d"?0:rnd(0,.012)),v*rnd(.9,1.06));
      if(++next===piece.notes.length){next=0;zero+=piece.beats*BEAT}
    }
  };
  // starts, stops or follows the volume; silent while the page is hidden
  const tune=()=>{
    if(!ctx)return;
    const on=vol.music>0&&!hidden(),t=ctx.currentTime;
    out.fx.gain.setTargetAtTime(gain("fx"),t,.03);out.music.gain.setTargetAtTime(on?gain("music"):0,t,on?.25:.12);
    if(on&&!clock){piece=piece||score();zero=t+.4-piece.notes[next][0]*BEAT;clock=setInterval(feed,350);feed()}
    if(!on&&clock){clearInterval(clock);clock=0}
  };
  const wake=()=>{
    if(!Ctx||(ctx&&ctx.state==="running"))return;
    try{if(navigator.audioSession)navigator.audioSession.type="ambient";// iPhone: follows the silent switch
      if(!ctx)build();woke=Date.now();const p=ctx.resume();if(p)p.catch(()=>{});tune()}catch(e){ctx=null}
  };
  const play=(k,at,v)=>{
    // before the first tap nothing may play, nor wait to be played later
    if(!ctx||!vol.fx||(ctx.state!=="running"&&Date.now()-woke>1000)||(hidden()&&k!=="turn"))return;
    const t=ctx.currentTime+(at||0);if(Math.abs(t-(lastAt[k]??-9))<.06)return;lastAt[k]=t;
    start(load(k,RATE,()=>draw.fx(k)),out.fx,t,v||1,TUNED.includes(k)?1:rnd(.93,1.07));
  };
  if(typeof document!=="undefined"&&document.addEventListener){
    ["click","pointerup","touchend","keydown"].forEach(e=>document.addEventListener(e,wake,true));
    document.addEventListener("visibilitychange",()=>{if(ctx&&!hidden()&&ctx.state!=="running")ctx.resume().catch(()=>{});tune()});
    document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("button,[role=button],.hex.go,.hex.hot");if(x&&x.getAttribute("aria-disabled")!=="true")play("tap",0,.7)},true);
  }

  // ---- what the game asks for
  const DEEDS={move:e=>e[4]?"magic":"steps",step:()=>"steps",split:()=>"split",rec:()=>"recruit",sum:()=>"angel",battle:()=>"battle"};
  return{
    play,draw,score,FX,BEAT,
    level:k=>vol[k],
    set(k,v){vol[k]=v;store(KEY[k],""+v);wake();tune();if(k==="fx"){clearTimeout(sample);sample=setTimeout(()=>play("land"),220)}},
    // an event of the log, on the map or in battle
    deed(e){if(DEEDS[e[0]])play(DEEDS[e[0]](e))},
    roll(dice){play(dice>1?"rattle":"tumble",0,dice>1?Math.min(1,.55+dice*.06):.8)},
    // the dice stop, then the blows, one for each hit up to three; far: a shot
    blows(name,far,hits,dead){
      play("land",0,.8);
      if(!hits)return play("miss",.3);
      const k=far?FIRE.includes(name)?"fire":"arrow":BLADE.includes(name)?"blade":CLUB.includes(name)?"club":"claw",n=k==="fire"?1:Math.min(3,hits);
      for(let i=0;i<n;i++)play(k,.3+i*.19,.8+.1*i);
      if(dead)play("fall",.38+n*.19);
    },
    // the end of a battle, or of the game (whole)
    end(won,whole,angels){play(won?whole?"triumph":"win":"lose");if(angels)play("angel",1.2)}
  };
})();
