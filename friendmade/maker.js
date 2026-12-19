// Friendmade Mimeri：ミメリ作成画面（縦）
import {$,store,newId,ensureAudio,decodeVoice,playBuf,sfx,recordVoice,initRecorderUI} from "./common.js?v=19";
import {WW,WH,C,PLACES,WANTS,WANT,ROUTINES,paintWorld,drawMimeri,drawIcon,randomLook,PLAYER_LOOK} from "./world.js?v=19";
import {initBoard,mountBoard,openBoard} from "./board.js?v=19";

let code="",world="",others=[],mine=null,bg=null,root=null;
const st={name:"",groups:[],look:randomLook(),main:null,wants:[],routines:[],joins:[]};
const RMAP=Object.fromEntries(ROUTINES.map(r=>[r.id,r]));
const voices={};
const say=id=>WANT[id].say.replace("{n}",world);
const multi=id=>!!(WANT[id]&&WANT[id].need);

/* ---- 小さな道具 ---- */
function h(tag,p={},...kids){const e=document.createElement(tag);for(const k in p){const v=p[k];if(k==="class")e.className=v;else if(k==="text")e.textContent=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v!==undefined&&v!==null&&v!==false)e.setAttribute(k,v===true?"":v)}for(const c of kids.flat())if(c!=null&&c!==false)e.appendChild(typeof c==="string"?document.createTextNode(c):c);return e}
function iconCv(id,s=40){const c=h("canvas",{class:"ic"});const D=2;c.width=s*D;c.height=s*D;c.style.width=s+"px";c.style.height=s+"px";const g=c.getContext("2d");g.scale(D,D);drawIcon(g,id,s/2,s/2,s/56);return c}
const allGroups=()=>[...new Set([...others.flatMap(a=>a.groups||(a.group?[a.group]:[])),...st.groups].filter(Boolean))];
function fade(el){el.classList.add("fadein");return el}
function backBtn(to){return h("button",{class:"back",text:"‹ もどる",onclick:e=>{e.stopPropagation();sfx.tap();wizard(to)}})}
const mines=()=>{try{return JSON.parse(localStorage.getItem("fm_mines_"+code))||[]}catch(e){return[]}};
function pastList(){const list=mines();screen(backBtn(0),h("h2",{class:"q",text:"今までのミメリ"}),...list.map(x=>h("button",{class:"wide",text:x.name||x.aid,onclick:()=>{localStorage.setItem("fm_mine_"+code,JSON.stringify({aid:x.aid,key:x.key}));location.reload()}})))}
function toast(t){const e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.k);toast.k=setTimeout(()=>e.classList.remove("on"),2200)}

export async function start(){
  document.body.classList.add("mk");$("cv").hidden=true;$("title").hidden=true;$("hud").hidden=true;$("rotate").hidden=true;$("endBtn").hidden=true;
  root=$("mk");root.hidden=false;initRecorderUI();initBoard();
  code=(new URLSearchParams(location.search).get("join")||"").toUpperCase();
  const w=await store.getWorld(code).catch(()=>null);if(!w){root.appendChild(h("p",{class:"err",text:"×"}));return}
  world=w.name;bg=paintWorld();
  try{mine=JSON.parse(localStorage.getItem("fm_mine_"+code))}catch(e){mine=null}
  let all=[];try{all=await store.listAIs(code)}catch(e){}
  others=all.filter(a=>!mine||a.id!==mine.aid);
  const me=mine&&all.find(a=>a.id===mine.aid);
  if(me){Object.assign(st,{name:me.name||"",groups:me.groups||[],look:me.look||st.look,main:me.main||null,wants:me.wants||[],routines:me.routines||[],joins:me.joins||[]});
    // 古い形：手紙 → 文字
    for(const w of[st.main,...st.wants])if(w&&w.msg&&w.msg.type==="letter")w.msg.type="text";
    app("edit")}
  else wizard(0);
  requestAnimationFrame(lookLoop);setInterval(checkBadges,20000);
}

