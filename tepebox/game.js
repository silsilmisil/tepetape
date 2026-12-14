import * as THREE from "three";
import {buildWorld,makeKid,ITEMS} from "./world.js";

const GAME_VER="v0.1.0";
const $=id=>document.getElementById(id);
const isTouch=("ontouchstart" in window)||navigator.maxTouchPoints>0;
$("ver").textContent="TepeBox "+GAME_VER;

/* ================= 画面の質感（ざらつき） ================= */
{const c=document.createElement("canvas");c.width=c.height=180;const g=c.getContext("2d"),d=g.createImageData(180,180);
 for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);
 $("grain").style.backgroundImage=`url(${c.toDataURL()})`;}

/* ================= 3D ================= */
const canvas=$("c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
scene.background=new THREE.Color("#f6d2ae");
scene.fog=new THREE.Fog("#f6d2ae",38,80);
const camera=new THREE.PerspectiveCamera(34,1,0.5,200);
scene.add(new THREE.HemisphereLight("#fff0dc","#7a9a5a",1.15));
const sun=new THREE.DirectionalLight("#fff1d6",2.3);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:80});sun.shadow.bias=-0.0006;sun.shadow.normalBias=.03;
scene.add(sun,sun.target);
// 夕方っぽい大きな太陽（背景）
const sunDisc=new THREE.Mesh(new THREE.CircleGeometry(14,48),new THREE.MeshBasicMaterial({color:"#fff3df",fog:false}));
scene.add(sunDisc);

const camT=new THREE.Vector3(0,0,0);       // カメラが見る点
let zoom=1;
const CAM_OFF=new THREE.Vector3(0,19,14);
function placeCamera(){
  const off=CAM_OFF.clone().multiplyScalar(zoom);
  camera.position.copy(camT).add(off);camera.lookAt(camT);
  sun.position.copy(camT).add(new THREE.Vector3(-14,26,10));sun.target.position.copy(camT);
  sunDisc.position.copy(camT).add(new THREE.Vector3(-30,6,-70));sunDisc.lookAt(camera.position);
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1?50:34;camera.updateProjectionMatrix()}
addEventListener("resize",resize);resize();

let world=null;
function loadWorld(code){
  if(world){scene.remove(world.root);world.root.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  world=buildWorld(scene,code);
}
function itemBox(it){return new THREE.Box3().setFromObject(it.obj)}

/* ================= 保存先（Firebase、なければこの端末） ================= */
let db=null;
try{const c=window.FIREBASE_CONFIG;
  if(window.firebase&&c&&c.apiKey&&!/ここに/.test(c.apiKey)&&c.projectId){firebase.initializeApp(c);db=firebase.firestore()}}
catch(e){console.warn("firebase",e);db=null}
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode(){const a=new Uint32Array(6);crypto.getRandomValues(a);let s="";for(const v of a)s+=ALPH[v%ALPH.length];return s}
const u8ToB64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const b64ToU8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));

const fbStore={
  async createWorld(name){
    const col=db.collection("worlds");let code=newCode();
    for(let i=0;i<5;i++){const s=await col.doc(code).get();if(!s.exists)break;code=newCode()}
    await col.doc(code).set({name,createdAt:firebase.firestore.FieldValue.serverTimestamp()});return code;
  },
  async getWorld(code){const s=await db.collection("worlds").doc(code).get();return s.exists?s.data():null},
  async listNotes(code){const q=await db.collection("worlds").doc(code).collection("notes").get();return q.docs.map(d=>({id:d.id,item:d.data().item}))},
  async loadVoice(code,id){const s=await db.collection("worlds").doc(code).collection("voices").doc(id).get();return s.data().pcm.toUint8Array()},
  async saveVoices(code,list,prog){
    const w=db.collection("worlds").doc(code);let done=0;
    for(let i=0;i<list.length;i+=4){
      const b=db.batch();
      for(const v of list.slice(i,i+4)){
        const ref=w.collection("voices").doc();
        b.set(ref,{pcm:firebase.firestore.Blob.fromUint8Array(v.pcm),item:v.item});
        b.set(w.collection("notes").doc(ref.id),{item:v.item,createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      }
      await b.commit();done=Math.min(list.length,i+4);prog&&prog(done,list.length);
    }
  }
};
// Firebaseの設定がないときは、この端末の中だけに保存（ためし用）
const LS="tepebox_local_v1";
const lsGet=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}};
const lsSet=o=>localStorage.setItem(LS,JSON.stringify(o));
const localStore={
  async createWorld(name){const o=lsGet();let code=newCode();while(o[code])code=newCode();o[code]={name,voices:[]};lsSet(o);return code},
  async getWorld(code){const w=lsGet()[code];return w?{name:w.name}:null},
  async listNotes(code){const w=lsGet()[code];return w?w.voices.map(v=>({id:v.id,item:v.item})):[]},
  async loadVoice(code,id){return b64ToU8(lsGet()[code].voices.find(v=>v.id===id).pcm)},
  async saveVoices(code,list,prog){const o=lsGet();for(const v of list)o[code].voices.push({id:newCode()+newCode(),item:v.item,pcm:u8ToB64(v.pcm)});
    try{lsSet(o)}catch(e){throw new Error("この端末の 保存容量が いっぱい")}prog&&prog(list.length,list.length)}
};
const store=db?fbStore:localStore;

