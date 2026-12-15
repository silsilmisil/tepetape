// Heyjack ドット絵：青緑がかったグレーを基本に、青紫・赤紫を差し色に
import {ROOMS,TW,TH,TS} from "./data.js?v=0.1.0";

export const P={k:"#0b1113",d1:"#16242a",d2:"#22363a",d3:"#2f4a4c",m1:"#456465",m2:"#5f817c",l1:"#89a8a0",l2:"#b6cbc3",w:"#e8f0eb",
  v:"#7d6cf2",vd:"#4b3cad",vl:"#b3a8ff",r:"#d4477f",rd:"#8a2656",rl:"#f08ab0"};

// ---------- 小さな道具 ----------
const h2=(x,y,s=0)=>{let h=(x*374761393+y*668265263+s*1442695041)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967296};
function px(g,x,y,c){g.fillStyle=c;g.fillRect(x|0,y|0,1,1)}
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)}
function ell(g,cx,cy,rx,ry,c,cond){
  g.fillStyle=c;
  for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){
    if((x*x)/((rx+.4)*(rx+.4))+(y*y)/((ry+.4)*(ry+.4))<=1&&(!cond||cond(x,y)))g.fillRect(Math.round(cx+x),Math.round(cy+y),1,1);
  }
}
// 黒いふち＋影（右下にディザ）＋ハイライト
function blob(g,cx,cy,rx,ry,c,s,h,outline=P.k){
  if(outline)ell(g,cx,cy,rx+1,ry+1,outline);
  ell(g,cx,cy,rx,ry,c);
  if(s)ell(g,cx,cy,rx,ry,s,(x,y)=>(x/rx+y/ry)>.55&&((x+y)&1||(x/rx+y/ry)>1.0));
  if(h)ell(g,cx-rx*.35,cy-ry*.4,Math.max(1,rx*.3|0),Math.max(1,ry*.25|0),h);
}
function box(g,x,y,w,h,c,s,hi){
  rect(g,x-1,y-1,w+2,h+2,P.k);rect(g,x,y,w,h,c);
  if(s)rect(g,x,y+h-2,w,2,s);if(hi)rect(g,x,y,w,1,hi);
}
function dither(g,x,y,w,h,c,seed=0,dens=.5){g.fillStyle=c;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(((i+j)&1)&&h2(x+i,y+j,seed)<dens)g.fillRect(x+i,y+j,1,1)}

// ---------- 床とかべ ----------
const THEMES={
  town:{g:P.m2,g2:P.m1,tuft:P.l1,border:"canopy",cb:P.m1,cs:P.d3,ch:P.l1},
  forest:{g:P.m1,g2:P.d3,tuft:P.m2,border:"canopy",cb:P.d3,cs:P.d2,ch:P.m2},
  ruins:{g:P.m1,g2:P.d3,tuft:P.l1,border:"stone",slab:true},
  dark:{g:P.d2,g2:P.d1,tuft:P.d3,border:"canopy",cb:P.d1,cs:P.k,ch:P.d3},
  indoor:{floor:"stone",border:"wall",wc:P.d2,wm:P.d1},
  cafe:{floor:"wood",border:"wall",wc:P.d3,wm:P.d2,wain:P.vd},
  bossroom:{floor:"check",border:"wall",wc:P.d1,wm:P.k,wain:P.rd},
};
const walk=c=>c==="."||c===","||c==="f";
export function tileAt(room,tx,ty){const r=ROOMS[room];if(ty<0||ty>=TH||tx<0||tx>=TW)return"#";return r.map[ty][tx]}
export function solidTile(c){return c==="#"||c==="T"||c==="b"||c==="~"}

