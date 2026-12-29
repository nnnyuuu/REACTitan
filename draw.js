// Drawing: icons, dice, creature tiles, the map and the battle board.
const h=React.createElement,{useState,useEffect,useRef}=React;
const ART={};
const ICON={
  rank:"M9 3H15V21H9ZM2 9H7.700V21H2ZM16.300 13H22V21H16.300Z",
  map:"M2 5.500L7.700 3.200V18.200L2 20.500ZM9.200 3.200L14.800 5.600V20.600L9.200 18.200ZM16.300 5.600L22 3.300V18.300L16.300 20.600Z",
  log:"M3 4H6V7H3ZM8.500 4.300H21V6.700H8.500ZM3 10.500H6V13.500H3ZM8.500 10.800H21V13.200H8.500ZM3 17H6V20H3ZM8.500 17.300H21V19.700H8.500Z",learn:"M12 3L23.500 9 12 15 0.500 9ZM5 13.200L12 16.900 19 13.200V18Q12 23 5 18Z",die:"M5 2H19Q22 2 22 5V19Q22 22 19 22H5Q2 22 2 19V5Q2 2 5 2ZM5.6 7.5A1.9 1.9 0 1 0 9.4 7.5A1.9 1.9 0 1 0 5.6 7.5ZM10.1 12A1.9 1.9 0 1 0 13.9 12A1.9 1.9 0 1 0 10.1 12ZM14.6 16.5A1.9 1.9 0 1 0 18.4 16.5A1.9 1.9 0 1 0 14.6 16.5Z",sound:"M2 9H6L12 4V20L6 15H2ZM14.500 8.200Q18 12 14.500 15.800L16 17.200Q20.700 12 16 6.800ZM17.600 5.200Q23 12 17.600 18.800L19.100 20.200Q25.500 12 19.100 3.800Z",gear:"M10 1H14L14.700 4.200 16.900 5.100 19.700 3.400 22 6.900 20 9.300 20.300 12 23 14 21.300 17.600 18 17.300 16.200 19 16 22.500H12.200L10.800 19.600 8.300 18.900 5.300 20.500 2.600 17.500 4.200 14.600 3.600 12.200 1 10.500 2.400 6.700 5.700 6.700 7.500 4.700ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z",
  home:"M12 2L23 11.500 21.300 13.300 20 12.200V22H14V15H10V22H4V12.200L2.700 13.300 1 11.500Z",flag:"M4 2H6.500V3H21L17.500 8.500 21 14H6.500V22H4Z",
  foot:"M9.5 12.6C9.8 15.6 8 16.6 8.4 19.6C8.7 23.2 3.8 23.4 3.8 19.8C3.8 17 2.3 15.6 2.5 13C2.8 10 9.2 9.6 9.5 12.6ZM6.95 8.3A1.55 1.8 0 1 0 10.05 8.3A1.55 1.8 0 1 0 6.95 8.3ZM4.45 8.2A1.05 1.25 0 1 0 6.55 8.2A1.05 1.25 0 1 0 4.45 8.2ZM2.35 9.2A0.95 1.1 0 1 0 4.25 9.2A0.95 1.1 0 1 0 2.35 9.2ZM14.3 7.2C14 10.2 15.8 11.2 15.4 14.2C15.1 17.8 20 18 20 14.4C20 11.6 21.5 10.2 21.3 7.6C21 4.6 14.6 4.2 14.3 7.2ZM13.75 2.9A1.55 1.8 0 1 0 16.85 2.9A1.55 1.8 0 1 0 13.75 2.9ZM17.25 2.8A1.05 1.25 0 1 0 19.35 2.8A1.05 1.25 0 1 0 17.25 2.8ZM19.55 3.8A0.95 1.1 0 1 0 21.45 3.8A0.95 1.1 0 1 0 19.55 3.8Z",dragon:"M2 23C1.500 15 4 9.500 9 7.500L3.500 2 12.500 5.500 12 1 16.500 6.300C19.500 7 22 9.500 23.500 13L21.800 15.500 14.500 14.800 21 17.300 18.500 19.500C15.500 19.800 13 19.300 11.300 18.200C10.500 19.800 10.800 21.500 11.800 23ZM14.300 9.300L15.200 11.600 18.300 11Z",recruit:"M9 2A4.500 4.500 0 1 0 9 11A4.500 4.500 0 1 0 9 2ZM1 22Q1 13 9 13Q17 13 17 22ZM17.500 4H20V7.500H23.500V10H20V13.500H17.500V10H14.500V7.500H17.500Z",
  menu:"M3 5H21V7.5H3ZM3 10.8H21V13.3H3ZM3 16.5H21V19H3Z",close:"M5 3.5L12 10.5 19 3.5 20.5 5 13.5 12 20.5 19 19 20.5 12 13.5 5 20.5 3.5 19 10.5 12 3.5 5Z",
  power:SYM[1],skill:"M7 2H14V12L21 16V20H7Z",lord:SYM[4],fly:"M1 4Q14 3 23 13L17 13 18 18 12 14 11 20 7 12Q3 9 1 4Z",shoot:"M4 1Q15 12 4 23L3 21Q10 12 3 3ZM0 11H17V7L23 12 17 17V13H0Z",magic:"M12 1L14.5 9.5 23 12 14.5 14.5 12 23 9.5 14.5 1 12 9.5 9.5Z",
  fight:"M3 2L13 12 11.5 13.5 2 4ZM21 2L22 4 8 18 9.5 19.5 8 21 5.8 18.8 3 21.5 1.5 20 4.2 17.2 2 15 3.5 13.5 5 15 19 1ZM14.5 13L19 17.5 20.5 16 22 17.5 19.8 19.7 22.5 22.4 21 24 18.3 21.2 16 23 14.5 21.5 16 20 12.5 16.5Z",
  skull:"M12 2C6 2 3 6 3 11C3 14 4.500 16 7 17V21H17V17C19.500 16 21 14 21 11C21 6 18 2 12 2ZM8.500 9A2 2 0 1 1 8.500 13A2 2 0 1 1 8.500 9ZM15.500 9A2 2 0 1 1 15.500 13A2 2 0 1 1 15.500 9Z",
  online:"M12 2A10 10 0 1 0 12 22 10 10 0 1 0 12 2ZM11 4.500V8H7.500Q8.800 5.200 11 4.500ZM13 4.500Q15.200 5.200 16.500 8H13ZM6.800 10H11V14H6.800Q6.400 12 6.800 10ZM13 10H17.200Q17.600 12 17.200 14H13ZM7.500 16H11V19.500Q8.800 18.800 7.500 16ZM13 16H16.500Q15.200 18.800 13 19.500Z",
  bot:"M11 1H13V4H19V15H5V4H11ZM8 7V10H10.500V7ZM13.500 7V10H16V7ZM8 12V13.300H16V12ZM3 17H21V23H3Z",split:"M12 2L16 7H13.200V11L20 17V13H22V21H14V19H18L12 13.500 6 19H10V21H2V13H4V17L10.800 11V7H8Z",arrow:"M4 10.500H15V5L22 12 15 19V13.500H4Z"
};
const Icon=(k,title)=>h("svg",{key:k,viewBox:"0 0 24 24",className:"icon",role:title?"img":undefined,"aria-label":title,"aria-hidden":title?undefined:true},title&&h("title",null,title),h("path",{d:ICON[k],fill:"currentColor",fillRule:"evenodd"}));
const traits=n=>[LORD.includes(n)&&["lord",tr("Seigneur","Lord")],n==="warlock"&&["magic",tr("Magie","Magic")],FLY.includes(n)&&["fly",tr("Vole","Flies")],SHOOT.includes(n)&&["shoot",tr("Tire à distance","Shoots")]].filter(Boolean);

