// They make my world：プレイヤー側（横画面）
import {$,store,ensureAudio,decodeVoice,playBuf,level,sfx,isTouch,copy} from "./common.js";
import {WW,WH,C,SPOTS,WANT,ROADS,TREES,SOLIDS,onLand,drawBackground,drawTree,drawCar,drawFerris,drawPlayer,drawAI,drawIcon} from "./world.js";
import {initBoard,openBoard} from "./board.js";

const MYW="tmmw_worlds";
let code=null,worldName="",bg=null,cv,g,W=0,H=0,DPR=1,Z=1,running=false;
const cam={x:1200,y:900};
const pl={x:1200,y:960,dir:1,walk:0,carry:null,lock:false,flinch:0,heart:0};
let ais=[],items=[],parts=[],scene=null,gather=null,rumorN=0;
const pocket={candy:0,flower:0};
const car={x:SPOTS.garage.x,y:SPOTS.garage.y,ang:0};
let doneMap={},T=0;
const keys=new Set();const stick={on:false,id:null,ox:0,oy:0,dx:0,dy:0};
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

/* ============ はじまり ============ */
export async function start(){
  cv=$("cv");g=cv.getContext("2d");bg=drawBackground();
  addEventListener("resize",resize);resize();initInput();initBoard();initMenu();
  const q=new URLSearchParams(location.search).get("w");
  showTitle(q);
  requestAnimationFrame(loop);
}
function worldsList(){try{return JSON.parse(localStorage.getItem(MYW))||[]}catch(e){return[]}}
function rememberWorld(c,n){const l=worldsList().filter(w=>w.code!==c);l.unshift({code:c,name:n});localStorage.setItem(MYW,JSON.stringify(l.slice(0,8)))}
function showTitle(q){
  $("title").hidden=false;$("hud").hidden=true;
  const box=$("tCont");box.innerHTML="";
  for(const w of worldsList()){const b=document.createElement("button");b.className="tw";b.textContent=w.name;b.onclick=()=>enter(w.code);box.appendChild(b)}
  $("tName").value="";$("tGo").disabled=true;
  $("tName").oninput=()=>$("tGo").disabled=!$("tName").value.trim();
  $("tGo").onclick=async()=>{const n=$("tName").value.trim().slice(0,12);if(!n)return;$("tGo").disabled=true;ensureAudio();
    try{const c=await store.createWorld(n);rememberWorld(c,n);enter(c)}catch(e){$("tGo").disabled=false}};
  if(q)enter(q.toUpperCase());
}
async function enter(c){
  ensureAudio();sfx.ok();
  const w=await store.getWorld(c).catch(()=>null);if(!w){showTitle();return}
  code=c;worldName=w.name;rememberWorld(c,w.name);
  try{doneMap=JSON.parse(localStorage.getItem("tmmw_done_"+c))||{}}catch(e){doneMap={}}
  history.replaceState(null,"","?w="+c);
  $("title").hidden=true;$("hud").hidden=false;$("menuName").textContent=w.name;
  $("menuLink").value=joinURL();
  pl.x=SPOTS.home.x;pl.y=SPOTS.home.y+70;cam.x=pl.x;cam.y=pl.y;
  ais=[];items=[];for(let i=0;i<34;i++)spawnItem();
  await refresh();running=true;
  setInterval(refresh,20000);
}
const joinURL=()=>location.origin+location.pathname+"?join="+code;
async function refresh(){
  let list=[];try{list=await store.listAIs(code)}catch(e){return}
  for(const d of list){const a=ais.find(x=>x.id===d.id);if(a){if((d.updatedAt||0)!==(a.d.updatedAt||0)){a.d=d;a.look=d.look||a.look}}else ais.push(mkAI(d))}
  try{rumorN=(await store.listRumors(code)).length}catch(e){}
}

/* ============ AI ============ */
const wantsOf=a=>[a.d.main,...(a.d.wants||[])].filter(w=>w&&WANT[w.want]);
const isDone=(a,w)=>(doneMap[a.id]||[]).includes(w);
function markDone(a,w){const l=doneMap[a.id]||(doneMap[a.id]=[]);if(!l.includes(w))l.push(w);try{localStorage.setItem("tmmw_done_"+code,JSON.stringify(doneMap))}catch(e){}}
function mkAI(d){
  const h=hash(d.id);let x=0,y=0;
  for(let k=0;k<30;k++){const an=((h>>(k%20))%628)/100+k,r=120+((h>>3)+k*37)%200;x=SPOTS.home.x+Math.cos(an)*r*1.5;y=SPOTS.home.y+60+Math.sin(an)*r*.8;if(!blocked(x,y,14))break}
  const a={id:d.id,d,x,y,hx:x,hy:y,look:d.look||{type:"owl",s:1},walk:0,dir:1,cd:{},act:null,tx:null,ty:null,excl:0,seekCd:rand(2,6),wantNow:null,waitT:0,rot:0,squash:0,shake:0,hop:0,inScene:false,pose:null};
  a.state=d.main&&isDone(a,d.main.want)?"free":"idle";
  return a;
}
function blocked(x,y,r=12){
  if(!onLand(x,y))return true;
  for(const t of TREES)if(Math.hypot(t.x-x,t.y-y)<t.r*.55+r)return true;
  for(const s of SOLIDS)if(Math.hypot(s.x-x,s.y-y)<s.r+r)return true;
  return false;
}
function moveTo(a,x,y,sp,dt){
  const d=Math.hypot(x-a.x,y-a.y);if(d<3)return true;
  const st=Math.min(d,sp*dt),base=Math.atan2(y-a.y,x-a.x);
  for(const off of[0,.6,-.6,1.2,-1.2,1.8,-1.8]){const an=base+off,nx=a.x+Math.cos(an)*st,ny=a.y+Math.sin(an)*st;if(!blocked(nx,ny,10)||d<20){a.x=nx;a.y=ny;break}}
  a.walk+=dt*sp/40;if(Math.abs(x-a.x)>2)a.dir=x>a.x?1:-1;return d<8;
}
function slotPos(spot,i,n){const an=Math.PI*.15+i/Math.max(1,n)*Math.PI*2;return{x:spot.x+Math.cos(an)*70,y:spot.y+40+Math.sin(an)*36}}
function spotOf(w){return SPOTS[WANT[w].spot]}

/* ---- 声 ---- */
const vcache={};let talking=null;
async function getVoice(id){if(!vcache[id])vcache[id]=store.loadVoice(code,id).then(u=>decodeVoice(u));return vcache[id]}
async function speak(a,id){if(!id)return;try{const b=await getVoice(id);talking=a;await playBuf(b);}catch(e){}talking=null}
function speakFree(a,id){if(id&&!talking&&!scene)speak(a,id)}

