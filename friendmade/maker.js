// Friendmade Mimeri：ミメリ作成画面（縦）
import {$,store,newId,ensureAudio,decodeVoice,playBuf,sfx,recordVoice,initRecorderUI} from "./common.js?v=8";
import {WW,WH,C,PLACES,WANTS,WANT,ROUTINES,paintWorld,drawMimeri,drawIcon,randomLook} from "./world.js?v=8";
import {initBoard,mountBoard,openBoard} from "./board.js?v=8";

let code="",world="",others=[],mine=null,bg=null,root=null;
const st={name:"",groups:[],look:randomLook(),main:null,wants:[],routines:[],joins:[]};
const RMAP=Object.fromEntries(ROUTINES.map(r=>[r.id,r]));
const voices={};
const say=id=>WANT[id].say.replace("{n}",world);

/* ---- 小さな道具 ---- */
function h(tag,p={},...kids){const e=document.createElement(tag);for(const k in p){const v=p[k];if(k==="class")e.className=v;else if(k==="text")e.textContent=v;else if(k.startsWith("on"))e.addEventListener(k.slice(2),v);else if(v!==undefined&&v!==null&&v!==false)e.setAttribute(k,v===true?"":v)}for(const c of kids.flat())if(c!=null&&c!==false)e.appendChild(typeof c==="string"?document.createTextNode(c):c);return e}
function iconCv(id,s=40){const c=h("canvas",{class:"ic"});const D=2;c.width=s*D;c.height=s*D;c.style.width=s+"px";c.style.height=s+"px";const g=c.getContext("2d");g.scale(D,D);drawIcon(g,id,s/2,s/2,s/56);return c}
const allGroups=()=>[...new Set([...others.flatMap(a=>a.groups||(a.group?[a.group]:[])),...st.groups].filter(Boolean))];
function fade(el){el.classList.add("fadein");return el}
function backBtn(to){return h("button",{class:"back",text:"‹ もどる",onclick:e=>{e.stopPropagation();sfx.tap();wizard(to)}})}
const mines=()=>{try{return JSON.parse(localStorage.getItem("fm_mines_"+code))||[]}catch(e){return[]}};
function pastList(){const list=mines();screen(backBtn(0),h("h2",{class:"q",text:"今までのミメリ"}),...list.map(x=>h("button",{class:"wide",text:x.name||x.aid,onclick:()=>{localStorage.setItem("fm_mine_"+code,JSON.stringify({aid:x.aid,key:x.key}));location.reload()}})))}

