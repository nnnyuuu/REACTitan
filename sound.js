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

  // ---- music: two original pieces, one chosen in the settings (`titan2Track`), played for the whole game. Never a harp or a plucked string, no drone, no note that slides: the owner did not like them.
  // 1, the city: slow and noble (D major, with a chord borrowed here and there), warm strings, a low string tune, a far horn. 2, the battle: D minor, low strings that march, short chords, drums, a horn
  const hz=n=>{const[,l,s,o]=/^([A-G])(#?)(\d)$/.exec(n);return 440*2**(({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[l]+(s?1:0)+12*o-57)/12)};
  // four notes, going up; the first one is the bass, the second one a fifth above
  const CHORDS={D:"D3 A3 D4 F#4",G:"G2 D3 B3 G4",A:"A2 E3 C#4 E4",Bm:"B2 F#3 B3 D4",Em:"E3 B3 E4 G4",C:"C3 G3 C4 E4",Gm:"G2 D3 A#3 G4",Dm:"D3 A3 D4 F4",Bb:"A#2 F3 A#3 D4",F:"F3 C4 F4 A4"};
  // beat: seconds. tunes: the chord of each bar, then the notes and their length in beats.
  // form, each time through: the tune; who plays it (u high strings, v low strings, h horn, the last two an octave lower); the march of the low strings (0 none, 1 soft, 2 full); the drums, the same; fuller chords
  const PIECES=[
    {beat:.95,intro:"D G D A",last:"D",
      tunes:{
        A:["D Bm G A D C G D","F#4 3 E4 .5 F#4 .5  D4 2 B4 2  B4 1.5 A4 .5 G4 2  E4 3 F#4 .5 G4 .5  A4 3 F#4 1  G4 2 E4 1 C5 1  B4 2 D5 1 B4 1  A4 4"],
        B:["Bm G Em A G D C A","D5 2 C#5 1 B4 1  B4 1 G4 1 D5 2  E5 1.5 D5 .5 B4 2  C#5 3 A4 1  B4 2 G4 1 A4 1  F#4 3 A4 1  G4 1 C5 1 E5 1 D5 1  C#5 2 A4 2"],
        C:["G Gm D Bm G A D D","B4 3 D5 1  A#4 3 G4 1  A4 2 F#4 1 D4 1  F#4 2 E4 1 D4 1  G4 1 A4 1 B4 1 D5 1  C#5 2 E5 1 C#5 1  D5 4  A4 4"]
      },form:[["A","v",0,0,0],["A","h",0,0,0],["C","v",0,0,1],["B","vh",0,1,0],["A","uh",0,1,1],["C","u",0,0,1],["B","h",0,0,0],["A","v",0,0,1]]},
    {beat:.58,intro:"Dm Dm Bb A",last:"Dm",
      tunes:{
        A:["Dm Dm Bb C Dm F C Dm","D4 1.5 E4 .5 F4 2  A4 2 G4 1 F4 1  D5 3 C5 1  G4 2 E4 2  F4 1.5 G4 .5 A4 2  C5 2 A4 1 F4 1  E4 2 G4 1 E4 1  D4 4"],
        B:["Gm Dm Bb A Gm F C A","A#4 1.5 A4 .5 G4 2  F4 2 A4 2  D5 1.5 C5 .5 A#4 1 F4 1  E4 2 C#5 2  G4 1 A4 1 A#4 1 D5 1  C5 3 A4 1  G4 1.5 A4 .5 G4 1 E4 1  A4 4"],
        C:["Dm Bb Gm A Dm Bb Gm A","D4 4  F4 3 D4 1  G4 2 A#4 2  A4 4  F4 4  D5 3 A#4 1  G4 2 D4 2  C#4 4"]
      },form:[["A","h",1,1,0],["A","vh",1,1,0],["B","v",1,1,0],["C","v",1,0,1],["A","uh",2,2,1],["B","uh",2,2,0],["C","h",1,0,1],["B","v",1,1,0],["A","vh",2,2,1],["C","v",1,1,1]]}
  ];
  const BAR=4,OCT={u:1,v:.5,h:.5},ALONE={u:.17,v:.24,h:.27};
  // a piece: [second, instrument, frequency (a chord for s and k), seconds, level], in the order of time
  const score=k=>{
    const{beat,intro,last,tunes,form}=PIECES[k],out=[];let at=0;
    const add=(t,who,f,n,v)=>out.push([t*beat,who,f,+(n*beat).toFixed(3),v]);
    const bar=(c,march,beaten,sung)=>{
      const[a,b]=CHORDS[c].split(" ").map(hz);
      if(march)add(at,"k",c,1.8,sung?.2:.15);if(!march||sung)add(at,"s",c,BAR-.6,march?.1:sung?.2:.13);
      if(march)[a,a,b,a,a*2,a,b,a].forEach((f,i)=>{if(march>1||i!==1)add(at+i*.5,"m",f,.32,(i%4?.13:.2)*(march>1?1:.75))});
      if(beaten)(march?[[0,.3],[1.5,.13],[2,.2],[3,.12],[3.5,.16]]:[[0,.15],[3,.07]]).forEach(([t,v])=>add(at+t,"t",march?98:73.4,0,v*(beaten>1?1:.7)));
      at+=BAR;
    };
    const quiet=k?1:0;intro.split(" ").forEach((c,i)=>bar(c,quiet,quiet&&i>1?1:0,0));
    form.forEach(([name,who,march,beaten,sung])=>{
      const[chords,notes]=tunes[name],l=notes.split(/\s+/);let t=at;
      for(let i=0;i<l.length;i+=2){const n=+l[i+1];for(const w of who)add(t,w,hz(l[i])*OCT[w],n,ALONE[w]*(who.length>1?.72:1)*(k?1:.85));t+=n}
      chords.split(" ").forEach(c=>bar(c,march,beaten,sung));
    });
    add(at,"s",last,BAR+2,.2);if(k)add(at,"t",98,0,.3);
    return{notes:out.sort((a,b)=>a[0]-b[0]),length:(at+BAR+(k?5:6))*beat};
  };
  // Instruments. Several players on each note, each with their own small delay, vibrato and drift, from a soft tone to a bright one as they play louder.
  // Never noise in the sound (breath), and every sound dies away: a layer that never stopped was heard as a dull hum behind the music
  const near=(g,f,w)=>1/(1+((g-f)/w)**2);
  // the level of each overtone k of a note, at the frequency g: the wooden body of the strings, the round tone of a horn. b: 0 soft, 1 bright
  const wooden=(g,k,b)=>(.45+.5*near(g,290,90)+.6*near(g,480,150)+.45*near(g,1000,400)+.3*b*near(g,2500,900))/k**(1.45-.35*b)/(1+(g/(1500+1700*b))**4);
  const brassy=(g,k,b)=>1/k**(1.5-.5*b)/(1+(g/(700+900*b))**4);
  const wave=(f,tone,b)=>{const T=new Float32Array(1025);let e=0;for(let k=1;k<30&&f*k<6000;k++){const a=tone(f*k,k,b);e+=a*a;for(let i=0;i<1025;i++)T[i]+=a*Math.sin(TAU*k*i/1024+k*k*.7)}e=1/Math.sqrt(e);return T.map(x=>x*e)};
  // shape: the level (0 to 1) at the moment x (0 to 1) of the note; rise, fall: seconds
  const players=(o,f,dur,count,tone,rise,fall,shape,shake)=>{
    const soft=wave(f,tone,0),bright=wave(f,tone,1);
    for(let j=0;j<count;j++){
      const own=1+(count>1?(j/(count-1)-.5)*.0036:0)+rnd(-.0005,.0005),late=j?rnd(.004,.03):0,rate=rnd(4.6,5.6),turn=rnd(0,TAU),v=.42/Math.sqrt(count);let p=rnd(0,1024),d=0,to=0,e=0,m=0;
      // the slow changes are worked out every 32 samples only: a phone must draw a note without a hitch
      for(let i=Math.round(late*RATE),n=0;i<o.length;n++){
        const t=(i+32)/RATE-late;if(t>dur+fall+.01)break;
        if(n%25===0)to=rnd(-1,1);d+=(to-d)*.013;
        const a=Math.min(1,t/rise),z=Math.min(1,Math.max(0,(dur+fall-t)/(fall+.04))),e1=v*a*a*(3-2*a)*z*z*(3-2*z)*shape(Math.min(1,t/dur)),m1=e1*e1*.8/v,de=(e1-e)/32,dm=(m1-m)/32;
        const step=1024*f*own*(1+shake*Math.min(1,Math.max(0,(t-.25)/.5))*Math.sin(TAU*rate*t+turn)+.0016*d)/RATE;
        for(const stop=Math.min(o.length,i+32);i<stop;i++){
          p+=step;if(p>=1024)p-=1024;e+=de;m+=dm;
          const q=p|0,c=p-q,x=soft[q]+c*(soft[q+1]-soft[q]);o[i]+=e*x+m*(bright[q]+c*(bright[q+1]-bright[q])-x);
        }
      }
    }
    return o;
  };
  const arch=x=>.6+.4*Math.sin(Math.PI*Math.min(1,x*.95+.1)),fade=x=>(1-x)**1.6;
  const line=(f,n,count,tone,rise,fall,shake)=>done(players(make(n+fall+.05),f,n,count,tone,Math.min(rise,n*.4),fall,arch,shake));
  const brass=(f,n)=>line(f,n,2,brassy,.11,.3,.0012);
  const high=(f,n)=>line(f,n,3,wooden,.16,.28,.0036);
  const low=(f,n)=>line(f,n,3,wooden,.14,.3,.003);
  // a short bow stroke on a low string: the march of the battle
  const stroke=(f,n)=>done(players(make(n+.2),f,n,3,wooden,.022,.14,fade,0));
  // a chord: long, it swells then leaves room before the next one; struck, it fades at once
  const chord=(name,n,shape,rise,fall)=>{const o=make(n+fall+.05);CHORDS[name].split(" ").map(hz).forEach((f,m)=>players(o,f,n,2,wooden,rise,fall,x=>shape(x)*[.8,.7,1,.75][m],.0025));return done(o.map(x=>x*.6))};
  const strings=(name,n)=>chord(name,n,x=>Math.sin(Math.PI*Math.min(1,.12+x*.88))**1.3,.7,.5);
  const accent=(name,n)=>chord(name,n,fade,.05,.3);
  const skin=f=>{const o=make(.9);thud(o,0,.8,.75,f*1.15,f);ring(o,0,.3,[[f*1.5,.16,.5],[f*2,.1,.35]]);air(o,0,.12,.03,600,300,.6);return done(o)};
  // no click at the end
  const done=o=>{const n=Math.min(400,o.length);for(let i=0;i<n;i++)o[o.length-1-i]*=i/n;return o};
  const draw={fx:k=>done(FX[k]()),u:high,v:low,h:brass,m:stroke,s:strings,k:accent,t:skin};

  // ---- playing
  const KEY={music:"titan2Music",fight:"titan2Fight",ui:"titan2Interface"},START={music:40,fight:70,ui:60},FULL={music:2.3,fight:1.1,ui:1.1};
  const vol={};for(const k in KEY){const v=store(KEY[k]);vol[k]=v===null||v===undefined||isNaN(+v)?START[k]:Math.max(0,Math.min(100,+v))}
  const gain=k=>FULL[k]*(vol[k]/100)**2;// the ear hears it as regular
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext,hidden=()=>document.hidden,bank={},lastAt={},MANY=3;
  let ctx=null,out=null,woke=0,track=store("titan2Track")==="1"?1:2,stage=null,seats={},piece=null,next=0,zero=0,clock=0,sample=0;
  const load=(id,rate,fn)=>{if(!bank[id]){const s=fn(),b=ctx.createBuffer(1,s.length,rate);b.getChannelData(0).set(s);bank[id]=b}return bank[id]};
  const start=(b,to,at,v,speed)=>{const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.playbackRate.value=speed||1;g.gain.value=v;s.connect(g);g.connect(to);s.start(at)};
  const build=()=>{
    ctx=new Ctx();
    const end=ctx.createDynamicsCompressor(),hall=ctx.createConvolver(),n=Math.round(2.4*ctx.sampleRate),room=ctx.createBuffer(2,n,ctx.sampleRate);
    for(let c=0;c<2;c++){const o=room.getChannelData(c);let a=0;for(let i=0;i<n;i++){a+=(Math.random()*2-1-a)*(.5-.35*i/n);o[i]=a*(1-i/n)**3.2}}
    hall.buffer=room;hall.connect(end);end.connect(ctx.destination);out={};
    for(const[k,wet]of[["music",.3],["fight",.14],["ui",.14]]){
      out[k]=ctx.createGain();out[k].gain.value=k==="music"?0:gain(k);const w=ctx.createGain();w.gain.value=wet;w.connect(hall);let from=out[k];
      // the low part of the music is thinned, and does not echo at all: together they made a dull hum
      const cut=(node,f)=>{const c=ctx.createBiquadFilter();c.type="highpass";c.frequency.value=f;node.connect(c);return c};
      if(k==="music"){from=cut(from,75);cut(from,260).connect(w)}else from.connect(w);
      from.connect(end);
    }
  };
  // the notes are sent a little ahead, so that a busy page does not break the rhythm
  const feed=()=>{
    const now=ctx.currentTime;
    while(true){
      const[sec,who,f,n,v]=piece.notes[next];let at=zero+sec;
      if(at<now){zero+=now+.05-at;at=now+.05}
      if(at>now+1.3)return;
      start(load("music "+who+f+"."+n,RATE,()=>draw[who](f,n)),seats[who],at+rnd(0,.012),v*rnd(.88,1.06));
      if(++next===piece.notes.length){next=0;zero+=piece.length}
    }
  };
  // each instrument has its place, from left to right, like an orchestra on a stage
  const seat=()=>{
    stage=ctx.createGain();stage.connect(out.music);
    for(const[k,x]of Object.entries({u:-.4,v:.35,h:-.25,m:.2,s:0,k:0,t:.1})){seats[k]=stage;if(x&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=x;p.connect(stage);seats[k]=p}}
  };
  // starts, stops or follows the volume; silent while the page is hidden
  const tune=()=>{
    if(!ctx)return;
    const on=vol.music>0&&!hidden(),t=ctx.currentTime;
    for(const k of["fight","ui"])out[k].gain.setTargetAtTime(gain(k),t,.03);out.music.gain.setTargetAtTime(on?gain("music"):0,t,on?.25:.12);
    if(on&&!clock){if(!piece){piece=score(track-1);next=0;seat()}zero=t+.4-piece.notes[next][0];clock=setInterval(feed,350);feed()}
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
  const DEEDS={move:e=>e[4]?"magic":"steps",step:()=>"hop",split:()=>"split",sum:()=>"angel",battle:()=>"battle"};
  return{
    play,draw,score,FX,
    level:k=>vol[k],
    track:()=>track,
    // the other piece: the one that plays fades out, notes already sent included, and its sounds are forgotten
    choose(k){
      if(k!==track){track=k;store("titan2Track",""+k);if(clock){clearInterval(clock);clock=0}if(stage)stage.gain.setTargetAtTime(0,ctx.currentTime,.2);piece=stage=null;for(const id in bank)if(id.startsWith("music "))delete bank[id]}
      wake();tune();
    },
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
