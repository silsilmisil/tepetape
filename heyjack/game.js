import {ROOMS,ROOM_ORDER,TW,TH,TS,KIND_LABEL,ENEMIES,SHOP,HINTS,CATS,catOf,RADIO_HINTS,STAGE_START} from "./data.js?v=0.2.0";
import {P,drawRoomBG,drawObj,drawNPC,drawEnemy,drawPlayer,drawWave,drawSparkle,drawHammer,tileAt,solidTile} from "./art.js?v=0.2.0";

const VER="v0.2.0";
const $=id=>document.getElementById(id);
const isTouch=("ontouchstart" in window)||navigator.maxTouchPoints>0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pick=a=>a[Math.floor(Math.random()*a.length)];
$("ver").textContent="Heyjack "+VER;
let toastT=0;
function toast(m,ms=2600){const e=$("toast");e.innerHTML=m;e.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove("on"),ms)}
async function copy(t,done){try{await navigator.clipboard.writeText(t);done()}catch(e){const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");done()}catch(e2){}a.remove()}}

/* ================= 保存先（Firebase。なければこの端末） ================= */
let db=null;
try{const c=window.FIREBASE_CONFIG;if(window.firebase&&c&&c.apiKey&&!/ここに/.test(c.apiKey)&&c.projectId){firebase.initializeApp(c);db=firebase.firestore()}}catch(e){db=null}
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode=(n=6)=>{const a=new Uint32Array(n);crypto.getRandomValues(a);let s="";for(const v of a)s+=ALPH[v%ALPH.length];return s};
const u8ToB64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const b64ToU8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const COL="heyjack";
const TS_NOW=()=>firebase.firestore.FieldValue.serverTimestamp();
const fbStore={
  async createWorld(name){const col=db.collection(COL);let c=newCode();for(let i=0;i<5;i++){const s=await col.doc(c).get();if(!s.exists)break;c=newCode()}
    await col.doc(c).set({name,room:"hub",createdAt:TS_NOW(),at:TS_NOW()});return c},
  async getWorld(c){const s=await db.collection(COL).doc(c).get();if(!s.exists)return null;const d=s.data();return{name:d.name,room:d.room,at:d.at&&d.at.toMillis?d.at.toMillis():null}},
  async setProgress(c,room){await db.collection(COL).doc(c).update({room,at:TS_NOW()})},
  async listNotes(c){const q=await db.collection(COL).doc(c).collection("notes").get();return q.docs.map(d=>{const x=d.data();return{id:d.id,slot:x.slot,t:x.createdAt&&x.createdAt.toMillis?x.createdAt.toMillis():0}})},
  async loadVoice(c,id){const s=await db.collection(COL).doc(c).collection("voices").doc(id).get();return s.data().pcm.toUint8Array()},
  async saveVoices(c,list,prog){const w=db.collection(COL).doc(c);
    for(let i=0;i<list.length;i+=4){const b=db.batch();
      for(const v of list.slice(i,i+4)){const ref=w.collection("voices").doc();b.set(ref,{pcm:firebase.firestore.Blob.fromUint8Array(v.pcm)});b.set(w.collection("notes").doc(ref.id),{slot:v.slot,createdAt:TS_NOW()})}
      await b.commit();prog&&prog(Math.min(list.length,i+4),list.length)}},
  async sellReplies(c,list){const w=db.collection(COL).doc(c);const ids=[];
    for(let i=0;i<list.length;i+=4){const b=db.batch();for(const r of list.slice(i,i+4)){const ref=w.collection("replies").doc();ids.push(ref.id);b.set(ref,{pcm:firebase.firestore.Blob.fromUint8Array(r.pcm),to:r.to,slot:r.slot,createdAt:TS_NOW()})}await b.commit()}
    const bref=w.collection("batches").doc();await bref.set({ids,createdAt:TS_NOW()});return bref.id},
  async getBatch(c,bid){const s=await db.collection(COL).doc(c).collection("batches").doc(bid).get();return s.exists?s.data():null},
  async loadReply(c,id){const s=await db.collection(COL).doc(c).collection("replies").doc(id).get();const d=s.data();return{pcm:d.pcm.toUint8Array(),to:d.to,slot:d.slot}},
};
const LS="heyjack_local_v1";
const lg=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}};
const ls=o=>{try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){throw new Error("この端末の 保存容量が いっぱい")}};
const localStore={
  async createWorld(name){const o=lg();let c=newCode();while(o[c])c=newCode();o[c]={name,room:"hub",at:Date.now(),notes:[],replies:{},batches:{}};ls(o);return c},
  async getWorld(c){const w=lg()[c];return w?{name:w.name,room:w.room,at:w.at}:null},
  async setProgress(c,room){const o=lg();if(o[c]){o[c].room=room;o[c].at=Date.now();ls(o)}},
  async listNotes(c){const w=lg()[c];return w?w.notes.map(n=>({id:n.id,slot:n.slot,t:n.t})):[]},
  async loadVoice(c,id){return b64ToU8(lg()[c].notes.find(n=>n.id===id).pcm)},
  async saveVoices(c,list,prog){const o=lg();for(const v of list)o[c].notes.push({id:newCode(10),slot:v.slot,t:Date.now(),pcm:u8ToB64(v.pcm)});ls(o);prog&&prog(list.length,list.length)},
  async sellReplies(c,list){const o=lg();const ids=[];for(const r of list){const id=newCode(10);ids.push(id);o[c].replies[id]={pcm:u8ToB64(r.pcm),to:r.to,slot:r.slot}}const b=newCode(8);o[c].batches[b]={ids};ls(o);return b},
  async getBatch(c,bid){const w=lg()[c];return w&&w.batches[bid]||null},
  async loadReply(c,id){const r=lg()[c].replies[id];return{pcm:b64ToU8(r.pcm),to:r.to,slot:r.slot}},
};
const store=db?fbStore:localStore;

/* ================= へんじの保管（この端末の IndexedDB） ================= */
const idb=(()=>{let dbp=null;const open=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open("heyjack",1);r.onupgradeneeded=()=>r.result.createObjectStore("replies",{keyPath:"id"});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(mode,fn)=>{const d=await open();return new Promise((res,rej)=>{const t=d.transaction("replies",mode);const s=t.objectStore("replies");const out=fn(s);t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out);t.onerror=()=>rej(t.error)})};
  return{put:r=>tx("readwrite",s=>s.put(r)),all:()=>tx("readonly",s=>s.getAll()),del:id=>tx("readwrite",s=>s.delete(id))}})();

/* ================= 音 ================= */
const SR=16000,MAXSEC=30;
const MU=new Float32Array(256);for(let b=0;b<256;b++){const y=b/127.5-1;MU[b]=Math.sign(y)*(Math.pow(256,Math.abs(y))-1)/255}
let actx=null,playAn=null,micAn=null,micStream=null;
function setSession(t){try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}}
function ensureAudio(){if(!actx){setSession("playback");actx=new(window.AudioContext||window.webkitAudioContext)();const b=actx.createBuffer(1,1,22050),s=actx.createBufferSource();s.buffer=b;s.connect(actx.destination);s.start(0)}if(actx.state!=="running")actx.resume()}
function encodeVoice(buf){
  const ch=buf.numberOfChannels,n=buf.length,src=new Float32Array(n);
  for(let c=0;c<ch;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)src[i]+=d[i]/ch}
  const ratio=buf.sampleRate/SR,m=Math.min(Math.floor(n/ratio),SR*(MAXSEC+1)),f=new Float32Array(m);
  for(let i=0;i<m;i++){const a=Math.floor(i*ratio),b=Math.min(n,Math.floor((i+1)*ratio));let s=0;for(let k=a;k<b;k++)s+=src[k];f[i]=s/Math.max(1,b-a)}
  let pk=0;for(let i=0;i<m;i++)pk=Math.max(pk,Math.abs(f[i]));const g=pk>0?Math.min(5,.9/pk):1,u=new Uint8Array(m);
  for(let i=0;i<m;i++){const x=Math.max(-1,Math.min(1,f[i]*g));const y=Math.sign(x)*Math.log(1+255*Math.abs(x))/Math.log(256);u[i]=Math.max(0,Math.min(255,Math.round((y+1)*127.5)))}
  return u;
}
function decodeVoice(u){const r=actx.sampleRate/SR,n=Math.max(1,Math.floor(u.length*r)),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0),L=u.length-1;
  for(let i=0;i<n;i++){const x=i/r,a=Math.floor(x),t=x-a;d[i]=MU[u[a]]*(1-t)+MU[u[Math.min(L,a+1)]]*t}return b}
let curSrc=null;
function playBuf(buf){return new Promise(res=>{if(curSrc)try{curSrc.stop()}catch(e){}
  const s=actx.createBufferSource();s.buffer=buf;const g=actx.createGain();g.gain.value=1.3;playAn=actx.createAnalyser();playAn.fftSize=512;
  s.connect(g);g.connect(actx.destination);g.connect(playAn);s.onended=()=>{playAn=null;curSrc=null;res()};s.start();curSrc=s})}
function tone(fs,dur=.1,type="square",vol=.05,gap=.06){if(!actx)return;let t=actx.currentTime+.01;
  for(const f of fs){const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.02);t+=gap}}
function noise(dur,f,vol,type="bandpass"){if(!actx)return;const n=Math.floor(actx.sampleRate*dur),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=actx.createBufferSource();s.buffer=b;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=actx.createGain();g.gain.value=vol;s.connect(fl);fl.connect(g);g.connect(actx.destination);s.start()}
const sfx={blip:()=>tone([620+Math.random()*60],.035,"square",.025),sel:()=>tone([880],.05,"square",.04),ok:()=>tone([660,990],.08,"square",.05),
  no:()=>tone([200,150],.1,"square",.05),coin:()=>tone([988,1319],.09,"square",.05,.07),hit:()=>{noise(.15,300,.5,"lowpass");tone([120],.12,"triangle",.2)},
  crash:()=>{noise(.35,2500,.4,"highpass");tone([1500,2000,1200],.12,"square",.03,.04)},voice:()=>tone([523,784,1047],.18,"triangle",.07,.08),
  push:()=>noise(.12,500,.3),open:()=>tone([392,523,659,784],.12,"square",.05,.08),step:()=>noise(.04,900,.12)};