/* ---- ルーティン ---- */
function routines(a,dt,carried){
  if(scene||a.act||talking===a)return;
  for(const r of a.d.routines||[]){
    if(r.type==="gesture")continue;const k=r.type+(r.param||"");
    if(a.cd[k]===undefined)a.cd[k]=rand(2,7);a.cd[k]-=dt;if(a.cd[k]>0)continue;
    const act=tryRoutine(a,r,carried);a.cd[k]=act?rand(10,20):rand(2,4);
    if(act){a.act={...act,r,t:0};return}
  }
}
function tryRoutine(a,r,carried){
  switch(r.type){
    case"candy":case"flower":{let best=null,bd=carried?110:300;for(const it of items)if(it.type===r.type&&!it.gone&&!it.held){const d=dist(it,a);if(d<bd){bd=d;best=it}}
      if(!best)return null;best.held=a;return{kind:"fetch",item:best,phase:carried?"grab":"go"}}
    case"hit":return{kind:"hit",phase:carried?"bonk":"go"};
    case"roll":{if(carried){pl.carry=null;a.x=pl.x+pl.dir*28;a.y=pl.y+6;if(blocked(a.x,a.y))a.x=pl.x;sfx.drop()}return{kind:"roll",dir:Math.random()<.5?-1:1}}
    case"shout":if(!r.voice)return null;speak(a,r.voice);return{kind:"shout",spoke:true};
    case"hitOther":{const lim=carried?90:320;let tg=null;
      if(r.param&&r.param.startsWith("g:")){const gn=r.param.slice(2);let bd=lim;for(const x of ais)if(x!==a&&!x.inScene&&x.d.group===gn&&pl.carry!==x){const d=dist(x,a);if(d<bd){bd=d;tg=x}}}
      else tg=ais.find(x=>x.id===r.param);
      if(!tg||tg===a||tg.inScene||pl.carry===tg)return null;if(dist(tg,a)>lim)return null;return{kind:"hitOther",target:tg,phase:carried?"bonk":"go"}}
  }
  return null;
}
function endAct(a){const act=a.act;a.act=null;a.rot=0;if(act&&!act.spoke)speakFree(a,act.r.voice)}
function runAct(a,dt){
  const act=a.act;act.t+=dt;const carried=pl.carry===a;
  switch(act.kind){
    case"fetch":{const it=act.item;
      if(act.phase==="go"){if(carried){act.phase="grab";break}moveTo(a,it.x,it.y,190,dt);if(dist(a,it)<16){it.held=a;it.gone=true;act.phase="back";sfx.pick()}if(act.t>9){it.held=null;endAct(a)}}
      else if(act.phase==="grab"){it.gone=true;act.fx=it.x;act.fy=it.y;act.phase="give";act.t=0;sfx.pick()}
      else if(act.phase==="back"){if(carried){act.phase="give";act.t=0;break}moveTo(a,pl.x+pl.dir*-22,pl.y+4,200,dt);if(dist(a,pl)<34||act.t>10){act.phase="give";act.t=0;act.fx=a.x;act.fy=a.y-50}}
      else if(act.phase==="give"){if(act.fx===undefined){act.fx=a.x;act.fy=a.y-50}if(act.t>.55){pocket[it.type]++;sfx.pop();pl.heart=1.2;updPocket();endAct(a)}}
      break}
    case"hit":
      if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,pl.x-pl.dir*24,pl.y+2,230,dt);if(dist(a,pl)<32){act.phase="bonk";act.t=0}if(act.t>6)endAct(a)}
      else{if(!act.hit&&act.t>.18){act.hit=1;sfx.bonk();pl.flinch=.5;a.hop=.3}if(act.t>.7)endAct(a)}
      break;
    case"roll":if(act.t<.05)sfx.roll();a.rot+=dt*12*act.dir;{const nx=a.x+act.dir*45*dt;if(!blocked(nx,a.y,10))a.x=nx}if(act.t>2.2)endAct(a);break;
    case"shout":a.shake=1;if(act.t>1.4&&talking!==a)endAct(a);break;
    case"hitOther":{const tg=act.target;
      if(act.phase==="go"){if(carried){act.phase="bonk";act.t=0;break}moveTo(a,tg.x-24,tg.y+2,230,dt);if(dist(a,tg)<34){act.phase="bonk";act.t=0}if(act.t>7)endAct(a)}
      else{if(!act.hit&&act.t>.18){act.hit=1;sfx.bonk();tg.squash=1;a.hop=.3}if(act.t>.8)endAct(a)}
      break}
  }
}

function updAI(a,dt){
  a.excl=Math.max(0,a.excl-dt);a.squash=Math.max(0,a.squash-dt*2.5);a.shake=Math.max(0,a.shake-dt*1.5);a.hop=Math.max(0,a.hop-dt);
  if(a.inScene)return;
  if(pl.carry===a){if(a.act)runAct(a,dt);if(pl.carry===a){a.x=pl.x;a.y=pl.y+1;routines(a,dt,true)}return}
  if(a.act){runAct(a,dt);return}
  const dp=dist(a,pl);
  if(a.state==="idle"){if(dp<200&&Math.abs(pl.x-a.x)>6)a.dir=pl.x>a.x?1:-1;return}
  if(a.state==="join"){if(a.excl>0)return;if(moveTo(a,a.tx,a.ty,220,dt))a.state="gathered";return}
  if(a.state==="gathered")return;
  if(a.state==="run"){if(a.excl>0)return;if(moveTo(a,a.tx,a.ty,220,dt)){a.state="wait";a.waitT=30}return}
  if(a.state==="wait"){a.waitT-=dt;if(dp<200)a.dir=pl.x>a.x?1:-1;
    const s=spotOf(a.wantNow.want);if(Math.hypot(pl.x-s.x,pl.y-s.y)<130&&!scene&&!gather){startWant(a,a.wantNow);return}
    if(a.waitT<0){a.state="free";a.seekCd=rand(15,25);a.tx=null}return}
  // free
  a.seekCd-=dt;
  if(dp<260&&a.seekCd<=0&&!scene&&!gather){const ws=wantsOf(a);if(ws.length){const w=ws[Math.floor(Math.random()*ws.length)];a.wantNow=w;const p=slotPos(spotOf(w.want),hash(a.id)%5,5);a.tx=p.x;a.ty=p.y;a.state="run";a.excl=1;a.hop=.4;sfx.pop();return}}
  if(dp<160)routines(a,dt,false);
  if(a.tx===null||Math.random()<.002){for(let k=0;k<8;k++){const x=a.hx+rand(-140,140),y=a.hy+rand(-90,90);if(!blocked(x,y)){a.tx=x;a.ty=y;break}}}
  if(a.tx!==null&&moveTo(a,a.tx,a.ty,55,dt)){a.tx=null}
}

