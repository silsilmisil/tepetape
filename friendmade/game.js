// Friendmade Mimeri：プレイヤー側（横画面）
import {$,store,ensureAudio,decodeVoice,playBuf,level,sfx,tone,noise,isTouch,copy} from "./common.js?v=8";
import {WW,WH,C,ZONES,ZONE_COST,zoneAt,setOpen,buildFog,PLACES,HOME,BOARD,WANT,layout,inPlace,blocked,paintWorld,drawMimeri,mimeriTop,drawHand,drawCar,blitIcon,drawIcon,PLAYER_LOOK} from "./world.js?v=8";
import {makeGame} from "./events.js?v=8";
import {initBoard,openBoard} from "./board.js?v=8";

const MYW="friendmade_worlds";
let code=null,worldName="",bg=null,fog=null,cv,g,W=0,H=0,DPR=1,Z=1,running=false,T=0;
const cam={x:HOME.x,y:HOME.y,z:1};
const pl={x:HOME.x,y:HOME.y+70,dir:1,fx:1,fy:0,walk:0,moving:false,carry:null,lift:null,lock:false,flinch:0,tilt:0,tv:0,heart:0,hop:0,goto:null};
let ais=[],items=[],parts=[],call=null,ev=null,msg=null,post=null,rumorN=0,doneMap={},open=["base"],coins=0,lockHint=null;
const pocket={candy:0,flower:0};
const keys=new Set(),stick={on:false,id:null,ox:0,oy:0,dx:0,dy:0};
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const clouds=[0,1,2,3,4].map(()=>({x:rand(0,WW),y:rand(0,WH),r:rand(260,420),v:rand(10,18)}));
let birds=null,birdT=rand(6,14);
const SP_WALK=145,SP_CARRY=235;

/* ============ BGM ============ */
const bgm=new Audio("bgm.mp3");bgm.loop=true;bgm.volume=0;let bgmOn=false,bgmTarget=.32;
function startBgm(){if(bgmOn||!running)return;bgmOn=true;bgm.play().catch(()=>{bgmOn=false})}
function updBgm(dt){const tgt=(ev&&ev.game.screen&&ev.phase!=="in")||!bgmOn?0:(msg?.1:bgmTarget);bgm.volume=Math.max(0,Math.min(1,bgm.volume+(tgt-bgm.volume)*Math.min(1,dt*2)))}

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
  $("tMk").onclick=()=>{const c=$("tCode").value.trim().toUpperCase();if(c.length===6)location.href=location.pathname+"?join="+c};
  if(q)enter(q.toUpperCase());
}
const LS=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(e){return null}};
async function enter(c){
  ensureAudio();sfx.ok();const w=await store.getWorld(c).catch(()=>null);if(!w){showTitle();return}
  code=c;worldName=w.name;rememberWorld(c,w.name);doneMap=LS("fm_done_"+c)||{};open=LS("fm_open_"+c)||["base"];coins=LS("fm_coin_"+c)||0;
  setOpen(open);fog=buildFog(open);
  history.replaceState(null,"","?w="+c);$("title").hidden=true;$("hud").hidden=false;$("menuName").textContent=w.name;$("menuLink").value=joinURL();
  drawQR($("qrSm"),joinURL(),328);drawQR($("qrLg"),joinURL(),900);updCoin();
  pl.x=HOME.x;pl.y=HOME.y+60;cam.x=pl.x;cam.y=pl.y;ais=[];items=[];for(let i=0;i<40;i++)spawnItem();
  await refresh();running=true;
  if(!ais.length)showInvite();
  setInterval(refresh,ais.length?20000:7000);
}
const joinURL=()=>location.origin+location.pathname+"?join="+code;
async function refresh(){
  let list=[];try{list=await store.listAIs(code)}catch(e){return}
  for(const d of list){const a=ais.find(x=>x.id===d.id);if(a){if((d.updatedAt||0)!==(a.d.updatedAt||0)){a.d=d;a.look=d.look||a.look}}else{ais.push(mkAI(d));if(!$("invite").hidden){$("invite").hidden=true;sfx.yay()}}}
  try{rumorN=(await store.listRumors(code)).length}catch(e){}
}
// 最初：ミメリを作ってもらう
function showInvite(){const v=$("invite");v.hidden=false;$("ivLink").value=joinURL();$("ivCode").textContent=code;drawQR($("ivQR"),joinURL(),420);
  $("ivCopy").onclick=()=>copy(joinURL(),()=>{$("ivCopy").classList.add("done");sfx.ok();setTimeout(()=>$("ivCopy").classList.remove("done"),1500)});$("ivClose").onclick=()=>{v.hidden=true;sfx.tap()}}

/* ============ ミメリ ============ */
const wantsOf=a=>[a.d.main,...(a.d.wants||[])].filter(w=>w&&WANT[w.want]);
const groupsOf=a=>a.d.groups||(a.d.group?[a.d.group]:[]);
const isDone=(a,w)=>(doneMap[a.id]||[]).includes(w);
const undone=a=>wantsOf(a).filter(w=>!isDone(a,w.want));
function markDone(a,w){const l=doneMap[a.id]||(doneMap[a.id]=[]);if(!l.includes(w))l.push(w);LS("fm_done_"+code,doneMap)}
function mkAI(d){
  const h=hash(d.id);let x=0,y=0;
  for(let k=0;k<40;k++){const an=((h>>(k%20))%628)/100+k,r=110+((h>>3)+k*37)%190;x=HOME.x+Math.cos(an)*r*1.5;y=HOME.y+70+Math.sin(an)*r*.75;if(!blocked(x,y,14))break}
  const a={id:d.id,d,x,y,hx:x,hy:y,look:d.look||{fill:"w",body:"round",eyes:"pair"},walk:0,dir:1,cd:{},act:null,tx:null,ty:null,excl:0,seekCd:rand(3,8),rot:0,tilt:0,tv:0,squash:0,shake:0,hop:0,pending:[],kira:0,state:"idle"};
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
  const w=waypoint(a,x,y);const tx=w.x,ty=w.y;const d=Math.hypot(tx-a.x,ty-a.y);const st=Math.min(d,sp*dt),base=Math.atan2(ty-a.y,tx-a.x);
  a.ghost=Math.max(0,(a.ghost||0)-dt);
  for(const off of[0,.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4]){const an=base+off,nx=a.x+Math.cos(an)*st,ny=a.y+Math.sin(an)*st;if(a.ghost>0||!blocked(nx,ny,8)||d<14){a.x=nx;a.y=ny;break}}
  if(!a.prog||fin<a.prog.d-24)a.prog={d:fin,t:0};else{a.prog.t+=dt;if(a.prog.t>2.2){a.ghost=.8;a.prog={d:fin,t:0}}}
  a.walk+=dt*Math.min(sp,200)/44;if(Math.abs(tx-a.x)>2)a.dir=tx>a.x?1:-1;return fin<6;
}
function knock(o,dir){o.tilt=.45*dir;o.tv=0;o.dizzy=1.4}
function updTilt(o,dt){o.tv+=(-o.tilt*120-o.tv*9)*dt;o.tilt+=o.tv*dt;o.dizzy=Math.max(0,(o.dizzy||0)-dt)}
/* ---- 声 ---- */
const vcache={};let talking=null;
async function getVoice(id){if(!vcache[id])vcache[id]=store.loadVoice(code,id).then(u=>decodeVoice(u));return vcache[id]}
async function speak(a,id){if(!id)return;try{const b=await getVoice(id);talking=a;await playBuf(b)}catch(e){}talking=null}
const msgOf=w=>w&&(w.msg||(w.voice?{type:"voice",voice:w.voice}:null));
const okMsg=m=>m&&(m.type==="voice"?!!m.voice:!!(m.text&&m.text.trim()));