// 聞いた声の記録（この端末）
const heardKey=c=>"tepebox_heard_"+c;
const getHeard=c=>{try{return new Set(JSON.parse(localStorage.getItem(heardKey(c)))||[])}catch(e){return new Set}};
const addHeard=(c,id)=>{const s=getHeard(c);s.add(id);localStorage.setItem(heardKey(c),JSON.stringify([...s]))};

/* ================= 声のデータ（16kHz・8bit μ-law：電話品質） ================= */
const SR=16000,MAXSEC=30;
const MU_DEC=new Float32Array(256);
for(let b=0;b<256;b++){const y=b/127.5-1;MU_DEC[b]=Math.sign(y)*(Math.pow(256,Math.abs(y))-1)/255}
function encodeVoice(buffer){
  const ch=buffer.numberOfChannels,n=buffer.length,src=new Float32Array(n);
  for(let c=0;c<ch;c++){const d=buffer.getChannelData(c);for(let i=0;i<n;i++)src[i]+=d[i]/ch}
  const ratio=buffer.sampleRate/SR,m=Math.min(Math.floor(n/ratio),SR*(MAXSEC+1)),f=new Float32Array(m);
  for(let i=0;i<m;i++){const a=Math.floor(i*ratio),b=Math.min(n,Math.floor((i+1)*ratio));let s=0;for(let k=a;k<b;k++)s+=src[k];f[i]=s/Math.max(1,b-a)}
  let peak=0;for(let i=0;i<m;i++)peak=Math.max(peak,Math.abs(f[i]));
  const g=peak>0?Math.min(5,.9/peak):1,u=new Uint8Array(m);
  for(let i=0;i<m;i++){const x=Math.max(-1,Math.min(1,f[i]*g));const y=Math.sign(x)*Math.log(1+255*Math.abs(x))/Math.log(256);u[i]=Math.max(0,Math.min(255,Math.round((y+1)*127.5)))}
  return u;
}
function decodeVoice(u){
  const r=actx.sampleRate/SR,n=Math.max(1,Math.floor(u.length*r)),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0),L=u.length-1;
  for(let i=0;i<n;i++){const x=i/r,a=Math.floor(x),t=x-a;d[i]=MU_DEC[u[a]]*(1-t)+MU_DEC[u[Math.min(L,a+1)]]*t}
  return b;
}

/* ================= 音 ================= */
let actx=null,playAnalyser=null,micAnalyser=null,micStream=null;
function setSession(t){try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}}
function ensureAudio(){
  if(!actx){setSession("playback");actx=new(window.AudioContext||window.webkitAudioContext)();
    const b=actx.createBuffer(1,1,22050),s=actx.createBufferSource();s.buffer=b;s.connect(actx.destination);s.start(0);loadBgm()}
  if(actx.state!=="running")actx.resume();
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&actx&&actx.state!=="running")actx.resume()});
// 電話っぽく帯域をしぼって、右チャンネルだけで鳴らす
let current=null;
function playRight(buffer,onend){
  const src=actx.createBufferSource();src.buffer=buffer;
  const hp=actx.createBiquadFilter();hp.type="highpass";hp.frequency.value=280;
  const lp=actx.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3800;
  const mono=actx.createGain();mono.channelCount=1;mono.channelCountMode="explicit";mono.channelInterpretation="speakers";mono.gain.value=1.4;
  const merger=actx.createChannelMerger(2);
  playAnalyser=actx.createAnalyser();playAnalyser.fftSize=1024;
  src.connect(hp);hp.connect(lp);lp.connect(mono);mono.connect(merger,0,1);mono.connect(playAnalyser);merger.connect(actx.destination);
  let done=false;
  const finish=()=>{if(done)return;done=true;playAnalyser=null;current=null;try{merger.disconnect()}catch(e){}onend&&onend()};
  src.onended=finish;src.start();
  current={stop(){try{src.stop()}catch(e){}finish()}};
}
let previewSrc=null;
function playPlain(buffer){if(previewSrc)try{previewSrc.stop()}catch(e){}const s=actx.createBufferSource();s.buffer=buffer;s.connect(actx.destination);s.start();previewSrc=s}
function tone(freqs,dur=.12,type="sine",vol=.12,gap=.07){
  if(!actx)return;let t=actx.currentTime+.01;
  for(const f of freqs){const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
    o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.02);t+=gap}
}
const sfx={
  tap:()=>tone([880],.08,"triangle",.08),
  open:()=>tone([660,990],.12,"triangle",.09),
  find:()=>tone([784,988,1175,1568],.22,"sine",.1,.08),
  none:()=>tone([300,220],.16,"triangle",.1,.1),
  save:()=>tone([523,659,784,1047],.25,"triangle",.1,.09),
};
let stepT=0;
function footstep(){
  if(!actx)return;const n=Math.floor(actx.sampleRate*.05),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
  const s=actx.createBufferSource();s.buffer=b;const f=actx.createBiquadFilter();f.type="bandpass";f.frequency.value=900+Math.random()*300;f.Q.value=.8;
  const g=actx.createGain();g.gain.value=.16;s.connect(f);f.connect(g);g.connect(actx.destination);s.start();
}
// BGM（bgm.mp3 があれば）
let bgm=null,bgmGain=null,bgmWant=0;
async function loadBgm(){
  try{const r=await fetch("bgm.mp3");if(!r.ok)return;const ab=await r.arrayBuffer();const buf=await new Promise((res,rej)=>actx.decodeAudioData(ab,res,rej));
    bgmGain=actx.createGain();bgmGain.gain.value=0;bgmGain.connect(actx.destination);
    bgm=actx.createBufferSource();bgm.buffer=buf;bgm.loop=true;bgm.connect(bgmGain);bgm.start()}catch(e){}
}
function setBgm(v){bgmWant=v;if(bgmGain)bgmGain.gain.setTargetAtTime(v,actx.currentTime,.4)}