const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const Face=(v,cls,key)=>h("svg",{key,viewBox:"0 0 30 30",className:"die "+(cls||""),role:"img","aria-label":""+v},h("rect",{x:1,y:1,width:28,height:28,rx:6}),PIPS[v].map(i=>h("circle",{key:i,cx:8+7*(i%3),cy:8+7*Math.floor(i/3),r:2.7})));
const calm=()=>!!globalThis.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
// a die that tumbles for half a second before showing its value
function Die({value,big}){
  const[v,show]=useState(calm()?value:1+value%6),[on,setOn]=useState(!calm());
  useEffect(()=>{if(calm())return;let k=0;const t=setInterval(()=>{if(++k>6){clearInterval(t);show(value);setOn(false)}else show(1+Math.floor(Math.random()*6))},80);return()=>clearInterval(t)},[]);
  return Face(v,(big?"big ":"")+(on?"roll":""));
}

const Pic=n=>ART[n]?h("img",{src:ART[n],alt:"",draggable:false}):h("i",null,nm(n)[0]);
// creature tile: picture, name, power and skill
function Tile({n,power,on,off,dead,hurt,click,tag,count}){
  const inside=[h("span",{key:"p",className:"pic"},Pic(n)),h("b",{key:"n"},nm(n)),h("span",{key:"s",className:"nums"},h("span",null,hurt===undefined?power||C[n][0]:hurt),h("em",null,traits(n).filter(t=>t[0]!=="lord").map(t=>Icon(...t))),h("span",null,C[n][1])),tag&&h("small",{key:"t",className:"tag"},tag),count>1&&h("small",{key:"c",className:"count"},"× "+count)];
  const cls="tile"+(on?" on":"")+(off?" off":"")+(dead?" dead":"")+(LORD.includes(n)?" lord":"");
  return click?h("button",{className:cls,onClick:click,"aria-pressed":on===undefined?undefined:!!on,"aria-label":nm(n)+(count>1?" × "+count:"")},inside):h("div",{className:cls},inside);
}
// All that a land gives, weakest first: in color what this warband could take now, greyed the rest, then what is missing for the next one
function Ways({w,land,max,click}){
  const can=recruits(w,land,max),tower=land==="tower",list=tower?[...BASE,"guardian","warlock"]:T[land][1],need=tower?[]:T[land][2],has=n=>w.c.filter(c=>c===n).length;
  const lack=w.c.length>=max?[]:tower?[["guardian",tr("3 identiques","3 of a kind")],["warlock",tr("le titan","the titan")]].filter(([c])=>!can.includes(c))
    :list.flatMap((c,i)=>i&&!can.includes(c)&&can.includes(list[i-1])?[[c,need[i-1]-has(list[i-1])+" × "+nm(list[i-1])]]:[]);
  return h("div",{className:"ways"},h("div",{className:"way"},list.flatMap((c,i)=>[h(Tile,{key:c,n:c,off:!can.includes(c),click:()=>click(c)}),need[i]&&h("span",{key:"x"+c,className:"need-n"},"×"+need[i],Icon("arrow"))])),
    lack.length>0&&h("p",{className:"soft"},tr("Il manque : ","Still needed: ")+lack.map(([c,t])=>t+tr(" pour "," for ")+nm(c)).join(", ")+"."));
}
// the game's own markers when the pack is there: beasts and instruments, cream on a deeper tone of the player's color
const marker=w=>{const d=ART["m"+w.o+"-"+w.sym];return d?{d,bg:DEEP[w.o],fill:"#fbf0d0"}:{d:SYM[w.sym],bg:COL[w.o],fill:"#1d1012"}};
const Emblem=(w,key)=>{const m=marker(w);return h("span",{key,className:"emblem",style:{background:m.bg}},h("svg",{viewBox:"0 0 24 24","aria-hidden":true},h("path",{d:m.d,fill:m.fill,fillRule:"evenodd"})))};