/* ============ はじめの流れ ============ */
function screen(...kids){root.innerHTML="";const s=h("div",{class:"wiz"},...kids);root.appendChild(s);window.scrollTo(0,0);return s}
function wizard(step){
  ensureAudioSoft();
  if(step===0){// 招待状
    const pic=h("canvas",{class:"invPic",width:360,height:160});const g=pic.getContext("2d");g.scale(2,2);
    g.fillStyle="#9bdb5a";g.beginPath();g.ellipse(90,66,80,12,0,0,7);g.fill();drawMimeri(g,70,66,{fill:"w",body:"pear",eyes:"pair",e:1.1,leg:6,s:1.1},{lx:.6});drawMimeri(g,112,66,{fill:"b",body:"bean",eyes:"stack",e:1,leg:6,s:1},{lx:-.6});
    screen(fade(h("div",{class:"invite"},h("div",{class:"stamp"}),h("h2",{text:"招待状"}),pic,
      h("p",{},`あなたを `,h("b",{text:world}),` の島へ 住人としてご招待します。`),
      h("p",{text:"あなたの分身である “ミメリ” を作って、ぜひ訪れてください。"}),
      h("button",{class:"big",text:"ミメリを作る！",onclick:()=>{ensureAudio();sfx.ok();wizard(1)}}),
      mines().length?h("button",{class:"tiny",text:"今までのミメリの編集",onclick:()=>pastList()}):null)));
  }
  if(step===1){// なまえ
    const inp=h("input",{class:"tin",maxlength:16,placeholder:"なまえ",autocomplete:"off",value:st.name});const ok=h("button",{class:"big",text:"決定",onclick:()=>{st.name=inp.value.trim();if(!st.name)return;sfx.ok();wizard(2)}});
    ok.disabled=!st.name;inp.addEventListener("input",()=>ok.disabled=!inp.value.trim());
    screen(backBtn(0),fade(h("h2",{class:"q",text:"あなたのなまえは？"})),fade(inp),fade(ok));setTimeout(()=>inp.focus(),300);
  }
  if(step===2){// 何つながり？（ひとつ以上 えらぶ）
    const box=h("div",{class:"chips"});const ok=h("button",{class:"big",text:"決定",onclick:()=>{if(!st.groups.length)return;sfx.ok();wizard(3)}});
    const sync=()=>{ok.disabled=!st.groups.length};
    screen(backBtn(1),fade(h("h2",{class:"q",text:`${world}とは、何つながり？`})),fade(h("p",{class:"sub",text:"部活・学校・バイト・地元・家族など（複数選択可）"})),fade(box),fade(ok));
    groupChips(box,sync,true);sync();
  }
  if(step===3){// 見た目
    const top=h("div",{class:"who"},h("b",{text:st.name}),h("span",{class:"gs",text:st.groups.join("・")}));
    const cvs=h("canvas",{class:"lookBig","data-look":"1"});const re=h("button",{class:"recycle",onclick:()=>{ensureAudio();st.look=randomLook();sfx.pop();re.classList.remove("spin");void re.offsetWidth;re.classList.add("spin")}},recycleIcon());
    screen(backBtn(2),fade(top),fade(h("div",{class:"lookWrap"},cvs,re)),fade(h("button",{class:"big",text:"これで決定！",onclick:()=>{sfx.ok();wizard(4)}})));
  }
  if(step===4){// 一番やりたいこと：地図は かるく見せて、カタログから えらぶ
    const lines=[`ようこそ、${world}の島へ！`,`ここでは、あなたが作ったミメリが${world}と遊ぶことができます。`,`島には、こんな遊び場があります。`,`この中から、あなたが一番${world}としたいことを選びましょう。`];
    let i=0;const q=h("h2",{class:"q"});const mapBox=h("div",{class:"mapBox mini",hidden:true});const cat=h("div",{class:"catalog",hidden:true});const below=h("div",{class:"below"});const tap=h("button",{class:"tapnext",text:"つぎへ ▼"});
    const s=screen(backBtn(3),q,mapBox,cat,below,tap);
    const show=()=>{q.textContent=lines[i];q.classList.remove("fadein");void q.offsetWidth;q.classList.add("fadein");mapBox.hidden=i<2;cat.hidden=i<3;tap.hidden=i>=3;if(i>=3)renderCat()};
    tap.onclick=()=>{i++;sfx.tap();show()};
    const mc=h("canvas",{class:"map"});mapBox.appendChild(mc);requestAnimationFrame(()=>drawMap(mc));show();
    function renderCat(){catalog(cat,id=>{const prev=st.main;st.main={want:id,with:[],msg:prev&&prev.msg||null};renderCat();renderBelow()},st.main&&st.main.want);if(st.main)renderBelow()}
    function renderBelow(){below.innerHTML="";const m=st.main;
      below.appendChild(fade(h("div",{class:"sayRow lg"},iconCv(m.want,48),h("span",{text:say(m.want)}))));
      if(multi(m.want))below.appendChild(fade(h("p",{class:"note2",text:`みんなで遊ぶ遊びです（ミメリ${WANT[m.want].need}人〜）。同じ「${st.groups[0]||"なかま"}」のミメリと集まって遊びます。`})));
      below.appendChild(fade(h("button",{class:"big",text:"これで決定！",onclick:()=>{sfx.ok();wizard(5)}})));
      setTimeout(()=>below.scrollIntoView({behavior:"smooth",block:"end"}),50)}
  }
  if(step===5){// メッセージ：録音が主役
    const m=st.main;const ctl=h("div",{class:"msgCtl"});
    const ok=h("button",{class:"big",text:"保存して島へ送る",onclick:async()=>{if(!hasMsg(m))return;ok.disabled=true;await save();sfx.yay();sentScreen()}});
    screen(backBtn(4),fade(h("div",{class:"sayRow"},iconCv(m.want,44),h("span",{text:say(m.want)}))),
      fade(h("h2",{class:"q",text:"アクティビティ中にメッセージを伝えましょう。"})),fade(h("p",{class:"sub",text:`${world}に言いたいこと、言っておきましょう。`})),fade(ctl),
      fade(h("div",{class:"hint"},h("p",{text:"伝えたいことが思いつかなければ、こちらをみましょう。"}),h("button",{class:"corkBtn",onclick:()=>{ensureAudio();openBoard({code,viewerGroups:st.groups,me:mine&&mine.aid,canPost:true,groups:allGroups()})}},h("i"),h("span",{text:"うわさ掲示板"})))),fade(ok));
    msgCtl(ctl,m,()=>{ok.disabled=!hasMsg(m)},"main");ok.disabled=!hasMsg(m);
  }
}
function sentScreen(){
  const pic=h("canvas",{class:"lookBig","data-look":"1"});
  screen(fade(h("h2",{class:"q center",text:"ミメリが島に行きました！"})),fade(pic),fade(h("p",{class:"sub center",text:`${world}が島で遊ぶと、ミメリが会いに行きます。ようすは「ようす」タブから見られます。`})),
    fade(h("button",{class:"big",text:"つづけて設定する",onclick:()=>app("edit",true)})));
}
let audioPrimed=false;function ensureAudioSoft(){if(!audioPrimed){audioPrimed=true;addEventListener("pointerdown",()=>ensureAudio(),{once:true})}}
const hasMsg=m=>m&&m.msg&&(m.msg.type==="voice"?!!m.msg.voice:!!(m.msg.text&&m.msg.text.trim()));