/* ================= ちょっとしたUI ================= */
let toastT=0;
function toast(m,ms=2400){const el=$("toast");el.innerHTML=m;el.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove("on"),ms)}
async function copy(text,done){try{await navigator.clipboard.writeText(text);done()}catch(e){const t=document.createElement("textarea");t.value=text;document.body.appendChild(t);t.select();try{document.execCommand("copy");done()}catch(e2){}t.remove()}}

/* ================= モード ================= */
let mode="title";            // title / rec / listen
let code=null,wname="";

/* ---------- タイトル ---------- */
const PANELS=["pHome","pName","pCode","pMenu","pBusy"];
function panel(id){PANELS.forEach(p=>$(p).hidden=p!==id)}
function showTitle(){
  mode="title";$("title").hidden=false;$("title").classList.remove("fade");$("ver").hidden=false;
  $("listenHud").hidden=true;$("recHud").hidden=true;
  loadWorld("TITLE");if(kid)kid.visible=false;zoom=1.25;panel("pHome");setBgm(.12);
}
document.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>{sfx.tap();panel("pHome")});
$("bCreate").onclick=()=>{ensureAudio();sfx.tap();panel("pName");setTimeout(()=>$("nameIn").focus(),50)};
$("bEnter").onclick=()=>{ensureAudio();sfx.tap();$("codeIn").value=localStorage.getItem("tepebox_last")||"";$("codeErr").hidden=true;panel("pCode");setTimeout(()=>$("codeIn").focus(),50)};
$("nameIn").addEventListener("keydown",e=>{if(e.key==="Enter")e.target.blur()});
$("codeIn").addEventListener("keydown",e=>{if(e.key==="Enter")$("codeGo").click()});
$("codeIn").addEventListener("input",e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"")});
$("nameGo").onclick=async()=>{
  const n=$("nameIn").value.trim();if(!n){$("nameIn").focus();return}
  sfx.tap();panel("pBusy");$("busyTx").textContent="ワールドを つくっています…";
  try{const c=await store.createWorld(n);await openMenu(c,{name:n})}
  catch(e){console.error(e);toast("つくれなかった…<br><small>"+(e.message||e)+"</small>",4000);panel("pName")}
};
$("codeGo").onclick=async()=>{
  const c=$("codeIn").value.trim().toUpperCase();if(c.length!==6){$("codeErr").textContent="6文字の コードを 入れてね";$("codeErr").hidden=false;return}
  sfx.tap();panel("pBusy");$("busyTx").textContent="ワールドを さがしています…";
  try{const w=await store.getWorld(c);if(!w){$("codeErr").textContent="そのコードの ワールドは 見つからなかった";$("codeErr").hidden=false;panel("pCode");return}
    await openMenu(c,w)}
  catch(e){console.error(e);$("codeErr").textContent="よみこめなかった："+(e.message||e);$("codeErr").hidden=false;panel("pCode")}
};
let notes=[];
async function openMenu(c,w){
  code=c;wname=w.name;localStorage.setItem("tepebox_last",c);
  $("menuName").textContent=wname+" の ワールド";$("menuCode").textContent=c;$("askBox").hidden=true;
  loadWorld(c);panel("pMenu");
  $("newBadge").hidden=true;
  try{notes=await store.listNotes(c);const h=getHeard(c);const n=notes.filter(x=>!h.has(x.id)).length;
    if(n){$("newBadge").textContent="+"+n;$("newBadge").hidden=false}}catch(e){console.warn(e)}
}
$("copyCode").onclick=()=>copy(code,()=>toast("コードを コピーした"));
const recUrl=()=>location.origin+location.pathname+"?w="+code;
$("askRec").onclick=()=>{sfx.tap();$("askUrl").textContent=recUrl();$("askBox").hidden=false;$("shareUrl").hidden=!navigator.share};
$("copyUrl").onclick=()=>copy(recUrl(),()=>toast("URLを コピーした"));
$("shareUrl").onclick=()=>navigator.share({title:"TepeBox",text:wname+" のワールドに 声を かくして！",url:recUrl()}).catch(()=>{});
$("goWorld").onclick=()=>{ensureAudio();sfx.open();startListen()};

