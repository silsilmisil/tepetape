// They make my world：ワールドの形・遊び場・絵
export const WW=2400,WH=1700;
export const C={sea1:"#2f7fc8",sea2:"#4aa3e0",shallow:"#8fd6ee",sand:"#f3e6c4",grass:"#8fd06a",grass2:"#a6dc7e",grass3:"#79c25a",
  path:"#efe6cf",road:"#d9d2c2",tree:"#4fae5a",tree2:"#6cc66a",treeS:"#3f9450",ink:"#1d1d1f",shadow:"rgba(30,60,40,.18)",
  shu:"#e8452c",shuD:"#c43a22",white:"#ffffff",wood:"#c8925a",woodD:"#9c6b3c",cork:"#d8a96a"};

export const SPOTS={
  home:{x:1200,y:860},board:{x:1330,y:930,name:"うわさ"},
  pingpong:{x:860,y:720,name:"卓球"},darts:{x:1520,y:620,name:"ダーツ"},golf:{x:1900,y:1100,name:"ゴルフ"},
  bar:{x:1200,y:470,name:"酒場"},battle:{x:620,y:1180,name:"戦場"},kotatsu:{x:1020,y:1160,name:"こたつ"},
  garage:{x:1700,y:880,name:"車"},cape:{x:2160,y:300,name:"岬"},park:{x:430,y:330,name:"遊園地"},
};
export const WANTS=[
  {id:"drive_cape",spot:"garage",dest:"cape",name:"ドライブ・岬"},
  {id:"drive_park",spot:"garage",dest:"park",name:"ドライブ・遊園地"},
  {id:"pingpong",spot:"pingpong",name:"卓球"},
  {id:"darts",spot:"darts",name:"ダーツ"},
  {id:"golf",spot:"golf",name:"ゴルフ"},
  {id:"bar",spot:"bar",name:"飲み会"},
  {id:"battle",spot:"battle",name:"戦場"},
  {id:"kotatsu",spot:"kotatsu",name:"こたつ"},
];
export const WANT=Object.fromEntries(WANTS.map(w=>[w.id,w]));
export const ROUTINES=[
  {id:"candy",name:"お菓子をあげる"},
  {id:"flower",name:"花をあげる"},
  {id:"hit",name:"たまに叩く"},
  {id:"roll",name:"ゴロゴロ"},
  {id:"shout",name:"奇声",needVoice:true},
  {id:"gesture",name:"遊んだあと",opts:[["hit","叩く"],["five","ハイタッチ"],["shake","握手"],["salute","敬礼"]]},
  {id:"hitOther",name:"あいつを叩く",target:true},
];

// ---------- 島のかたち ----------
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(20261218);
function islandPts(){
  const pts=[],cx=1200,cy=880,n=90;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;let r=700+Math.sin(a*3)*40+Math.sin(a*7+1)*25;
    let rx=r*1.45,ry=r*.95;
    let x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;pts.push([x,y])}
  return pts;
}
export const islandParts=(()=>{
  const p=new Path2D();const pts=islandPts();p.moveTo(...pts[0]);
  for(let i=1;i<=pts.length;i++){const a=pts[i%pts.length],b=pts[(i+1)%pts.length];p.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2)}
  // 岬と遊園地の 半島
  const q1=new Path2D();q1.moveTo(1820,640);q1.bezierCurveTo(1960,380,2100,170,2260,200);q1.bezierCurveTo(2360,260,2290,420,2000,700);q1.closePath();
  const q2=new Path2D();q2.moveTo(760,560);q2.bezierCurveTo(560,420,330,170,230,260);q2.bezierCurveTo(150,380,380,520,620,700);q2.closePath();
  return[p,q1,q2];
})();
export const island=(()=>{const p=new Path2D();for(const q of islandParts)p.addPath(q);return p})();
const hitCtx=document.createElement("canvas").getContext("2d");
export function onLand(x,y){return islandParts.some(q=>hitCtx.isPointInPath(q,x,y))}

