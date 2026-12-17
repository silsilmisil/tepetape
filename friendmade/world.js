// Friendmade Mimeri：ワールド・場所・絵（絵本風）
export const WW=2400,WH=1700;
export const BOUND={x0:150,y0:150,x1:2250,y1:1550};
export const C={ink:"#1d1d1f",shu:"#e8452c",shuD:"#c43a22",white:"#ffffff",black:"#26262a",
  g0:"#86cf4c",g1:"#9bdb5a",g2:"#74c040",g3:"#b3e66f",g4:"#5fb035",g5:"#c9ef86",
  forest:"#3d9a3c",forestD:"#2c7f33",forestL:"#58b04a",water:"#4fa8e0",waterL:"#9fd8f5",
  path:"rgba(246,240,200,.5)",wall:"#fbf6ea",wallS:"#e2d9c3",shadow:"rgba(20,70,20,.22)",wood:"#c8925a",woodD:"#9c6b3c"};

/* ================= 場所 ================= */
// room：部屋（壁で囲む・下に入口） out：屋外
export const PLACES={
  pingpong:{kind:"room",x:760,y:620,w:300,h:210,floor:"#ecc98f",line:"#d9b276"},
  darts:{kind:"room",x:1640,y:600,w:250,h:210,floor:"#b98552",line:"#a8743f"},
  bar:{kind:"room",x:1200,y:410,w:320,h:230,floor:"#c98f55",line:"#b57c45"},
  kotatsu:{kind:"room",x:880,y:1190,w:250,h:200,floor:"#dcd28e",line:"#c4b970",tatami:true},
  cheer:{kind:"room",x:1520,y:1200,w:280,h:210,floor:"#f6d3da",line:"#ecbcc6"},
  golf:{kind:"out",x:1990,y:1150},
  battle:{kind:"out",x:440,y:1110},
  garage:{kind:"out",x:1980,y:760},
};
export const HOME={x:1200,y:880},BOARD={x:1330,y:960};
// 遊ぶときの 立ち位置（pl：プレイヤー＝黄色く光る所、m：ミメリ）
export function layout(id){
  const p=PLACES[id],x=p.x,y=p.y;
  switch(id){
    case"pingpong":return{pl:{x:x-100,y:y+8},m:[{x:x+100,y:y+8},{x:x+112,y:y-50},{x:x+112,y:y+62},{x:x+60,y:y-80},{x:x+60,y:y+86}]};
    case"darts":return{pl:{x:x-36,y:y+55},m:[{x:x+30,y:y+55},{x:x+70,y:y+70},{x:x-80,y:y+70},{x:x+100,y:y+40},{x:x-104,y:y+40}]};
    case"bar":return{pl:{x:x-92,y:y+16},m:[{x:x+92,y:y+16},{x:x,y:y-50},{x:x,y:y+76},{x:x+62,y:y-34},{x:x-62,y:y+62}]};
    case"kotatsu":return{pl:{x:x,y:y+40},m:[{x:x-56,y:y+16},{x:x+56,y:y+16},{x:x,y:y-26},{x:x-60,y:y+56},{x:x+60,y:y+56}]};
    case"cheer":return{pl:{x:x,y:y-20},m:[{x:x-80,y:y+52},{x:x+80,y:y+52},{x:x,y:y+72},{x:x-110,y:y},{x:x+110,y:y}]};
    case"golf":return{pl:{x:x-130,y:y+34},m:[{x:x-168,y:y+4},{x:x-176,y:y+56},{x:x-112,y:y-20},{x:x-206,y:y+30},{x:x-150,y:y+86}]};
    case"battle":return{pl:{x:x,y:y+6},m:[{x:x+52,y:y+20},{x:x-52,y:y+20},{x:x,y:y-40},{x:x+44,y:y-30},{x:x-44,y:y-30}]};
    case"garage":return{pl:{x:x-46,y:y+66},m:[{x:x+6,y:y+70},{x:x+50,y:y+66},{x:x+90,y:y+52},{x:x-90,y:y+52},{x:x+28,y:y+100}]};
  }
}
export function inPlace(id,x,y){const p=PLACES[id];if(p.kind==="room")return Math.abs(x-p.x)<p.w/2+4&&y>p.y-p.h/2&&y<p.y+p.h/2+34;return Math.hypot(x-p.x,y-p.y)<170}