/* ================= 聞く側 ================= */
let kid=null;
const pos=new THREE.Vector3(),vel=new THREE.Vector3();let face=0,walkPh=0;
const keys=new Set();
let lock=false,paused=false,near=null;
const voiceCache=new Map();
const bubble=(()=>{const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  g.fillStyle="#fff7ea";g.strokeStyle="#3b2f36";g.lineWidth=8;g.beginPath();g.arc(64,56,44,0,7);g.fill();g.stroke();
  g.beginPath();g.moveTo(52,96);g.lineTo(64,122);g.lineTo(76,96);g.fill();g.stroke();g.fillStyle="#fff7ea";g.fillRect(50,88,28,12);
  g.fillStyle="#3b2f36";g.font="900 60px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("!",64,58);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(1.3,1.3,1);s.renderOrder=10;s.visible=false;scene.add(s);return s})();

async function startListen(){
  mode="listen";$("title").classList.add("fade");setTimeout(()=>{if(mode!=="title")$("title").hidden=true},600);$("ver").hidden=true;
  if(!kid){kid=makeKid();scene.add(kid)}
  kid.visible=true;pos.set(0,0,0);vel.set(0,0,0);face=0;camT.set(0,0,0);zoom=1;
  $("listenHud").hidden=false;$("act").hidden=true;$("prompt").hidden=true;
  try{notes=await store.listNotes(code)}catch(e){toast("声の一覧を よみこめなかった")}
  updateRemain();setBgm(.12);
  // 声を うしろで先によみこんでおく
  for(const n of notes){if(!voiceCache.has(n.id))store.loadVoice(code,n.id).then(u=>voiceCache.set(n.id,u)).catch(()=>{})}
  if(!notes.length)setTimeout(()=>toast("まだ 声が かくされていないみたい<br><small>タイトルから「録音を おねがいする」をしてね</small>",4200),800);
}
let allDoneShown=false;
function updateRemain(){
  const h=getHeard(code);const n=notes.filter(x=>!h.has(x.id)).length;
  $("remainN").textContent=n;
  if(n===0&&notes.length&&!allDoneShown){allDoneShown=true;setTimeout(()=>toast("ぜんぶの声を 見つけた！",3200),600)}
}
addEventListener("keydown",e=>{
  if(mode!=="listen")return;
  if(e.target.tagName==="INPUT")return;
  if(e.key==="Escape"){togglePause();return}
  if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!lock&&!paused&&near)examine(near);return}
  keys.add(e.key.toLowerCase());
});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("blur",()=>keys.clear());
$("act").onclick=()=>{if(!lock&&!paused&&near)examine(near)};
// スティック
const stick={id:null,ox:0,oy:0,dx:0,dy:0};
const stickEl=$("stick"),knob=$("knob");
function restStick(){stickEl.style.left="96px";stickEl.style.top=(innerHeight-96)+"px";knob.style.transform="translate(0,0)";stickEl.classList.remove("on")}
restStick();stickEl.hidden=!isTouch;
$("zone").addEventListener("pointerdown",e=>{stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stickEl.style.left=e.clientX+"px";stickEl.style.top=e.clientY+"px";stickEl.classList.add("on");$("zone").setPointerCapture(e.pointerId)});
$("zone").addEventListener("pointermove",e=>{if(e.pointerId!==stick.id)return;let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}stick.dx=dx/m;stick.dy=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`});
const endStick=e=>{if(e&&e.pointerId!==stick.id)return;stick.id=null;stick.dx=stick.dy=0;restStick()};
$("zone").addEventListener("pointerup",endStick);$("zone").addEventListener("pointercancel",endStick);

function togglePause(){if(lock)return;paused=!paused;$("pause").hidden=!paused;keys.clear();endStick();sfx.tap()}
$("pauseBtn").onclick=togglePause;
$("resume").onclick=togglePause;
$("toTitle").onclick=()=>{paused=false;$("pause").hidden=true;sfx.tap();if(kid)kid.visible=false;bubble.visible=false;showTitle();openMenu(code,{name:wname})};

function moveKid(dt){
  let ix=0,iz=0;
  if(keys.has("arrowleft")||keys.has("a"))ix-=1;if(keys.has("arrowright")||keys.has("d"))ix+=1;
  if(keys.has("arrowup")||keys.has("w"))iz-=1;if(keys.has("arrowdown")||keys.has("s"))iz+=1;
  ix+=stick.dx;iz+=stick.dy;
  const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}
  const sp=6.2;
  vel.x+=(ix*sp-vel.x)*Math.min(1,dt*14);vel.z+=(iz*sp-vel.z)*Math.min(1,dt*14);
  pos.x+=vel.x*dt;pos.z+=vel.z*dt;
  // ぶつかり
  const pr=.45;
  for(const c of world.colliders){const dx=pos.x-c.x,dz=pos.z-c.z,d=Math.hypot(dx,dz),m=c.r+pr;if(d<m&&d>1e-4){pos.x=c.x+dx/d*m;pos.z=c.z+dz/d*m}}
  const R=world.R-1,d0=Math.hypot(pos.x,pos.z);if(d0>R){pos.x*=R/d0;pos.z*=R/d0}
  const spd=Math.hypot(vel.x,vel.z);
  if(spd>.4){const a=Math.atan2(vel.x,vel.z);let df=a-face;while(df>Math.PI)df-=Math.PI*2;while(df<-Math.PI)df+=Math.PI*2;face+=df*Math.min(1,dt*12)}
  walkPh+=spd*dt*2.2;
  if(spd>1.5){stepT-=dt;if(stepT<0){footstep();stepT=.3}}
  kid.position.copy(pos);kid.rotation.y=face;
  const u=kid.userData,sw=Math.sin(walkPh*Math.PI)*Math.min(1,spd/4);
  u.body.position.y=Math.abs(sw)*.12;u.legs[0].position.z=sw*.18;u.legs[1].position.z=-sw*.18;u.arms[0].rotation.x=-sw*.7;u.arms[1].rotation.x=sw*.7;
  // 近くのモノ
  let best=null,bd=1e9;
  for(const it of world.items){const d=Math.hypot(it.x-pos.x,it.z-pos.z)-it.r;if(d<1.4&&d<bd){bd=d;best=it}}
  if(best!==near){near=best;
    if(near){$("prompt").innerHTML=`${near.name}を しらべる ${isTouch?"":"<kbd>スペース</kbd>"}`;$("prompt").hidden=isTouch;$("act").hidden=!isTouch;sfx.tap()}
    else{$("prompt").hidden=true;$("act").hidden=true}}
  if(near){const b=itemBox(near);bubble.position.set(near.x,b.max.y+1,near.z);bubble.visible=true}else bubble.visible=false;
}

// しらべる
async function examine(it){
  const h=getHeard(code);
  const vs=notes.filter(n=>n.item===it.idx).sort((a,b)=>(h.has(a.id)?1:0)-(h.has(b.id)?1:0));
  ensureAudio();
  // ぴょこっと揺らす
  it.obj.userData.bump=1;
  if(!vs.length){sfx.none();toast(`${it.name}だ。<br><small>…なにも きこえない</small>`);return}
  lock=true;keys.clear();endStick();sfx.find();$("prompt").hidden=true;$("act").hidden=true;
  await new Promise(r=>setTimeout(r,450));
  setBgm(0);
  $("callWho").textContent=`${it.name}から 声が きこえる…`;$("call").style.opacity=0;$("call").hidden=false;requestAnimationFrame(()=>$("call").style.opacity=1);
  let stopAll=false;$("callStop").onclick=()=>{stopAll=true;if(current)current.stop()};
  const t0=performance.now();const iv=setInterval(()=>{const s=Math.floor((performance.now()-t0)/1000);$("callTime").textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`},250);
  await new Promise(r=>setTimeout(r,800));
  for(let i=0;i<vs.length&&!stopAll;i++){
    const v=vs[i];$("callCnt").textContent=vs.length>1?`${i+1} / ${vs.length}`:"";
    let u=voiceCache.get(v.id);
    if(!u){try{u=await store.loadVoice(code,v.id);voiceCache.set(v.id,u)}catch(e){continue}}
    await new Promise(r=>playRight(decodeVoice(u),r));
    addHeard(code,v.id);
    if(i<vs.length-1)await new Promise(r=>setTimeout(r,700));
  }
  clearInterval(iv);
  await new Promise(r=>setTimeout(r,600));
  $("call").style.opacity=0;setTimeout(()=>{$("call").hidden=true;$("callTime").textContent="0:00"},500);
  lock=false;setBgm(.12);updateRemain();near=null;
}