const SIGN={arrow:"M-4,-5L5,0L-4,5Z",triple:"M-4,-13L5,-9L-4,-5ZM-4,-4.5L5,0L-4,4.5ZM-4,5L5,9L-4,13Z",arch:"M4,0A4,4 0 1 1 -4,0A4,4 0 1 1 4,0Z",block:"M0,-6H5V6H0Z"};
const Sign=t=>h("g",null,h("rect",{x:-7,y:t==="triple"?-15:-8.5,width:14,height:t==="triple"?30:17,rx:3,fill:"#160a0c",stroke:"#6d4a44",strokeWidth:.8}),h("path",{d:SIGN[t],fill:"#f6efe0"}));
const ink=k=>["jungle","marsh","hills","swamp","mountains"].includes(k)?"#fff":"#1d1012";

// --mx, --my on the buttons: from the frame to the whole map, for the interface where they sit in its corner
// Size of the drawing of the map
const mapSize=()=>MAP===BIG?[1060,950]:[696,490];
// The map in its own frame: it scrolls, or is dragged with the mouse, and zooms with two fingers, the wheel or the buttons. Nothing else on the screen moves.
// zoom 1: the whole map. By default it fills the height of the frame, up to 1.6 on phones. points: lands to keep in sight, the first one matters most
function MapView({points,draw}){
  const el=useRef(null),now=useRef({}),[box,setBox]=useState(null),[zoom,setZoom]=useState(()=>+store("titan2Zoom")||0),[W,H]=mapSize();
  const fit=box?Math.min(box[0]/W,box[1]/H):0,z=zoom||(box&&!wide()?Math.min(1.6,Math.max(1,box[1]/H/fit)):1);const glide=useRef(null);now.current={fit,z:glide.current?now.current.z:z,W,H};
  // x, y: the point of the frame that stays still. live: only the picture changes, the screen is drawn again once the zoom is over
  const zoomTo=(v,x,y,live)=>{
    const e=el.current,s=e&&e.querySelector("svg"),n=now.current;if(!s||!n.fit)return;
    v=Math.max(1,Math.min(3,v));const q=e.getBoundingClientRect(),r=s.getBoundingClientRect(),fx=(x-r.left+q.left)/r.width,fy=(y-r.top+q.top)/r.height;
    s.style.width=n.W*n.fit*v+"px";s.style.height=n.H*n.fit*v+"px";const t=s.getBoundingClientRect();
    e.scrollLeft+=t.left-q.left+fx*t.width-x;e.scrollTop+=t.top-q.top+fy*t.height-y;n.z=v;if(!live){setZoom(v);store("titan2Zoom",v)}
  };
  // a smooth zoom: each notch of the wheel moves the aim a little, the map glides to it
  const glideTo=(k,x,y)=>{
    const o=glide.current,to=Math.max(1,Math.min(3,(o?o.to:now.current.z)*k));if(o){Object.assign(o,{to,x,y});return}
    if(calm())return zoomTo(to,x,y);
    const run=glide.current={to,x,y,at:performance.now()},step=t=>{
      if(glide.current!==run||!el.current)return;
      const d=Math.min(50,Math.max(1,t-run.at)),z=now.current.z;run.at=t;
      if(Math.abs(run.to/z-1)<.002){glide.current=null;return zoomTo(run.to,run.x,run.y)}
      zoomTo(z*(run.to/z)**(1-Math.exp(-d/85)),run.x,run.y,true);requestAnimationFrame(step);
    };requestAnimationFrame(step);
  };
  useEffect(()=>{
    const e=el.current,size=()=>{
      // the padding of the frame is what floats over the map: the whole map fits inside, and goes under it once enlarged
      const c=getComputedStyle(e),l=[e.offsetWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight),e.offsetHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)];setBox(o=>o&&o[0]===l[0]&&o[1]===l[1]?o:l)};size();
    const watch=new ResizeObserver(size);watch.observe(e);let from=null;
    const two=t=>{const q=e.getBoundingClientRect();return[Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),(t[0].clientX+t[1].clientX)/2-q.left,(t[0].clientY+t[1].clientY)/2-q.top]};
    const start=v=>{if(glide.current){glide.current=null;zoomTo(now.current.z,0,0)}from=v.touches.length===2?[two(v.touches)[0],now.current.z]:null},move=v=>{if(!from||v.touches.length!==2)return;v.preventDefault();const[d,x,y]=two(v.touches);zoomTo(from[1]*d/from[0],x,y)};
    // a sideways gesture on a touchpad still scrolls
    const wheel=v=>{if(!v.ctrlKey&&Math.abs(v.deltaX)>Math.abs(v.deltaY))return;v.preventDefault();const q=e.getBoundingClientRect();glideTo(Math.exp(-Math.max(-120,Math.min(120,v.deltaY*(v.deltaMode?33:1)))/(v.ctrlKey?400:1300)),v.clientX-q.left,v.clientY-q.top)};
    // dragged with the mouse, since the wheel zooms; the click at the end of a drag is not a tap on a land
    let grab=null,slid=false;
    const down=v=>{slid=false;if(v.pointerType==="mouse"&&v.button===0)grab=[v.clientX,v.clientY,e.scrollLeft,e.scrollTop]};
    const drag=v=>{if(!grab)return;if(!(v.buttons&1)){grab=null;return}const x=v.clientX-grab[0],y=v.clientY-grab[1];if(!slid&&Math.hypot(x,y)<6)return;slid=true;e.scrollLeft=grab[2]-x;e.scrollTop=grab[3]-y};
    const up=()=>{grab=null},click=v=>{if(slid&&e.contains(v.target)){v.stopPropagation();v.preventDefault()}slid=false};
    e.addEventListener("pointerdown",down);addEventListener("pointermove",drag);addEventListener("pointerup",up);addEventListener("click",click,true);
    e.addEventListener("touchstart",start,{passive:true});e.addEventListener("touchmove",move,{passive:false});e.addEventListener("wheel",wheel,{passive:false});
    return()=>{watch.disconnect();e.removeEventListener("touchstart",start);e.removeEventListener("touchmove",move);e.removeEventListener("wheel",wheel);e.removeEventListener("pointerdown",down);removeEventListener("pointermove",drag);removeEventListener("pointerup",up);removeEventListener("click",click,true)};
  },[]);
  // follow what matters: the chosen warband and the lands it can reach, or the place where the other side acts
  useEffect(()=>{
    const e=el.current;if(!fit)return;
    if(!el.seen){el.seen=1;e.scrollLeft=(e.scrollWidth-e.clientWidth)/2;e.scrollTop=(e.scrollHeight-e.clientHeight)/2}
    if(!points.length)return;
    const aim=[[0,W,e.scrollLeft,box[0]],[1,H,e.scrollTop,box[1]]].map(([k,full,at,size])=>{
      const k0=fit*z,l=points.map(j=>(mid(POS[j])[k]+full/2)*k0),pad=42*k0,lo=Math.min(...l)-pad,hi=Math.max(...l)+pad;
      return lo>=at&&hi<=at+size?at:(hi-lo<=size?(lo+hi)/2:l[0])-size/2});
    e.scrollTo({left:aim[0],top:aim[1],behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
  },[points+"",fit>0,MAP]);
  const by=k=>()=>box&&glideTo(k,el.current.clientWidth/2,el.current.clientHeight/2),key=(sign,label,k,end)=>h("button",{key:sign,"aria-label":label,title:label,disabled:end,onClick:by(k)},sign);
  return h("div",{className:"map-view"},h("div",{ref:el,className:"map"},draw(box?{width:W*fit*z,height:H*fit*z}:{width:"100%",height:"100%"})),
    h("div",{className:"zoom",style:box?{"--mx":(box[0]-W*fit)/2+"px","--my":(box[1]-H*fit)/2+"px"}:undefined},key("−",tr("Voir plus de carte","Zoom out"),.8,z<=1.01),key("+",tr("Agrandir la carte","Zoom in"),1.25,z>=2.99)));
}
// the map. P: lands the selected warband can reach
// spot: the land where the other side acts, {at,o}. aimed: the land tapped once, a second tap goes there
function World({g,P,cur,ready,tap,spot,aimed,style}){
  const big=g.cfg.size===BIG,[W,H]=mapSize();
  const keys=(j,f)=>({onClick:f,tabIndex:P[j]?0:undefined,role:P[j]?"button":undefined,"aria-label":P[j]?(j===aimed?tr("Aller en ","Go to "):tr("Voir ","Look at "))+nm(LAND[j]):undefined,onKeyDown:e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();f()}}});
  return h("svg",{viewBox:`${-W/2} ${-H/2} ${W} ${H}`,className:"world"+(Object.keys(P).length?" aiming":""),style},
    h("defs",null,h("linearGradient",{id:"shade",x1:0,y1:0,x2:0,y2:1},h("stop",{offset:0,stopColor:"#fff",stopOpacity:.16}),h("stop",{offset:1,stopColor:"#000",stopOpacity:.24}))),
    POS.map((p,j)=>{const[x,y]=mid(p),k=LAND[j],here=g.w.some(w=>w.h===j);
      return h("g",{key:j,className:"land"+(P[j]?" go":g.w[cur]&&g.w[cur].h===j?" from":""),"data-land":j,...keys(j,()=>tap(j))},h("polygon",{points:outline(p),fill:T[k][0]}),h("polygon",{points:outline(p),fill:"url(#shade)"}),
        !here&&!P[j]&&ART[k]&&h("image",{href:ART[k],x:x-16,y:y-25,width:32,height:32,opacity:.75}),
        h("text",{x,y:y+21,fill:ink(k)},nm(k)))}),
    // where the chosen warband stands
    g.w[cur]&&h("polygon",{key:"start"+g.w[cur].h,points:outline(POS[g.w[cur].h]),className:"start"}),
    spot&&h("polygon",{key:"spot"+spot.at,points:outline(POS[spot.at]),className:"spot",stroke:COL[spot.o]}),
    // green: move, red: attack, purple: teleport
    Object.keys(P).map(j=>h("polygon",{key:"o"+j,points:outline(POS[j]),className:"goal"+(g.w.some(w=>w.h===+j)?" hit":P[j].tp?" jump":"")+(+j===aimed?" aimed":"")})),
    // the signs, above the outlines: the player counts the moves with them
    E.map(([a,z,t],i)=>{const[x,y]=mid(POS[a]),[X,Y]=mid(POS[z]),at=big?.5:.42;return h("g",{key:i,className:"sign",transform:`translate(${x+(X-x)*at},${y+(Y-y)*at}) rotate(${Math.atan2(Y-y,X-x)*180/Math.PI}) ${big&&t!=="triple"?"translate(0,-10) ":""}scale(${big?.68:.7})`},Sign(t))}),
    // footprints on each land in reach, except where an enemy stands. The recruits are in the bottom panel, after a tap
    Object.keys(P).filter(j=>!g.w.some(w=>w.h===+j)).map(j=>{const[x,y]=mid(POS[j]);return h("g",{key:"r"+j,className:"prize"+(+j===aimed?" aimed":"")},h("rect",{x:x-17,y:y-26,width:34,height:34,rx:7}),h("path",{d:ICON.foot,transform:`translate(${x-10},${y-19}) scale(.83)`}),P[j].tp&&h("g",{className:"spark"},h("circle",{cx:x+16,cy:y-25,r:9}),h("path",{d:ICON.magic,transform:`translate(${x+9.4},${y-31.6}) scale(.55)`})))}),
    g.w.map((w,i)=>{const[x,y]=mid(POS[w.h]),same=g.w.map((_,k)=>k).filter(k=>g.w[k].h===w.h),cx=x-(same.length-1)*14+same.indexOf(i)*28,cy=y-8,foe=P[w.h]&&w.o!==g.p,m=marker(w);
      return h("g",{key:"w"+i,className:"band"+(i===cur?" cur":"")+(ready.includes(i)?" ready":""),style:{transform:`translate(${cx}px,${cy}px)`}},h("rect",{x:-15,y:-15,width:30,height:30,rx:6,fill:m.bg}),h("path",{d:m.d,fill:m.fill,fillRule:"evenodd",transform:"translate(-9.6,-9.6) scale(.8)"}),foe&&h("g",{className:"foe"},h("circle",{cx:14,cy:-14,r:9}),h("path",{d:ICON.fight,transform:"translate(8.2,-19.800) scale(.48)"})))}));
}