function ground(g,th,x,y,tx,ty){
  const T=THEMES[th];
  if(T.floor==="stone"){rect(g,x,y,16,16,P.d3);rect(g,x,y,16,1,P.d2);rect(g,x,y,1,16,P.d2);dither(g,x+1,y+1,15,15,P.m1,tx*7+ty,.12);return}
  if(T.floor==="wood"){rect(g,x,y,16,16,P.d3);for(let i=0;i<16;i+=4){rect(g,x+i,y,1,16,P.d2);dither(g,x+i+1,y,3,16,P.m1,tx*3+ty+i,.35)}if((tx*3+ty)%4===0)rect(g,x+((tx*5)%4)*4,y+((ty*7)%12),4,1,P.d2);return}
  if(T.floor==="check"){rect(g,x,y,16,16,(tx+ty)&1?P.d1:P.d2);dither(g,x,y,16,16,P.k,tx+ty*5,.18);return}
  rect(g,x,y,16,16,T.g);dither(g,x,y,16,16,T.g2,tx*13+ty*7,.22);
  for(let i=0;i<2;i++){const a=h2(tx,ty,i+9);if(a<.45){const bx=x+2+((a*97)|0)%11,by=y+3+((a*53)|0)%10;px(g,bx,by,T.tuft);px(g,bx+2,by,T.tuft);px(g,bx+1,by+1,T.tuft)}}
  if(T.slab&&h2(tx,ty,4)<.12){rect(g,x+2,y+2,12,12,P.k);rect(g,x+3,y+3,10,10,P.m2);dither(g,x+3,y+3,10,10,P.l1,tx+ty,.25)}
}
function pathTile(g,x,y,tx,ty){rect(g,x,y,16,16,P.l1);dither(g,x,y,16,16,P.l2,tx*5+ty*3,.25);if(h2(tx,ty,2)<.4)px(g,x+((tx*7)%13)+1,y+((ty*5)%13)+1,P.m2)}
function waterTile(g,x,y,tx,ty,t=0){rect(g,x,y,16,16,P.d2);dither(g,x,y,16,16,P.d3,tx+ty,.3);for(let i=0;i<2;i++){const yy=y+4+i*7+((tx+ty+i)%3),xx=x+((tx*5+i*7)%10);rect(g,xx,yy,4,1,P.l1)}}
function canopy(g,x,y,tx,ty,T){
  rect(g,x,y,16,16,T.cb);
  for(let i=0;i<3;i++){const a=h2(tx,ty,i);const cx=x+3+((a*131)|0)%10,cy=y+3+((a*71)|0)%10;ell(g,cx,cy,4,4,T.cs);ell(g,cx-1,cy-1,3,3,T.cb);px(g,cx-2,cy-2,T.ch);px(g,cx-1,cy-2,T.ch)}
  dither(g,x,y,16,16,T.cs,tx*11+ty,.25);
}
function wallTile(g,x,y,tx,ty,T,room){
  rect(g,x,y,16,16,T.wc);
  for(let r=0;r<4;r++){const off=(r&1)*4;rect(g,x,y+r*4+3,16,1,T.wm);for(let c=0;c<16;c+=8)rect(g,x+((c+off)%16),y+r*4,1,3,T.wm)}
  // 床に面したかべの下に、色の帯
  if(T.wain&&ty<TH-1&&walk(tileAt(room,tx,ty+1))){rect(g,x,y+11,16,5,T.wain);rect(g,x,y+11,16,1,P.k);dither(g,x,y+12,16,4,P.k,tx,.3)}
}
function stoneBorder(g,x,y,tx,ty){rect(g,x,y,16,16,P.d3);for(let i=0;i<2;i++)for(let j=0;j<2;j++){box(g,x+1+i*8,y+1+j*8,6,6,P.m1,P.d3,P.l1)}}
function treeTile(g,x,y,theme){
  const C=theme==="dark"?[P.d1,P.k,P.d3]:theme==="forest"?[P.d3,P.d2,P.m2]:[P.m1,P.d3,P.l1];
  ell(g,x+8,y+15,6,2,"rgba(0,0,0,.35)");
  rect(g,x+6,y+8,4,8,P.k);rect(g,x+7,y+8,2,7,P.d1);px(g,x+7,y+10,P.d3);
  blob(g,x+8,y+5,8,7,C[0],C[1],C[2]);
  ell(g,x+4,y+3,2,2,C[2],(a,b)=>(a+b)&1);
}
function bushTile(g,x,y,dark){blob(g,x+8,y+10,6,4,dark?P.d3:P.m1,dark?P.d2:P.d3,dark?P.m1:P.m2)}
function flowerTile(g,x,y,tx,ty){for(let i=0;i<2;i++){const a=h2(tx,ty,i+3);const cx=x+3+((a*97)|0)%10,cy=y+4+((a*61)|0)%8,c=i?P.r:P.vl;px(g,cx,cy-1,c);px(g,cx-1,cy,c);px(g,cx+1,cy,c);px(g,cx,cy+1,c);px(g,cx,cy,P.w)}}