/* ================= 録音画面（友達の録音・へんじ 共通） ================= */
let recorder=null,chunks=[],recT0=0,recTimer=0,recBuf=null,recResolve=null,recOpts=null,hintList=[],hintUsed=new Set();
function setRecState(s){$("recStart").hidden=s!=="idle";$("recStop").hidden=s!=="rec";$("recDone").hidden=s!=="done";$("meter").hidden=s!=="rec"}
function nextHint(){if(!hintList.length){$("hintBox").hidden=true;return}$("hintBox").hidden=false;if(hintUsed.size>=hintList.length)hintUsed.clear();let i;do{i=Math.floor(Math.random()*hintList.length)}while(hintUsed.has(i)&&hintList.length>1);hintUsed.add(i);$("hintTx").textContent=hintList[i]}
$("hintNext").onclick=()=>{sfx.sel();nextHint()};
function recordModal(o){
  ensureAudio();recOpts=o;
  $("recTitle").textContent=o.title;$("recSub").textContent=o.sub||"";
  $("recTime").textContent=`0.0 / ${MAXSEC} びょう`;$("meterFill").style.width="0";$("micErr").hidden=true;recBuf=null;setRecState("idle");
  $("recOk").textContent=o.okLabel||"これで OK";$("recCloseRow").hidden=!!o.required;
  hintList=o.hints||[];hintUsed.clear();nextHint();
  $("rec").hidden=false;
  return new Promise(r=>recResolve=r);
}
function releaseMic(){if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}micAn=null;setSession("playback");if(actx&&actx.state!=="running")actx.resume()}
$("recStart").onclick=async()=>{
  ensureAudio();
  try{setSession("play-and-record");micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(actx.state!=="running")await actx.resume();const s=actx.createMediaStreamSource(micStream);micAn=actx.createAnalyser();micAn.fftSize=512;s.connect(micAn)}
  catch(e){releaseMic();$("micErr").hidden=false;return}
  chunks=[];try{recorder=new MediaRecorder(micStream)}catch(e){releaseMic();$("micErr").hidden=false;return}
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  recorder.onstop=async()=>{clearInterval(recTimer);releaseMic();
    try{const ab=await new Blob(chunks,{type:recorder.mimeType||"audio/mp4"}).arrayBuffer();recBuf=await new Promise((res,rej)=>actx.decodeAudioData(ab,res,rej));
      if(recBuf.duration<(recOpts.minSec||.5)){toast("もう少し 長く しゃべってね");recBuf=null;setRecState("idle");return}setRecState("done")}
    catch(e){toast("録音を よみこめなかった。もう一度 ためしてね");setRecState("idle")}};
  recorder.start(250);recT0=performance.now();setRecState("rec");
  recTimer=setInterval(()=>{const s=(performance.now()-recT0)/1000;$("recTime").textContent=`${s.toFixed(1)} / ${MAXSEC} びょう`;if(s>=MAXSEC&&recorder.state==="recording")recorder.stop()},100);
};
$("recStop").onclick=()=>{if(recorder&&recorder.state==="recording")recorder.stop()};
$("recPlay").onclick=()=>{if(recBuf)playBuf(recBuf)};
$("recRetry").onclick=()=>{recBuf=null;$("recTime").textContent=`0.0 / ${MAXSEC} びょう`;setRecState("idle")};
function endRec(v){if(curSrc)try{curSrc.stop()}catch(e){}if(recorder&&recorder.state==="recording"){recorder.onstop=null;recorder.stop();clearInterval(recTimer)}releaseMic();$("rec").hidden=true;const r=recResolve;recResolve=null;r&&r(v)}
$("recOk").onclick=()=>{if(!recBuf)return;sfx.ok();endRec(encodeVoice(recBuf))};
$("recClose").onclick=()=>{sfx.sel();endRec(null)};

/* ================= 画面 ================= */
const cv=$("game"),g=cv.getContext("2d");
const W=TW*TS,H=TH*TS;
function fit(){
  const vw=innerWidth,vh=innerHeight-(isTouch?0:0);
  let s=Math.max(1,Math.floor(Math.min(vw/W,vh/H)));if(Math.min(vw/W,vh/H)<1.5)s=Math.min(vw/W,vh/H);
  cv.style.width=W*s+"px";cv.style.height=H*s+"px";
}
addEventListener("resize",fit);fit();

/* ================= せかいの状態 ================= */
const SAVE_KEY="heyjack_save_v1";
let save=null,mode="title",code=null;
function blankSave(c,name){return fixSave({code:c,name,room:"hub",x:160,y:128,dir:"down",coins:0,items:{},flags:{},heard:[]})}
function fixSave(s){s.items=Object.assign({knife:0,radio:true,ufo:0,hammer:false,key:false},s.items||{});s.items.radio=true;
  s.flags=Object.assign({gateOpen:false,doorOpen:false,crackBroken:false,chestOpen:false,bossDown:false,bigOpen:false,lockOpen:false,gotKey:false,defeated:{},broken:{},gave:{},crates:{},popped:{}},s.flags||{});
  s.heard=s.heard||[];return s}
function persist(){if(save)localStorage.setItem(SAVE_KEY,JSON.stringify(save))}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s?fixSave(s):null}catch(e){return null}}

let notes=[],bySlot={};
function indexNotes(){bySlot={};for(const n of notes.sort((a,b)=>a.t-b.t))(bySlot[n.slot]||(bySlot[n.slot]=[])).push(n)}
const slotOf=(room,o,i)=>o.id==="__radio"?(i===0?`tr:${room}:0`:"tr:battle:0"):`${room}:${o.id}:${i}`;
const radioObj=room=>({def:{id:"__radio",type:"radio",name:"トランシーバー",fns:[{k:"enter",t:null},{k:"radio",t:null}],hint:RADIO_HINTS[room]||[]},x:0,y:0,w:1,h:1,st:{}});
const objVoiced=(room,o)=>o.fns.some((f,i)=>bySlot[slotOf(room,o,i)]);
const objUnheard=(room,o)=>o.fns.some((f,i)=>(bySlot[slotOf(room,o,i)]||[]).some(n=>!save.heard.includes(n.id)));

// 部屋の中のものの いまの状態
const ESSENTIAL=new Set(["caller","buyer","counter","keydoor","chest","bigdoor","gate","switch","crate","lever","fountain","boss","lockdoor","bookshelf"]);
function rt(room,o,F){
  const k=room+":"+o.id;F=F||{};
  let x=o.x,y=o.y,hidden=false,st={};
  if(o.type==="crate"&&F.crates&&F.crates[k]){[x,y]=F.crates[k]}
  if(o.type==="gate")st.open=!!F.gateOpen;
  if(o.type==="keydoor")st.open=!!F.doorOpen;
  if(o.type==="crackrock")st.broken=!!F.crackBroken;
  if(o.type==="chest")st.open=!!F.chestOpen;
  if(o.type==="bigdoor")st.open=!!F.bigOpen;
  if((o.type==="enemy"||o.type==="boss")&&F.defeated&&F.defeated[k])hidden=true;
  if(F.broken&&F.broken[k])hidden=true;
  if(o.type==="switch"&&F._on)st.on=F._on[k];
  if(o.type==="lockdoor")st.open=!!F.lockOpen;
  if(o.type==="popghost")st.shown=!!(F._rec||(F.popped&&F.popped[k]));
  if(o.type==="bookshelf"&&o.key)st.taken=!!F.gotKey;
  const solid=!hidden&&!o.floor&&o.type!=="tuft"&&o.type!=="graffiti"&&!(o.type==="gate"&&st.open)&&!(o.type==="keydoor"&&st.open)&&!(o.type==="crackrock"&&st.broken)&&!(o.type==="bigdoor"&&st.open)&&!(o.type==="lockdoor"&&st.open)&&o.type!=="popghost";
  return{def:o,x,y,w:o.w||1,h:o.h||1,hidden,st,solid,key:k};
}
function roomObjs(room,F){
  const R=ROOMS[room];const list=R.objs.map(o=>rt(room,o,F));
  // スイッチの上に 木ばこ
  const crates=list.filter(o=>o.def.type==="crate");F._on=F._on||{};
  for(const s of list.filter(o=>o.def.type==="switch")){s.st.on=crates.some(c=>c.x===s.x&&c.y===s.y);F._on[s.key]=s.st.on}
  return list;
}
// 当たり判定用の四角（キャラは 足もとだけ）
const SMALL=new Set(["candle","popghost","npc","enemy","tuft","rock","pot","table","sign","barrel","mushroom","statue","tablet","lamp","stump","plant","menuboard","lever","carvedtree"]);
function objRect(o){const x=o.x*TS,y=o.y*TS,w=o.w*TS,h=o.h*TS;if(SMALL.has(o.def.type))return[x+2,y+6,w-4,h-6];return[x,y,w,h]}
const hit=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];

/* ================= 描画 ================= */
const bgCache={};
function bg(room){return bgCache[room]||(bgCache[room]=drawRoomBG(room))}
let sparks=[];
function drawRoom(ctx,room,objs,t,opt={}){
  ctx.drawImage(bg(room),0,0);
  // 床もの → それ以外を 足もとの高さ順に
  const floor=objs.filter(o=>!o.hidden&&(o.def.floor||o.def.type==="graffiti"));
  for(const o of floor)drawOne(ctx,o,t);
  const rest=objs.filter(o=>!o.hidden&&!(o.def.floor||o.def.type==="graffiti"));
  const items=rest.map(o=>({y:(o.y+o.h)*TS,f:()=>drawOne(ctx,o,t)}));
  if(opt.player)items.push({y:opt.player.y+.5,f:opt.player.f});
  items.sort((a,b)=>a.y-b.y).forEach(i=>i.f());
}
function drawOne(ctx,o,t){
  const d=o.def,cx=o.x*TS+o.w*TS/2,by=(o.y+o.h)*TS-1;
  if(d.type==="npc")drawNPC(ctx,cx,by,d.sprite,t,o.face||"down");
  else if(d.type==="enemy"||d.type==="boss")drawEnemy(ctx,cx,by,d.sprite,t);
  else drawObj(ctx,{...d,x:o.x,y:o.y},t,o.st);
}