export async function start(){
  document.body.classList.add("mk");$("cv").hidden=true;$("title").hidden=true;$("hud").hidden=true;$("rotate").hidden=true;
  root=$("mk");root.hidden=false;initRecorderUI();initBoard();
  code=(new URLSearchParams(location.search).get("join")||"").toUpperCase();
  const w=await store.getWorld(code).catch(()=>null);if(!w){root.appendChild(h("p",{class:"err",text:"×"}));return}
  world=w.name;bg=paintWorld();
  try{mine=JSON.parse(localStorage.getItem("fm_mine_"+code))}catch(e){mine=null}
  let all=[];try{all=await store.listAIs(code)}catch(e){}
  others=all.filter(a=>!mine||a.id!==mine.aid);
  const me=mine&&all.find(a=>a.id===mine.aid);
  if(me){Object.assign(st,{name:me.name||"",groups:me.groups||[],look:me.look||st.look,main:me.main||null,wants:me.wants||[],routines:me.routines||[],joins:me.joins||[]});app("edit")}
  else wizard(0);
  requestAnimationFrame(lookLoop);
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
    // エンターでは 決めない（文字の確定だけ）
    screen(backBtn(0),fade(h("h2",{class:"q",text:"あなたのなまえは？"})),fade(inp),fade(ok));setTimeout(()=>inp.focus(),300);
  }
  if(step===2){// 関係性（グループ・複数）
    const box=h("div",{class:"chips"});const ok=h("button",{class:"big",text:"決定",onclick:()=>{sfx.ok();wizard(3)}});
    screen(backBtn(1),fade(h("h2",{class:"q",text:`${world}との関係性はなんですか？`})),fade(h("p",{class:"sub",text:"複数選択可（例. 野球部）"})),fade(box),fade(ok));groupChips(box,()=>{});
  }
  if(step===3){// 見た目
    const top=h("div",{class:"who"},h("b",{text:st.name}),h("span",{class:"gs",text:st.groups.join("・")}));
    const cvs=h("canvas",{class:"lookBig","data-look":"1"});const re=h("button",{class:"recycle",onclick:()=>{ensureAudio();st.look=randomLook();sfx.pop();re.classList.remove("spin");void re.offsetWidth;re.classList.add("spin")}},recycleIcon());
    screen(backBtn(2),fade(top),fade(h("div",{class:"lookWrap"},cvs,re)),fade(h("button",{class:"big",text:"これで決定！",onclick:()=>{sfx.ok();wizard(4)}})));
  }
  if(step===4){// 一番やりたいこと（ページをタップで進む）
    const lines=[`ようこそ、${world}の島へ！`,`ここでは、あなたが作ったミメリが${world}と遊ぶことができます。`,"マップにいくつかアクティビティが表示されていますね。",`この中からあなたが一番${world}としたいことを選びましょう。`];
    let i=0;const q=h("h2",{class:"q"});const mapBox=h("div",{class:"mapBox",hidden:true});const below=h("div",{class:"below"});const tap=h("div",{class:"tapnext",text:"▼"});
    const s=screen(backBtn(3),q,mapBox,below,tap);
    const show=()=>{q.textContent=lines[i];q.classList.remove("fadein");void q.offsetWidth;q.classList.add("fadein");if(i>=2){mapBox.hidden=false}tap.hidden=i>=3;if(i>=3)pick()};
    s.addEventListener("click",e=>{if(i<3&&!e.target.closest(".below")&&!e.target.closest(".back")){i++;sfx.tap();show()}});show();
    const mc=h("canvas",{class:"map"});mapBox.appendChild(mc);requestAnimationFrame(()=>drawMap(mc));
    function pick(){mc.onclick=e=>{const id=mapHit(mc,e);if(!id)return;sfx.pick();const prev=st.main;st.main={want:id,with:prev&&prev.with||[],msg:prev&&prev.msg||null};drawMap(mc);renderBelow()};if(st.main)renderBelow()}
    function renderBelow(){below.innerHTML="";const m=st.main;
      below.appendChild(fade(h("div",{class:"sayRow"},iconCv(m.want,44),h("span",{text:say(m.want)}))));
      below.appendChild(fade(h("h3",{class:"q2",text:`${world}のほかに、他の人は必要？`})));
      const wb=h("div",{class:"chips"});below.appendChild(fade(wb));withChips(wb,m);
      below.appendChild(fade(h("button",{class:"big",text:"これで決定！",onclick:()=>{sfx.ok();wizard(5)}})));
      setTimeout(()=>below.scrollIntoView({behavior:"smooth",block:"end"}),50)}
  }
  if(step===5){// メッセージ
    const m=st.main;const ctl=h("div",{class:"msgCtl"});
    const ok=h("button",{class:"big",text:"これで決定！",onclick:async()=>{if(!hasMsg(m))return;ok.disabled=true;await save();sfx.yay();app("edit",true)}});
    screen(backBtn(4),fade(h("div",{class:"sayRow"},iconCv(m.want,44),h("span",{text:say(m.want)}))),
      fade(h("h2",{class:"q",text:"アクティビティ中にメッセージを伝えましょう。"})),fade(h("p",{class:"sub",text:`${world}に言いたいこと、言っておきましょう。`})),fade(ctl),
      fade(h("div",{class:"hint"},h("p",{text:"伝えたいことが思いつかなければ、こちらをみましょう。"}),h("button",{class:"corkBtn",onclick:()=>{ensureAudio();openBoard({code,viewerGroups:st.groups,me:mine&&mine.aid,canPost:true,groups:allGroups()})}},h("i"),h("span",{text:"うわさ掲示板"})))),fade(ok));
    msgCtl(ctl,m,()=>{ok.disabled=!hasMsg(m)},true);ok.disabled=!hasMsg(m);
  }
}
let audioPrimed=false;function ensureAudioSoft(){if(!audioPrimed){audioPrimed=true;addEventListener("pointerdown",()=>ensureAudio(),{once:true})}}
const hasMsg=m=>m&&m.msg&&(m.msg.type==="voice"?!!m.msg.voice:!!(m.msg.text&&m.msg.text.trim()));

