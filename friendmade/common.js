// Friendmade Mimeri：保存・録音・音（プレイヤー側とAI作成側で共通）
export const $=id=>document.getElementById(id);
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const isTouch=("ontouchstart" in window)||navigator.maxTouchPoints>0;
let toastT=0;
export function toast(m,ms=2200){const e=$("toast");if(!e)return;e.innerHTML=m;e.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove("on"),ms)}
export async function copy(t,done){try{await navigator.clipboard.writeText(t);done&&done()}catch(e){const a=document.createElement("textarea");a.value=t;document.body.appendChild(a);a.select();try{document.execCommand("copy");done&&done()}catch(e2){}a.remove()}}

/* ================= 保存先 ================= */
let db=null;
try{const c=window.FIREBASE_CONFIG;if(window.firebase&&c&&c.apiKey&&!/ここに/.test(c.apiKey)&&c.projectId){firebase.initializeApp(c);db=firebase.firestore()}}catch(e){db=null}
export const hasDB=()=>!!db;
const ALPH="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newId=(n=6)=>{const a=new Uint32Array(n);crypto.getRandomValues(a);let s="";for(const v of a)s+=ALPH[v%ALPH.length];return s};
const u8ToB64=u=>{let s="";for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const b64ToU8=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0));
const COL="friendmade";
const NOW=()=>firebase.firestore.FieldValue.serverTimestamp();
const ms=v=>v&&v.toMillis?v.toMillis():(v||0);
const fb={
  async createWorld(name){const col=db.collection(COL);let c=newId();for(let i=0;i<5;i++){if(!(await col.doc(c).get()).exists)break;c=newId()}await col.doc(c).set({name,createdAt:NOW()});return c},
  async getWorld(c){const s=await db.collection(COL).doc(c).get();return s.exists?s.data():null},
  async listAIs(c){const q=await db.collection(COL).doc(c).collection("ais").get();return q.docs.map(d=>({id:d.id,...d.data(),updatedAt:ms(d.data().updatedAt)}))},
  async getAI(c,id){const s=await db.collection(COL).doc(c).collection("ais").doc(id).get();return s.exists?{id:s.id,...s.data()}:null},
  async saveAI(c,id,data){const ref=db.collection(COL).doc(c).collection("ais").doc(id);await ref.set({...data,updatedAt:NOW()})},
  async saveVoice(c,pcm){const ref=db.collection(COL).doc(c).collection("voices").doc();await ref.set({pcm:firebase.firestore.Blob.fromUint8Array(pcm)});return ref.id},
  async loadVoice(c,id){const s=await db.collection(COL).doc(c).collection("voices").doc(id).get();return s.data().pcm.toUint8Array()},
  async listRumors(c){const q=await db.collection(COL).doc(c).collection("rumors").get();return q.docs.map(d=>({id:d.id,...d.data(),t:ms(d.data().createdAt)}))},
  async addRumor(c,r){const ref=db.collection(COL).doc(c).collection("rumors").doc();await ref.set({...r,createdAt:NOW()});return ref.id},
  async delRumor(c,id){await db.collection(COL).doc(c).collection("rumors").doc(id).delete()},
  async addReply(c,r){await db.collection(COL).doc(c).collection("replies").doc().set({...r,createdAt:NOW()})},
  async listReplies(c,aid){const q=await db.collection(COL).doc(c).collection("replies").where("aid","==",aid).get();return q.docs.map(d=>({id:d.id,...d.data(),t:ms(d.data().createdAt)}))},
  async setLive(c,o){await db.collection(COL).doc(c).collection("live").doc("now").set(o)},
  watchLive(c,cb){return db.collection(COL).doc(c).collection("live").doc("now").onSnapshot(s=>cb(s.exists?s.data():null),()=>{})},
  async addSurvey(r){await db.collection("fm_survey").doc().set({...r,createdAt:NOW()})},
  async listSurvey(){const q=await db.collection("fm_survey").get();return q.docs.map(d=>({id:d.id,...d.data(),t:ms(d.data().createdAt)}))},
  async addShot(c,r){await db.collection(COL).doc(c).collection("shots").doc().set({...r,createdAt:NOW()})},
  async listShots(c,aid){const q=await db.collection(COL).doc(c).collection("shots").where("aids","array-contains",aid).get();return q.docs.map(d=>({id:d.id,...d.data(),t:ms(d.data().createdAt)}))},
};
const LS="friendmade_local_v1";
const lg=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}};
const ls=o=>{try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){throw new Error("保存容量が いっぱい")}};
const local={
  async createWorld(name){const o=lg();let c=newId();while(o[c])c=newId();o[c]={name,ais:{},voices:{},rumors:{},replies:{},shots:{}};ls(o);return c},
  async getWorld(c){const w=lg()[c];return w?{name:w.name}:null},
  async listAIs(c){const w=lg()[c];return w?Object.entries(w.ais).map(([id,a])=>({id,...a})):[]},
  async getAI(c,id){const a=lg()[c]&&lg()[c].ais[id];return a?{id,...a}:null},
  async saveAI(c,id,data){const o=lg();o[c].ais[id]={...data,updatedAt:Date.now()};ls(o)},
  async saveVoice(c,pcm){const o=lg();const id=newId(10);o[c].voices[id]=u8ToB64(pcm);ls(o);return id},
  async loadVoice(c,id){return b64ToU8(lg()[c].voices[id])},
  async listRumors(c){const w=lg()[c];return w?Object.entries(w.rumors).map(([id,r])=>({id,...r})):[]},
  async addRumor(c,r){const o=lg();const id=newId(10);o[c].rumors[id]={...r,t:Date.now()};ls(o);return id},
  async delRumor(c,id){const o=lg();delete o[c].rumors[id];ls(o)},
  async addReply(c,r){const o=lg();(o[c].replies||(o[c].replies={}))[newId(10)]={...r,t:Date.now()};ls(o)},
  async listReplies(c,aid){const w=lg()[c];return w&&w.replies?Object.entries(w.replies).map(([id,r])=>({id,...r})).filter(r=>r.aid===aid):[]},
  async setLive(c,o){try{localStorage.setItem("fm_live_"+c,JSON.stringify(o))}catch(e){}},
  watchLive(c,cb){const f=()=>{try{cb(JSON.parse(localStorage.getItem("fm_live_"+c)))}catch(e){cb(null)}};f();const id=setInterval(f,1000);return()=>clearInterval(id)},
  async addSurvey(r){const o=lg();(o._survey||(o._survey=[])).push({...r,t:Date.now()});ls(o)},
  async listSurvey(){return(lg()._survey||[]).map((r,i)=>({id:String(i),...r}))},
  async addShot(c,r){const o=lg();(o[c].shots||(o[c].shots={}))[newId(10)]={...r,t:Date.now()};try{ls(o)}catch(e){const k=Object.keys(o[c].shots);delete o[c].shots[k[0]];ls(o)}},
  async listShots(c,aid){const w=lg()[c];return w&&w.shots?Object.entries(w.shots).map(([id,r])=>({id,...r})).filter(r=>(r.aids||[]).includes(aid)):[]},
};
export const store=new Proxy({},{get:(_,k)=>(db?fb:local)[k]});

