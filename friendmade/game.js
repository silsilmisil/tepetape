// Friendmade Mimeri：プレイヤー側（横画面）
import {$,store,ensureAudio,decodeVoice,playBuf,level,sfx,isTouch,copy} from "./common.js";
import {WW,WH,BOUND,C,PLACES,HOME,BOARD,WANT,layout,inPlace,blocked,paintWorld,drawMimeri,mimeriTop,drawHand,drawCar,blitIcon,drawIcon,PLAYER_LOOK} from "./world.js";
import {makeGame} from "./events.js";
import {initBoard,openBoard} from "./board.js";

const MYW="friendmade_worlds";
let code=null,worldName="",bg=null,cv,g,W=0,H=0,DPR=1,Z=1,running=false,T=0;
const cam={x:HOME.x,y:HOME.y,z:1};
const pl={x:HOME.x,y:HOME.y+70,dir:1,fx:1,fy:0,walk:0,carry:null,lock:false,flinch:0,heart:0,hop:0,goto:null};
let ais=[],items=[],parts=[],call=null,ev=null,msg=null,rumorN=0,doneMap={};
const pocket={candy:0,flower:0};
const keys=new Set(),stick={on:false,id:null,ox:0,oy:0,dx:0,dy:0};
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const clouds=[0,1,2,3].map(i=>({x:rand(0,WW),y:rand(0,WH),r:rand(260,420),v:rand(10,18)}));
let birds=null,birdT=rand(6,14);

/* ============ はじまり ============ */
export async function start(){
  cv=$("cv");g=cv.getContext("2d");bg=paintWorld();
  addEventListener("resize",resize);resize();initInput();initBoard();initMenu();initMsg();
  const q=new URLSearchParams(location.search).get("w");showTitle(q);
  requestAnimationFrame(loop);
}
function worldsList(){try{return JSON.parse(localStorage.getItem(MYW))||[]}catch(e){return[]}}
function rememberWorld(c,n){const l=worldsList().filter(w=>w.code!==c);l.unshift({code:c,name:n});try{localStorage.setItem(MYW,JSON.stringify(l.slice(0,8)))}catch(e){}}
function showTitle(q){
  $("title").hidden=false;$("hud").hidden=true;const box=$("tCont");box.innerHTML="";
  for(const w of worldsList()){const b=document.createElement("button");b.className="tw";b.textContent=w.name;b.onclick=()=>enter(w.code);box.appendChild(b)}
  $("tName").value="";$("tGo").disabled=true;$("tName").oninput=()=>$("tGo").disabled=!$("tName").value.trim();
  $("tGo").onclick=async()=>{const n=$("tName").value.trim().slice(0,12);if(!n)return;$("tGo").disabled=true;ensureAudio();try{const c=await store.createWorld(n);rememberWorld(c,n);enter(c)}catch(e){$("tGo").disabled=false}};
  if(q)enter(q.toUpperCase());
}
async function enter(c){
  ensureAudio();sfx.ok();const w=await store.getWorld(c).catch(()=>null);if(!w){showTitle();return}
  code=c;worldName=w.name;rememberWorld(c,w.name);try{doneMap=JSON.parse(localStorage.getItem("fm_done_"+c))||{}}catch(e){doneMap={}}
  history.replaceState(null,"","?w="+c);$("title").hidden=true;$("hud").hidden=false;$("menuName").textContent=w.name;$("menuLink").value=joinURL();drawQR($("qrSm"),joinURL(),328);drawQR($("qrLg"),joinURL(),900);
  pl.x=HOME.x;pl.y=HOME.y+60;cam.x=pl.x;cam.y=pl.y;ais=[];items=[];for(let i=0;i<36;i++)spawnItem();
  await refresh();running=true;setInterval(refresh,20000);
}
const joinURL=()=>location.origin+location.pathname+"?join="+code;
async function refresh(){
  let list=[];try{list=await store.listAIs(code)}catch(e){return}
  for(const d of list){const a=ais.find(x=>x.id===d.id);if(a){if((d.updatedAt||0)!==(a.d.updatedAt||0)){a.d=d;a.look=d.look||a.look}}else ais.push(mkAI(d))}
  try{rumorN=(await store.listRumors(code)).length}catch(e){}
}

/* ============ ミメリ ============ */
const wantsOf=a=>[a.d.main,...(a.d.wants||[])].filter(w=>w&&WANT[w.want]);
const groupsOf=a=>a.d.groups||(a.d.group?[a.d.group]:[]);
const isDone=(a,w)=>(doneMap[a.id]||[]).includes(w);
const undone=a=>wantsOf(a).filter(w=>!isDone(a,w.want));
function markDone(a,w){const l=doneMap[a.id]||(doneMap[a.id]=[]);if(!l.includes(w))l.push(w);try{localStorage.setItem("fm_done_"+code,JSON.stringify(doneMap))}catch(e){}}
function mkAI(d){
  const h=hash(d.id);let x=0,y=0;
  for(let k=0;k<40;k++){const an=((h>>(k%20))%628)/100+k,r=110+((h>>3)+k*37)%190;x=HOME.x+Math.cos(an)*r*1.5;y=HOME.y+70+Math.sin(an)*r*.75;if(!blocked(x,y,14))break}
  const a={id:d.id,d,x,y,hx:x,hy:y,look:d.look||{fill:"w",body:"round",eyes:"pair"},walk:0,dir:1,cd:{},act:null,tx:null,ty:null,excl:0,seekCd:rand(3,8),rot:0,squash:0,shake:0,hop:0,inbox:[],state:"idle"};
  if(d.main&&isDone(a,d.main.want))a.state="free";return a;
}
function roomOf(x,y){for(const id in PLACES){const p=PLACES[id];if(p.kind==="room"&&Math.abs(x-p.x)<p.w/2+16&&Math.abs(y-p.y)<p.h/2+16)return id}return null}
function waypoint(a,x,y){
  const ra=roomOf(a.x,a.y),rt=roomOf(x,y);
  if(ra&&ra!==rt){const p=PLACES[ra],by=p.y+p.h/2;return(Math.abs(a.x-p.x)<18&&a.y>by-30)?{x:p.x,y:by+44}:{x:p.x,y:by-24}}
  if(rt&&ra!==rt){const p=PLACES[rt],by=p.y+p.h/2;return(Math.abs(a.x-p.x)<18&&a.y>by-6&&a.y<by+70)?{x:p.x,y:by-24}:{x:p.x,y:by+44}}
  return{x,y};
}
function moveTo(a,x,y,sp,dt){
  const fin=Math.hypot(x-a.x,y-a.y);if(fin<3){a.prog=null;return true}
  const w=waypoint(a,x,y);const tx=w.x,ty=w.y;
  const d=Math.hypot(tx-a.x,ty-a.y);const st=Math.min(d,sp*dt),base=Math.atan2(ty-a.y,tx-a.x);
  a.ghost=Math.max(0,(a.ghost||0)-dt);
  for(const off of[0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4]){const an=base+off,nx=a.x+Math.cos(an)*st,ny=a.y+Math.sin(an)*st;if(a.ghost>0||!blocked(nx,ny,8)||d<14){a.x=nx;a.y=ny;break}}
  if(!a.prog||fin<a.prog.d-24)a.prog={d:fin,t:0};else{a.prog.t+=dt;if(a.prog.t>2.2){a.ghost=.8;a.prog={d:fin,t:0}}}
  a.walk+=dt*sp/40;if(Math.abs(tx-a.x)>2)a.dir=tx>a.x?1:-1;return fin<6;
}
/* ---- 声 ---- */
const vcache={};let talking=null;
async function getVoice(id){if(!vcache[id])vcache[id]=store.loadVoice(code,id).then(u=>decodeVoice(u));return vcache[id]}
async function speak(a,id){if(!id)return;try{const b=await getVoice(id);talking=a;await playBuf(b)}catch(e){}talking=null}
function give(a,m,src){if(!m)return;if(m.type==="voice"&&!m.voice)return;if(m.type==="text"&&!m.text)return;if(a.inbox.some(x=>x.src===src))return;a.inbox.push({m,src});sfx.flower()}
const msgOf=w=>w.msg||(w.voice?{type:"voice",voice:w.voice}:null);