// やりたいこと（{n}＝ワールドの持ち主）
export const WANTS=[
  {id:"drive_cape",place:"garage",name:"岬までドライブ",say:"{n}と島の外の岬までドライブに行く"},
  {id:"drive_park",place:"garage",name:"夜の遊園地へ",say:"{n}と夜の遊園地までドライブする"},
  {id:"pingpong",place:"pingpong",name:"卓球",say:"{n}と卓球で勝負する"},
  {id:"darts",place:"darts",name:"ダーツ",say:"{n}とダーツで遊ぶ"},
  {id:"golf",place:"golf",name:"ゴルフ",say:"{n}とゴルフをまわる"},
  {id:"bar",place:"bar",name:"乾杯",say:"{n}と酒場で乾杯する"},
  {id:"battle",place:"battle",name:"戦場",say:"{n}と戦場で一緒に戦う"},
  {id:"kotatsu",place:"kotatsu",name:"こたつ",say:"{n}とこたつでぬくぬくする"},
  {id:"cheer",place:"cheer",name:"応援",say:"{n}を思いきり応援する"},
];
export const WANT=Object.fromEntries(WANTS.map(w=>[w.id,w]));
export const ROUTINES=[
  {id:"candy",name:"お菓子をあげる"},
  {id:"flower",name:"花をあげる"},
  {id:"hit",name:"たまに叩く"},
  {id:"roll",name:"ゴロゴロ"},
  {id:"shout",name:"奇声",needVoice:true},
  {id:"gesture",name:"遊んだあと",opts:[["five","ハイタッチ"],["shake","握手"],["hit","叩く"],["salute","敬礼"]]},
  {id:"hitOther",name:"あいつを叩く",target:true},
];

/* ================= 乱数 ================= */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ================= 地形 ================= */
const R0=rng(7);
export const FORESTS=(()=>{
  const centers=[[230,230,170],[1080,170,120],[1800,170,110],[2200,260,170],[210,1500,170],[640,1520,120],[1250,1560,110],[2210,1470,180],[150,820,110],[2260,1000,90]];
  return centers.map(([x,y,r])=>{const cs=[];const n=6+Math.floor(r/25);for(let i=0;i<n;i++){const a=R0()*7,d=R0()*r*.6;cs.push({x:x+Math.cos(a)*d,y:y+Math.sin(a)*d*.8,r:r*(.35+R0()*.3)})}return{x,y,r,cs}});
})();
export const POND={x:440,y:560,rx:120,ry:72};
const PLACE_PTS=()=>[...Object.values(PLACES),HOME,BOARD,POND];
export const TREES=(()=>{const out=[],R=rng(11);
  for(let i=0;i<600&&out.length<34;i++){const x=BOUND.x0+40+R()*(BOUND.x1-BOUND.x0-80),y=BOUND.y0+40+R()*(BOUND.y1-BOUND.y0-80);
    if(PLACE_PTS().some(s=>Math.hypot(s.x-x,s.y-y)<(s.w?Math.max(s.w,s.h)*.75+40:190)))continue;
    if(FORESTS.some(f=>Math.hypot(f.x-x,f.y-y)<f.r+60))continue;if(out.some(t=>Math.hypot(t.x-x,t.y-y)<110))continue;
    if(trailDist(x,y)<50)continue;out.push({x,y,r:24+R()*14})}return out})();
