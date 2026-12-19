// Friendmade Mimeri：ワールド・場所・絵（絵本風）
export const WW=3800,WH=2900;
const OX=700,OY=600; // はじめの島（もとの座標）を まんなかへ
export const C={ink:"#1d1d1f",shu:"#e8452c",shuD:"#c43a22",white:"#ffffff",black:"#26262a",
  forest:"#3d9a3c",forestD:"#2c7f33",forestL:"#58b04a",wall:"#fbf6ea",wallS:"#e2d9c3",wood:"#c8925a",woodD:"#9c6b3c",coin:"#f5c518"};

/* ================= エリア（雲の外へ 広がる） ================= */
export const ZONES={
  base:{x0:850,y0:750,x1:2950,y1:2150},
  north:{x0:850,y0:150,x1:2950,y1:750,name:"岩山"},
  east:{x0:2950,y0:750,x1:3650,y1:2150,name:"海"},
  west:{x0:150,y0:750,x1:850,y1:2150,name:"都会"},
  south:{x0:850,y0:2150,x1:2950,y1:2750,name:"荒れ地"},
};
export const ZONE_COST=[3,5,7,9];
export function zoneAt(x,y){for(const k in ZONES){const z=ZONES[k];if(x>=z.x0&&x<z.x1&&y>=z.y0&&y<z.y1)return k}return null}

/* ================= 場所 ================= */
const P=(x,y)=>({x:x+OX,y:y+OY});
export const PLACES={
  pingpong:{kind:"room",...P(760,620),w:300,h:210,floor:"#ecc98f",line:"#d9b276"},
  darts:{kind:"room",...P(1640,600),w:250,h:210,floor:"#b98552",line:"#a8743f"},
  bar:{kind:"room",...P(1200,410),w:320,h:230,floor:"#c98f55",line:"#b57c45"},
  kotatsu:{kind:"room",...P(880,1190),w:250,h:200,floor:"#dcd28e",line:"#c4b970",tatami:true},
  cheer:{kind:"room",...P(1520,1200),w:280,h:210,floor:"#f6d3da",line:"#ecbcc6"},
  golf:{kind:"out",...P(1990,1150)},
  battle:{kind:"out",...P(440,1110)},
  garage:{kind:"out",...P(1980,760)},
  // 広がったエリア
  climb:{kind:"out",x:1900,y:470,zone:"north"},
  swim:{kind:"out",x:3300,y:1450,zone:"east"},
  meeting:{kind:"room",x:470,y:1180,w:290,h:220,floor:"#3d3550",line:"#4a4160",zone:"west"},
  rpg:{kind:"out",x:1450,y:2460,zone:"south"},
  giant:{kind:"out",x:2420,y:2450,zone:"south"},
};
export const HOME=P(1200,880),BOARD=P(1330,960);
const L=(o,arr)=>arr.map(([dx,dy])=>({x:o.x+dx,y:o.y+dy}));
export function layout(id){
  const p=PLACES[id],o={x:p.x,y:p.y};
  switch(id){
    case"pingpong":return{pl:{x:p.x-100,y:p.y+8},m:L(o,[[100,8],[112,-50],[112,62],[60,-80],[60,86]])};
    case"darts":return{pl:{x:p.x-36,y:p.y+55},m:L(o,[[30,55],[70,70],[-80,70],[100,40],[-104,40]])};
    case"bar":return{pl:{x:p.x-92,y:p.y+16},m:L(o,[[92,16],[0,-50],[0,76],[62,-34],[-62,62]])};
    case"kotatsu":return{pl:{x:p.x,y:p.y+40},m:L(o,[[-56,16],[56,16],[0,-26],[-60,56],[60,56]])};
    case"cheer":return{pl:{x:p.x,y:p.y-20},m:L(o,[[-80,52],[80,52],[0,72],[-110,0],[110,0]])};
    case"golf":return{pl:{x:p.x-130,y:p.y+34},m:L(o,[[-168,4],[-176,56],[-112,-20],[-206,30],[-150,86]])};
    case"battle":return{pl:{x:p.x,y:p.y+6},m:L(o,[[52,20],[-52,20],[0,-40],[44,-30],[-44,-30]])};
    case"garage":return{pl:{x:p.x-46,y:p.y+66},m:L(o,[[6,70],[50,66],[90,52],[-90,52],[28,100]])};
    case"climb":return{pl:{x:p.x-40,y:p.y+120},m:L(o,[[40,120],[90,126],[-110,126],[140,118],[-150,118]])};
    case"swim":return{pl:{x:p.x-60,y:p.y+10},m:L(o,[[10,-20],[20,50],[-10,-70],[40,90],[-40,80]])};
    case"meeting":return{pl:{x:p.x-80,y:p.y+10},m:L(o,[[80,10],[0,-48],[0,62],[60,-36],[-60,54]])};
    case"rpg":return{pl:{x:p.x-60,y:p.y+40},m:L(o,[[-100,70],[-110,10],[-20,80],[-150,50],[-60,100]])};
    case"giant":return{pl:{x:p.x-80,y:p.y+60},m:L(o,[[0,90],[-140,40],[60,100],[-170,100],[-40,130]])};
  }
}
export function inPlace(id,x,y){const p=PLACES[id];if(p.kind==="room")return Math.abs(x-p.x)<p.w/2+4&&y>p.y-p.h/2&&y<p.y+p.h/2+34;return Math.hypot(x-p.x,y-p.y)<180}

// やりたいこと（{n}＝ワールドの持ち主）
// need：みんなで遊ぶ遊び（ミメリの人数）。ask：誘い文句。hope：道中のひとこと
export const WANTS=[
  {id:"drive_cape",place:"garage",name:"岬までドライブ",say:"{n}と島の外の岬までドライブに行く",need:3,ask:"ドライブ行こうよ！",hope:"みんなで岬に行きたかったんだよね…"},
  {id:"pingpong",place:"pingpong",name:"卓球",say:"{n}と卓球で勝負する",ask:"卓球しよ！",hope:"卓球したかったんだよね…"},
  {id:"darts",place:"darts",name:"ダーツ",say:"{n}とダーツで遊ぶ",ask:"ダーツ投げにいこ！",hope:"ダーツ、ひさしぶりだな…"},
  {id:"golf",place:"golf",name:"ゴルフ",say:"{n}とゴルフをまわる",ask:"ゴルフ行こう！",hope:"いっしょにまわりたかったんだ"},
  {id:"bar",place:"bar",name:"乾杯",say:"{n}と酒場で乾杯する",need:2,ask:"一杯どう？",hope:"みんなで乾杯したかったんだよね"},
  {id:"battle",place:"battle",name:"戦場",say:"{n}と戦場で一緒に戦う",ask:"戦いにいくぞ！",hope:"背中は任せた…"},
  {id:"kotatsu",place:"kotatsu",name:"こたつ",say:"{n}とこたつでまったりする",ask:"こたつ入ろ〜",hope:"ぬくぬくしたかったんだよね…"},
  {id:"cheer",place:"cheer",name:"応援",say:"{n}を思いきり応援する",ask:"応援させて！",hope:"ずっと応援したかったんだ"},
  {id:"climb",place:"climb",name:"クライミング",say:"{n}と岩山をロッククライミングする",ask:"山、登ろうよ！",hope:"てっぺんからの景色、見たいな"},
  {id:"swim",place:"swim",name:"水浴び",say:"{n}と海で水浴びする",ask:"海いこ！",hope:"水かけたかったんだよね…"},
  {id:"meeting",place:"meeting",name:"大人な会合",say:"{n}とスーツを決めてワインとディナー",need:2,ask:"今夜はディナーだ",hope:"大人っぽいこと、してみたくて"},
  {id:"rpg",place:"rpg",name:"RPGバトル",say:"{n}とスライムを倒しにいく",ask:"スライム倒そう！",hope:"冒険したかったんだよね…"},
  {id:"giant",place:"giant",name:"巨人",say:"{n}と巨人になって戦う",ask:"巨人になろう！",hope:"でっかくなりたかった…"},
];
export const WANT=Object.fromEntries(WANTS.map(w=>[w.id,w]));
export const ROUTINES=[
  {id:"candy",name:"お菓子をあげる",after:"お菓子を渡したあと"},
  {id:"flower",name:"花をあげる",after:"花を渡したあと"},
  {id:"hit",name:"たまに叩く",after:"叩いたあと"},
  {id:"roll",name:"たまに暴れ出す",after:"暴れたあと"},
  {id:"shout",name:"たまに奇声をあげる",needVoice:true,after:"奇声として"},
  {id:"flee",name:"逃げ出す（鬼ごっこ）",after:"つかまったとき"},
  {id:"gesture",name:"遊んだあと",after:"遊んだあとの手のあいさつのあと",opts:[["five","ハイタッチ"],["shake","握手"],["hit","叩く"],["salute","敬礼"]]},
  {id:"hitOther",name:"あいつを叩く",target:true,after:"叩いたあと"},
];

