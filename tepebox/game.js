import * as THREE from "three";
import {makePlanet,makeCrystal,makeShards,makeHero,PR,hashStr} from "./planet.js?v=0.2.0";

const GAME_VER="v0.2.0";
const $=id=>document.getElementById(id);
const isTouch=("ontouchstart" in window)||navigator.maxTouchPoints>0;
$("ver").textContent="TepeBox "+GAME_VER;
const V3=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const Y=V3(0,1,0);

/* ================= 画面の質感（ざらつき） ================= */
{const c=document.createElement("canvas");c.width=c.height=180;const g=c.getContext("2d"),d=g.createImageData(180,180);
 for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0);
 $("grain").style.backgroundImage=`url(${c.toDataURL()})`;}

/* ================= 3D（宇宙と惑星） ================= */
const canvas=$("c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new THREE.Scene();
scene.background=new THREE.Color("#141238");
const camera=new THREE.PerspectiveCamera(34,1,0.3,600);
const hemi=new THREE.HemisphereLight("#fff1e0","#5a4a8a",1.15);scene.add(hemi);
const sun=new THREE.DirectionalLight("#fff1d6",2.4);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-0.0006;sun.shadow.normalBias=.04;
scene.add(sun,sun.target);
const rim=new THREE.DirectionalLight("#9ab8ff",.9);scene.add(rim,rim.target);
function setShadowBox(s){Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:1,far:120});sun.shadow.camera.updateProjectionMatrix()}
// 星空
{
  const n=1600,p=new Float32Array(n*3),c=new Float32Array(n*3),col=new THREE.Color();
  for(let i=0;i<n;i++){const u=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u),r=260+Math.random()*80;
    p.set([s*Math.cos(a)*r,u*r,s*Math.sin(a)*r],i*3);col.setHSL(Math.random()<.3?.08:.62,.6,.75+Math.random()*.25);col.toArray(c,i*3)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("color",new THREE.BufferAttribute(c,3));
  scene.add(new THREE.Points(g,new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.9,depthWrite:false})));
  // 遠くの星たち
  const far=[["#ffb36b",9,V3(-150,60,-190)],["#8fd3ff",5,V3(170,-40,-160)],["#f58fb0",3.5,V3(90,110,-200)]];
  for(const[cl,r,ps]of far){const m=new THREE.Mesh(new THREE.SphereGeometry(r,32,20),new THREE.MeshBasicMaterial({color:cl}));m.position.copy(ps);scene.add(m)}
  const ring=new THREE.Mesh(new THREE.RingGeometry(12,17,48),new THREE.MeshBasicMaterial({color:"#ffd9a8",side:THREE.DoubleSide,transparent:true,opacity:.55}));
  ring.position.set(-150,60,-190);ring.rotation.set(1.2,.3,0);scene.add(ring);
}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1?50:34;camera.updateProjectionMatrix()}
addEventListener("resize",resize);resize();
// 惑星全体が画面に収まる距離
function fitDist(r){const t=Math.tan(camera.fov*Math.PI/360),ht=Math.min(t,t*camera.aspect);return r/(ht*.82)}

let P=null;   // いまの惑星
function loadPlanet(c){
  if(hero&&hero.parent)hero.parent.remove(hero);
  for(const b of bits){if(b.m)scene.remove(b.m);if(b.light)scene.remove(b.light)}bits=[];
  if(P){scene.remove(P.group);P.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  P=makePlanet(scene,c);crystalList=[];
}

/* ================= 保存先（Firebase、なければこの端末） ================= */
let db=null;
try{const c=window.FIREBASE_CONFIG;
  if(window.firebase&&c&&c.apiKey&&!/ここに/.test(c.apiKey)&&c.projectId){firebase.initializeApp(c);db=firebase.firestore()}}
catch(e){console.warn("firebase",e);db=null}
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode(){const a=new Uint32Array(6);crypto.getRandomValues(a);let s="";for(const v of a)s+=ALPH[v%ALPH.length];return s}
const u8ToB64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const b64ToU8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const r2=a=>a.map(x=>Math.round(x*100)/100);
const fbStore={
  async createWorld(name){
    const col=db.collection("worlds");let code=newCode();
    for(let i=0;i<5;i++){const s=await col.doc(code).get();if(!s.exists)break;code=newCode()}
    await col.doc(code).set({name,createdAt:firebase.firestore.FieldValue.serverTimestamp()});return code;
  },
  async getWorld(code){const s=await db.collection("worlds").doc(code).get();return s.exists?s.data():null},
  async listNotes(code){const q=await db.collection("worlds").doc(code).collection("notes").get();return q.docs.map(d=>({id:d.id,...d.data()}))},
  async loadVoice(code,id){const s=await db.collection("worlds").doc(code).collection("voices").doc(id).get();return s.data().pcm.toUint8Array()},
  async saveVoices(code,list,prog){
    const w=db.collection("worlds").doc(code);
    for(let i=0;i<list.length;i+=4){
      const b=db.batch();
      for(const v of list.slice(i,i+4)){
        const ref=w.collection("voices").doc();
        b.set(ref,{pcm:firebase.firestore.Blob.fromUint8Array(v.pcm)});
        b.set(w.collection("notes").doc(ref.id),{p:r2(v.p),n:r2(v.n),createdAt:firebase.firestore.FieldValue.serverTimestamp()});
        v.id=ref.id;
      }
      await b.commit();prog&&prog(Math.min(list.length,i+4),list.length);
    }
  }
};
const LS="tepebox_local_v1";
const lsGet=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}};
const lsSet=o=>localStorage.setItem(LS,JSON.stringify(o));
const localStore={
  async createWorld(name){const o=lsGet();let code=newCode();while(o[code])code=newCode();o[code]={name,voices:[]};lsSet(o);return code},
  async getWorld(code){const w=lsGet()[code];return w?{name:w.name}:null},
  async listNotes(code){const w=lsGet()[code];return w?w.voices.map(v=>({id:v.id,p:v.p,n:v.n,item:v.item})):[]},
  async loadVoice(code,id){return b64ToU8(lsGet()[code].voices.find(v=>v.id===id).pcm)},
  async saveVoices(code,list,prog){const o=lsGet();for(const v of list){v.id=newCode()+newCode();o[code].voices.push({id:v.id,p:r2(v.p),n:r2(v.n),pcm:u8ToB64(v.pcm)})}
    try{lsSet(o)}catch(e){throw new Error("この端末の 保存容量が いっぱい")}prog&&prog(list.length,list.length)}
};
const store=db?fbStore:localStore;
const heardKey=c=>"tepebox_heard_"+c;
const getHeard=c=>{try{return new Set(JSON.parse(localStorage.getItem(heardKey(c)))||[])}catch(e){return new Set}};
const addHeard=(c,id)=>{const s=getHeard(c);s.add(id);localStorage.setItem(heardKey(c),JSON.stringify([...s]))};