/* ---- 何つながり（グループ）：はじめは 入力欄を ひらいておく ---- */
function groupChips(box,onChange,openInput){
  box.innerHTML="";
  for(const gname of allGroups()){const on=st.groups.includes(gname);box.appendChild(h("button",{class:"chip"+(on?" on":""),text:gname,onclick:()=>{sfx.tap();if(on)st.groups=st.groups.filter(x=>x!==gname);else st.groups.push(gname);groupChips(box,onChange);onChange()}}))}
  const mk=()=>{const inp=h("input",{class:"chipIn",maxlength:16,placeholder:"例. 野球部、ゲーム専攻、家族"});
    const addIt=()=>{const v=inp.value.trim();if(v&&!st.groups.includes(v))st.groups.push(v);sfx.pop();groupChips(box,onChange);onChange()};
    return h("span",{class:"addRow"},inp,h("button",{class:"mini ok",text:"追加",onclick:addIt}),allGroups().length?h("button",{class:"mini",text:"キャンセル",onclick:()=>groupChips(box,onChange)}):null)};
  if(openInput&&!allGroups().length){box.appendChild(mk());return}
  const add=h("button",{class:"chip add",text:"＋ 追加",onclick:()=>{add.replaceWith(mk());box.querySelector(".chipIn").focus()}});box.appendChild(add);
}
/* ---- 遊びの カタログ ---- */
function catalog(box,onPick,sel,exclude=[]){
  box.innerHTML="";
  for(const w of WANTS){if(exclude.includes(w.id))continue;const on=sel===w.id;
    box.appendChild(h("button",{class:"cat"+(on?" on":""),onclick:()=>{ensureAudio();sfx.pick();onPick(w.id)}},iconCv(w.id,56),h("b",{text:w.name}),w.need?h("small",{class:"multi",text:`みんなで ${w.need}人〜`}):h("small",{text:"ふたりで"})))}
}
/* ---- メッセージ：録音が主役、文字は小さく ---- */
const TIMING={main:"遊んでいる途中で、ミメリから流れます",want:"その遊びの途中で、ミメリから流れます"};
function msgCtl(box,obj,onChange=()=>{},kind="want"){
  box.innerHTML="";const m=obj.msg;
  async function rec(){const u=await recordVoice({});if(!u)return;try{const id=await store.saveVoice(code,u);voices[id]=u;obj.msg={type:"voice",voice:id};msgCtl(box,obj,onChange,kind);onChange()}catch(e){}}
  if(!m||m.type==="voice"){
    if(m&&m.voice)box.appendChild(h("div",{class:"recRow"},h("button",{class:"vb has big",onclick:()=>play(m.voice)},h("i",{class:"play"})),h("span",{class:"lbl2",text:"録音ずみ"}),h("button",{class:"vr",text:"↺",onclick:rec})));
    else box.appendChild(h("button",{class:"recBig",onclick:rec},h("i",{class:"dot"}),h("span",{text:"録音する"})));
    box.appendChild(h("button",{class:"textLink",text:"文字で伝える",onclick:()=>{obj.msg={type:"text",text:""};msgCtl(box,obj,onChange,kind);onChange()}}));
  }else{
    const ta=h("textarea",{class:"msgText",maxlength:30,rows:2,placeholder:"30文字まで"});ta.value=m.text||"";const cnt=h("small",{class:"cnt",text:`${(m.text||"").length}/30`});ta.addEventListener("input",()=>{m.text=ta.value.slice(0,30);cnt.textContent=`${m.text.length}/30`;onChange()});
    box.appendChild(h("div",{class:"trow"},ta,cnt));box.appendChild(h("button",{class:"textLink",text:"やっぱり録音にする",onclick:()=>{obj.msg=null;msgCtl(box,obj,onChange,kind);onChange()}}));
  }
  box.appendChild(h("p",{class:"timing",text:"▶ "+TIMING[kind]+(m&&m.type==="text"?"（ふきだしで出ます）":"")}));
}
async function play(id){ensureAudio();try{const u=voices[id]||await store.loadVoice(code,id);voices[id]=u;playBuf(decodeVoice(u))}catch(e){}}
function recycleIcon(){const c=h("canvas");c.width=c.height=88;const g=c.getContext("2d");g.scale(2,2);g.translate(22,22);g.strokeStyle=C.ink;g.lineWidth=3.5;g.lineCap="round";for(let k=0;k<2;k++){g.save();g.rotate(k*Math.PI);g.beginPath();g.arc(0,0,13,-.2,2.6);g.stroke();const a=2.6;g.fillStyle=C.ink;g.beginPath();g.moveTo(Math.cos(a)*13-6,Math.sin(a)*13-1);g.lineTo(Math.cos(a)*13+3,Math.sin(a)*13-7);g.lineTo(Math.cos(a)*13+3,Math.sin(a)*13+5);g.fill();g.restore()}return c}