/* ================= 乱数 ================= */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ================= 地形 ================= */
const R0=rng(7);
export const FORESTS=(()=>{
  const centers=[[230,230,170],[1080,170,120],[1800,170,110],[2200,260,170],[210,1500,170],[640,1520,120],[1250,1560,110],[2210,1470,180]];
  return centers.map(([x,y,r])=>{x+=OX;y+=OY;const cs=[];const n=6+Math.floor(r/25);for(let i=0;i<n;i++){const a=R0()*7,d=R0()*r*.6;cs.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d*.8,r:r*(.35+R0()*.3)})}return{x,y,r,cs}});
})();
export const POND={...P(440,560),rx:120,ry:72};
export const SEA_X=3380; // これより東は海
// 岩山のこぶ（北）・ビル（西）・遺跡の石（南）
export const ROCKS=(()=>{const R=rng(31),o=[];for(let i=0;i<26;i++){const x=900+R()*2000,y=200+R()*480;if(Math.hypot(x-1900,y-470)<260)continue;o.push({x,y,r:30+R()*40})}return o})();
export const BLDG=[[180,780,200,150],[180,1460,180,260],[180,1800,240,300],[520,1500,220,140],[600,1800,200,300],[600,800,200,200]].map(([x,y,w,h])=>({x,y,w,h}));
export const RUINS=(()=>{const R=rng(41),o=[];for(let i=0;i<22;i++){const x=900+R()*2000,y=2200+R()*500;if(Math.hypot(x-1450,y-2460)<220||Math.hypot(x-2420,y-2450)<240)continue;o.push({x,y,w:30+R()*40,h:20+R()*30})}return o})();
const PLACE_PTS=()=>[...Object.values(PLACES),HOME,BOARD,POND];
export const TREES=(()=>{const out=[],R=rng(11),B=ZONES.base;
  for(let i=0;i<700&&out.length<36;i++){const x=B.x0+40+R()*(B.x1-B.x0-80),y=B.y0+40+R()*(B.y1-B.y0-80);
    if(PLACE_PTS().some(s=>Math.hypot(s.x-x,s.y-y)<(s.w?Math.max(s.w,s.h)*.75+40:190)))continue;
    if(FORESTS.some(f=>Math.hypot(f.x-x,f.y-y)<f.r+60))continue;if(out.some(t=>Math.hypot(t.x-x,t.y-y)<110))continue;
    if(trailDist(x,y)<50)continue;
    if(Math.min(x-B.x0,B.x1-x,y-B.y0,B.y1-y)<90)continue;
    out.push({x,y,r:24+R()*14})}return out})();