/* ================= 録音側 ================= */
let pending=[];               // {item, pcm}
const badges=new Map();       // item idx → sprite
function badgeSprite(n){
  const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  g.fillStyle="#ef4b4b";g.strokeStyle="#3b2f36";g.lineWidth=8;g.beginPath();g.arc(64,60,46,0,7);g.fill();g.stroke();
  // マイクの絵
  const ox=n>1?-14:0;
  g.fillStyle="#fff";g.beginPath();g.roundRect(52+ox,30,24,38,12);g.fill();
  g.strokeStyle="#fff";g.lineWidth=6;g.beginPath();g.arc(64+ox,52,20,0.15*Math.PI,0.85*Math.PI);g.stroke();
  g.beginPath();g.moveTo(64+ox,72);g.lineTo(64+ox,86);g.moveTo(54+ox,88);g.lineTo(74+ox,88);g.stroke();
  if(n>1){g.font="900 36px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(n,90,62)}
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));s.scale.set(1.2,1.2,1);s.renderOrder=10;return s;
}
function refreshBadges(){
  for(const s of badges.values()){scene.remove(s);s.material.map.dispose();s.material.dispose()}badges.clear();
  const cnt={};pending.forEach(p=>cnt[p.item]=(cnt[p.item]||0)+1);
  for(const k in cnt){const it=world.items.find(i=>i.idx===+k);if(!it)continue;const s=badgeSprite(cnt[k]);const b=itemBox(it);s.position.set(it.x,b.max.y+1.1,it.z);scene.add(s);badges.set(+k,s)}
  $("saveBtn").disabled=!pending.length;$("saveBtn").textContent=pending.length?`終了して保存（${pending.length}）`:"終了して保存";
}
async function startRecFromUrl(c){
  code=c;$("title").hidden=true;$("ver").hidden=true;
  $("loading").hidden=false;
  let w=null;try{w=await store.getWorld(c)}catch(e){}
  $("loading").hidden=true;
  loadWorld(c);zoom=1.15;camT.set(0,0,0);
  $("recIntro").hidden=false;
  if(!w){$("introName").textContent="ワールドが 見つからなかった";$("introName2").textContent="";$("introGo").hidden=true;$("introErr").textContent="URLが まちがっているかも。送ってくれた人に 確認してね";$("introErr").hidden=false;return}
  wname=w.name;$("introName").textContent=`${wname} の ワールド`;$("introName2").textContent=wname;
}
$("introGo").onclick=()=>{ensureAudio();sfx.open();$("recIntro").hidden=true;mode="rec";$("recHud").hidden=false;setBgm(.1);refreshBadges();
  setTimeout(()=>toast("ドラッグで 見まわして、<br>モノを タップしてね",3000),400)};