/* ---- やりたいこと ---- */
function checkArrival(a){
  if(gather&&gather.mem.includes(a))return;
  const ws=wantsOf(a);ws.sort((x,y)=>(x===a.d.main?-1:0)-(y===a.d.main?-1:0));
  for(const w of ws){const s=spotOf(w.want);if(Math.hypot(a.x-s.x,a.y-s.y)<140){startWant(a,w);return true}}
  return false;
}
function startWant(a,w){
  if(scene||gather)return;
  if(w.group&&a.d.group){
    const mem=ais.filter(x=>x.d.group===a.d.group);const s=spotOf(w.want);
    gather={owner:a,w,mem,spot:s,t:0,seat:mem.length<2};
    mem.forEach((m,i)=>{m.slot=slotPos(s,i,Math.max(mem.length,2));});
    if(pl.carry!==a&&a.state!=="idle")a.state="gathered";
    a.hop=.4;sfx.pop();
    for(const m of mem){if(m===a||pl.carry===m)continue;
      const ok=(m.d.joins||[]).some(j=>j.aid===a.id&&j.want===w.want);
      if(ok){m.prev=m.state;m.act=null;m.state="join";m.excl=.9;m.hop=.4;m.tx=m.slot.x;m.ty=m.slot.y}}
    return;
  }
  startScene(w,[a],a);
}
function updGather(dt){
  if(!gather)return;gather.t+=dt;const s=gather.spot;
  const own=gather.owner;
  if(Math.hypot(own.x-s.x,own.y-s.y)>260){for(const m of gather.mem)if(m.state==="join"||m.state==="gathered")m.state=m.d.main&&isDone(m,m.d.main.want)?"free":"idle";gather=null;return}
  if(gather.seat)return;
  const all=gather.mem.every(m=>pl.carry!==m&&!m.act&&Math.hypot(m.x-s.x,m.y-s.y)<150);
  if(all&&gather.t>.8){const gm=gather;gather=null;startScene(gm.w,gm.mem,gm.owner)}
}

/* ============ 遊ぶ ============ */
function startScene(w,mem,owner){
  if(pl.carry){const c=pl.carry;pl.carry=null;c.x=pl.x;c.y=pl.y}
  const id=w.want,drive=id.startsWith("drive");
  scene={w,id,mem,owner,t:0,phase:drive?"board":"play",spot:spotOf(id),drive,dest:drive?SPOTS[WANT[id].dest]:null,fx:{},talkQ:[],gestQ:[]};
  pl.lock=true;pl.goto=null;mem.forEach(m=>{m.inScene=true;m.act=null;m.rot=0});
  // 話す順
  for(const m of mem){const all=[m.d.main,...(m.d.wants||[])].filter(x=>x&&x.want===id&&x.voice);if(all.length&&(m===owner||true))scene.talkQ.push([m,all[0].voice])}
  scene.talkQ.sort((a,b)=>(a[0]===owner?-1:0)-(b[0]===owner?-1:0));
  for(const m of mem)for(const r of m.d.routines||[])if(r.type==="gesture")scene.gestQ.push([m,r]);
  sfx.ok();
}
function nextPhase(){
  const s=scene;s.t=0;
  if(s.phase==="board"){s.phase="go";sfx.engine();return}
  if(s.phase==="go"){s.phase="play";return}
  if(s.phase==="play"){s.phase="talk";runTalk();return}
  if(s.phase==="talk"){s.phase="gest";s.gi=0;return}
  if(s.phase==="gest"){if(s.drive){s.phase="back";sfx.engine();return}return endScene()}
  if(s.phase==="back")return endScene();
}
async function runTalk(){const s=scene;for(const[m,v]of s.talkQ){if(scene!==s)return;s.talker=m;await speak(m,v)}s.talker=null;if(scene===s)s.talkDone=true}
function endScene(){
  const s=scene;scene=null;pl.lock=false;
  if(s.drive){car.x=SPOTS.garage.x;car.y=SPOTS.garage.y;car.ang=0;pl.x=car.x-20;pl.y=car.y+60}
  s.mem.forEach((m,i)=>{m.inScene=false;m.pose=null;
    const q=s.P&&s.P.m.get(m);const p=s.drive?{x:car.x+30+i*26,y:car.y+60}:(q&&!q.hide?q:m);m.x=p.x;m.y=p.y;if(blocked(m.x,m.y))m.x=pl.x+20,m.y=pl.y;
    const mine=wantsOf(m).find(w=>w.want===s.id);if(mine)markDone(m,s.id);
    if(m.state!=="free"&&m.d.main&&isDone(m,m.d.main.want)){m.state="free";m.hx=m.x;m.hy=m.y;confetti(m.x,m.y-40);sfx.yay();m.hop=.6}
    else if(m.state!=="free")m.state="idle";
    m.seekCd=rand(18,30);m.tx=null;});
  if(!s.drive&&s.P&&!s.P.pl.hide){pl.x=s.P.pl.x;pl.y=s.P.pl.y+(s.id==="kotatsu"?24:0)}
}
function confetti(x,y){for(let i=0;i<40;i++)parts.push({x,y,vx:rand(-160,160),vy:rand(-260,-60),life:rand(1,1.8),c:["#e8452c","#fff","#f5c518","#4aa3e0","#8fd06a"][i%5],r:rand(2,4)})}

