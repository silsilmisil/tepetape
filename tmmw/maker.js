// They make my world：AI作成側（縦画面）
import {$,store,newId,ensureAudio,decodeVoice,playBuf,sfx,recordVoice,initRecorderUI} from "./common.js";
import {WW,WH,C,SPOTS,WANTS,WANT,ROUTINES,TREES,drawBackground,drawTree,drawAI,drawIcon,randomLook} from "./world.js";
import {initBoard,openBoard} from "./board.js";

let code="",others=[],groups=[],mine=null,bg=null;
const st={name:"",group:"",look:randomLook(),main:null,wants:[],routines:[],joins:[]};
const RMAP=Object.fromEntries(ROUTINES.map(r=>[r.id,r]));
const voices={};// vid -> Uint8Array（この画面で録ったもの）

export async function start(){
  document.body.classList.add("mk");
  $("maker").hidden=false;$("title").hidden=true;$("hud").hidden=true;$("cv").hidden=true;$("rotate").hidden=true;
  initRecorderUI();initBoard();
  code=(new URLSearchParams(location.search).get("join")||"").toUpperCase();
  const w=await store.getWorld(code).catch(()=>null);
  if(!w){$("mkBody").hidden=true;$("mkWorld").textContent="×";return}
  $("mkWorld").textContent=w.name;
  try{mine=JSON.parse(localStorage.getItem("tmmw_mine_"+code))}catch(e){mine=null}
  let all=[];try{all=await store.listAIs(code)}catch(e){}
  others=all.filter(a=>!mine||a.id!==mine.aid);
  const me=mine&&all.find(a=>a.id===mine.aid);
  if(me){Object.assign(st,{name:me.name||"",group:me.group||"",look:me.look||st.look,main:me.main||null,wants:me.wants||[],routines:me.routines||[],joins:me.joins||[]})}
  groups=[...new Set(others.map(a=>a.group).filter(Boolean))];
  bg=drawBackground();
  $("mkName").value=st.name;
  $("mkName").oninput=()=>{st.name=$("mkName").value.trim();dirty()};
  $("mkDice").onclick=()=>{ensureAudio();st.look=randomLook();sfx.pop();$("mkDice").classList.remove("spin");void $("mkDice").offsetWidth;$("mkDice").classList.add("spin");dirty()};
  $("mkAddWant").onclick=()=>openPicker("want");
  $("mkAddRoutine").onclick=()=>openPicker("routine");
  $("pkClose").onclick=()=>$("picker").hidden=true;
  $("mkSave").onclick=save;
  $("mkBoard").onclick=()=>{ensureAudio();openBoard({code,viewerGroup:st.group||"",me:mine?mine.aid:(window.__anon||(window.__anon=newId(10))),canPost:true,groups:[...new Set([...groups,st.group].filter(Boolean))]})};
  $("mkMap").addEventListener("click",mapTap);
  renderGroups();renderMain();renderWants();renderRoutines();renderJoins();dirty(true);
  requestAnimationFrame(lookLoop);
}

/* ---- グループ ---- */
function renderGroups(){
  const box=$("mkGroups");box.innerHTML="";
  const mk=(label,val,cls="")=>{const b=document.createElement("button");b.className="chip "+cls+(st.group===val?" on":"");b.textContent=label;b.onclick=()=>{ensureAudio();sfx.tap();st.group=val;if(!val){st.main&&(st.main.group=false);st.wants.forEach(w=>w.group=false)}renderGroups();renderMain();renderWants();renderJoins();dirty()};box.appendChild(b)};
  mk("なし","");
  for(const gname of[...new Set([...groups,st.group].filter(Boolean))])mk(gname,gname);
  const add=document.createElement("button");add.className="chip add";add.textContent="＋";
  add.onclick=()=>{const inp=document.createElement("input");inp.className="chipIn";inp.maxLength=16;inp.placeholder="グループ";add.replaceWith(inp);inp.focus();
    const done=()=>{const v=inp.value.trim();if(v){st.group=v;if(!groups.includes(v))groups.push(v)}renderGroups();renderMain();renderWants();renderJoins();dirty()};
    inp.onkeydown=e=>{if(e.key==="Enter")inp.blur()};inp.onblur=done};
  box.appendChild(add);
}

