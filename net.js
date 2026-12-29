// Saved data and online play. No library: Firebase Realtime Database over fetch and EventSource.
// One record per game at games/<secret code> = {r: revision, s: encoded game}. The rules refuse any write that is not revision + 1.
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const tab=v=>{try{if(v===undefined)return sessionStorage.getItem("titan2Live");v===null?sessionStorage.removeItem("titan2Live"):sessionStorage.setItem("titan2Live",v)}catch(e){return null}};
const DB=(globalThis.FIREBASE_URL||"").trim().replace(/\/+$/,"");
const api=code=>DB+"/games/"+code+".json";
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,"0")).join("");
const put=(code,r,g)=>fetch(api(code),{method:"PUT",body:JSON.stringify({r,s:encode(g)})});
const INVITE=/#j=([0-9a-f]{40})-([01])$/;
const LOCAL=["","localhost","127.0.0.1"].includes(location.hostname);
const page=()=>LOCAL&&globalThis.SITE_URL?SITE_URL:location.href.split("#")[0];
const inviteLink=(code,seat)=>page()+"#j="+code+"-"+seat;
// Each tab keeps its own seat, so two tabs can play each other
function keepLive(l){const v=JSON.stringify(l);tab(v);store("titan2Live",v);store("titan2Last","live")}
// a game that was given up (g.quit) is closed for good: this device forgets it, and its link only says that it is over
function forget(code){if((tab()||"").includes(code))tab(null);if((store("titan2Live")||"").includes(code))store("titan2Live",null)}
function savedLive(){try{return JSON.parse(tab()||store("titan2Live"))}catch(e){return null}}
function savedBot(){try{return decode(store("titan2Bot"))}catch(e){return null}}
function fromHash(){
  const m=INVITE.exec(location.hash);if(!m)return null;
  const l={type:"live",code:m[1],seat:+m[2]};keepLive(l);
  history.replaceState(null,"",location.pathname+location.search);
  return l;
}
function connect(code,onGame,onState){
  const N={r:0,ready:false,busy:false,next:null,dead:false};let es;
  const take=d=>{
    if(N.dead)return;
    if(!d||typeof d.s!=="string")return onState("gone");
    let x;try{x=decode(d.s)}catch(e){return onState("gone")}
    onState("ok");if(d.r<=N.r)return;
    const first=!N.ready;N.r=d.r;N.ready=true;N.next=null;onGame(x,first);
  };
  const pull=()=>fetch(api(code)).then(q=>{if(!q.ok)throw 0;return q.json()});
  const flush=async()=>{
    if(N.dead||N.busy||!N.next)return;
    const x=N.next,r=N.r+1;N.next=null;N.busy=true;N.r=r;
    try{
      const q=await put(code,r,x);
      if(q.status===401||q.status===403){
        const d=await pull();
        if(d&&d.r===r&&d.s===encode(x))onState("ok");
        else{N.r=r-1;if(d&&d.r>N.r)take(d);else onState("deny")}
      }else if(!q.ok)throw 0;
      else onState("ok");
    }catch(e){N.r=r-1;if(!N.next)N.next=x;onState("off");setTimeout(flush,4000)}
    N.busy=false;if(N.next&&N.r===r)flush();
  };
  const open=()=>{
    if(es)es.close();es=new EventSource(api(code));
    es.addEventListener("put",e=>{const m=JSON.parse(e.data);if(m.path==="/")take(m.data);else pull().then(take,()=>onState("off"))});
    es.addEventListener("cancel",()=>onState("deny"));
    es.onerror=()=>{if(!N.dead)onState("off")};
  };
  const wake=()=>{if(!N.dead&&!document.hidden&&(!es||es.readyState!==1))open()};
  open();const timer=setInterval(wake,15000);
  document.addEventListener("visibilitychange",wake);addEventListener("online",wake);
  return{push:g=>{N.next=g;flush()},close:()=>{N.dead=true;es.close();clearInterval(timer);document.removeEventListener("visibilitychange",wake);removeEventListener("online",wake)}};
}
// The owner's private picture pack: creature pictures and legion markers ("m<player>-<sym>", SVG paths).
// It is never in the repo. The owner's computer puts a reduced copy in the database under a secret key; phones get the key
// from a link (#p=<key>) or from the game itself (g.pk), download the pictures once and keep them.
// Stored as ordinary records so that the database rules stay the same: games/<38 hex key + 2 hex part number>.
const idb=(mode,fn)=>new Promise((ok,no)=>{
  const q=indexedDB.open("titan2",1);q.onupgradeneeded=()=>q.result.createObjectStore("pack");q.onerror=no;
  q.onsuccess=()=>{const t=q.result.transaction("pack",mode),r=fn(t.objectStore("pack"));t.oncomplete=()=>ok(r&&r.result);t.onerror=no};
});
function readPack(text){
  const o=JSON.parse(text.slice(text.indexOf("{"),text.lastIndexOf("}")+1)),out={};
  Object.keys(C).forEach(n=>{if(/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(o[n]))out[n]=o[n]});
  Object.keys(o).forEach(n=>{if(/^m[01]-\d$/.test(n)&&/^[MLZ\d.,-]+$/.test(o[n]))out[n]=o[n]});
  if(!Object.keys(out).length)throw Error("empty");
  return out;
}
const savePack=p=>idb("readwrite",s=>s.put(p,"p")),loadPack=()=>idb("readonly",s=>s.get("p")).catch(()=>null);
// on the owner's computer the pack is picked up from private/ by itself
const localPack=()=>new Promise(ok=>{
  if(!LOCAL)return ok(null);
  const s=document.createElement("script");s.src="private/images.pack.js";s.onload=()=>ok(globalThis.TITAN_PACK||null);s.onerror=()=>ok(null);document.head.append(s);
});
const PACKLINK=/[#&]p=([0-9a-f]{38})(?=&|$)/;
// a shared link may ask for the tutorial (#tuto or #p=<key>&tuto): it then comes before the first game, once per device
function learnLink(){if(!/[#&]tuto$/.test(location.hash))return;if(!store("titan2Learned"))store("titan2Learn","1");history.replaceState(null,"",location.pathname+location.search+location.hash.replace(/[#&]tuto$/,""))}
const mustLearn=()=>!!store("titan2Learn");
const packKey=()=>store("titan2Pack");
const part=(key,i)=>api(key+i.toString(16).padStart(2,"0"));
const shrink=src=>new Promise((ok,no)=>{const m=new Image();m.onerror=no;m.onload=()=>{const c=document.createElement("canvas");c.width=c.height=260;const x=c.getContext("2d");x.imageSmoothingQuality="high";x.fillStyle="#f4e8c8";x.fillRect(0,0,260,260);x.drawImage(m,0,0,260,260);ok(c.toDataURL("image/jpeg",.82))};m.src=src});
// The database may be emptied at any time: a device that has the pictures puts them back under the same key (keepPack in app.js), so that old links work again.
// The first part goes last: when it is there, all the others are. Only the owner's computer has pictures to reduce.
async function sharePack(pack,key=newCode().slice(0,38)){
  const o={};for(const k of Object.keys(pack))o[k]=LOCAL&&pack[k].startsWith("data:")?await shrink(pack[k]):pack[k];
  const text=JSON.stringify(o),size=19000,n=Math.ceil(text.length/size);
  const send=async i=>{const old=await fetch(part(key,i)).then(q=>q.json()),q=await fetch(part(key,i),{method:"PUT",body:JSON.stringify({r:(old?old.r:0)+1,s:(i?"":n+"|")+text.slice(i*size,(i+1)*size)})});if(!q.ok)throw q.status};
  await Promise.all([...Array(n-1).keys()].map(i=>send(i+1)));await send(0);
  store("titan2Pack",key);
}
const packThere=key=>fetch(part(key,0)+"?shallow=true").then(q=>{if(!q.ok)throw q.status;return q.json()}).then(x=>!!x);
async function fetchPack(key){
  const get=async i=>{const q=await fetch(part(key,i));if(!q.ok)throw q.status;return(await q.json()).s};
  const first=await get(0),cut=first.indexOf("|"),n=+first.slice(0,cut);
  const rest=await Promise.all([...Array(n-1).keys()].map(i=>get(i+1))),p=readPack(first.slice(cut+1)+rest.join(""));
  await savePack(p).catch(()=>{});store("titan2Pack",key);return p;
}