// 遊びの すがた（毎フレーム）
function pose(s,dt){
  const sp=s.drive&&["play","talk","gest"].includes(s.phase)?s.dest:s.spot,t=s.t,T2=T;const P={pl:{x:sp.x,y:sp.y,dir:1,arms:"down"},m:new Map(),draw:[]};
  const M=s.mem,n=M.length;
  const set=(m,x,y,o={})=>P.m.set(m,{x,y,...o});
  if(s.drive&&(s.phase==="board"||s.phase==="go"||s.phase==="back")){
    P.pl.hide=true;M.forEach(m=>set(m,car.x,car.y,{hide:true}));return P}
  switch(s.id){
    case"pingpong":{P.pl.x=sp.x-82;P.pl.y=sp.y+4;P.pl.dir=1;M.forEach((m,i)=>set(m,sp.x+82+(i?20:0),sp.y+4+(i?(i%2?-40:40):0),{dir:-1}));
      const per=1.1,u=(t%per)/per,k=Math.floor(t/per);const fromL=k%2===0;const x0=fromL?sp.x-66:sp.x+66,x1=fromL?sp.x+66:sp.x-66;
      const bx=x0+(x1-x0)*u,by=sp.y-14-Math.sin(u*Math.PI)*34+(u>.5?0:0);
      if(s.fx.k!==k){s.fx.k=k;sfx.pong()}
      P.draw.push(G=>{G.fillStyle=C.shadow;G.beginPath();G.ellipse(bx,sp.y+2,4,2,0,0,7);G.fill();G.fillStyle="#fff";G.beginPath();G.arc(bx,by,4.5,0,7);G.fill()});
      P.pl.arms=fromL&&u<.15?"swing":"down";P.pl.armA=-.6;break}
    case"darts":{P.pl.x=sp.x-40;P.pl.y=sp.y+92;M.forEach((m,i)=>set(m,sp.x+20+i*30,sp.y+92));
      const per=.9,k=Math.floor(t/per),u=(t%per)/per;s.fx.stuck=s.fx.stuck||[];
      if(s.fx.k!==k){if(s.fx.cur)s.fx.stuck.push(s.fx.cur);s.fx.k=k;const who=k%(n+1);const fr=who===0?P.pl:P.m.get(M[who-1]);s.fx.cur={fx:fr.x,fy:fr.y-30,tx:sp.x+rand(-18,18),ty:sp.y-28+rand(-18,18),hit:false}}
      const c=s.fx.cur;if(u>.6&&!c.hit){c.hit=true;sfx.thunk()}const v=Math.min(1,u/.6);const dx=c.fx+(c.tx-c.fx)*v,dy=c.fy+(c.ty-c.fy)*v-Math.sin(v*Math.PI)*20;
      P.draw.push(G=>{for(const d of[...s.fx.stuck.slice(-8),{tx:dx,ty:dy}]){G.strokeStyle=C.shu;G.lineWidth=2.5;G.beginPath();G.moveTo(d.tx,d.ty);G.lineTo(d.tx+5,d.ty+9);G.stroke()}});
      if(k%(n+1)===0&&u<.3){P.pl.arms="swing";P.pl.armA=-1.2}break}
    case"golf":{P.pl.x=sp.x-92;P.pl.y=sp.y+12;M.forEach((m,i)=>set(m,sp.x-130-i*20,sp.y-26+i*30,{dir:1}));
      const per=2.6,k=Math.floor(t/per),u=(t%per)/per;if(s.fx.k!==k){s.fx.k=k;sfx.swing();s.fx.cup=false}
      const fly=Math.max(0,Math.min(1,(u-.2)/.55));if(fly>=1&&!s.fx.cup){s.fx.cup=true;sfx.cup();M.forEach(m=>m.hop=.4)}
      const bx=sp.x-78+(sp.x+40-(sp.x-78))*fly,by=sp.y+12+(0-12)*fly-Math.sin(fly*Math.PI)*60;
      P.pl.arms="swing";P.pl.armA=u<.2?-2.4+u*6:.9;
      P.draw.push(G=>{if(fly<1){G.fillStyle=C.shadow;G.beginPath();G.ellipse(bx,sp.y+12-12*fly,3,1.5,0,0,7);G.fill();G.fillStyle="#fff";G.beginPath();G.arc(bx,by,3.5,0,7);G.fill()}});break}
    case"bar":{const cx=sp.x,cy=sp.y+26,tot=n+1;
      const pos=i=>{const an=Math.PI+i/tot*Math.PI*2;return{x:cx+Math.cos(an)*82,y:cy+8+Math.sin(an)*40}};
      const p0=pos(0);P.pl.x=p0.x;P.pl.y=p0.y;P.pl.dir=p0.x<cx?1:-1;M.forEach((m,i)=>{const p=pos(i+1);set(m,p.x,p.y,{dir:p.x<cx?1:-1})});
      const per=1.8,k=Math.floor(t/per),u=(t%per)/per;if(s.fx.k!==k){s.fx.k=k;sfx.clink();M.forEach(m=>m.hop=.25)}
      const up=u<.25;P.pl.arms=up?"up":"down";
      P.after=G=>{const mugs=[[P.pl.x,P.pl.y],...M.map(m=>[P.m.get(m).x,P.m.get(m).y])];for(const[x,y]of mugs){const mx=x+(cx-x)*(up?.4:.25),my=y-(up?56:34);G.fillStyle="#f2b330";G.fillRect(mx-5,my,10,13);G.fillStyle="#fff";G.fillRect(mx-6,my-4,12,5)}
        if(up){G.strokeStyle="#f5c518";G.lineWidth=2.5;for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.45;G.beginPath();G.moveTo(cx+Math.cos(a)*14,cy-50+Math.sin(a)*14);G.lineTo(cx+Math.cos(a)*24,cy-50+Math.sin(a)*24);G.stroke()}}};
      break}
    case"battle":{P.pl.x=sp.x;P.pl.y=sp.y+10;M.forEach((m,i)=>{const an=i/n*Math.PI*2;set(m,sp.x+Math.cos(an)*44,sp.y+10+Math.sin(an)*24)});
      s.fx.en=s.fx.en||[];s.fx.sh=s.fx.sh||[];s.fx.sp=(s.fx.sp||0)-dt;s.fx.fi=(s.fx.fi||0)-dt;
      if(s.fx.sp<=0&&t<4.6){s.fx.sp=.35;const an=rand(0,Math.PI*2);s.fx.en.push({x:sp.x+Math.cos(an)*230,y:sp.y+Math.sin(an)*140,hp:1,w:rand(0,6)})}
      for(const e of s.fx.en){const a=Math.atan2(sp.y-e.y,sp.x-e.x);e.x+=Math.cos(a)*55*dt;e.y+=Math.sin(a)*55*dt;e.w+=dt*8}
      if(s.fx.fi<=0&&s.fx.en.length){s.fx.fi=.22;const shooters=[P.pl,...M.map(m=>P.m.get(m))];const sh=shooters[Math.floor(rand(0,shooters.length))];let best=null,bd=1e9;for(const e of s.fx.en){const d=Math.hypot(e.x-sh.x,e.y-sh.y);if(d<bd){bd=d;best=e}}
        if(best){s.fx.sh.push({x0:sh.x,y0:sh.y-22,x1:best.x,y1:best.y-12,l:.12});best.dead=true;sfx.pew();sfx.boom();for(let i=0;i<8;i++)parts.push({x:best.x,y:best.y-10,vx:rand(-90,90),vy:rand(-120,20),life:.5,c:"#8a8fa0",r:3})}}
      s.fx.en=s.fx.en.filter(e=>!e.dead);s.fx.sh.forEach(q=>q.l-=dt);s.fx.sh=s.fx.sh.filter(q=>q.l>0);
      P.pl.arms="swing";P.pl.armA=Math.sin(T2*10)*.3-.3;
      P.draw.push(G=>{for(const e of s.fx.en){G.fillStyle="#7d8294";G.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=(i%2?9:14)+Math.sin(e.w+i)*1.5;G.lineTo(e.x+Math.cos(a)*r,e.y-12+Math.sin(a)*r)}G.fill();G.fillStyle="#fff";G.beginPath();G.arc(e.x-4,e.y-14,2.5,0,7);G.arc(e.x+4,e.y-14,2.5,0,7);G.fill()}
        for(const q of s.fx.sh){G.strokeStyle="#f5c518";G.lineWidth=3;G.beginPath();G.moveTo(q.x0,q.y0);G.lineTo(q.x1,q.y1);G.stroke()}});break}
    case"kotatsu":{const seats=[[0,52],[-62,0],[62,0],[0,-50],[-40,46],[40,46]];const cx=sp.x,cy=sp.y;
      P.pl.x=cx+seats[0][0];P.pl.y=cy+seats[0][1];P.pl.sit=true;M.forEach((m,i)=>{const q=seats[(i+1)%seats.length];set(m,cx+q[0],cy+q[1],{dir:q[0]>0?-1:1,sit:true})});
      s.fx.z=(s.fx.z||0)-dt;if(s.fx.z<=0){s.fx.z=1.6;sfx.zzz()}
      P.after=G=>{G.fillStyle="#e98a63";G.beginPath();G.roundRect(cx-50,cy-38,100,76,12);G.fill();G.fillStyle=C.wood;G.beginPath();G.roundRect(cx-38,cy-30,76,58,5);G.fill();G.fillStyle="#f5a623";G.beginPath();G.arc(cx-8,cy-4,7,0,7);G.arc(cx+10,cy+4,7,0,7);G.fill();
        G.fillStyle=C.ink;G.font="bold 16px sans-serif";for(let i=0;i<3;i++){const ph=(T2*.6+i/3)%1;G.globalAlpha=1-ph;G.fillText("z",cx+40+ph*20+i*4,cy-60-ph*40);}G.globalAlpha=1};break}
    case"drive_cape":{const bx=sp.x-10,by=sp.y+70;P.pl.x=bx-16;P.pl.y=by;P.pl.dir=1;M.forEach((m,i)=>set(m,bx+12+i*24,by+(i%2)*6,{dir:1}));
      s.fx.w=(s.fx.w||0)-dt;if(s.fx.w<=0){s.fx.w=2.2;sfx.wave()}
      P.draw.push(G=>{for(let i=0;i<6;i++){const ph=(T2*.4+i/6)%1;G.strokeStyle=`rgba(255,255,255,${.7*(1-ph)})`;G.lineWidth=3;G.beginPath();G.arc(sp.x+60+i*12,sp.y-120+ph*30,20+ph*30,.2,1.2);G.stroke()}
        G.fillStyle="rgba(255,236,150,.9)";G.beginPath();G.arc(sp.x+170,sp.y-150,26,0,7);G.fill();G.fillStyle="rgba(255,236,150,.35)";for(let i=0;i<5;i++){G.fillRect(sp.x+130-i*14,sp.y-110+i*22,80+i*10,3)}});break}
    case"drive_park":{P.pl.hide=true;const riders=[pl,...M];s.fx.ride=riders;M.forEach(m=>set(m,0,0,{hide:true}));
      P.pl.x=sp.x;P.pl.y=sp.y+40;s.fx.y=(s.fx.y||0)-dt;if(s.fx.y<=0){s.fx.y=1.4;tone4()}break}
  }
  return P;
}
function tone4(){sfx.flower()}