/* ================= 音 ================= */
const SR=16000,MAXSEC=20;
const MU=new Float32Array(256);for(let b=0;b<256;b++){const y=b/127.5-1;MU[b]=Math.sign(y)*(Math.pow(256,Math.abs(y))-1)/255}
export let actx=null;export let playAn=null;let micAn=null,micStream=null;
function setSession(t){try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}}
export function ensureAudio(){if(!actx){setSession("playback");actx=new(window.AudioContext||window.webkitAudioContext)();const b=actx.createBuffer(1,1,22050),s=actx.createBufferSource();s.buffer=b;s.connect(actx.destination);s.start(0)}if(actx.state!=="running")actx.resume();return actx}
export function encodeVoice(buf){
  const ch=buf.numberOfChannels,n=buf.length,src=new Float32Array(n);
  for(let c=0;c<ch;c++){const d=buf.getChannelData(c);for(let i=0;i<n;i++)src[i]+=d[i]/ch}
  const ratio=buf.sampleRate/SR,m=Math.min(Math.floor(n/ratio),SR*(MAXSEC+1)),f=new Float32Array(m);
  for(let i=0;i<m;i++){const a=Math.floor(i*ratio),b=Math.min(n,Math.floor((i+1)*ratio));let s=0;for(let k=a;k<b;k++)s+=src[k];f[i]=s/Math.max(1,b-a)}
  let pk=0;for(let i=0;i<m;i++)pk=Math.max(pk,Math.abs(f[i]));const g=pk>0?Math.min(5,.9/pk):1,u=new Uint8Array(m);
  for(let i=0;i<m;i++){const x=Math.max(-1,Math.min(1,f[i]*g));const y=Math.sign(x)*Math.log(1+255*Math.abs(x))/Math.log(256);u[i]=Math.max(0,Math.min(255,Math.round((y+1)*127.5)))}
  return u;
}
export function decodeVoice(u){ensureAudio();const r=actx.sampleRate/SR,n=Math.max(1,Math.floor(u.length*r)),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0),L=u.length-1;
  for(let i=0;i<n;i++){const x=i/r,a=Math.floor(x),t=x-a;d[i]=MU[u[a]]*(1-t)+MU[u[Math.min(L,a+1)]]*t}return b}