/* ================= くらやみ（おばけやしき） ================= */
const darkCv=document.createElement("canvas");darkCv.width=TW*TS;darkCv.height=TH*TS;const dctx=darkCv.getContext("2d");
function hole(x,y,r){const gr=dctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(0,0,0,1)");gr.addColorStop(.55,"rgba(0,0,0,.85)");gr.addColorStop(1,"rgba(0,0,0,0)");dctx.fillStyle=gr;dctx.beginPath();dctx.arc(x,y,r,0,7);dctx.fill()}
function drawDark(ctx,px,py,list,t,alpha){
  dctx.globalCompositeOperation="source-over";dctx.clearRect(0,0,darkCv.width,darkCv.height);
  dctx.fillStyle=`rgba(3,6,8,${alpha})`;dctx.fillRect(0,0,darkCv.width,darkCv.height);
  dctx.globalCompositeOperation="destination-out";
  if(px!=null)hole(px,py,46+Math.sin(t*3)*2);
  for(const o of list){if(o.hidden)continue;const cx=o.x*TS+o.w*TS/2,cy=(o.y+o.h)*TS-10;
    if(o.def.type==="candle")hole(cx,cy,22+Math.sin(t*9+o.x)*2);
    if(o.def.type==="popghost"&&o.st.shown)hole(cx,cy,14)}
  ctx.drawImage(darkCv,0,0);
}

/* ================= 入力 ================= */
const keys=new Set();let pressed=new Set();
addEventListener("keydown",e=>{if(e.target.tagName==="INPUT")return;const k=e.key.toLowerCase();
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();
  if(!keys.has(k))pressed.add(k);keys.add(k)});
addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
addEventListener("blur",()=>keys.clear());
document.querySelectorAll("#pad button,#ab button").forEach(b=>{const k=b.dataset.k;
  b.addEventListener("pointerdown",e=>{e.preventDefault();ensureAudio();if(!keys.has(k))pressed.add(k);keys.add(k)});
  const up=()=>keys.delete(k);b.addEventListener("pointerup",up);b.addEventListener("pointercancel",up);b.addEventListener("pointerleave",up)});
const isOK=k=>k==="z"||k==="enter"||k===" ";
function takePress(fn){for(const k of pressed){if(fn(k)){pressed.delete(k);return k}}return null}
// クリック・タップでも「すすむ」
let clickWait=null;
for(const el of[$("box"),$("bBox")])el.addEventListener("pointerdown",()=>{if(clickWait){const f=clickWait;clickWait=null;f()}});

/* ================= ことば（下の箱） ================= */
let busy=false;     // 会話中などで 歩けない
function portrait(o){
  const c=$("boxPort"),x=c.getContext("2d");x.clearRect(0,0,32,32);if(!o){c.hidden=true;return}c.hidden=false;
  drawPortrait(x,o,0);
}
function drawPortrait(x,o,t){
  const d=o.def||o,w=(o.w||d.w||1),h=(o.h||d.h||1),s=Math.min(1,30/(w*TS),30/(h*TS));
  x.save();x.scale(s,s);const ox=(32/s-w*TS)/2,oy=(32/s-h*TS)/2+1;
  const o2={def:d,x:ox/TS,y:oy/TS,w,h,st:o.st||{}};
  if(d.type==="npc")drawNPC(x,ox+w*TS/2,oy+h*TS-1,d.sprite,t);else if(d.type==="enemy"||d.type==="boss")drawEnemy(x,ox+w*TS/2,oy+h*TS-1,d.sprite,t);else drawObj(x,{...d,x:ox/TS,y:oy/TS},t,o.st||{});
  x.restore();
}
async function typeInto(el,text){
  el.textContent="";const arr=[...text];let skip=false;const onSkip=()=>{skip=true};
  clickWait=onSkip;
  for(let i=0;i<arr.length;i++){
    if(skip||takePress(isOK)){el.textContent=text;break}
    el.textContent+=arr[i];if(i%2===0&&arr[i]!==" "&&arr[i]!=="　")sfx.blip();await sleep(32);
  }
  clickWait=null;
}
function waitOK(){return new Promise(r=>{pressed.clear();const iv=setInterval(()=>{if(takePress(isOK)){clearInterval(iv);clickWait=null;r()}},30);clickWait=()=>{clearInterval(iv);r()}})}
async function say(text,o,name){
  $("box").hidden=false;$("boxName").textContent=name||(o&&(o.def||o).name)||"";portrait(o);$("boxNext").hidden=true;
  await typeInto($("boxText"),text);$("boxNext").hidden=false;await waitOK();sfx.sel();
}
function closeBox(){$("box").hidden=true}
function choose(opts){
  return new Promise(r=>{const el=$("choice");el.innerHTML="";let sel=0;
    const btns=opts.map((t,i)=>{const b=document.createElement("button");b.textContent=t;b.onclick=()=>done(i);el.appendChild(b);return b});
    const upd=()=>btns.forEach((b,i)=>b.classList.toggle("sel",i===sel));upd();el.hidden=false;pressed.clear();
    const iv=setInterval(()=>{const k=takePress(k=>["arrowup","arrowdown","w","s"].includes(k)||isOK(k)||k==="x"||k==="escape");
      if(!k)return;if(k==="arrowup"||k==="w"){sel=(sel+opts.length-1)%opts.length;sfx.sel();upd()}else if(k==="arrowdown"||k==="s"){sel=(sel+1)%opts.length;sfx.sel();upd()}
      else if(isOK(k))done(sel);else done(opts.length-1)},30);
    function done(i){clearInterval(iv);el.hidden=true;sfx.ok();r(i)}
  });
}

/* ================= 声を聞く・へんじ ================= */
const voiceCache=new Map();
async function getVoice(id){if(voiceCache.has(id))return voiceCache.get(id);const u=await store.loadVoice(code,id);voiceCache.set(id,u);return u}
const REPLY_HINTS=["思ったことを そのまま","「ありがとう」でも「なにそれ」でも","ちょっと やりかえす","いまの 気もちを ひとこと","相手の 名前を 呼んでから"];
let waveIv=0;
async function playNote(n,o){
  ensureAudio();sfx.voice();
  $("box").hidden=false;$("boxName").textContent=(o.def||o).name;portrait(o);$("boxNext").hidden=true;
  $("boxText").innerHTML='（声が きこえる……）<span class="wave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>';
  const bars=[...$("boxText").querySelectorAll(".wave i")];
  clearInterval(waveIv);waveIv=setInterval(()=>{if(!playAn){bars.forEach(b=>b.style.height="4px");return}const a=new Uint8Array(playAn.fftSize);playAn.getByteTimeDomainData(a);
    bars.forEach((b,i)=>{let s=0;for(let j=i*40;j<i*40+40;j++)s+=Math.abs(a[j]-128);b.style.height=Math.min(24,3+s/40*1.6)+"px"})},50);
  await sleep(450);
  try{const u=await getVoice(n.id);await playBuf(decodeVoice(u))}catch(e){$("boxText").textContent="（声を よみこめなかった……）";await sleep(1200)}
  clearInterval(waveIv);await sleep(350);
}
async function askReply(n,o){
  closeBox();
  const pcm=await recordModal({title:"へんじを しよう",sub:`${(o.def||o).name}の 声に へんじしないと、先に すすめない`,required:true,hints:REPLY_HINTS,okLabel:"これで へんじ",minSec:.6});
  await idb.put({id:newCode(10),to:n.id,slot:n.slot,pcm,sold:false,at:Date.now()});
  await refreshHud();toast("へんじを とっておいた。<br><small>広場の 買取屋さんで 売ると、相手に とどく</small>");
}
// slot に声があれば流す（まだ聞いていない声には へんじ）
async function playSlot(slot,o){
  const list=bySlot[slot];if(!list||!list.length)return false;
  const un=list.filter(n=>!save.heard.includes(n.id));
  const todo=un.length?un:[list[list.length-1]];
  for(const n of todo){
    await playNote(n,o);
    if(!save.heard.includes(n.id)){save.heard.push(n.id);persist();await askReply(n,o)}
  }
  closeBox();return true;
}
// fn をひとつ 実行（声があれば声、なければ文字）
async function runFn(room,o,i,opt={}){
  const f=o.def.fns[i];if(!f)return false;
  const played=await playSlot(slotOf(room,o.def,i),o);
  if(!played&&f.t&&!opt.silent){await say(f.t,o)}
  return played||!!f.t;
}
const fnIdx=(o,k)=>o.def.fns.findIndex(f=>f.k===k);

/* ================= HUD ================= */
async function refreshHud(){
  if(!save)return;
  $("hudRoom").textContent=ROOMS[save.room].name;$("hudCoin").textContent=save.coins;
  let n=0;try{n=(await idb.all()).filter(r=>!r.sold).length}catch(e){}
  $("hudReply").textContent=n;
  const it=[];if(save.items.hammer)it.push("ハンマー");if(save.items.knife)it.push("ナイフ×"+save.items.knife);if(save.items.radio)it.push("トランシーバー");if(save.items.ufo)it.push("UFO×"+save.items.ufo);if(save.items.key)it.push("かぎ");
  $("hudItems").textContent=it.join("・");
}

/* ================= プレイヤー ================= */
let pl={x:160,y:128,dir:"down",frame:0,walk:0},objs=[],swing=-1,swingDone=false,pushT=0,enemyCool=0;
function enterRoom(room,fromDir){
  save.room=room;objs=roomObjs(room,save.flags);
  if(fromDir){const m=6;
    if(fromDir==="w"){pl.x=W-m;}if(fromDir==="e"){pl.x=m}if(fromDir==="n"){pl.y=H-2}if(fromDir==="s"){pl.y=14}
    // 出入り口の まんなかに よせる
    if(fromDir==="w"||fromDir==="e")pl.y=5*TS+12;if(fromDir==="n"||fromDir==="s")pl.x=10*TS;
  }
  persist();refreshHud();
  store.setProgress(code,room).catch(()=>{});
}
function blockedAt(x,y){
  const r=[x-5,y-5,10,5];
  const tx0=Math.floor(r[0]/TS),tx1=Math.floor((r[0]+r[2]-1)/TS),ty0=Math.floor(r[1]/TS),ty1=Math.floor((r[1]+r[3]-1)/TS);
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){if(tx<0||tx>=TW||ty<0||ty>=TH)continue;if(solidTile(tileAt(save.room,tx,ty)))return{tile:true}}
  for(const o of objs){if(o.solid&&hit(r,objRect(o)))return{obj:o}}
  return null;
}
async function transition(dir){
  const to=ROOMS[save.room].exits[dir];if(!to)return false;
  busy=true;$("fade").style.opacity=1;await sleep(180);
  enterRoom(to,dir==="w"?"w":dir==="e"?"e":dir==="n"?"n":"s");
  $("fade").style.opacity=0;await sleep(120);
  await radioEnter(to);busy=false;
  // あたらしい部屋に 入ったときの 小さなきらり
  return true;
}
// トランシーバー：この部屋に 入ったとき（まだ聞いていない声だけ）
async function radioEnter(room){
  const slot=`tr:${room}:0`,list=bySlot[slot];if(!list||!list.some(n=>!save.heard.includes(n.id)))return;
  busy=true;keys.clear();noise(.5,1800,.12,"bandpass");await sleep(500);
  await say("ザザッ……トランシーバーが 鳴っている。",radioObj(room),"トランシーバー");
  await playSlot(slot,radioObj(room));closeBox();
}
// びっくりおばけ
async function popGhost(o){
  busy=true;keys.clear();save.flags.popped[o.key]=1;persist();objs=roomObjs(save.room,save.flags);
  const p=objs.find(x=>x.key===o.key);if(p)p.st.pop=0;popAnim=p;
  noise(.4,3000,.35,"highpass");tone([180,120],.25,"sawtooth",.08,.05);shakeT=.35;
  await sleep(250);
  const i=fnIdx(o,"pop");if(!(await playSlot(slotOf(save.room,o.def,i),o)))await say(o.def.fns[i].t,o);
  closeBox();busy=false;pressed.clear();
}
let popAnim=null,shakeT=0;
// 毒の たべもの
async function eatDeath(o,i){
  const played=await playSlot(slotOf(room(),o.def,i),o);
  closeBox();
  if(!played){await say("ぱくっ。……うっ！",o,save.name)}
  closeBox();tone([300,200,120,80],.3,"triangle",.1,.25);
  const e=$("ending");e.innerHTML="";e.hidden=false;e.style.background="#000";
  const p1=document.createElement("div");e.appendChild(p1);await typeInto(p1,"目の前が まっくらに なった……");await sleep(900);
  const st=ROOMS[room()].stage||1,[r,x,y]=STAGE_START[st];const lost=Math.min(5,save.coins);save.coins-=lost;
  const p2=document.createElement("div");e.appendChild(p2);await typeInto(p2,lost?`（${lost}コイン おとした）`:"（なんとか 目を さました）");await sleep(900);
  e.hidden=true;pl.x=x;pl.y=y;pl.dir="down";enterRoom(r);persist();
}
function tryPush(o,dx,dy,dt){
  // スイッチに のった木ばこは、カチッと とまる
  if(objs.some(s=>s.def.type==="switch"&&s.x===o.x&&s.y===o.y))return;
  pushT+=dt;if(pushT<.18)return;pushT=0;
  const nx=o.x+dx,ny=o.y+dy;
  if(nx<1||ny<1||nx>=TW-1||ny>=TH-1)return;if(solidTile(tileAt(save.room,nx,ny)))return;
  if(objs.some(p=>p!==o&&p.solid&&p.x===nx&&p.y===ny))return;
  save.flags.crates[o.key]=[nx,ny];objs=roomObjs(save.room,save.flags);sfx.push();
  if(objs.some(s=>s.def.type==="switch"&&s.x===nx&&s.y===ny))tone([880,1320],.06,"square",.05);
  checkSokoban();persist();
}
function checkSokoban(){
  if(save.room!=="storage"||save.flags.gateOpen)return;
  const sw=objs.filter(o=>o.def.type==="switch");
  if(sw.length&&sw.every(s=>s.st.on)){save.flags.gateOpen=true;persist();sfx.open();setTimeout(()=>toast("ゴゴゴ……<br>どこかで 門が ひらく 音がした"),300)}
}
function updatePlayer(dt){
  let dx=0,dy=0;
  if(keys.has("arrowleft")||keys.has("a"))dx=-1;else if(keys.has("arrowright")||keys.has("d"))dx=1;
  if(keys.has("arrowup")||keys.has("w"))dy=-1;else if(keys.has("arrowdown")||keys.has("s"))dy=1;
  if(dx||dy){pl.dir=dy<0?"up":dy>0?"down":dx<0?"left":"right";if(dx&&!dy)pl.dir=dx<0?"left":"right"}
  const sp=78*dt*(swing>=0?.3:1);
  const moving=dx||dy;
  if(moving){pl.walk+=dt*8;pl.frame=Math.floor(pl.walk)%2;if(Math.floor(pl.walk*.5)!==Math.floor((pl.walk-dt*8)*.5))sfx.step()}else pl.frame=0;
  // 横
  if(dx){const nx=pl.x+dx*sp;const b=blockedAt(nx,pl.y);if(!b)pl.x=nx;else if(b.obj&&b.obj.def.push&&!dy)tryPush(b.obj,dx,0,dt)}
  if(dy){const ny=pl.y+dy*sp;const b=blockedAt(pl.x,ny);if(!b)pl.y=ny;else if(b.obj&&b.obj.def.push&&!dx)tryPush(b.obj,0,dy,dt)}
  if(!moving)pushT=0;
  // 部屋の外へ
  if(pl.x<2)return transition("w").then(ok=>{if(!ok)pl.x=2});
  if(pl.x>W-2)return transition("e").then(ok=>{if(!ok)pl.x=W-2});
  if(pl.y<8)return transition("n").then(ok=>{if(!ok)pl.y=8});
  if(pl.y>H)return transition("s").then(ok=>{if(!ok)pl.y=H});
  // 敵にふれる
  enemyCool=Math.max(0,enemyCool-dt);
  if(!enemyCool)for(const o of objs){if(o.hidden||o.def.type!=="enemy")continue;const r=objRect(o);if(hit([pl.x-6,pl.y-8,12,8],[r[0]-2,r[1]-2,r[2]+4,r[3]+4])){startInteract(o,"touch");break}}
  for(const o of objs){if(o.def.type==="popghost"&&!o.st.shown){const cx=o.x*TS+8,cy=o.y*TS+12;if(Math.hypot(pl.x-cx,pl.y-cy)<30){popGhost(o);return}}}
  // しらべる・ハンマー
  if(takePress(isOK)){const o=facing();if(o)startInteract(o,"z")}
  if(takePress(k=>k==="x")){if(save.items.hammer&&swing<0){swing=0;swingDone=false;noise(.12,700,.25)}else if(!save.items.hammer)toast("（なにも もっていない）",1200)}
  if(takePress(k=>k==="escape"||k==="m"))openPause();
}
function facing(dist=12){
  const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[pl.dir];
  const px=pl.x+d[0]*dist,py=pl.y-3+d[1]*dist;
  let best=null;
  for(const o of objs){if(o.hidden)continue;const[x,y,w,h]=[o.x*TS,o.y*TS,o.w*TS,o.h*TS];if(px>=x-2&&px<x+w+2&&py>=y-2&&py<y+h+2){if(!best||(best.def.floor&&!o.def.floor))best=o}}
  return best;
}
function startInteract(o,how){if(busy)return;busy=true;keys.clear();interact(o,how).catch(e=>console.error(e)).finally(()=>{closeBox();busy=false;pressed.clear();objs=roomObjs(save.room,save.flags);refreshHud()})}