// 道（ドライブ用）
export const ROADS={
  cape:[[1700,880],[1780,760],[1900,600],[2010,470],[2070,410]],
  park:[[1700,880],[1500,780],[1200,640],[900,560],[650,470],[480,370],[440,340]],
};
// 小道
const PATHS=[[[1200,860],[880,730]],[[1200,860],[1520,640]],[[1200,860],[1200,480]],[[1200,860],[1700,880]],[[1200,860],[1880,1090]],[[1200,860],[640,1170]],[[1200,860],[1020,1150]],[[1200,860],[1330,930]]];

// 木（ぶつかる）
export const TREES=(()=>{const out=[];const avoid=[...Object.values(SPOTS)];
  for(let i=0;i<220&&out.length<75;i++){const x=300+R()*1800,y=250+R()*1250;if(!onLand(x,y))continue;
    if(avoid.some(s=>Math.hypot(s.x-x,s.y-y)<170))continue;if(out.some(t=>Math.hypot(t.x-x,t.y-y)<70))continue;
    let nearRoad=false;for(const k in ROADS){const r=ROADS[k];for(let j=0;j<r.length-1;j++){if(segDist(x,y,r[j],r[j+1])<60)nearRoad=true}}for(const p of PATHS)if(segDist(x,y,p[0],p[1])<45)nearRoad=true;if(nearRoad)continue;
    out.push({x,y,r:22+R()*16})}return out})();
export function segDist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((x-a[0])*dx+(y-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)}
// 建物などの ぶつかり（円）
export const SOLIDS=[{x:1200,y:820,r:55},{x:1200,y:420,r:80},{x:1520,y:590,r:30},{x:2160,y:270,r:22}];