/* ---- グループの チップ（複数・＋で追加） ---- */
function groupChips(box,onChange){
  box.innerHTML="";
  for(const gname of allGroups()){const on=st.groups.includes(gname);box.appendChild(h("button",{class:"chip"+(on?" on":""),text:gname,onclick:()=>{sfx.tap();if(on)st.groups=st.groups.filter(x=>x!==gname);else st.groups.push(gname);groupChips(box,onChange);onChange()}}))}
  const add=h("button",{class:"chip add",text:"＋",onclick:()=>{
    const inp=h("input",{class:"chipIn",maxlength:16,placeholder:"例. 野球部"});
    const row=h("span",{class:"addRow"},inp,h("button",{class:"mini ok",text:"追加",onclick:()=>{const v=inp.value.trim();if(v&&!st.groups.includes(v))st.groups.push(v);groupChips(box,onChange);onChange()}}),h("button",{class:"mini",text:"キャンセル",onclick:()=>groupChips(box,onChange)}));
    add.replaceWith(row);inp.focus()}});
  box.appendChild(add);
}
/* ---- 他の人は必要？（特になし＋グループのトグル） ---- */
function withChips(box,obj,onChange=()=>{}){
  box.innerHTML="";box.className="togs";obj.with=obj.with||[];
  box.appendChild(h("div",{class:"togRow"+(!obj.with.length?" on":"")},h("span",{text:"特になし"}),h("button",{class:"tg"+(!obj.with.length?" on":""),onclick:()=>{sfx.tap();obj.with=[];withChips(box,obj,onChange);onChange()}},h("i"))));
  for(const gname of allGroups()){const on=obj.with.includes(gname);box.appendChild(h("div",{class:"togRow"+(on?" on":"")},h("span",{text:gname}),h("button",{class:"tg"+(on?" on":""),onclick:()=>{sfx.tap();if(on)obj.with=obj.with.filter(x=>x!==gname);else obj.with.push(gname);withChips(box,obj,onChange);onChange()}},h("i"))))}
  if(!allGroups().length)box.appendChild(h("p",{class:"lbl",text:"グループがまだありません"}));
}
/* ---- メッセージ（録音 or テキスト30字） ---- */
function msgCtl(box,obj,onChange=()=>{},big=false){
  box.innerHTML="";const m=obj.msg;
  const seg=h("div",{class:"seg"},
    h("button",{class:m&&m.type==="voice"?"on":"",onclick:()=>{obj.msg={type:"voice",voice:m&&m.voice||null};msgCtl(box,obj,onChange,big);onChange();if(!obj.msg.voice)rec()}},micIcon(),big?"録音で伝える":"録音"),
    h("button",{class:m&&m.type==="text"?"on":"",onclick:()=>{obj.msg={type:"text",text:m&&m.text||""};msgCtl(box,obj,onChange,big);onChange()}},penIcon(),big?"テキストで伝える":"テキスト"));
  box.appendChild(seg);
  async function rec(){const u=await recordVoice({});if(!u)return;try{const id=await store.saveVoice(code,u);voices[id]=u;obj.msg={type:"voice",voice:id};msgCtl(box,obj,onChange,big);onChange()}catch(e){}}
  if(m&&m.type==="voice"){box.appendChild(h("div",{class:"vrow"},m.voice?[h("button",{class:"vb has",onclick:()=>play(m.voice)},h("i",{class:"play"})),h("button",{class:"vr",text:"↺",onclick:rec})]:h("button",{class:"vb need",onclick:rec},h("i",{class:"dot"}))))}
  if(m&&m.type==="text"){const ta=h("textarea",{class:"msgText",maxlength:30,rows:2});ta.value=m.text||"";const cnt=h("small",{class:"cnt",text:`${(m.text||"").length}/30`});ta.addEventListener("input",()=>{m.text=ta.value.slice(0,30);cnt.textContent=`${m.text.length}/30`;onChange()});box.appendChild(h("div",{class:"trow"},ta,cnt))}
}
async function play(id){ensureAudio();try{const u=voices[id]||await store.loadVoice(code,id);voices[id]=u;playBuf(decodeVoice(u))}catch(e){}}
function micIcon(){return h("i",{class:"mic"})}function penIcon(){return h("i",{class:"pen"})}
function recycleIcon(){const c=h("canvas");c.width=c.height=88;const g=c.getContext("2d");g.scale(2,2);g.translate(22,22);g.strokeStyle=C.ink;g.lineWidth=3.5;g.lineCap="round";for(let k=0;k<2;k++){g.save();g.rotate(k*Math.PI);g.beginPath();g.arc(0,0,13,-.2,2.6);g.stroke();const a=2.6;g.fillStyle=C.ink;g.beginPath();g.moveTo(Math.cos(a)*13-6,Math.sin(a)*13-1);g.lineTo(Math.cos(a)*13+3,Math.sin(a)*13-7);g.lineTo(Math.cos(a)*13+3,Math.sin(a)*13+5);g.fill();g.restore()}return c}

