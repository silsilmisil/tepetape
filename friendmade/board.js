// うわさ掲示板（コルクボードに 付箋）— 重ね表示（プレイヤー）とタブ内表示（ミメリ作成）
import {$,store,sfx,ensureAudio} from "./common.js?v=16";
const COLORS=["#fff59a","#ffc9d6","#bfeaff","#cff5b8","#ffd9a8"];
let ctx=null;
export function initBoard(){
  $("bdClose").onclick=()=>{$("board").hidden=true;sfx.tap()};
  $("cpClose").onclick=()=>{$("compose").hidden=true};
  $("cpOk").onclick=post;
  $("cpText").oninput=()=>$("cpOk").disabled=!$("cpText").value.trim();
}
// 重ね表示（プレイヤー：読むだけ）
export async function openBoard(o){ensureAudio();ctx={...o,wall:$("bdWall"),color:COLORS[0],sel:new Set()};$("board").hidden=false;sfx.pop();
  const cork=document.querySelector("#board .cork");let add=cork.querySelector(".bdAdd");if(!add){add=document.createElement("button");add.className="bdAdd";add.textContent="＋";add.onclick=()=>openCompose();cork.appendChild(add)}add.hidden=!o.canPost;await render()}
// タブの中に 置く（ミメリ作成：貼る・はがす）
export async function mountBoard(el,o){
  el.innerHTML="";const cork=document.createElement("div");cork.className="cork inline";const wall=document.createElement("div");wall.className="wall";cork.appendChild(wall);
  const add=document.createElement("button");add.className="bdAdd";add.textContent="＋";add.onclick=()=>openCompose();cork.appendChild(add);el.appendChild(cork);
  ctx={...o,wall,color:COLORS[0],sel:new Set()};await render();
}
async function render(){
  const wall=ctx.wall;wall.innerHTML="";let list=[];try{list=await store.listRumors(ctx.code)}catch(e){}
  list=list.filter(r=>ctx.viewerGroups===null||(ctx.me&&r.by===ctx.me)||!r.groups||!r.groups.length||r.groups.some(gq=>ctx.viewerGroups.includes(gq)));
  list.sort((a,b)=>(a.t||0)-(b.t||0));
  for(const r of list){
    const d=document.createElement("div");d.className="note";d.style.left=r.x+"%";d.style.top=r.y+"%";d.style.background=r.color||COLORS[0];d.style.transform=`rotate(${r.rot||0}deg)`;
    const pin=document.createElement("i");pin.className="pin";d.appendChild(pin);
    const p=document.createElement("p");p.textContent=r.text;d.appendChild(p);
    if(r.groups&&r.groups.length){const gq=document.createElement("small");gq.textContent=r.groups.join("・");d.appendChild(gq)}
    if(ctx.canPost){const x=document.createElement("button");x.className="nx";x.textContent="×";x.onclick=async e=>{e.stopPropagation();d.classList.add("gone");sfx.drop();try{await store.delRumor(ctx.code,r.id)}catch(er){}setTimeout(render,250)};d.appendChild(x)}
    d.onclick=()=>d.classList.toggle("big");wall.appendChild(d);
  }
}
function openCompose(){
  ensureAudio();$("compose").hidden=false;$("cpText").value="";$("cpOk").disabled=true;ctx.sel=new Set();
  const cs=$("cpColors");cs.innerHTML="";
  for(const c of COLORS){const b=document.createElement("button");b.className="sw"+(c===ctx.color?" on":"");b.style.background=c;b.onclick=()=>{ctx.color=c;[...cs.children].forEach(x=>x.classList.remove("on"));b.classList.add("on");$("cpText").style.background=c};cs.appendChild(b)}
  $("cpText").style.background=ctx.color;
  const gs=$("cpGroups");gs.innerHTML="";const all=document.createElement("button");all.className="chip on";all.textContent="みんな";gs.appendChild(all);const chips=[];
  for(const gname of ctx.groups){const b=document.createElement("button");b.className="chip";b.textContent=gname;b.onclick=()=>{if(ctx.sel.has(gname))ctx.sel.delete(gname);else ctx.sel.add(gname);b.classList.toggle("on");all.classList.toggle("on",!ctx.sel.size)};gs.appendChild(b);chips.push(b)}
  all.onclick=()=>{ctx.sel.clear();chips.forEach(c=>c.classList.remove("on"));all.classList.add("on")};
}
async function post(){
  const text=$("cpText").value.trim().slice(0,140);if(!text)return;$("cpOk").disabled=true;
  const r={text,groups:[...ctx.sel],by:ctx.me||"",color:ctx.color,x:4+Math.random()*60,y:4+Math.random()*66,rot:Math.round((Math.random()*2-1)*7)};
  try{await store.addRumor(ctx.code,r);sfx.pop()}catch(e){$("cpOk").disabled=false;return}
  $("compose").hidden=true;render();
}
