// Heyjack ドット絵：青緑がかったグレーを基本に、青紫・赤紫を差し色に
import {ROOMS,TW,TH,TS} from "./data.js?v=0.2.0";

export const P={k:"#0b1113",d1:"#16242a",d2:"#22363a",d3:"#2f4a4c",m1:"#456465",m2:"#5f817c",l1:"#89a8a0",l2:"#b6cbc3",w:"#e8f0eb",
  v:"#7a779c",vd:"#4a4766",vl:"#a6a3bf",r:"#9e6272",rd:"#5f3a47",rl:"#c39aa5",
  sk:"#c4b3a5",skd:"#9c8a7e"};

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
  haunted:{floor:"dark",border:"paper",wc:P.d1,wm:P.k,wain:P.d2},
};
const walk=c=>c==="."||c===","||c==="f";
export function tileAt(room,tx,ty){const r=ROOMS[room];if(ty<0||ty>=TH||tx<0||tx>=TW)return"#";return r.map[ty][tx]}
export function solidTile(c){return c==="#"||c==="T"||c==="b"||c==="~"}

function ground(g,th,x,y,tx,ty){
  const T=THEMES[th];
  if(T.floor==="stone"){rect(g,x,y,16,16,P.d3);rect(g,x,y,16,1,P.d2);rect(g,x,y,1,16,P.d2);dither(g,x+1,y+1,15,15,P.m1,tx*7+ty,.12);return}
  if(T.floor==="wood"){rect(g,x,y,16,16,P.d3);for(let i=0;i<16;i+=4){rect(g,x+i,y,1,16,P.d2);dither(g,x+i+1,y,3,16,P.m1,tx*3+ty+i,.35)}if((tx*3+ty)%4===0)rect(g,x+((tx*5)%4)*4,y+((ty*7)%12),4,1,P.d2);return}
  if(T.floor==="dark"){rect(g,x,y,16,16,P.d1);for(let i=0;i<16;i+=5){rect(g,x,y+i,16,1,P.k)}dither(g,x,y,16,16,P.d2,tx*7+ty*3,.15);return}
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
      else if(T.border==="paper"){rect(g,x,y,16,16,P.d1);for(let i=0;i<16;i+=4)rect(g,x+i,y,1,16,P.k);for(let j=2;j<16;j+=6)px(g,x+((tx*3+j)%14)+1,y+j,P.d3);if(ty<TH-1&&walk(tileAt(room,tx,ty+1))){rect(g,x,y+11,16,5,P.d2);rect(g,x,y+11,16,1,P.k)}}
      else wallTile(g,x,y,tx,ty,T,room);
      continue;
    }
    if(c===","&&T.floor)ground(g,R.theme,x,y,tx,ty);
    else if(c===",")pathTile(g,x,y,tx,ty);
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
    const c=R.map[ty][tx];if(c!==","&&c!=="~")continue;if(c===","&&T.floor)continue;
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
// ---------- ひと ----------
// o: {hair, style, top, bottom, acc, small}
export function drawHuman(g,x,y,o,dir="down",frame=0,t=0){
  const sm=o.small?2:0, side=dir==="left"||dir==="right", fl=dir==="left"?-1:1;
  ell(g,x,y,5,2,"rgba(0,0,0,.35)");
  // 足
  const lift=frame?1:0;
  if(side){rect(g,x-2,y-5+sm,4,5-sm,P.k);rect(g,x-1,y-5+sm,2,3-sm,o.bottom);if(frame){rect(g,x-3*fl-1,y-4,3,3,P.k)}}
  else{rect(g,x-4,y-5+sm-lift,3,5-sm+lift,P.k);rect(g,x+1,y-5+sm-(1-lift)*0,3,5-sm,P.k);rect(g,x-3,y-5+sm-lift,1,3-sm,o.bottom);rect(g,x+2,y-5+sm,1,3-sm,o.bottom)}
  // 体
  const by=y-12+sm*2;
  rect(g,x-5,by-1,10,8,P.k);rect(g,x-4,by,8,6,o.top);rect(g,x+2,by,2,6,shade(o.top));
  // うで
  if(side){rect(g,x-1+fl,by+1,2,5,P.k);px(g,x-1+fl+(fl>0?1:0),by+5,P.sk)}
  else{rect(g,x-6,by+1,2,5,P.k);rect(g,x+4,by+1,2,5,P.k);px(g,x-6,by+5,P.sk);px(g,x+5,by+5,P.sk)}
  // 頭
  const hy=by-5;
  ell(g,x,hy,4,4,P.k);ell(g,x,hy,3,3,P.sk);rect(g,x+1,hy+1,2,2,P.skd);
  // かみ
  const H=o.hair;
  if(o.style!=="bald"){
    if(dir==="up"){ell(g,x,hy,3,3,H)}
    else{rect(g,x-3,hy-3,7,2,H);px(g,x-4,hy-1,H);px(g,x+3,hy-1,H);
      if(side)rect(g,x-3*fl-(fl>0?0:0),hy-2,2,4,H);
      if(o.style==="long"){rect(g,x-4,hy-1,1,6,H);rect(g,x+3,hy-1,1,6,H)}
      if(o.style==="slick"){rect(g,x-3,hy-3,7,1,P.k)}}
  }else{px(g,x-3,hy,o.hair);px(g,x+3,hy,o.hair)}
  // 目
  if(dir==="down"){px(g,x-2,hy,P.k);px(g,x+1,hy,P.k)}
  else if(side){px(g,x+fl*2,hy,P.k)}
  o.acc&&o.acc(g,x,y,hy,by,dir,t);
}
function shade(c){return({[P.m1]:P.d3,[P.m2]:P.m1,[P.l1]:P.m2,[P.l2]:P.l1,[P.d3]:P.d2,[P.d2]:P.d1,[P.d1]:P.k,[P.w]:P.l2,[P.r]:P.rd,[P.rl]:P.r,[P.v]:P.vd,[P.k]:P.k})[c]||P.k}
const HUMANS={
  player:{hair:P.d1,top:P.m1,bottom:P.d2,acc:(g,x,y,hy,by,dir)=>{rect(g,x-4,by,8,2,P.r);if(dir!=="right")rect(g,x+3,by,2,4,P.r);px(g,x-2,hy-4,P.d1);px(g,x+1,hy-5,P.d1)}},
  kid:{hair:P.d2,top:P.l1,bottom:P.d3,small:true,acc:(g,x,y,hy)=>{rect(g,x-4,hy-4,8,2,P.r);rect(g,x+2,hy-3,3,1,P.r)}},
  traveler:{hair:P.d2,top:P.m2,bottom:P.d3,acc:(g,x,y,hy,by,dir)=>{rect(g,x-6,hy-4,12,1,P.k);rect(g,x-5,hy-4,10,1,P.d3);rect(g,x-3,hy-7,6,3,P.k);rect(g,x-2,hy-6,4,2,P.d3);if(dir!=="down"){rect(g,x-3,by,6,5,P.d3)}}},
  master:{hair:P.l1,style:"slick",top:P.d2,bottom:P.d1,acc:(g,x,y,hy,by)=>{rect(g,x-3,by+1,6,6,P.l2);rect(g,x-2,hy+2,4,1,P.k)}},
  guest:{hair:P.d1,style:"long",top:P.rl,bottom:P.d2,acc:(g,x,y,hy,by)=>{rect(g,x-4,by,8,1,P.l2)}},
  guest2:{hair:P.d3,top:P.l1,bottom:P.d2,acc:(g,x,y,hy,by,dir)=>{if(dir==="down"){rect(g,x-3,hy-1,3,2,P.k);rect(g,x+1,hy-1,3,2,P.k);px(g,x-2,hy-1,P.l2);px(g,x+2,hy-1,P.l2)}}},
  elder:{hair:P.w,style:"bald",top:P.m2,bottom:P.d3,acc:(g,x,y,hy,by)=>{rect(g,x-2,hy+2,4,3,P.w);rect(g,x+6,by-2,1,12,P.d1);rect(g,x+5,by-3,3,1,P.d1)}},
  guard:{hair:P.d2,top:P.m1,bottom:P.d2,acc:(g,x,y,hy,by)=>{ell(g,x,hy-2,4,2,P.l1);rect(g,x-4,hy-1,9,1,P.k);rect(g,x+7,by-8,1,16,P.l1);rect(g,x+6,by-10,3,2,P.l2)}},
  butler:{hair:P.d1,style:"slick",top:P.k,bottom:P.k,acc:(g,x,y,hy,by)=>{rect(g,x-1,by,2,5,P.w);rect(g,x-2,by,4,1,P.r)}},
};
export function drawPlayer(g,x,y,dir,frame,t){drawHuman(g,x,y,HUMANS.player,dir,frame,t)}
export function drawNPC(g,x,y,kind,t,dir="down"){drawHuman(g,x,y,HUMANS[kind]||HUMANS.kid,dir,0,t)}
export function drawEnemy(g,x,y,kind,t,scale=1){
  const b=Math.round(Math.sin(t*3+x)*1);
  if(kind==="slime"){ell(g,x,y,6,2,"rgba(0,0,0,.35)");blob(g,x,y-5+b,7,5,P.m2,P.d3,P.l2);eyes(g,x,y-7+b,"down");px(g,x-1,y-4+b,P.r);px(g,x,y-4+b,P.r)}
  else if(kind==="bat"){const f=Math.sin(t*14)>0;ell(g,x,y,4,1,"rgba(0,0,0,.3)");
    for(const s of[-1,1]){g.fillStyle=P.k;for(let i=0;i<7;i++)g.fillRect(x+s*(4+i),y-12+b-(f?(6-i)/2:-(i/3))|0,1,4);g.fillStyle=P.d3;for(let i=0;i<6;i++)g.fillRect(x+s*(4+i),y-11+b-(f?(6-i)/2:-(i/3))|0,1,2)}
    blob(g,x,y-11+b,4,4,P.d2,P.d1,P.m1);rect(g,x-2,y-12+b,1,2,P.r);rect(g,x+1,y-12+b,1,2,P.r);px(g,x-3,y-16+b,P.k);px(g,x+3,y-16+b,P.k)}
  else if(kind==="ghost"){ell(g,x,y,4,1,"rgba(0,0,0,.25)");g.globalAlpha=.88;blob(g,x,y-10+b,6,6,P.w,P.l2,null);
    for(let i=-6;i<=6;i+=3)ell(g,x+i,y-4+b+((i/3)&1),2,2,P.w);g.globalAlpha=1;eyes(g,x,y-11+b,"down");px(g,x-4,y-8+b,P.rl);px(g,x+4,y-8+b,P.rl)}
  else if(kind==="chef"){ell(g,x,y,4,1,"rgba(0,0,0,.25)");g.globalAlpha=.88;blob(g,x,y-10+b,6,6,P.w,P.l2,null);for(let i=-6;i<=6;i+=3)ell(g,x+i,y-4+b+((i/3)&1),2,2,P.w);g.globalAlpha=1;
    rect(g,x-4,y-20+b,8,4,P.w);ell(g,x-3,y-21+b,2,2,P.w);ell(g,x+3,y-21+b,2,2,P.w);ell(g,x,y-22+b,2,2,P.w);rect(g,x-4,y-17+b,8,1,P.k);eyes(g,x,y-12+b,"down");rect(g,x+7,y-14+b,1,6,P.l2);rect(g,x+7,y-9+b,1,3,P.k)}
  else if(kind==="lady"){ell(g,x,y,12,3,"rgba(0,0,0,.4)");g.globalAlpha=.92;
    g.fillStyle=P.k;g.beginPath();g.moveTo(x-14,y);g.lineTo(x-6,y-24+b);g.lineTo(x+6,y-24+b);g.lineTo(x+14,y);g.fill();
    g.fillStyle=P.d2;g.beginPath();g.moveTo(x-12,y-1);g.lineTo(x-5,y-23+b);g.lineTo(x+5,y-23+b);g.lineTo(x+12,y-1);g.fill();dither(g,x-11,y-22+b,22,20,P.d3,5,.25);
    ell(g,x,y-30+b,7,8,P.k);ell(g,x,y-30+b,5,6,P.l2);rect(g,x-7,y-34+b,2,14,P.k);rect(g,x+5,y-34+b,2,14,P.k);rect(g,x-5,y-37+b,10,4,P.k);
    const glow=Math.sin(t*3)>0?P.vl:P.v;px(g,x-2,y-30+b,glow);px(g,x+2,y-30+b,glow);rect(g,x-1,y-26+b,2,1,P.rd);g.globalAlpha=1}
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
// 屋台の中の人（むねから上）
function bust(g,x,y,hair,top){rect(g,x-5,y,10,6,P.k);rect(g,x-4,y+1,8,5,top);ell(g,x,y-4,4,4,P.k);ell(g,x,y-4,3,3,P.sk);rect(g,x-3,y-8,7,2,hair);px(g,x-4,y-6,hair);px(g,x+3,y-6,hair);px(g,x-2,y-4,P.k);px(g,x+1,y-4,P.k)}
export function drawObj(g,o,t,state={}){
  const x=o.x*TS,y=o.y*TS,w=(o.w||1)*TS,h=(o.h||1)*TS,cx=x+w/2,by=y+h;
  switch(o.type){
    case"gate":if(state.open)return;for(let i=2;i<w;i+=4){rect(g,x+i,y,2,h,P.k);rect(g,x+i,y,1,h-1,P.m1)}rect(g,x,y+3,w,2,P.k);rect(g,x,y+11,w,2,P.k);for(let i=2;i<w;i+=4){px(g,x+i,y-1,P.k);px(g,x+i,y-2,P.k)}break;
    case"fountain":blob(g,cx,y+18,15,10,P.l1,P.m2,P.l2);ell(g,cx,y+18,11,7,P.d2);ell(g,cx,y+18,10,6,P.d3);
      for(let i=0;i<4;i++){const a=t*2+i*1.6;px(g,cx+Math.cos(a)*7,y+18+Math.sin(a)*4,P.vl)}
      box(g,cx-2,y+6,4,10,P.l1,P.m2,P.l2);ell(g,cx,y+5,3,2,P.l2);const sp=(t*8|0)%3;px(g,cx-1-sp,y+3+sp,P.w);px(g,cx+1+sp,y+3+sp,P.w);break;
    case"caller":box(g,x+2,y+10,28,20,P.d3,P.d2,P.m1);for(let i=0;i<28;i+=6){rect(g,x+2+i,y+4,3,6,P.rd);rect(g,x+5+i,y+4,3,6,P.w)}rect(g,x+1,y+3,30,1,P.k);rect(g,x+1,y+10,30,1,P.k);
      bust(g,cx,y+18,P.d3,P.m2);
      // 受話器
      rect(g,cx+5,y+12,2,8,P.k);rect(g,cx+4,y+11,4,2,P.r);rect(g,cx+4,y+19,4,2,P.r);rect(g,x+4,y+24,24,1,P.l1);break;
    case"buyer":box(g,x+2,y+10,28,20,P.d3,P.d2,P.m1);for(let i=0;i<28;i+=6){rect(g,x+2+i,y+4,3,6,P.vd);rect(g,x+5+i,y+4,3,6,P.vl)}rect(g,x+1,y+3,30,1,P.k);rect(g,x+1,y+10,30,1,P.k);
      bust(g,cx,y+18,P.l1,P.d2);rect(g,cx-4,y+11,8,2,P.d1);rect(g,cx-4,y+13,9,1,P.k);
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
    case"radio":rect(g,cx-4,by-14,8,13,P.k);rect(g,cx-3,by-13,6,11,P.d3);rect(g,cx-2,by-11,4,3,P.l2);for(let i=0;i<3;i++)rect(g,cx-2,by-6+i*2,4,1,P.d1);rect(g,cx+2,by-19,1,6,P.k);px(g,cx-2,by-12,Math.sin(t*6)>0?P.v:P.vl);break;
    case"painting":box(g,x+2,y+1,12,12,P.d3,null,P.l1);rect(g,x+4,y+3,8,8,P.d1);ell(g,cx,y+7,2,3,P.l1);px(g,cx-1,y+6,P.k);px(g,cx+1,y+6,P.k);break;
    case"candle":{rect(g,cx-4,by-2,8,2,P.k);rect(g,cx-1,by-8,2,7,P.l2);rect(g,cx-1,by-8,2,1,P.k);const f=Math.sin(t*11+x)>0;px(g,cx,by-10-(f?1:0),P.w);ell(g,cx,by-10,1,2,P.vl);g.globalAlpha=.15;ell(g,cx,by-9,8,7,P.vl);g.globalAlpha=1;break}
    case"bookshelf":box(g,x+1,y-6,w-2,h+5,P.d2,null,P.d3);for(let r=0;r<3;r++){rect(g,x+2,y-5+r*6,w-4,1,P.k);for(let i=0;i<w-5;i+=2){const c=[P.d3,P.m1,P.rd,P.vd,P.l1][(i*7+r*3+x)%5];rect(g,x+3+i,y-4+r*6,1,5,c)}}break;
    case"stew":box(g,x+1,y+6,w-2,9,P.d2,P.d1,P.m1);ell(g,cx,y+6,12,3,P.k);ell(g,cx,y+6,11,2,P.d3);for(let i=0;i<3;i++){const k=(t*1.5+i*.33)%1;px(g,cx-6+i*6,y+4-k*8,P.l2)}px(g,cx-3,y+6,P.rl);px(g,cx+4,y+5,P.vl);break;
    case"lockdoor":if(state.open){rect(g,x+2,y,w-4,h,P.k);return}box(g,x+2,y-4,w-4,h+4,P.d3,P.d2,P.m1);rect(g,cx-1,y-4,2,h+4,P.k);box(g,cx-3,y+4,6,6,P.l1,P.m2,P.l2);px(g,cx,y+6,P.k);px(g,cx,y+7,P.k);break;
    case"popghost":{if(!state.shown)return;const k=Math.min(1,state.pop||1),s=k<1?1+Math.sin(k*Math.PI)*.6:1;g.save();g.translate(cx,by);g.scale(s,s);g.globalAlpha=.9;
      blob(g,0,-10,6,7,P.w,P.l2,null);for(let i=-6;i<=6;i+=3)ell(g,i,-3+((i/3)&1),2,2,P.w);g.globalAlpha=1;ell(g,-2,-11,1,2,P.k);ell(g,2,-11,1,2,P.k);ell(g,0,-7,2,2,P.k);g.restore();break}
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
