// Saved data and online play. No library: Firebase Realtime Database over fetch and EventSource.
// One record per game at games/<secret code> = {r: revision, s: encoded game}. The rules refuse any write that is not revision + 1.
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const tab=v=>{try{if(v===undefined)return sessionStorage.getItem("titan2Live");v===null?sessionStorage.removeItem("titan2Live"):sessionStorage.setItem("titan2Live",v)}catch(e){return null}};
const DB=(globalThis.FIREBASE_URL||"").trim().replace(/\/+$/,"");
const api=code=>DB+"/games/"+code+".json";
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(20))].map(b=>b.toString(16).padStart(2,"0")).join("");
const put=(code,r,g)=>fetch(api(code),{method:"PUT",body:JSON.stringify({r,s:encode(g)})});
const INVITE=/#j=([0-9a-f]{40})-([01])$/;
const inviteLink=(code,seat)=>location.href.split("#")[0]+"#j="+code+"-"+seat;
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
// The owner's private picture pack: kept on the device only, never sent anywhere
const idb=(mode,fn)=>new Promise((ok,no)=>{
  const q=indexedDB.open("titan2",1);q.onupgradeneeded=()=>q.result.createObjectStore("pack");q.onerror=no;
  q.onsuccess=()=>{const t=q.result.transaction("pack",mode),r=fn(t.objectStore("pack"));t.oncomplete=()=>ok(r&&r.result);t.onerror=no};
});
function readPack(text){
  const o=JSON.parse(text.slice(text.indexOf("{"),text.lastIndexOf("}")+1)),out={};
  Object.keys(C).forEach(n=>{if(/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(o[n]))out[n]=o[n]});
  if(!Object.keys(out).length)throw Error("empty");
  return out;
}
const savePack=p=>idb("readwrite",s=>s.put(p,"p")),dropPack=()=>idb("readwrite",s=>s.delete("p")),loadPack=()=>idb("readonly",s=>s.get("p")).catch(()=>null);
// on the owner's computer the pack is picked up from v2/private/ by itself
const localPack=()=>new Promise(ok=>{
  if(!["","localhost","127.0.0.1"].includes(location.hostname))return ok(null);
  const s=document.createElement("script");s.src="private/images.pack.js";s.onload=()=>ok(globalThis.TITAN_PACK||null);s.onerror=()=>ok(null);document.head.append(s);
});