/* ---- いつものふるまい ---- */
function routines(a,dt,carried){
  if(ev||post||a.act||talking===a)return;
  for(const r of a.d.routines||[]){if(r.type==="gesture")continue;const k=r.type+(r.param||"");
    if(a.cd[k]===undefined)a.cd[k]=rand(3,8);a.cd[k]-=dt;if(a.cd[k]>0)continue;
    const act=tryRoutine(a,r,carried);a.cd[k]=act?rand(r.type==="flee"?28:14,r.type==="flee"?45:24):rand(2,4);if(act){a.act={...act,r,t:0};return}}
}
function tryRoutine(a,r,carried){
  switch(r.type){
    case"candy":case"flower":{let best=null,bd=carried?110:300;for(const it of items)if(it.type===r.type&&!it.gone&&!it.held){const d=dist(it,a);if(d<bd){bd=d;best=it}}if(!best)return null;best.held=a;return{kind:"fetch",item:best,phase:carried?"grab":"go"}}
    case"hit":return{kind:"hit",phase:carried?"bonk":"go"};
    case"roll":{if(carried)jumpOut(a);return{kind:"roll",dir:Math.random()<.5?-1:1}}
    case"shout":if(!r.voice)return null;speak(a,r.voice);return{kind:"shout",spoke:true};
    case"flee":{if(carried)jumpOut(a);a.excl=.6;sfx.pop();return{kind:"flee"}}
    case"hitOther":{const lim=carried?90:320;let tg=null;
      if(r.param&&r.param.startsWith("g:")){const gn=r.param.slice(2);let bd=lim;for(const x of ais)if(x!==a&&!x.inScene&&groupsOf(x).includes(gn)&&pl.carry!==x){const d=dist(x,a);if(d<bd){bd=d;tg=x}}}
      else tg=ais.find(x=>x.id===r.param);
      if(!tg||tg===a||tg.inScene||pl.carry===tg||dist(tg,a)>lim)return null;return{kind:"hitOther",target:tg,phase:carried?"bonk":"go"}}
  }return null;
}
function jumpOut(a){pl.carry=null;pl.lift=null;a.x=pl.x+pl.dir*30;a.y=pl.y+6;if(blocked(a.x,a.y))a.x=pl.x;a.hop=.4;sfx.drop()}
function endAct(a){const act=a.act;a.act=null;a.rot=0;if(act&&!act.spoke&&act.r.voice&&a.pending.length<3&&!a.pending.some(p=>p.m.voice===act.r.voice))a.pending.push({m:{type:"voice",voice:act.r.voice},src:"r:"+act.r.type})}
function runAct(a,dt){
  const act=a.act;act.t+=dt;const carried=pl.carry===a;
  switch(act.kind){
    case"fetch":{const it=act.item;
      if(act.phase==="go"){if(carried){act.phase="grab";break}moveTo(a,it.x,it.y,170,dt);if(dist(a,it)<16){it.gone=true;act.phase="back";sfx.pick()}if(act.t>10){it.held=null;endAct(a)}}
      else if(act.phase==="grab"){it.gone=true;act.fx=it.x;act.fy=it.y;act.phase="give";act.t=0;sfx.pick()}
      else if(act.phase==="back"){if(carried){act.phase="give";act.t=0;break}moveTo(a,pl.x-pl.dir*22,pl.y+4,180,dt);if(dist(a,pl)<34||act.t>10){act.phase="give";act.t=0;act.fx=a.x;act.fy=a.y-50}}
      else if(act.phase==="give"){if(act.fx===undefined){act.fx=a.x;act.fy=a.y-50}if(act.t>.55){pocket[it.type]++;sfx.pop();pl.heart=1.2;updPocket();endAct(a)}}
      break}
    case"hit":if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,pl.x-pl.dir*24,pl.y+2,200,dt);if(dist(a,pl)<32){act.phase="bonk";act.t=0}if(act.t>6)endAct(a)}
      else{if(!act.hit&&act.t>.32){act.hit=1;sfx.bonk();pl.flinch=.6;knock(pl,a.x<pl.x?1:-1)}if(act.t>.85)endAct(a)}break;
    case"roll":if(act.t<.05)sfx.roll();a.rot+=dt*12*act.dir;{const nx=a.x+act.dir*45*dt;if(!blocked(nx,a.y,8))a.x=nx}if(act.t>2.2)endAct(a);break;
    case"shout":a.shake=1;if(act.t>1.4&&talking!==a)endAct(a);break;
    case"flee":{if(a.excl>0)break;const dx=a.x-pl.x,dy=a.y-pl.y,l=Math.hypot(dx,dy)||1;moveTo(a,a.x+dx/l*80+Math.sin(act.t*3)*40,a.y+dy/l*80+Math.cos(act.t*2)*40,act.t<7?250:90,dt);if(act.t>9){a.sweat=2;endAct(a)}break}
    case"hitOther":{const tg=act.target;if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,tg.x-24,tg.y+2,200,dt);if(dist(a,tg)<34){act.phase="bonk";act.t=0}if(act.t>7)endAct(a)}
      else{if(!act.hit&&act.t>.32){act.hit=1;sfx.bonk();tg.squash=1;knock(tg,a.x<tg.x?1:-1)}if(act.t>.85)endAct(a)}break}
  }
}

/* ---- 呼びかけ（到着 → ！ → 持ち場へ → ぴょんぴょん → 黄色い所） ---- */
function needOthers(a,w){const withG=(w.with||[]).filter(Boolean);if(!withG.length)return[];return ais.filter(x=>x!==a&&groupsOf(x).some(gn=>withG.includes(gn))).slice(0,4)}
function sameWish(x,w){return wantsOf(x).some(q=>q.want===w.want&&(q.with||[]).length>0)}
function startCall(a,w){
  if(call||ev||post)return;const lay=layout(WANT[w.want].place);
  const withG=(w.with||[]).filter(Boolean);const mem=[a,...needOthers(a,w)];
  call={owner:a,w,mem,lay,place:WANT[w.want].place,t:0,withG,seats:withG.length&&mem.length===1?Math.min(withG.length,3):0};
  mem.forEach((m,i)=>{m.slot=lay.m[i]});
  a.act=null;a.excl=.8;a.state="slot";a.hop=.3;sfx.pop();
  for(const m of mem){if(m===a||pl.carry===m)continue;if(sameWish(m,w)){m.act=null;m.state="slot";m.excl=.9}}
}
function cancelCall(){if(!call)return;for(const m of call.mem){if(["slot","beckon"].includes(m.state))m.state=m.d.main&&isDone(m,m.d.main.want)?"free":"idle";m.slot=null}call=null}
const arrived=m=>m.state==="beckon"&&pl.carry!==m;
function callReady(){return call&&call.mem.every(arrived)&&!call.seats}
function updCall(dt){
  if(!call)return;call.t+=dt;
  for(const m of call.mem){if(pl.carry===m)continue;if(m.state!=="slot"&&m.state!=="beckon"&&inPlace(call.place,m.x,m.y)&&!m.act){m.state="slot";m.excl=.5}}
  if(call.t>70&&Math.hypot(pl.x-call.lay.pl.x,pl.y-call.lay.pl.y)>400)cancelCall();
  if(callReady()&&Math.hypot(pl.x-call.lay.pl.x,pl.y-call.lay.pl.y)<30&&!pl.carry)startEvent();
}