/* ---- 地図（見るだけ） ---- */
const MX0=150,MY0=150,MX1=3650,MY1=2750;
function drawMap(c){const D=Math.min(2,devicePixelRatio||1),w=c.clientWidth||340,hgt=w*(MY1-MY0)/(MX1-MX0);c.style.height=hgt+"px";c.width=w*D;c.height=hgt*D;const g=c.getContext("2d");g.setTransform(D,0,0,D,0,0);const k=w/(MX1-MX0);
  g.save();g.scale(k,k);g.translate(-MX0,-MY0);g.drawImage(bg,0,0);g.restore();
  for(const wd of WANTS){const p=PLACES[wd.place],x=(p.x-MX0)*k,y=(p.y-MY0)*k;const on=st.main&&st.main.want===wd.id;g.fillStyle="#fff";g.beginPath();g.arc(x,y,on?16:12,0,7);g.fill();if(on){g.strokeStyle=C.shu;g.lineWidth=3;g.stroke()}drawIcon(g,wd.id,x,y,on?.42:.32)}}

/* ---- 見た目（動く） ---- */
let LT=0;
function lookLoop(t){LT=t/1000;for(const c of document.querySelectorAll("canvas[data-look]")){const D=Math.min(2,devicePixelRatio||1),w=c.clientWidth,hh=c.clientHeight;if(!w)continue;if(c.width!==Math.round(w*D)){c.width=Math.round(w*D);c.height=Math.round(hh*D)}const g=c.getContext("2d");g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,w,hh);
  g.fillStyle="#9bdb5a";g.beginPath();g.ellipse(w/2,hh-22,w*.34,14,0,0,7);g.fill();const s=Math.min(3.2,hh/62)/(st.look.s||1);g.save();g.translate(w/2,hh-22);g.scale(s,s);drawMimeri(g,0,0,st.look,{walk:Math.sin(LT*2)*.4,lx:Math.sin(LT*.7)*.8,ly:Math.cos(LT*.5)*.3});g.restore()}
  if(liveDraw)liveDraw();
  requestAnimationFrame(lookLoop)}