// 部屋の背景（静的）を描く
export function drawRoomBG(room){
  const R=ROOMS[room],T=THEMES[R.theme];
  const cv=document.createElement("canvas");cv.width=TW*TS;cv.height=TH*TS;const g=cv.getContext("2d");
  for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++){
    const c=R.map[ty][tx],x=tx*TS,y=ty*TS;
    if(c==="#"){
      if(T.border==="canopy")canopy(g,x,y,tx,ty,T);
      else if(T.border==="stone")stoneBorder(g,x,y,tx,ty);
      else wallTile(g,x,y,tx,ty,T,room);
      continue;
    }
    if(c===",")pathTile(g,x,y,tx,ty);
    else if(c==="~")waterTile(g,x,y,tx,ty);
    else ground(g,R.theme,x,y,tx,ty);
    if(c==="T"){ground(g,R.theme,x,y,tx,ty)}
    if(c==="b"){ground(g,R.theme,x,y,tx,ty);bushTile(g,x,y,R.theme==="dark")}
    if(c==="f")flowerTile(g,x,y,tx,ty);
  }
  // 木は 上のマスに はみ出すので、あとから まとめて描く
  for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++)if(R.map[ty][tx]==="T")treeTile(g,tx*TS,ty*TS,R.theme);
  // 道と水のふち（点線）
  for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++){
    const c=R.map[ty][tx];if(c!==","&&c!=="~")continue;
    const x=tx*TS,y=ty*TS,same=(dx,dy)=>{const n=tileAt(room,tx+dx,ty+dy);return n===c||(c===","&&(ty+dy<0||ty+dy>=TH||tx+dx<0||tx+dx>=TW))};
    const col=c===","?P.d2:P.l2;
    if(!same(0,-1))for(let i=0;i<16;i+=2)px(g,x+i,y,col);
    if(!same(0,1))for(let i=0;i<16;i+=2)px(g,x+i,y+15,col);
    if(!same(-1,0))for(let i=0;i<16;i+=2)px(g,x,y+i,col);
    if(!same(1,0))for(let i=0;i<16;i+=2)px(g,x+15,y+i,col);
  }
  // 外わくの森は、内側に黒いふち
  if(T.border==="canopy")for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++){
    if(R.map[ty][tx]!=="#")continue;const x=tx*TS,y=ty*TS;
    if(ty<TH-1&&R.map[ty+1][tx]!=="#")rect(g,x,y+15,16,1,P.k);
    if(ty>0&&R.map[ty-1][tx]!=="#")rect(g,x,y,16,1,P.k);
    if(tx<TW-1&&R.map[ty][tx+1]!=="#")rect(g,x+15,y,1,16,P.k);
    if(tx>0&&R.map[ty][tx-1]!=="#")rect(g,x,y,1,16,P.k);
  }
  return cv;
}