/* ============ 遊び ============ */
function startEvent(){
  const c=call;call=null;pl.goto=null;pl.lock=true;
  const id=c.w.want;const looks=c.mem.map(m=>m.look);
  const game=makeGame(id,{id,lay:c.lay,place:PLACES[c.place],n:c.mem.length,parts,looks});
  ev={c,id,mem:c.mem,owner:c.owner,game,phase:"in",dark:0,t:0,shot:false,msgs:[],pressT:-9,lastMsg:-9,kira:null};
  for(const m of c.mem){m.inScene=true;m.act=null;m.rot=0;
    const mine=wantsOf(m).find(w=>w.want===id);const mm=msgOf(mine);if(okMsg(mm))ev.msgs.push({a:m,m:mm,src:id});
    for(const p of m.pending)ev.msgs.push({a:m,...p});m.pending=[]}
  ev.msgs.sort((x,y)=>(x.a===c.owner?-1:0)-(y.a===c.owner?-1:0));
  pl.x=c.lay.pl.x;pl.y=c.lay.pl.y;sfx.ok();
}
function evPress(){if(!ev||ev.phase!=="play"||ev.kira)return;ev.game.press();ev.pressT=ev.game.t}
function updEvent(dt){
  const e=ev;e.t+=dt;
  if(e.phase==="in"){e.dark=Math.min(1,e.dark+dt/1.1);if(e.dark>=1)e.phase="play";return}
  if(e.phase==="play"){
    if(e.kira){e.kira.t-=dt;e.kira.a.kira=Math.max(0,e.kira.t);if(e.kira.t<=0){const k=e.kira;e.kira=null;openMsg(k.item)}return}
    e.game.update(dt);if(!e.shot&&e.game.snapAt!==null&&e.game.t>=e.game.snapAt)snap();
    // アクティビティの 中盤から、操作したあとに メッセージ
    const dur=e.game.dur||10,gt=e.game.t;
    if(e.msgs.length&&gt>dur*.35&&gt-e.lastMsg>3&&((gt-e.pressT<.6&&gt-e.pressT>.25)||gt>dur*.75)){if(Math.random()<dt*6||gt>dur*.75)queueMsg()}
    if(e.game.done){if(!e.shot)snap();if(e.msgs.length){queueMsg();return}e.phase="out"}
    return}
  if(e.phase==="out"){e.dark=Math.max(0,e.dark-dt/1);if(e.dark<=0)endEvent()}
}
function queueMsg(){const e=ev;const item=e.msgs.shift();e.lastMsg=e.game.t;e.kira={item,a:item.a,t:.55};sfx.flower();tone([1568,2093,2637],.12,"sine",.05,.05)}
function endEvent(){
  const e=ev;ev=null;const ps=e.game.ps;
  if(!e.game.screen){pl.x=ps.pl.x;pl.y=ps.pl.y}
  let got=1+e.mem.length;
  e.mem.forEach((m,i)=>{m.inScene=false;m.slot=null;m.kira=0;const p=ps.m[i];if(p&&!e.game.screen){m.x=p.x;m.y=p.y}if(blocked(m.x,m.y,6)){m.x=pl.x+(i+1)*24;m.y=pl.y+10}
    const mine=wantsOf(m).find(w=>w.want===e.id);if(mine)markDone(m,e.id);
    if(m.state!=="free"&&m.d.main&&isDone(m,m.d.main.want)){m.state="free";m.hx=m.x;m.hy=m.y;m.freed=true}
    else if(m.state!=="free")m.state="idle";m.seekCd=rand(22,34);m.tx=null});
  // 遊び おわり → コイン → ジェスチャー
  const gest=[];for(const m of e.mem)for(const r of m.d.routines||[])if(r.type==="gesture")gest.push({m,k:r.param||"five",voice:r.voice});
  post={t:0,i:0,gest,coins:got,stage:"coin"};
  for(let i=0;i<got;i++){const m=e.mem[i%e.mem.length];parts.push({x:m.x,y:m.y-40,vx:rand(-60,60),vy:rand(-260,-180),life:1.6,coin:true,c:C.coin,r:5,tx:pl.x,ty:pl.y-40,d:i*.12})}
}
function updPost(dt){
  const p=post;p.t+=dt;
  if(p.stage==="coin"){if(p.t>1.3){coins+=p.coins;LS("fm_coin_"+code,coins);updCoin();tone([988,1319],.1,"square",.04,.07);p.stage="free";p.t=0}return}
  if(p.stage==="free"){for(const m of ais)if(m.freed){m.freed=false;burstAt({x:m.x,y:m.y-40},["#e8452c","#fff","#f5c518","#4fa8e0"],40);sfx.yay();m.hop=.6}p.stage="gest";p.t=0;return}
  if(p.stage==="gest"){
    const q=p.gest[p.i];if(!q){post=null;pl.lock=false;return}
    const m=q.m;const tx=pl.x+(m.x<pl.x?-30:30),ty=pl.y+2;
    if(!q.arr){m.inScene=false;if(moveTo(m,tx,ty,160,dt)||p.t>3){q.arr=p.t;m.dir=pl.x>m.x?1:-1;pl.dir=m.x>pl.x?1:-1}return}
    const t=p.t-q.arr;q.gt=t;
    if(t>.5&&!q.fx){q.windup=1}
    if(t>.5+(q.k==="hit"?.28:.2)&&!q.fx){q.fx=1;const mid={x:(pl.x+m.x)/2,y:pl.y-44};
      if(q.k==="hit"){sfx.bonk();pl.flinch=.6;knock(pl,m.x<pl.x?1:-1)}else if(q.k==="five"){sfx.pop();noise(.05,2500,.3,"highpass");burstAt(mid,"#f5c518",16)}else if(q.k==="shake"){sfx.tap();setTimeout(sfx.tap,170);setTimeout(sfx.tap,340)}else sfx.ok()}
    if(t>1.6){if(q.voice&&m.pending.length<3)m.pending.push({m:{type:"voice",voice:q.voice},src:"r:gesture"});p.i++;p.t=0}
  }
}
function snap(){
  if(!ev||ev.shot)return;ev.shot=true;
  try{const c=document.createElement("canvas");const w=640,h=Math.round(640*H/W);c.width=w;c.height=h;c.getContext("2d").drawImage(cv,0,0,w,h);const img=c.toDataURL("image/jpeg",.62);
    store.addShot(code,{aids:ev.mem.map(m=>m.id),want:ev.id,img}).catch(()=>{})}catch(err){}
}
function burstAt(p,col,n=14){for(let i=0;i<n;i++)parts.push({x:p.x,y:p.y,vx:rand(-150,150),vy:rand(-240,-40),life:rand(.6,1.3),c:Array.isArray(col)?col[i%col.length]:col,r:rand(2,4)})}