/* ---- 地図 ---- */
const MX0=150,MY0=150,MX1=3650,MY1=2750;
function wantXY(id){const p=PLACES[WANT[id].place];return{x:p.x,y:p.y}}
function drawMap(c){const D=Math.min(2,devicePixelRatio||1),w=c.clientWidth||340,hgt=w*(MY1-MY0)/(MX1-MX0);c.style.height=hgt+"px";c.width=w*D;c.height=hgt*D;const g=c.getContext("2d");g.setTransform(D,0,0,D,0,0);const k=w/(MX1-MX0);
  g.save();g.scale(k,k);g.translate(-MX0,-MY0);g.drawImage(bg,0,0);g.restore();
  for(const wd of WANTS){const p=wantXY(wd.id),x=(p.x-MX0)*k,y=(p.y-MY0)*k;const on=st.main&&st.main.want===wd.id,other=st.wants.some(q=>q.want===wd.id);
    g.fillStyle="rgba(0,0,0,.18)";g.beginPath();g.ellipse(x,y+20,13,4,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(x,y,on?19:15,0,7);g.fill();
    if(on){g.strokeStyle=C.shu;g.lineWidth=4;g.stroke()}else if(other){g.strokeStyle=C.ink;g.lineWidth=2;g.setLineDash([3,3]);g.stroke();g.setLineDash([])}
    drawIcon(g,wd.id,x,y,on?.5:.4)}}
function mapHit(c,e){const r=c.getBoundingClientRect(),k=r.width/(MX1-MX0),mx=e.clientX-r.left,my=e.clientY-r.top;let best=null,bd=24;for(const wd of WANTS){const p=wantXY(wd.id),d=Math.hypot(mx-(p.x-MX0)*k,my-(p.y-MY0)*k);if(d<bd){bd=d;best=wd.id}}return best}

/* ---- 見た目（動く） ---- */
let LT=0;
function lookLoop(t){LT=t/1000;for(const c of document.querySelectorAll("canvas[data-look]")){const D=Math.min(2,devicePixelRatio||1),w=c.clientWidth,hh=c.clientHeight;if(!w)continue;if(c.width!==Math.round(w*D)){c.width=Math.round(w*D);c.height=Math.round(hh*D)}const g=c.getContext("2d");g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,w,hh);
  g.fillStyle="#9bdb5a";g.beginPath();g.ellipse(w/2,hh-22,w*.34,14,0,0,7);g.fill();const s=Math.min(3.2,hh/62)/(st.look.s||1);g.save();g.translate(w/2,hh-22);g.scale(s,s);drawMimeri(g,0,0,st.look,{walk:Math.sin(LT*2)*.4,lx:Math.sin(LT*.7)*.8,ly:Math.cos(LT*.5)*.3});g.restore()}
  requestAnimationFrame(lookLoop)}