/* ================= しらべる ================= */
const room=()=>save.room;
async function interact(o,how){
  const d=o.def,R=room();
  // 顔を こちらに
  if(d.type==="npc")o.face={up:"down",down:"up",left:"right",right:"left"}[pl.dir];
  if(d.type==="enemy"||d.type==="boss"){await battle(o);return}
  if(d.type==="crate"&&how==="z"){await runFn(R,o,0);return}
  if(d.type==="lever"){delete save.flags.crates["storage:crateA"];delete save.flags.crates["storage:crateB"];
    if(save.flags.gateOpen){await say("もう しかけは とけている。",o);return}objs=roomObjs(R,save.flags);persist();sfx.push();await runFn(R,o,0);return}
  if(d.type==="gate"&&o.st.open)return;
  if(d.type==="keydoor"){if(o.st.open)return;await runFn(R,o,0);closeBox();const ok=await keypad();if(ok){save.flags.doorOpen=true;persist();sfx.open();await say("カチリ。扉が ひらいた。")}return}
  if(d.type==="lockdoor"){if(o.st.open)return;
    if(save.items.key){sfx.open();save.flags.lockOpen=true;persist();objs=roomObjs(R,save.flags);await say("ふるい かぎで 扉を あけた。");return}
    await runFn(R,o,0);return}
  if(d.type==="bookshelf"&&d.key){
    if(save.flags.gotKey){await say("もう なにも はさまっていない。",o);return}
    const i=fnIdx(o,"get");const played=await playSlot(slotOf(R,d,i),o);save.flags.gotKey=true;save.items.key=true;persist();sfx.coin();
    await say(played?"本の あいだから、ふるい かぎが 出てきた！":d.fns[i].t,o);return}
  if(d.type==="popghost"){const i=fnIdx(o,"talk");if(i>=0)await runFn(R,o,i);return}
  if(d.type==="crackrock"){if(o.st.broken)return;await runFn(R,o,0);return}
  if(d.type==="chest"){if(o.st.open){await say("からっぽだ。");return}
    sfx.open();save.flags.chestOpen=true;objs=roomObjs(R,save.flags);const i=fnIdx(o,"get");const played=await playSlot(slotOf(R,d,i),o);
    save.items.hammer=true;persist();await say(played?"ハンマーを 手に入れた！ Xキーで ふりおろせる。":d.fns[i].t,o);return}
  if(d.type==="bigdoor"){
    if(!save.flags.bossDown){await runFn(R,o,0);return}
    await say(`大きな扉。40コインで ひらくらしい。（いま ${save.coins}コイン）`,o);
    if(save.coins<40){await say("コインが たりない……。敵と なかよくなったり、へんじを 売ったりしよう。");return}
    const c=await choose(["40コイン はらう","やめる"]);if(c!==0)return;
    save.coins-=40;save.flags.bigOpen=true;persist();sfx.open();objs=roomObjs(R,save.flags);await sleep(500);
    await say("ギギギ……扉の むこうに、くらい おやしきが 見える。");return}
  // しゃべる系（順番に）
  for(let i=0;i<d.fns.length;i++){
    const f=d.fns[i];
    if(f.k==="talk"||f.k==="look"){const r=await runFn(R,o,i);continue}
    if(f.k==="eat"){const c=await choose(["たべる","やめる"]);if(c===0){await eatDeath(o,i);return}break}
    if(f.k==="give"){const k=R+":"+d.id;if(save.flags.gave[k])continue;await runFn(R,o,i);save.flags.gave[k]=1;if(f.item==="coin5"){save.coins+=5;sfx.coin()}persist();continue}
  }
  if(d.type==="caller")await callerMenu(o);
  if(d.type==="buyer")await buyerMenu(o);
  if(d.shop)await shopMenu(o);
}