/* ============ メッセージ（太い紐・手紙）：アクティビティ中に 勝手に出る ============ */
function initMsg(){
  $("mcv").addEventListener("pointerdown",e=>{e.preventDefault();ensureAudio();if(msg&&msg.phase==="tie"&&msg.t>.2)untie()});
  addEventListener("keydown",e=>{if(msg&&msg.phase==="tie"&&msg.t>.2&&[" ","Enter"].includes(e.key)){e.preventDefault();untie()}});
  $("mBack").onclick=closeMsg;
  $("mReplyBtn").onclick=()=>{$("mBtns").hidden=true;$("mReply").hidden=false;$("mIn").value="";$("mSend").disabled=true;$("mIn").focus()};
  $("mIn").oninput=()=>$("mSend").disabled=!$("mIn").value.trim();
  $("mSend").onclick=async()=>{const t=$("mIn").value.trim().slice(0,20);if(!t)return;$("mSend").disabled=true;try{await store.addReply(code,{aid:msg.item.a.id,src:msg.item.src,text:t})}catch(e){}
    $("mReply").hidden=true;const p=$("mPlane");p.hidden=false;p.classList.remove("go");void p.offsetWidth;p.classList.add("go");sfx.swing();setTimeout(()=>{p.hidden=true;closeMsg()},900)};
}
function openMsg(item){
  ensureAudio();msg={item,phase:"tie",t:0,dark:0,gray:0};sfx.swing();
  $("msg").hidden=false;$("mBtns").hidden=true;$("mReply").hidden=true;$("mLetter").hidden=true;$("mLetter").classList.remove("open");$("mPlane").hidden=true;
}
function untie(){
  msg.phase="untie";msg.t=0;noise(.12,1800,.3,"highpass");const it=msg.item.m;
  if(it.type==="voice"){setTimeout(async()=>{if(!msg)return;msg.phase="play";msg.t=0;await speak(msg.item.a,it.voice);if(msg){msg.phase="after";$("mBtns").hidden=false}},380)}
  else{setTimeout(()=>{if(!msg)return;msg.phase="letter";const L=$("mLetter");L.querySelector("p").textContent=it.text;L.hidden=false;requestAnimationFrame(()=>L.classList.add("open"));setTimeout(()=>{if(msg){msg.phase="after";$("mBtns").hidden=false}},900)},260)}
}
function closeMsg(){if(!msg)return;msg=null;$("msg").hidden=true;$("mLetter").classList.remove("open")}
function drawMsg(dt){
  if(!msg)return;msg.t+=dt;const c=$("mcv"),D=DPR;if(c.width!==Math.round(W*D)){c.width=Math.round(W*D);c.height=Math.round(H*D)}const q=c.getContext("2d");q.setTransform(D,0,0,D,0,0);q.clearRect(0,0,W,H);
  msg.gray=Math.min(1,msg.gray+dt*6);msg.dark=msg.phase==="tie"?0:msg.phase==="untie"?Math.min(1,msg.t/.3):1;
  q.fillStyle=`rgba(70,70,70,${.5*msg.gray*(1-msg.dark)})`;q.fillRect(0,0,W,H);q.fillStyle=`rgba(0,0,0,${msg.dark})`;q.fillRect(0,0,W,H);
  const isVoice=msg.item.m.type==="voice",cx=W/2,cy=H/2;
  if(isVoice&&(msg.phase==="tie"||msg.phase==="untie")){
    const inn=Math.min(1,msg.t/.18),u=msg.phase==="untie"?Math.min(1,msg.t/.3):0;const sw=Math.sin(T*1.6)*3;
    const rope=(y0,y1,alpha)=>{q.globalAlpha=alpha;q.lineCap="butt";q.strokeStyle="#e9dcc0";q.lineWidth=14;q.beginPath();q.moveTo(cx+sw,y0);q.lineTo(cx+sw,y1);q.stroke();
      q.strokeStyle="#cdb98f";q.lineWidth=3;for(let y=Math.min(y0,y1);y<Math.max(y0,y1);y+=12){q.beginPath();q.moveTo(cx+sw-7,y);q.lineTo(cx+sw+7,y+9);q.stroke()}q.globalAlpha=1};
    // 上の紐（上から さっと降りる）・下の紐
    const top=-H*(1-inn);rope(top,cy-16-u*H*.8,1);rope(cy+16+u*H*.8,H+(1-inn)*H,1-u*.3);
    // 結び目
    const k=1+u*1.6;q.globalAlpha=1-u;q.strokeStyle="#e9dcc0";q.lineWidth=12;q.beginPath();q.ellipse(cx+sw-16*k,cy,18*k,10*k,-.5,0,7);q.stroke();q.beginPath();q.ellipse(cx+sw+16*k,cy,18*k,10*k,.5,0,7);q.stroke();
    q.fillStyle="#d9c79f";q.beginPath();q.arc(cx+sw,cy,11,0,7);q.fill();q.globalAlpha=1;
    if(msg.phase==="tie"){q.strokeStyle=`rgba(255,255,255,${.3+.25*Math.sin(T*5)})`;q.lineWidth=2;q.beginPath();q.arc(cx+sw,cy,46+Math.sin(T*5)*3,0,7);q.stroke()}
  }
  if(!isVoice&&(msg.phase==="tie"||msg.phase==="untie")){const inn=Math.min(1,msg.t/.18),u=msg.phase==="untie"?Math.min(1,msg.t/.22):0;q.save();q.translate(cx,cy+(1-inn)*H*.6);q.fillStyle="#fbf6ea";q.strokeStyle="#d8cdb4";q.lineWidth=2;q.beginPath();q.roundRect(-80,-52,160,104,6);q.fill();q.stroke();
    q.fillStyle="#efe6d0";q.beginPath();q.moveTo(-80,-52);q.lineTo(0,14-u*100);q.lineTo(80,-52);q.closePath();q.fill();q.stroke();q.fillStyle=C.shu;q.beginPath();q.arc(0,8-u*80,10,0,7);q.fill();q.restore()}
  if(msg.phase==="play"||(msg.phase==="after"&&isVoice)){const lv=msg.phase==="play"?level():0;const gx=W,gy=H/2,r=H*.9;const gr=q.createRadialGradient(gx,gy,0,gx,gy,r);gr.addColorStop(0,`rgba(255,255,255,${.12+lv*.55})`);gr.addColorStop(.5,`rgba(255,255,255,${.04+lv*.15})`);gr.addColorStop(1,"rgba(255,255,255,0)");q.fillStyle=gr;q.fillRect(0,0,W,H)}
}