/* ============ タブ（編集・ようす・うわさ・へんじ・設定） ============ */
let tab="edit",liveDraw=null,liveUnsub=null;
const seenKey=k=>`fm_seen_${k}_${code}`;
function app(t,unlocked){
  tab=t;root.innerHTML="";liveDraw=null;if(liveUnsub){liveUnsub();liveUnsub=null}
  const head=h("div",{class:"mkHead"},h("div",{class:"wpill",text:world}));
  const body=h("div",{class:"tabBody"});
  const nav=h("nav",{class:"foot"},...[["edit","編集",editIco],["live","ようす",eyeIco],["board","うわさ",corkIco],["reply","へんじ",mailIco],["set","設定",gearIco]].map(([id,l,ic])=>h("button",{class:id===t?"on":"","data-tab":id,onclick:()=>{sfx.tap();app(id)}},ic(),h("span",{text:l}),h("em",{class:"badge",hidden:true}))));
  root.append(head,body,nav);
  if(t==="edit")editTab(body,unlocked);if(t==="live")liveTab(body);
  if(t==="board"){localStorage.setItem(seenKey("board"),Date.now());mountBoard(body,{code,viewerGroups:st.groups,me:mine&&mine.aid,canPost:true,groups:allGroups()})}
  if(t==="reply"){localStorage.setItem(seenKey("reply"),Date.now());replyTab(body)}
  if(t==="set")setTab(body);
  checkBadges();
}
async function checkBadges(){
  if(!mine||!document.querySelector(".foot"))return;
  try{const [rs,sh,rp]=await Promise.all([store.listRumors(code),store.listShots(code,mine.aid),store.listReplies(code,mine.aid)]);
    const sb=+localStorage.getItem(seenKey("board"))||0,sr=+localStorage.getItem(seenKey("reply"))||0;
    const nb=tab==="board"?0:rs.filter(r=>(r.t||0)>sb&&r.by!==mine.aid).length,nr=tab==="reply"?0:[...sh,...rp].filter(r=>(r.t||0)>sr).length;
    for(const[id,n]of[["board",nb],["reply",nr]]){const b=document.querySelector(`.foot [data-tab=${id}] .badge`);if(b){b.hidden=!n;b.textContent=n>9?"9+":n}}}catch(e){}
}
const svg=(d)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.innerHTML=d;return s};
const editIco=()=>svg('<path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>');
const eyeIco=()=>svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>');
const corkIco=()=>svg('<rect x="3" y="4" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="6" y="7" width="5" height="5" fill="currentColor"/><rect x="13" y="9" width="5" height="5" fill="currentColor" opacity=".6"/>');
const mailIco=()=>svg('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/>');
const gearIco=()=>svg('<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');