function updScene(dt){
  const s=scene;s.t+=dt;
  if(s.phase==="board"){if(s.t>.9)nextPhase();return}
  if(s.phase==="go"||s.phase==="back"){
    const path=ROADS[WANT[s.id].dest];const pts=s.phase==="go"?path:[...path].reverse();
    let L=0;const seg=[];for(let i=0;i<pts.length-1;i++){const l=Math.hypot(pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]);seg.push(l);L+=l}
    let d=Math.min(1,s.t/4.2);d=d<.5?2*d*d:1-Math.pow(-2*d+2,2)/2;let rem=d*L;
    for(let i=0;i<seg.length;i++){if(rem<=seg[i]||i===seg.length-1){const u=Math.min(1,rem/seg[i]);car.x=pts[i][0]+(pts[i+1][0]-pts[i][0])*u;car.y=pts[i][1]+(pts[i+1][1]-pts[i][1])*u;car.ang=Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]);if(Math.abs(car.ang)>Math.PI/2)car.ang+=Math.PI;break}rem-=seg[i]}
    if(s.t>4.4)nextPhase();return}
  if(s.phase==="play"){if(s.t>5.2)nextPhase();return}
  if(s.phase==="talk"){if(s.talkDone||(!s.talkQ.length&&s.t>.3))nextPhase();return}
  if(s.phase==="gest"){
    if(s.gi>=s.gestQ.length){if(!talking)nextPhase();return}
    const[m,r]=s.gestQ[s.gi];
    if(!s.gs){s.gs={t:0};}const gs=s.gs;gs.t+=dt;
    const k=r.param||"hit";
    if(!gs.fx&&gs.t>.45){gs.fx=1;if(k==="hit"){sfx.bonk();pl.flinch=.5}else if(k==="five"){sfx.pop();for(let i=0;i<14;i++)parts.push({x:gs.x||pl.x,y:(gs.y||pl.y)-50,vx:rand(-120,120),vy:rand(-160,0),life:.6,c:"#f5c518",r:3})}else if(k==="shake"){sfx.tap();setTimeout(sfx.tap,180);setTimeout(sfx.tap,360)}else sfx.ok()}
    if(gs.t>1.5&&!gs.spoke){gs.spoke=true;gs.wait=speak(m,r.voice).then(()=>gs.done=true);if(!r.voice)gs.done=true}
    if(gs.done){s.gi++;s.gs=null}
  }
}