function segD(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((x-a.x)*dx+(y-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}
function door(id){const p=PLACES[id];return p.kind==="room"?{x:p.x,y:p.y+p.h/2+20}:{x:p.x,y:p.y}}
function trailDist(x,y){let d=1e9;for(const id in PLACES)if(!PLACES[id].zone)d=Math.min(d,segD(x,y,HOME,door(id)));return d}
const WALL=14,DOOR=70;
export function roomWalls(id){const p=PLACES[id],x0=p.x-p.w/2,y0=p.y-p.h/2,x1=p.x+p.w/2,y1=p.y+p.h/2;
  return[[x0-WALL,y0-WALL,p.w+WALL*2,WALL],[x0-WALL,y0,WALL,p.h+WALL],[x1,y0,WALL,p.h+WALL],[x0,y1,p.w/2-DOOR/2,WALL],[p.x+DOOR/2,y1,p.w/2-DOOR/2,WALL]]}

/* ================= ぶつかり（8pxの表）：開いたエリアだけ歩ける ================= */
const CELL=8,GW=Math.ceil(WW/CELL),GH=Math.ceil(WH/CELL);let GRID=null,OPEN=["base"];
export function setOpen(list){OPEN=list.slice();GRID=null}
function buildGrid(){
  const c=document.createElement("canvas");c.width=GW;c.height=GH;const g=c.getContext("2d");g.scale(1/CELL,1/CELL);
  g.fillStyle="#000";g.fillRect(0,0,WW,WH);g.fillStyle="#fff";for(const k of OPEN){const z=ZONES[k];g.fillRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0)}
  g.fillStyle="#000";
  for(const f of FORESTS)for(const q of f.cs){g.beginPath();g.arc(q.x,q.y,q.r*.85,0,7);g.fill()}
  for(const t of TREES){g.beginPath();g.arc(t.x,t.y,t.r*.45,0,7);g.fill()}
  for(const r of ROCKS){g.beginPath();g.arc(r.x,r.y,r.r*.8,0,7);g.fill()}
  for(const b of BLDG)g.fillRect(b.x,b.y,b.w,b.h);
  for(const r of RUINS)g.fillRect(r.x-r.w/2,r.y-r.h/2,r.w,r.h);
  g.fillRect(SEA_X,0,WW,WH);
  g.beginPath();g.ellipse(POND.x,POND.y,POND.rx,POND.ry,0,0,7);g.fill();
  g.fillRect(HOME.x-56,HOME.y-80,112,64);g.fillRect(BOARD.x-30,BOARD.y-12,60,10);
  for(const id in PLACES)if(PLACES[id].kind==="room")for(const r of roomWalls(id))g.fillRect(...r);
  g.fillRect(PLACES.garage.x-40,PLACES.garage.y-22,80,40);
  // 岩壁（クライミング）
  g.fillRect(PLACES.climb.x-150,PLACES.climb.y-150,300,190);
  const d=g.getImageData(0,0,GW,GH).data;GRID=new Uint8Array(GW*GH);for(let i=0;i<GW*GH;i++)GRID[i]=d[i*4]<128?1:0;
}
const cellAt=(x,y)=>{const i=Math.floor(x/CELL),j=Math.floor(y/CELL);if(i<0||j<0||i>=GW||j>=GH)return 1;return GRID[j*GW+i]};
export function blocked(x,y,r=10){if(!GRID)buildGrid();return cellAt(x,y)||cellAt(x-r,y)||cellAt(x+r,y)||cellAt(x,y-r*.5)||cellAt(x,y+r*.5)}

/* ================= 雲の幕（開いていない所を おおう） ================= */
export function buildFog(open){
  const S=.5,c=document.createElement("canvas");c.width=WW*S;c.height=WH*S;const g=c.getContext("2d");g.scale(S,S);
  g.fillStyle="#fdfdfb";g.fillRect(0,0,WW,WH);g.globalCompositeOperation="destination-out";const R=rng(99);
  const isOpen=k=>open.includes(k);
  for(const k of open){const z=ZONES[k];const adj={l:false,r:false,t:false,b:false};
    for(const o of open){if(o===k)continue;const q=ZONES[o];if(q.x1===z.x0&&q.y0<z.y1&&q.y1>z.y0)adj.l=true;if(q.x0===z.x1&&q.y0<z.y1&&q.y1>z.y0)adj.r=true;if(q.y1===z.y0&&q.x0<z.x1&&q.x1>z.x0)adj.t=true;if(q.y0===z.y1&&q.x0<z.x1&&q.x1>z.x0)adj.b=true}
    const ins=70,x0=z.x0+(adj.l?-120:ins),x1=z.x1-(adj.r?-120:ins),y0=z.y0+(adj.t?-120:ins),y1=z.y1-(adj.b?-120:ins);
    g.fillRect(x0,y0,x1-x0,y1-y0);
    const puff=(x,y)=>{g.beginPath();g.arc(x,y,60+R()*50,0,7);g.fill()};
    for(let x=x0;x<=x1;x+=70){if(!adj.t)puff(x,y0+R()*20);if(!adj.b)puff(x,y1-R()*20)}
    for(let y=y0;y<=y1;y+=70){if(!adj.l)puff(x0+R()*20,y);if(!adj.r)puff(x1-R()*20,y)}
  }
  g.globalCompositeOperation="source-over";
  // 影（雲のふちを すこし青く）
  const sh=document.createElement("canvas");sh.width=c.width;sh.height=c.height;const s=sh.getContext("2d");s.drawImage(c,0,0);s.globalCompositeOperation="source-in";s.fillStyle="rgba(110,160,210,.35)";s.fillRect(0,0,sh.width,sh.height);
  const out=document.createElement("canvas");out.width=c.width;out.height=c.height;const o=out.getContext("2d");o.drawImage(sh,6,8);o.drawImage(c,0,0);
  return out;
}

/* ================= 絵（一度だけ描く） ================= */
export function paintWorld(){
  const cv=document.createElement("canvas");cv.width=WW;cv.height=WH;const g=cv.getContext("2d");const R=rng(2026);
  const bg=g.createLinearGradient(0,0,WW,WH);bg.addColorStop(0,"#94d651");bg.addColorStop(.5,"#86cc48");bg.addColorStop(1,"#7cc443");g.fillStyle=bg;g.fillRect(0,0,WW,WH);
  // エリアの地面
  {const z=ZONES.north;const gr=g.createLinearGradient(0,z.y0-150,0,z.y1);gr.addColorStop(0,"#b9a98a");gr.addColorStop(.8,"#a6b77a");gr.addColorStop(1,"rgba(150,200,100,0)");g.fillStyle=gr;g.fillRect(z.x0-150,0,z.x1-z.x0+300,z.y1)}
  {const z=ZONES.west;g.fillStyle="#c9c6bd";g.fillRect(0,z.y0-40,z.x1+30,z.y1-z.y0+80);g.strokeStyle="#b8b4aa";g.lineWidth=3;for(let x=0;x<z.x1;x+=60){g.beginPath();g.moveTo(x,z.y0);g.lineTo(x,z.y1);g.stroke()}for(let y=z.y0;y<z.y1;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(z.x1,y);g.stroke()}}
  {const z=ZONES.south;const gr=g.createLinearGradient(0,z.y0-60,0,WH);gr.addColorStop(0,"rgba(200,190,120,0)");gr.addColorStop(.25,"#c7c07d");gr.addColorStop(1,"#bba86d");g.fillStyle=gr;g.fillRect(z.x0-150,z.y0-60,z.x1-z.x0+300,WH)}
  // 日の当たる 斜めの帯
  g.save();g.translate(WW/2,WH/2);g.rotate(-.55);for(let i=-20;i<20;i++){g.fillStyle=i%2?"rgba(220,250,150,.10)":"rgba(60,140,40,.07)";g.fillRect(-3000,i*120+Math.sin(i)*20,6000,60+R()*50)}g.restore();
  for(let i=0;i<300;i++){const x=R()*WW,y=R()*WH,r=60+R()*160;const gr=g.createRadialGradient(x,y,0,x,y,r);const c=R()<.5?"rgba(200,240,120,.18)":"rgba(70,150,50,.14)";gr.addColorStop(0,c);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  // 小道
  g.lineCap="round";g.lineJoin="round";
  for(const id in PLACES){if(PLACES[id].zone)continue;const a=HOME,b=door(id);for(const[w,al]of[[46,.10],[30,.14],[16,.16]]){g.strokeStyle=`rgba(250,245,200,${al})`;g.lineWidth=w;g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo((a.x+b.x)/2+40,(a.y+b.y)/2-30,b.x,b.y);g.stroke()}}
  // 筆あと（大きめ）
  const cols=[["#a7de63",.24],["#8ccf4e",.22],["#79c044",.18],["#c4ec80",.12],["#64b23a",.12],["#d8f59a",.06],["#56a333",.06]];
  const N=95000;g.lineWidth=3.4;
  for(const[c,p]of cols){g.strokeStyle=c;g.beginPath();const n=N*p;
    for(let i=0;i<n;i++){const x=R()*WW,y=R()*WH;if(x<ZONES.west.x1-20&&y>ZONES.west.y0-20&&y<ZONES.west.y1+20)continue;if(x>SEA_X-40)continue;
      const a=-.62+Math.sin(x*.0035+y*.002)*.35+Math.sin(y*.011)*.12+(R()-.5)*.5,l=10+R()*12;
      const dx=Math.cos(a)*l,dy=Math.sin(a)*l;g.moveTo(x,y);g.quadraticCurveTo(x+dx*.5+dy*.15,y+dy*.5-dx*.15,x+dx,y+dy)}g.stroke()}
  // 花（大きめ）
  for(const[c,n,r]of[["#ffffff",4200,2.8],["#fff27a",2300,2.6],["#ffe0ef",700,2.8]]){g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const x=R()*WW,y=R()*WH;if(x<ZONES.west.x1&&y>ZONES.west.y0&&y<ZONES.west.y1)continue;if(x>SEA_X)continue;g.moveTo(x+r,y);g.arc(x,y,r*(.6+R()*.6),0,7)}g.fill()}
  // ときどき 大きな花
  for(let i=0;i<260;i++){const x=ZONES.base.x0+R()*(ZONES.base.x1-ZONES.base.x0),y=ZONES.base.y0+R()*(ZONES.base.y1-ZONES.base.y0);const col=["#fff","#ffd1e1","#fff27a"][i%3];for(let k=0;k<5;k++){const a=k/5*7;g.fillStyle=col;g.beginPath();g.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,3.2,0,7);g.fill()}g.fillStyle="#f5a623";g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}
  // 池
  {const p=POND;g.fillStyle="rgba(40,90,40,.25)";g.beginPath();g.ellipse(p.x+8,p.y+10,p.rx+8,p.ry+8,0,0,7);g.fill();g.fillStyle="#e9f3c8";g.beginPath();g.ellipse(p.x,p.y,p.rx+10,p.ry+10,0,0,7);g.fill();
   const wg=g.createLinearGradient(p.x-p.rx,p.y-p.ry,p.x+p.rx,p.y+p.ry);wg.addColorStop(0,"#7cc6ef");wg.addColorStop(1,"#3f93d4");g.fillStyle=wg;g.beginPath();g.ellipse(p.x,p.y,p.rx,p.ry,0,0,7);g.fill();
   g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=3;for(let i=0;i<9;i++){const x=p.x-p.rx*.6+R()*p.rx*1.2,y=p.y-p.ry*.5+R()*p.ry;g.beginPath();g.moveTo(x,y);g.lineTo(x+14+R()*14,y);g.stroke()}
   g.fillStyle="#5fb64a";for(let i=0;i<4;i++){const a=R()*7;g.beginPath();g.ellipse(p.x+Math.cos(a)*p.rx*.55,p.y+Math.sin(a)*p.ry*.5,12,8,0,0,7);g.fill()}}
  // 海（東）
  {const sx=SEA_X;g.fillStyle="#f3e6c0";g.fillRect(sx-260,0,300,WH);for(let i=0;i<900;i++){g.fillStyle=R()<.5?"rgba(220,200,150,.5)":"rgba(255,255,240,.6)";g.fillRect(sx-260+R()*300,R()*WH,2,2)}
   const sg=g.createLinearGradient(sx,0,WW,0);sg.addColorStop(0,"#8fdcf2");sg.addColorStop(.25,"#4fb0e3");sg.addColorStop(1,"#2d7fc4");g.fillStyle=sg;g.beginPath();g.moveTo(sx+30,0);for(let y=0;y<=WH;y+=40)g.lineTo(sx+Math.sin(y*.02)*16,y);g.lineTo(WW,WH);g.lineTo(WW,0);g.fill();
   g.strokeStyle="rgba(255,255,255,.75)";g.lineWidth=4;for(let y=0;y<=WH;y+=40){g.beginPath();g.moveTo(sx+Math.sin(y*.02)*16,y);g.lineTo(sx+Math.sin((y+40)*.02)*16,y+40);g.stroke()}
   g.strokeStyle="rgba(255,255,255,.4)";g.lineWidth=3;for(let i=0;i<220;i++){const x=sx+40+R()*(WW-sx),y=R()*WH;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+10,y-5,x+22,y);g.stroke()}
   // パラソル
   for(const[x,y,c]of[[3200,1320,C.shu],[3180,1620,"#4fa8e0"]]){g.fillStyle="rgba(0,0,0,.15)";g.beginPath();g.ellipse(x+10,y+10,40,18,0,0,7);g.fill();g.fillStyle=c;g.beginPath();g.arc(x,y,36,0,7);g.fill();g.fillStyle="#fff";for(let k=0;k<4;k++){g.beginPath();g.moveTo(x,y);g.arc(x,y,36,k*Math.PI/2,k*Math.PI/2+.5);g.fill()}}}
  // 柵
  fence(g,[1620+OX,1560+OY],[2290+OX,1250+OY]);fence(g,[120+OX,960+OY],[560+OX,800+OY]);
  // 北：岩山
  for(const r of ROCKS)rock(g,r.x,r.y,r.r,R);
  {const p=PLACES.climb;g.fillStyle="rgba(60,40,20,.25)";g.beginPath();g.roundRect(p.x-150+12,p.y-170+14,300,210,30);g.fill();
   const wg=g.createLinearGradient(0,p.y-170,0,p.y+40);wg.addColorStop(0,"#8d8173");wg.addColorStop(1,"#b3a58e");g.fillStyle=wg;g.beginPath();g.roundRect(p.x-150,p.y-170,300,210,30);g.fill();
   g.strokeStyle="rgba(60,40,30,.35)";g.lineWidth=3;for(let i=0;i<14;i++){g.beginPath();const x=p.x-130+R()*260,y=p.y-150+R()*170;g.moveTo(x,y);g.lineTo(x+R()*40-20,y+R()*30);g.stroke()}
   const holds=["#e8452c","#f5c518","#4fa8e0","#8fd04e"];for(let i=0;i<30;i++){g.fillStyle=holds[i%4];g.beginPath();g.arc(p.x-120+R()*240,p.y-150+R()*170,4+R()*3,0,7);g.fill()}
   g.fillStyle="#fff";g.fillRect(p.x+80,p.y-200,3,40);g.fillStyle=C.shu;g.beginPath();g.moveTo(p.x+83,p.y-200);g.lineTo(p.x+110,p.y-190);g.lineTo(p.x+83,p.y-180);g.fill()}
  // 西：都会
  for(const b of BLDG)building(g,b,R);
  {g.strokeStyle="rgba(255,255,255,.85)";g.lineWidth=6;g.setLineDash([22,16]);g.beginPath();g.moveTo(80,1470);g.lineTo(850,1470);g.stroke();g.setLineDash([])}
  // 南：荒れ地と遺跡
  for(const r of RUINS){g.fillStyle="rgba(60,50,20,.22)";g.fillRect(r.x-r.w/2+6,r.y-r.h/2+8,r.w,r.h);g.fillStyle="#d8ceb0";g.fillRect(r.x-r.w/2,r.y-r.h/2,r.w,r.h);g.fillStyle="#b8ad8c";g.fillRect(r.x-r.w/2,r.y+r.h/2-6,r.w,6)}
  {const p=PLACES.rpg;g.fillStyle="rgba(90,140,60,.5)";g.beginPath();g.ellipse(p.x,p.y,170,100,0,0,7);g.fill();g.strokeStyle="#d8ceb0";g.lineWidth=10;g.setLineDash([30,20]);g.beginPath();g.ellipse(p.x,p.y,170,100,0,0,7);g.stroke();g.setLineDash([])}
  {const p=PLACES.giant;for(let i=0;i<16;i++){const x=p.x-150+(i%4)*80+R()*20,y=p.y-110+Math.floor(i/4)*60+R()*10;g.fillStyle="rgba(0,0,0,.2)";g.fillRect(x+4,y+5,24,20);g.fillStyle=["#e6dccc","#cfd8e0","#f0d7c8"][i%3];g.fillRect(x,y,24,20);g.fillStyle="#9aa7b4";g.fillRect(x+4,y+4,6,5);g.fillRect(x+14,y+4,6,5)}}
  outdoor(g);
  for(const id in PLACES)if(PLACES[id].kind==="room")room(g,id);
  house(g);board(g);
  for(const f of FORESTS){g.fillStyle="rgba(25,80,25,.28)";g.beginPath();for(const q of f.cs){g.moveTo(q.x+18+q.r,q.y+22);g.arc(q.x+18,q.y+22,q.r,0,7)}g.fill()}
  for(const f of FORESTS)canopy(g,f.cs,R);
  for(const t of TREES){g.fillStyle="rgba(25,80,25,.25)";g.beginPath();g.ellipse(t.x+10,t.y+14,t.r,t.r*.8,0,0,7);g.fill()}
  for(const t of TREES)canopy(g,[{x:t.x,y:t.y-t.r*.2,r:t.r}],R);
  return cv;
}
function rock(g,x,y,r,R){g.fillStyle="rgba(60,40,20,.25)";g.beginPath();g.ellipse(x+8,y+10,r,r*.75,0,0,7);g.fill();g.fillStyle="#a39581";g.beginPath();for(let i=0;i<9;i++){const a=i/9*7,k=r*(.8+R()*.25);g.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k*.75)}g.closePath();g.fill();g.fillStyle="#c1b49c";g.beginPath();g.ellipse(x-r*.2,y-r*.25,r*.5,r*.3,-.3,0,7);g.fill()}
function building(g,b,R){g.fillStyle="rgba(0,0,0,.22)";g.fillRect(b.x+14,b.y+16,b.w,b.h);g.fillStyle=["#e9e4da","#d7dde4","#e3d6cc"][Math.floor(R()*3)];g.fillRect(b.x,b.y,b.w,b.h);g.strokeStyle="rgba(0,0,0,.12)";g.lineWidth=3;g.strokeRect(b.x+8,b.y+8,b.w-16,b.h-16);g.fillStyle="#b9c6d2";for(let i=0;i<4;i++)g.fillRect(b.x+16+R()*(b.w-50),b.y+16+R()*(b.h-50),22,22)}