// ---------- 背景（いちどだけ描く） ----------
export function drawBackground(){
  const cv=document.createElement("canvas");cv.width=WW;cv.height=WH;let g=cv.getContext("2d");
  const sg=g.createLinearGradient(0,0,0,WH);sg.addColorStop(0,C.sea1);sg.addColorStop(1,C.sea2);g.fillStyle=sg;g.fillRect(0,0,WW,WH);
  g.strokeStyle="rgba(255,255,255,.25)";g.lineWidth=3;g.lineCap="round";
  for(let i=0;i<160;i++){const x=R()*WW,y=R()*WH;if(onLand(x,y))continue;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+10,y-5,x+20,y);g.stroke()}
  g.save();g.lineJoin="round";g.strokeStyle=C.shallow;g.lineWidth=70;for(const q of islandParts)g.stroke(q);g.strokeStyle=C.sand;g.lineWidth=36;for(const q of islandParts)g.stroke(q);g.fillStyle=C.grass;for(const q of islandParts)g.fill(q);g.restore();
  {const lay=document.createElement("canvas");lay.width=WW;lay.height=WH;const G=g;g=lay.getContext("2d");
  for(let i=0;i<90;i++){const x=R()*WW,y=R()*WH;g.fillStyle=i%2?C.grass2:C.grass3;g.globalAlpha=.35;g.beginPath();g.ellipse(x,y,60+R()*120,30+R()*60,R()*3,0,7);g.fill()}
  g.globalAlpha=1;
  // 小道
  g.strokeStyle=C.path;g.lineWidth=26;g.lineCap="round";for(const p of PATHS){g.beginPath();g.moveTo(...p[0]);const m=[(p[0][0]+p[1][0])/2+30,(p[0][1]+p[1][1])/2-20];g.quadraticCurveTo(m[0],m[1],...p[1]);g.stroke()}
  // 道路
  for(const k in ROADS){const r=ROADS[k];g.strokeStyle=C.road;g.lineWidth=44;g.lineJoin="round";g.beginPath();g.moveTo(...r[0]);for(const q of r.slice(1))g.lineTo(...q);g.stroke();
    g.strokeStyle="#fff";g.lineWidth=3;g.setLineDash([16,18]);g.beginPath();g.moveTo(...r[0]);for(const q of r.slice(1))g.lineTo(...q);g.stroke();g.setLineDash([])}
  // 草の点々
  for(let i=0;i<600;i++){const x=R()*WW,y=R()*WH;g.strokeStyle=C.grass3;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y-6);g.moveTo(x,y);g.lineTo(x+3,y-6);g.stroke()}
  const mk=document.createElement("canvas");mk.width=WW;mk.height=WH;const m=mk.getContext("2d");m.fillStyle="#000";for(const q of islandParts)m.fill(q);
   g.globalCompositeOperation="destination-in";g.globalAlpha=1;g.drawImage(mk,0,0);g=G;g.drawImage(lay,0,0)}
  // 遊び場の土台
  spotBase(g);
  return cv;
}
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function shadow(g,x,y,rx,ry){g.fillStyle=C.shadow;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill()}
function spotBase(g){
  const S=SPOTS;
  // 家
  {const{x,y}=S.home;shadow(g,x,y-10,70,18);g.fillStyle="#fff";rr(g,x-50,y-80,100,70,8);g.fill();g.fillStyle="#5b6b7c";g.beginPath();g.moveTo(x-62,y-78);g.lineTo(x,y-125);g.lineTo(x+62,y-78);g.closePath();g.fill();
   g.fillStyle=C.wood;rr(g,x-12,y-45,24,35,5);g.fill();g.fillStyle="#bfe3f5";rr(g,x-40,y-65,20,18,3);g.fill();rr(g,x+20,y-65,20,18,3);g.fill()}
  // 掲示板
  {const{x,y}=S.board;shadow(g,x,y,34,8);g.fillStyle=C.woodD;g.fillRect(x-26,y-30,5,30);g.fillRect(x+21,y-30,5,30);g.fillStyle=C.cork;rr(g,x-32,y-62,64,40,4);g.fill();g.strokeStyle=C.woodD;g.lineWidth=4;g.stroke();
   const cs=["#fff7a8","#ffd1dc","#c9f0ff","#d8ffc9"];for(let i=0;i<5;i++){g.fillStyle=cs[i%4];g.save();g.translate(x-22+i*11,y-52+(i%2)*12);g.rotate((i-2)*.15);g.fillRect(-6,-6,12,12);g.restore()}}
  // 卓球
  {const{x,y}=S.pingpong;shadow(g,x,y+26,60,10);g.fillStyle="#2f8f6a";rr(g,x-50,y-26,100,52,4);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.strokeRect(x-48,y-24,96,48);g.beginPath();g.moveTo(x-48,y);g.lineTo(x+48,y);g.lineWidth=1.5;g.stroke();
   g.fillStyle="#fff";g.fillRect(x-1.5,y-30,3,60)}
  // ダーツ
  {const{x,y}=S.darts;g.fillStyle=C.woodD;rr(g,x-40,y-60,80,70,6);g.fill();const cy=y-28;for(const[r,c]of[[26,"#1d1d1f"],[20,"#fff"],[14,"#1d1d1f"],[8,"#fff"],[3,C.shu]]){g.fillStyle=c;g.beginPath();g.arc(x,cy,r,0,7);g.fill()}
   g.strokeStyle="#ffffff";g.lineWidth=2;g.beginPath();g.moveTo(x-30,y+60);g.lineTo(x+30,y+60);g.stroke()}
  // ゴルフ
  {const{x,y}=S.golf;g.fillStyle="#a9e38a";g.beginPath();g.ellipse(x,y,110,60,0,0,7);g.fill();g.fillStyle="#1d1d1f";g.beginPath();g.ellipse(x+40,y,7,4,0,0,7);g.fill();
   g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(x+40,y);g.lineTo(x+40,y-60);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(x+40,y-60);g.lineTo(x+70,y-50);g.lineTo(x+40,y-40);g.fill()}
  // 酒場
  {const{x,y}=S.bar;shadow(g,x,y-30,100,20);g.fillStyle=C.wood;rr(g,x-90,y-130,180,100,8);g.fill();g.fillStyle="#8a5a33";g.beginPath();g.moveTo(x-104,y-126);g.lineTo(x,y-175);g.lineTo(x+104,y-126);g.closePath();g.fill();
   g.fillStyle="#ffe7a0";rr(g,x-70,y-105,30,24,3);g.fill();rr(g,x+40,y-105,30,24,3);g.fill();g.fillStyle="#5a3a20";rr(g,x-16,y-80,32,50,4);g.fill();
   // 看板（ジョッキ）
   g.fillStyle="#fff";rr(g,x-14,y-150,28,22,4);g.fill();g.fillStyle="#f2b330";g.fillRect(x-8,y-146,12,14);g.fillStyle="#fff";g.fillRect(x-8,y-150,12,5);
   // 外の テーブル
   shadow(g,x,y+40,60,12);g.fillStyle=C.woodD;g.beginPath();g.ellipse(x,y+30,55,20,0,0,7);g.fill();g.fillStyle=C.wood;g.beginPath();g.ellipse(x,y+26,55,20,0,0,7);g.fill()}
  // 戦場
  {const{x,y}=S.battle;g.fillStyle="#d8c79a";g.beginPath();g.ellipse(x,y,150,90,0,0,7);g.fill();for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const bx=x+Math.cos(a)*130,by=y+Math.sin(a)*78;g.fillStyle="#b9a676";rr(g,bx-16,by-8,32,16,7);g.fill()}}
  // こたつ
  {const{x,y}=S.kotatsu;g.fillStyle="#d9cf8a";rr(g,x-80,y-60,160,120,6);g.fill();g.strokeStyle="#bfb470";g.lineWidth=2;for(let i=1;i<4;i++){g.beginPath();g.moveTo(x-80+i*40,y-60);g.lineTo(x-80+i*40,y+60);g.stroke()}
   g.fillStyle="#e98a63";rr(g,x-46,y-36,92,72,10);g.fill();g.fillStyle=C.wood;rr(g,x-36,y-28,72,56,4);g.fill();g.fillStyle="#f5a623";g.beginPath();g.arc(x-8,y-4,7,0,7);g.arc(x+10,y+4,7,0,7);g.fill()}
  // ガレージ（車は 動くので あとで描く）
  {const{x,y}=S.garage;g.fillStyle="#cfc8b8";rr(g,x-60,y-40,120,80,8);g.fill()}
  // 岬
  {const{x,y}=S.cape;shadow(g,x,y+4,20,6);g.fillStyle="#fff";g.beginPath();g.moveTo(x-14,y);g.lineTo(x-9,y-70);g.lineTo(x+9,y-70);g.lineTo(x+14,y);g.fill();g.fillStyle=C.shu;g.fillRect(x-11,y-50,22,10);g.fillRect(x-12,y-25,24,10);g.fillStyle="#ffe7a0";g.fillRect(x-8,y-82,16,12);g.fillStyle="#5b6b7c";g.beginPath();g.moveTo(x-12,y-82);g.lineTo(x,y-96);g.lineTo(x+12,y-82);g.fill();
   g.fillStyle=C.woodD;g.fillRect(x-34,y+60,70,7);g.fillRect(x-30,y+67,4,10);g.fillRect(x+28,y+67,4,10)}
  // 遊園地（観覧車の 台）
  {const{x,y}=S.park;shadow(g,x,y+6,50,10);g.strokeStyle="#9aa7b4";g.lineWidth=6;g.beginPath();g.moveTo(x-40,y+4);g.lineTo(x,y-80);g.lineTo(x+40,y+4);g.stroke()}
}