/* ============ 入力 ============ */
function initInput(){
  addEventListener("keydown",e=>{if(e.target.tagName==="INPUT"||e.target.tagName==="TEXTAREA")return;keys.add(e.key.toLowerCase());if([" ","enter","z","e"].includes(e.key.toLowerCase())){e.preventDefault();if(!e.repeat)action()}if(e.key.startsWith("Arrow"))e.preventDefault()});
  addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
  addEventListener("blur",()=>keys.clear());
  const st=$("stick");
  cv.addEventListener("pointerdown",e=>{if(!running)return;ensureAudio();if(e.pointerType==="mouse")return;if(e.clientX<innerWidth*.55&&!stick.on){stick.on=true;stick.id=e.pointerId;stick.ox=e.clientX;stick.oy=e.clientY;stick.dx=stick.dy=0;st.hidden=false;st.style.left=e.clientX+"px";st.style.top=e.clientY+"px";$("knob").style.transform="translate(-50%,-50%)"}});
  addEventListener("pointermove",e=>{if(stick.on&&e.pointerId===stick.id){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const l=Math.hypot(dx,dy),m=46;if(l>m){dx*=m/l;dy*=m/l}stick.dx=dx/m;stick.dy=dy/m;$("knob").style.transform=`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`}});
  const up=e=>{if(stick.on&&e.pointerId===stick.id){stick.on=false;stick.dx=stick.dy=0;st.hidden=true}};
  addEventListener("pointerup",up);addEventListener("pointercancel",up);
  $("aBtn").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();ensureAudio();action()});
  // マウス：クリックした方へ歩く
  cv.addEventListener("mousedown",e=>{if(!running)return;ensureAudio();const w=toWorld(e.clientX,e.clientY);const tgt=nearAction(w);if(tgt&&Math.hypot(tgt.x-pl.x,tgt.y-pl.y)<70){action();return}pl.goto=w});
  $("aBtn").hidden=!isTouch;
}
function toWorld(sx,sy){return{x:cam.x+(sx-W/2)/Z,y:cam.y+(sy-H/2)/Z}}
function nearAction(w){let best=null,bd=40;for(const a of ais){if(a.inScene)continue;const d=Math.hypot(a.x-w.x,a.y-25-w.y);if(d<bd){bd=d;best=a}}return best}
function interactTarget(){
  if(scene)return null;
  if(pl.carry)return{kind:"drop"};
  let best=null,bd=54;for(const a of ais){if(a.inScene||a.act&&a.act.kind==="roll")continue;const d=dist(a,pl);if(d<bd){bd=d;best=a}}
  if(best)return{kind:"ai",a:best};
  if(Math.hypot(pl.x-SPOTS.board.x,pl.y-SPOTS.board.y)<70)return{kind:"board"};
  if(gather&&gather.seat){const se=seatPos();if(Math.hypot(pl.x-se.x,pl.y-se.y)<60)return{kind:"seat"}}
  return null;
}
function seatPos(){const m=gather.mem.length;return slotPos(gather.spot,m,2)}
function action(){
  if(!running||scene||!$("board").hidden||!$("menu").hidden)return;
  const it=interactTarget();if(!it)return;
  if(it.kind==="drop"){const a=pl.carry;pl.carry=null;let x=pl.x+pl.dir*26,y=pl.y+4;if(blocked(x,y,10)){x=pl.x;y=pl.y+2}a.x=x;a.y=y;a.squash=.6;sfx.drop();
    if(a.state==="run"||a.state==="wait")a.state="free";if(!checkArrival(a)&&a.state!=="idle"&&a.state!=="gathered"&&a.state!=="join")a.state="free";return}
  if(it.kind==="ai"){const a=it.a;if(a.act){if(a.act.item)a.act.item.held=null;a.act=null;a.rot=0}pl.carry=a;a.hop=.3;sfx.pick();a.tx=null;
    if(gather&&gather.owner===a){gather.mem.forEach(m=>{if(m.state==="join"||m.state==="gathered")m.state=m.d.main&&isDone(m,m.d.main.want)?"free":"idle"});gather=null}
    return}
  if(it.kind==="board"){openBoard({code,viewerGroup:null,canPost:false,groups:[]});return}
  if(it.kind==="seat"){openMenu(true);return}
}

/* ============ メニュー ============ */
function initMenu(){
  $("menuBtn").onclick=()=>openMenu(false);
  $("menuClose").onclick=()=>{$("menu").hidden=true};
  $("menuCopy").onclick=()=>copy($("menuLink").value,()=>{$("menuCopy").classList.add("done");sfx.ok();setTimeout(()=>$("menuCopy").classList.remove("done"),1500)});
  $("menuBoard").onclick=()=>{$("menu").hidden=true;openBoard({code,viewerGroup:null,canPost:false,groups:[]})};
  $("menuTitle").onclick=()=>{location.href=location.pathname};
  const mc=$("menuIcon");const q=mc.getContext("2d");mc.width=120;mc.height=80;q.scale(2,2);drawIcon(q,"group",30,22,1.4);
}
function openMenu(focus){$("menu").hidden=false;sfx.pop();if(focus)$("menuLink").select()}
function updPocket(){for(const k of["candy","flower"]){const e=$("pk_"+k);e.hidden=!pocket[k];e.querySelector("b").textContent=pocket[k]}}

/* ============ アイテム ============ */
function spawnItem(type){
  type=type||(Math.random()<.5?"candy":"flower");
  for(let k=0;k<40;k++){const x=rand(250,2150),y=rand(220,1500);if(blocked(x,y,8))continue;if(Object.values(SPOTS).some(s=>Math.hypot(s.x-x,s.y-y)<90))continue;items.push({type,x,y,ph:Math.random()*6});return}
}

/* ============ ループ ============ */
function resize(){DPR=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+"px";cv.style.height=H+"px";Z=Math.max(.7,Math.min(1.6,Math.min(H/470,W/760)));
  $("rotate").hidden=!(isTouch&&H>W)}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;T+=dt;if(running)update(dt);draw();requestAnimationFrame(loop)}
function update(dt){
  pl.flinch=Math.max(0,pl.flinch-dt);pl.heart=Math.max(0,pl.heart-dt);
  if(!pl.lock&&$("board").hidden&&$("menu").hidden){
    let vx=0,vy=0;if(keys.has("arrowleft")||keys.has("a"))vx--;if(keys.has("arrowright")||keys.has("d"))vx++;if(keys.has("arrowup")||keys.has("w"))vy--;if(keys.has("arrowdown")||keys.has("s"))vy++;
    if(stick.on){vx=stick.dx;vy=stick.dy}
    if(vx||vy)pl.goto=null;
    if(pl.goto){const dx=pl.goto.x-pl.x,dy=pl.goto.y-pl.y,l=Math.hypot(dx,dy);if(l<6)pl.goto=null;else{vx=dx/l;vy=dy/l}}
    const l=Math.hypot(vx,vy);if(l>1){vx/=l;vy/=l}
    const sp=pl.carry?185:230;
    if(l>.1){const nx=pl.x+vx*sp*dt,ny=pl.y+vy*sp*dt;let moved=false;if(!blocked(nx,pl.y,11)){pl.x=nx;moved=true}if(!blocked(pl.x,ny,11)){pl.y=ny;moved=true}if(!moved)pl.goto=null;pl.walk+=dt*Math.min(1,l)*5.5;if(Math.abs(vx)>.1)pl.dir=vx>0?1:-1}
    else pl.walk=0;
  }
  for(const a of ais)updAI(a,dt);
  updGather(dt);
  if(scene){updScene(dt);if(scene){scene.P=pose(scene,dt);if(scene.P.after===undefined)scene.P.after=null}}
  for(const it of items)it.ph+=dt;
  if(items.filter(i=>!i.gone).length<34&&Math.random()<dt*.5)spawnItem();
  items=items.filter(i=>!i.gone||i.held);
  for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=420*dt;p.life-=dt}parts=parts.filter(p=>p.life>0);
  // カメラ
  let fx=pl.x,fy=pl.y-20;if(scene){if(scene.drive&&["board","go","back"].includes(scene.phase)){fx=car.x;fy=car.y}else{const sp=scene.drive?scene.dest:scene.spot;fx=sp.x;fy=sp.y+10}}
  cam.x+=(fx-cam.x)*Math.min(1,dt*5);cam.y+=(fy-cam.y)*Math.min(1,dt*5);
  const hw=W/2/Z,hh=H/2/Z;cam.x=Math.max(hw,Math.min(WW-hw,cam.x));cam.y=Math.max(hh,Math.min(WH-hh,cam.y));
  // Aボタンの光
  $("aBtn").classList.toggle("hot",!!interactTarget());
}