function canopy(g,cs,R){
  g.fillStyle=C.forestD;g.beginPath();for(const q of cs){g.moveTo(q.x+q.r,q.y);g.arc(q.x,q.y,q.r,0,7)}g.fill();
  g.fillStyle=C.forest;g.beginPath();for(const q of cs){g.moveTo(q.x-4+q.r*.9,q.y-5);g.arc(q.x-4,q.y-5,q.r*.9,0,7)}g.fill();
  g.save();g.beginPath();for(const q of cs){g.moveTo(q.x+q.r,q.y);g.arc(q.x,q.y,q.r,0,7)}g.clip();
  g.lineWidth=2.2;g.lineCap="round";for(const[c,n]of[[C.forestL,1],["#2a7a2f",.8]]){g.strokeStyle=c;g.beginPath();for(const q of cs){const m=q.r*q.r/40*n;for(let i=0;i<m;i++){const a=R()*7,d=R()*q.r,x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d;const an=-.6+(R()-.5)*.8;g.moveTo(x,y);g.lineTo(x+Math.cos(an)*7,y+Math.sin(an)*7)}}g.stroke()}
  g.fillStyle="rgba(255,255,255,.75)";g.beginPath();for(const q of cs){const m=q.r/3;for(let i=0;i<m;i++){const a=R()*7,d=R()*q.r*.9,x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d;g.moveTo(x+1.6,y);g.arc(x,y,1.3,0,7)}}g.fill();
  g.restore();
}
function fence(g,a,b){const n=Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/70);
  g.strokeStyle="rgba(40,70,20,.25)";g.lineWidth=4;g.beginPath();g.moveTo(a[0]+6,a[1]+8);g.lineTo(b[0]+6,b[1]+8);g.stroke();
  g.strokeStyle="#c98a3e";g.lineWidth=3;for(const o of[-4,3]){g.beginPath();g.moveTo(a[0],a[1]+o);g.lineTo(b[0],b[1]+o);g.stroke()}
  g.fillStyle="#a96c2c";for(let i=0;i<=n;i++){const t=i/n;g.beginPath();g.arc(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,4.5,0,7);g.fill()}}
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function room(g,id){
  const p=PLACES[id],x0=p.x-p.w/2,y0=p.y-p.h/2;
  // 影
  g.fillStyle="rgba(20,70,20,.25)";rr(g,x0-WALL+14,y0-WALL+16,p.w+WALL*2,p.h+WALL*2,10);g.fill();
  // 床
  g.fillStyle=p.floor;g.fillRect(x0,y0,p.w,p.h);
  g.strokeStyle=p.line;g.lineWidth=2;
  if(p.tatami){for(let i=1;i<3;i++){g.beginPath();g.moveTo(x0+i*p.w/3,y0);g.lineTo(x0+i*p.w/3,y0+p.h);g.stroke()}g.beginPath();g.moveTo(x0,y0+p.h/2);g.lineTo(x0+p.w,y0+p.h/2);g.stroke()}
  else for(let yy=y0+18;yy<y0+p.h;yy+=18){g.beginPath();g.moveTo(x0,yy);g.lineTo(x0+p.w,yy);g.stroke()}
  // 部屋ごとの しつらえ
  if(id==="cheer"){g.fillStyle="#fff";rr(g,p.x-70,p.y-60,140,70,30);g.fill();g.fillStyle="rgba(232,69,44,.25)";for(let i=0;i<7;i++){g.beginPath();g.arc(x0+20+i*40,y0+12,7,0,Math.PI);g.fill()}}
  if(id==="bar"){g.fillStyle=C.woodD;g.fillRect(x0+10,y0+8,p.w-20,22);g.fillStyle="#7a4f2a";for(let i=0;i<8;i++){g.fillRect(x0+24+i*36,y0+2,10,16)}}
  if(id==="darts"){g.fillStyle="rgba(255,255,255,.75)";g.fillRect(p.x-80,p.y+38,160,3)}
  // 壁
  for(const r of roomWalls(id)){g.fillStyle=C.wallS;g.fillRect(r[0],r[1]+4,r[2],r[3]);g.fillStyle=C.wall;g.fillRect(r[0],r[1],r[2],r[3]-3)}
  g.strokeStyle="rgba(0,0,0,.18)";g.lineWidth=1.5;g.strokeRect(x0-WALL,y0-WALL,p.w+WALL*2,p.h+WALL*2);
  // 入口の マット
  g.fillStyle="rgba(232,69,44,.55)";rr(g,p.x-26,y0+p.h+18,52,14,6);g.fill();
}
function outdoor(g){
  {const p=PLACES.golf;g.fillStyle="rgba(40,110,30,.25)";g.beginPath();g.ellipse(p.x+8,p.y+10,150,90,-.2,0,7);g.fill();g.fillStyle="#b2ea78";g.beginPath();g.ellipse(p.x,p.y,150,90,-.2,0,7);g.fill();
   g.strokeStyle="rgba(255,255,255,.35)";g.lineWidth=12;for(let i=-3;i<4;i++){g.beginPath();g.ellipse(p.x,p.y,150,90,-.2,0,7);g.save();g.clip();g.beginPath();g.moveTo(p.x-200,p.y+i*30);g.lineTo(p.x+200,p.y+i*30-60);g.stroke();g.restore()}
   g.fillStyle="#f3e2b0";g.beginPath();g.ellipse(p.x+60,p.y+60,40,18,.3,0,7);g.fill();
   g.fillStyle=C.ink;g.beginPath();g.ellipse(p.x+80,p.y-12,7,4,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(p.x+80,p.y-12);g.lineTo(p.x+80,p.y-70);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(p.x+80,p.y-70);g.lineTo(p.x+108,p.y-60);g.lineTo(p.x+80,p.y-50);g.fill()}
  {const p=PLACES.battle;g.fillStyle="rgba(120,90,40,.25)";g.beginPath();g.ellipse(p.x,p.y+6,170,104,0,0,7);g.fill();g.fillStyle="#d9c48d";g.beginPath();g.ellipse(p.x,p.y,165,100,0,0,7);g.fill();
   g.fillStyle="#c2ab73";for(let i=0;i<20;i++){const a=i/20*7;g.beginPath();g.arc(p.x+Math.cos(a)*120*Math.random(),p.y+Math.sin(a)*70*Math.random(),6,0,7);g.fill()}
   for(let i=0;i<7;i++){const a=i/7*Math.PI*2+.3,bx=p.x+Math.cos(a)*150,by=p.y+Math.sin(a)*90;g.fillStyle="#b39a62";rr(g,bx-18,by-8,36,18,8);g.fill();g.fillStyle="#cdb47a";rr(g,bx-16,by-10,32,13,7);g.fill()}}
  {const p=PLACES.garage;g.fillStyle="rgba(0,0,0,.12)";rr(g,p.x-76,p.y-48,160,104,14);g.fill();g.fillStyle="#e6e0d0";rr(g,p.x-80,p.y-54,160,104,14);g.fill();
   g.strokeStyle="#fff";g.lineWidth=4;g.setLineDash([14,12]);g.beginPath();g.moveTo(p.x+80,p.y);g.lineTo(ZONES.base.x1+80,p.y-60);g.stroke();g.setLineDash([]);
   g.strokeStyle="rgba(230,224,208,.9)";g.lineWidth=40;g.beginPath();g.moveTo(p.x+70,p.y);g.lineTo(ZONES.base.x1+140,p.y-70);g.stroke();
   g.strokeStyle="#fff";g.lineWidth=3;g.setLineDash([14,14]);g.beginPath();g.moveTo(p.x+80,p.y);g.lineTo(ZONES.base.x1+140,p.y-70);g.stroke();g.setLineDash([])}
}
function house(g){const{x,y}=HOME;g.fillStyle="rgba(20,70,20,.25)";rr(g,x-50,y-70,120,70,6);g.fill();
  g.fillStyle="#fff";rr(g,x-56,y-88,112,72,8);g.fill();g.fillStyle=C.shu;g.beginPath();g.moveTo(x-66,y-84);g.lineTo(x,y-130);g.lineTo(x+66,y-84);g.closePath();g.fill();
  g.fillStyle=C.wood;rr(g,x-12,y-50,24,34,5);g.fill();g.fillStyle="#bfe3f5";rr(g,x-44,y-70,20,18,3);g.fill();rr(g,x+24,y-70,20,18,3);g.fill()}
function board(g){const{x,y}=BOARD;g.fillStyle="rgba(20,70,20,.25)";g.fillRect(x-28,y-4,64,10);g.fillStyle=C.woodD;g.fillRect(x-26,y-30,5,30);g.fillRect(x+21,y-30,5,30);g.fillStyle="#d8a96a";rr(g,x-34,y-66,68,42,4);g.fill();g.strokeStyle=C.woodD;g.lineWidth=4;g.stroke()}

/* ================= キャラ（大きな目・小さなからだ） ================= */
const BODY={pear:[15,24],bean:[12,28],tall:[9,36],round:[17,19],drop:[14,26],wide:[22,16],tiny:[9,14]};
const EYES=["pair","stack","one","three","far","pair","stack"];
export const PLAYER_LOOK={fill:"r",body:"pear",eyes:"pair",e:1.15,e2:.85,tilt:0,leg:6,s:1};
export function randomLook(){const R=Math.random;const b=Object.keys(BODY);return{fill:R()<.55?"w":"b",body:b[Math.floor(R()*b.length)],eyes:EYES[Math.floor(R()*EYES.length)],e:.9+R()*.5,e2:.65+R()*.35,tilt:(R()-.5)*.35,leg:4+Math.floor(R()*6),s:.92+R()*.2}}
const FILL={w:"#fbfbf8",b:"#26262a",r:C.shu};
function geo(L){
  const[w,h]=BODY[L.body]||BODY.pear,leg=L.leg||6,top=-leg-h,R=9*(L.e||1);let eyes;
  switch(L.eyes){
    case"stack":eyes=[[-R*.25,top-R*.15,R],[R*.85,top+R*1.25,R*(L.e2||.8)]];break;
    case"one":eyes=[[0,top-R*.1,R*1.3]];break;
    case"three":eyes=[[-R*.85,top+R*.05,R*.68],[R*.85,top+R*.1,R*.62],[0,top-R*.85,R*.6]];break;
    case"far":eyes=[[-w*.85,top+R*.35,R*.8],[w*.85,top+R*.3,R*.8*(L.e2||.9)]];break;
    default:eyes=[[-R*.72,top+R*.15,R],[R*.82,top+R*.32,R*(L.e2||.8)]];
  }
  return{w,h,leg,top,eyes};
}
function bodyPath(L,G){const{w,h,leg}=G,b=-leg,p=new Path2D();
  switch(L.body){
    case"pear":p.moveTo(0,b-h);p.bezierCurveTo(w*.55,b-h,w*.45,b-h*.55,w,b-h*.22);p.bezierCurveTo(w*1.1,b+2,-w*1.1,b+2,-w,b-h*.22);p.bezierCurveTo(-w*.45,b-h*.55,-w*.55,b-h,0,b-h);break;
    case"bean":p.roundRect(-w,b-h,w*2,h,w);break;
    case"tall":p.roundRect(-w,b-h,w*2,h,[w,w,5,5]);break;
    case"round":p.ellipse(0,b-h/2,w,h/2,0,0,7);break;
    case"drop":p.moveTo(0,b-h);p.quadraticCurveTo(w*1.1,b-h*.4,w*.9,b-h*.25);p.arc(0,b-h*.3,w*.9,0,Math.PI);p.quadraticCurveTo(-w*1.1,b-h*.4,0,b-h);break;
    case"wide":p.roundRect(-w,b-h,w*2,h,h*.5);break;
    default:p.ellipse(0,b-h/2,w,h/2,0,0,7);
  }return p}
const SPR=new Map(),S=3,SW=100,SH=110,SOX=50,SOY=96;
function sprite(L){
  const key=JSON.stringify(L);let sp=SPR.get(key);if(sp)return sp;
  const G=geo(L),cv=document.createElement("canvas");cv.width=SW*S;cv.height=SH*S;const g=cv.getContext("2d");g.scale(S,S);g.translate(SOX,SOY);g.rotate(L.tilt||0);
  const fill=FILL[L.fill]||FILL.w,line=L.fill==="b"?"#111":C.ink;
  const bp=bodyPath(L,G);g.fillStyle=fill;g.fill(bp);sketch(g,bp,line);
  for(const[x,y,r]of G.eyes){const ep=new Path2D();ep.arc(x,y,r,0,7);g.fillStyle="#fff";g.fill(ep);sketch(g,ep,line)}
  sp={cv,G};SPR.set(key,sp);return sp;
}
function sketch(g,p,c){g.strokeStyle=c;g.lineWidth=2.4;g.lineJoin="round";g.stroke(p);g.save();g.translate(.7,-.5);g.globalAlpha=.55;g.lineWidth=1.1;g.stroke(p);g.restore()}
// o: walk, lx, ly, rot, squash, alpha, closed
export function drawMimeri(g,x,y,L,o={}){
  const sp=sprite(L),G=sp.G,s=(L.s||1)*(o.scale||1);
  g.save();g.translate(x,y);
  if(!o.noShadow){g.fillStyle="rgba(20,60,20,.22)";g.beginPath();g.ellipse(0,1,13*s,4.5*s,0,0,7);g.fill()}
  if(o.rot)g.rotate(o.rot);
  const sq=o.squash||0;g.scale(s*(1+sq*.18),s*(1-sq*.22));
  if(o.alpha!==undefined)g.globalAlpha=o.alpha;
  // 足
  const l=Math.sin((o.walk||0)*Math.PI)*3;g.strokeStyle=L.fill==="b"?"#111":C.ink;g.lineWidth=3.2;g.lineCap="round";
  const lx=Math.max(3,G.w*.32),ly=-G.leg-1;g.beginPath();g.moveTo(-lx,ly);g.lineTo(-lx+l,-.5);g.moveTo(lx,ly);g.lineTo(lx-l,-.5);g.stroke();
  g.drawImage(sp.cv,-SOX,-SOY,SW,SH);
  // 黒目
  g.rotate(L.tilt||0);g.fillStyle=C.ink;const px=o.lx||0,py=o.ly||0;
  for(const[ex,ey,r]of G.eyes){if(o.closed){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(ex-r*.6,ey);g.lineTo(ex+r*.6,ey);g.stroke();continue}g.beginPath();g.arc(ex+px*r*.36,ey+py*r*.3,r*.36,0,7);g.fill()}
  g.restore();
}
export function mimeriTop(L){const G=geo(L);let t=0;for(const[,y,r]of G.eyes)t=Math.min(t,y-r);return t*(L.s||1)}
export function drawHand(g,x,y,fill,r=6){g.fillStyle=FILL[fill]||fill;g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.beginPath();g.arc(x-r*.7,y-r*.5,r*.42,0,7);g.fill();g.stroke()}

/* ================= もの ================= */
export function drawCar(g,x,y,ang=0,lights=false){
  g.save();g.translate(x,y);g.rotate(ang);
  if(lights){const lg=g.createRadialGradient(56,0,4,120,0,110);lg.addColorStop(0,"rgba(255,245,190,.85)");lg.addColorStop(1,"rgba(255,245,190,0)");g.fillStyle=lg;g.beginPath();g.moveTo(34,-12);g.lineTo(220,-80);g.lineTo(220,80);g.lineTo(34,12);g.fill()}
  g.fillStyle="rgba(0,0,0,.2)";g.beginPath();g.ellipse(4,16,42,10,0,0,7);g.fill();
  g.fillStyle="#3c8fd6";g.strokeStyle=C.ink;g.lineWidth=2.2;rr(g,-40,-20,80,38,15);g.fill();g.stroke();g.fillStyle="#fff";rr(g,-20,-15,40,28,9);g.fill();g.fillStyle="#bfe3f5";rr(g,-14,-12,12,22,4);g.fill();rr(g,4,-12,12,22,4);g.fill();
  g.fillStyle=C.ink;for(const[a,b]of[[-24,-22],[24,-22],[-24,20],[24,20]]){rr(g,a-8,b-3,16,6,3);g.fill()}
  g.fillStyle="#fff59a";g.beginPath();g.arc(38,-12,3,0,7);g.arc(38,12,3,0,7);g.fill();g.restore();
}
const ICON=new Map();
export function iconSprite(id,blur=false){const k=id+(blur?"*":"");let c=ICON.get(k);if(c)return c;c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");if(blur)g.filter="blur(5px)";g.scale(2,2);drawIcon(g,id,32,32,1);ICON.set(k,c);return c}
export function blitIcon(g,id,x,y,s=1,blur=false){g.drawImage(iconSprite(id,blur),x-32*s,y-32*s,64*s,64*s)}
export function drawIcon(g,id,x,y,s=1){
  g.save();g.translate(x,y);g.scale(s,s);g.lineCap="round";g.lineJoin="round";const ink=C.ink;
  switch(id){
    case"drive_cape":g.fillStyle="#ffb36b";g.beginPath();g.arc(12,-6,14,Math.PI,0);g.fill();g.fillStyle="#4fa8e0";g.fillRect(-26,-6,52,10);drawCar(g,-4,14,0);break;
    case"drive_park":g.strokeStyle="#9aa7b4";g.lineWidth=3;g.beginPath();g.arc(14,-10,15,0,7);g.stroke();for(let i=0;i<6;i++){g.fillStyle=["#ffd1dc","#c9f0ff","#fff7a8"][i%3];const a=i/6*7;g.beginPath();g.arc(14+Math.cos(a)*15,-10+Math.sin(a)*15,3.5,0,7);g.fill()}g.save();g.scale(.8,.8);drawCar(g,-10,22,0);g.restore();break;
    case"pingpong":g.fillStyle="#2f8f6a";g.fillRect(-26,-10,52,26);g.strokeStyle="#fff";g.lineWidth=2;g.strokeRect(-25,-9,50,24);g.fillStyle=C.shu;g.beginPath();g.arc(-12,-20,9,0,7);g.fill();g.fillStyle=C.woodD;g.fillRect(-14,-14,4,12);g.fillStyle="#fff";g.beginPath();g.arc(14,-22,4,0,7);g.fill();break;
    case"darts":for(const[r,c]of[[22,ink],[16,"#fff"],[10,ink],[4,C.shu]]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()}g.strokeStyle=C.shu;g.lineWidth=3;g.beginPath();g.moveTo(4,-4);g.lineTo(22,-22);g.stroke();break;
    case"golf":g.fillStyle="#a9e38a";g.beginPath();g.ellipse(0,16,28,9,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(4,16);g.lineTo(4,-24);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(4,-24);g.lineTo(24,-17);g.lineTo(4,-10);g.fill();break;
    case"bar":for(const dx of[-12,12]){g.fillStyle="#f2b330";g.fillRect(dx-8,-12,16,24);g.fillStyle="#fff";g.fillRect(dx-9,-18,18,8)}g.strokeStyle="#f5c518";g.lineWidth=2.5;for(const a of[-2.2,-1.57,-.9]){g.beginPath();g.moveTo(Math.cos(a)*22,-14+Math.sin(a)*8);g.lineTo(Math.cos(a)*30,-14+Math.sin(a)*14);g.stroke()}break;
    case"battle":g.fillStyle=ink;g.beginPath();g.arc(-12,6,10,0,7);g.fill();g.strokeStyle=C.shu;g.lineWidth=4;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(14+Math.cos(a)*5,-8+Math.sin(a)*5);g.lineTo(14+Math.cos(a)*13,-8+Math.sin(a)*13);g.stroke()}break;
    case"kotatsu":g.fillStyle="#e98a63";g.beginPath();g.roundRect(-26,-14,52,32,8);g.fill();g.fillStyle=C.wood;g.fillRect(-20,-10,40,22);g.fillStyle="#f5a623";g.beginPath();g.arc(-4,0,6,0,7);g.arc(8,4,6,0,7);g.fill();break;
    case"cheer":for(const[dx,c]of[[-10,"#ff8fb1"],[10,"#fff27a"]]){g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const a=i/10*7;g.moveTo(dx,-4);g.lineTo(dx+Math.cos(a)*13,-4+Math.sin(a)*13)}g.strokeStyle=c;g.lineWidth=4;g.stroke()}g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.moveTo(-10,8);g.lineTo(-6,20);g.moveTo(10,8);g.lineTo(6,20);g.stroke();break;
    case"climb":g.fillStyle="#a39581";g.beginPath();g.moveTo(-26,22);g.lineTo(-8,-24);g.lineTo(10,-6);g.lineTo(26,22);g.fill();for(const[x,y,c]of[[-8,-6,C.shu],[4,6,"#f5c518"],[-14,10,"#4fa8e0"]]){g.fillStyle=c;g.beginPath();g.arc(x,y,3.5,0,7);g.fill()}g.fillStyle="#fff";g.fillRect(-9,-34,2,12);g.fillStyle=C.shu;g.beginPath();g.moveTo(-7,-34);g.lineTo(4,-30);g.lineTo(-7,-26);g.fill();break;
    case"swim":g.fillStyle="#4fb0e3";g.beginPath();g.roundRect(-26,-4,52,24,8);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(-22,4);g.quadraticCurveTo(-14,-2,-6,4);g.quadraticCurveTo(2,10,10,4);g.quadraticCurveTo(18,-2,24,4);g.stroke();g.fillStyle="#9fe0ff";for(const[x,y]of[[-10,-14],[0,-20],[10,-12]]){g.beginPath();g.arc(x,y,3.5,0,7);g.fill()}break;
    case"meeting":g.strokeStyle=ink;g.lineWidth=2;g.fillStyle="rgba(160,20,60,.85)";g.beginPath();g.moveTo(-14,-20);g.lineTo(-2,-20);g.quadraticCurveTo(-2,-6,-8,-4);g.quadraticCurveTo(-14,-6,-14,-20);g.fill();g.stroke();g.beginPath();g.moveTo(-8,-4);g.lineTo(-8,10);g.moveTo(-13,10);g.lineTo(-3,10);g.stroke();g.fillStyle=ink;g.beginPath();g.moveTo(8,-10);g.lineTo(20,-2);g.lineTo(20,20);g.lineTo(-2,20);g.lineTo(-2,-2);g.closePath();g.fill();g.fillStyle="#fff";g.beginPath();g.moveTo(5,-4);g.lineTo(9,6);g.lineTo(13,-4);g.fill();g.fillStyle=C.shu;g.fillRect(8,-2,2,10);break;
    case"rpg":g.fillStyle="#6ad1ff";g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.moveTo(-18,16);g.quadraticCurveTo(-20,-4,0,-16);g.quadraticCurveTo(20,-4,18,16);g.closePath();g.fill();g.stroke();g.fillStyle=ink;g.beginPath();g.arc(-6,2,2.6,0,7);g.arc(6,2,2.6,0,7);g.fill();g.strokeStyle="#ccc";g.lineWidth=3;g.beginPath();g.moveTo(16,-22);g.lineTo(26,-32);g.stroke();break;
    case"giant":drawMimeri(g,0,22,{fill:"w",body:"pear",eyes:"pair",e:1,leg:5,s:.95},{noShadow:true});for(const x of[-22,18]){g.fillStyle="#cfd8e0";g.fillRect(x,12,8,10)}break;
    case"coin":g.fillStyle=C.coin;g.strokeStyle="#c79a00";g.lineWidth=2.5;g.beginPath();g.arc(0,0,14,0,7);g.fill();g.stroke();g.strokeStyle="#fff3a6";g.lineWidth=2.5;g.beginPath();g.arc(0,0,8,-2.2,-.6);g.stroke();break;
    case"flee":drawMimeri(g,-6,20,{fill:"w",body:"round",eyes:"pair",e:.8,leg:4,s:.7},{noShadow:true,lx:1});g.strokeStyle=ink;g.lineWidth=2.5;for(const y of[-2,6,14]){g.beginPath();g.moveTo(-26,y);g.lineTo(-18,y);g.stroke()}g.strokeStyle=C.shu;g.beginPath();g.moveTo(14,-8);g.lineTo(26,-8);g.moveTo(20,-14);g.lineTo(26,-8);g.lineTo(20,-2);g.stroke();break;
    case"candy":g.fillStyle="#ff8fb1";g.beginPath();g.arc(0,0,8,0,7);g.fill();g.beginPath();g.moveTo(-8,0);g.lineTo(-16,-6);g.lineTo(-16,6);g.fill();g.beginPath();g.moveTo(8,0);g.lineTo(16,-6);g.lineTo(16,6);g.fill();g.fillStyle="#fff";g.fillRect(-2,-6,3,12);break;
    case"flower":g.strokeStyle="#3f9450";g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,18);g.stroke();for(let i=0;i<5;i++){const a=i/5*Math.PI*2;g.fillStyle="#fff";g.beginPath();g.arc(Math.cos(a)*7,Math.sin(a)*7-6,6,0,7);g.fill()}g.fillStyle="#f5c518";g.beginPath();g.arc(0,-6,4,0,7);g.fill();break;
    case"hit":drawHand(g,-4,4,"w",10);g.strokeStyle=C.shu;g.lineWidth=3;for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(10+Math.cos(a)*6,-8+Math.sin(a)*6);g.lineTo(10+Math.cos(a)*16,-8+Math.sin(a)*16);g.stroke()}break;
    case"roll":g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.arc(0,0,14,.3,5.6);g.stroke();g.fillStyle=ink;g.beginPath();g.moveTo(14,-6);g.lineTo(18,4);g.lineTo(8,2);g.fill();break;
    case"shout":g.fillStyle=ink;g.beginPath();g.moveTo(-14,-8);g.lineTo(0,-8);g.lineTo(12,-18);g.lineTo(12,18);g.lineTo(0,8);g.lineTo(-14,8);g.fill();g.strokeStyle=C.shu;g.lineWidth=3;g.beginPath();g.arc(12,0,12,-.7,.7);g.stroke();g.beginPath();g.arc(12,0,20,-.7,.7);g.stroke();break;
    case"gesture":drawHand(g,-9,2,"w",9);drawHand(g,9,-2,"r",9);g.strokeStyle="#f5c518";g.lineWidth=2.5;for(const a of[-2.4,-1.57,-.7]){g.beginPath();g.moveTo(Math.cos(a)*16,-4+Math.sin(a)*16);g.lineTo(Math.cos(a)*24,-4+Math.sin(a)*24);g.stroke()}break;
    case"hitOther":drawMimeri(g,-10,20,{fill:"w",body:"round",eyes:"pair",e:.8,leg:4,s:.7},{noShadow:true});g.strokeStyle=C.shu;g.lineWidth=3;for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(10+Math.cos(a)*4,-6+Math.sin(a)*4);g.lineTo(10+Math.cos(a)*14,-6+Math.sin(a)*14);g.stroke()}break;
    case"group":drawMimeri(g,-11,20,{fill:"w",body:"round",eyes:"pair",e:.7,leg:3,s:.6},{noShadow:true});drawMimeri(g,11,20,{fill:"b",body:"bean",eyes:"one",e:.7,leg:3,s:.6},{noShadow:true});break;
  }
  g.restore();
}