// 声の位置（旧バージョンの「モノ」形式は、コードから決まった場所へ）
function noteSpot(nt){
  if(nt.p&&nt.n)return{p:V3(...nt.p),n:V3(...nt.n).normalize()};
  const h=hashStr(nt.id);const u=(h%1000)/500-1,a=((h>>>10)%1000)/1000*Math.PI*2,s=Math.sqrt(1-u*u);
  const d=V3(s*Math.cos(a),u,s*Math.sin(a));return{p:P.surf(d),n:d};
}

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
  loadPlanet("TITLE");panel("pHome");setBgm(.12);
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
async function openMenu(c,w){
  code=c;wname=w.name;localStorage.setItem("tepebox_last",c);
  $("menuName").textContent=wname+" の ほし";$("menuCode").textContent=c;$("askBox").hidden=true;
  if(mode==="title")loadPlanet(c);panel("pMenu");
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


/* ================= 効果音（ハンマー・ガラス） ================= */
function noiseBurst(dur,f,q,vol,type="bandpass",sweepTo){
  if(!actx)return;const n=Math.floor(actx.sampleRate*dur),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=actx.createBufferSource();s.buffer=b;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  if(sweepTo)fl.frequency.exponentialRampToValueAtTime(sweepTo,actx.currentTime+dur);
  const g=actx.createGain();g.gain.value=vol;s.connect(fl);fl.connect(g);g.connect(actx.destination);s.start();
}
sfx.whoosh=()=>noiseBurst(.22,400,1.2,.25,"bandpass",2200);
sfx.thud=()=>{noiseBurst(.18,220,.8,.5,"lowpass");tone([140,90],.14,"sine",.25,.05)};
sfx.glass=()=>{noiseBurst(.5,5200,.7,.35,"highpass");tone([2093,2637,3136,2349,3520],.35,"sine",.06,.035)};

/* ================= クリスタル ================= */
let crystalList=[];    // {obj, id, seed, broken, pending, noteIdx}
function addCrystal(p,n,seed,opt={}){
  const holder=new THREE.Group();
  holder.position.copy(p);holder.quaternion.setFromUnitVectors(Y,n);
  const c=opt.shards?makeShards(seed):makeCrystal(seed);
  const spin=new THREE.Group();spin.add(c);holder.add(spin);
  if(opt.dim){c.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.opacity=.4}})}
  P.crystals.add(holder);
  const e=Object.assign({obj:holder,spin,seed,p:p.clone(),n:n.clone()},opt);crystalList.push(e);return e;
}
function removeCrystal(e){P.crystals.remove(e.obj);crystalList=crystalList.filter(x=>x!==e)}
function animCrystals(dt){
  for(const e of crystalList){if(e.shards)continue;e.spin.rotation.y+=dt*.8;e.spin.position.y=Math.sin(time*2+e.seed)*.12}
}
// 割れて飛ぶかけら
let bits=[];
function shatter(e){
  const wp=e.obj.getWorldPosition(V3()),up=wp.clone().normalize();
  const m=makeCrystal(e.seed).userData.mat.clone();m.transparent=true;
  for(let i=0;i<22;i++){
    const s=new THREE.Mesh(new THREE.TetrahedronGeometry(.12+Math.random()*.22),m);
    s.position.copy(wp).add(up.clone().multiplyScalar(.9+Math.random()*.6));
    const v=V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(3+Math.random()*4).add(up.clone().multiplyScalar(4));
    scene.add(s);bits.push({m:s,v,life:1.2+Math.random()*.4,spin:V3(Math.random()*8,Math.random()*8,0)});
  }
  // ぱっと光る
  const fl=new THREE.PointLight("#ffffff",40,8);fl.position.copy(wp).add(up.clone().multiplyScalar(1.2));scene.add(fl);bits.push({light:fl,life:.35});
}
function animBits(dt){
  bits=bits.filter(b=>{
    b.life-=dt;
    if(b.light){b.light.intensity=Math.max(0,b.life)*110;if(b.life<=0){scene.remove(b.light);return false}return true}
    const g=b.m.position.clone().normalize().multiplyScalar(-12);b.v.addScaledVector(g,dt);b.m.position.addScaledVector(b.v,dt);
    // 地面より下に行かない
    const d=b.m.position.clone().normalize();const floor=P.surf(d).length()+.05;if(b.m.position.length()<floor){b.m.position.copy(d.multiplyScalar(floor));b.v.multiplyScalar(.3)}
    b.m.rotation.x+=b.spin.x*dt;b.m.rotation.y+=b.spin.y*dt;
    b.m.material.opacity=Math.min(1,b.life*1.5);
    if(b.life<=0){scene.remove(b.m);b.m.geometry.dispose();return false}return true;
  });
}