/* ---- ルーティン ---- */
function routines(a,dt,carried){
  if(ev||a.act||talking===a)return;
  for(const r of a.d.routines||[]){if(r.type==="gesture")continue;const k=r.type+(r.param||"");
    if(a.cd[k]===undefined)a.cd[k]=rand(2,7);a.cd[k]-=dt;if(a.cd[k]>0)continue;
    const act=tryRoutine(a,r,carried);a.cd[k]=act?rand(12,22):rand(2,4);if(act){a.act={...act,r,t:0};return}}
}
function tryRoutine(a,r,carried){
  switch(r.type){
    case"candy":case"flower":{let best=null,bd=carried?110:300;for(const it of items)if(it.type===r.type&&!it.gone&&!it.held){const d=dist(it,a);if(d<bd){bd=d;best=it}}if(!best)return null;best.held=a;return{kind:"fetch",item:best,phase:carried?"grab":"go"}}
    case"hit":return{kind:"hit",phase:carried?"bonk":"go"};
    case"roll":{if(carried){pl.carry=null;a.x=pl.x+pl.dir*28;a.y=pl.y+6;if(blocked(a.x,a.y))a.x=pl.x;sfx.drop()}return{kind:"roll",dir:Math.random()<.5?-1:1}}
    case"shout":if(!r.voice)return null;speak(a,r.voice);return{kind:"shout",spoke:true};
    case"hitOther":{const lim=carried?90:320;let tg=null;
      if(r.param&&r.param.startsWith("g:")){const gn=r.param.slice(2);let bd=lim;for(const x of ais)if(x!==a&&!x.inScene&&groupsOf(x).includes(gn)&&pl.carry!==x){const d=dist(x,a);if(d<bd){bd=d;tg=x}}}
      else tg=ais.find(x=>x.id===r.param);
      if(!tg||tg===a||tg.inScene||pl.carry===tg||dist(tg,a)>lim)return null;return{kind:"hitOther",target:tg,phase:carried?"bonk":"go"}}
  }return null;
}
function endAct(a){const act=a.act;a.act=null;a.rot=0;if(act&&!act.spoke&&act.r.voice)give(a,{type:"voice",voice:act.r.voice},"r:"+act.r.type)}
function runAct(a,dt){
  const act=a.act;act.t+=dt;const carried=pl.carry===a;
  switch(act.kind){
    case"fetch":{const it=act.item;
      if(act.phase==="go"){if(carried){act.phase="grab";break}moveTo(a,it.x,it.y,190,dt);if(dist(a,it)<16){it.gone=true;act.phase="back";sfx.pick()}if(act.t>9){it.held=null;endAct(a)}}
      else if(act.phase==="grab"){it.gone=true;act.fx=it.x;act.fy=it.y;act.phase="give";act.t=0;sfx.pick()}
      else if(act.phase==="back"){if(carried){act.phase="give";act.t=0;break}moveTo(a,pl.x-pl.dir*22,pl.y+4,200,dt);if(dist(a,pl)<34||act.t>10){act.phase="give";act.t=0;act.fx=a.x;act.fy=a.y-50}}
      else if(act.phase==="give"){if(act.fx===undefined){act.fx=a.x;act.fy=a.y-50}if(act.t>.55){pocket[it.type]++;sfx.pop();pl.heart=1.2;updPocket();endAct(a)}}
      break}
    case"hit":if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,pl.x-pl.dir*24,pl.y+2,230,dt);if(dist(a,pl)<32){act.phase="bonk";act.t=0}if(act.t>6)endAct(a)}
      else{if(!act.hit&&act.t>.2){act.hit=1;sfx.bonk();pl.flinch=.5}if(act.t>.7)endAct(a)}break;
    case"roll":if(act.t<.05)sfx.roll();a.rot+=dt*12*act.dir;{const nx=a.x+act.dir*45*dt;if(!blocked(nx,a.y,8))a.x=nx}if(act.t>2.2)endAct(a);break;
    case"shout":a.shake=1;if(act.t>1.4&&talking!==a)endAct(a);break;
    case"hitOther":{const tg=act.target;if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,tg.x-24,tg.y+2,230,dt);if(dist(a,tg)<34){act.phase="bonk";act.t=0}if(act.t>7)endAct(a)}
      else{if(!act.hit&&act.t>.2){act.hit=1;sfx.bonk();tg.squash=1}if(act.t>.8)endAct(a)}break}
  }
}

/* ---- 呼びかけ（到着 → ！ → 持ち場へ → ぴょんぴょん → 黄色い所） ---- */
function startCall(a,w){
  if(call||ev)return;const lay=layout(WANT[w.want].place);
  const withG=(w.with||[]).filter(Boolean);let mem=[a];
  if(withG.length)for(const x of ais){if(x===a||mem.length>=5)continue;if(groupsOf(x).some(gn=>withG.includes(gn)))mem.push(x)}
  call={owner:a,w,mem,lay,place:WANT[w.want].place,t:0,seats:withG.length&&mem.length===1?Math.min(withG.length,3):0};
  mem.forEach((m,i)=>{m.slot=lay.m[i];});
  a.act=null;a.excl=.8;a.state="slot";a.hop=.3;sfx.pop();
  for(const m of mem){if(m===a||pl.carry===m)continue;const ok=(m.d.joins||[]).some(j=>j.aid===a.id&&j.want===w.want);if(ok){m.prevState=m.state;m.act=null;m.state="slot";m.excl=.9}}
}
function cancelCall(){if(!call)return;for(const m of call.mem){if(["slot","beckon"].includes(m.state))m.state=m.d.main&&isDone(m,m.d.main.want)?"free":"idle";m.slot=null}call=null}
function callReady(){return call&&call.mem.every(m=>m.state==="beckon"&&pl.carry!==m)&&!call.seats}
function updCall(dt){
  if(!call)return;call.t+=dt;
  for(const m of call.mem){if(pl.carry===m)continue;if(m.state!=="slot"&&m.state!=="beckon"&&inPlace(call.place,m.x,m.y)&&!m.act){m.state="slot";m.excl=.5}}
  if(call.t>60&&!dist2pl(call.lay.pl,400))cancelCall();
  if(callReady()&&Math.hypot(pl.x-call.lay.pl.x,pl.y-call.lay.pl.y)<30&&!pl.carry)startEvent();
}
const dist2pl=(p,r)=>Math.hypot(pl.x-p.x,pl.y-p.y)<r;