// ---------- キャラ（足もと中央 が (x,y)） ----------
function eyes(g,x,y,dir,col=P.k,gap=4){
  if(dir==="up")return;
  const o=dir==="left"?-2:dir==="right"?2:0;
  rect(g,x-gap/2-1+o,y,2,3,col);rect(g,x+gap/2-1+o,y,2,3,col);
  px(g,x-gap/2-1+o,y,P.w);px(g,x+gap/2-1+o,y,P.w);
}
export function drawPlayer(g,x,y,dir,frame,t){
  const b=frame?-1:0;
  ell(g,x,y,5,2,"rgba(0,0,0,.35)");
  // 足
  rect(g,x-4,y-3,3,3,P.k);rect(g,x+1,y-3,3,3,P.k);if(frame){rect(g,x-4,y-4,3,1,P.k)}
  // マント
  blob(g,x,y-7+b,5,4,P.d3,P.d2,null);
  // フード
  blob(g,x,y-13+b,6,6,P.v,P.vd,P.vl);
  // 顔
  if(dir!=="up"){const o=dir==="left"?-2:dir==="right"?2:0;ell(g,x+o,y-12+b,3,3,P.l2);ell(g,x+o,y-12+b,3,3,P.w,(xx,yy)=>xx<0&&yy<0);eyes(g,x+o,y-13+b,"down",P.k,3)}
  // マフラー
  rect(g,x-4,y-8+b,8,2,P.r);if(dir!=="right")rect(g,x+3,y-8+b,2,4,P.r);
}
const NPCS={
  kid:{c:P.l2,s:P.l1,h:P.w,size:5,acc:(g,x,y)=>{rect(g,x-5,y-14,10,2,P.r);rect(g,x-1,y-16,4,2,P.r)}},
  traveler:{c:P.l1,s:P.m2,h:P.l2,size:6,acc:(g,x,y)=>{rect(g,x-8,y-15,16,2,P.k);rect(g,x-7,y-15,14,1,P.d3);rect(g,x-4,y-19,8,4,P.k);rect(g,x-3,y-18,6,3,P.d3);rect(g,x+5,y-10,2,9,P.d1)}},
  master:{c:P.l2,s:P.l1,h:P.w,size:6,acc:(g,x,y)=>{rect(g,x-3,y-9,6,1,P.k);rect(g,x-4,y-6,8,5,P.w);rect(g,x-4,y-6,8,1,P.k)}},
  guest:{c:P.m2,s:P.m1,h:P.l1,size:6,acc:(g,x,y)=>{rect(g,x-5,y-7,10,2,P.rl);rect(g,x+3,y-7,2,5,P.rl)}},
  guest2:{c:P.l1,s:P.m2,h:P.l2,size:6,acc:(g,x,y)=>{rect(g,x-5,y-13,4,3,P.k);rect(g,x+1,y-13,4,3,P.k);rect(g,x-1,y-12,2,1,P.k);px(g,x-4,y-12,P.vl);px(g,x+2,y-12,P.vl)}},
  elder:{c:P.l2,s:P.l1,h:P.w,size:6,acc:(g,x,y)=>{ell(g,x,y-7,4,3,P.w);rect(g,x+6,y-12,1,12,P.d1);rect(g,x+5,y-13,3,1,P.d1)}},
  guard:{c:P.m2,s:P.m1,h:P.l1,size:6,acc:(g,x,y)=>{ell(g,x,y-15,6,3,P.d3);rect(g,x-6,y-15,12,1,P.k);rect(g,x+7,y-20,1,19,P.l1);rect(g,x+6,y-22,3,3,P.l2)}},
};
export function drawNPC(g,x,y,kind,t,dir="down"){
  const N=NPCS[kind]||NPCS.kid;const b=Math.round(Math.sin(t*2.2+x)*.6);
  ell(g,x,y,5,2,"rgba(0,0,0,.35)");
  blob(g,x,y-8+b,N.size,7,N.c,N.s,N.h);
  eyes(g,x,y-11+b,dir);
  N.acc&&N.acc(g,x,y+b);
}
export function drawEnemy(g,x,y,kind,t,scale=1){
  const b=Math.round(Math.sin(t*3+x)*1);
  if(kind==="slime"){ell(g,x,y,6,2,"rgba(0,0,0,.35)");blob(g,x,y-5+b,7,5,P.m2,P.d3,P.l2);eyes(g,x,y-7+b,"down");px(g,x-1,y-4+b,P.r);px(g,x,y-4+b,P.r)}
  else if(kind==="bat"){const f=Math.sin(t*14)>0;ell(g,x,y,4,1,"rgba(0,0,0,.3)");
    for(const s of[-1,1]){g.fillStyle=P.k;for(let i=0;i<7;i++)g.fillRect(x+s*(4+i),y-12+b-(f?(6-i)/2:-(i/3))|0,1,4);g.fillStyle=P.d3;for(let i=0;i<6;i++)g.fillRect(x+s*(4+i),y-11+b-(f?(6-i)/2:-(i/3))|0,1,2)}
    blob(g,x,y-11+b,4,4,P.d2,P.d1,P.m1);rect(g,x-2,y-12+b,1,2,P.r);rect(g,x+1,y-12+b,1,2,P.r);px(g,x-3,y-16+b,P.k);px(g,x+3,y-16+b,P.k)}
  else if(kind==="ghost"){ell(g,x,y,4,1,"rgba(0,0,0,.25)");g.globalAlpha=.88;blob(g,x,y-10+b,6,6,P.w,P.l2,null);
    for(let i=-6;i<=6;i+=3)ell(g,x+i,y-4+b+((i/3)&1),2,2,P.w);g.globalAlpha=1;eyes(g,x,y-11+b,"down");px(g,x-4,y-8+b,P.rl);px(g,x+4,y-8+b,P.rl)}
  else if(kind==="jack"){
    ell(g,x,y,12,3,"rgba(0,0,0,.4)");
    // マント
    g.fillStyle=P.k;g.beginPath();g.moveTo(x-15,y);g.lineTo(x-10,y-20+b);g.lineTo(x+10,y-20+b);g.lineTo(x+15,y);g.fill();
    g.fillStyle=P.rd;g.beginPath();g.moveTo(x-13,y-1);g.lineTo(x-9,y-19+b);g.lineTo(x+9,y-19+b);g.lineTo(x+13,y-1);g.fill();
    dither(g,x-12,y-18+b,24,17,P.k,3,.35);
    // 角
    for(const s of[-1,1]){g.fillStyle=P.k;g.beginPath();g.moveTo(x+s*6,y-30+b);g.lineTo(x+s*14,y-40+b);g.lineTo(x+s*9,y-28+b);g.fill();g.fillStyle=P.v;g.beginPath();g.moveTo(x+s*7,y-30+b);g.lineTo(x+s*13,y-38+b);g.lineTo(x+s*9,y-29+b);g.fill()}
    // 仮面の顔
    blob(g,x,y-26+b,10,9,P.l2,P.l1,P.w);
    const glow=Math.sin(t*4)>0?P.rl:P.r;
    g.fillStyle=P.k;g.beginPath();g.moveTo(x-7,y-29+b);g.lineTo(x-2,y-27+b);g.lineTo(x-6,y-24+b);g.fill();g.beginPath();g.moveTo(x+7,y-29+b);g.lineTo(x+2,y-27+b);g.lineTo(x+6,y-24+b);g.fill();
    px(g,x-5,y-26+b,glow);px(g,x+5,y-26+b,glow);
    for(let i=-5;i<=5;i+=2){rect(g,x+i,y-21+b,1,2,P.k)}rect(g,x-6,y-21+b,13,1,P.k);
  }
}