/* ================= 聞く側：惑星を歩いて、ハンマーで割る ================= */
let hero=null;
const pos=V3(),vel=V3(),fwd=V3(0,0,1),camBack=V3(0,0,1);
let walkPh=0,swingT=-1,hitDone=false,shake=0;
const keys=new Set();
let lock=false,paused=false;
const voiceCache=new Map();
let notes=[];

async function startListen(){
  mode="listen";$("title").classList.add("fade");setTimeout(()=>{if(mode!=="title")$("title").hidden=true},600);$("ver").hidden=true;
  loadPlanet(code);P.group.quaternion.identity();
  if(!hero){hero=makeHero()}
  P.group.add(hero);hero.visible=true;
  pos.copy(P.surf(P.start));vel.set(0,0,0);
  const up=pos.clone().normalize();
  camBack.copy(Math.abs(up.y)<.9?Y:V3(1,0,0)).sub(up.clone().multiplyScalar((Math.abs(up.y)<.9?Y:V3(1,0,0)).dot(up))).normalize();
  fwd.copy(camBack).negate();
  camPos.copy(pos).addScaledVector(up,12).addScaledVector(camBack,9);camUp.copy(up);
  setShadowBox(14);
  $("listenHud").hidden=false;$("act").hidden=!isTouch;
  $("prompt").innerHTML=isTouch?"クリスタルを さがして、ハンマーで わろう":"やじるしで あるく ／ <kbd>スペース</kbd> ハンマー ／ <kbd>Q</kbd><kbd>E</kbd> 見る向き";
  $("prompt").style.bottom=isTouch?"140px":"";$("prompt").hidden=false;setTimeout(()=>$("prompt").hidden=true,6000);
  try{notes=await store.listNotes(code)}catch(e){toast("声の一覧を よみこめなかった")}
  const h=getHeard(code);
  for(const nt of notes){const s=noteSpot(nt);addCrystal(s.p,s.n,hashStr(nt.id),h.has(nt.id)?{shards:true,id:nt.id}:{id:nt.id})}
  updateRemain();setBgm(.12);
  for(const n of notes){if(!voiceCache.has(n.id)&&!h.has(n.id))store.loadVoice(code,n.id).then(u=>voiceCache.set(n.id,u)).catch(()=>{})}
  if(!notes.length)setTimeout(()=>toast("まだ 声が かくされていないみたい<br><small>タイトルから「録音を おねがいする」をしてね</small>",4200),800);
}
let allDoneShown=false;
function updateRemain(){
  const h=getHeard(code);const n=notes.filter(x=>!h.has(x.id)).length;
  $("remainN").textContent=n;
  if(n===0&&notes.length&&!allDoneShown){allDoneShown=true;setTimeout(()=>toast("ぜんぶの声を 見つけた！",3200),600)}
}
addEventListener("keydown",e=>{
  if(mode!=="listen"||e.target.tagName==="INPUT")return;
  if(e.key==="Escape"){togglePause();return}
  if(e.key===" "||e.key==="Enter"){e.preventDefault();if(!e.repeat)swing();return}
  keys.add(e.key.toLowerCase());
});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("blur",()=>keys.clear());
$("act").onclick=()=>swing();
// スティック
const stick={id:null,ox:0,oy:0,dx:0,dy:0};
const stickEl=$("stick"),knob=$("knob");
function restStick(){stickEl.style.left="96px";stickEl.style.top=(innerHeight-96)+"px";knob.style.transform="translate(0,0)";stickEl.classList.remove("on")}
restStick();stickEl.hidden=!isTouch;
$("zone").addEventListener("pointerdown",e=>{stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stickEl.style.left=e.clientX+"px";stickEl.style.top=e.clientY+"px";stickEl.classList.add("on");$("zone").setPointerCapture(e.pointerId)});
$("zone").addEventListener("pointermove",e=>{if(e.pointerId!==stick.id)return;let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}stick.dx=dx/m;stick.dy=dy/m;knob.style.transform=`translate(${dx}px,${dy}px)`});
const endStick=e=>{if(e&&e.pointerId!==stick.id)return;stick.id=null;stick.dx=stick.dy=0;restStick()};
$("zone").addEventListener("pointerup",endStick);$("zone").addEventListener("pointercancel",endStick);
// 右側のドラッグで 見る向きを回す（スマホ）
let lookDrag=null;
canvas.addEventListener("pointerdown",e=>{if(mode==="listen"){lookDrag={x:e.clientX,id:e.pointerId};canvas.setPointerCapture(e.pointerId)}});
canvas.addEventListener("pointermove",e=>{if(mode==="listen"&&lookDrag&&e.pointerId===lookDrag.id){const dx=e.clientX-lookDrag.x;lookDrag.x=e.clientX;camBack.applyAxisAngle(pos.clone().normalize(),-dx*.008)}});
canvas.addEventListener("pointerup",e=>{if(lookDrag&&e.pointerId===lookDrag.id)lookDrag=null});