// ドラッグで平行移動・タップでえらぶ
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function groundAt(x,y){const v=new THREE.Vector2(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v,camera);const p=new THREE.Vector3();return ray.ray.intersectPlane(plane,p)?p:null}
function pickItem(x,y){
  const v=new THREE.Vector2(x/innerWidth*2-1,-(y/innerHeight)*2+1);ray.setFromCamera(v,camera);
  let best=null,bd=1e9;
  for(const it of world.items){const h=ray.intersectObject(it.obj,true);if(h.length&&h[0].distance<bd){bd=h[0].distance;best=it}}
  if(best)return best;
  // 小さいモノは、近くを押してもOK
  const g=groundAt(x,y);if(!g)return null;
  for(const it of world.items){const d=Math.hypot(it.x-g.x,it.z-g.z);if(d<it.r+.6&&d<bd){bd=d;best=it}}
  return best;
}
const ptrs=new Map();let dragStart=null,moved=0,pinch0=0,zoom0=1,hover=null;
canvas.addEventListener("pointerdown",e=>{
  if(mode!=="rec")return;canvas.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1){dragStart={g:groundAt(e.clientX,e.clientY),t:camT.clone()};moved=0}
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;moved=99}
});
canvas.addEventListener("pointermove",e=>{
  if(mode!=="rec")return;
  if(!ptrs.has(e.pointerId)){if(!isTouch){const it=pickItem(e.clientX,e.clientY);hover=it;canvas.style.cursor=it?"pointer":"grab"}return}
  const p=ptrs.get(e.pointerId);moved+=Math.abs(e.clientX-p.x)+Math.abs(e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);zoom=THREE.MathUtils.clamp(zoom0*pinch0/Math.max(1,d),.55,1.8);return}
  if(dragStart&&dragStart.g&&moved>6){
    // 指の下の地面が、指についてくるように
    placeCamera();const g=groundAt(e.clientX,e.clientY);if(!g)return;
    camT.add(dragStart.g.clone().sub(g));camT.y=0;
    const R=world.R;const d=Math.hypot(camT.x,camT.z);if(d>R){camT.x*=R/d;camT.z*=R/d}
  }
});
const ptrUp=e=>{
  if(mode!=="rec"||!ptrs.has(e.pointerId))return;
  const single=ptrs.size===1;ptrs.delete(e.pointerId);
  if(single&&moved<8){const it=pickItem(e.clientX,e.clientY);if(it)openRec(it)}
  if(!ptrs.size)dragStart=null;
};
canvas.addEventListener("pointerup",ptrUp);canvas.addEventListener("pointercancel",ptrUp);
canvas.addEventListener("wheel",e=>{if(mode!=="rec")return;e.preventDefault();zoom=THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.55,1.8)},{passive:false});
$("zIn").onclick=()=>zoom=Math.max(.55,zoom/1.2);$("zOut").onclick=()=>zoom=Math.min(1.8,zoom*1.2);