/* ============ タブ（編集・うわさ・へんじ・設定） ============ */
let tab="edit";
function app(t,unlocked){
  tab=t;root.innerHTML="";
  const head=h("div",{class:"mkHead"},h("div",{class:"wpill",text:world}));
  const body=h("div",{class:"tabBody"});
  const nav=h("nav",{class:"foot"},...[["edit","編集",editIco],["board","うわさ",corkIco],["reply","へんじ",mailIco],["set","設定",gearIco]].map(([id,l,ic])=>h("button",{class:id===t?"on":"",onclick:()=>{sfx.tap();app(id)}},ic(),h("span",{text:l}))));
  root.append(head,body,nav);
  if(t==="edit")editTab(body,unlocked);if(t==="board")mountBoard(body,{code,viewerGroups:st.groups,me:mine&&mine.aid,canPost:true,groups:allGroups()});if(t==="reply")replyTab(body);if(t==="set")setTab(body);
}
const svg=(d)=>{const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("viewBox","0 0 24 24");s.innerHTML=d;return s};
const editIco=()=>svg('<path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>');
const corkIco=()=>svg('<rect x="3" y="4" width="18" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="6" y="7" width="5" height="5" fill="currentColor"/><rect x="13" y="9" width="5" height="5" fill="currentColor" opacity=".6"/>');
const mailIco=()=>svg('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="2"/>');
const gearIco=()=>svg('<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>');