function togglePause(){if(lock)return;paused=!paused;$("pause").hidden=!paused;keys.clear();endStick();sfx.tap()}
$("pauseBtn").onclick=togglePause;$("resume").onclick=togglePause;
$("toTitle").onclick=()=>{paused=false;$("pause").hidden=true;sfx.tap();showTitle();openMenu(code,{name:wname})};

function swing(){
  if(mode!=="listen"||lock||paused||swingT>=0)return;
  ensureAudio();swingT=0;hitDone=false;sfx.whoosh();
}
const SW_UP=.13,SW_DOWN=.11,SW_HOLD=.14,SW_BACK=.25,REST=-.2,UPA=-1.7,DOWNA=2.05;
function hammerAngle(t){
  if(t<SW_UP)return REST+(UPA-REST)*(t/SW_UP);
  t-=SW_UP;if(t<SW_DOWN){const k=t/SW_DOWN;return UPA+(DOWNA-UPA)*k*k}
  t-=SW_DOWN;if(t<SW_HOLD)return DOWNA;
  t-=SW_HOLD;if(t<SW_BACK){const k=t/SW_BACK;return DOWNA+(REST-DOWNA)*(1-Math.pow(1-k,2))}
  return null;
}
function impact(){
  const up=pos.clone().normalize();
  const hitP=pos.clone().addScaledVector(fwd,2.2);
  shake=.25;
  // 土けむり
  dust(hitP,up);
  let best=null,bd=1e9;
  for(const e of crystalList){
    if(e.shards||e.pending)continue;
    const c=e.obj.getWorldPosition(V3());
    // 星の丸みに合わせて、地面の上での 横のきょり と 高さ を測る（木の上も 根もとから 届く）
    const hz=PR*c.clone().normalize().angleTo(hitP.clone().normalize());
    const rad=c.length()-hitP.length();
    if(hz<1.9&&rad>-2&&rad<8.5&&hz<bd){bd=hz;best=e}
  }
  if(!best){sfx.thud();return}
  breakCrystal(best);
}
function dust(p,up){
  const m=new THREE.MeshBasicMaterial({color:"#fff4dd",transparent:true,opacity:.8,depthWrite:false});
  for(let i=0;i<8;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(.18+Math.random()*.15,8,6),m.clone());s.position.copy(p).addScaledVector(up,.2);
    const t=V3(Math.random()-.5,0,Math.random()-.5);t.addScaledVector(up,-t.dot(up)).normalize().multiplyScalar(2+Math.random()*2).addScaledVector(up,1.2);
    scene.add(s);bits.push({m:s,v:t,life:.5+Math.random()*.3,spin:V3()})}
}
async function breakCrystal(e){
  lock=true;keys.clear();endStick();
  sfx.glass();shatter(e);
  const id=e.id,p=e.p,n=e.n,seed=e.seed;removeCrystal(e);addCrystal(p,n,seed,{shards:true,id});
  await new Promise(r=>setTimeout(r,900));
  sfx.find();setBgm(0);
  $("callWho").textContent="クリスタルから 声が きこえる…";$("callCnt").textContent="";
  $("call").style.opacity=0;$("call").hidden=false;requestAnimationFrame(()=>$("call").style.opacity=1);
  $("callStop").onclick=()=>{if(current)current.stop()};
  const t0=performance.now();const iv=setInterval(()=>{const s=Math.floor((performance.now()-t0)/1000);$("callTime").textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`},250);
  await new Promise(r=>setTimeout(r,700));
  let u=voiceCache.get(id);
  if(!u){try{u=await store.loadVoice(code,id);voiceCache.set(id,u)}catch(err){u=null}}
  if(u)await new Promise(r=>playRight(decodeVoice(u),r));
  else toast("声を よみこめなかった…");
  addHeard(code,id);clearInterval(iv);
  await new Promise(r=>setTimeout(r,600));
  $("call").style.opacity=0;setTimeout(()=>{$("call").hidden=true;$("callTime").textContent="0:00"},500);
  lock=false;setBgm(.12);updateRemain();
}

// 球面の上の あるき
function moveHero(dt){
  const up=pos.clone().normalize();
  camBack.addScaledVector(up,-camBack.dot(up)).normalize();
  if(keys.has("q"))camBack.applyAxisAngle(up,dt*1.8);
  if(keys.has("e"))camBack.applyAxisAngle(up,-dt*1.8);
  const camFwd=camBack.clone().negate(),camRight=V3().crossVectors(camFwd,up).normalize();
  let ix=0,iz=0;
  if(keys.has("arrowleft")||keys.has("a"))ix-=1;if(keys.has("arrowright")||keys.has("d"))ix+=1;
  if(keys.has("arrowup")||keys.has("w"))iz-=1;if(keys.has("arrowdown")||keys.has("s"))iz+=1;
  ix+=stick.dx;iz+=stick.dy;const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}
  const sp=(swingT>=0?2:6.2);
  const want=camRight.clone().multiplyScalar(ix*sp).addScaledVector(camBack,iz*sp);
  vel.lerp(want,Math.min(1,dt*12));vel.addScaledVector(up,-vel.dot(up));
  pos.addScaledVector(vel,dt);
  // 地面に合わせる＋ぶつかり
  let d=pos.clone().normalize();
  const pr=.5;
  for(const c of P.colliders){
    const ang=Math.acos(Math.min(1,d.dot(c.d))),need=(c.r+pr)/PR;
    if(ang<need&&ang>1e-5){const dir=d.clone().addScaledVector(c.d,-d.dot(c.d)).normalize();d=c.d.clone().multiplyScalar(Math.cos(need)).addScaledVector(dir,Math.sin(need))}
  }
  {const ang=Math.acos(Math.min(1,d.dot(P.pondD))),need=3.3/PR;   // 池には入らない
   if(ang<need){const dir=d.clone().addScaledVector(P.pondD,-d.dot(P.pondD)).normalize();d=P.pondD.clone().multiplyScalar(Math.cos(need)).addScaledVector(dir,Math.sin(need))}}
  pos.copy(P.surf(d));
  const nup=pos.clone().normalize();
  const spd=vel.length();
  if(spd>.4){const t=vel.clone().addScaledVector(nup,-vel.dot(nup)).normalize();fwd.lerp(t,Math.min(1,dt*12))}
  fwd.addScaledVector(nup,-fwd.dot(nup)).normalize();
  // 体の向き
  const right=V3().crossVectors(nup,fwd).normalize();
  hero.position.copy(pos);hero.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,nup,fwd));
  walkPh+=spd*dt*2.2;
  if(spd>1.5){stepT-=dt;if(stepT<0){footstep();stepT=.3}}
  const u=hero.userData,sw=Math.sin(walkPh*Math.PI)*Math.min(1,spd/4);
  u.body.position.y=Math.abs(sw)*.12;u.legs[0].position.z=sw*.18;u.legs[1].position.z=-sw*.18;u.arms[0].rotation.x=-sw*.7;
  // ハンマー
  if(swingT>=0){
    swingT+=dt;const a=hammerAngle(swingT);
    if(!hitDone&&swingT>=SW_UP+SW_DOWN){hitDone=true;impact()}
    if(a===null){swingT=-1;u.hammer.rotation.x=REST}else u.hammer.rotation.x=a;
    u.hammer.rotation.z+=(0-u.hammer.rotation.z)*Math.min(1,dt*30);
  }else{u.hammer.rotation.x=REST+Math.sin(walkPh*Math.PI)*.08;u.hammer.rotation.z+=(-1.15-u.hammer.rotation.z)*Math.min(1,dt*8)}
}
const camPos=V3(),camUp=V3(0,1,0);
function listenCamera(dt){
  const up=pos.clone().normalize();
  const want=pos.clone().addScaledVector(up,12).addScaledVector(camBack,9);
  camPos.lerp(want,Math.min(1,dt*5));camUp.lerp(up,Math.min(1,dt*5)).normalize();
  camera.position.copy(camPos);
  if(shake>0){shake=Math.max(0,shake-dt);camera.position.add(V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(shake*.8))}
  camera.up.copy(camUp);camera.lookAt(pos.clone().addScaledVector(up,1));
  hemi.position.copy(up);
  const right=V3().crossVectors(camBack.clone().negate(),up);
  sun.position.copy(pos).addScaledVector(up,30).addScaledVector(right,-12).addScaledVector(camBack,10);sun.target.position.copy(pos);
  rim.position.copy(pos).addScaledVector(camBack,-20).addScaledVector(up,5);rim.target.position.copy(pos);
  // 手前の木が 子どもを隠したら 透ける
  const seg0=camera.position,seg1=pos.clone().addScaledVector(up,1),sv=seg1.clone().sub(seg0),sl=sv.lengthSq();
  for(const t of P.trees){
    const top=t.d.clone().multiplyScalar(PR+P.H(t.d)+(t.big?6:2.8));
    const k=Math.max(0,Math.min(1,top.clone().sub(seg0).dot(sv)/sl));
    const dist=seg0.clone().addScaledVector(sv,k).distanceTo(top);
    const want=dist<(t.big?5:2.8)&&k>.2&&k<.97?.25:1;
    t.o=t.o??1;
    if(Math.abs(t.o-want)>.01){t.o+=(want-t.o)*Math.min(1,dt*8);for(const m of t.obj.userData.mats){m.opacity=t.o;m.depthWrite=t.o>.95}}
  }
}


/* ================= 録音側：星を回して、好きな場所に かくす ================= */
let pending=[];          // {pcm,p,n,cr}
let zoom=1,recQ=new THREE.Quaternion(),spinV={x:0,y:0};
const ghost=(()=>{const g=makeCrystal(0,true);g.visible=false;scene.add(g);return g})();
let ghostScreen=null;    // ポインターの画面位置
let tempCrystal=null,tempSpot=null;

async function startRecFromUrl(c){
  code=c;$("title").hidden=true;$("ver").hidden=true;$("loading").hidden=false;
  let w=null;try{w=await store.getWorld(c)}catch(e){}
  $("loading").hidden=true;
  loadPlanet(c);mode="recintro";
  $("recIntro").hidden=false;
  if(!w){$("introName").textContent="ワールドが 見つからなかった";$("introName2").textContent="";$("introGo").hidden=true;$("introErr").textContent="URLが まちがっているかも。送ってくれた人に 確認してね";$("introErr").hidden=false;return}
  wname=w.name;$("introName").textContent=`${wname} の ほし`;$("introName2").textContent=wname;
  // ほかの人が かくした場所（うすく）
  try{const ns=await store.listNotes(c);for(const nt of ns){const s=noteSpot(nt);addCrystal(s.p,s.n,hashStr(nt.id),{dim:true,id:nt.id})}}catch(e){}
}
$("introGo").onclick=()=>{ensureAudio();sfx.open();$("recIntro").hidden=true;mode="rec";$("recHud").hidden=false;setBgm(.1);refreshSave();
  setShadowBox(20);setTimeout(()=>toast("ドラッグで 星を まわして、<br>かくしたい場所を タップしてね",3200),400)};

const ray=new THREE.Raycaster();
function ndc(x,y){return new THREE.Vector2(x/innerWidth*2-1,-(y/innerHeight)*2+1)}
// 地面や木・岩など、星の表面に当たった場所と向き
function hitSurface(x,y){
  ray.setFromCamera(ndc(x,y),camera);
  const h=ray.intersectObject(P.world,true)[0];if(!h)return null;
  const radial=h.point.clone().normalize();
  let n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):radial.clone();
  if(n.dot(ray.ray.direction)>0)n.negate();
  n.lerp(radial,.35).normalize();
  return{point:h.point,n};
}
function hitPending(x,y){
  ray.setFromCamera(ndc(x,y),camera);
  const objs=crystalList.filter(e=>e.pending).map(e=>e.obj);
  const h=ray.intersectObjects(objs,true)[0];if(!h)return null;
  return crystalList.find(e=>{let o=h.object;while(o){if(o===e.obj)return true;o=o.parent}return false});
}
const toLocal=(pt,n)=>{const inv=P.group.quaternion.clone().invert();return{p:P.group.worldToLocal(pt.clone()),n:n.clone().applyQuaternion(inv)}};

const ptrs=new Map();let moved=0,pinch0=0,zoom0=1,lastMove=null;
canvas.addEventListener("pointerdown",e=>{
  if(mode!=="rec")return;canvas.setPointerCapture(e.pointerId);
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1){moved=0;spinV.x=spinV.y=0;lastMove=performance.now()}
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch0=Math.hypot(a.x-b.x,a.y-b.y);zoom0=zoom;moved=99}
  if(isTouch)ghostScreen={x:e.clientX,y:e.clientY};
});
canvas.addEventListener("pointermove",e=>{
  if(mode!=="rec")return;
  if(!ptrs.has(e.pointerId)){ghostScreen={x:e.clientX,y:e.clientY};return}
  const p=ptrs.get(e.pointerId);const dx=e.clientX-p.x,dy=e.clientY-p.y;moved+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];zoom=THREE.MathUtils.clamp(zoom0*pinch0/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),.45,1.4);return}
  if(moved>6){
    const k=.0055*zoom;rotatePlanet(dx*k,dy*k);
    const now=performance.now(),dtm=Math.max(8,now-lastMove)/1000;lastMove=now;spinV.x=dx*k/dtm;spinV.y=dy*k/dtm;
  }
  if(isTouch)ghostScreen={x:e.clientX,y:e.clientY};
});
const ptrUp=e=>{
  if(mode!=="rec"||!ptrs.has(e.pointerId))return;
  const single=ptrs.size===1;ptrs.delete(e.pointerId);
  if(single&&moved<8){spinV.x=spinV.y=0;tapAt(e.clientX,e.clientY)}
  if(performance.now()-lastMove>80){spinV.x=spinV.y=0}
};
canvas.addEventListener("pointerup",ptrUp);canvas.addEventListener("pointercancel",ptrUp);
canvas.addEventListener("pointerleave",()=>{if(!isTouch&&mode==="rec")ghostScreen=null});
canvas.addEventListener("wheel",e=>{if(mode!=="rec")return;e.preventDefault();zoom=THREE.MathUtils.clamp(zoom*Math.exp(e.deltaY*.001),.45,1.4)},{passive:false});
$("zIn").onclick=()=>zoom=Math.max(.45,zoom/1.2);$("zOut").onclick=()=>zoom=Math.min(1.4,zoom*1.2);
function rotatePlanet(ax,ay){
  const qy=new THREE.Quaternion().setFromAxisAngle(Y,ax),qx=new THREE.Quaternion().setFromAxisAngle(V3(1,0,0),ay);
  P.group.quaternion.premultiply(qy).premultiply(qx);
}
function tapAt(x,y){
  const pc=hitPending(x,y);
  if(pc){openDel(pc);return}
  const h=hitSurface(x,y);if(!h)return;
  const s=toLocal(h.point,h.n);
  tempSpot=s;tempCrystal=addCrystal(s.p,s.n,pending.length+crystalList.length,{pending:true,temp:true});
  openRec();
}
function updateGhost(){
  if(mode!=="rec"||!ghostScreen||!$("rec").hidden){ghost.visible=false;return}
  const h=hitSurface(ghostScreen.x,ghostScreen.y);
  if(!h){ghost.visible=false;return}
  ghost.visible=true;ghost.position.copy(h.point);ghost.quaternion.setFromUnitVectors(Y,h.n);
  ghost.children[0].rotation.y=time;
}
function refreshSave(){$("saveBtn").disabled=!pending.length;$("saveBtn").textContent=pending.length?`終了して保存（${pending.length}）`:"終了して保存"}
// クリスタルを けす
let delTarget=null;
function openDel(e){delTarget=e;sfx.tap();$("del").hidden=false}
$("delYes").onclick=()=>{if(delTarget){removeCrystal(delTarget);pending=pending.filter(p=>p.cr!==delTarget);refreshSave();sfx.none()}delTarget=null;$("del").hidden=true};
$("delNo").onclick=()=>{delTarget=null;$("del").hidden=true;sfx.tap()};

// ヒント（{n}=プレイヤーの名前）
const HINTS=[
  "{n}に 感謝してること、言っちゃおう","{n}に 怒ってること、ぶっちゃけて","もしもし{n}？ オレだよオレ！","{n}の 実はすごいと思ってるところ",
  "{n}、あのときは ごめん…","{n}に ちょっと嫉妬してること","{n}、これ 全部 食べて！","{n}を お守りします。ナイトとして","{n}の 心臓に なったつもりで 話しかけて",
  "{n}が 悲しんでたら 笑わせる一言","平然としてる{n}を 泣かせる一言","思いっきり 泣き喚いて {n}を こまらせて","{n}の 名前を 大声で さけんで",
  "やさしく {n}を はげまして","さよならの前に {n}に 言いたいこと","{n}と 意見が ちがうと思うところ","こまった声で {n}に 助けを もとめて",
  "{n}のこと、ほんとは どう思ってる？","最強の力を 手に入れた！ {n}に 一言","草に なっちゃった。{n}に 話しかけて","一回だけ {n}に ガチギレして",
  "キチゲ 解放！","カッコつけて {n}に 決めゼリフ","{n}との 昔の思い出を ひとつ","最近の 近況報告","ドッキリ！ {n}を おどろかせて",
  "{n}を 育てるつもりで 声かけて","{n}と あいつを 仲直りさせて","{n}と 共通の話題で 笑わせて","使い捨ての 爆弾です。3、2、1…",
  "隙あらば {n}を 叩く音","{n}の 頭を なでる（なでる音でもOK）","元気出せ！ {n}を 最強にする 応援","この場所に 住んでる 生きものに なりきって",
  "クリスタルに とじこめられた！ {n}、たすけて","ハンマーで わられた！ {n}に ひとこと","{n}の 未来に 言っておきたいこと","{n}の モノマネ","{n}に 内心 思ってることを さらっと",
  "{n}に ありがとう を 3回 ちがう言い方で","ここで {n}を 待ってた人 として 話して",
];
let hintUsed=new Set();
function nextHint(){
  if(hintUsed.size>=HINTS.length)hintUsed.clear();
  let i;do{i=Math.floor(Math.random()*HINTS.length)}while(hintUsed.has(i));hintUsed.add(i);
  $("hintTx").textContent=HINTS[i].replaceAll("{n}",wname);
}
$("hintNext").onclick=()=>{sfx.tap();nextHint()};

let recorder=null,chunks=[],recT0=0,recTimer=0,recBuffer=null;
function setRecState(s){$("recStart").hidden=s!=="idle";$("recStop").hidden=s!=="rec";$("recDone").hidden=s!=="done";$("meter").hidden=s!=="rec"}
function openRec(){
  ensureAudio();sfx.open();
  $("recItem").textContent="ここに 声を かくす";$("recPend").innerHTML="";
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
  if(!recBuffer||!tempCrystal)return;
  tempCrystal.temp=false;
  pending.push({pcm:encodeVoice(recBuffer),p:[tempSpot.p.x,tempSpot.p.y,tempSpot.p.z],n:[tempSpot.n.x,tempSpot.n.y,tempSpot.n.z],cr:tempCrystal});
  tempCrystal=null;sfx.save();closeRec();refreshSave();
  toast("ここに 声を かくした！<br><small>クリスタルを タップすると けせるよ</small>");
};
function closeRec(){
  if(previewSrc)try{previewSrc.stop()}catch(e){}
  if(recorder&&recorder.state==="recording"){recorder.onstop=null;recorder.stop();clearInterval(recTimer)}
  releaseMic();$("rec").hidden=true;setBgm(.1);
  if(tempCrystal){removeCrystal(tempCrystal);tempCrystal=null}
}
$("recClose").onclick=()=>{sfx.tap();closeRec()};
$("saveBtn").onclick=async()=>{
  if(!pending.length)return;
  $("loading").hidden=false;$("loading").textContent="保存しています…";
  try{await store.saveVoices(code,pending,(d,n)=>$("loading").textContent=`保存しています… ${d}/${n}`);
    // 保存したものは うすい表示に
    for(const v of pending){const e=v.cr;removeCrystal(e);addCrystal(e.p,e.n,e.seed,{dim:true,id:v.id})}
    pending=[];refreshSave();$("loading").hidden=true;sfx.save();$("savedName").textContent=wname;$("saved").hidden=false}
  catch(e){console.error(e);$("loading").hidden=true;toast("保存できなかった…<br><small>"+(e.message||e)+"</small>",4500)}
};
$("savedMore").onclick=()=>{$("saved").hidden=true;sfx.tap()};
addEventListener("beforeunload",e=>{if(pending.length){e.preventDefault();e.returnValue=""}});

/* ================= ループ ================= */
let last=performance.now(),time=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
  if(mode==="title"||mode==="recintro"){
    P.group.rotation.y+=dt*.08;
    const d=fitDist(PR+5)*(mode==="title"?1.15:1);
    camera.up.set(0,1,0);camera.position.set(0,d*.18,d);camera.lookAt(0,mode==="title"?-2:0,0);
    orbitLights();
  }else if(mode==="rec"){
    if(!ptrs.size&&(Math.abs(spinV.x)+Math.abs(spinV.y))>.001){rotatePlanet(spinV.x*dt,spinV.y*dt);spinV.x*=Math.exp(-3*dt);spinV.y*=Math.exp(-3*dt)}
    const d=fitDist(PR+5)*zoom;
    camera.up.set(0,1,0);camera.position.set(0,0,d);camera.lookAt(0,0,0);
    orbitLights();updateGhost();
  }else if(mode==="listen"&&hero){
    if(!lock&&!paused)moveHero(dt);
    listenCamera(dt);
  }
  animCrystals(dt);animBits(dt);
  if(playAnalyser){const a=new Uint8Array(playAnalyser.fftSize);playAnalyser.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);$("glow").style.opacity=Math.min(1,Math.sqrt(s/a.length)/30)}
  else $("glow").style.opacity=0;
  if(micAnalyser&&!$("rec").hidden){const a=new Uint8Array(micAnalyser.fftSize);micAnalyser.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);$("meterFill").style.width=Math.min(100,Math.sqrt(s/a.length)*3)+"%"}
  renderer.render(scene,camera);
}
function orbitLights(){
  hemi.position.set(0,1,0);
  sun.position.set(-18,26,34);sun.target.position.set(0,0,0);
  rim.position.set(20,-6,-30);rim.target.position.set(0,0,0);
}

/* ================= はじまり ================= */
const qs=new URLSearchParams(location.search);
const recCode=(qs.get("w")||"").toUpperCase();
setShadowBox(20);
if(recCode){startRecFromUrl(recCode)}else{showTitle()}
if(!db)setTimeout(()=>toast("Firebaseの設定がないので、<br>この端末の中だけに 保存します（ためし用）",3500),700);
requestAnimationFrame(loop);
window.__tb={camera,get fwd(){return fwd},get P(){return P},get notes(){return notes},get pending(){return pending},get pos(){return pos},get crystals(){return crystalList},store,swing,tapAt,get mode(){return mode}};