const flat=(x,y,s)=>[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i;return(x+s*Math.cos(a))+","+(y+s*Math.sin(a))}).join(" ");
const place=([q,r],s)=>[s*1.5*(q+.5),s*1.732*(r+q/2+.5)];
// hazard drawings, for a hex of radius 29 centered on 0,0
const GROUND={tree:["#2c1c22","M0 0L0 -20M0 0L17 -10M0 0L17 10M0 0L0 20M0 0L-17 10M0 0L-17 -10M0 -10L6 -17M0 -10L-6 -17M9 5L17 1M9 5L10 14M-9 5L-17 1M-9 5L-10 14","#e9d3a2"],bramble:["","M-18 -8L-6 -16M-14 -17L-10 -6M4 -20L10 -8M0 -12L14 -16M12 0L22 4M14 8L20 -4M-20 4L-10 10M-18 12L-13 1M-4 8L8 16M0 19L4 4M-4 -4L5 0","#2c1c14"],bog:["","M-14 -6V-15M-14 -7L-19 -12M-14 -7L-9 -12M-20 -5H-8M6 -10V-19M6 -11L1 -16M6 -11L11 -16M0 -9H12M-6 9V0M-6 8L-11 3M-6 8L-1 3M-12 10H0M13 8V-1M13 7L8 2M13 7L18 2M7 9H19M2 21V13M2 20L-2 16M2 20L6 16M-4 22H8","#3a2a4a"],sand:["","M-18 -6h1M-10 -14h1M-2 -8h1M6 -17h1M14 -9h1M20 0h1M10 -1h1M2 3h1M-7 1h1M-15 5h1M-9 12h1M0 13h1M8 9h1M15 10h1M5 20h1M-4 20h1M-20 1h1M0 -20h1M-12 -5h1M7 -9h1","#6b3a1c"],drift:["","M-20 -6Q-10 -14 0 -7T20 -8M-23 0Q-10 -7 0 0T23 -1M-21 7Q-9 0 1 7T21 6M-15 14Q-6 8 2 14T15 13M-12 -13Q-4 -19 4 -14T13 -15","#7a5238"],volcano:["#e7b25a","M-9 -4L-16 -11M-4 -9L-6 -19M4 -9L8 -19M9 -3L18 -8M9 4L18 10M3 9L5 20M-4 9L-9 18M-9 3L-19 6","#a3301c"]};
const Ground=k=>{const[f,d,c]=GROUND[k];return h("g",{pointerEvents:"none"},f&&h("polygon",{points:flat(0,0,27),fill:f,stroke:"none"}),h("path",{d,stroke:c,strokeWidth:k==="sand"?3:2,strokeLinecap:"round",fill:"none"}))};
const SIDE={slope:[-12,-9,-6,-3,0,3,6,9,12].map(y=>"M24,"+y+"L"+(y%2?18:20)+","+y).join(""),dune:[-11,-5.5,0,5.5,11].map(y=>"M21.5,"+y+"h.1").join(""),cliff:[-9,0,9].map(y=>"M19,"+(y-4)+"L24.5,"+y+"L19,"+(y+4)+"Z").join(""),wall:"M23,-13V13M19,-12V-8M19,-4V0M19,4V8M19,11V13"};
const Side=(k,i)=>h("path",{key:k+i,d:SIDE[k],transform:"rotate("+(60*i-90)+")",stroke:"#2c1810",strokeWidth:{slope:1.3,dune:4.5,cliff:1,wall:4}[k],strokeLinecap:k==="dune"?"round":"butt",fill:k==="cliff"?"#2c1810":"none",pointerEvents:"none"});
// the battle board. from: the hex that the creature looked at has just left, sel: selected creature, look: the one whose card is shown, moves: hexes it can enter, aims: enemies it can strike, hot: enemies anyone can strike
// Where each warband comes in: a line in its color along its side and its emblem in the corner; arrows while creatures can still come in
const CORNER=[[[126,-136],[-126,-136]],[[-126,-136],[126,136]],[[-126,136],[126,-136]]];
function Gates({g}){
  const b=g.b;
  return [0,1].map(s=>{
    const w=g.w[s?b.d:b.a],col=COL[w.o],inside=b.tower&&s===1,m=marker(w),[cx,cy]=CORNER[b.e][s],open=b.round===1||b.u.some(u=>u.s===s&&!u.at);
    const zone=inside?FIELD.filter(p=>hd(p,CENTER)<=1):ENTRY[b.e][s],at=zone.map(p=>place(p,30)),has=(l,p)=>l.some(q=>hd(q,p)===0);
    const[p,q]=[at[0],at[at.length-1]],n=Math.hypot(q[0]-p[0],q[1]-p[1]);let nx=(q[1]-p[1])/n,ny=(p[0]-q[0])/n;if(nx*p[0]+ny*p[1]<0){nx=-nx;ny=-ny}
    const sides=zone.flatMap((z,i)=>DIR.flatMap((d,k)=>{const to=[z[0]+d[0],z[1]+d[1]],a=Math.PI/3*(k+4),c=a+Math.PI/3,mid=(a+c)/2;
      if(inside?has(zone,to):has(FIELD,to)||Math.cos(mid)*nx+Math.sin(mid)*ny<.5)return[];const[x,y]=at[i],r=30.5;
      return["M"+[x+r*Math.cos(a),y+r*Math.sin(a)]+"L"+[x+r*Math.cos(c),y+r*Math.sin(c)]]})).join("");
    const heads=inside||!open?[]:at.slice(1).map(([x,y],i)=>{const X=(x+at[i][0])/2,Y=(y+at[i][1])/2,o=(d,t)=>[X+nx*d-ny*t,Y+ny*d+nx*t];return"M"+[o(18,0),o(27,7),o(27,2.5),o(40,2.5),o(40,-2.5),o(27,-2.5),o(27,-7)].join("L")+"Z"});
    return h("g",{key:"gate"+s,className:"gate"+(open?"":" shut")},h("title",null,tr("Entrée : ","Way in: ")+g.n[w.o]),h("path",{d:sides,stroke:col,className:"sill"}),heads.map((d,i)=>h("path",{key:i,d,fill:col,className:"in"})),
      h("rect",{x:cx-12,y:cy-18,width:24,height:24,rx:6,fill:m.bg}),h("svg",{x:cx-9,y:cy-15,width:18,height:18,viewBox:"0 0 24 24"},h("path",{d:m.d,fill:m.fill,fillRule:"evenodd"})),h("text",{x:cx,y:cy+18,fill:col},g.n[w.o].slice(0,8)));
  });
}
function Field({g,sel,look,from,moves,aims,hot,ready,tap}){
  const b=g.b,main=b.u[sel];
  // the enlarged creature is drawn last, above its neighbours
  const top=p=>b.u.some(u=>(u===main||u===look)&&u.at&&hd(u.at,p)===0)?1:0;
  return h("svg",{viewBox:"-150 -165 300 330",className:"field"},[...FIELD].sort((p,q)=>top(p)-top(q)).map(p=>{
    const[x,y]=place(p,30),u=b.u.find(v=>v.at&&hd(v.at,p)===0),go=moves.some(q=>hd(q,p)===0),aim=u&&aims.includes(u),k=ground(b,p),sides=HZ[b.land].side[p+""],full=u&&pow(g,u),left=u&&Math.max(0,full-u.dmg);
    return h("g",{key:p+"",className:"hex"+(go?" go":"")+(aim?" aim":u&&hot.includes(u)?" hot":"")+(from&&hd(from,p)===0?" was":""),onClick:()=>tap(p,u,go)},h("polygon",{points:flat(x,y,29)}),
      h("g",{transform:`translate(${x},${y})`,opacity:go?.5:1},k&&Ground(k),sides&&Object.entries(sides).filter(([,m])=>shown(b,m)).map(([d,m])=>Side(m,+d))),
      u&&h("g",{className:"unit"+(u===main?" cur":u===look?" look":"")+(ready(u)?" ready":"")+(left?"":" dead")},(u===main||u===look)&&[26,22].map((r,i)=>h("rect",{key:i,x:x-r,y:y-r-2,width:2*r,height:2*r+4,rx:r-12,className:"aura"})),h("rect",{className:"card",x:x-18,y:y-21,width:36,height:41,rx:6,stroke:COL[g.w[u.s?b.d:b.a].o]}),ART[u.n]?h("image",{href:ART[u.n],x:x-13.5,y:y-20,width:27,height:27}):h("text",{x,y:y-3,className:"nick"},nm(u.n).slice(0,6)),
        // like the cards: health on the left (left/full once hurt), skill on the right
        h("text",{x:x-15,y:y+16,className:"life"+(left<full?" hurt":""),style:left<full&&full>9?{fontSize:8.5}:undefined},left<full?left+"/"+full:full),h("text",{x:x+15,y:y+16,className:"skill"},C[u.n][1])))}),
    h(Gates,{key:"gates",g}),
    // numbers to roll, above everything
    b.u[sel]&&aims.map((u,i)=>{const[x,y]=place(u.at,30),o=odds(g,b.u[sel],u);return h("g",{key:"need"+i,className:"need"},h("rect",{x:x-14,y:y-34,width:28,height:17,rx:8.5}),h("text",{x,y:y-21.5},o.num+(o.num<6?"+":"")))}));
}