let dirty=false;
function editTab(body,unlocked){
  const saveBtn=h("button",{class:"saveBtn",text:"保存",onclick:async()=>{saveBtn.disabled=true;await save();dirty=false;sfx.yay();toast("更新しました！ ミメリにも伝わりました");saveBtn.classList.add("ok");saveBtn.textContent="更新しました！";setTimeout(()=>{saveBtn.classList.remove("ok");saveBtn.textContent="保存";saveBtn.disabled=!dirty},1600)}});
  const touch=()=>{dirty=true;saveBtn.disabled=!valid()};
  const cvs=h("canvas",{class:"lookSm","data-look":"1"});const re=h("button",{class:"recycle sm",onclick:()=>{ensureAudio();st.look=randomLook();sfx.pop();touch()}},recycleIcon());
  const nameIn=h("input",{class:"tin sm",maxlength:16,value:st.name,placeholder:"なまえ"});nameIn.addEventListener("input",()=>{st.name=nameIn.value.trim();touch()});
  const gbox=h("div",{class:"chips"});groupChips(gbox,()=>{touch()});
  body.appendChild(h("section",{class:"card prof"},h("div",{class:"lookWrap sm"},cvs,re),h("div",{class:"pr"},nameIn,h("p",{class:"lbl",text:`${world}とは、何つながり？`}),gbox)));
  const cat=h("div",{class:"catalog sm"}),mainBox=h("div");
  body.appendChild(h("section",{class:"card"},h("h3",{text:"一番やりたいこと"}),cat,mainBox));
  const wantsBox=h("div");body.appendChild(h("section",{class:"card"+(unlocked?" unlock":"")},h("h3",{text:"ほかにも やりたいこと"}),wantsBox,h("button",{class:"plus",text:"＋",onclick:()=>picker("want",()=>{touch();renderAll()})})));
  const rBox=h("div");body.appendChild(h("section",{class:"card"+(unlocked?" unlock":"")},h("h3",{text:"いつもの ふるまい"}),rBox,h("button",{class:"plus",text:"＋",onclick:()=>picker("routine",()=>{touch();renderAll()})})));
  body.appendChild(h("div",{class:"saveBar"},saveBtn));
  function renderAll(){
    catalog(cat,id=>{const p=st.main;st.main={want:id,with:[],msg:p?p.msg:null};st.wants=st.wants.filter(w=>w.want!==id);touch();renderAll()},st.main&&st.main.want);
    mainBox.innerHTML="";if(st.main){const m=st.main;mainBox.append(h("div",{class:"sayRow"},iconCv(m.want,40),h("span",{text:say(m.want)})));if(multi(m.want))mainBox.appendChild(h("p",{class:"note2",text:`みんなで遊ぶ遊び（ミメリ${WANT[m.want].need}人〜）`}));mainBox.appendChild(h("p",{class:"lbl",text:"アクティビティ中のメッセージ"}));const mb=h("div",{class:"msgCtl"});msgCtl(mb,m,touch,"main");mainBox.appendChild(mb)}
    wantsBox.innerHTML="";st.wants.forEach((w,i)=>{const row=h("div",{class:"item"},h("div",{class:"sayRow"},iconCv(w.want,36),h("span",{text:say(w.want)}),h("button",{class:"rx",text:"×",onclick:()=>{st.wants.splice(i,1);sfx.drop();touch();renderAll()}})));if(multi(w.want))row.appendChild(h("p",{class:"note2",text:`みんなで遊ぶ遊び（ミメリ${WANT[w.want].need}人〜）`}));const mb=h("div",{class:"msgCtl sm"});msgCtl(mb,w,touch,"want");row.append(mb);wantsBox.appendChild(row)});
    rBox.innerHTML="";st.routines.forEach((r,i)=>{const def=RMAP[r.type];const row=h("div",{class:"item"},h("div",{class:"sayRow"},iconCv(r.type,36),h("span",{text:def.name}),h("button",{class:"rx",text:"×",onclick:()=>{st.routines.splice(i,1);sfx.drop();touch();renderAll()}})));
      if(def.opts){const o=h("div",{class:"chips sm"});for(const[v,l]of def.opts)o.appendChild(h("button",{class:"chip"+((r.param||"five")===v?" on":""),text:l,onclick:()=>{r.param=v;sfx.tap();touch();renderAll()}}));row.appendChild(o)}
      if(def.target){const s=h("select",{class:"sel"});s.appendChild(h("option",{value:"",text:"だれ？"}));for(const gname of allGroups())s.appendChild(h("option",{value:"g:"+gname,text:"［"+gname+"］",selected:r.param==="g:"+gname}));for(const a of others)s.appendChild(h("option",{value:a.id,text:a.name,selected:r.param===a.id}));s.addEventListener("change",()=>{r.param=s.value;touch()});row.appendChild(s)}
      const vb=h("div",{class:"vrow"});const recR=async()=>{const u=await recordVoice({});if(!u)return;try{const id=await store.saveVoice(code,u);voices[id]=u;r.voice=id;touch();renderAll()}catch(e){}};
      vb.append(r.voice?h("button",{class:"vb has",onclick:()=>play(r.voice)},h("i",{class:"play"})):h("button",{class:"vb"+(def.needVoice?" need":""),onclick:recR},h("i",{class:"dot"})));if(r.voice)vb.appendChild(h("button",{class:"vr",text:"↺",onclick:recR}));
      vb.appendChild(h("span",{class:"timing",text:`▶ ${def.after||"そのあと"}に 流れます`}));row.appendChild(vb);rBox.appendChild(row)});
    saveBtn.disabled=!valid()||!dirty;
  }
  renderAll();
}
function valid(){return st.name&&st.groups.length&&st.main&&hasMsg(st.main)&&st.routines.every(r=>!RMAP[r.type].needVoice||r.voice)}
function picker(kind,done){
  ensureAudio();sfx.pop();const ov=$("picker"),grid=$("pkGrid");grid.innerHTML="";ov.hidden=false;$("pkClose").onclick=()=>ov.hidden=true;
  if(kind==="want"){grid.className="catalog";catalog(grid,id=>{ov.hidden=true;st.wants.push({want:id,with:[],msg:null});done()},null,[st.main&&st.main.want,...st.wants.map(q=>q.want)].filter(Boolean));return}
  grid.className="";
  for(const it of ROUTINES.filter(r=>!(r.id==="gesture"&&st.routines.some(q=>q.type==="gesture"))))grid.appendChild(h("button",{class:"pk",onclick:async()=>{ov.hidden=true;sfx.pick();
      const r={type:it.id,param:it.opts?"five":(it.target?"":null),voice:null};st.routines.push(r);if(it.needVoice){const u=await recordVoice({});if(u){try{const id=await store.saveVoice(code,u);voices[id]=u;r.voice=id}catch(e){}}}
      done()}},iconCv(it.id,52),h("span",{text:it.name})));
}
/* ---- ようす：自分のミメリを 遠くから 見る ---- */
function liveTab(body){
  if(!mine){body.appendChild(h("p",{class:"sub center",text:"まだ島にいません"}));return}
  const cv=h("canvas",{class:"liveCv"});const status=h("p",{class:"liveSt"});
  const postBtn=h("button",{class:"big",text:"ここに うわさを貼る",onclick:()=>{ensureAudio();composeGround()}});
  body.append(h("section",{class:"card liveCard"},cv,status),postBtn,h("p",{class:"sub center",text:"いまミメリがいる地面に、付箋を貼れます"}));
  let live=null,me={x:0,y:0},pp={x:0,y:0},first=true,groundNotes=[];
  const loadNotes=async()=>{try{groundNotes=(await store.listRumors(code)).filter(r=>typeof r.gx==="number")}catch(e){}};loadNotes();
  liveUnsub=store.watchLive(code,d=>{live=d});
  liveDraw=()=>{
    const D=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,hh=cv.clientHeight;if(!w)return;if(cv.width!==Math.round(w*D)){cv.width=Math.round(w*D);cv.height=Math.round(hh*D)}const g=cv.getContext("2d");g.setTransform(D,0,0,D,0,0);
    const fresh=live&&Date.now()-live.t<15000;const a=live&&live.a&&live.a[mine.aid];
    const tx=a?a[0]:WW/2,ty=a?a[1]:WH/2;if(first&&a){me={x:tx,y:ty};pp={x:live.pl[0],y:live.pl[1]};first=false}
    me.x+=(tx-me.x)*.08;me.y+=(ty-me.y)*.08;if(live){pp.x+=(live.pl[0]-pp.x)*.08;pp.y+=(live.pl[1]-pp.y)*.08}
    const z=1.1;g.save();g.translate(w/2,hh/2);g.scale(z,z);g.translate(-me.x,-me.y);g.drawImage(bg,me.x-w/z,me.y-hh/z,w*2/z,hh*2/z,me.x-w/z,me.y-hh/z,w*2/z,hh*2/z);
    for(const r of groundNotes){g.save();g.translate(r.gx,r.gy);g.rotate((r.rot||0)*Math.PI/180);g.fillStyle=r.color||"#fff59a";g.fillRect(-10,-12,20,18);g.restore()}
    const inEv=a&&a[2],asleep=!fresh;
    if(fresh&&!inEv)drawMimeri(g,pp.x,pp.y,PLAYER_LOOK,{lx:me.x>pp.x?.6:-.6});
    drawMimeri(g,me.x,me.y,st.look,{lx:fresh&&pp.x>me.x?.6:-.6,closed:asleep});
    if(asleep){g.fillStyle="rgba(29,29,31,.6)";g.font="bold 16px sans-serif";for(let i=0;i<3;i++){const ph=(LT*.5+i/3)%1;g.globalAlpha=1-ph;g.fillText("z",me.x+18+ph*14+i*4,me.y-50-ph*30)}g.globalAlpha=1}
    g.restore();
    if(inEv){g.fillStyle="rgba(246,160,142,.55)";g.fillRect(0,0,w,hh);g.save();g.translate(w/2,hh/2+20);g.scale(2,2);drawMimeri(g,-16,0,PLAYER_LOOK,{lx:.7});drawMimeri(g,16,0,st.look,{lx:-.7});g.restore();g.save();g.translate(w/2,hh/2-60);if(live.ev&&WANT[live.ev])drawIcon(g,live.ev,0,0,.9);g.restore()}
    status.textContent=!live?"まだ だれも 島に来ていません":asleep?"島は いま お休み中":inEv?`${world}と ${WANT[live.ev]?WANT[live.ev].name:"遊び"} 中！`:a&&a[3]?`${world}を 連れていくところ`:`${world}の 島に いる`;
  };
  async function composeGround(){
    const ov=$("compose");ov.hidden=false;$("cpText").value="";$("cpOk").disabled=true;$("cpGroups").innerHTML="";$("cpColors").innerHTML="";const COLORS=["#fff59a","#ffc9d6","#bfeaff","#cff5b8"];let col=COLORS[0];
    for(const c of COLORS){const b=h("button",{class:"sw"+(c===col?" on":""),style:`background:${c}`,onclick:()=>{col=c;[...$("cpColors").children].forEach(x=>x.classList.remove("on"));b.classList.add("on");$("cpText").style.background=c}});$("cpColors").appendChild(b)}
    $("cpText").style.background=col;
    $("cpOk").onclick=async()=>{const t=$("cpText").value.trim().slice(0,140);if(!t)return;$("cpOk").disabled=true;
      try{await store.addRumor(code,{text:t,groups:[],by:mine.aid,color:col,x:5+Math.random()*60,y:5+Math.random()*60,rot:Math.round((Math.random()*2-1)*8),gx:Math.round(me.x+(Math.random()*2-1)*30),gy:Math.round(me.y+16+Math.random()*20)});sfx.pop();toast("地面に 貼りました")}catch(e){}
      ov.hidden=true;$("cpOk").onclick=null;import("./board.js?v=19").then(m=>m.initBoard());loadNotes()};
  }
}
async function replyTab(body){
  body.appendChild(h("p",{class:"sub center",text:"…"}));if(!mine){body.innerHTML="";return}
  let shots=[],reps=[];try{[shots,reps]=await Promise.all([store.listShots(code,mine.aid),store.listReplies(code,mine.aid)])}catch(e){}
  body.innerHTML="";
  const all=[...shots.map(s=>({...s,k:"shot"})),...reps.map(r=>({...r,k:"rep"}))].sort((a,b)=>(b.t||0)-(a.t||0));
  if(!all.length){body.appendChild(h("div",{class:"empty"},h("i",{class:"mailBig"})));return}
  for(const x of all){if(x.k==="shot")body.appendChild(h("figure",{class:"shot"},h("img",{src:x.img,alt:""}),h("figcaption",{},iconCv(x.want,28),h("span",{text:WANT[x.want]?WANT[x.want].name:""}))));
    else{const src=x.src||"";const ic=WANT[src]?src:(src.startsWith("r:")?src.slice(2):"gesture");body.appendChild(h("div",{class:"rep"},iconCv(ic,30),h("div",{class:"repB"},x.img?h("img",{src:x.img,alt:"",class:"repImg"}):null,x.text?h("p",{text:x.text}):null)))}}
}
function setTab(body){
  body.appendChild(h("section",{class:"card"},h("h3",{text:"ワールド"}),h("p",{class:"big2",text:world})));
  body.appendChild(h("section",{class:"card"},h("h3",{text:"テスト用"}),h("button",{class:"wide",text:"別の人の名前で 新しく作る",onclick:()=>{localStorage.removeItem("fm_mine_"+code);location.reload()}}),mines().length>1?h("button",{class:"wide",text:"今までのミメリの編集",onclick:()=>pastList()}):null));
}

/* ---- 保存（ボタンを押したときだけ） ---- */
async function save(){
  const aid=mine?mine.aid:newId(10),key=mine?mine.key:newId(14);
  const clean=w=>w&&({want:w.want,with:multi(w.want)?st.groups.slice(0,10):[],msg:w.msg?(w.msg.type==="voice"?(w.msg.voice?{type:"voice",voice:w.msg.voice}:null):{type:"text",text:(w.msg.text||"").slice(0,30)}):null});
  const data={name:st.name.slice(0,16),groups:st.groups.slice(0,10),look:st.look,main:clean(st.main),wants:st.wants.map(clean),routines:st.routines.map(r=>({type:r.type,param:r.param??null,voice:r.voice||null})),joins:[],key,createdAt:Date.now()};
  try{await store.saveAI(code,aid,data);mine={aid,key};localStorage.setItem("fm_mine_"+code,JSON.stringify(mine));const ms=mines().filter(x=>x.aid!==aid);ms.unshift({aid,key,name:data.name});localStorage.setItem("fm_mines_"+code,JSON.stringify(ms));others=others.filter(a=>a.id!==aid)}catch(e){}
}
window.__mk={st,save,get mine(){return mine},app,wizard};