// ---------- うごくもの ----------
export function drawTree(g,t){shadow(g,t.x,t.y+t.r*.6,t.r*.9,t.r*.3);g.fillStyle=C.treeS;g.beginPath();g.arc(t.x,t.y-t.r*.2,t.r,0,7);g.fill();g.fillStyle=C.tree;g.beginPath();g.arc(t.x-2,t.y-t.r*.3,t.r*.92,0,7);g.fill();g.fillStyle=C.tree2;g.beginPath();g.arc(t.x-t.r*.3,t.y-t.r*.55,t.r*.45,0,7);g.fill()}
export function drawCar(g,x,y,ang=0,t=0){
  g.save();g.translate(x,y);g.rotate(ang);shadow(g,0,14,40,8);
  g.fillStyle="#3c8fd6";rr(g,-38,-18,76,34,14);g.fill();g.fillStyle="#fff";rr(g,-20,-14,40,24,9);g.fill();g.fillStyle="#bfe3f5";rr(g,-16,-11,14,18,4);g.fill();rr(g,2,-11,14,18,4);g.fill();
  g.fillStyle="#1d1d1f";for(const[a,b]of[[-24,-20],[24,-20],[-24,18],[24,18]]){rr(g,a-7,b-3,14,6,3);g.fill()}g.restore();
}
export function drawFerris(g,x,y,t,riders){
  g.save();g.translate(x,y-80);g.rotate(t*.3);g.strokeStyle="#9aa7b4";g.lineWidth=3;g.beginPath();g.arc(0,0,62,0,7);g.stroke();
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*62,Math.sin(a)*62);g.stroke()}g.restore();
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+t*.3,gx=x+Math.cos(a)*62,gy=y-80+Math.sin(a)*62;g.fillStyle=i===0&&riders?"#fff":["#ffd1dc","#c9f0ff","#fff7a8","#d8ffc9"][i%4];g.beginPath();g.roundRect(gx-9,gy-4,18,16,5);g.fill();if(i===0&&riders)riders(gx,gy+10)}
  g.fillStyle="#9aa7b4";g.beginPath();g.arc(x,y-80,6,0,7);g.fill();
}