// ---------- もの ----------
export function drawObj(g,o,t,state={}){
  const x=o.x*TS,y=o.y*TS,w=(o.w||1)*TS,h=(o.h||1)*TS,cx=x+w/2,by=y+h;
  switch(o.type){
    case"gate":if(state.open)return;for(let i=2;i<w;i+=4){rect(g,x+i,y,2,h,P.k);rect(g,x+i,y,1,h-1,P.m1)}rect(g,x,y+3,w,2,P.k);rect(g,x,y+11,w,2,P.k);for(let i=2;i<w;i+=4){px(g,x+i,y-1,P.k);px(g,x+i,y-2,P.k)}break;
    case"fountain":blob(g,cx,y+18,15,10,P.l1,P.m2,P.l2);ell(g,cx,y+18,11,7,P.d2);ell(g,cx,y+18,10,6,P.d3);
      for(let i=0;i<4;i++){const a=t*2+i*1.6;px(g,cx+Math.cos(a)*7,y+18+Math.sin(a)*4,P.vl)}
      box(g,cx-2,y+6,4,10,P.l1,P.m2,P.l2);ell(g,cx,y+5,3,2,P.l2);const sp=(t*8|0)%3;px(g,cx-1-sp,y+3+sp,P.w);px(g,cx+1+sp,y+3+sp,P.w);break;
    case"caller":box(g,x+2,y+10,28,20,P.d3,P.d2,P.m1);for(let i=0;i<28;i+=6){rect(g,x+2+i,y+4,3,6,P.rd);rect(g,x+5+i,y+4,3,6,P.w)}rect(g,x+1,y+3,30,1,P.k);rect(g,x+1,y+10,30,1,P.k);
      blob(g,cx,y+17,5,5,P.l2,P.l1,P.w);eyes(g,cx,y+15,"down");
      // 受話器
      rect(g,cx+5,y+12,2,8,P.k);rect(g,cx+4,y+11,4,2,P.r);rect(g,cx+4,y+19,4,2,P.r);rect(g,x+4,y+24,24,1,P.l1);break;
    case"buyer":box(g,x+2,y+10,28,20,P.d3,P.d2,P.m1);for(let i=0;i<28;i+=6){rect(g,x+2+i,y+4,3,6,P.vd);rect(g,x+5+i,y+4,3,6,P.vl)}rect(g,x+1,y+3,30,1,P.k);rect(g,x+1,y+10,30,1,P.k);
      blob(g,cx,y+17,5,5,P.m2,P.m1,P.l1);eyes(g,cx,y+15,"down");rect(g,cx-3,y+11,6,2,P.k);
      ell(g,x+8,y+24,3,2,P.l2);ell(g,x+8,y+23,3,2,P.w);rect(g,x+4,y+24,24,1,P.l1);break;
    case"sign":rect(g,cx-1,y+8,2,8,P.k);box(g,cx-6,y+2,12,7,P.l1,P.m2,P.l2);rect(g,cx-4,y+4,8,1,P.d3);rect(g,cx-4,y+6,6,1,P.d3);break;
    case"tuft":for(let i=0;i<4;i++){const xx=cx-5+i*3;rect(g,xx,by-6+(i&1)*2,1,6-(i&1)*2,P.k);px(g,xx+1,by-5+(i&1)*2,P.l1)}break;
    case"barrel":blob(g,cx,by-7,6,7,P.d3,P.d2,P.m1);rect(g,cx-6,by-11,12,1,P.k);rect(g,cx-6,by-4,12,1,P.k);break;
    case"rock":blob(g,cx,by-5,6,4,P.m2,P.m1,P.l1);break;
    case"mushroom":rect(g,cx-2,by-6,4,6,P.k);rect(g,cx-1,by-6,2,5,P.l2);blob(g,cx,by-8,6,4,P.r,P.rd,P.rl);px(g,cx-2,by-9,P.w);px(g,cx+3,by-8,P.w);break;
    case"carvedtree":rect(g,cx-3,by-10,6,10,P.k);rect(g,cx-2,by-10,4,9,P.d1);blob(g,cx,by-16,8,7,P.m1,P.d3,P.m2);for(let i=0;i<3;i++)rect(g,cx-1,by-8+i*2,2,1,P.l2);break;
    case"crate":box(g,x+1,y+1,14,14,P.d3,P.d2,P.m1);g.fillStyle=P.k;for(let i=0;i<14;i++){g.fillRect(x+1+i,y+1+i,1,1);g.fillRect(x+14-i,y+1+i,1,1)}break;
    case"switch":{const on=state.on;rect(g,x+2,y+3,12,11,P.k);rect(g,x+3,y+4,10,9,on?P.v:P.m1);if(on){dither(g,x+3,y+4,10,9,P.vl,3,.5)}else{rect(g,x+3,y+4,10,1,P.l1)}break}
    case"lever":box(g,x+3,y+10,10,5,P.d2,P.d1,P.m1);rect(g,x+7,y+3,2,8,P.k);rect(g,x+7,y+3,1,7,P.l1);blob(g,x+8,y+3,2,2,P.r,P.rd,P.rl);break;
    case"graffiti":g.fillStyle=P.w;for(let i=0;i<6;i++)g.fillRect(x+2+i*2,y+4+Math.round(Math.sin(i)*2),2,1);rect(g,x+4,y+10,8,1,P.rl);px(g,x+12,y+9,P.rl);break;
    case"pot":blob(g,cx,by-6,5,5,P.m1,P.d3,P.l1);rect(g,cx-3,by-12,6,2,P.k);rect(g,cx-2,by-12,4,1,P.m2);break;
    case"counter":box(g,x,y+3,w,12,P.d3,P.d2,P.l1);rect(g,x,y+6,w,1,P.vd);break;
    case"menuboard":rect(g,cx-5,by-2,1,2,P.k);rect(g,cx+4,by-2,1,2,P.k);box(g,cx-6,y+1,12,12,P.d1,null,P.d3);for(let i=0;i<4;i++)rect(g,cx-4,y+3+i*2,6-(i&1)*2,1,P.w);px(g,cx+3,y+9,P.rl);break;
    case"table":rect(g,cx-1,by-5,2,5,P.k);blob(g,cx,by-8,7,4,P.d3,P.d2,P.m1);ell(g,cx+2,by-9,1,1,P.w);break;
    case"plant":box(g,cx-4,by-6,8,6,P.rd,P.k,P.rl);for(let i=0;i<5;i++)blob(g,cx-4+i*2,by-10-(i%2)*3,2,3,P.m2,P.m1,null);break;
    case"crackrock":if(state.broken){for(let i=0;i<5;i++)blob(g,x+4+i*6,by-3,2,2,P.m1,P.d3,null);return}
      blob(g,cx,by-8,w/2-1,8,P.m1,P.d3,P.m2);g.fillStyle=P.k;let px0=cx-6,py0=by-14;for(let i=0;i<10;i++){g.fillRect(px0,py0,1,1);px0+=1;py0+=(i%3===0?1:0)+(i%4===1?1:0)}rect(g,cx+2,by-10,4,1,P.k);break;
    case"keydoor":if(state.open){rect(g,x,y,16,16,P.k);dither(g,x,y,16,16,P.d1,1,.4);return}box(g,x+1,y-8,14,24,P.d2,P.d1,P.m1);box(g,x+4,y-2,8,9,P.l2,P.l1,P.w);for(let i=0;i<3;i++)for(let j=0;j<3;j++)px(g,x+5+i*2,y-1+j*2,P.d2);px(g,x+12,y-6,Math.sin(t*5)>0?P.v:P.vl);break;
    case"statue":box(g,cx-6,by-6,12,6,P.m2,P.m1,P.l1);blob(g,cx,by-14,5,6,P.l1,P.m2,P.l2);eyes(g,cx,by-16,"down",P.d2);break;
    case"tablet":box(g,cx-6,by-14,12,14,P.l1,P.m2,P.l2);for(let i=0;i<4;i++)rect(g,cx-4,by-11+i*3,8-(i&1)*3,1,P.d3);break;
    case"chest":if(state.open){box(g,x+2,y+6,12,9,P.rd,P.k,null);rect(g,x+3,y+7,10,3,P.k);box(g,x+2,y+1,12,4,P.rd,null,P.rl)}else{box(g,x+2,y+4,12,11,P.rd,P.k,P.rl);rect(g,x+2,y+8,12,1,P.k);rect(g,x+7,y+7,2,3,P.l2)}break;
    case"lamp":{rect(g,cx-1,by-12,2,12,P.k);const f=Math.sin(t*9+x)>0;blob(g,cx,by-15,2,3,P.v,null,null,P.vd);px(g,cx,by-17-(f?1:0),P.vl);
      g.globalAlpha=.18;ell(g,cx,by-14,10,8,P.v);g.globalAlpha=1;break}
    case"stump":blob(g,cx,by-5,6,4,P.d3,P.d2,P.m1);ell(g,cx,by-6,4,2,P.m1);ell(g,cx,by-6,2,1,P.d3);break;
    case"bigdoor":if(state.open){rect(g,x+4,y,w-8,h,P.k);dither(g,x+4,y,w-8,h,P.vd,4,.25);return}
      box(g,x+2,y-6,w-4,h+6,P.d1,P.k,P.d3);rect(g,cx-1,y-6,2,h+6,P.k);
      for(let i=0;i<5;i++){px(g,x+10+i*5,y+4+(i&1)*3,Math.sin(t*3+i)>0?P.v:P.vd);px(g,cx+6+i*5,y+4+((i+1)&1)*3,Math.sin(t*3+i)>0?P.v:P.vd)}break;
  }
}