function segD(x,y,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((x-a.x)*dx+(y-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)}
function door(id){const p=PLACES[id];return p.kind==="room"?{x:p.x,y:p.y+p.h/2+20}:{x:p.x,y:p.y}}
function trailDist(x,y){let d=1e9;for(const id in PLACES)d=Math.min(d,segD(x,y,HOME,door(id)));return d}
const WALL=14,DOOR=70;
export function roomWalls(id){const p=PLACES[id],x0=p.x-p.w/2,y0=p.y-p.h/2,x1=p.x+p.w/2,y1=p.y+p.h/2;
  return[[x0-WALL,y0-WALL,p.w+WALL*2,WALL],[x0-WALL,y0,WALL,p.h+WALL],[x1,y0,WALL,p.h+WALL],[x0,y1,p.w/2-DOOR/2,WALL],[p.x+DOOR/2,y1,p.w/2-DOOR/2,WALL]]}

/* ================= ぶつかり（8pxの表） ================= */
const CELL=8,GW=Math.ceil(WW/CELL),GH=Math.ceil(WH/CELL);let GRID=null;
function buildGrid(){
  const c=document.createElement("canvas");c.width=GW;c.height=GH;const g=c.getContext("2d");g.scale(1/CELL,1/CELL);
  g.fillStyle="#000";g.fillRect(0,0,WW,WH);g.fillStyle="#fff";g.fillRect(BOUND.x0,BOUND.y0,BOUND.x1-BOUND.x0,BOUND.y1-BOUND.y0);
  g.fillStyle="#000";
  for(const f of FORESTS)for(const q of f.cs){g.beginPath();g.arc(q.x,q.y,q.r*.85,0,7);g.fill()}
  for(const t of TREES){g.beginPath();g.arc(t.x,t.y,t.r*.45,0,7);g.fill()}
  g.beginPath();g.ellipse(POND.x,POND.y,POND.rx,POND.ry,0,0,7);g.fill();
  g.fillRect(HOME.x-56,HOME.y-80,112,64);g.fillRect(BOARD.x-30,BOARD.y-12,60,10);
  for(const id in PLACES)if(PLACES[id].kind==="room")for(const r of roomWalls(id))g.fillRect(...r);
  // 車
  g.fillRect(PLACES.garage.x-40,PLACES.garage.y-22,80,40);
  const d=g.getImageData(0,0,GW,GH).data;GRID=new Uint8Array(GW*GH);for(let i=0;i<GW*GH;i++)GRID[i]=d[i*4]<128?1:0;
}
const cellAt=(x,y)=>{const i=Math.floor(x/CELL),j=Math.floor(y/CELL);if(i<0||j<0||i>=GW||j>=GH)return 1;return GRID[j*GW+i]};
export function blocked(x,y,r=10){if(!GRID)buildGrid();return cellAt(x,y)||cellAt(x-r,y)||cellAt(x+r,y)||cellAt(x,y-r*.5)||cellAt(x,y+r*.5)}

/* ================= 草原の絵（一度だけ描く） ================= */
export function paintWorld(){
  if(!GRID)buildGrid();
  const cv=document.createElement("canvas");cv.width=WW;cv.height=WH;const g=cv.getContext("2d");const R=rng(2026);
  // 下地
  const bg=g.createLinearGradient(0,0,WW,WH);bg.addColorStop(0,"#94d651");bg.addColorStop(.5,"#86cc48");bg.addColorStop(1,"#7cc443");g.fillStyle=bg;g.fillRect(0,0,WW,WH);
  // 日の当たる 斜めの帯
  g.save();g.translate(WW/2,WH/2);g.rotate(-.55);for(let i=-14;i<14;i++){g.fillStyle=i%2?"rgba(220,250,150,.10)":"rgba(60,140,40,.07)";g.fillRect(-2000,i*120+Math.sin(i)*20,4000,60+R()*50)}g.restore();
  // ぼかしの色むら
  for(let i=0;i<160;i++){const x=R()*WW,y=R()*WH,r=60+R()*160;const gr=g.createRadialGradient(x,y,0,x,y,r);const c=R()<.5?"rgba(200,240,120,.18)":"rgba(70,150,50,.14)";gr.addColorStop(0,c);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  // 踏まれた小道
  g.lineCap="round";g.lineJoin="round";
  for(const id in PLACES){const a=HOME,b=door(id);for(const[w,al]of[[46,.10],[30,.14],[16,.16]]){g.strokeStyle=`rgba(250,245,200,${al})`;g.lineWidth=w;g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo((a.x+b.x)/2+40,(a.y+b.y)/2-30,b.x,b.y);g.stroke()}}
  // 筆あと（色ごとに まとめて 描く）
  const cols=[["#a7de63",.24],["#8ccf4e",.22],["#79c044",.18],["#c4ec80",.12],["#64b23a",.12],["#d8f59a",.06],["#56a333",.06]];
  const N=62000;g.lineWidth=2.3;
  for(const[c,p]of cols){g.strokeStyle=c;g.beginPath();const n=N*p;
    for(let i=0;i<n;i++){const x=R()*WW,y=R()*WH;const a=-.62+Math.sin(x*.0035+y*.002)*.35+Math.sin(y*.011)*.12+(R()-.5)*.5,l=6+R()*8;
      const dx=Math.cos(a)*l,dy=Math.sin(a)*l;g.moveTo(x,y);g.quadraticCurveTo(x+dx*.5+dy*.15,y+dy*.5-dx*.15,x+dx,y+dy)}g.stroke()}
  // 小さな花
  for(const[c,n,r]of[["#ffffff",3200,1.7],["#fff27a",1800,1.6],["#ffe0ef",500,1.8]]){g.fillStyle=c;g.beginPath();for(let i=0;i<n;i++){const x=R()*WW,y=R()*WH;g.moveTo(x+r,y);g.arc(x,y,r*(.6+R()*.6),0,7)}g.fill()}
  // 池
  {const p=POND;g.fillStyle="rgba(40,90,40,.25)";g.beginPath();g.ellipse(p.x+8,p.y+10,p.rx+8,p.ry+8,0,0,7);g.fill();
   g.fillStyle="#e9f3c8";g.beginPath();g.ellipse(p.x,p.y,p.rx+10,p.ry+10,0,0,7);g.fill();
   const wg=g.createLinearGradient(p.x-p.rx,p.y-p.ry,p.x+p.rx,p.y+p.ry);wg.addColorStop(0,"#7cc6ef");wg.addColorStop(1,"#3f93d4");g.fillStyle=wg;g.beginPath();g.ellipse(p.x,p.y,p.rx,p.ry,0,0,7);g.fill();
   g.strokeStyle="rgba(255,255,255,.7)";g.lineWidth=3;for(let i=0;i<9;i++){const x=p.x-p.rx*.6+R()*p.rx*1.2,y=p.y-p.ry*.5+R()*p.ry;g.beginPath();g.moveTo(x,y);g.lineTo(x+14+R()*14,y);g.stroke()}
   g.fillStyle="#5fb64a";for(let i=0;i<4;i++){const a=R()*7;g.beginPath();g.ellipse(p.x+Math.cos(a)*p.rx*.55,p.y+Math.sin(a)*p.ry*.5,12,8,0,0,7);g.fill()}}
  // 柵（参考画像の 斜めの柵）
  fence(g,[1620,1560],[2290,1250]);fence(g,[120,960],[560,800]);
  // 外で遊ぶ所
  outdoor(g);
  // 部屋
  for(const id in PLACES)if(PLACES[id].kind==="room")room(g,id);
  // 家・掲示板
  house(g);board(g);
  // 森（影 → こずえ）
  for(const f of FORESTS){g.fillStyle="rgba(25,80,25,.28)";g.beginPath();for(const q of f.cs){g.moveTo(q.x+18+q.r,q.y+22);g.arc(q.x+18,q.y+22,q.r,0,7)}g.fill()}
  for(const f of FORESTS)canopy(g,f.cs,R);
  for(const t of TREES){g.fillStyle="rgba(25,80,25,.25)";g.beginPath();g.ellipse(t.x+10,t.y+14,t.r,t.r*.8,0,0,7);g.fill()}
  for(const t of TREES)canopy(g,[{x:t.x,y:t.y-t.r*.2,r:t.r}],R);
  // 雲のふち（外側）
  cloudFrame(g,R);
  return cv;
}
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
   g.strokeStyle="#fff";g.lineWidth=4;g.setLineDash([14,12]);g.beginPath();g.moveTo(p.x+80,p.y);g.lineTo(BOUND.x1+80,p.y-60);g.stroke();g.setLineDash([]);
   g.strokeStyle="rgba(230,224,208,.9)";g.lineWidth=40;g.beginPath();g.moveTo(p.x+70,p.y);g.lineTo(BOUND.x1+140,p.y-70);g.stroke();
   g.strokeStyle="#fff";g.lineWidth=3;g.setLineDash([14,14]);g.beginPath();g.moveTo(p.x+80,p.y);g.lineTo(BOUND.x1+140,p.y-70);g.stroke();g.setLineDash([])}
}
function house(g){const{x,y}=HOME;g.fillStyle="rgba(20,70,20,.25)";rr(g,x-50,y-70,120,70,6);g.fill();
  g.fillStyle="#fff";rr(g,x-56,y-88,112,72,8);g.fill();g.fillStyle=C.shu;g.beginPath();g.moveTo(x-66,y-84);g.lineTo(x,y-130);g.lineTo(x+66,y-84);g.closePath();g.fill();
  g.fillStyle=C.wood;rr(g,x-12,y-50,24,34,5);g.fill();g.fillStyle="#bfe3f5";rr(g,x-44,y-70,20,18,3);g.fill();rr(g,x+24,y-70,20,18,3);g.fill()}