// ヒント（{n}=プレイヤーの名前、{i}=モノの名前）
const HINTS=[
  "{n}に 感謝してること、言っちゃおう","{n}に 怒ってること、ぶっちゃけて","もしもし{n}？ オレだよオレ！","{n}の 実はすごいと思ってるところ",
  "{n}、あのときは ごめん…","{n}に ちょっと嫉妬してること","{n}、これ 全部 食べて！","{n}を お守りします。ナイトとして","{n}の 心臓に なったつもりで 話しかけて",
  "{n}が 悲しんでたら 笑わせる一言","平然としてる{n}を 泣かせる一言","思いっきり 泣き喚いて {n}を こまらせて","{n}の 名前を 大声で さけんで",
  "やさしく {n}を はげまして","さよならの前に {n}に 言いたいこと","{n}と 意見が ちがうと思うところ","こまった声で {n}に 助けを もとめて",
  "{n}のこと、ほんとは どう思ってる？","最強の力を 手に入れた！ {n}に 一言","草に なっちゃった。{n}に 話しかけて","一回だけ {n}に ガチギレして",
  "キチゲ 解放！","カッコつけて {n}に 決めゼリフ","{n}との 昔の思い出を ひとつ","最近の 近況報告","ドッキリ！ {n}を おどろかせて",
  "{n}を 育てるつもりで 声かけて","{n}と あいつを 仲直りさせて","{n}と 共通の話題で 笑わせて","使い捨ての 爆弾です。3、2、1…",
  "隙あらば {n}を 叩く音","{n}の 頭を なでる（なでる音でもOK）","元気出せ！ {n}を 最強にする 応援","{i}に なりきって {n}に 話しかけて",
  "{i}の 中に とじこめられた！ {n}、たすけて","{i}を 見つけた{n}に ひとこと","{n}の 未来に 言っておきたいこと","{n}の モノマネ","{n}に 内心 思ってることを さらっと",
  "{n}に ありがとう を 3回 ちがう言い方で",
];
let hintUsed=new Set(),recItem=null;
function nextHint(){
  if(hintUsed.size>=HINTS.length)hintUsed.clear();
  let i;do{i=Math.floor(Math.random()*HINTS.length)}while(hintUsed.has(i));hintUsed.add(i);
  $("hintTx").textContent=HINTS[i].replaceAll("{n}",wname).replaceAll("{i}",recItem?recItem.name:"これ");
}
$("hintNext").onclick=()=>{sfx.tap();nextHint()};