/* ================= 呼び出し屋・買取屋・お店 ================= */
function showUrl(title,sub,url){return new Promise(r=>{$("urlTitle").textContent=title;$("urlSub").textContent=sub;$("urlTx").textContent=url;$("urlShare").hidden=!navigator.share;$("urlM").hidden=false;
  $("urlCopy").onclick=()=>copy(url,()=>toast("コピーした"));$("urlShare").onclick=()=>navigator.share({title:"Heyjack",url}).catch(()=>{});$("urlClose").onclick=()=>{$("urlM").hidden=true;r()}})}
const base=()=>location.origin+location.pathname;
async function callerMenu(o){
  const n=notes.length;
  const c=await choose(["だれかを 呼ぶ（録音を おねがいする）",`とどいた 声を かぞえる（${n}こ）`,"やめる"]);
  if(c===0){
    await say("だれに なってもらう？",o);
    const keys2=Object.keys(CATS);const k=await choose(keys2.map(x=>CATS[x].long.replaceAll("{n}",save.name)).concat(["やめる"]));
    if(k>=keys2.length)return;const cat=keys2[k];
    await say(`よし、「${CATS[cat].name}」に なってもらおう。`,o);closeBox();
    await showUrl(`${CATS[cat].name}に なってもらう`,`このURLを 友達に おくってね。友達は「${CATS[cat].name}」にだけ のりうつれるよ。`,`${base()}?rec=${code}&as=${cat}`)}
  if(c===1){const un=notes.filter(x=>!save.heard.includes(x.id)).length;await say(`いままでに ${n}この 声が とどいている。まだ 聞いていない声は ${un}こ。`,o)}
}
async function buyerMenu(o){
  const un=(await idb.all()).filter(r=>!r.sold);
  if(!un.length){await say("まだ へんじが ないね。声を 聞いたら、もってきて。",o);return}
  const c=await choose([`へんじを ${un.length}こ ぜんぶ 売る（${un.length*5}コイン）`,"やめる"]);if(c!==0)return;
  $("loading").hidden=false;$("loading").textContent="とどけています…";
  try{const bid=await store.sellReplies(code,un);for(const r of un){r.sold=true;await idb.put(r)}
    save.coins+=un.length*5;persist();sfx.coin();$("loading").hidden=true;await refreshHud();
    await say(`まいど。${un.length*5}コインだよ。へんじは、この URLで 相手に とどけてあげて。`,o);closeBox();
    await showUrl("へんじを とどける","このURLを、声を くれた友達に おくってね。あなたの へんじが 聞けるよ。",`${base()}?replies=${code}&b=${bid}`)}
  catch(e){console.error(e);$("loading").hidden=true;await say("……うまく とどけられなかった。また 来て。",o)}
}
async function shopMenu(o){
  for(;;){
    const opts=SHOP.map(s=>`${s.name}　${s.price}コイン`);opts.push("やめる");
    await say(`なにに する？（いま ${save.coins}コイン）`,o);
    const c=await choose(opts);if(c>=SHOP.length){await say("また おいで。",o);return}
    const s=SHOP[c];
    if(s.id==="radio"&&save.items.radio){await say("それは もう もってるね。",o);continue}
    if(save.coins<s.price){sfx.no();await say("コインが たりないみたい。",o);continue}
    save.coins-=s.price;if(s.id==="knife")save.items.knife++;if(s.id==="ufo")save.items.ufo++;if(s.id==="radio")save.items.radio=true;persist();sfx.coin();refreshHud();
    await say(`${s.name}を 買った。${s.desc}`,o);
  }
}
function keypad(){return new Promise(r=>{
  const m=$("keypad"),digs=[...m.querySelectorAll(".digs span")],keysEl=m.querySelector(".keys");let v="";
  keysEl.innerHTML="";for(let i=1;i<=10;i++){const n=i%10;const b=document.createElement("button");b.textContent=n;b.onclick=()=>add(n);keysEl.appendChild(b)}
  const upd=()=>digs.forEach((d,i)=>d.textContent=v[i]||"");upd();
  function add(n){v=String(n);sfx.sel();upd()}
  const onKey=e=>{if(/^[0-9]$/.test(e.key))add(e.key);if(e.key==="Backspace"){v=v.slice(0,-1);upd()}if(e.key==="Enter")ok();if(e.key==="Escape")close(false)};
  addEventListener("keydown",onKey);
  function ok(){if(v==="5"){close(true)}else{sfx.no();v="";upd();toast("ちがうみたい……")}}
  function close(x){removeEventListener("keydown",onKey);m.hidden=true;r(x)}
  $("kpBack").onclick=()=>{v=v.slice(0,-1);upd()};$("kpOk").onclick=ok;$("kpClose").onclick=()=>close(false);m.hidden=false;
})}