let dirty=false;
function editTab(body,unlocked){
  const saveBtn=h("button",{class:"saveBtn",onclick:async()=>{saveBtn.disabled=true;await save();dirty=false;sfx.yay();saveBtn.classList.add("ok");setTimeout(()=>saveBtn.classList.remove("ok"),1400)}});
  const touch=()=>{dirty=true;saveBtn.disabled=!valid()};
  // プロフィール
  const cvs=h("canvas",{class:"lookSm","data-look":"1"});const re=h("button",{class:"recycle sm",onclick:()=>{ensureAudio();st.look=randomLook();sfx.pop();touch()}},recycleIcon());
  const nameIn=h("input",{class:"tin sm",maxlength:16,value:st.name,placeholder:"なまえ"});nameIn.addEventListener("input",()=>{st.name=nameIn.value.trim();touch()});
  const gbox=h("div",{class:"chips"});groupChips(gbox,()=>{touch();renderAll()});
  body.appendChild(h("section",{class:"card prof"},h("div",{class:"lookWrap sm"},cvs,re),h("div",{class:"pr"},nameIn,gbox)));
  // 一番
  const mc=h("canvas",{class:"map"});const mainBox=h("div");
  body.appendChild(h("section",{class:"card"},h("h3",{text:"一番やりたいこと"}),mc,mainBox));
  mc.onclick=e=>{const id=mapHit(mc,e);if(!id)return;sfx.pick();const p=st.main;st.main={want:id,with:p?p.with:[],msg:p?p.msg:null};st.wants=st.wants.filter(w=>w.want!==id);touch();renderAll()};
  // ほかにも
  const wantsBox=h("div");body.appendChild(h("section",{class:"card"+(unlocked?" unlock":"")},h("h3",{text:"ほかにも やりたいこと"}),wantsBox,h("button",{class:"plus",text:"＋",onclick:()=>picker("want",()=>{touch();renderAll()})})));
  const rBox=h("div");body.appendChild(h("section",{class:"card"+(unlocked?" unlock":"")},h("h3",{text:"いつもの ふるまい"}),rBox,h("button",{class:"plus",text:"＋",onclick:()=>picker("routine",()=>{touch();renderAll()})})));
  body.appendChild(h("div",{class:"saveBar"},saveBtn));
  function renderAll(){
    requestAnimationFrame(()=>drawMap(mc));
    mainBox.innerHTML="";if(st.main){const m=st.main;mainBox.append(h("div",{class:"sayRow"},iconCv(m.want,40),h("span",{text:say(m.want)})),h("p",{class:"lbl",text:`${world}のほかに、他の人は必要？`}));const wb=h("div",{class:"chips"});withChips(wb,m,touch);mainBox.appendChild(wb);mainBox.appendChild(h("p",{class:"lbl",text:"アクティビティ中のメッセージ"}));const mb=h("div",{class:"msgCtl"});msgCtl(mb,m,touch);mainBox.appendChild(mb)}
    wantsBox.innerHTML="";st.wants.forEach((w,i)=>{const row=h("div",{class:"item"},h("div",{class:"sayRow"},iconCv(w.want,36),h("span",{text:say(w.want)}),h("button",{class:"rx",text:"×",onclick:()=>{st.wants.splice(i,1);sfx.drop();touch();renderAll()}})));const wb=h("div",{class:"chips sm"});withChips(wb,w,touch);const mb=h("div",{class:"msgCtl sm"});msgCtl(mb,w,touch);row.append(h("p",{class:"lbl",text:"他の人は必要？"}),wb,h("p",{class:"lbl",text:"メッセージ"}),mb);wantsBox.appendChild(row)});
    rBox.innerHTML="";st.routines.forEach((r,i)=>{const def=RMAP[r.type];const row=h("div",{class:"item"},h("div",{class:"sayRow"},iconCv(r.type,36),h("span",{text:def.name}),h("button",{class:"rx",text:"×",onclick:()=>{st.routines.splice(i,1);sfx.drop();touch();renderAll()}})));
      if(def.opts){const o=h("div",{class:"chips sm"});for(const[v,l]of def.opts)o.appendChild(h("button",{class:"chip"+((r.param||"five")===v?" on":""),text:l,onclick:()=>{r.param=v;sfx.tap();touch();renderAll()}}));row.appendChild(o)}
      if(def.target){const s=h("select",{class:"sel"});s.appendChild(h("option",{value:"",text:"だれ？"}));for(const gname of allGroups())s.appendChild(h("option",{value:"g:"+gname,text:"［"+gname+"］",selected:r.param==="g:"+gname}));for(const a of others)s.appendChild(h("option",{value:a.id,text:a.name,selected:r.param===a.id}));s.addEventListener("change",()=>{r.param=s.value;touch()});row.appendChild(s)}
      const vb=h("div",{class:"vrow"});const recR=async()=>{const u=await recordVoice({});if(!u)return;try{const id=await store.saveVoice(code,u);voices[id]=u;r.voice=id;touch();renderAll()}catch(e){}};
      vb.append(h("span",{class:"lbl",text:"そのあと 声"}),r.voice?h("button",{class:"vb has",onclick:()=>play(r.voice)},h("i",{class:"play"})):h("button",{class:"vb"+(def.needVoice?" need":""),onclick:recR},h("i",{class:"dot"})));if(r.voice)vb.appendChild(h("button",{class:"vr",text:"↺",onclick:recR}));row.appendChild(vb);rBox.appendChild(row)});
    saveBtn.disabled=!valid()||!dirty;
  }
  renderAll();
}
function valid(){return st.name&&st.main&&hasMsg(st.main)&&st.routines.every(r=>!RMAP[r.type].needVoice||r.voice)}
function picker(kind,done){
  ensureAudio();sfx.pop();const ov=$("picker"),grid=$("pkGrid");grid.innerHTML="";ov.hidden=false;$("pkClose").onclick=()=>ov.hidden=true;
  const list=kind==="want"?WANTS.filter(w=>!(st.main&&st.main.want===w.id)&&!st.wants.some(q=>q.want===w.id)):ROUTINES.filter(r=>!(r.id==="gesture"&&st.routines.some(q=>q.type==="gesture")));
  for(const it of list)grid.appendChild(h("button",{class:"pk",onclick:async()=>{ov.hidden=true;sfx.pick();
      if(kind==="want")st.wants.push({want:it.id,with:[],msg:null});
      else{const r={type:it.id,param:it.opts?"five":(it.target?"":null),voice:null};st.routines.push(r);if(it.needVoice){const u=await recordVoice({});if(u){try{const id=await store.saveVoice(code,u);voices[id]=u;r.voice=id}catch(e){}}}}
      done()}},iconCv(it.id,52),h("span",{text:it.name})));
}
async function replyTab(body){
  body.appendChild(h("p",{class:"sub center",text:"…"}));if(!mine){body.innerHTML="";return}
  let shots=[],reps=[];try{[shots,reps]=await Promise.all([store.listShots(code,mine.aid),store.listReplies(code,mine.aid)])}catch(e){}
  body.innerHTML="";
  const all=[...shots.map(s=>({...s,k:"shot"})),...reps.map(r=>({...r,k:"rep"}))].sort((a,b)=>(b.t||0)-(a.t||0));
  if(!all.length){body.appendChild(h("div",{class:"empty"},h("i",{class:"mailBig"})));return}
  for(const x of all){if(x.k==="shot")body.appendChild(h("figure",{class:"shot"},h("img",{src:x.img,alt:""}),h("figcaption",{},iconCv(x.want,28),h("span",{text:WANT[x.want]?WANT[x.want].name:""}))));
    else{const src=x.src||"";const ic=WANT[src]?src:(src.startsWith("r:")?src.slice(2):"gesture");body.appendChild(h("div",{class:"rep"},iconCv(ic,30),h("p",{text:x.text})))}}
}
function setTab(body){
  body.appendChild(h("section",{class:"card"},h("h3",{text:"ワールド"}),h("p",{class:"big2",text:world})));
  body.appendChild(h("section",{class:"card"},h("h3",{text:"テスト用"}),h("button",{class:"wide",text:"別の人の名前で 新しく作る",onclick:()=>{localStorage.removeItem("fm_mine_"+code);location.reload()}}),mines().length>1?h("button",{class:"wide",text:"今までのミメリの編集",onclick:()=>pastList()}):null));
}

/* ---- 保存 ---- */
async function save(){
  const aid=mine?mine.aid:newId(10),key=mine?mine.key:newId(14);
  const clean=w=>w&&({want:w.want,with:w.with||[],msg:w.msg?(w.msg.type==="voice"?{type:"voice",voice:w.msg.voice||null}:{type:"text",text:(w.msg.text||"").slice(0,30)}):null});
  const data={name:st.name.slice(0,16),groups:st.groups.slice(0,10),look:st.look,main:clean(st.main),wants:st.wants.map(clean),routines:st.routines.map(r=>({type:r.type,param:r.param??null,voice:r.voice||null})),joins:st.joins,key,createdAt:Date.now()};
  try{await store.saveAI(code,aid,data);mine={aid,key};localStorage.setItem("fm_mine_"+code,JSON.stringify(mine));const ms=mines().filter(x=>x.aid!==aid);ms.unshift({aid,key,name:data.name});localStorage.setItem("fm_mines_"+code,JSON.stringify(ms));others=others.filter(a=>a.id!==aid)}catch(e){}
}
window.__mk={st,save,get mine(){return mine},app,wizard};