/* ---- 見た目 ---- */
let LT=0;
function lookLoop(t){LT=t/1000;const c=$("mkLook"),g=c.getContext("2d");const D=Math.min(2,devicePixelRatio||1);if(c.width!==c.clientWidth*D){c.width=c.clientWidth*D;c.height=c.clientHeight*D}
  g.setTransform(D,0,0,D,0,0);const w=c.clientWidth,h=c.clientHeight;g.clearRect(0,0,w,h);
  g.fillStyle=C.grass;g.beginPath();g.ellipse(w/2,h-26,w*.36,22,0,0,7);g.fill();
  const s=Math.min(2,h/66)/(st.look.s||1);g.save();g.translate(w/2,h-26);g.scale(s,s);drawAI(g,0,0,st.look,LT,{walk:Math.sin(LT*2)*.4,lx:Math.sin(LT*.7)*.8,ly:Math.cos(LT*.5)*.3});g.restore();
  requestAnimationFrame(lookLoop)}

/* ---- 地図（いちばん やりたいこと） ---- */
const MX0=110,MY0=10,MX1=2390,MY1=1620;
function spotXY(id){const w=WANT[id];return w.dest?SPOTS[w.dest]:SPOTS[w.spot]}
function drawMap(){
  const c=$("mkMap"),D=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=w*(MY1-MY0)/(MX1-MX0);c.style.height=h+"px";c.width=w*D;c.height=h*D;
  const g=c.getContext("2d");g.setTransform(D,0,0,D,0,0);const k=w/(MX1-MX0);
  g.save();g.scale(k,k);g.translate(-MX0,-MY0);g.drawImage(bg,0,0);for(const t of TREES)drawTree(g,t);g.restore();
  for(const wd of WANTS){const p=spotXY(wd.id),x=(p.x-MX0)*k,y=(p.y-MY0)*k-10;const on=st.main&&st.main.want===wd.id;const other=st.wants.some(q=>q.want===wd.id);
    g.fillStyle="rgba(0,0,0,.15)";g.beginPath();g.ellipse(x,y+22,14,4,0,0,7);g.fill();
    g.fillStyle="#fff";g.beginPath();g.arc(x,y,on?24:19,0,7);g.fill();
    if(on){g.strokeStyle=C.shu;g.lineWidth=4;g.stroke()}else if(other){g.strokeStyle="#1d1d1f";g.lineWidth=2;g.setLineDash([3,3]);g.stroke();g.setLineDash([])}
    drawIcon(g,wd.id,x,y,on?.62:.5)}
}
function mapTap(e){
  ensureAudio();const c=$("mkMap"),r=c.getBoundingClientRect(),k=r.width/(MX1-MX0);
  const mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=32;
  for(const wd of WANTS){const p=spotXY(wd.id),x=(p.x-MX0)*k,y=(p.y-MY0)*k-10;const d=Math.hypot(mx-x,my-y);if(d<bd){bd=d;best=wd}}
  if(!best)return;sfx.pick();
  const prev=st.main;st.main={want:best.id,voice:prev&&prev.want===best.id?prev.voice:null,group:!!(prev&&prev.group&&st.group)};
  st.wants=st.wants.filter(w=>w.want!==best.id);
  renderMain();renderWants();dirty();
  if(!st.main.voice)recFor(st.main,()=>{renderMain();dirty()});
}
function renderMain(){
  drawMap();const box=$("mkMainRow");box.innerHTML="";
  if(!st.main){box.hidden=true;return}box.hidden=false;
  box.appendChild(row(st.main,WANT[st.main.want].name,st.main.want,{group:true,onChange:()=>{renderMain();dirty()}}));
}