/* ============ 遊び ============ */
function startEvent(){
  const c=call;call=null;pl.goto=null;pl.lock=true;
  const id=c.w.want;const looks=c.mem.map(m=>m.look);
  const game=makeGame(id,{id,lay:c.lay,place:PLACES[c.place],n:c.mem.length,parts,looks});
  ev={c,id,mem:c.mem,owner:c.owner,game,phase:"in",dark:0,t:0,gi:0,gt:0,gest:[],shot:false};
  for(const m of c.mem){m.inScene=true;m.act=null;m.rot=0;for(const r of m.d.routines||[])if(r.type==="gesture")ev.gest.push({m,k:r.param||"five",voice:r.voice})}
  pl.x=c.lay.pl.x;pl.y=c.lay.pl.y;sfx.ok();
}
function updEvent(dt){
  const e=ev;e.t+=dt;
  if(e.phase==="in"){e.dark=Math.min(1,e.dark+dt/1.3);if(e.dark>=1)e.phase="play"}
  if(e.phase==="in"||e.phase==="play"){if(e.phase==="play"){e.game.update(dt);if(!e.shot&&e.game.snapAt!==null&&e.game.t>=e.game.snapAt)snap();if(e.game.done){e.phase=e.game.screen||!e.gest.length?"out":"gest";e.gt=0;if(!e.shot)snap()}}}
  else if(e.phase==="gest"){e.gt+=dt;const q=e.gest[e.gi];
    if(!q.fx&&e.gt>.5){q.fx=1;if(q.k==="hit"){sfx.bonk();pl.flinch=.5}else if(q.k==="five"){sfx.pop();burstAt(gestMid(q),"#f5c518",16)}else if(q.k==="shake"){sfx.tap();setTimeout(sfx.tap,170);setTimeout(sfx.tap,340)}else sfx.ok()}
    if(e.gt>1.7){e.gi++;e.gt=0;if(e.gi>=e.gest.length)e.phase="out"}}
  else if(e.phase==="out"){e.dark=Math.max(0,e.dark-dt/1.1);if(e.dark<=0)endEvent()}
}
function endEvent(){
  const e=ev;ev=null;pl.lock=false;const ps=e.game.ps;
  if(!e.game.screen){pl.x=ps.pl.x;pl.y=ps.pl.y}
  e.mem.forEach((m,i)=>{m.inScene=false;m.slot=null;const p=ps.m[i];if(p&&!e.game.screen){m.x=p.x;m.y=p.y}
    const mine=wantsOf(m).find(w=>w.want===e.id);if(mine){markDone(m,e.id);give(m,msgOf(mine),e.id)}
    if(m.state!=="free"&&m.d.main&&isDone(m,m.d.main.want)){m.state="free";m.hx=m.x;m.hy=m.y;burstAt({x:m.x,y:m.y-40},["#e8452c","#fff","#f5c518","#4fa8e0"],40);sfx.yay();m.hop=.6}
    else if(m.state!=="free")m.state="idle";m.seekCd=rand(20,32);m.tx=null});
}
function snap(){
  if(!ev||ev.shot)return;ev.shot=true;
  try{const c=document.createElement("canvas");const w=640,h=Math.round(640*H/W);c.width=w;c.height=h;c.getContext("2d").drawImage(cv,0,0,w,h);const img=c.toDataURL("image/jpeg",.62);
    store.addShot(code,{aids:ev.mem.map(m=>m.id),want:ev.id,img}).catch(()=>{})}catch(err){}
}
function gestMid(q){const ps=ev.game.ps,i=ev.mem.indexOf(q.m),m=ps.m[i]||ps.m[0];return{x:(ps.pl.x+m.x)/2,y:ps.pl.y-40}}
function burstAt(p,col,n=14){for(let i=0;i<n;i++)parts.push({x:p.x,y:p.y,vx:rand(-150,150),vy:rand(-240,-40),life:rand(.6,1.3),c:Array.isArray(col)?col[i%col.length]:col,r:rand(2,4)})}