function draw(){
  g.setTransform(DPR,0,0,DPR,0,0);
  if(!running){g.fillStyle=C.sea1;g.fillRect(0,0,W,H);const z=Math.max(W/WW,H/WH)*1.25;g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-WW/2+Math.sin(T*.05)*80,-WH/2);g.drawImage(bg,0,0);for(const t of TREES)drawTree(g,t);g.restore();return}
  g.fillStyle=C.sea1;g.fillRect(0,0,W,H);
  g.save();g.translate(W/2,H/2);g.scale(Z,Z);g.translate(-cam.x,-cam.y);
  g.drawImage(bg,0,0);
  const vx0=cam.x-W/2/Z-80,vx1=cam.x+W/2/Z+80,vy0=cam.y-H/2/Z-80,vy1=cam.y+H/2/Z+140;const vis=o=>o.x>vx0&&o.x<vx1&&o.y>vy0&&o.y<vy1;
  // 掲示板の 付箋（数）
  {const b=SPOTS.board;const cs=["#fff59a","#ffc9d6","#bfeaff","#cff5b8"];for(let i=0;i<Math.min(10,rumorN);i++){g.fillStyle=cs[i%4];g.save();g.translate(b.x-24+(i%5)*12,b.y-54+Math.floor(i/5)*14);g.rotate((i*1.7%1-.5)*.4);g.fillRect(-5,-5,10,10);g.restore()}}
  // 集合の わっか
  if(gather){const s=gather.spot;const n=Math.max(gather.mem.length,2);g.setLineDash([6,6]);g.strokeStyle="rgba(255,255,255,.9)";g.lineWidth=3;g.beginPath();g.ellipse(s.x,s.y+40,96,50,0,0,7);g.stroke();g.setLineDash([]);
    for(let i=0;i<n;i++){const p=slotPos(s,i,n);const m=gather.mem[i];const filled=m&&Math.hypot(m.x-s.x,m.y-s.y)<150&&pl.carry!==m;g.fillStyle=filled?"rgba(255,255,255,.85)":"rgba(255,255,255,.25)";g.beginPath();g.ellipse(p.x,p.y,18,7,0,0,7);g.fill()}}
  // 下に 描くもの
  if(scene&&scene.P)for(const f of scene.P.draw)f(g);
  // 並べて 描く
  const L=[];
  for(const t of TREES)if(vis(t))L.push({y:t.y,f:()=>drawTree(g,t)});
  for(const it of items)if(!it.gone&&vis(it))L.push({y:it.y,f:()=>drawItem(it)});
  const inCar=scene&&scene.drive&&["board","go","back"].includes(scene.phase);
  L.push({y:car.y+10,f:()=>{drawCar(g,car.x,car.y,car.ang);if(inCar){const ps=[{look:null},...scene.mem];ps.forEach((p,i)=>{const ox=(i-ps.length/2+.5)*14;g.save();g.translate(car.x,car.y);g.rotate(car.ang);if(!p.look){g.fillStyle=C.shu;g.beginPath();g.arc(ox,-4,6,0,7);g.fill()}else{drawAI(g,ox,4,{...p.look,s:p.look.s*.5},T,{noShadow:true})}g.restore()})}}});
  const P=scene&&scene.P;
  {const pp=P?P.pl:null;if(!(pp&&pp.hide))L.push({y:pp?pp.y:pl.y,f:()=>drawPlayerNow(pp)})}
  for(const a of ais){const q=P&&P.m.get(a);if(q&&q.hide)continue;if(pl.carry===a)continue;const x=q?q.x:a.x,y=q?q.y:a.y;if(!vis({x,y}))continue;L.push({y,f:()=>drawAINow(a,q)})}
  // 空席
  if(gather&&gather.seat){const se=seatPos();L.push({y:se.y,f:()=>{g.save();g.globalAlpha=.55+.2*Math.sin(T*3);g.setLineDash([4,4]);g.strokeStyle="#fff";g.lineWidth=2.5;g.beginPath();g.ellipse(se.x,se.y-20,15,18,0,0,7);g.stroke();g.setLineDash([]);g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(se.x-6,se.y-20);g.lineTo(se.x+6,se.y-20);g.moveTo(se.x,se.y-26);g.lineTo(se.x,se.y-14);g.stroke();g.restore()}})}
  // 観覧車
  L.push({y:SPOTS.park.y,f:()=>drawFerris(g,SPOTS.park.x,SPOTS.park.y,T,scene&&scene.id==="drive_park"&&scene.fx.ride&&["play","talk","gest"].includes(scene.phase)?(gx,gy)=>{scene.fx.ride.forEach((p,i)=>{const ox=(i-(scene.fx.ride.length-1)/2)*7;if(p===pl){g.fillStyle=C.shu;g.beginPath();g.arc(gx+ox,gy-6,4,0,7);g.fill()}else{g.fillStyle=C.ink;g.beginPath();g.arc(gx+ox,gy-6,4,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(gx+ox,gy-7,1.4,0,7);g.fill()}})}:null)});
  L.sort((a,b)=>a.y-b.y);for(const o of L)o.f();
  if(P&&P.after)P.after(g);
  // 上に 描くもの：吹き出し
  for(const a of ais)drawBubble(a,P&&P.m.get(a));
  // 光る わっか（できること）
  const it=interactTarget();if(it&&!isTouch){let x,y;if(it.kind==="ai"){x=it.a.x;y=it.a.y}else if(it.kind==="board"){x=SPOTS.board.x;y=SPOTS.board.y}else if(it.kind==="seat"){const s=seatPos();x=s.x;y=s.y}
    if(x!==undefined){g.strokeStyle=`rgba(255,255,255,${.5+.4*Math.sin(T*6)})`;g.lineWidth=2.5;g.beginPath();g.ellipse(x,y,24,9,0,0,7);g.stroke()}}
  for(const p of parts){g.globalAlpha=Math.min(1,p.life*2);g.fillStyle=p.c;g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}g.globalAlpha=1;
  g.restore();
}
function drawItem(it){const b=Math.sin(it.ph*2)*1.5;g.save();g.translate(it.x,it.y);g.fillStyle=C.shadow;g.beginPath();g.ellipse(0,2,8,3,0,0,7);g.fill();drawIcon(g,it.type,0,-6+b,.75);g.restore()}
function drawPlayerNow(pp){
  const o=pp||{x:pl.x,y:pl.y,dir:pl.dir,arms:pl.carry?"up":"down"};
  let x=o.x,y=o.y;
  // ジェスチャー中
  let arms=o.arms,armA=o.armA;if(scene&&scene.phase==="gest"&&scene.gs){const[m,r]=scene.gestQ[scene.gi]||[];const k=r&&(r.param||"hit");const t=scene.gs.t;if(k==="five"&&t>.3&&t<1)arms="up";if(k==="shake"&&t>.3&&t<1.2){arms="swing";armA=Math.sin(t*30)*.3}if(k==="salute"&&t>.3&&t<1.4){arms="swing";armA=-2.2}}
  if(o.sit)y+=6;
  drawPlayer(g,x,y,T,{walk:pp?0:pl.walk,dir:o.dir,arms,armA,flinch:pl.flinch>0});
  if(pl.carry&&!pp){const a=pl.carry;const r=a.act&&a.act.kind==="hit"&&a.act.phase==="bonk"?Math.sin(a.act.t*14)*.5:0;drawAI(g,pl.x,pl.y-44-(a.hop>0?Math.sin(a.hop*10)*4:0),a.look,T,{noShadow:true,rot:r,lx:pl.dir*.5,squash:a.squash,walk:Math.sin(T*8)*.3});
    if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give")drawFly(a,pl.x,pl.y-90)}
  if(pl.heart>0){const u=1-pl.heart/1.2;g.globalAlpha=Math.min(1,pl.heart*2);g.fillStyle=C.shu;const hx=x,hy=y-66-u*20;g.beginPath();g.moveTo(hx,hy+6);g.bezierCurveTo(hx-12,hy-4,hx-6,hy-12,hx,hy-5);g.bezierCurveTo(hx+6,hy-12,hx+12,hy-4,hx,hy+6);g.fill();g.globalAlpha=1}
}
function drawFly(a,fromX,fromY){const act=a.act;const u=Math.min(1,act.t/.55);const fx=act.fx??fromX,fy=act.fy??fromY;const x=fx+(pl.x-fx)*u,y=fy+(pl.y-56-fy)*u-Math.sin(u*Math.PI)*30;drawIcon(g,act.item.type,x,y,.8)}
function drawAINow(a,q){
  let x=q?q.x:a.x,y=q?q.y:a.y;let dir=q&&q.dir?q.dir:a.dir;
  let rot=a.rot,hop=a.hop>0?Math.abs(Math.sin(a.hop*12))*10:0;
  if(a.excl>0)hop=Math.abs(Math.sin(a.excl*14))*8;
  if(a.shake>0)x+=Math.sin(T*60)*3*a.shake;
  // 話している
  const lv=(talking===a)?level():0;if(lv)hop+=lv*8;
  // ジェスチャー
  if(scene&&scene.phase==="gest"&&scene.gs&&scene.gestQ[scene.gi]&&scene.gestQ[scene.gi][0]===a){const k=scene.gestQ[scene.gi][1].param||"hit";const t=scene.gs.t;const P=scene.P.pl;const tx=P.x+(P.x<x?28:-28),ty=P.y+2;const u=Math.min(1,t/.35);x=x+(tx-x)*u;y=y+(ty-y)*u;dir=P.x>x?1:-1;scene.gs.x=P.x;scene.gs.y=P.y;
    if(k==="hit"&&t>.3&&t<.6)rot=Math.sin((t-.3)*20)*.5*dir;if(k==="five"&&t>.3&&t<.9)hop+=Math.sin((t-.3)/.6*Math.PI)*24;if(k==="shake"&&t>.3&&t<1.2)y+=Math.sin(t*30)*2;if(k==="salute"&&t>.3&&t<1.4)rot=-.25*dir}
  if(q&&q.sit)y+=4;
  drawAI(g,x,y-hop,a.look,T,{walk:a.walk,lx:dir*.6,rot,squash:a.squash,noShadow:hop>0});
  if(hop>0){g.fillStyle=C.shadow;g.beginPath();g.ellipse(x,y,14,4,0,0,7);g.fill()}
  if(talking===a){g.strokeStyle=`rgba(29,29,31,${.3+lv*.7})`;g.lineWidth=2.5;for(let i=1;i<=3;i++){g.beginPath();g.arc(x+dir*14,y-34-hop,8+i*6*(.6+lv),-.6,.6);g.stroke()}}
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="back")drawIcon(g,a.act.item.type,x,y-62-hop,.7);
  if(a.act&&a.act.kind==="fetch"&&a.act.phase==="give"&&pl.carry!==a)drawFly(a,x,y-50);
  a.drawX=x;a.drawY=y-hop;
}
function drawBubble(a,q){
  if(q||a.inScene)return;
  const carried=pl.carry===a;const x=carried?pl.x:(a.drawX??a.x),y=carried?pl.y-44:(a.drawY??a.y);
  const top=y-(a.look.type==="worm"||a.look.type==="tall"?70:62)*(a.look.s||1);
  if(a.excl>0){g.fillStyle=C.shu;g.font="900 30px sans-serif";g.textAlign="center";g.fillText("!",x,top-4);return}
  let w=null,fuzzy=false,grp=false;
  if(gather&&gather.owner===a){w=gather.w.want;grp=true}
  else if(a.state==="idle"&&!carried){w=a.d.main&&a.d.main.want;fuzzy=true;grp=a.d.main&&a.d.main.group}
  else if(a.state==="wait"){w=a.wantNow.want;grp=a.wantNow.group}
  if(!w)return;
  const bob=Math.sin(T*2+hash(a.id))*3,bx=x+14,by=top-30+bob;
  g.save();
  g.fillStyle="#fff";g.strokeStyle="rgba(0,0,0,.12)";g.lineWidth=2;
  if(fuzzy){g.beginPath();for(const[dx,dy,r]of[[-14,0,16],[2,-8,18],[16,0,15],[0,8,15]])g.arc(bx+dx,by+dy,r,0,7);g.fill();g.beginPath();g.arc(x+4,top-4,4,0,7);g.arc(x+8,top-12,5.5,0,7);g.fill()}
  else{g.beginPath();g.roundRect(bx-30,by-22,60,44,14);g.fill();g.stroke();g.beginPath();g.moveTo(bx-10,by+20);g.lineTo(x+2,top+4);g.lineTo(bx+4,by+20);g.fill()}
  if(fuzzy){g.filter="blur(2.2px)";g.globalAlpha=.55+.15*Math.sin(T*1.7)}
  drawIcon(g,w,bx,by+2,.7);
  g.filter="none";g.globalAlpha=1;
  if(grp)drawIcon(g,"group",bx+26,by+10,.55);
  g.restore();
}

// テスト用
window.__tm={get pl(){return pl},get ais(){return ais},get scene(){return scene},get gather(){return gather},get pocket(){return pocket},items:()=>items,action,startWant,checkArrival,enter,get running(){return running}};