let cur=null;
export function playBuf(buf,vol=1.25){ensureAudio();return new Promise(res=>{if(cur)try{cur.stop()}catch(e){}
  const s=actx.createBufferSource();s.buffer=buf;const g=actx.createGain();g.gain.value=vol;playAn=actx.createAnalyser();playAn.fftSize=512;
  s.connect(g);g.connect(actx.destination);g.connect(playAn);s.onended=()=>{playAn=null;cur=null;res()};s.start();cur=s})}
export function level(){if(!playAn)return 0;const a=new Uint8Array(playAn.fftSize);playAn.getByteTimeDomainData(a);let s=0;for(const v of a)s+=(v-128)*(v-128);return Math.min(1,Math.sqrt(s/a.length)/40)}
export function tone(fs,dur=.1,type="sine",vol=.08,gap=.06,delay=0){if(!actx)return;let t=actx.currentTime+.01+delay;
  for(const f of fs){const o=actx.createOscillator(),g=actx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+dur+.02);t+=gap}}
export function noise(dur,f,vol,type="bandpass",q=1,delay=0,sweep){if(!actx)return;const n=Math.floor(actx.sampleRate*dur),b=actx.createBuffer(1,n,actx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=actx.createBufferSource();s.buffer=b;const fl=actx.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const t=actx.currentTime+delay;if(sweep)fl.frequency.exponentialRampToValueAtTime(sweep,t+dur);
  const g=actx.createGain();g.gain.value=vol;s.connect(fl);fl.connect(g);g.connect(actx.destination);s.start(t)}
export const sfx={
  tap:()=>tone([660],.06,"triangle",.07),ok:()=>tone([523,784],.1,"triangle",.08,.07),
  pick:()=>tone([392,587],.08,"triangle",.08,.05),drop:()=>tone([392,262],.09,"triangle",.08,.05),
  pop:()=>tone([880,1320],.06,"sine",.08,.04),bonk:()=>{noise(.08,700,.5,"lowpass");tone([180],.08,"square",.05)},
  pong:()=>tone([1100],.05,"square",.05),thunk:()=>{noise(.06,500,.5);tone([140],.06,"triangle",.1)},
  swing:()=>noise(.25,500,.3,"bandpass",1,0,2500),cup:()=>tone([1568,2093],.12,"sine",.07,.06),
  clink:()=>tone([2637,3136,2637],.18,"sine",.05,.03),pew:()=>tone([1200],.08,"square",.03),boom:()=>noise(.25,300,.5,"lowpass"),
  engine:()=>{for(let i=0;i<6;i++)noise(.25,120+i*10,.25,"lowpass",1,i*.22)},wave:()=>noise(1.2,600,.12,"lowpass"),
  yay:()=>tone([523,659,784,1047],.16,"triangle",.08,.08),flower:()=>tone([1047,1319],.1,"sine",.06,.06),
  roll:()=>{for(let i=0;i<4;i++)noise(.1,300,.25,"lowpass",1,i*.15)},zzz:()=>tone([330,294],.4,"sine",.04,.35),
};

/* ================= 録音（文字なし：●／■／▶／↺／✓） ================= */
let recorder=null,chunks=[],recT0=0,recTimer=0,recBuf=null,recResolve=null;
function st(s){$("rStart").hidden=s!=="idle";$("rStop").hidden=s!=="rec";$("rDone").hidden=s!=="done";$("rBar").style.visibility=s==="rec"?"visible":"hidden"}
export function recordVoice(opts={}){
  ensureAudio();$("rLabel").innerHTML=opts.label||"";recBuf=null;st("idle");$("rFill").style.width="0";$("rErr").hidden=true;$("rec").hidden=false;
  $("rCancel").hidden=!!opts.required;
  return new Promise(r=>recResolve=r);
}
function release(){if(micStream){micStream.getTracks().forEach(t=>t.stop());micStream=null}micAn=null;setSession("playback");if(actx&&actx.state!=="running")actx.resume()}
export function initRecorderUI(){
  $("rStart").onclick=async()=>{
    ensureAudio();
    try{setSession("play-and-record");micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});if(actx.state!=="running")await actx.resume();
      const s=actx.createMediaStreamSource(micStream);micAn=actx.createAnalyser();micAn.fftSize=512;s.connect(micAn)}catch(e){release();$("rErr").hidden=false;return}
    chunks=[];try{recorder=new MediaRecorder(micStream)}catch(e){release();$("rErr").hidden=false;return}
    recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
    recorder.onstop=async()=>{clearInterval(recTimer);release();
      try{const ab=await new Blob(chunks,{type:recorder.mimeType||"audio/mp4"}).arrayBuffer();recBuf=await new Promise((res,rej)=>actx.decodeAudioData(ab,res,rej));st(recBuf.duration>.3?"done":"idle")}catch(e){st("idle")}};
    recorder.start(250);recT0=performance.now();st("rec");
    recTimer=setInterval(()=>{const s=(performance.now()-recT0)/1000;$("rFill").style.width=Math.min(100,s/MAXSEC*100)+"%";
      if(micAn){const a=new Uint8Array(micAn.fftSize);micAn.getByteTimeDomainData(a);let q=0;for(const v of a)q+=(v-128)*(v-128);$("rStop").style.boxShadow=`0 0 0 ${Math.min(26,Math.sqrt(q/a.length)*1.5)}px rgba(232,69,44,.25)`}
      if(s>=MAXSEC&&recorder.state==="recording")recorder.stop()},80);
  };
  $("rStop").onclick=()=>{if(recorder&&recorder.state==="recording")recorder.stop()};
  $("rPlay").onclick=()=>{if(recBuf)playBuf(recBuf)};
  $("rRetry").onclick=()=>{recBuf=null;st("idle")};
  const end=v=>{if(cur)try{cur.stop()}catch(e){}if(recorder&&recorder.state==="recording"){recorder.onstop=null;recorder.stop();clearInterval(recTimer)}release();$("rec").hidden=true;const r=recResolve;recResolve=null;r&&r(v)};
  $("rOk").onclick=()=>{if(recBuf){sfx.ok();end(encodeVoice(recBuf))}};
  $("rCancel").onclick=()=>end(null);
}