/* ================= バトル ================= */
let bAnim=0,bEnemy=null,bShake=0;
function drawBattleEnemy(t){
  const c=$("bCv"),x=c.getContext("2d");x.clearRect(0,0,80,60);if(!bEnemy)return;
  x.save();x.translate(bShake?Math.round((Math.random()-.5)*4):0,0);
  drawEnemy(x,40,56,bEnemy.def.sprite,t);x.restore();
}
async function bsay(text){$("bText").textContent="";await typeInto($("bText"),text);await waitOK();sfx.sel()}
function setHp(hp,max){$("bName").innerHTML=`${bEnemy.def.name}<span id="bHp"><i style="width:${hp/max*100}%"></i></span>`}
function typeAnswer(){return new Promise(r=>{
  $("bType").hidden=false;const inp=$("bIn");inp.value="";inp.focus();
  const upd=()=>{const n=[...inp.value.trim()].length;$("bCnt").textContent=n>=10?"Enterで おくる":`あと ${10-n}もじ`};upd();
  inp.oninput=upd;
  inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if([...inp.value.trim()].length>=10){$("bType").hidden=true;inp.blur();r(inp.value.trim())}else{sfx.no();bShake=.2}}};
})}
function battleCmd(){return new Promise(r=>{
  $("bCmds").hidden=false;const btns=[$("bTalk"),$("bItem")];let sel=0;const upd=()=>btns.forEach((b,i)=>b.classList.toggle("sel",i===sel));upd();pressed.clear();
  const iv=setInterval(()=>{const k=takePress(k=>["arrowleft","arrowright","a","d"].includes(k)||isOK(k));if(!k)return;
    if(k==="arrowleft"||k==="a"||k==="arrowright"||k==="d"){sel=1-sel;sfx.sel();upd()}else done(sel)},30);
  btns.forEach((b,i)=>b.onclick=()=>done(i));
  function done(i){clearInterval(iv);$("bCmds").hidden=true;sfx.ok();r(i)}
})}
async function battle(o){
  const d=o.def,E=ENEMIES[d.enemy],R=room();
  bEnemy=o;let hp=E.hp;
  $("fade").style.opacity=1;await sleep(200);$("battle").hidden=false;$("fade").style.opacity=0;
  setHp(hp,E.hp);
  const anim=t=>{if($("battle").hidden)return;bShake=Math.max(0,bShake-.016);drawBattleEnemy(t/1000);requestAnimationFrame(anim)};requestAnimationFrame(anim);
  const intro=fnIdx(o,d.type==="boss"?"appear":"bark");
  if(!(await playSlotB(R,o,intro)))await bsay(d.fns[intro].t);
  const askI=fnIdx(o,"ask"),chkI=fnIdx(o,"check"),angI=fnIdx(o,"angry"),downI=fnIdx(o,"down");
  let askUsed=false,angry=false,qs=[...E.qs].sort(()=>Math.random()-.5),escaped=false;
  while(hp>0){
    const askSlot=slotOf(R,d,askI);
    if(!askUsed&&bySlot[askSlot]){askUsed=true;await bsay(`${d.name}が 質問を とばしてきた！`);await playSlotB(R,o,askI);hp--;bShake=.4;sfx.hit();setHp(hp,E.hp);if(hp>0)await bsay(pick(E.re));continue}
    const q=qs.length?qs.shift():pick(E.qs);
    $("bText").textContent="";await typeInto($("bText"),`「${q}」`);
    const c=await battleCmd();
    if(c===0){$("bText").textContent=`「${q}」\n→ こたえを 10もじ いじょう うとう`;const a=await typeAnswer();save.answers=(save.answers||[]).concat([{q,a,at:Date.now()}]).slice(-50);
      hp--;bShake=.4;sfx.hit();setHp(hp,E.hp);await bsay(pick(E.re))}
    else{
      const opts=[];if(save.items.knife)opts.push(["knife",`ナイフ（${save.items.knife}）`]);if(save.items.radio)opts.push(["radio","トランシーバー"]);if(save.items.ufo)opts.push(["ufo",`UFO（${save.items.ufo}）`]);
      if(!opts.length){await bsay("アイテムを もっていない。");qs.unshift(q);continue}
      opts.push(["back","やめる"]);
      $("choice").style.zIndex=35;const k=await choose(opts.map(x=>x[1]));$("choice").style.zIndex="";const id=opts[k][0];
      if(id==="back"){qs.unshift(q);continue}
      if(id==="knife"){save.items.knife--;hp--;bShake=.4;sfx.hit();setHp(hp,E.hp);await bsay("ナイフで つついた！ "+d.name+"は びっくりしている。")}
      if(id==="radio"){await bsay("トランシーバーで "+d.name+"を しらべた……");await playSlotB2("tr:battle:0",radioObj(R));if(!(await playSlotB(R,o,chkI)))await bsay(d.fns[chkI].t);if(qs.length)await bsay(`つぎの 質問は「${qs[0]}」みたいだ。`);qs.unshift(q)}
      if(id==="ufo"){save.items.ufo--;await bsay("UFOに すいこまれて、にげだした！");escaped=true;break}
    }
    if(angI>=0&&!angry&&hp>0&&hp<=Math.ceil(E.hp/2)){angry=true;bShake=.6;if(!(await playSlotB(R,o,angI)))await bsay(d.fns[angI].t)}
  }
  if(!escaped){
    if(!(await playSlotB(R,o,downI)))await bsay(d.fns[downI].t);
    save.coins+=E.coins;sfx.coin();await bsay(`${E.coins}コイン もらった。`);
    save.flags.defeated[R+":"+d.id]=1;if(d.enemy==="jack")save.flags.bossDown=true;if(d.enemy==="lady")save.flags.ladyDown=true;
  }else enemyCool=2.5;
  persist();
  $("fade").style.opacity=1;await sleep(200);$("battle").hidden=true;bEnemy=null;$("fade").style.opacity=0;
  if(!escaped&&d.enemy==="lady"){await sleep(400);await ending()}
}
async function playSlotB2(slot,o){if(!bySlot[slot])return false;$("box").style.zIndex=36;const r=await playSlot(slot,o);$("box").style.zIndex="";return r}
// バトル中に声を流す（下の箱を バトルの箱で代用）
async function playSlotB(R,o,i){
  if(i<0)return false;const slot=slotOf(R,o.def,i);if(!bySlot[slot])return false;
  $("box").style.zIndex=36;const r=await playSlot(slot,o);$("box").style.zIndex="";return r;
}

/* ================= ハンマー ================= */
async function hammerHit(){
  const o=facing(16);
  if(!o){sfx.hit();return}
  const d=o.def,R=room();
  if(d.type==="crackrock"&&!o.st.broken){sfx.crash();save.flags.crackBroken=true;persist();objs=roomObjs(R,save.flags);busy=true;await sleep(200);busy=false;toast("岩が くだけた！");return}
  const voiced=objVoiced(R,d);
  if(!voiced){sfx.hit();if(d.type==="enemy")startInteract(o,"hammer");else toast("カン！ びくともしない",900);return}
  busy=true;keys.clear();
  try{
    sfx.crash();
    for(let i=0;i<d.fns.length;i++){const s=slotOf(R,d,i);if(bySlot[s])await playSlot(s,o)}
    if(!ESSENTIAL.has(d.type)&&d.type!=="crackrock"){
      save.flags.broken[R+":"+d.id]=1;if(d.type==="enemy")save.flags.defeated[R+":"+d.id]=1;
      save.coins+=3;sfx.coin();persist();objs=roomObjs(R,save.flags);toast(`${d.name}を たたきわった。3コイン でてきた`)}
  }finally{closeBox();busy=false;refreshHud()}
}

/* ================= メニュー・エンディング ================= */
function openPause(){if(busy)return;busy=true;$("pauseInfo").innerHTML=`${save.name} の せかい（コード：${code}）<br>コイン ${save.coins}`;$("pause").hidden=false}
$("menuBtn").onclick=()=>openPause();
$("pResume").onclick=()=>{$("pause").hidden=true;busy=false;sfx.sel()};
$("pTitle").onclick=()=>{$("pause").hidden=true;busy=false;showTitle()};
async function ending(){
  const e=$("ending");e.innerHTML="";e.hidden=false;
  const heard=save.heard.length;
  const lines=["やしきの 主は、しずかに ほほえんで きえた。","おやしきの 窓から、朝の 光が さしこんでくる。",`ここまでに 出会った 声：${heard}こ`,"（だい3だんかいは つくっている途中。試作は ここまで）"];
  for(const l of lines){const p=document.createElement("div");e.appendChild(p);await typeInto(p,l);await sleep(500)}
  const b=document.createElement("button");b.className="pbtn";b.textContent="タイトルへ";b.onclick=()=>{e.hidden=true;showTitle()};e.appendChild(b);
}

/* ================= タイトル ================= */
const TP=["tHome","tName","tCodeP"];
function tpanel(id){TP.forEach(p=>$(p).hidden=p!==id)}
function showTitle(){
  mode="title";$("title").hidden=false;$("ver").hidden=false;$("hud").hidden=true;$("menuBtn").hidden=true;$("pad").hidden=true;$("ab").hidden=true;
  const s=loadSave();$("tCont").hidden=!s;if(s)$("tCont").textContent=`つづきから（${s.name}）`;tpanel("tHome");
}
document.querySelectorAll("[data-back]").forEach(b=>b.onclick=()=>{sfx.sel();tpanel("tHome")});
$("tCont").onclick=()=>{ensureAudio();sfx.ok();save=loadSave();code=save.code;startGame()};
$("tNew").onclick=()=>{ensureAudio();sfx.sel();tpanel("tName");setTimeout(()=>$("nameIn").focus(),50)};
$("tCode").onclick=()=>{ensureAudio();sfx.sel();$("codeErr").hidden=true;tpanel("tCodeP");setTimeout(()=>$("codeIn").focus(),50)};
$("nameIn").addEventListener("keydown",e=>{if(e.key==="Enter")e.target.blur()});
$("codeIn").addEventListener("input",e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"")});
$("nameGo").onclick=async()=>{const n=$("nameIn").value.trim();if(!n)return;
  $("loading").hidden=false;$("loading").textContent="せかいを つくっています…";
  try{const c=await store.createWorld(n);code=c;save=blankSave(c,n);persist();$("loading").hidden=true;startGame(true)}
  catch(e){$("loading").hidden=true;toast("つくれなかった……<br><small>"+(e.message||e)+"</small>",4000)}};
$("codeGo").onclick=async()=>{const c=$("codeIn").value.trim();if(c.length!==6){$("codeErr").textContent="6もじの コードを 入れてね";$("codeErr").hidden=false;return}
  $("loading").hidden=false;try{const w=await store.getWorld(c);$("loading").hidden=true;if(!w){$("codeErr").textContent="その せかいは 見つからなかった";$("codeErr").hidden=false;return}
    const s=loadSave();save=(s&&s.code===c)?s:blankSave(c,w.name);code=c;persist();startGame()}catch(e){$("loading").hidden=true;$("codeErr").textContent="よみこめなかった";$("codeErr").hidden=false}};
async function startGame(first){
  mode="play";$("title").hidden=true;$("ver").hidden=true;$("hud").hidden=false;$("menuBtn").hidden=false;$("pad").hidden=!isTouch;$("ab").hidden=!isTouch;
  pl.x=save.x||160;pl.y=save.y||128;pl.dir=save.dir||"down";
  enterRoom(save.room);
  try{notes=await store.listNotes(code)}catch(e){notes=[]}
  indexNotes();refreshHud();
  for(const n of notes)if(!save.heard.includes(n.id))getVoice(n.id).catch(()=>{});
  const un=notes.filter(n=>!save.heard.includes(n.id)).length;
  if(first){busy=true;await sleep(400);
    await say(`${save.name}の せかいへ ようこそ。`,null,"？？？");
    await say("このせかいの キャラや ものには、ときどき 友達の 声が やどる。",null,"？？？");
    await say("広場の 呼び出し屋さんで、友達を 呼んでみよう。やじるしで あるいて、Zで しらべる。",null,"？？？");closeBox();busy=false}
  else if(un)toast(`あたらしい声が ${un}こ とどいている。<br><small>せかいの どこかに。</small>`,3500);
}