// ---------- プレイヤー（朱と白） ----------
export function drawPlayer(g,x,y,t,o={}){
  const walk=o.walk||0,dir=o.dir||1,b=Math.abs(Math.sin(walk*Math.PI))*3;
  shadow(g,x,y,14,5);
  g.strokeStyle=C.ink;g.lineWidth=3;g.lineCap="round";const l=Math.sin(walk*Math.PI)*5;
  g.beginPath();g.moveTo(x-5,y-12);g.lineTo(x-5+l,y-1);g.moveTo(x+5,y-12);g.lineTo(x+5-l,y-1);g.stroke();
  g.fillStyle=C.shu;g.beginPath();g.ellipse(x-5+l,y-1,4,2.5,0,0,7);g.ellipse(x+5-l,y-1,4,2.5,0,0,7);g.fill();
  g.fillStyle="#fff";g.beginPath();g.ellipse(x,y-24-b,15,16,0,0,7);g.fill();g.strokeStyle="rgba(0,0,0,.12)";g.lineWidth=1.5;g.stroke();
  // 朱の ずきん
  g.fillStyle=C.shu;g.beginPath();g.ellipse(x,y-33-b,16,10,0,Math.PI,0);g.fill();g.beginPath();g.moveTo(x+12*dir,y-38-b);g.quadraticCurveTo(x+24*dir,y-44-b,x+22*dir,y-30-b);g.lineTo(x+10*dir,y-32-b);g.fill();
  if(o.flinch){g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(x-6,y-26-b);g.lineTo(x-2,y-24-b);g.moveTo(x+2,y-24-b);g.lineTo(x+6,y-26-b);g.stroke()}
  else{g.fillStyle=C.ink;g.beginPath();g.arc(x-5+dir*2,y-25-b,2.2,0,7);g.arc(x+5+dir*2,y-25-b,2.2,0,7);g.fill()}
  // うで
  g.strokeStyle="#fff";g.lineWidth=5;g.beginPath();const ar=o.arms||"down";
  if(ar==="up"){g.moveTo(x-12,y-28-b);g.lineTo(x-14,y-46-b);g.moveTo(x+12,y-28-b);g.lineTo(x+14,y-46-b)}
  else if(ar==="swing"){const a=o.armA||0;g.moveTo(x+12,y-24-b);g.lineTo(x+12+Math.cos(a)*16,y-24-b+Math.sin(a)*16)}
  else{g.moveTo(x-13,y-22-b);g.lineTo(x-16,y-12-b);g.moveTo(x+13,y-22-b);g.lineTo(x+16,y-12-b)}
  g.stroke();g.strokeStyle="rgba(0,0,0,.15)";g.lineWidth=1;g.stroke();
}