// 声のしるし（録音画面）
export function drawWave(g,x,y,c=P.v){rect(g,x-4,y-4,9,9,P.k);rect(g,x-3,y-3,7,7,P.w);rect(g,x-2,y,1,1,c);rect(g,x-1,y-2,1,4,c);rect(g,x,y-1,1,3,c);rect(g,x+1,y-3,1,6,c);rect(g,x+2,y-1,1,2,c)}
// きらり
export function drawSparkle(g,x,y,k){const c=P.w;px(g,x,y,c);if(k>.3){px(g,x-1,y,c);px(g,x+1,y,c);px(g,x,y-1,c);px(g,x,y+1,c)}if(k>.7){px(g,x-2,y,P.vl);px(g,x+2,y,P.vl);px(g,x,y-2,P.vl);px(g,x,y+2,P.vl)}}
// ハンマー
export function drawHammer(g,x,y,dir,k){
  // k:0→1 ふりおろし
  const d={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[dir];
  const reach=6+k*10,hx=x+d[0]*reach,hy=y-8+d[1]*reach+(dir==="left"||dir==="right"?-8*(1-k)+2:0);
  g.strokeStyle=P.k;g.lineWidth=3;g.beginPath();g.moveTo(x,y-8);g.lineTo(hx,hy);g.stroke();g.strokeStyle=P.l1;g.lineWidth=1;g.beginPath();g.moveTo(x,y-8);g.lineTo(hx,hy);g.stroke();
  box(g,hx-5,hy-4,10,8,P.r,P.rd,P.rl);rect(g,hx-5,hy-4,2,8,P.l2);rect(g,hx+3,hy-4,2,8,P.l2);
}