/* ================= ループ（プレイ） ================= */
let last=performance.now(),time=0,saveT=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
  if(mode!=="play"||!save){pressed.clear();return}
  if(!busy&&$("battle").hidden)updatePlayer(dt);else if(!busy)pressed.clear();
  // ハンマー
  if(swing>=0){swing+=dt;if(!swingDone&&swing>.14){swingDone=true;hammerHit()}if(swing>.32)swing=-1}
  // きらり（まだ聞いていない声がある もの）
  if(Math.random()<dt*.6){const c=objs.filter(o=>!o.hidden&&objUnheard(save.room,o.def));if(c.length){const o=pick(c);sparks.push({x:o.x*TS+o.w*TS/2+(Math.random()-.5)*10,y:o.y*TS+(Math.random()-.2)*8,t:0})}}
  sparks=sparks.filter(s=>(s.t+=dt)<.7);
  if(popAnim&&popAnim.st){popAnim.st.pop=(popAnim.st.pop||0)+dt*3;if(popAnim.st.pop>=1)popAnim=null}
  shakeT=Math.max(0,shakeT-dt);
  g.clearRect(0,0,W,H);g.save();if(shakeT)g.translate(Math.round((Math.random()-.5)*4),Math.round((Math.random()-.5)*3));
  drawRoom(g,save.room,objs,time,{player:{y:pl.y,f:()=>{drawPlayer(g,Math.round(pl.x),Math.round(pl.y),pl.dir,pl.frame,time);if(swing>=0)drawHammer(g,Math.round(pl.x),Math.round(pl.y),pl.dir,Math.min(1,swing/.14))}}});
  for(const s of sparks)drawSparkle(g,s.x,s.y,Math.sin(s.t/.7*Math.PI));
  if(ROOMS[save.room].dark)drawDark(g,pl.x,pl.y-8,objs,time,.97);
  g.restore();
  saveT+=dt;if(saveT>2){saveT=0;save.x=pl.x;save.y=pl.y;save.dir=pl.dir;persist()}
}

/* ================= 録音する人の 画面 ================= */
let rWorld=null,rNotes=[],pending=[],rStage=1,rRoom=null,rHover=null,rCat=null;
const canPossess=o=>!rCat||(rCat!=="radio"&&catOf(o.def.type)===rCat&&o.def.fns.length);
const rCount=(slotPrefix)=>rNotes.filter(n=>n.slot.startsWith(slotPrefix)).length+pending.filter(p=>p.slot.startsWith(slotPrefix)).length;
async function startRecorder(c){
  code=c;mode="rec";$("title").hidden=true;$("ver").hidden=true;$("loading").hidden=false;
  try{rWorld=await store.getWorld(c)}catch(e){rWorld=null}
  $("loading").hidden=true;$("recIntro").hidden=false;
  if(!rWorld){$("riName").textContent="せかいが 見つからなかった";$("riGo").hidden=true;$("riErr").textContent="URLが まちがっているかも。送ってくれた人に 確認してね";$("riErr").hidden=false;return}
  const as=(new URLSearchParams(location.search).get("as")||"").toLowerCase();rCat=CATS[as]?as:null;
  $("riName").textContent=rCat?CATS[rCat].you:`${rWorld.name} の せかい`;$("riName2").textContent=rWorld.name;
  $("riDesc").textContent=rCat?CATS[rCat].desc.replaceAll("{n}",rWorld.name):`せかいの中の キャラや ものに のりうつって、その「はたらき」を あなたの声に ぬりかえよう。`;
  rStage=Math.max(1,(ROOMS[rWorld.room]&&ROOMS[rWorld.room].stage)||1);
  try{rNotes=await store.listNotes(c)}catch(e){rNotes=[]}
}
$("riGo").onclick=()=>{ensureAudio();sfx.ok();$("recIntro").hidden=true;$("recUI").hidden=false;showMap()};
function ago(ms){if(!ms)return"";const m=Math.round((Date.now()-ms)/60000);if(m<1)return"たったいま";if(m<60)return m+"分まえ";const h=Math.round(m/60);if(h<24)return h+"時間まえ";return Math.round(h/24)+"日まえ"}
function thumb(roomId,w,h){
  const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  const l=roomObjs(roomId,{_rec:true});drawRoom(x,roomId,l,0);if(ROOMS[roomId].dark){drawDark(x,null,null,l,0,.5)}
  const out=document.createElement("canvas");out.width=w;out.height=h;const o=out.getContext("2d");o.imageSmoothingEnabled=true;o.drawImage(c,0,0,w,h);return out;
}
function showMap(){
  $("rMap").hidden=false;$("rRoom").hidden=true;rRoom=null;
  $("rTopName").textContent=`${rWorld.name} の せかい`;
  $("rTopNow").textContent=rWorld.room?`${rWorld.name}は いま「${ROOMS[rWorld.room].name}」に いる（${ago(rWorld.at)}）`:"";
  const grid=$("rMapGrid");grid.innerHTML="";
  const cw=Math.min(150,Math.floor((innerWidth-60)/3.4)),ch=Math.round(cw*H/W),gap=8;
  const cells=ROOM_ORDER.filter(id=>ROOMS[id].stage<=rStage).map(id=>({id,gx:ROOMS[id].grid[0],gy:ROOMS[id].grid[1]}));
  // 時計：まだ つくっていない だんかいは 霧
  for(let s=3;s<=rStage;s++)for(let i=0;i<3;i++)cells.push({fog:s,gx:i,gy:-s-1});
  const minx=Math.min(...cells.map(c=>c.gx)),miny=Math.min(...cells.map(c=>c.gy)),maxx=Math.max(...cells.map(c=>c.gx)),maxy=Math.max(...cells.map(c=>c.gy));
  grid.style.width=(maxx-minx+1)*(cw+gap)+"px";grid.style.height=(maxy-miny+1)*(ch+gap)+"px";
  const sc=Math.min(1,(innerHeight-170)/((maxy-miny+1)*(ch+gap)));grid.style.transform=`translate(-50%,-50%) scale(${sc})`;
  for(const c of cells){
    const b=document.createElement("button");b.className="rcell"+(c.fog?" fog":"");
    b.style.left=(c.gx-minx)*(cw+gap)+"px";b.style.top=(c.gy-miny)*(ch+gap)+"px";b.style.width=cw+"px";b.style.height=ch+"px";
    if(c.fog){b.innerHTML=`<span class="nm">だい${c.fog}だんかい<br>（霧の なか）</span>`;b.onclick=()=>toast("この先は まだ 霧の なか。<br><small>つくっている途中です</small>")}
    else{b.appendChild(thumb(c.id,cw,ch));const n=rCount(c.id+":")+rCount("tr:"+c.id+":");
      const avail=!rCat||rCat==="radio"||roomObjs(c.id,{_rec:true}).some(canPossess);if(!avail)b.classList.add("off");
      b.insertAdjacentHTML("beforeend",`<span class="nm">${ROOMS[c.id].name}</span>${n?`<span class="vc">〰${n}</span>`:""}${rWorld.room===c.id?`<span class="here">いま ここ</span>`:""}`);
      b.onclick=()=>{if(!avail){toast(`この部屋には「${CATS[rCat].name}」が いない`);return}sfx.sel();showRoom(c.id)}}
    grid.appendChild(b);
  }
  drawClock();
  $("rSave").disabled=!pending.length;$("rSave").textContent=pending.length?`保存して おわる（${pending.length}）`:"保存して おわる";
}
function drawClock(){
  const a=(rStage-1)/5*Math.PI*2-Math.PI/2,cx=65,cy=82;
  const ticks=[0,1,2,3,4].map(i=>{const t=i/5*Math.PI*2-Math.PI/2;const on=i<rStage;return`<circle cx="${cx+Math.cos(t)*38}" cy="${cy+Math.sin(t)*38}" r="${on?5:3}" fill="${on?"#a6a3bf":"#456465"}"/><text x="${cx+Math.cos(t)*26}" y="${cy+Math.sin(t)*26+4}" font-size="11" fill="#e8f0eb" text-anchor="middle">${i+1}</text>`}).join("");
  $("clockSvg").innerHTML=`<path d="M65 6 q-14 0 -14 10" stroke="#89a8a0" stroke-width="3" fill="none"/><rect x="57" y="14" width="16" height="10" fill="#89a8a0" stroke="#0b1113" stroke-width="2"/>
  <circle cx="${cx}" cy="${cy}" r="54" fill="#22363a" stroke="#e8f0eb" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="47" fill="#16242a" stroke="#456465" stroke-width="2"/>${ticks}
  <line x1="${cx}" y1="${cy}" x2="${cx+Math.cos(a)*36}" y2="${cy+Math.sin(a)*36}" stroke="#9e6272" stroke-width="4" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="#e8f0eb"/>`;
  $("clockTx").textContent=`だい${rStage}だんかい（クリックで すすむ）`;
}
$("clock").onclick=()=>{rStage=rStage%5+1;sfx.sel();showMap()};
// 部屋
let rScale=2;
function showRoom(id){
  rRoom=id;$("rMap").hidden=true;$("rRoom").hidden=false;
  const R=ROOMS[id];$("rRoomName").textContent=R.name+(rCat==="radio"?"　（左下の トランシーバーで 話しかける）":rCat?`　（光っている「${CATS[rCat].name}」を クリック）`:"　（キャラや ものを クリック）")+(R.dark?"　※プレイヤーには ほとんど 見えない 暗い部屋":"");
  $("rRadioBtn").hidden=rCat!=="radio";
  const vw=innerWidth-140,vh=innerHeight-170;rScale=Math.max(1,Math.min(vw/W,vh/H));if(rScale>2)rScale=Math.floor(rScale);
  const c=$("rRoomCv");c.style.width=W*rScale+"px";c.style.height=H*rScale+"px";
  const top=innerHeight*.47-H*rScale/2;$("rRoomName").style.top=Math.max(4,top-30)+"px";
  $("rWaves").style.top=(top+H*rScale+12)+"px";
  // となりの部屋
  document.querySelectorAll(".nb").forEach(e=>e.remove());
  const L=innerWidth/2-W*rScale/2,T=top;
  for(const[dir,to]of Object.entries(R.exits)){if(ROOMS[to].stage>rStage)continue;
    const b=document.createElement("button");b.className="nb";b.textContent=(dir==="w"?"◀ ":dir==="n"?"▲ ":"")+ROOMS[to].name+(dir==="e"?" ▶":dir==="s"?" ▼":"");
    if(dir==="w"){Object.assign(b.style,{left:Math.max(4,L-70)+"px",top:T+"px",width:"60px",height:H*rScale+"px",writingMode:"vertical-rl"})}
    if(dir==="e"){Object.assign(b.style,{left:(L+W*rScale+10)+"px",top:T+"px",width:"60px",height:H*rScale+"px",writingMode:"vertical-rl"})}
    if(dir==="n"){Object.assign(b.style,{left:(L+W*rScale*.3)+"px",top:Math.max(26,T-34)+"px",width:W*rScale*.4+"px",height:"26px"})}
    if(dir==="s"){Object.assign(b.style,{left:(L+W*rScale*.3)+"px",top:(T+H*rScale+40)+"px",width:W*rScale*.4+"px",height:"26px"})}
    b.onclick=()=>{sfx.sel();showRoom(to)};$("rRoom").appendChild(b);
  }
  const mini=$("rMini");Object.assign(mini.style,{right:"14px",bottom:"14px"});drawMini();
  updWaves();
}
function updWaves(){const n=rCount(rRoom+":")+rCount("tr:"+rRoom+":");$("rWaves").textContent=n?"〰".repeat(Math.min(n,20))+(n>20?` ×${n}`:""):"（まだ 声は やどっていない）";$("rWaves").style.fontSize=n?"18px":"13px"}
function drawMini(){const c=$("rMiniCv"),x=c.getContext("2d");x.clearRect(0,0,74,74);x.fillStyle="#16242a";x.fillRect(0,0,74,74);
  for(const id of ROOM_ORDER){if(ROOMS[id].stage>rStage)continue;const[gx,gy]=ROOMS[id].grid;const px=14+gx*16,py=6+(gy+3)*12;x.fillStyle=id===rRoom?"#d4477f":"#89a8a0";x.fillRect(px,py,14,10)}}
