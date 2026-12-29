// Sounds and music. Everything is computed here, on the device: no file to load, nothing recorded, so nothing to license.
// Three volumes, chosen in the settings: `music`, `fight` (everything of a battle, its dice too) and `ui` (buttons, turns, actions on the map). Browsers only allow sound after a first tap.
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
  // a wooden bar: the soft voice of the interface. Its notes (D, A) belong to the scale of the music
  const wood=(o,at,v,f)=>{ring(o,at,v,[[f,.085,.6],[f*2,.035,.1],[f*3.93,.014,.14]])};
  // one contact of a die: a very short crack, different each time, and the wood of the table (or the hand: soft) that answers
  const knock=(o,at,v,pitch,soft)=>{
    const f=(pitch||1)*rnd(.9,1.1),k=soft?.35:1;
    air(o,at,v*1.5*k,rnd(.004,.009),4200*f,2600*f,.6,.04);
    ring(o,at,v*k,[[rnd(1700,2300)*f,.0035,.34],[rnd(2900,3900)*f,.0025,.3],[rnd(5200,7200)*f,.0014,.22]]);
    ring(o,at,v*(soft?.5:1),[[rnd(185,215),.02,.2],[rnd(330,380),.015,.22],[rnd(560,650),.011,.2],[rnd(900,1050),.007,.16]]);
  };
  // dice thrown on a wooden table: shaken in the hands, then each one bounces lower and lower, on an edge, a corner, and settles
  const dice=n=>{
    const o=make(1.75);
    if(n>1)for(let i=0;i<4;i++)for(let j=0;j<Math.min(5,n+1);j++)knock(o,.02+i*.125+rnd(0,.06),rnd(.16,.34),rnd(1,1.3),1);
    for(let d=0;d<n;d++){
      const own=rnd(.85,1.2),loud=.8/n**.35;let t=(n>1?.56:.05)+rnd(0,n>1?.13:.01),gap=rnd(.15,.21),v=loud;
      while(gap>.028){for(let c=0,q=t,m=1+Math.floor(rnd(1,3.4));c<m;c++){knock(o,q,v*rnd(.6,1)*.72**c,own);q+=rnd(.006,.022)}t+=gap*rnd(.85,1.15);gap*=rnd(.62,.76);v*=.76}
      for(let c=0;c<4;c++){knock(o,t,v*.8**c,own);t+=.021-c*.003}
    }
    return o;
  };
  const drum=(o,at,v,f)=>{thud(o,at,v,.32,f||135,(f||135)*.6);air(o,at,v*.35,.06,1100,500,.7)};
  const D3=146.83,G3=196,A3=220,D4=293.66,FS4=369.99,G4=392,A4=440,D5=587.33;

  const FX={
    // the interface: a button, the main button of the moment, closing; then the turn that ends (down) and the one that begins (up)
    tap(){const o=make(.2);ring(o,0,.45,[[D5,.022,.6],[D5*2,.012,.2]]);return o},
    ok(){const o=make(.5);wood(o,0,.4,D5);wood(o,.055,.4,A4*2);return o},
    back(){const o=make(.4);wood(o,0,.4,A4);return o},
    pass(){const o=make(1.4);[A4*2,D5].forEach((f,i)=>{wood(o,i*.23,.5,f);bell(o,i*.23,.18,f)});return o},
    turn(){const o=make(2);[D5,A4*2].forEach((f,i)=>{wood(o,i*.23,.4,f);bell(o,i*.23,.4,f)});return o},
    // the throw of one die, a few or many
    die(){return dice(1)},
    dice(){return dice(3)},
    dices(){return dice(7)},
    // blows
    blade(){const o=make(1.1),f=rnd(930,1080);air(o,0,.8,.05,5200,3000,.7);ring(o,0,.5,[[f,.2,.5],[f*1.47,.17,.42],[f*2.09,.14,.38],[f*2.56,.1,.3],[f*3.39,.07,.24],[f*4.1,.05,.18],[f*5.3,.03,.12]]);thud(o,0,.6,.16,130,60);return o},
    club(){const o=make(.5);thud(o,0,.8,.3,140,50);air(o,0,1,.09,900,260,.6);knock(o,.004,.6,.6);return o},
    claw(){const o=make(.6);[0,.035,.07].forEach(t=>air(o,t,.8,.1,1500,3800,1.2,.3));thud(o,.05,.6,.18,125,55);growl(o,0,.42,.42,115,80);return o},
    arrow(){const o=make(.6);ring(o,0,.4,[[190,.05,.6],[385,.03,.35],[770,.015,.2]]);air(o,.02,.8,.2,2600,1300,2,.6);thud(o,.2,.8,.14,170,75);knock(o,.2,.7,.8);return o},
    fire(){const o=make(.85);air(o,0,1.6,.75,380,900,.6,.35);air(o,.05,.5,.6,1800,2600,.7,.4);for(let t=.1;t<.65;t+=rnd(.02,.07))air(o,t,rnd(.3,.8),.012,3000,2000,1);thud(o,.18,.5,.3,90,45);return o},
    miss(){const o=make(.34);air(o,0,1,.3,600,1900,1.6,.55);return o},
    fall(){const o=make(1);growl(o,0,.5,.6,150,62);thud(o,.42,.75,.28,95,40);air(o,.42,.8,.12,600,220,.6);thud(o,.58,.5,.2,85,42);return o},
    round(){const o=make(.7);drum(o,0,.6,105);drum(o,.2,.8,92);return o},
    // on the map
    steps(){const o=make(1.6);[0,.27,.54,.82,1.1].forEach((t,i)=>{const v=.45-i*.05;thud(o,t,v,.15,i%2?105:92,52);air(o,t+.01,v*.7,.11,i%2?1500:1250,700,.8,.15)});return o},
    hop(){const o=make(.55);[0,.22].forEach((t,i)=>{thud(o,t,.42,.15,i?105:92,52);air(o,t+.01,.4,.11,1400,700,.8,.15)});return o},
    split(){const o=make(1);wood(o,0,.6,A4);wood(o,.22,.45,D4);wood(o,.22,.45,D5);return o},
    recruit(){const o=make(1.7);horn(o,0,.42,.25,D4);horn(o,.33,.54,.95,A4);return o},
    magic(){const o=make(1.9);[D4*2,FS4*2,A4*2,D5*2,FS4*4].forEach((f,i)=>bell(o,i*.11,.42,f));air(o,0,.25,.9,1500,5000,2,.5);return o},
    angel(){const o=make(2.4);[D5,A4*2,D5*2,A4*4].forEach((f,i)=>bell(o,i*.19,.45,f));return o},
    battle(){const o=make(1.9);drum(o,0,.8,110);drum(o,.36,.8,110);drum(o,.54,.5,110);drum(o,.72,.9,100);horn(o,0,.5,.3,D3);horn(o,.36,.55,1.1,A3);horn(o,.36,.35,1.1,D3);return o},
    win(){const o=make(2.3);horn(o,0,.4,.18,D4);horn(o,.24,.42,.18,G4);horn(o,.48,.45,.18,A4);horn(o,.72,.5,1.15,D5);horn(o,.72,.28,1.15,A4);drum(o,.72,.5,110);return o},
    lose(){const o=make(2.2);horn(o,0,.4,.3,A3);horn(o,.38,.38,.3,G3);horn(o,.76,.42,1.1,D3);drum(o,.76,.7,85);return o},
    triumph(){const o=make(3.6);[[0,.2,D4],[.26,.1,D4],[.4,.1,D4],[.54,.36,A4],[.98,.16,G4],[1.18,.16,A4],[1.4,1.6,D5]].forEach(([t,d,f])=>{horn(o,t,.42,d,f);if(t>.5)horn(o,t,.24,d,f*.75);drum(o,t,.55,115)});horn(o,1.4,.3,1.6,D3);[D5,A4*2,D5*2].forEach((f,i)=>bell(o,1.5+i*.16,.22,f));return o}
  };
  const TUNED=["ok","back","pass","split","recruit","magic","angel","battle","win","lose","triumph","turn"];// the others change a little each time
  const FIGHT=["dice","dices","blade","club","claw","arrow","fire","miss","fall","round","hop","battle","win","lose","triumph"];// the others belong to the interface
  const FIRE=["dragon","hydra","warlock"],BLADE=["titan","angel","archangel","guardian","centaur","ranger","warlock"],CLUB=["ogre","troll","cyclops","giant","colossus","minotaur","behemoth"];

  // ---- music: an original tune in D major, like a slow air from a green country, then a wide landscape: whistle, harp, warm strings, a far horn, hardly any drum.
  // Three slow beats a bar, a background that never presses. The harp never plays the tune and no note slides: with a drone, that sounded Asian to the owner
  const BEAT=1,BAR=3,SCALE=["D","E","F#","G","A","B","C#"];
  const hz=n=>{const[,l,s,o]=/^([A-G])(#?)(\d)$/.exec(n);return 440*2**(({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[l]+(s?1:0)+12*o-57)/12)};
  // for the harp (four notes, going up) and the strings
  const CHORDS={D:["D3 A3 D4 F#4","D3 A3 D4 F#4"],G:["G2 D3 G3 B3","G2 D3 B3 G4"],A:["A2 E3 A3 C#4","A2 E3 C#4 E4"],Bm:["B2 F#3 B3 D4","B2 F#3 D4 F#4"],Em:["E3 B3 E4 G4","E3 B3 E4 G4"],C:["C3 G3 C4 E4","C3 G3 E4 G4"]};
  // one bar after another: a note and its length in beats
  const TUNES={
    // home, then the road that climbs, then the old songs
    A:["D G D A Bm G A D","F#4 1.5 G4 .5 A4 1  B4 1 D5 1.5 B4 .5  A4 2 F#4 1  E4 2 F#4 .5 G4 .5  F#4 1 B4 1.5 C#5 .5  D5 1 B4 1 G4 1  A4 1.5 G4 .5 E4 1  D4 3"],
    B:["G D Em Bm G D A D","B4 1 D5 1.5 C#5 .5  D5 1 A4 2  G4 1 B4 1.5 A4 .5  F#4 3  G4 1 A4 .5 B4 .5 D5 1  F#5 1.5 E5 .5 D5 1  E5 1 C#5 1 A4 1  D5 3"],
    C:["Bm G D A Em C A D","B4 2 F#4 1  G4 1 A4 1 B4 1  A4 2 F#4 .5 G4 .5  E4 3  G4 2 A4 .5 B4 .5  C5 1.5 B4 .5 G4 1  A4 2 E4 1  F#4 3"]
  };
  // each time through: the tune, who plays it (f whistle, h horn, an octave lower), how the harp goes with it (0 quiet, 1 flowing), the drum
  const FORM=[["A","f",0,0],["A","f",1,0],["C","h",0,0],["B","f",1,0],["C","h",1,1],["B","fh",1,1],["A","f",0,0]];
  // the whole piece: [beat, instrument, frequency (a chord for the strings), beats, level], in the order of time
  const score=()=>{
    const out=[];let at=0;
    const chord=(c,flow,v)=>{
      const[a,b,d,e]=CHORDS[c][0].split(" ").map(hz);out.push([at,"s",c,BAR,v||.16],[at,"l",a,0,.4]);
      (flow?[[.5,b],[1,d],[1.5,e],[2,d],[2.5,b]]:[[1,b],[2,d]]).forEach(([t,f])=>out.push([at+t,"l",f,0,t===1.5?.26:.21]));
      at+=BAR;
    };
    ["D","G","D","A"].forEach(c=>chord(c,0));
    FORM.forEach(([k,who,flow,beaten])=>{
      const[chords,notes]=TUNES[k],l=notes.split(/\s+/);let t=at;
      for(let i=0;i<l.length;i+=2){
        const n=+l[i+1];
        if(who.includes("h"))out.push([t,"h",hz(l[i])/2,n,who==="h"?.3:.17]);
        if(who.includes("f")){
          // long notes of the whistle begin with a quick touch of the note above
          const g=n>=1.5&&n<3?.09:0,name=l[i].slice(0,-1),o=+l[i].slice(-1),j=SCALE.indexOf(name);
          if(g)out.push([t,"f",hz(SCALE[(j+1)%7]+(name==="B"?o+1:o)),g,.17]);
          out.push([t+g,"f",hz(l[i]),n-g,.25]);
        }
        t+=n;
      }
      chords.split(" ").forEach(c=>{if(beaten)out.push([at,"t",0,0,.17],[at+2,"t",0,0,.08]);chord(c,flow,who==="h"?.19:.16)});
    });
    out.push([at,"s","D",BAR,.16],...["D3","A3","D4","F#4"].map((n,i)=>[at+i*.12,"l",hz(n),0,.35]));
    return{notes:out.sort((a,b)=>a[0]-b[0]),beats:at+12};
  };
  // a harp string (Karplus-Strong), plucked near the middle: a short noise that goes round and softens; the filter with c keeps it in tune
  const pluck=f=>{
    const len=RATE/f-.5,N=Math.floor(len-.1),d=len-N,c=(1-d)/(1+d),keep=.001**(1/(f*(f<200?5:4))),o=make(f<200?4.2:3.2),s=new Float32Array(N);
    let a=0,b=0,m=0;for(let i=0;i<N*2;i++){a+=(Math.random()*2-1-a)*.2;b+=(a-b)*.35;if(i>=N){s[i-N]=b;m+=b/N}}
    const pick=Math.max(1,Math.round(N*.42)),w=s.map((x,i)=>x-m-.7*(s[(i+N-pick)%N]-m));
    let last=0,x1=0,y1=0,top=0;for(let i=0,j=0;i<o.length;i++){const x=w[j],y=keep*.5*(x+last);last=x;const z=c*y+x1-c*y1;x1=y;y1=z;w[j]=z;j=j+1===N?0:j+1;o[i]=x*Math.min(1,i/60);top=Math.max(top,Math.abs(o[i]))}
    return done(o.map(x=>x*.8/top));
  };
  // a held note: harmonics (each fades faster than the one before when soft), seconds to rise and to fall, vibrato, breath
  const held=(f,beats,parts,rise,fall,wave,breath)=>{
    const dur=beats*BEAT,o=make(dur+fall);let p=0,a=0;
    for(let i=0;i<o.length;i++){
      const t=i/RATE,e=Math.min(1,t/Math.min(rise,dur*.6))*Math.min(1,Math.max(0,(dur+fall-t)/(fall*1.4))),v=Math.min(1,Math.max(0,(t-.35)/.6));
      p+=TAU*f*(1+wave*v*Math.sin(TAU*4.9*t))/RATE;a+=(Math.random()*2-1-a)*.3;
      const c=2*Math.cos(p);let s=Math.sin(p),q=0,y=breath*a,k=e;for(const x of parts){y+=x*k*s;k*=.55+.45*e;const z=c*s-q;q=s;s=z}
      o[i]=.55*y*(1+.06*v*Math.sin(TAU*4.9*t+1));
    }
    return done(o);
  };
  const whistle=(f,beats)=>held(f,beats,[1,.22,.12,.03],.07,.14,.003,.05);
  const brass=(f,beats)=>held(f,beats,[.75,.5,.33,.2,.11,.06],.22,.35,.0015,.015);
  // strings, several players a little apart on each note; a chord rises slowly and melts into the next
  const strings=name=>{
    const rate=RATE/2,long=BAR*BEAT+1.3,o=make(long,rate);
    CHORDS[name][1].split(" ").map(hz).forEach((f,n)=>[-.0028,.0004,.0031].forEach((off,j)=>{for(let k=1;k<8;k++){const g=f*k*(1+off),w=TAU*g/rate,a=.16/(k*(1+(g/950)**2)**.5)*(n===3?.7:1),c=2*Math.cos(w),h=k*1.7+j*2.1+n;let y=a*Math.sin(h),z=a*Math.sin(h-w);for(let i=0;i<o.length;i++){o[i]+=y;const q=c*y-z;z=y;y=q}}}));
    for(let i=0;i<o.length;i++){const t=i/rate;o[i]*=Math.sin(Math.PI/2*Math.min(1,t/1.2,(long-t)/1.3))}
    return o;
  };
  const skin=()=>{const o=make(.5);thud(o,0,.8,.42,105,68);air(o,0,.25,.07,600,300,.6);return o};
  // no click at the end
  const done=o=>{const n=Math.min(400,o.length);for(let i=0;i<n;i++)o[o.length-1-i]*=i/n;return o};
  const draw={fx:k=>done(FX[k]()),l:pluck,f:whistle,h:brass,s:strings,t:skin};

  // ---- playing
  const KEY={music:"titan2Music",fight:"titan2Fight",ui:"titan2Interface"},START={music:40,fight:70,ui:60},FULL={music:1.7,fight:1.1,ui:1.1};
  const vol={};for(const k in KEY){const v=store(KEY[k]);vol[k]=v===null||v===undefined||isNaN(+v)?START[k]:Math.max(0,Math.min(100,+v))}
  const gain=k=>FULL[k]*(vol[k]/100)**2;// the ear hears it as regular
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext,hidden=()=>document.hidden,bank={},lastAt={},MANY=3;
  let ctx=null,out=null,woke=0,piece=null,next=0,zero=0,clock=0,sample=0;
  const load=(id,rate,fn)=>{if(!bank[id]){const s=fn(),b=ctx.createBuffer(1,s.length,rate);b.getChannelData(0).set(s);bank[id]=b}return bank[id]};
  const start=(b,to,at,v,speed)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=speed||1;g.gain.value=v;s.connect(g);g.connect(to);s.start(at)};
  const build=()=>{
    ctx=new Ctx();
    const end=ctx.createDynamicsCompressor(),hall=ctx.createConvolver(),n=Math.round(2.4*ctx.sampleRate),room=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const o=room.getChannelData(c);let a=0;for(let i=0;i<n;i++){a+=(Math.random()*2-1-a)*(.5-.35*i/n);o[i]=a*(1-i/n)**3.2}}
    hall.buffer=room;hall.connect(end);end.connect(ctx.destination);out={};
    for(const[k,wet]of[["music",.65],["fight",.14],["ui",.14]]){out[k]=ctx.createGain();out[k].gain.value=k==="music"?0:gain(k);const w=ctx.createGain();w.gain.value=wet;out[k].connect(end);out[k].connect(w);w.connect(hall)}
  };
  // the notes are sent a little ahead, so that a busy page does not break the rhythm
  const feed=()=>{
    const now=ctx.currentTime;
    while(true){
      const[beat,who,f,beats,v]=piece.notes[next];let at=zero+beat*BEAT;
      if(at<now){zero+=now+.05-at;at=now+.05}
      if(at>now+1.3)return;
      start(load(who+f+"."+beats,who==="s"?RATE/2:RATE,()=>draw[who](f,beats)),out.music,at+(who==="s"?0:rnd(0,.012)),v*rnd(.9,1.06));
      if(++next===piece.notes.length){next=0;zero+=piece.beats*BEAT}
    }
  };
  // starts, stops or follows the volume; silent while the page is hidden
  const tune=()=>{
    if(!ctx)return;
    const on=vol.music>0&&!hidden(),t=ctx.currentTime;
    for(const k of["fight","ui"])out[k].gain.setTargetAtTime(gain(k),t,.03);out.music.gain.setTargetAtTime(on?gain("music"):0,t,on?.25:.12);
    if(on&&!clock){piece=piece||score();zero=t+.4-piece.notes[next][0]*BEAT;clock=setInterval(feed,350);feed()}
    if(!on&&clock){clearInterval(clock);clock=0}
  };
  const wake=()=>{
    if(!Ctx||(ctx&&ctx.state==="running"))return;
    try{if(navigator.audioSession)navigator.audioSession.type="ambient";// iPhone: follows the silent switch
      if(!ctx)build();woke=Date.now();const p=ctx.resume();if(p)p.catch(()=>{});tune()}catch(e){ctx=null}
  };
  // to: the volume to follow, for the sounds that serve both
  const play=(k,at,v,to)=>{
    const bus=to||(FIGHT.includes(k)?"fight":"ui");
    // before the first tap nothing may play, nor wait to be played later
    if(!ctx||!vol[bus]||(ctx.state!=="running"&&Date.now()-woke>1000)||(hidden()&&k!=="turn"))return;
    const t=ctx.currentTime+(at||0);if(Math.abs(t-(lastAt[k]??-9))<(k==="turn"?.6:.06))return;lastAt[k]=t;
    const same=TUNED.includes(k),id=same?k:k+Math.floor(Math.random()*MANY);// a few versions of each noise, so that it does not repeat
    start(load(id,RATE,()=>draw.fx(k)),out[bus],t,v||1,same?1:rnd(.93,1.07));
  };
  if(typeof document!=="undefined"&&document.addEventListener){
    ["click","pointerup","touchend","keydown"].forEach(e=>document.addEventListener(e,wake,true));
    document.addEventListener("visibilitychange",()=>{if(ctx&&!hidden()&&ctx.state!=="running")ctx.resume().catch(()=>{});tune()});
    document.addEventListener("click",e=>{const x=e.target.closest&&e.target.closest("button,[role=button],.hex.go,.hex.hot");if(x&&x.getAttribute("aria-disabled")!=="true")play(x.matches(".x,.quiet")?"back":x.matches(".btn.main")?"ok":"tap")},true);
  }

  // ---- what the game asks for
  const DEEDS={move:e=>e[4]?"magic":"steps",step:()=>"hop",split:()=>"split",rec:()=>"recruit",sum:()=>"angel",battle:()=>"battle"};
  return{
    play,draw,score,FX,BEAT,
    level:k=>vol[k],
    set(k,v){vol[k]=v;store(KEY[k],""+v);wake();tune();if(k!=="music"){clearTimeout(sample);sample=setTimeout(()=>play(k==="ui"?"turn":"blade"),220)}},
    // an event of the log, on the map or in battle
    deed(e){if(DEEDS[e[0]])play(DEEDS[e[0]](e))},
    roll(n,fight){play(n<2?"die":n<5?"dice":"dices",0,.9,fight?"fight":"ui")},
    // once the dice have stopped: a blow for each hit, up to three; far: a shot
    blows(name,far,hits,dead){
      if(!hits)return play("miss",.15);
      const k=far?FIRE.includes(name)?"fire":"arrow":BLADE.includes(name)?"blade":CLUB.includes(name)?"club":"claw",n=k==="fire"?1:Math.min(3,hits);
      for(let i=0;i<n;i++)play(k,.15+i*.27,.8+.1*i);
      if(dead)play("fall",.25+n*.27);
    },
    // the end of a battle, or of the game (whole)
    end(won,whole,angels){play(won?whole?"triumph":"win":"lose");if(angels)play("angel",1.7)}
  };
})();