function board(g){const{x,y}=BOARD;g.fillStyle="rgba(20,70,20,.25)";g.fillRect(x-28,y-4,64,10);g.fillStyle=C.woodD;g.fillRect(x-26,y-30,5,30);g.fillRect(x+21,y-30,5,30);g.fillStyle="#d8a96a";rr(g,x-34,y-66,68,42,4);g.fill();g.strokeStyle=C.woodD;g.lineWidth=4;g.stroke()}
function cloudFrame(g,R){
  const pts=[];const step=110;
  for(let x=-60;x<=WW+60;x+=step){pts.push([x,BOUND.y0-120+R()*60]);pts.push([x,BOUND.y1+120-R()*60])}
  for(let y=-60;y<=WH+60;y+=step){pts.push([BOUND.x0-120+R()*60,y]);pts.push([BOUND.x1+120-R()*60,y])}
  g.fillStyle="rgba(120,170,220,.25)";g.beginPath();for(const[x,y]of pts){const r=90+R()*60;g.moveTo(x+r+10,y+14);g.arc(x+10,y+14,r,0,7)}g.fill();
  g.fillStyle="#fdfdfb";g.beginPath();for(const[x,y]of pts){const r=90+R()*60;g.moveTo(x+r,y);g.arc(x,y,r,0,7)}g.fill();
  g.fillStyle="#fff";g.fillRect(0,0,WW,BOUND.y0-150);g.fillRect(0,BOUND.y1+150,WW,WH);g.fillRect(0,0,BOUND.x0-150,WH);g.fillRect(BOUND.x1+150,0,WW,WH);
}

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
const SPR=new Map(),S=3,SW=100,SH=110,OX=50,OY=96;
function sprite(L){
  const key=JSON.stringify(L);let sp=SPR.get(key);if(sp)return sp;
  const G=geo(L),cv=document.createElement("canvas");cv.width=SW*S;cv.height=SH*S;const g=cv.getContext("2d");g.scale(S,S);g.translate(OX,OY);g.rotate(L.tilt||0);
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
  g.drawImage(sp.cv,-OX,-OY,SW,SH);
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
    case"drive_cape":g.fillStyle="#ffb36b";g.beginPath();g.arc(12,-6,14,Math.PI,0);g.fill();g.fillStyle=C.water;g.fillRect(-26,-6,52,10);drawCar(g,-4,14,0);break;
    case"drive_park":g.strokeStyle="#9aa7b4";g.lineWidth=3;g.beginPath();g.arc(14,-10,15,0,7);g.stroke();for(let i=0;i<6;i++){g.fillStyle=["#ffd1dc","#c9f0ff","#fff7a8"][i%3];const a=i/6*7;g.beginPath();g.arc(14+Math.cos(a)*15,-10+Math.sin(a)*15,3.5,0,7);g.fill()}g.save();g.scale(.8,.8);drawCar(g,-10,22,0);g.restore();break;
    case"pingpong":g.fillStyle="#2f8f6a";g.fillRect(-26,-10,52,26);g.strokeStyle="#fff";g.lineWidth=2;g.strokeRect(-25,-9,50,24);g.fillStyle=C.shu;g.beginPath();g.arc(-12,-20,9,0,7);g.fill();g.fillStyle=C.woodD;g.fillRect(-14,-14,4,12);g.fillStyle="#fff";g.beginPath();g.arc(14,-22,4,0,7);g.fill();break;
    case"darts":for(const[r,c]of[[22,ink],[16,"#fff"],[10,ink],[4,C.shu]]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()}g.strokeStyle=C.shu;g.lineWidth=3;g.beginPath();g.moveTo(4,-4);g.lineTo(22,-22);g.stroke();break;
    case"golf":g.fillStyle="#a9e38a";g.beginPath();g.ellipse(0,16,28,9,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(4,16);g.lineTo(4,-24);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(4,-24);g.lineTo(24,-17);g.lineTo(4,-10);g.fill();break;
    case"bar":for(const dx of[-12,12]){g.fillStyle="#f2b330";g.fillRect(dx-8,-12,16,24);g.fillStyle="#fff";g.fillRect(dx-9,-18,18,8)}g.strokeStyle="#f5c518";g.lineWidth=2.5;for(const a of[-2.2,-1.57,-.9]){g.beginPath();g.moveTo(Math.cos(a)*22,-14+Math.sin(a)*8);g.lineTo(Math.cos(a)*30,-14+Math.sin(a)*14);g.stroke()}break;
    case"battle":g.fillStyle=ink;g.beginPath();g.arc(-12,6,10,0,7);g.fill();g.strokeStyle=C.shu;g.lineWidth=4;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(14+Math.cos(a)*5,-8+Math.sin(a)*5);g.lineTo(14+Math.cos(a)*13,-8+Math.sin(a)*13);g.stroke()}break;
    case"kotatsu":g.fillStyle="#e98a63";g.beginPath();g.roundRect(-26,-14,52,32,8);g.fill();g.fillStyle=C.wood;g.fillRect(-20,-10,40,22);g.fillStyle="#f5a623";g.beginPath();g.arc(-4,0,6,0,7);g.arc(8,4,6,0,7);g.fill();break;
    case"cheer":for(const[dx,c]of[[-10,"#ff8fb1"],[10,"#fff27a"]]){g.fillStyle=c;g.beginPath();for(let i=0;i<10;i++){const a=i/10*7;g.moveTo(dx,-4);g.lineTo(dx+Math.cos(a)*13,-4+Math.sin(a)*13)}g.strokeStyle=c;g.lineWidth=4;g.stroke()}g.strokeStyle=ink;g.lineWidth=3;g.beginPath();g.moveTo(-10,8);g.lineTo(-6,20);g.moveTo(10,8);g.lineTo(6,20);g.stroke();break;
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