$("rMini").onclick=()=>{sfx.sel();showMap()};
$("rRadioBtn").onclick=()=>{sfx.ok();openFns(radioObj(rRoom))};
function rPick(e){const c=$("rRoomCv"),r=c.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*W,y=(e.clientY-r.top)/r.height*H;
  const list=roomObjs(rRoom,{_rec:true}).filter(o=>o.def.fns.length&&canPossess(o));let best=null;
  for(const o of list){const[ox,oy,ow,oh]=[o.x*TS,o.y*TS-(o.def.type==="npc"||o.def.type==="enemy"?4:0),o.w*TS,o.h*TS+(o.def.type==="npc"||o.def.type==="enemy"?4:0)];if(x>=ox&&x<ox+ow&&y>=oy&&y<oy+oh)best=o}
  return best}
$("rRoomCv").addEventListener("pointermove",e=>{rHover=rPick(e);$("rRoomCv").style.cursor=rHover?"pointer":"default"});
$("rRoomCv").addEventListener("pointerleave",()=>rHover=null);
$("rRoomCv").addEventListener("click",e=>{const o=rPick(e);if(o){sfx.ok();openFns(o)}});
function openFns(o){
  const d=o.def;$("fnName").textContent=d.name+(d.id==="__radio"?`（${ROOMS[rRoom].name}）`:"");const pc=$("fnPort").getContext("2d");pc.clearRect(0,0,32,32);drawPortrait(pc,o,0);
  const list=$("fnList");list.innerHTML="";
  d.fns.forEach((f,i)=>{
    const slot=slotOf(rRoom,d,i),n=rNotes.filter(x=>x.slot===slot).length+pending.filter(p=>p.slot===slot).length;
    const def=f.k==="ask"?"（バトルで 質問を とばす）":f.k==="eat"?"（たべた人は たおれる）":f.k==="enter"?`（${ROOMS[rRoom].name}に 入ったとき 鳴る）`:f.k==="radio"?"（どのバトルでも、トランシーバーで しらべたとき）":f.t?`「${f.t}」`:"（いまは なにも おきない）";
    const b=document.createElement("button");b.innerHTML=`${KIND_LABEL[f.k]||f.k}${n?`<b>〰${n}</b>`:""}<small>${def}</small>`;
    b.onclick=async()=>{sfx.sel();$("fnM").hidden=true;
      const hs=(d.hint||[]).concat(HINTS[f.k]||[]).map(h=>h.replaceAll("{n}",rWorld.name).replaceAll("{o}",d.name).replaceAll("{r}",ROOMS[rRoom].name));
      const pcm=await recordModal({title:`${d.name}に のりうつる`,sub:`「${KIND_LABEL[f.k]}」を あなたの声に ぬりかえる`,hints:hs,okLabel:"これで やどす"});
      if(pcm){pending.push({slot,pcm});sfx.coin();toast(`${d.name}に 声が やどった`);updWaves()}
      openFns(o)};
    list.appendChild(b);
  });
  $("fnM").hidden=false;
}
$("fnBack").onclick=()=>{sfx.sel();$("fnM").hidden=true};
$("rSave").onclick=async()=>{if(!pending.length)return;$("loading").hidden=false;$("loading").textContent="保存しています…";
  try{await store.saveVoices(code,pending,(d,n)=>$("loading").textContent=`保存しています… ${d}/${n}`);rNotes=await store.listNotes(code);pending=[];$("loading").hidden=true;sfx.open();$("savedName").textContent=rWorld.name;$("saved").hidden=false;showMap()}
  catch(e){$("loading").hidden=true;toast("保存できなかった……<br><small>"+(e.message||e)+"</small>",4500)}};
$("savedMore").onclick=()=>{$("saved").hidden=true;sfx.sel()};
addEventListener("beforeunload",e=>{if(pending.length){e.preventDefault();e.returnValue=""}});
// 部屋の 動く絵
function recLoop(now){
  requestAnimationFrame(recLoop);
  if(mode!=="rec"||!rRoom)return;
  const c=$("rRoomCv"),x=c.getContext("2d"),t=now/1000;x.clearRect(0,0,W,H);
  const list=roomObjs(rRoom,{_rec:true});drawRoom(x,rRoom,list,t);
  if(ROOMS[rRoom].dark)drawDark(x,null,null,list,t,.45);
  // のりうつれる ものに 目じるし
  if(rCat&&rCat!=="radio")for(const o of list){if(!canPossess(o))continue;const a=Math.sin(t*4+o.x)>0;if(!a)continue;const X=o.x*TS-2,Y=o.y*TS-6,Wd=o.w*TS+4,Hd=o.h*TS+8;x.fillStyle=P.vl;
    x.fillRect(X,Y,3,1);x.fillRect(X,Y,1,3);x.fillRect(X+Wd-3,Y,3,1);x.fillRect(X+Wd-1,Y,1,3);x.fillRect(X,Y+Hd-1,3,1);x.fillRect(X,Y+Hd-3,1,3);x.fillRect(X+Wd-3,Y+Hd-1,3,1);x.fillRect(X+Wd-1,Y+Hd-3,1,3)}
  for(const o of list){if(!o.def.fns.length)continue;const n=rCount(`${rRoom}:${o.def.id}:`);if(n)drawWave(x,o.x*TS+o.w*TS/2,o.y*TS-6+Math.sin(t*3+o.x)*1.5)}
  if(rHover){x.strokeStyle=Math.sin(t*8)>0?P.vl:P.w;x.lineWidth=1;x.strokeRect(rHover.x*TS-1.5,rHover.y*TS-5.5,rHover.w*TS+3,rHover.h*TS+7)}
}

/* ================= 返事集（録音した人が 聞くページ） ================= */
async function showReplies(c,bid){
  mode="replies";code=c;$("title").hidden=true;$("ver").hidden=true;const pg=$("replyPage");pg.hidden=false;pg.innerHTML='<div style="text-align:center">よみこみちゅう…</div>';
  try{
    const w=await store.getWorld(c),b=await store.getBatch(c,bid);
    if(!w||!b){pg.innerHTML='<div style="text-align:center">見つからなかった……</div>';return}
    pg.innerHTML=`<div style="text-align:center;font-size:30px;text-shadow:3px 3px 0 var(--vd)">Heyjack</div><h2 style="text-align:center;color:var(--vl);font-weight:normal">${w.name}からの へんじ（${b.ids.length}こ）</h2><p class="small" style="text-align:center">あなたが やどした声に、${w.name}が へんじを くれたよ。<br>（だれの声への へんじかは、聞いて たしかめてね）</p>`;
    for(const id of b.ids){
      const r=await store.loadReply(c,id);const[rm,oid,fi]=r.slot.split(":");const R=ROOMS[rm];const o=R&&R.objs.find(x=>x.id===oid);const f=o&&o.fns[+fi];
      const div=document.createElement("div");div.className="item";
      div.innerHTML=`<div>${R?R.name:""}の <b style="color:var(--vl)">${o?o.name:"？"}</b>（${f?KIND_LABEL[f.k]:""}）</div>`;
      const b1=document.createElement("button");b1.className="pbtn";b1.textContent="▶ もとの声";
      b1.onclick=async()=>{ensureAudio();try{playBuf(decodeVoice(await store.loadVoice(c,r.to)))}catch(e){toast("よみこめなかった")}};
      const b2=document.createElement("button");b2.className="pbtn red";b2.textContent="▶ へんじ";
      b2.onclick=()=>{ensureAudio();playBuf(decodeVoice(r.pcm))};
      div.appendChild(b1);div.appendChild(b2);pg.appendChild(div);
    }
  }catch(e){console.error(e);pg.innerHTML='<div style="text-align:center">よみこめなかった……</div>'}
}

/* ================= はじまり ================= */
const qs=new URLSearchParams(location.search);
if(qs.get("rec"))startRecorder(qs.get("rec").toUpperCase());
else if(qs.get("replies"))showReplies(qs.get("replies").toUpperCase(),qs.get("b"));
else showTitle();
if(!db)setTimeout(()=>toast("Firebaseの設定がないので、<br>この端末の中だけに 保存します（ためし用）",3500),600);
requestAnimationFrame(loop);requestAnimationFrame(recLoop);
window.__hj={get save(){return save},get objs(){return objs},pl,get notes(){return notes},store,idb,get mode(){return mode},enterRoom,get pending(){return pending},indexNotes,setNotes(n){notes=n;indexNotes()}};