// ---------- AI（白黒の よくわからない いきもの） ----------
export const SHAPES=["owl","worm","donut","arch","bunny","diamond","cloud","tall","drop","stack"];
export function randomLook(){return{type:SHAPES[Math.floor(Math.random()*SHAPES.length)],s:.85+Math.random()*.45,eyeL:Math.random()<.5}}
function eye(g,x,y,r,lx,ly){g.fillStyle="#fff";g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(x+lx*r*.35,y+ly*r*.35,r*.5,0,7);g.fill()}
export function drawAI(g,x,y,look,t,o={}){
  const s=look.s||1,walk=o.walk||0,lx=o.lx||0,ly=o.ly||0,sq=o.squash||0;
  if(!o.noShadow)shadow(g,x,y,16*s,5*s);
  g.save();g.translate(x,y);
  if(o.rot){g.translate(0,-14*s);g.rotate(o.rot);g.translate(0,14*s)}
  g.scale(s*(1+sq*.15),s*(1-sq*.2));
  // 足
  const l=Math.sin(walk*Math.PI)*3;g.strokeStyle=C.ink;g.lineWidth=2.4;g.lineCap="round";
  const legs=look.type==="arch"?[[-14,-6],[14,-6]]:[[-4,-10],[4,-10]];
  g.beginPath();for(const[i,[lx0,ly0]]of legs.entries()){g.moveTo(lx0,ly0);g.lineTo(lx0+(i?-l:l),0)}g.stroke();
  g.fillStyle=C.ink;
  const T=look.type;
  if(T==="owl"){g.beginPath();g.arc(-9,-22,11,0,7);g.arc(9,-22,11,0,7);g.fill();eye(g,-9,-22,5,lx,ly);eye(g,9,-22,5,lx,ly)}
  else if(T==="worm"){g.beginPath();g.roundRect(-6,-56,12,48,6);g.fill();eye(g,0,-48,4,lx,ly)}
  else if(T==="donut"){g.beginPath();g.arc(0,-30,22,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(4,-28,9,-1.2,2.2);g.lineTo(4,-28);g.fill();eye(g,-6,-42,4,lx,ly);eye(g,0,-14,3.5,lx,ly)}
  else if(T==="arch"){g.strokeStyle=C.ink;g.lineWidth=12;g.beginPath();g.moveTo(-14,-8);g.lineTo(-14,-24);g.arc(-4,-24,10,Math.PI,0);g.lineTo(6,-24);g.arc(14,-24,8,Math.PI,0);g.lineTo(22,-8);g.stroke();eye(g,-14,-10,3.5,lx,ly);eye(g,22,-10,3.5,lx,ly)}
  else if(T==="bunny"){g.beginPath();g.ellipse(0,-20,13,12,0,0,7);g.fill();g.beginPath();g.ellipse(-6,-40,4,11,-.2,0,7);g.ellipse(6,-40,4,11,.2,0,7);g.fill();eye(g,-5,-22,3.5,lx,ly);eye(g,5,-22,3.5,lx,ly)}
  else if(T==="diamond"){g.beginPath();g.moveTo(0,-38);g.lineTo(14,-22);g.lineTo(0,-8);g.lineTo(-14,-22);g.fill();g.beginPath();g.moveTo(0,-50);g.lineTo(7,-42);g.lineTo(0,-35);g.lineTo(-7,-42);g.fill();eye(g,0,-22,5,lx,ly);eye(g,0,-43,2.5,lx,ly)}
  else if(T==="cloud"){g.beginPath();for(const[a,b,r]of[[-10,-18,10],[0,-26,12],[10,-18,10],[-4,-14,10],[6,-14,9]])g.arc(a,b,r,0,7);g.fill();eye(g,-4,-30,4,lx,ly);eye(g,6,-30,4,lx,ly)}
  else if(T==="tall"){g.beginPath();g.roundRect(-10,-50,20,42,[10,10,3,3]);g.fill();eye(g,-4,-40,3.5,lx,ly);eye(g,4,-40,3.5,lx,ly)}
  else if(T==="drop"){g.beginPath();g.moveTo(0,-46);g.quadraticCurveTo(16,-20,12,-14);g.arc(0,-16,12,0,Math.PI);g.quadraticCurveTo(-16,-20,0,-46);g.fill();eye(g,-4,-20,3.5,lx,ly);eye(g,5,-20,3.5,lx,ly)}
  else if(T==="stack"){g.beginPath();g.arc(0,-16,9,0,7);g.arc(0,-32,7,0,7);g.arc(0,-44,5,0,7);g.fill();eye(g,0,-32,3,lx,ly);eye(g,0,-16,3.5,lx,ly)}
  g.restore();
}

// ---------- やりたいことの アイコン（文字の かわり） ----------
export function drawIcon(g,id,x,y,s=1){
  g.save();g.translate(x,y);g.scale(s,s);g.lineCap="round";g.lineJoin="round";
  const ink=C.ink;
  switch(id){
    case"drive_cape":drawCar(g,-4,4,0);g.fillStyle=C.sea2;g.fillRect(-40,22,80,10);g.fillStyle="#fff";g.fillRect(24,-30,6,24);g.fillStyle=C.shu;g.fillRect(24,-22,6,5);break;
    case"drive_park":drawCar(g,-4,8,0);g.strokeStyle="#9aa7b4";g.lineWidth=3;g.beginPath();g.arc(20,-22,14,0,7);g.stroke();break;
    case"pingpong":g.fillStyle="#2f8f6a";g.fillRect(-26,-10,52,26);g.fillStyle=C.shu;g.beginPath();g.arc(-12,-20,9,0,7);g.fill();g.fillStyle=C.woodD;g.fillRect(-14,-14,4,12);g.fillStyle="#fff";g.beginPath();g.arc(14,-22,4,0,7);g.fill();break;
    case"darts":for(const[r,c]of[[22,ink],[16,"#fff"],[10,ink],[4,C.shu]]){g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()}g.strokeStyle=C.shu;g.lineWidth=3;g.beginPath();g.moveTo(4,-4);g.lineTo(22,-22);g.stroke();break;
    case"golf":g.fillStyle="#a9e38a";g.beginPath();g.ellipse(0,16,28,9,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(4,16);g.lineTo(4,-24);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(4,-24);g.lineTo(24,-17);g.lineTo(4,-10);g.fill();break;
    case"bar":for(const dx of[-12,12]){g.fillStyle="#f2b330";g.fillRect(dx-8,-12,16,24);g.fillStyle="#fff";g.fillRect(dx-9,-18,18,8);g.strokeStyle="#f2b330";g.lineWidth=3;g.beginPath();g.arc(dx+(dx<0?-10:10),0,5,dx<0?Math.PI/2:-Math.PI/2,dx<0?Math.PI*1.5:Math.PI/2);g.stroke()}break;
    case"battle":g.fillStyle=ink;g.beginPath();g.arc(-12,6,10,0,7);g.fill();g.strokeStyle=C.shu;g.lineWidth=4;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;g.beginPath();g.moveTo(14+Math.cos(a)*5,-8+Math.sin(a)*5);g.lineTo(14+Math.cos(a)*13,-8+Math.sin(a)*13);g.stroke()}break;
    case"kotatsu":g.fillStyle="#e98a63";g.beginPath();g.roundRect(-26,-14,52,32,8);g.fill();g.fillStyle=C.wood;g.fillRect(-20,-10,40,22);g.fillStyle="#f5a623";g.beginPath();g.arc(-4,0,6,0,7);g.arc(8,4,6,0,7);g.fill();break;
    case"candy":g.fillStyle="#ff8fb1";g.beginPath();g.arc(0,0,8,0,7);g.fill();g.beginPath();g.moveTo(-8,0);g.lineTo(-16,-6);g.lineTo(-16,6);g.fill();g.beginPath();g.moveTo(8,0);g.lineTo(16,-6);g.lineTo(16,6);g.fill();g.fillStyle="#fff";g.fillRect(-2,-6,3,12);break;
    case"flower":for(let i=0;i<5;i++){const a=i/5*Math.PI*2;g.fillStyle="#ffd1dc";g.beginPath();g.arc(Math.cos(a)*7,Math.sin(a)*7-6,6,0,7);g.fill()}g.fillStyle="#f5c518";g.beginPath();g.arc(0,-6,4,0,7);g.fill();g.strokeStyle="#4fae5a";g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,18);g.stroke();break;
    case"hit":g.fillStyle=ink;g.beginPath();g.arc(-6,4,10,0,7);g.fill();g.strokeStyle=C.shu;g.lineWidth=3;for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(8+Math.cos(a)*6,-8+Math.sin(a)*6);g.lineTo(8+Math.cos(a)*16,-8+Math.sin(a)*16);g.stroke()}break;
    case"roll":g.strokeStyle=ink;g.lineWidth=4;g.beginPath();g.arc(0,0,14,.3,5.6);g.stroke();g.fillStyle=ink;g.beginPath();g.moveTo(14,-6);g.lineTo(18,4);g.lineTo(8,2);g.fill();break;
    case"shout":g.fillStyle=ink;g.beginPath();g.moveTo(-14,-8);g.lineTo(0,-8);g.lineTo(12,-18);g.lineTo(12,18);g.lineTo(0,8);g.lineTo(-14,8);g.fill();g.strokeStyle=C.shu;g.lineWidth=3;g.beginPath();g.arc(12,0,12,-.7,.7);g.stroke();g.beginPath();g.arc(12,0,20,-.7,.7);g.stroke();break;
    case"gesture":g.fillStyle="#fff";g.strokeStyle=ink;g.lineWidth=2.5;g.beginPath();g.roundRect(-12,-8,24,24,6);g.fill();g.stroke();for(let i=0;i<4;i++){g.beginPath();g.roundRect(-11+i*6,-22,5,16,3);g.fill();g.stroke()}break;
    case"hitOther":drawAI(g,-10,18,{type:"owl",s:.6},0,{noShadow:true});g.strokeStyle=C.shu;g.lineWidth=3;for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(10+Math.cos(a)*4,-6+Math.sin(a)*4);g.lineTo(10+Math.cos(a)*14,-6+Math.sin(a)*14);g.stroke()}break;
    case"group":for(const[dx,dy]of[[-12,4],[0,-4],[12,4]])drawAI(g,dx,dy+14,{type:["owl","bunny","stack"][(dx+12)/12],s:.45},0,{noShadow:true});break;
  }
  g.restore();
}