let recorder=null,chunks=[],recT0=0,recTimer=0,recBuffer=null;
function setRecState(s){$("recStart").hidden=s!=="idle";$("recStop").hidden=s!=="rec";$("recDone").hidden=s!=="done";$("meter").hidden=s!=="rec"}
function renderPend(){
  const n=pending.filter(p=>p.item===recItem.idx).length;
  $("recPend").innerHTML=n?`このモノには もう <b>${n}</b>個 かくしてあるよ <button id="undoOne">さいごの1つを けす</button>`:"";
  if(n)$("undoOne").onclick=()=>{const k=pending.map(p=>p.item).lastIndexOf(recItem.idx);if(k>=0)pending.splice(k,1);refreshBadges();renderPend();sfx.tap()};
}
function openRec(it){
  ensureAudio();sfx.open();recItem=it;it.obj.userData.bump=1;
  $("recItem").textContent=`${it.name}に 声を かくす`;renderPend();
  $("recTime").textContent=`0.0 / ${MAXSEC} びょう`;$("meterFill").style.width="0";$("micErr").hidden=true;recBuffer=null;setRecState("idle");
  nextHint();$("rec").hidden=false;setBgm(0);
}
function releaseMic(){if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}micAnalyser=null;setSession("playback");if(actx&&actx.state!=="running")actx.resume()}
$("recStart").onclick=async()=>{
  ensureAudio();
  try{setSession("play-and-record");
    micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(actx.state!=="running")await actx.resume();
    const src=actx.createMediaStreamSource(micStream);micAnalyser=actx.createAnalyser();micAnalyser.fftSize=1024;src.connect(micAnalyser);
  }catch(e){releaseMic();$("micErr").hidden=false;return}
  chunks=[];
  try{recorder=new MediaRecorder(micStream)}catch(e){releaseMic();$("micErr").hidden=false;return}
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  recorder.onstop=async()=>{
    clearInterval(recTimer);releaseMic();
    try{const blob=new Blob(chunks,{type:recorder.mimeType||"audio/mp4"});const ab=await blob.arrayBuffer();
      recBuffer=await new Promise((res,rej)=>actx.decodeAudioData(ab,res,rej));setRecState("done")}
    catch(e){toast("録音を よみこめなかった。もう一度 ためしてね");setRecState("idle")}
  };
  recorder.start(250);recT0=performance.now();setRecState("rec");
  recTimer=setInterval(()=>{const s=(performance.now()-recT0)/1000;$("recTime").textContent=`${s.toFixed(1)} / ${MAXSEC} びょう`;if(s>=MAXSEC&&recorder.state==="recording")recorder.stop()},100);
};
$("recStop").onclick=()=>{if(recorder&&recorder.state==="recording")recorder.stop()};
$("recPlay").onclick=()=>{ensureAudio();if(recBuffer)playPlain(recBuffer)};
$("recRetry").onclick=()=>{recBuffer=null;$("recTime").textContent=`0.0 / ${MAXSEC} びょう`;setRecState("idle")};
$("recOk").onclick=()=>{
  if(!recBuffer)return;
  pending.push({item:recItem.idx,pcm:encodeVoice(recBuffer)});
  sfx.save();closeRec();refreshBadges();
  toast(`${recItem.name}に 声を かくした！`);
};
function closeRec(){
  if(previewSrc)try{previewSrc.stop()}catch(e){}
  if(recorder&&recorder.state==="recording"){recorder.onstop=null;recorder.stop();clearInterval(recTimer)}
  releaseMic();$("rec").hidden=true;setBgm(.1);
}
$("recClose").onclick=()=>{sfx.tap();closeRec()};
$("saveBtn").onclick=async()=>{
  if(!pending.length)return;
  $("loading").hidden=false;$("loading").textContent="保存しています…";
  try{await store.saveVoices(code,pending,(d,n)=>$("loading").textContent=`保存しています… ${d}/${n}`);
    pending=[];refreshBadges();$("loading").hidden=true;sfx.save();$("savedName").textContent=wname;$("saved").hidden=false}
  catch(e){console.error(e);$("loading").hidden=true;toast("保存できなかった…<br><small>"+(e.message||e)+"</small>",4500)}
};
$("savedMore").onclick=()=>{$("saved").hidden=true;sfx.tap()};
addEventListener("beforeunload",e=>{if(pending.length){e.preventDefault();e.returnValue=""}});

/* ================= ループ ================= */
let last=performance.now(),time=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
  if(mode==="title"){
    const a=time*.05;camT.set(Math.cos(a)*8,0,Math.sin(a)*8);
  }else if(mode==="listen"&&world&&kid){
    if(!lock&&!paused)moveKid(dt);
    camT.lerp(pos,Math.min(1,dt*5));
    // 手前の木が 子どもを隠したら 透ける
    for(const t of world.trees){const dx=t.x-pos.x,dz=t.z-pos.z;const want=(dz>-.5&&dz<7.5&&Math.abs(dx)<3.6)?.28:1;
      if(Math.abs(t.o-want)>.01){t.o+=(want-t.o)*Math.min(1,dt*8);for(const m of t.obj.userData.mats){m.opacity=t.o;m.depthWrite=t.o>.95}}}
  }
  // しらべた／えらんだモノが ぴょこっと
  if(world)for(const it of world.items){const u=it.obj.userData;
    const target=(mode==="rec"&&hover===it)?1.06:1;
    if(u.bump){u.bump=Math.max(0,u.bump-dt*2.5);const s=1+Math.sin((1-u.bump)*Math.PI*3)*u.bump*.12;it.obj.scale.set(s,1/s,s)}
    else{const s=it.obj.scale.x+(target-it.obj.scale.x)*Math.min(1,dt*10);it.obj.scale.setScalar(s)}}
  if(bubble.visible)bubble.position.y+=Math.sin(time*5)*.004;
  for(const s of badges.values())s.material.rotation=Math.sin(time*3)*.08;
  // 声に合わせて右側が光る
  if(playAnalyser){const a=new Uint8Array(playAnalyser.fftSize);playAnalyser.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);$("glow").style.opacity=Math.min(1,Math.sqrt(s/a.length)/30)}
  else $("glow").style.opacity=0;
  if(micAnalyser&&!$("rec").hidden){const a=new Uint8Array(micAnalyser.fftSize);micAnalyser.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);$("meterFill").style.width=Math.min(100,Math.sqrt(s/a.length)*3)+"%"}
  placeCamera();
  renderer.render(scene,camera);
}

/* ================= はじまり ================= */
const qs=new URLSearchParams(location.search);
const recCode=(qs.get("w")||"").toUpperCase();
if(recCode){startRecFromUrl(recCode)}else{showTitle()}
if(!db)setTimeout(()=>toast("Firebaseの設定がないので、<br>この端末の中だけに 保存します（ためし用）",3500),700);
requestAnimationFrame(loop);
window.__tb={camera,get world(){return world},get notes(){return notes},get pending(){return pending},openRec,examine,get pos(){return pos},store};