/* ============ 入力 ============ */
function initInput(){
  addEventListener("keydown",e=>{if(["INPUT","TEXTAREA"].includes(e.target.tagName)||msg)return;const k=e.key.toLowerCase();keys.add(k);if([" ","enter","z","e"].includes(k)){e.preventDefault();if(!e.repeat)action()}if(e.key.startsWith("Arrow"))e.preventDefault();startBgm()});
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));addEventListener("blur",()=>keys.clear());
  const st=$("stick");
  cv.addEventListener("pointerdown",e=>{if(!running)return;ensureAudio();startBgm();const w=toWorld(e.clientX,e.clientY);
    if(ev){if(ev.phase==="play"&&!ev.kira){if(ev.game.click&&!ev.game.screen){ev.game.click(w);ev.pressT=ev.game.t}else evPress()}return}
    if(e.pointerType==="mouse"){if(!pl.lock)pl.goto=w;return}
    if(e.clientX<innerWidth*.55&&!stick.on){stick.on=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.dx=stick.dy=0;st.hidden=false;st.style.left=e.clientX+"px";st.style.top=e.clientY+"px";$("knob").style.transform="translate(-50%,-50%)"}});
  addEventListener("pointermove",e=>{if(stick.on&&e.pointerId===stick.id){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}stick.dx=dx/m;stick.dy=dy/m;$("knob").style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`}});
  const up=e=>{if(stick.on&&e.pointerId===stick.id){stick.on=false;stick.dx=stick.dy=0;st.hidden=true}};addEventListener("pointerup",up);addEventListener("pointercancel",up);
  $("aBtn").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();ensureAudio();startBgm();action()});
  $("aBtn").hidden=!isTouch;
}
const uiOpen=()=>!!msg||!$("board").hidden||!$("menu").hidden||!$("qrBig").hidden||!$("invite").hidden;
function toWorld(sx,sy){return{x:cam.x+(sx-W/2)/(Z*cam.z),y:cam.y+(sy-H/2)/(Z*cam.z)}}
function lockAhead(){
  const fx=pl.x+pl.fx*48,fy=pl.y+pl.fy*48;const z=zoneAt(fx,fy);if(!z||open.includes(z))return null;
  // となりに 開いたエリアがある所だけ
  const Z0=ZONES[z];const touch=open.some(k=>{const q=ZONES[k];return(q.x1===Z0.x0||q.x0===Z0.x1)&&q.y0<Z0.y1&&q.y1>Z0.y0||(q.y1===Z0.y0||q.y0===Z0.y1)&&q.x0<Z0.x1&&q.x1>Z0.x0});
  return touch?{zone:z,cost:ZONE_COST[Math.min(open.length-1,ZONE_COST.length-1)]}:null;
}
function interactTarget(){
  if(ev||post||pl.lift)return null;
  if(pl.carry){const a=pl.carry;for(const w of wantsOf(a))if(inPlace(WANT[w.want].place,pl.x,pl.y))return{kind:"drop",here:true};return{kind:"drop"}}
  let best=null,bd=52;for(const a of ais){if(a.inScene||(a.act&&a.act.kind==="roll")||(a.act&&a.act.kind==="flee"&&a.excl>0))continue;const d=dist(a,pl);if(d<bd){bd=d;best=a}}
  if(best)return{kind:"ai",a:best};
  if(Math.hypot(pl.x-BOARD.x,pl.y-BOARD.y)<70)return{kind:"board"};
  if(call&&call.seats){for(let i=1;i<=call.seats;i++){const s=call.lay.m[i];if(Math.hypot(pl.x-s.x,pl.y-s.y)<50)return{kind:"seat"}}}
  const lk=lockAhead();if(lk)return{kind:"lock",...lk};
  return null;
}
function action(){
  if(!running||uiOpen())return;
  if(ev){evPress();return}
  const it=interactTarget();if(!it)return;
  if(it.kind==="drop"){const a=pl.carry;pl.carry=null;let x=pl.x+pl.dir*26,y=pl.y+4;if(blocked(x,y,8)){x=pl.x;y=pl.y+2}a.x=x;a.y=y;a.squash=.6;sfx.drop();
    if(call&&call.mem.includes(a)){if(inPlace(call.place,a.x,a.y)){a.state="slot";a.excl=.5}return}
    const ws=undone(a).concat(wantsOf(a).filter(w=>isDone(a,w.want)));ws.sort((x,y)=>(x===a.d.main?-1:0)-(y===a.d.main?-1:0));
    for(const w of ws)if(inPlace(WANT[w.want].place,a.x,a.y)){startCall(a,w);return}
    if(a.state!=="idle")a.state="free";return}
  if(it.kind==="ai"){const a=it.a;if(a.act){if(a.act.item)a.act.item.held=null;a.act=null;a.rot=0}
    if(call&&call.owner===a)cancelCall();else if(call&&call.mem.includes(a)&&a.state!=="idle"){a.state=a.d.main&&isDone(a,a.d.main.want)?"free":"idle"}
    pl.lift={a,t:0,fx:a.x,fy:a.y};a.tx=null;sfx.pick();return}
  if(it.kind==="board"){openBoard({code,viewerGroups:null,canPost:false,groups:[]});return}
  if(it.kind==="seat"){openMenu(true);return}
  if(it.kind==="lock"){if(coins>=it.cost){coins-=it.cost;LS("fm_coin_"+code,coins);updCoin();open.push(it.zone);LS("fm_open_"+code,open);setOpen(open);fog=buildFog(open);sfx.yay();for(let i=0;i<5;i++)tone([523+i*131],.12,"triangle",.05,0,i*.08);for(let i=0;i<10;i++)spawnItem()}
    else{lockHint={t:.6};sfx.bonk()}}
}

/* ============ メニュー・HUD ============ */
function initMenu(){
  $("menuBtn").onclick=()=>openMenu(false);$("menuClose").onclick=()=>{$("menu").hidden=true};
  $("menuCopy").onclick=()=>copy($("menuLink").value,()=>{$("menuCopy").classList.add("done");sfx.ok();setTimeout(()=>$("menuCopy").classList.remove("done"),1500)});
  $("menuBoard").onclick=()=>{$("menu").hidden=true;openBoard({code,viewerGroups:null,canPost:false,groups:[]})};
  $("menuTitle").onclick=()=>{location.href=location.pathname};
  $("menuQR").onclick=()=>{$("qrBig").hidden=false;sfx.pop()};$("qrBig").onclick=()=>{$("qrBig").hidden=true};$("ivQRb").onclick=()=>{$("qrBig").hidden=false};
  const mc=$("menuIcon"),q=mc.getContext("2d");mc.width=120;mc.height=80;q.scale(2,2);drawIcon(q,"group",30,22,1.3);
  const cc=$("coinIc").getContext("2d");cc.scale(2,2);drawIcon(cc,"coin",13,13,.8);
}
function drawQR(c,text,px){
  if(!window.qrcode||!c)return;const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount(),m=2,cell=Math.floor(px/(n+m*2));c.width=c.height=cell*(n+m*2);
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.fillStyle=C.ink;
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect((k+m)*cell,(r+m)*cell,cell,cell);
}
function openMenu(focus){$("menu").hidden=false;sfx.pop();if(focus)$("menuLink").select()}
function updPocket(){for(const k of["candy","flower"]){const e=$("pk_"+k);e.hidden=!pocket[k];e.querySelector("b").textContent=pocket[k]}}
function updCoin(){$("coinN").textContent=coins}
let todoKey="";
function updTodo(){const a=pl.carry,n=a?undone(a).length:0;const key=a?a.id+":"+n:"";if(key===todoKey)return;todoKey=key;const el=$("todo");if(!a||!n){el.hidden=true;return}el.hidden=false;$("todoN").textContent=n}

/* ============ アイテム ============ */
function spawnItem(type){type=type||(Math.random()<.5?"candy":"flower");
  for(let k=0;k<40;k++){const z=ZONES[open[Math.floor(Math.random()*open.length)]];const x=rand(z.x0+40,z.x1-40),y=rand(z.y0+40,z.y1-40);if(blocked(x,y,10))continue;if(Object.keys(PLACES).some(id=>inPlace(id,x,y)))continue;items.push({type,x,y,ph:Math.random()*6});return}}

/* ============ ループ ============ */
function resize(){DPR=Math.min(1.5,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+"px";cv.style.height=H+"px";Z=Math.max(.8,Math.min(1.9,Math.min(H/420,W/700)));$("rotate").hidden=!(isTouch&&H>W)}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;if(running&&!msg)update(dt);if(running&&msg)updParts(dt);draw();drawMsg(dt);updBgm(dt);requestAnimationFrame(loop)}
function updParts(dt){for(const p of parts){if(p.coin){if(p.d>0){p.d-=dt;continue}p.life-=dt;const k=Math.max(0,1-p.life/1.6);if(k<.45){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt}else{const u=Math.min(1,(k-.45)/.4);p.x+=(pl.x-p.x)*u*.3;p.y+=(pl.y-40-p.y)*u*.3}if(p.life<=.3&&!p.done){p.done=1;tone([1319],.05,"square",.03)}continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;p.life-=dt}parts=parts.filter(p=>p.life>0)}
function update(dt){
  pl.flinch=Math.max(0,pl.flinch-dt);pl.heart=Math.max(0,pl.heart-dt);pl.hop=Math.max(0,pl.hop-dt);updTilt(pl,dt);if(lockHint){lockHint.t-=dt;if(lockHint.t<=0)lockHint=null}
  // 持ち上げ（0.6秒）
  if(pl.lift){pl.lift.t+=dt;if(pl.lift.t>=.6){pl.carry=pl.lift.a;pl.lift=null}}
  pl.moving=false;
  if(!pl.lock&&!uiOpen()&&!pl.lift){
    let vx=0,vy=0;if(keys.has("arrowleft")||keys.has("a"))vx--;if(keys.has("arrowright")||keys.has("d"))vx++;if(keys.has("arrowup")||keys.has("w"))vy--;if(keys.has("arrowdown")||keys.has("s"))vy++;
    if(stick.on){vx=stick.dx;vy=stick.dy}if(vx||vy)pl.goto=null;
    if(pl.goto){const dx=pl.goto.x-pl.x,dy=pl.goto.y-pl.y,l=Math.hypot(dx,dy);if(l<6)pl.goto=null;else{vx=dx/l;vy=dy/l}}
    const l=Math.hypot(vx,vy);if(l>1){vx/=l;vy/=l}const sp=pl.carry?SP_CARRY:SP_WALK;
    if(l>.1){const nx=pl.x+vx*sp*dt,ny=pl.y+vy*sp*dt;let mv=false;if(!blocked(nx,pl.y,9)){pl.x=nx;mv=true}if(!blocked(pl.x,ny,9)){pl.y=ny;mv=true}if(!mv)pl.goto=null;
      const before=Math.floor(pl.walk);pl.walk+=dt*Math.min(1,l)*(pl.carry?4.6:3.3);if(Math.floor(pl.walk)!==before)step();pl.moving=true;
      if(Math.abs(vx)>.1)pl.dir=vx>0?1:-1;const k=Math.hypot(vx,vy);pl.fx=vx/k;pl.fy=vy/k}
    else pl.walk=Math.ceil(pl.walk-.001)===pl.walk?pl.walk:pl.walk+Math.min(dt*4,Math.ceil(pl.walk)-pl.walk);
  }
  for(const a of ais)updAI(a,dt);updCall(dt);if(ev)updEvent(dt);if(post)updPost(dt);
  for(const it of items)it.ph+=dt;if(items.filter(i=>!i.gone).length<40&&Math.random()<dt*.5)spawnItem();items=items.filter(i=>!i.gone||i.held);
  updParts(dt);
  for(const c of clouds){c.x+=c.v*dt;c.y+=c.v*.4*dt;if(c.x-c.r>WW)c.x=-c.r;if(c.y-c.r>WH)c.y=-c.r}
  birdT-=dt;if(birdT<=0&&!birds){birdT=rand(14,26);const y=cam.y+rand(-300,300),dirx=Math.random()<.5?1:-1;birds={x:dirx>0?cam.x-900:cam.x+900,y,dx:dirx*170,dy:rand(-40,40),n:3+Math.floor(rand(0,4)),t:0}}
  if(birds){birds.t+=dt;birds.x+=birds.dx*dt;birds.y+=birds.dy*dt;if(birds.t>12)birds=null}
  let fx=pl.x,fy=pl.y-20,tz=1;if(ev){fx=PLACES[ev.c.place].x;fy=PLACES[ev.c.place].y+10;tz=1.18}
  const k=Math.min(1,dt*4.5);cam.x+=(fx-cam.x)*k;cam.y+=(fy-cam.y)*k;cam.z+=(tz-cam.z)*Math.min(1,dt*2);
  const ZZ=Z*cam.z,hw=W/2/ZZ,hh=H/2/ZZ;cam.x=Math.max(hw,Math.min(WW-hw,cam.x));cam.y=Math.max(hh,Math.min(WH-hh,cam.y));
  $("aBtn").classList.toggle("hot",!!interactTarget()||(ev&&ev.phase==="play"));updTodo();
}
function step(){if(!actxReady())return;tone([pl.carry?520:440+Math.random()*60],.05,"sine",.035);noise(.04,1500,.06,"bandpass",2)}
function actxReady(){return true}
function updAI(a,dt){
  a.excl=Math.max(0,a.excl-dt);a.squash=Math.max(0,a.squash-dt*2.5);a.shake=Math.max(0,a.shake-dt*1.5);a.hop=Math.max(0,a.hop-dt);a.sweat=Math.max(0,(a.sweat||0)-dt);updTilt(a,dt);
  if(a.inScene)return;
  if(pl.lift&&pl.lift.a===a)return;
  if(pl.carry===a){if(a.act)runAct(a,dt);if(pl.carry===a){a.x=pl.x;a.y=pl.y+1;routines(a,dt,true)}return}
  if(a.act){runAct(a,dt);return}
  if(post&&post.gest.some(q=>q.m===a))return;
  const dp=dist(a,pl);
  if(a.state==="slot"){if(a.excl>0)return;if(moveTo(a,a.slot.x,a.slot.y,170,dt)){a.state="beckon";a.dir=pl.x>a.x?1:-1}return}
  if(a.state==="beckon"){a.dir=pl.x>a.x?1:-1;return}
  if(a.state==="idle"){if(dp<200&&Math.abs(pl.x-a.x)>6)a.dir=pl.x>a.x?1:-1;return}
  a.seekCd-=dt;
  if(dp<260&&a.seekCd<=0&&!call&&!ev&&!post){const ws=wantsOf(a).filter(w=>open.includes(PLACES[WANT[w.want].place].zone||"base"));if(ws.length){const w=ws[Math.floor(Math.random()*ws.length)];a.seekCd=rand(30,45);startCall(a,w);return}}
  if(dp<160)routines(a,dt,false);
  if(a.tx===null||Math.random()<.002){for(let k=0;k<8;k++){const x=a.hx+rand(-140,140),y=a.hy+rand(-90,90);if(!blocked(x,y,8)){a.tx=x;a.ty=y;break}}}
  if(a.tx!==null&&moveTo(a,a.tx,a.ty,50,dt))a.tx=null;
}

/* ============ 描く ============ */
const hopY=w=>Math.abs(Math.sin(w*Math.PI))*7;
const landSq=w=>{const f=w%1;return f<.12||f>.88?.25:0};
function draw(){
  g.setTransform(DPR,0,0,DPR,0,0);
  if(!running){g.fillStyle="#fff";g.fillRect(0,0,W,H);const z=Math.max(W/1500,H/1000);g.save();g.translate(W/2,H/2);g.scale(z,z);const ox=Math.sin(T*.05)*120;g.drawImage(bg,HOME.x-750+ox,HOME.y-500,1500,1000,-750,-500,1500,1000);g.restore();return}
  const ZZ=Z*cam.z;g.save();g.translate(W/2,H/2);g.scale(ZZ,ZZ);g.translate(-cam.x,-cam.y);
  const vw=W/ZZ,vh=H/ZZ,vx=Math.max(0,cam.x-vw/2-2),vy=Math.max(0,cam.y-vh/2-2),vw2=Math.min(WW-vx,vw+4),vh2=Math.min(WH-vy,vh+4);
  g.drawImage(bg,vx,vy,vw2,vh2,vx,vy,vw2,vh2);
  const vis=o=>o.x>vx-80&&o.x<vx+vw+80&&o.y>vy-80&&o.y<vy+vh+140;
  {const cs=["#fff59a","#ffc9d6","#bfeaff","#cff5b8"];for(let i=0;i<Math.min(10,rumorN);i++){g.fillStyle=cs[i%4];g.save();g.translate(BOARD.x-24+(i%5)*12,BOARD.y-56+Math.floor(i/5)*14);g.rotate((i*1.7%1-.5)*.4);g.fillRect(-5,-5,10,10);g.restore()}}
  if(!(ev&&ev.game.screen&&ev.phase!=="in"))drawCar(g,PLACES.garage.x,PLACES.garage.y,0);
  // 呼びかけ：黄色（プレイヤー）・青（ほかの人）・空席
  if(call){const p=call.lay.pl;if(callReady()){const k=.5+.5*Math.sin(T*6);const gr=g.createRadialGradient(p.x,p.y,2,p.x,p.y,40);gr.addColorStop(0,"rgba(255,230,90,.75)");gr.addColorStop(1,"rgba(255,230,90,0)");g.fillStyle=gr;g.beginPath();g.ellipse(p.x,p.y,44,22,0,0,7);g.fill();g.strokeStyle=`rgba(255,215,40,${.6+.4*k})`;g.lineWidth=3.5;g.beginPath();g.ellipse(p.x,p.y,24+k*4,11+k*2,0,0,7);g.stroke()}
    else if(call.mem.length>1||call.seats){const n=Math.max(call.mem.length,1+call.seats);for(let i=1;i<n;i++){const m=call.mem[i];if(m&&arrived(m))continue;const s=call.lay.m[i];const k=.5+.5*Math.sin(T*5+i);const gr=g.createRadialGradient(s.x,s.y,2,s.x,s.y,40);gr.addColorStop(0,"rgba(90,170,255,.7)");gr.addColorStop(1,"rgba(90,170,255,0)");g.fillStyle=gr;g.beginPath();g.ellipse(s.x,s.y,42,20,0,0,7);g.fill();g.strokeStyle=`rgba(60,140,255,${.6+.4*k})`;g.lineWidth=3.5;g.beginPath();g.ellipse(s.x,s.y,22+k*4,10+k*2,0,0,7);g.stroke()}}
    for(let i=1;i<=call.seats;i++){const s=call.lay.m[i];g.save();g.globalAlpha=.5+.25*Math.sin(T*3);g.setLineDash([4,4]);g.strokeStyle="#fff";g.lineWidth=2.5;g.beginPath();g.ellipse(s.x,s.y-18,14,16,0,0,7);g.stroke();g.setLineDash([]);g.lineWidth=3;g.beginPath();g.moveTo(s.x-6,s.y-18);g.lineTo(s.x+6,s.y-18);g.moveTo(s.x,s.y-24);g.lineTo(s.x,s.y-12);g.stroke();g.restore()}}
  const L=[];
  for(const it of items)if(!it.gone&&vis(it))L.push({y:it.y,f:()=>blitIcon(g,it.type,it.x,it.y-6+Math.sin(it.ph*2)*1.5,.4)});
  L.push({y:pl.y,f:drawPl});
  for(const a of ais){if(a.inScene||pl.carry===a||(pl.lift&&pl.lift.a===a)||!vis(a))continue;L.push({y:a.y,f:()=>drawAI(a)})}
  L.sort((p,q)=>p.y-q.y);for(const o of L)o.f();
  if(post)drawPostGesture();
  for(const c of clouds){if(Math.abs(c.x-cam.x)>vw/2+c.r||Math.abs(c.y-cam.y)>vh/2+c.r)continue;const gr=g.createRadialGradient(c.x,c.y,c.r*.2,c.x,c.y,c.r);gr.addColorStop(0,"rgba(20,60,40,.10)");gr.addColorStop(1,"rgba(20,60,40,0)");g.fillStyle=gr;g.fillRect(c.x-c.r,c.y-c.r,c.r*2,c.r*2)}
  if(birds){g.fillStyle="rgba(20,70,30,.35)";for(let i=0;i<birds.n;i++){const bx=birds.x-i*40*Math.sign(birds.dx)+(i%2)*14,by=birds.y+i*26-(i%2)*30,fl=Math.sin(T*10+i)*.4;g.save();g.translate(bx,by);g.scale(Math.sign(birds.dx),1);g.beginPath();g.moveTo(8,0);g.lineTo(-2,-10-fl*6);g.lineTo(-4,0);g.lineTo(-2,10+fl*6);g.closePath();g.fill();g.restore()}}
  // 雲の幕
  if(fog)g.drawImage(fog,vx*.5,vy*.5,vw2*.5,vh2*.5,vx,vy,vw2,vh2);
  for(const a of ais)if(!a.inScene)drawOver(a);
  if(ev){g.fillStyle=`rgba(0,0,0,${ev.dark*.94})`;g.fillRect(vx-10,vy-10,vw+20,vh+20);if(!ev.game.screen&&ev.dark>0)drawEventFloat()}
  for(const p of parts){if(p.d>0)continue;g.globalAlpha=Math.min(1,p.life*2);if(p.coin){g.save();g.translate(p.x,p.y);g.scale(Math.cos(T*10+p.x)*.9,1);g.fillStyle=C.coin;g.strokeStyle="#c79a00";g.lineWidth=1.5;g.beginPath();g.arc(0,0,6,0,7);g.fill();g.stroke();g.restore()}else{g.fillStyle=p.c;g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}g.globalAlpha=1;
  // SPACE マーク
  const it=interactTarget();if(it&&(it.kind!=="drop"||it.here))drawKey(pl.x,pl.y+mimeriTop(PLAYER_LOOK)-(pl.carry?52:18),it);
  g.restore();
  if(ev&&ev.game.screen&&ev.phase!=="in"){g.save();g.globalAlpha=ev.phase==="out"?ev.dark:1;ev.game.screenDraw(g,W,H);g.restore()}
  else if(ev&&ev.game.screen&&ev.phase==="in"&&ev.dark>.95)ev.game.screenDraw(g,W,H);
}
function drawKey(x,y,it){
  const b=Math.sin(T*5)*2;g.save();g.translate(x,y-14+b);
  if(isTouch){g.fillStyle="#fff";g.strokeStyle="rgba(0,0,0,.2)";g.lineWidth=2;g.beginPath();g.arc(0,0,12,0,7);g.fill();g.stroke();g.fillStyle=C.shu;g.beginPath();g.arc(0,0,6,0,7);g.fill()}
  else{g.fillStyle="rgba(0,0,0,.18)";g.beginPath();g.roundRect(-27,-9,56,22,6);g.fill();g.fillStyle="#fff";g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.roundRect(-28,-12,56,22,6);g.fill();g.stroke();g.fillStyle=C.ink;g.font="800 11px 'M PLUS Rounded 1c',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText("SPACE",0,-1)}
  if(it.kind==="lock"){const sh=lockHint?Math.sin(T*60)*3:0;g.translate(sh,-28);g.fillStyle="#fff";g.beginPath();g.roundRect(-26,-12,52,24,12);g.fill();blitIcon(g,"coin",-12,0,.36);g.fillStyle=coins>=it.cost?C.ink:C.shu;g.font="800 14px sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(String(it.cost),8,1)}
  g.restore();
}
function drawEventFloat(){
  const e=ev,gm=e.game,ps=gm.ps;g.save();g.globalAlpha=Math.min(1,e.dark*1.2);
  gm.under(g);
  const L=[{y:ps.pl.y,f:()=>drawPose(ps.pl,PLAYER_LOOK,true)}];
  e.mem.forEach((m,i)=>{const p=ps.m[i];if(p)L.push({y:p.y,f:()=>drawPose(p,m.look,false,m)})});
  L.sort((a,b)=>a.y-b.y);for(const o of L)o.f();
  gm.over(g);
  // キラッ（メッセージの主）
  if(e.kira){const i=e.mem.indexOf(e.kira.a),p=ps.m[i];if(p){const k=e.kira.t/.55;g.save();g.translate(p.x,p.y-40*(p.scale||1));g.rotate(T*3);g.fillStyle=`rgba(255,250,200,${k})`;for(let j=0;j<4;j++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,0);g.lineTo(4,-4);g.lineTo(0,-34*(1.3-k));g.lineTo(-4,-4);g.fill()}g.restore()}}
  g.restore();
}
function drawPose(p,look,isPl,m){
  const x=p.x,y=p.y;const hop=p.hop>0?Math.abs(Math.sin(p.hop*12))*10:0;let dir=p.dir===undefined?1:p.dir;if(isPl)dir=1;
  const lv=(!isPl&&talking===m)?level():0;
  drawMimeri(g,x,y-hop-lv*6,look,{lx:dir*.7,squash:p.squash||0,scale:p.scale||1,closed:!isPl&&ev&&ev.id==="kotatsu"&&Math.sin(T*.7+x)>.6,rot:isPl?pl.tilt:0});
}
function drawPostGesture(){
  const q=post&&post.stage==="gest"&&post.gest[post.i];if(!q||q.gt===undefined)return;const t=q.gt,m=q.m;const s=m.x<pl.x?-1:1;const f=m.look.fill;
  if(t<.5)return;const u=Math.min(1,(t-.5)/.2),pw=t<.5+.2?u:1;const mx=(pl.x+m.x)/2;
  if(q.k==="five"){const y=pl.y-60-(t<.7?(1-u)*10:0);drawHand(g,pl.x+s*8+(mx-pl.x-s*8)*(t>.7?1:u*.8),y,"r",7);drawHand(g,m.x-s*8+(mx-m.x+s*8)*(t>.7?1:u*.8),y,f,7);if(q.fx&&t<1){g.strokeStyle="#ffe14d";g.lineWidth=3;for(let i=0;i<6;i++){const a=i/6*7;g.beginPath();g.moveTo(mx+Math.cos(a)*10,y+Math.sin(a)*10);g.lineTo(mx+Math.cos(a)*20,y+Math.sin(a)*20);g.stroke()}}}
  else if(q.k==="shake"){const sh=t>.7&&t<1.3?Math.sin(t*28)*4:0;drawHand(g,mx-4*s+(1-pw)*-s*6,pl.y-22+sh,"r",6);drawHand(g,mx+4*s+(1-pw)*s*6,pl.y-22+sh,f,6)}
  else if(q.k==="hit"){const back=t<.78?Math.min(1,(t-.5)/.28):0;const hx=t<.78?m.x-s*6+s*back*10:pl.x+s*10,hy=t<.78?pl.y-56-back*14:pl.y-62;drawHand(g,hx,hy,f,7)}
  else if(q.k==="salute"){drawHand(g,m.x+s*-2,m.y-52+(1-pw)*16,f,6);g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(m.x,m.y-52);g.lineTo(m.x-s*10,m.y-48);g.stroke()}
}
function drawPl(){
  const hop=(pl.moving?hopY(pl.walk):0)+(pl.hop>0?Math.abs(Math.sin(pl.hop*12))*8:0);const sq=pl.moving?landSq(pl.walk):0;
  drawMimeri(g,pl.x,pl.y-hop,PLAYER_LOOK,{lx:pl.dir*.7,ly:pl.carry?-.6:0,squash:sq+(pl.flinch>0?.3:0),rot:pl.tilt,closed:pl.dizzy>0,noShadow:hop>1});
  if(hop>1){g.fillStyle="rgba(20,60,20,.22)";g.beginPath();g.ellipse(pl.x,pl.y+1,12,4,0,0,7);g.fill()}
  if(pl.dizzy>0)trouble(pl.x,pl.y-hop,PLAYER_LOOK,pl.dizzy);
  const top=mimeriTop(PLAYER_LOOK);
  // 持ち上げ中 / 抱えている
  let a=null,ax=0,ay=0;
  if(pl.lift){a=pl.lift.a;const u=Math.min(1,pl.lift.t/.6),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;ax=pl.lift.fx+(pl.x-pl.lift.fx)*e;ay=pl.lift.fy+(pl.y+top+8-pl.lift.fy)*e-Math.sin(u*Math.PI)*22;
    drawHand(g,pl.x-14,pl.y+top+6+(1-e)*30,"r",5);drawHand(g,pl.x+14,pl.y+top+6+(1-e)*30,"r",5);drawMimeri(g,ax,ay,a.look,{noShadow:e>.2,squash:u<.3?.35:0,lx:pl.dir*.5,ly:-.5})}
  if(pl.carry){a=pl.carry;const bob=Math.sin(pl.walk*Math.PI*2)*1.5;ax=pl.x;ay=pl.y-hop+top+8+bob;drawHand(g,pl.x-14,ay-2,"r",5);drawHand(g,pl.x+14,ay-2,"r",5);
    const r=a.act&&a.act.kind==="hit"&&a.act.phase==="bonk"?Math.sin(a.act.t*14)*.5:0;
    // 向かう方向に やりたいことがあれば ミメリ自身が 点滅（近いほど速く）
    const bl=pl.moving?guideBlink(a):0;
    if(bl>0){const gr=g.createRadialGradient(ax,ay-26,4,ax,ay-26,48);gr.addColorStop(0,`rgba(255,240,150,${.7*bl})`);gr.addColorStop(1,"rgba(255,240,150,0)");g.fillStyle=gr;g.fillRect(ax-50,ay-76,100,100)}
    drawMimeri(g,ax,ay-(a.hop>0?Math.sin(a.hop*10)*4:0),a.look,{noShadow:true,rot:r+a.tilt,lx:pl.dir*.5,squash:a.squash,alpha:bl>0?.55+.45*(1-bl):undefined});
    if(a.act&&a.act.kind==="hit"&&a.act.phase==="bonk"&&a.act.t>.2&&a.act.t<.5)drawHand(g,pl.x+6,ay-6,a.look.fill,6);
    if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give")drawFly(a)}
  if(pl.heart>0){const u=1-pl.heart/1.2;g.globalAlpha=Math.min(1,pl.heart*2);g.fillStyle=C.shu;const hx=pl.x,hy=pl.y-90-u*20;g.beginPath();g.moveTo(hx,hy+6);g.bezierCurveTo(hx-12,hy-4,hx-6,hy-12,hx,hy-5);g.bezierCurveTo(hx+6,hy-12,hx+12,hy-4,hx,hy+6);g.fill();g.globalAlpha=1}
}
function guideBlink(a){let best=0;for(const w of wantsOf(a)){const P=PLACES[WANT[w.want].place];const dx=P.x-pl.x,dy=P.y-pl.y,d=Math.hypot(dx,dy);if(d<90)continue;const cos=(dx*pl.fx+dy*pl.fy)/d;if(cos<.85)continue;const near=Math.max(0,Math.min(1,1-(d-120)/1600)),f=.8+near*6,on=Math.max(0,Math.sin(T*f*Math.PI*2))*(isDone(a,w.want)?.5:1);best=Math.max(best,on)}return best}
function trouble(x,y,L,k){const top=y+mimeriTop(L);g.fillStyle=`rgba(120,190,255,${Math.min(1,k)})`;g.beginPath();g.moveTo(x+18,top+2);g.quadraticCurveTo(x+24,top+12,x+18,top+14);g.quadraticCurveTo(x+12,top+12,x+18,top+2);g.fill();
  g.strokeStyle=`rgba(30,30,30,${Math.min(1,k)*.7})`;g.lineWidth=1.8;g.beginPath();for(let i=0;i<14;i++){const a=i*.7+T*6,r=2+i*.6;g.lineTo(x-16+Math.cos(a)*r,top-4+Math.sin(a)*r*.6)}g.stroke()}
function drawFly(a){const act=a.act;const u=Math.min(1,act.t/.55);const fx=act.fx??a.x,fy=act.fy??a.y-50;const x=fx+(pl.x-fx)*u,y=fy+(pl.y-56-fy)*u-Math.sin(u*Math.PI)*30;blitIcon(g,act.item.type,x,y,.44)}
function drawAI(a){
  let x=a.x,y=a.y;const moving=a.prevx!==undefined&&Math.hypot(a.x-a.prevx,a.y-a.prevy)>.3;a.prevx=a.x;a.prevy=a.y;
  let hop=moving?hopY(a.walk):0;if(a.hop>0)hop+=Math.abs(Math.sin(a.hop*12))*10;if(a.excl>0)hop=Math.abs(Math.sin(a.excl*14))*8;
  if(a.state==="beckon"&&call&&(call.owner===a||callReady()))hop=Math.max(hop,Math.max(0,Math.sin(T*7))*14);
  if(a.shake>0)x+=Math.sin(T*60)*3*a.shake;const lv=talking===a?level():0;hop+=lv*8;
  drawMimeri(g,x,y-hop,a.look,{walk:0,lx:a.dir*.6,rot:a.rot+a.tilt,squash:a.squash+(moving?landSq(a.walk):0),noShadow:hop>1,closed:a.dizzy>0});
  if(hop>1){g.fillStyle="rgba(20,60,20,.22)";g.beginPath();g.ellipse(x,y+1,12,4,0,0,7);g.fill()}
  if(a.dizzy>0)trouble(x,y-hop,a.look,a.dizzy);
  if(a.sweat>0){const top=y-hop+mimeriTop(a.look);g.fillStyle="rgba(120,190,255,.9)";g.beginPath();g.arc(x-16,top+6,3,0,7);g.arc(x+18,top+2,2.5,0,7);g.fill()}
  if(a.act&&(a.act.kind==="hit"||a.act.kind==="hitOther")&&a.act.phase==="bonk"){const t=a.act.t;if(t<.32)drawHand(g,x-a.dir*4,y-48-t*30,a.look.fill,6);else if(t<.55)drawHand(g,x+a.dir*18,y-38,a.look.fill,6)}
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="back")blitIcon(g,a.act.item.type,x,y-66-hop,.38);
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give"&&pl.carry!==a)drawFly(a);
  if(a.act&&a.act.kind==="flee"&&a.act.t<7&&a.excl<=0){g.strokeStyle="rgba(0,0,0,.35)";g.lineWidth=2;for(const dy of[-30,-20,-10]){g.beginPath();g.moveTo(x-a.dir*16,y+dy);g.lineTo(x-a.dir*28,y+dy);g.stroke()}}
  a.dx=x;a.dy=y-hop;
}
// 頭の上：「！」と 回想ふきだし（ほかの人が必要なら 名前・グループ名）
function drawOver(a){
  const carried=pl.carry===a;if(carried||(pl.lift&&pl.lift.a===a))return;
  const x=a.dx??a.x,y=a.dy??a.y;const top=y+mimeriTop(a.look);
  if(a.excl>0){g.fillStyle=C.shu;g.font="900 30px sans-serif";g.textAlign="center";g.fillText("!",x,top-6);return}
  let w=null,fuzzy=false,names=[];
  if(a.state==="idle"&&a.d.main){w=a.d.main.want;fuzzy=true;names=(a.d.main.with||[])}
  if(call&&call.owner===a&&!callReady()&&(call.mem.length>1||call.seats)){w=call.w.want;names=call.mem.slice(1).filter(m=>!arrived(m)).map(m=>m.d.name);if(call.seats)names=names.concat(call.withG)}
  if(!w)return;
  const bob=Math.sin(T*2+hash(a.id))*3,bx=x+16,by=top-32+bob;
  g.font="800 12px 'M PLUS Rounded 1c',sans-serif";const label=names.slice(0,3).join("・")+(names.length>3?"…":"");const tw=label?Math.max(60,g.measureText(label).width+20):60;
  g.fillStyle="rgba(255,255,255,.96)";
  if(fuzzy){g.beginPath();for(const[dx,dy,r]of[[-14,0,16],[2,-8,18],[16,0,15],[0,8,15]]){g.moveTo(bx+dx+r,by+dy);g.arc(bx+dx,by+dy,r,0,7)}g.fill();g.beginPath();g.arc(x+4,top-4,4,0,7);g.arc(x+8,top-12,5.5,0,7);g.fill()}
  else{g.beginPath();g.roundRect(bx-30,by-22,60,44,14);g.fill();g.beginPath();g.moveTo(bx-8,by+20);g.lineTo(x+2,top+2);g.lineTo(bx+6,by+20);g.fill()}
  if(label){g.beginPath();g.roundRect(bx-tw/2,by+20,tw,22,11);g.fill();g.fillStyle=fuzzy?"rgba(40,90,200,.75)":"#2a6fd6";g.textAlign="center";g.textBaseline="middle";g.fillText(label,bx,by+31)}
  if(fuzzy){g.globalAlpha=.55+.15*Math.sin(T*1.7);blitIcon(g,w,bx,by+2,.62,true);g.globalAlpha=1}else blitIcon(g,w,bx,by+2,.62);
}

// テスト用
window.__fm={get pl(){return pl},get ais(){return ais},get call(){return call},get ev(){return ev},get msg(){return msg},get post(){return post},get coins(){return coins},set coins(v){coins=v;updCoin()},get open(){return open},pocket,action,startCall,cancelCall,untie:()=>untie(),closeMsg};