/* ---- 行（アイコン・名前・グループ・声・×） ---- */
function iconCanvas(id,s=40){const c=document.createElement("canvas");const D=2;c.width=s*D;c.height=s*D;c.style.width=s+"px";c.style.height=s+"px";const g=c.getContext("2d");g.scale(D,D);drawIcon(g,id,s/2,s/2,s/56);return c}
function voiceBtn(obj,onChange,required){
  const wrap=document.createElement("span");wrap.className="vw";
  const b=document.createElement("button");b.className="vb"+(obj.voice?" has":"")+(required&&!obj.voice?" need":"");
  b.innerHTML=obj.voice?"<i class='play'></i>":"<i class='dot'></i>";
  b.onclick=async()=>{ensureAudio();if(obj.voice){try{const u=voices[obj.voice]||await store.loadVoice(code,obj.voice);voices[obj.voice]=u;playBuf(decodeVoice(u))}catch(e){}}else recFor(obj,onChange)};
  wrap.appendChild(b);
  if(obj.voice){const r=document.createElement("button");r.className="vr";r.textContent="↺";r.onclick=()=>recFor(obj,onChange);wrap.appendChild(r)}
  return wrap;
}
async function recFor(obj,onChange){
  const u=await recordVoice({});if(!u)return;
  try{const id=await store.saveVoice(code,u);voices[id]=u;obj.voice=id;onChange&&onChange()}catch(e){}
}
function row(obj,name,icon,o={}){
  const d=document.createElement("div");d.className="row";
  d.appendChild(iconCanvas(icon));
  const n=document.createElement("span");n.className="nm";n.textContent=name;d.appendChild(n);
  if(o.extra)d.appendChild(o.extra);
  if(o.group&&st.group){const gb=document.createElement("button");gb.className="gt"+(obj.group?" on":"");gb.appendChild(iconCanvas("group",30));gb.title=st.group;gb.onclick=()=>{sfx.tap();obj.group=!obj.group;o.onChange&&o.onChange()};d.appendChild(gb)}
  d.appendChild(voiceBtn(obj,o.onChange,o.required));
  if(o.remove){const x=document.createElement("button");x.className="rx";x.textContent="×";x.onclick=()=>{sfx.drop();o.remove()};d.appendChild(x)}
  return d;
}