/* ============ メッセージ（糸・手紙） ============ */
function initMsg(){
  const mc=$("mcv");mc.addEventListener("pointerdown",e=>{e.preventDefault();ensureAudio();if(msg&&msg.phase==="tie")untie()});
  $("mBack").onclick=closeMsg;
  $("mReplyBtn").onclick=()=>{$("mBtns").hidden=true;$("mReply").hidden=false;$("mIn").value="";$("mSend").disabled=true;$("mIn").focus()};
  $("mIn").oninput=()=>$("mSend").disabled=!$("mIn").value.trim();
  $("mSend").onclick=async()=>{const t=$("mIn").value.trim().slice(0,20);if(!t)return;$("mSend").disabled=true;try{await store.addReply(code,{aid:msg.a.id,src:msg.item.src,text:t})}catch(e){}
    $("mReply").hidden=true;const pl=$("mPlane");pl.hidden=false;pl.classList.remove("go");void pl.offsetWidth;pl.classList.add("go");sfx.swing();setTimeout(()=>{pl.hidden=true;closeMsg()},1100)};
}
function openMsg(a){
  const item=a.inbox[0];if(!item)return;ensureAudio();sfx.tap();
  msg={a,item,phase:"tie",t:0,dark:0,gray:0};$("msg").hidden=false;$("mBtns").hidden=true;$("mReply").hidden=true;$("mLetter").hidden=true;$("mLetter").classList.remove("open");$("mPlane").hidden=true;
}
function untie(){
  msg.phase="untie";msg.t=0;sfx.swing();
  const it=msg.item.m;
  if(it.type==="voice"){setTimeout(async()=>{if(!msg)return;msg.phase="play";await speak(msg.a,it.voice);if(msg){msg.phase="after";$("mBtns").hidden=false}},1100)}
  else{setTimeout(()=>{if(!msg)return;msg.phase="letter";const L=$("mLetter");L.querySelector("p").textContent=it.text;L.hidden=false;requestAnimationFrame(()=>L.classList.add("open"));setTimeout(()=>{if(msg){msg.phase="after";$("mBtns").hidden=false}},1600)},700)}
}
function closeMsg(){if(!msg)return;const a=msg.a;a.inbox.shift();msg=null;$("msg").hidden=true;$("mLetter").classList.remove("open")}
function drawMsg(dt){
  if(!msg)return;msg.t+=dt;const c=$("mcv"),D=DPR;if(c.width!==W*D){c.width=W*D;c.height=H*D}const q=c.getContext("2d");q.setTransform(D,0,0,D,0,0);q.clearRect(0,0,W,H);
  msg.gray=Math.min(1,msg.gray+dt*3);const toDark=msg.phase==="tie"?0:Math.min(1,(msg.phase==="untie"?msg.t/.9:1));msg.dark=toDark;
  q.fillStyle=`rgba(70,70,70,${.5*msg.gray*(1-msg.dark)})`;q.fillRect(0,0,W,H);q.fillStyle=`rgba(0,0,0,${msg.dark})`;q.fillRect(0,0,W,H);
  const isVoice=msg.item.m.type==="voice",cx=W/2,cy=H/2,sw=Math.sin(T*1.3)*4;
  if(isVoice&&(msg.phase==="tie"||msg.phase==="untie")){
    const u=msg.phase==="untie"?Math.min(1,msg.t/.9):0;q.lineCap="round";q.strokeStyle="#f4efe6";q.lineWidth=3;
    // 上の糸
    q.beginPath();q.moveTo(cx,-10);q.quadraticCurveTo(cx+sw,cy*.5,cx+sw*.6,cy-14-u*cy*1.2);q.stroke();
    // 下の糸
    q.globalAlpha=1-u;q.beginPath();q.moveTo(cx+sw*.6,cy+14+u*H*.5);q.quadraticCurveTo(cx+sw*.4-8,cy+60+u*H*.5,cx+sw*.2+4,cy+110+u*H*.5);q.stroke();
    // 結び目
    const k=1+u*1.4;q.lineWidth=3;q.beginPath();q.ellipse(cx+sw*.6-10*k,cy,12*k,7*k,-.5,0,7);q.ellipse(cx+sw*.6+10*k,cy,12*k,7*k,.5,0,7);q.stroke();q.fillStyle="#f4efe6";q.beginPath();q.arc(cx+sw*.6,cy,5*(1-u),0,7);q.fill();q.globalAlpha=1;
    if(msg.phase==="tie"){q.strokeStyle=`rgba(255,255,255,${.25+.2*Math.sin(T*4)})`;q.lineWidth=2;q.beginPath();q.arc(cx+sw*.6,cy,34+Math.sin(T*4)*3,0,7);q.stroke()}
  }
  if(!isVoice&&(msg.phase==="tie"||msg.phase==="untie")){const u=msg.phase==="untie"?Math.min(1,msg.t/.7):0;q.save();q.translate(cx,cy+sw);q.fillStyle="#fbf6ea";q.strokeStyle="#d8cdb4";q.lineWidth=2;q.beginPath();q.roundRect(-70,-46,140,92,6);q.fill();q.stroke();
    q.fillStyle="#efe6d0";q.beginPath();q.moveTo(-70,-46);q.lineTo(0,10-u*80);q.lineTo(70,-46);q.closePath();q.fill();q.stroke();q.fillStyle=C.shu;q.beginPath();q.arc(0,4-u*60,9,0,7);q.fill();q.restore()}
  if(msg.phase==="play"||msg.phase==="after"&&isVoice){const lv=msg.phase==="play"?level():0;const gx=W,gy=H/2,r=H*.9;const gr=q.createRadialGradient(gx,gy,0,gx,gy,r);gr.addColorStop(0,`rgba(255,255,255,${.12+lv*.55})`);gr.addColorStop(.5,`rgba(255,255,255,${.04+lv*.15})`);gr.addColorStop(1,"rgba(255,255,255,0)");q.fillStyle=gr;q.fillRect(0,0,W,H)}
}