/* ---- そのほかの やりたいこと ---- */
function renderWants(){
  const box=$("mkWants");box.innerHTML="";
  st.wants.forEach((w,i)=>box.appendChild(row(w,WANT[w.want].name,w.want,{group:true,onChange:()=>{renderWants();dirty()},remove:()=>{st.wants.splice(i,1);renderWants();drawMap();dirty()}})));
}
/* ---- ルーティン ---- */
function renderRoutines(){
  const box=$("mkRoutines");box.innerHTML="";
  st.routines.forEach((r,i)=>{
    const def=RMAP[r.type];let extra=null;
    if(def.opts){extra=document.createElement("span");extra.className="opts";for(const[v,l]of def.opts){const b=document.createElement("button");b.className="chip sm"+((r.param||"hit")===v?" on":"");b.textContent=l;b.onclick=()=>{sfx.tap();r.param=v;renderRoutines();dirty()};extra.appendChild(b)}}
    if(def.target){extra=document.createElement("select");extra.className="sel";const o0=document.createElement("option");o0.value="";o0.textContent="…";extra.appendChild(o0);
      for(const gname of[...new Set([...groups,st.group].filter(Boolean))]){const o=document.createElement("option");o.value="g:"+gname;o.textContent="［"+gname+"］";if(r.param===o.value)o.selected=true;extra.appendChild(o)}
      for(const a of others){const o=document.createElement("option");o.value=a.id;o.textContent=a.name+(a.group?`（${a.group}）`:"");if(r.param===a.id)o.selected=true;extra.appendChild(o)}
      extra.onchange=()=>{r.param=extra.value;dirty()}}
    box.appendChild(row(r,def.name,r.type,{extra,required:def.needVoice,onChange:()=>{renderRoutines();dirty()},remove:()=>{st.routines.splice(i,1);renderRoutines();dirty()}}));
  });
}
/* ---- 選ぶ（追加） ---- */
function openPicker(kind){
  ensureAudio();sfx.pop();const grid=$("pkGrid");grid.innerHTML="";$("picker").hidden=false;
  const list=kind==="want"?WANTS.filter(w=>!(st.main&&st.main.want===w.id)&&!st.wants.some(q=>q.want===w.id)):ROUTINES.filter(r=>!(r.id==="gesture"&&st.routines.some(q=>q.type==="gesture")));
  for(const it of list){const b=document.createElement("button");b.className="pk";b.appendChild(iconCanvas(it.id,52));const s=document.createElement("span");s.textContent=it.name;b.appendChild(s);
    b.onclick=()=>{$("picker").hidden=true;sfx.pick();
      if(kind==="want"){const w={want:it.id,voice:null,group:false};st.wants.push(w);renderWants();drawMap();dirty()}
      else{const r={type:it.id,param:it.opts?"hit":(it.target?"":null),voice:null};st.routines.push(r);renderRoutines();dirty();if(it.needVoice)recFor(r,()=>{renderRoutines();dirty()})}};
    grid.appendChild(b)}
}
/* ---- さそわれたら（同じグループの 呼びかけ） ---- */
function renderJoins(){
  const sec=$("mkJoinSec"),box=$("mkJoins");box.innerHTML="";
  const reqs=[];if(st.group)for(const a of others){if(a.group!==st.group)continue;for(const w of[a.main,...(a.wants||[])])if(w&&w.group&&WANT[w.want])reqs.push({a,w})}
  sec.hidden=!reqs.length;
  for(const{a,w}of reqs){const on=st.joins.some(j=>j.aid===a.id&&j.want===w.want);
    const d=document.createElement("div");d.className="row";
    const av=document.createElement("canvas");av.width=80;av.height=80;av.style.width="40px";av.style.height="40px";const g=av.getContext("2d");g.scale(2,2);drawAI(g,20,36,{...(a.look||{type:"owl"}),s:.6},0,{noShadow:true});d.appendChild(av);
    const n=document.createElement("span");n.className="nm";n.textContent=a.name;d.appendChild(n);
    d.appendChild(iconCanvas(w.want));
    const t=document.createElement("button");t.className="tg"+(on?" on":"");t.innerHTML="<i></i>";
    t.onclick=()=>{sfx.tap();if(on)st.joins=st.joins.filter(j=>!(j.aid===a.id&&j.want===w.want));else st.joins.push({aid:a.id,want:w.want});renderJoins();dirty()};
    d.appendChild(t);box.appendChild(d)}
}

/* ---- 保存 ---- */
let saved=true;
function valid(){return st.name&&st.main&&st.main.want&&st.routines.every(r=>!RMAP[r.type].needVoice||r.voice)}
function dirty(init){if(!init)saved=false;const b=$("mkSave");b.disabled=!valid()||saved;b.classList.toggle("ok",saved&&!!mine)}
async function save(){
  if(!valid())return;ensureAudio();const b=$("mkSave");b.disabled=true;
  const aid=mine?mine.aid:newId(10),key=mine?mine.key:newId(14);
  const data={name:st.name.slice(0,16),group:st.group||"",look:st.look,main:st.main,wants:st.wants,routines:st.routines.map(r=>({type:r.type,param:r.param??null,voice:r.voice||null})),joins:st.joins,key,createdAt:Date.now()};
  try{await store.saveAI(code,aid,data);mine={aid,key};localStorage.setItem("tmmw_mine_"+code,JSON.stringify(mine));saved=true;sfx.yay();b.classList.add("ok");
    const f=$("mkFly");f.hidden=false;f.classList.remove("go");void f.offsetWidth;f.classList.add("go");setTimeout(()=>f.hidden=true,1600)}
  catch(e){b.disabled=false}
}
window.__mk={st,save,get mine(){return mine}};