/* ============ 入力 ============ */
function initInput(){
  addEventListener("keydown",e=>{if(["INPUT","TEXTAREA"].includes(e.target.tagName))return;const k=e.key.toLowerCase();keys.add(k);if([" ","enter","z","e"].includes(k)){e.preventDefault();if(!e.repeat)action()}if(e.key.startsWith("Arrow"))e.preventDefault()});
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));addEventListener("blur",()=>keys.clear());
  const st=$("stick");
  cv.addEventListener("pointerdown",e=>{if(!running)return;ensureAudio();const w=toWorld(e.clientX,e.clientY);
    if(ev){if(ev.phase==="play"){if(ev.game.click&&!ev.game.screen)ev.game.click(w);else ev.game.press()}return}
    const a=aiAt(w);if(a&&a.inbox.length&&!msgOpen()){openMsg(a);return}
    if(e.pointerType==="mouse"){if(a&&dist(a,pl)<70){action(a);return}pl.goto=w;return}
    if(e.clientX<innerWidth*.55&&!stick.on){stick.on=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.dx=stick.dy=0;st.hidden=false;st.style.left=e.clientX+"px";st.style.top=e.clientY+"px";$("knob").style.transform="translate(-50%,-50%)"}});
  addEventListener("pointermove",e=>{if(stick.on&&e.pointerId===stick.id){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}stick.dx=dx/m;stick.dy=dy/m;$("knob").style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`}});
  const up=e=>{if(stick.on&&e.pointerId===stick.id){stick.on=false;stick.dx=stick.dy=0;st.hidden=true}};addEventListener("pointerup",up);addEventListener("pointercancel",up);
  $("aBtn").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();ensureAudio();action()});
  $("aBtn").hidden=!isTouch;
}
const msgOpen=()=>!!msg||!$("board").hidden||!$("menu").hidden||!$("qrBig").hidden;
function toWorld(sx,sy){return{x:cam.x+(sx-W/2)/(Z*cam.z),y:cam.y+(sy-H/2)/(Z*cam.z)}}
function aiAt(w){let best=null,bd=34;for(const a of ais){if(a.inScene)continue;const top=mimeriTop(a.look);const d=Math.hypot(a.x-w.x,(a.y+top*.5)-w.y);if(d<bd){bd=d;best=a}}return best}
function interactTarget(){
  if(ev)return{kind:"ev"};if(pl.carry)return{kind:"drop"};
  let best=null,bd=54;for(const a of ais){if(a.inScene||(a.act&&a.act.kind==="roll"))continue;const d=dist(a,pl);if(d<bd){bd=d;best=a}}
  if(best)return best.inbox.length?{kind:"msg",a:best}:{kind:"ai",a:best};
  if(Math.hypot(pl.x-BOARD.x,pl.y-BOARD.y)<70)return{kind:"board"};
  if(call&&call.seats){for(let i=1;i<=call.seats;i++){const s=call.lay.m[i];if(Math.hypot(pl.x-s.x,pl.y-s.y)<50)return{kind:"seat"}}}
  return null;
}
function action(force){
  if(!running||msgOpen())return;
  if(ev){if(ev.phase==="play")ev.game.press();return}
  const it=force?{kind:"ai",a:force}:interactTarget();if(!it)return;
  if(it.kind==="msg"){openMsg(it.a);return}
  if(it.kind==="drop"){const a=pl.carry;pl.carry=null;let x=pl.x+pl.dir*26,y=pl.y+4;if(blocked(x,y,8)){x=pl.x;y=pl.y+2}a.x=x;a.y=y;a.squash=.6;sfx.drop();
    if(call&&call.mem.includes(a)){if(inPlace(call.place,a.x,a.y)){a.state="slot";a.excl=.5}return}
    const ws=undone(a).concat(wantsOf(a).filter(w=>isDone(a,w.want)));ws.sort((x,y)=>(x===a.d.main?-1:0)-(y===a.d.main?-1:0));
    for(const w of ws)if(inPlace(WANT[w.want].place,a.x,a.y)){startCall(a,w);return}
    if(a.state!=="idle")a.state="free";return}
  if(it.kind==="ai"){const a=it.a;if(a.act){if(a.act.item)a.act.item.held=null;a.act=null;a.rot=0}
    if(call&&call.owner===a)cancelCall();else if(call&&call.mem.includes(a)&&a.state!=="idle"){a.state=a.d.main&&isDone(a,a.d.main.want)?"free":"idle"}
    pl.carry=a;a.hop=.3;sfx.pick();a.tx=null;return}
  if(it.kind==="board"){openBoard({code,viewerGroups:null,canPost:false,groups:[]});return}
  if(it.kind==="seat"){openMenu(true);return}
}

/* ============ メニュー・HUD ============ */
function initMenu(){
  $("menuBtn").onclick=()=>openMenu(false);$("menuClose").onclick=()=>{$("menu").hidden=true};
  $("menuCopy").onclick=()=>copy($("menuLink").value,()=>{$("menuCopy").classList.add("done");sfx.ok();setTimeout(()=>$("menuCopy").classList.remove("done"),1500)});
  $("menuBoard").onclick=()=>{$("menu").hidden=true;openBoard({code,viewerGroups:null,canPost:false,groups:[]})};
  $("menuTitle").onclick=()=>{location.href=location.pathname};
  $("menuQR").onclick=()=>{$("qrBig").hidden=false;sfx.pop()};$("qrBig").onclick=()=>{$("qrBig").hidden=true};
  const mc=$("menuIcon"),q=mc.getContext("2d");mc.width=120;mc.height=80;q.scale(2,2);drawIcon(q,"group",30,22,1.3);
}
function drawQR(c,text,px){
  if(!window.qrcode)return;const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount(),m=2,cell=Math.floor(px/(n+m*2));c.width=c.height=cell*(n+m*2);
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.fillStyle=C.ink;
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect((k+m)*cell,(r+m)*cell,cell,cell);
}
function openMenu(focus){$("menu").hidden=false;sfx.pop();if(focus)$("menuLink").select()}
function updPocket(){for(const k of["candy","flower"]){const e=$("pk_"+k);e.hidden=!pocket[k];e.querySelector("b").textContent=pocket[k]}}
let todoKey="";
function updTodo(){
  const a=pl.carry,u=a?undone(a):[];const key=a?a.id+":"+u.map(w=>w.want).join(","):"";if(key===todoKey)return;todoKey=key;
  const el=$("todo");if(!a||!u.length){el.hidden=true;return}el.hidden=false;$("todoN").textContent=u.length;
  const box=$("todoIcons");box.innerHTML="";for(const w of u){const c=document.createElement("canvas");c.width=c.height=64;const q=c.getContext("2d");q.drawImage(window.__iconSprite(w.want),0,0,64,64);box.appendChild(c)}
}

/* ============ アイテム ============ */
function spawnItem(type){type=type||(Math.random()<.5?"candy":"flower");
  for(let k=0;k<40;k++){const x=rand(BOUND.x0+40,BOUND.x1-40),y=rand(BOUND.y0+40,BOUND.y1-40);if(blocked(x,y,10))continue;if(Object.keys(PLACES).some(id=>inPlace(id,x,y)))continue;items.push({type,x,y,ph:Math.random()*6});return}}

/* ============ ループ ============ */
function resize(){DPR=Math.min(1.5,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+"px";cv.style.height=H+"px";Z=Math.max(.8,Math.min(1.9,Math.min(H/420,W/700)));$("rotate").hidden=!(isTouch&&H>W)}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;if(running&&!msg)update(dt);if(running&&msg)updEvParts(dt);draw();drawMsg(dt);requestAnimationFrame(loop)}
function updEvParts(dt){for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;p.life-=dt}parts=parts.filter(p=>p.life>0)}
function update(dt){
  pl.flinch=Math.max(0,pl.flinch-dt);pl.heart=Math.max(0,pl.heart-dt);pl.hop=Math.max(0,pl.hop-dt);
  if(!pl.lock&&$("board").hidden&&$("menu").hidden){
    let vx=0,vy=0;if(keys.has("arrowleft")||keys.has("a"))vx--;if(keys.has("arrowright")||keys.has("d"))vx++;if(keys.has("arrowup")||keys.has("w"))vy--;if(keys.has("arrowdown")||keys.has("s"))vy++;
    if(stick.on){vx=stick.dx;vy=stick.dy}if(vx||vy)pl.goto=null;
    if(pl.goto){const dx=pl.goto.x-pl.x,dy=pl.goto.y-pl.y,l=Math.hypot(dx,dy);if(l<6)pl.goto=null;else{vx=dx/l;vy=dy/l}}
    const l=Math.hypot(vx,vy);if(l>1){vx/=l;vy/=l}const sp=pl.carry?190:235;
    if(l>.1){const nx=pl.x+vx*sp*dt,ny=pl.y+vy*sp*dt;let mv=false;if(!blocked(nx,pl.y,9)){pl.x=nx;mv=true}if(!blocked(pl.x,ny,9)){pl.y=ny;mv=true}if(!mv)pl.goto=null;pl.walk+=dt*Math.min(1,l)*5.5;if(Math.abs(vx)>.1)pl.dir=vx>0?1:-1;const k=Math.hypot(vx,vy);pl.fx=vx/k;pl.fy=vy/k}
    else pl.walk=0;
  }
  for(const a of ais)updAI(a,dt);updCall(dt);if(ev)updEvent(dt);
  for(const it of items)it.ph+=dt;if(items.filter(i=>!i.gone).length<36&&Math.random()<dt*.5)spawnItem();items=items.filter(i=>!i.gone||i.held);
  updEvParts(dt);
  for(const c of clouds){c.x+=c.v*dt;c.y+=c.v*.4*dt;if(c.x-c.r>WW)c.x=-c.r;if(c.y-c.r>WH)c.y=-c.r}
  birdT-=dt;if(birdT<=0&&!birds){birdT=rand(14,26);const y=rand(BOUND.y0,BOUND.y1),dirx=Math.random()<.5?1:-1;birds={x:dirx>0?cam.x-900:cam.x+900,y,dx:dirx*170,dy:rand(-40,40),n:3+Math.floor(rand(0,4)),t:0}}
  if(birds){birds.t+=dt;birds.x+=birds.dx*dt;birds.y+=birds.dy*dt;if(birds.t>12)birds=null}
  // カメラ
  let fx=pl.x,fy=pl.y-20,tz=1;if(ev){const p=ev.game.ps;fx=PLACES[ev.c.place].x;fy=PLACES[ev.c.place].y+10;tz=1.18}
  const k=Math.min(1,dt*4.5);cam.x+=(fx-cam.x)*k;cam.y+=(fy-cam.y)*k;cam.z+=(tz-cam.z)*Math.min(1,dt*2);
  const ZZ=Z*cam.z,hw=W/2/ZZ,hh=H/2/ZZ;cam.x=Math.max(hw,Math.min(WW-hw,cam.x));cam.y=Math.max(hh,Math.min(WH-hh,cam.y));
  $("aBtn").classList.toggle("hot",!!interactTarget()||(ev&&ev.phase==="play"));updTodo();
}
function updAI(a,dt){
  a.excl=Math.max(0,a.excl-dt);a.squash=Math.max(0,a.squash-dt*2.5);a.shake=Math.max(0,a.shake-dt*1.5);a.hop=Math.max(0,a.hop-dt);
  if(a.inScene)return;
  if(pl.carry===a){if(a.act)runAct(a,dt);if(pl.carry===a){a.x=pl.x;a.y=pl.y+1;routines(a,dt,true)}return}
  if(a.act){runAct(a,dt);return}
  const dp=dist(a,pl);
  if(a.state==="slot"){if(a.excl>0)return;if(moveTo(a,a.slot.x,a.slot.y,200,dt)){a.state="beckon";a.dir=pl.x>a.x?1:-1}return}
  if(a.state==="beckon"){a.dir=pl.x>a.x?1:-1;if(call&&call.owner===a||callReady())a.beck=(a.beck||0)+dt;return}
  if(a.state==="idle"){if(dp<200&&Math.abs(pl.x-a.x)>6)a.dir=pl.x>a.x?1:-1;return}
  a.seekCd-=dt;
  if(dp<260&&a.seekCd<=0&&!call&&!ev){const ws=wantsOf(a);if(ws.length){const w=ws[Math.floor(Math.random()*ws.length)];a.seekCd=rand(30,45);startCall(a,w);return}}
  if(dp<160)routines(a,dt,false);
  if(a.tx===null||Math.random()<.002){for(let k=0;k<8;k++){const x=a.hx+rand(-140,140),y=a.hy+rand(-90,90);if(!blocked(x,y,8)){a.tx=x;a.ty=y;break}}}
  if(a.tx!==null&&moveTo(a,a.tx,a.ty,55,dt))a.tx=null;
}

/* ============ 描く ============ */
function draw(){
  g.setTransform(DPR,0,0,DPR,0,0);
  if(!running){g.fillStyle="#fff";g.fillRect(0,0,W,H);const z=Math.max(W/1500,H/1000);g.save();g.translate(W/2,H/2);g.scale(z,z);const ox=Math.sin(T*.05)*120;g.drawImage(bg,WW/2-750+ox,WH/2-500,1500,1000,-750,-500,1500,1000);g.restore();return}
  const ZZ=Z*cam.z;g.save();g.translate(W/2,H/2);g.scale(ZZ,ZZ);g.translate(-cam.x,-cam.y);
  const vw=W/ZZ,vh=H/ZZ,vx=Math.max(0,cam.x-vw/2-2),vy=Math.max(0,cam.y-vh/2-2),vw2=Math.min(WW-vx,vw+4),vh2=Math.min(WH-vy,vh+4);
  g.drawImage(bg,vx,vy,vw2,vh2,vx,vy,vw2,vh2);
  const vis=o=>o.x>vx-80&&o.x<vx+vw+80&&o.y>vy-80&&o.y<vy+vh+140;
  // 掲示板の付箋
  {const cs=["#fff59a","#ffc9d6","#bfeaff","#cff5b8"];for(let i=0;i<Math.min(10,rumorN);i++){g.fillStyle=cs[i%4];g.save();g.translate(BOARD.x-24+(i%5)*12,BOARD.y-56+Math.floor(i/5)*14);g.rotate((i*1.7%1-.5)*.4);g.fillRect(-5,-5,10,10);g.restore()}}
  // 車（ガレージ）
  if(!(ev&&ev.game.screen&&ev.phase!=="in"))drawCar(g,PLACES.garage.x,PLACES.garage.y,0);
  // 呼びかけ：黄色い所・空席
  if(call){const p=call.lay.pl;if(callReady()){const k=.5+.5*Math.sin(T*6);const gr=g.createRadialGradient(p.x,p.y,2,p.x,p.y,40);gr.addColorStop(0,`rgba(255,230,90,${.75})`);gr.addColorStop(1,"rgba(255,230,90,0)");g.fillStyle=gr;g.beginPath();g.ellipse(p.x,p.y,44,22,0,0,7);g.fill();g.strokeStyle=`rgba(255,215,40,${.6+.4*k})`;g.lineWidth=3.5;g.beginPath();g.ellipse(p.x,p.y,24+k*4,11+k*2,0,0,7);g.stroke()}
    for(let i=1;i<=call.seats;i++){const s=call.lay.m[i];g.save();g.globalAlpha=.5+.25*Math.sin(T*3);g.setLineDash([4,4]);g.strokeStyle="#fff";g.lineWidth=2.5;g.beginPath();g.ellipse(s.x,s.y-18,14,16,0,0,7);g.stroke();g.setLineDash([]);g.lineWidth=3;g.beginPath();g.moveTo(s.x-6,s.y-18);g.lineTo(s.x+6,s.y-18);g.moveTo(s.x,s.y-24);g.lineTo(s.x,s.y-12);g.stroke();g.restore()}}
  // 物と キャラを y順に
  const L=[];
  for(const it of items)if(!it.gone&&vis(it))L.push({y:it.y,f:()=>{blitIcon(g,it.type,it.x,it.y-6+Math.sin(it.ph*2)*1.5,.36)}});
  L.push({y:pl.y,f:drawPl});
  for(const a of ais){if(a.inScene||pl.carry===a||!vis(a))continue;L.push({y:a.y,f:()=>drawAI(a)})}
  L.sort((p,q)=>p.y-q.y);for(const o of L)o.f();
  // 雲の影・鳥の影
  for(const c of clouds){if(!vis({x:c.x,y:c.y})&&Math.abs(c.x-cam.x)>vw/2+c.r&&Math.abs(c.y-cam.y)>vh/2+c.r)continue;const gr=g.createRadialGradient(c.x,c.y,c.r*.2,c.x,c.y,c.r);gr.addColorStop(0,"rgba(20,60,40,.10)");gr.addColorStop(1,"rgba(20,60,40,0)");g.fillStyle=gr;g.fillRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2)}
  if(birds){g.fillStyle="rgba(20,70,30,.35)";for(let i=0;i<birds.n;i++){const bx=birds.x-i*40*Math.sign(birds.dx)+(i%2)*14,by=birds.y+i*26-(i%2)*30,fl=Math.sin(T*10+i)*.4;g.save();g.translate(bx,by);g.scale(Math.sign(birds.dx),1);g.beginPath();g.moveTo(8,0);g.lineTo(-2,-10-fl*6);g.lineTo(-4,0);g.lineTo(-2,10+fl*6);g.closePath();g.fill();g.restore()}}
  // 探索の光（抱えているとき）
  if(pl.carry&&!ev)drawGuide(vx,vy,vw,vh);
  // 頭の上
  for(const a of ais)if(!a.inScene)drawOver(a);
  // 遊び：暗転 → 浮かぶ
  if(ev){g.fillStyle=`rgba(0,0,0,${ev.dark*.94})`;g.fillRect(vx-10,vy-10,vw+20,vh+20);
    if(!ev.game.screen&&ev.dark>0)drawEventFloat();}
  for(const p of parts){g.globalAlpha=Math.min(1,p.life*2);g.fillStyle=p.c;g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}g.globalAlpha=1;
  // 光る輪（できること）
  const it=!ev&&interactTarget();if(it&&!isTouch&&(it.kind==="ai"||it.kind==="msg"||it.kind==="board")){const x=it.a?it.a.x:BOARD.x,y=it.a?it.a.y:BOARD.y;g.strokeStyle=`rgba(255,255,255,${.5+.4*Math.sin(T*6)})`;g.lineWidth=2.5;g.beginPath();g.ellipse(x,y,22,8,0,0,7);g.stroke()}
  g.restore();
  if(ev&&ev.game.screen&&ev.phase!=="in"){g.save();g.globalAlpha=ev.phase==="out"?ev.dark:1;ev.game.screenDraw(g,W,H);g.restore()}
  else if(ev&&ev.game.screen&&ev.phase==="in"&&ev.dark>.95){ev.game.screenDraw(g,W,H)}
}
function drawEventFloat(){
  const e=ev,gm=e.game,ps=gm.ps;g.save();g.globalAlpha=Math.min(1,e.dark*1.2);
  gm.under(g);
  const L=[{y:ps.pl.y,f:()=>drawPose(ps.pl,PLAYER_LOOK,"r",true)}];
  e.mem.forEach((m,i)=>{const p=ps.m[i];if(p)L.push({y:p.y,f:()=>drawPose(p,m.look,m.look.fill,false,m)})});
  L.sort((a,b)=>a.y-b.y);for(const o of L)o.f();
  gm.over(g);
  if(e.phase==="gest")drawGesture();
  g.restore();
}
function drawPose(p,look,fill,isPl,m){
  let x=p.x,y=p.y;const hop=p.hop>0?Math.abs(Math.sin(p.hop*12))*10:0;
  let dir=p.dir===undefined?1:p.dir;if(isPl&&ev)dir=1;
  if(ev&&ev.phase==="gest"&&!isPl){const q=ev.gest[ev.gi];if(q&&q.m===m){const t=ev.gt,u=Math.min(1,t/.4),tx=ev.game.ps.pl.x+30,ty=ev.game.ps.pl.y+2;x=x+(tx-x)*u;y=y+(ty-y)*u;dir=-1}}
  const lv=(!isPl&&talking===m)?level():0;
  drawMimeri(g,x,y-hop-lv*6,look,{lx:dir*.7,ly:0,squash:p.squash||0,noShadow:false,closed:!isPl&&ev&&ev.id==="kotatsu"&&Math.sin(T*.7+x)>.6});
  if(isPl&&pl.flinch>0){g.strokeStyle=C.shu;g.lineWidth=2.5;for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(x+Math.cos(a-1.57)*30,y-48+Math.sin(a-1.57)*10);g.lineTo(x+Math.cos(a-1.57)*38,y-52+Math.sin(a-1.57)*12);g.stroke()}}
}
function drawGesture(){
  const q=ev.gest[ev.gi];if(!q)return;const t=ev.gt,P=ev.game.ps.pl,mx=P.x+30,my=P.y;const f=q.m.look.fill;
  const pop=t>.35&&t<1.5;if(!pop)return;const k=Math.min(1,(t-.35)/.15);
  if(q.k==="five"){const hy=P.y-62-Math.sin(Math.min(1,(t-.35)/.15)*Math.PI/2)*6;drawHand(g,P.x+13,hy,"r",7*k);drawHand(g,mx-13,hy,f,7*k);if(t>.5&&t<.8){g.strokeStyle="#ffe14d";g.lineWidth=3;for(let i=0;i<6;i++){const a=i/6*7;g.beginPath();g.moveTo(P.x+15+Math.cos(a)*10,hy+Math.sin(a)*10);g.lineTo(P.x+15+Math.cos(a)*20,hy+Math.sin(a)*20);g.stroke()}}}
  else if(q.k==="shake"){const sh=Math.sin(t*28)*4;drawHand(g,P.x+11,P.y-22+sh,"r",6*k);drawHand(g,mx-11,P.y-22+sh,f,6*k)}
  else if(q.k==="hit"){const u=Math.min(1,(t-.35)/.2);drawHand(g,mx-8-u*12,P.y-60+u*12,f,7*k)}
  else if(q.k==="salute"){drawHand(g,mx+6,my-50,f,6*k);g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(mx+12,my-50);g.lineTo(mx+20,my-46);g.stroke()}
}
function drawPl(){
  const hop=pl.hop>0?Math.abs(Math.sin(pl.hop*12))*8:0;
  drawMimeri(g,pl.x,pl.y-hop,PLAYER_LOOK,{walk:pl.walk,lx:pl.dir*.7,ly:pl.carry?-.6:0,squash:pl.flinch>0?.4:0});
  if(pl.flinch>0){g.strokeStyle=C.shu;g.lineWidth=2.5;for(const a of[-.5,0,.5]){g.beginPath();g.moveTo(pl.x+Math.sin(a)*26,pl.y-52+Math.cos(a)*4);g.lineTo(pl.x+Math.sin(a)*34,pl.y-60);g.stroke()}}
  if(pl.carry){const a=pl.carry;const top=mimeriTop(PLAYER_LOOK);drawHand(g,pl.x-14,pl.y+top+6,"r",5);drawHand(g,pl.x+14,pl.y+top+6,"r",5);
    const bob=Math.sin(T*8)*1.5,r=a.act&&a.act.kind==="hit"&&a.act.phase==="bonk"?Math.sin(a.act.t*14)*.5:0;
    drawMimeri(g,pl.x,pl.y+top+8+bob-(a.hop>0?Math.sin(a.hop*10)*4:0),a.look,{noShadow:true,rot:r,lx:pl.dir*.5,squash:a.squash,walk:Math.sin(T*6)*.4});
    if(a.act&&a.act.kind==="hit"&&a.act.phase==="bonk"&&a.act.t>.1&&a.act.t<.5)drawHand(g,pl.x+6,pl.y+top+2,a.look.fill,6);
    if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give")drawFly(a,pl.x,pl.y-90)}
  if(pl.heart>0){const u=1-pl.heart/1.2;g.globalAlpha=Math.min(1,pl.heart*2);g.fillStyle=C.shu;const hx=pl.x,hy=pl.y-80-u*20;g.beginPath();g.moveTo(hx,hy+6);g.bezierCurveTo(hx-12,hy-4,hx-6,hy-12,hx,hy-5);g.bezierCurveTo(hx+6,hy-12,hx+12,hy-4,hx,hy+6);g.fill();g.globalAlpha=1}
}
function drawFly(a,fromX,fromY){const act=a.act;const u=Math.min(1,act.t/.55);const fx=act.fx??fromX,fy=act.fy??fromY;const x=fx+(pl.x-fx)*u,y=fy+(pl.y-56-fy)*u-Math.sin(u*Math.PI)*30;blitIcon(g,act.item.type,x,y,.4)}
function drawAI(a){
  let x=a.x,y=a.y;let hop=a.hop>0?Math.abs(Math.sin(a.hop*12))*10:0;if(a.excl>0)hop=Math.abs(Math.sin(a.excl*14))*8;
  if(a.state==="beckon"&&(call&&call.owner===a||callReady()))hop=Math.max(hop,Math.max(0,Math.sin(T*7))*14);
  if(a.shake>0)x+=Math.sin(T*60)*3*a.shake;const lv=talking===a?level():0;hop+=lv*8;
  const blink=a.inbox.length?(.55+.45*Math.sin(T*5)):1;
  if(a.inbox.length){const gr=g.createRadialGradient(x,y-26,4,x,y-26,46);gr.addColorStop(0,`rgba(255,250,210,${.55*blink})`);gr.addColorStop(1,"rgba(255,250,210,0)");g.fillStyle=gr;g.fillRect(x-50,y-76,100,100)}
  drawMimeri(g,x,y-hop,a.look,{walk:a.walk,lx:a.dir*.6,rot:a.rot,squash:a.squash,alpha:a.inbox.length?.6+.4*blink:undefined,noShadow:hop>0});
  if(hop>0){g.fillStyle="rgba(20,60,20,.22)";g.beginPath();g.ellipse(x,y+1,12,4,0,0,7);g.fill()}
  if(a.act&&(a.act.kind==="hit"||a.act.kind==="hitOther")&&a.act.phase==="bonk"&&a.act.t>.1&&a.act.t<.5)drawHand(g,x+a.dir*16,y-34,a.look.fill,6);
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="back")blitIcon(g,a.act.item.type,x,y-64-hop,.34);
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give"&&pl.carry!==a)drawFly(a,x,y-50);
  if(a.inbox.length){for(let i=0;i<5;i++){const ph=(T*.35+i/5)%1;g.fillStyle=`rgba(255,255,255,${(1-ph)*.85})`;g.beginPath();g.arc(x+Math.sin(i*2.3+T)*18,y-20-ph*50,2.5+(1-ph)*2,0,7);g.fill()}}
  a.dx=x;a.dy=y-hop;
}
function drawOver(a){
  const carried=pl.carry===a;const x=carried?pl.x:(a.dx??a.x),y=carried?pl.y+mimeriTop(PLAYER_LOOK)+8:(a.dy??a.y);const top=y+mimeriTop(a.look);
  if(a.excl>0){g.fillStyle=C.shu;g.font="900 30px sans-serif";g.textAlign="center";g.fillText("!",x,top-6);return}
  if(a.inbox.length)return;
  let w=null,fuzzy=false,grp=false;
  if(a.state==="idle"&&!carried&&a.d.main){w=a.d.main.want;fuzzy=true;grp=(a.d.main.with||[]).length>0}
  if(call&&call.owner===a&&!callReady()&&call.mem.length>1){w=call.w.want;grp=true}
  if(!w)return;
  const bob=Math.sin(T*2+hash(a.id))*3,bx=x+16,by=top-30+bob;
  g.fillStyle="rgba(255,255,255,.95)";
  if(fuzzy){g.beginPath();for(const[dx,dy,r]of[[-14,0,16],[2,-8,18],[16,0,15],[0,8,15]]){g.moveTo(bx+dx+r,by+dy);g.arc(bx+dx,by+dy,r,0,7)}g.fill();g.beginPath();g.arc(x+4,top-4,4,0,7);g.arc(x+8,top-12,5.5,0,7);g.fill();g.globalAlpha=.55+.15*Math.sin(T*1.7);blitIcon(g,w,bx,by+2,.62,true);g.globalAlpha=1}
  else{g.beginPath();g.roundRect(bx-30,by-22,60,44,14);g.fill();blitIcon(g,w,bx,by+2,.62)}
  if(grp)blitIcon(g,"group",bx+26,by+12,.5);
}
// 向かっている方向に やりたいことがあると 光る（近いほど速く）
function drawGuide(vx,vy,vw,vh){
  const a=pl.carry,ws=wantsOf(a);const seen=new Set();
  for(const w of ws){const pid=WANT[w.want].place;if(seen.has(pid))continue;seen.add(pid);const P=PLACES[pid];
    const dx=P.x-pl.x,dy=P.y-pl.y,d=Math.hypot(dx,dy);if(d<90)continue;const cos=(dx*pl.fx+dy*pl.fy)/d;if(cos<.82)continue;
    const near=Math.max(0,Math.min(1,1-(d-120)/1500)),f=1+near*6,on=.5+.5*Math.sin(T*f*Math.PI*2),strong=isDone(a,w.want)?.5:1;
    const onScreen=P.x>vx&&P.x<vx+vw&&P.y>vy&&P.y<vy+vh;
    if(onScreen){const r=P.w?Math.max(P.w,P.h)*.7:150;const gr=g.createRadialGradient(P.x,P.y,10,P.x,P.y,r);gr.addColorStop(0,`rgba(255,232,90,${.45*on*strong})`);gr.addColorStop(1,"rgba(255,232,90,0)");g.fillStyle=gr;g.fillRect(P.x-r,P.y-r,r*2,r*2)}
    else{const m=46/(Z*cam.z),cx=cam.x,cy=cam.y;let t=Math.min(Math.abs((vw/2-m)/(dx||1e-6)),Math.abs((vh/2-m)/(dy||1e-6)));const ex=cx+dx*t,ey=cy+dy*t;
      const gr=g.createRadialGradient(ex,ey,2,ex,ey,40);gr.addColorStop(0,`rgba(255,232,90,${.9*on*strong})`);gr.addColorStop(1,"rgba(255,232,90,0)");g.fillStyle=gr;g.beginPath();g.arc(ex,ey,40,0,7);g.fill();
      g.globalAlpha=.4+.6*on;blitIcon(g,w.want,ex,ey,.42);g.globalAlpha=1}}
}
import {iconSprite} from "./world.js";window.__iconSprite=iconSprite;

// テスト用
window.__fm={get pl(){return pl},get ais(){return ais},get call(){return call},get ev(){return ev},get msg(){return msg},get pocket(){return pocket},action,openMsg,untie:()=>untie(),startCall,cancelCall};
