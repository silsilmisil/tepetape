// Friendmade Mimeri：遊び（ミニゲーム）
import {C,PLACES,drawMimeri,drawHand,drawCar,PLAYER_LOOK} from "./world.js?v=11";
import {sfx,tone,noise} from "./common.js?v=11";
const rand=(a,b)=>a+Math.random()*(b-a);
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
// ctx:{id, lay, place, n(ミメリの数), parts(配列), looks}
export function makeGame(id,ctx){const f=G[id];const g=f(ctx);g.t=0;g.done=false;return g}
function baseP(ctx){return{pl:{...ctx.lay.pl,dir:1},m:ctx.lay.m.slice(0,ctx.n).map(p=>({...p,dir:-1}))}}
function burst(ctx,x,y,col,n=14,sp=140){for(let i=0;i<n;i++)ctx.parts.push({x,y,vx:rand(-sp,sp),vy:rand(-sp*1.4,sp*.2),life:rand(.5,1),c:Array.isArray(col)?col[i%col.length]:col,r:rand(2,4)})}
const CONF=["#e8452c","#fff","#f5c518","#4fa8e0","#8fd06a","#ff8fb1"];
function glowRing(g,x,y,t,r=22){g.strokeStyle=`rgba(255,226,80,${.55+.45*Math.sin(t*12)})`;g.lineWidth=4;g.beginPath();g.ellipse(x,y,r,r*.45,0,0,7);g.stroke()}

const G={
/* ---------- 卓球：来たボールに合わせて押す ---------- */
pingpong(ctx){const P=PLACES.pingpong,L=P.x-74,R=P.x+74,Y=P.y+4;const ps=baseP(ctx);
  const s={ps,dur:20,dir:-1,u:0,hits:0,miss:0,sw:0,snapAt:null,hitOK:false,
    update(dt){this.t+=dt;this.sw=Math.max(0,this.sw-dt*4);const T=Math.max(.5,1-this.hits*.06);
      if(this.miss>0){this.miss-=dt;if(this.miss<=0){this.dir=-1;this.u=0;this.hitOK=false}return}
      this.u+=dt/T;
      if(this.dir>0&&this.u>=1){this.dir=-1;this.u=0;this.hitOK=false;sfx.pong();ps.m[0].hop=.25}
      if(this.dir<0&&this.u>1.14){this.miss=.9;noise(.15,300,.2,"lowpass");}
      if(this.hits>=7||this.t>28)this.done=true;
      for(const m of ps.m)m.hop=Math.max(0,(m.hop||0)-dt);ps.pl.hop=Math.max(0,(ps.pl.hop||0)-dt)},
    win(){return this.dir<0&&this.u>.72&&this.u<1.12&&this.miss<=0},
    press(){this.sw=1;if(this.win()){this.dir=1;this.u=0;this.hits++;sfx.pong();ps.pl.hop=.2;if(this.hits===3)this.snapAt=this.t;for(let i=1;i<ps.m.length;i++)ps.m[i].hop=.3}},
    ball(){if(this.miss>0){const k=1-this.miss/.9;return{x:L-k*120,y:Y-10+k*30,h:0}}const u=Math.min(1.14,this.u),x=this.dir<0?lerp(R,L,u):lerp(L,R,u);return{x,y:Y,h:Math.sin(Math.min(1,u)*Math.PI)*30+6}},
    under(g){g.fillStyle="rgba(0,0,0,.35)";g.fillRect(P.x-70+8,Y-38+10,140,76);g.fillStyle="#2f8f6a";g.fillRect(P.x-70,Y-38,140,76);g.strokeStyle="#fff";g.lineWidth=2.5;g.strokeRect(P.x-68,Y-36,136,72);g.beginPath();g.moveTo(P.x-68,Y);g.lineTo(P.x+68,Y);g.lineWidth=1;g.stroke();g.fillStyle="#fff";g.fillRect(P.x-2,Y-44,4,88);
      if(this.win())glowRing(g,L-10,Y,this.t,26)},
    over(g){const b=this.ball();g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(b.x,b.y,4,2,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(b.x,b.y-b.h,5,0,7);g.fill();
      // ラケット
      const pl=ps.pl;const a=-1.2+this.sw*1.6;paddle(g,pl.x+14+Math.cos(a)*6,pl.y-22+Math.sin(a)*8,"r");const m=ps.m[0];paddle(g,m.x-14,m.y-20,"w")}};
  return s;},
/* ---------- ダーツ：動く照準で押す ---------- */
darts(ctx){const P=PLACES.darts,bx=P.x,by=P.y-P.h/2+36;const ps=baseP(ctx);
  const s={ps,dur:14,stuck:[],fly:null,turn:"pl",throws:0,wait:0,wind:0,lock:null,snapAt:null,
    aim(){return{x:bx+Math.sin(this.t*2.1)*24,y:by+Math.sin(this.t*2.9+1)*20}},
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);
      if(this.wind>0){this.wind-=dt;if(this.wind<=0){const a=this.lock;this.fly={who:"pl",fx:ps.pl.x+6,fy:ps.pl.y-34,tx:a.x,ty:a.y,u:0,c:C.shu};sfx.swing();ps.pl.hop=.15}return}
      if(this.fly){this.fly.u+=dt/.3;if(this.fly.u>=1){const f=this.fly;this.stuck.push({x:f.tx,y:f.ty,c:f.c});sfx.thunk();if(Math.hypot(f.tx-bx,f.ty-by)<6){sfx.yay();burst(ctx,f.tx,f.ty,"#f5c518",16);(f.who==="pl"?ps.pl:ps.m[0]).hop=.5}this.fly=null;
          if(f.who==="pl"){this.turn="m";this.wait=.8;if(this.throws===2)this.snapAt=this.t}else{this.turn=this.throws>=3?"end":"pl";if(this.turn==="end")this.wait=1.4}}}
      else if(this.turn==="m"){this.wait-=dt;if(this.wait<=0){const m=ps.m[Math.floor(Math.random()*ps.m.length)];this.fly={who:"m",fx:m.x,fy:m.y-30,tx:bx+rand(-16,16),ty:by+rand(-16,16),u:0,c:"#26262a"};m.hop=.2;sfx.swing()}}
      else if(this.turn==="end"){this.wait-=dt;if(this.wait<=0)this.done=true}
      if(this.t>40)this.done=true},
    press(){if(this.turn!=="pl"||this.fly||this.wind>0)return;this.lock=this.aim();this.throws++;this.wind=.3},
    under(g){g.fillStyle=C.woodD;g.beginPath();g.roundRect(bx-40,by-36,80,72,8);g.fill();for(const[r,c]of[[30,C.ink],[23,"#fff"],[16,C.ink],[9,"#fff"],[4,C.shu]]){g.fillStyle=c;g.beginPath();g.arc(bx,by,r,0,7);g.fill()}
      g.fillStyle="rgba(255,255,255,.6)";g.fillRect(P.x-80,P.y+38,160,3)},
    over(g){for(const d of this.stuck)dart(g,d.x,d.y,d.c,1);if(this.fly){const f=this.fly,u=ease(Math.min(1,f.u));dart(g,lerp(f.fx,f.tx,u),lerp(f.fy,f.ty,u)-Math.sin(u*Math.PI)*24,f.c,1)}
      if(this.wind>0){const k=1-this.wind/.3;dart(g,ps.pl.x+10-k*10,ps.pl.y-34-k*6,C.shu);drawHand(g,ps.pl.x+12-k*10,ps.pl.y-28-k*6,"r",5)}
      if(this.turn==="pl"&&!this.fly){const a=this.wind>0?this.lock:this.aim();g.strokeStyle=`rgba(255,226,80,${.8+.2*Math.sin(this.t*10)})`;g.lineWidth=2.5;g.beginPath();g.arc(a.x,a.y,8,0,7);g.moveTo(a.x-13,a.y);g.lineTo(a.x-4,a.y);g.moveTo(a.x+4,a.y);g.lineTo(a.x+13,a.y);g.moveTo(a.x,a.y-13);g.lineTo(a.x,a.y-4);g.moveTo(a.x,a.y+4);g.lineTo(a.x,a.y+13);g.stroke()}}};
  return s;},
/* ---------- ゴルフ：力のゲージで押す ---------- */
golf(ctx){const P=PLACES.golf;const ps=baseP(ctx);const tee={x:ps.pl.x+16,y:ps.pl.y+4},hole={x:P.x+80,y:P.y-12};
  const s={ps,dur:12,ball:{...tee},fly:null,tries:0,state:"aim",wait:0,snapAt:null,sw:0,back:0,bp:0,
    pow(){return(Math.sin(this.t*Math.PI*1.3-Math.PI/2)+1)/2},
    update(dt){this.t+=dt;this.sw=Math.max(0,this.sw-dt*3);for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);
      if(this.back>0){this.back-=dt;if(this.back<=0)this.hit(this.bp);return}
      if(this.fly){const f=this.fly;f.u+=dt/1.1;if(f.u>=1){this.fly=null;this.ball={x:f.tx,y:f.ty};if(Math.hypot(f.tx-hole.x,f.ty-hole.y)<18){this.ball={...hole,in:true};sfx.cup();sfx.yay();burst(ctx,hole.x,hole.y-6,CONF,24);ps.m.forEach(m=>m.hop=.6);this.state="end";this.wait=2;this.snapAt=this.t}else{noise(.08,600,.15);this.wait=1;this.state=this.tries>=3?"end":"reset";if(this.state==="end")this.wait=1.4}}}
      else if(this.state==="reset"){this.wait-=dt;if(this.wait<=0){this.ball={...tee};this.state="aim"}}
      else if(this.state==="end"){this.wait-=dt;if(this.wait<=0)this.done=true}
      if(this.t>40)this.done=true},
    press(){if(this.state!=="aim"||this.fly||this.back>0)return;this.bp=this.pow();this.back=.38},
    hit(p){this.tries++;this.sw=1;sfx.swing();noise(.05,2200,.3,"highpass");const dx=hole.x-tee.x,dy=hole.y-tee.y,D=Math.hypot(dx,dy),k=p*1.3,side=rand(-.12,.12);
      this.fly={u:0,fx:tee.x,fy:tee.y,tx:tee.x+(dx*Math.cos(side)-dy*Math.sin(side))*k,ty:tee.y+(dx*Math.sin(side)+dy*Math.cos(side))*k,H:40+p*50};if(this.tries===1)this.snapAt=this.t+.5;ps.m.forEach(m=>m.hop=.3)},
    under(g){g.fillStyle="#b2ea78";g.beginPath();g.ellipse(P.x,P.y,150,90,-.2,0,7);g.fill();g.fillStyle=C.ink;g.beginPath();g.ellipse(hole.x,hole.y,7,4,0,0,7);g.fill();g.strokeStyle="#fff";g.lineWidth=3;g.beginPath();g.moveTo(hole.x,hole.y);g.lineTo(hole.x,hole.y-58);g.stroke();g.fillStyle=C.shu;g.beginPath();g.moveTo(hole.x,hole.y-58);g.lineTo(hole.x+26,hole.y-48);g.lineTo(hole.x,hole.y-38);g.fill()},
    over(g){let b=this.ball,h=0;if(this.fly){const f=this.fly,u=Math.min(1,f.u);b={x:lerp(f.fx,f.tx,u),y:lerp(f.fy,f.ty,u)};h=Math.sin(u*Math.PI)*f.H}
      if(!b.in){g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(b.x,b.y,4,2,0,0,7);g.fill();g.fillStyle="#fff";g.beginPath();g.arc(b.x,b.y-3-h,4.5,0,7);g.fill()}
      const pl=ps.pl;const a=this.back>0?-2.2-(1-this.back/.38)*1.1:this.sw>0?-.3+(1-this.sw)*2:-2.2+(this.state==="aim"?Math.sin(this.t*3)*.1:0);g.strokeStyle="#ddd";g.lineWidth=3;g.beginPath();g.moveTo(pl.x+8,pl.y-18);g.lineTo(pl.x+8+Math.cos(a)*24,pl.y-18+Math.sin(a)*24);g.stroke();drawHand(g,pl.x+8,pl.y-18,"r",5);
      if(this.state==="aim"&&this.back<=0){const x=pl.x-30,y=pl.y-60,p=this.pow();g.fillStyle="rgba(255,255,255,.25)";g.beginPath();g.roundRect(x-6,y,12,56,6);g.fill();g.fillStyle=`hsl(${50-p*50},95%,55%)`;g.beginPath();g.roundRect(x-6,y+56-56*p,12,56*p,6);g.fill();const ty=y+56-56*.77;g.strokeStyle="#fff";g.lineWidth=2;g.beginPath();g.moveTo(x-10,ty);g.lineTo(x+10,ty);g.stroke()}}};
  return s;},
/* ---------- 乾杯：ジョッキを上げたら押す（1回・振りかぶってから カン！） ---------- */
bar(ctx){const P=PLACES.bar,cx=P.x,cy=P.y+16;const ps=baseP(ctx);
  const s={ps,dur:7,st:"rest",k:0,u:0,wait:.6,snapAt:null,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);this.wait-=dt;
      if(this.st==="rest"&&this.wait<=0){this.st="up";this.wait=.6}
      else if(this.st==="up"){this.k=Math.min(1,this.k+dt*1.8);if(this.wait<=0){this.st="wait";this.wait=7}}
      else if(this.st==="wait"&&this.wait<=0)this.press();
      else if(this.st==="wind"){this.u=Math.min(1,this.u+dt/.42);if(this.u>=1){this.st="swing";this.u=0}}
      else if(this.st==="swing"){this.u=Math.min(1,this.u+dt/.09);if(this.u>=1){this.st="hold";this.wait=.9;sfx.clink();noise(.05,3000,.25,"highpass");[ps.pl,...ps.m].forEach(q=>q.hop=.35);burst(ctx,cx,cy-58,["#fff","#ffe9a8"],26,140);this.snapAt=this.t+.1}}
      else if(this.st==="hold"&&this.wait<=0){this.st="drink";this.wait=1.6}
      else if(this.st==="drink"){this.k=Math.max(0,this.k-dt*.7);if(this.wait<=0)this.done=true}},
    press(){if(this.st!=="wait")return;this.st="wind";this.u=0},
    mugPos(q){let toward=.25,lift=this.k*18;
      if(this.st==="rest")toward=.12;
      if(this.st==="wind"){toward=.25-ease(this.u)*.22;lift+=ease(this.u)*22}
      if(this.st==="swing"){toward=.03+this.u*.59;lift+=22*(1-this.u)}
      if(this.st==="hold")toward=.62;
      if(this.st==="drink"){toward=.1;lift=0}
      return{x:lerp(q.x,cx,toward),y:lerp(q.y-26,cy-50,toward)-lift}},
    under(g){g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(cx+6,cy+8,62,26,0,0,7);g.fill();g.fillStyle=C.woodD;g.beginPath();g.ellipse(cx,cy+4,60,24,0,0,7);g.fill();g.fillStyle=C.wood;g.beginPath();g.ellipse(cx,cy,60,24,0,0,7);g.fill()},
    over(g){[ps.pl,...ps.m].forEach((q,i)=>{const p=this.mugPos(q);const tilt=this.st==="drink"?(q.x<cx?-.8:.8):this.st==="wind"?(q.x<cx?-.35:.35)*ease(this.u):0;g.save();g.translate(p.x,p.y);g.rotate(tilt);g.fillStyle="#f2b330";g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.roundRect(-7,-8,14,18,3);g.fill();g.stroke();g.fillStyle="#fff";g.beginPath();g.roundRect(-8,-13,16,7,4);g.fill();g.restore();drawHand(g,p.x+(q.x<cx?-9:9),p.y+3,i?ctx.looks[i-1].fill:"r",5)});
      if(this.st==="wait"){const p=this.mugPos(ps.pl);glowRing(g,p.x,p.y-2,this.t,18)}}};
  return s;},
/* ---------- 戦場：敵をクリック ---------- */
battle(ctx){const P=PLACES.battle;const ps=baseP(ctx);
  const s={ps,dur:10,en:[],shots:[],sp:0,fi:0,kills:0,snapAt:null,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);this.sp-=dt;this.fi-=dt;
      if(this.sp<=0&&this.t<9){this.sp=rand(.3,.55);const a=rand(0,7);this.en.push({x:P.x+Math.cos(a)*240,y:P.y+Math.sin(a)*150,w:rand(0,6)})}
      for(const e of this.en){const a=Math.atan2(P.y-e.y,P.x-e.x);e.x+=Math.cos(a)*48*dt;e.y+=Math.sin(a)*48*dt;e.w+=dt*8;if(Math.hypot(e.x-P.x,e.y-P.y)<34){e.dead=true;ps.pl.flinch=.4;sfx.bonk();burst(ctx,e.x,e.y-10,"#8a8fa0",8)}}
      if(this.fi<=0&&this.en.length){this.fi=.85/ps.m.length;const m=ps.m[Math.floor(Math.random()*ps.m.length)];this.shoot(m,this.near(m))}
      this.en=this.en.filter(e=>!e.dead);this.shots.forEach(q=>q.l-=dt);this.shots=this.shots.filter(q=>q.l>0);
      if(this.kills===6&&this.snapAt===null)this.snapAt=this.t;
      if(this.t>10.5||this.kills>=12){this.en.forEach(e=>burst(ctx,e.x,e.y-10,"#8a8fa0",6));this.en=[];this.done=true}},
    near(q,pt){let b=null,bd=1e9;for(const e of this.en){const d=Math.hypot(e.x-(pt||q).x,e.y-(pt||q).y);if(d<bd){bd=d;b=e}}return pt&&bd>30?null:b},
    shoot(q,e){if(!e)return;this.shots.push({x0:q.x,y0:q.y-24,x1:e.x,y1:e.y-12,l:.12});e.dead=true;this.kills++;sfx.pew();noise(.15,400,.25,"lowpass");burst(ctx,e.x,e.y-12,["#8a8fa0","#fff"],10);q.hop=.15},
    press(){this.shoot(ps.pl,this.near(ps.pl))},
    click(p){const e=this.near(ps.pl,p);if(e)this.shoot(ps.pl,e);else this.press()},
    under(g){g.fillStyle="#d9c48d";g.beginPath();g.ellipse(P.x,P.y,165,100,0,0,7);g.fill()},
    over(g){for(const e of this.en){g.fillStyle="#7d8294";g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=(i%2?10:15)+Math.sin(e.w+i)*1.5;g.lineTo(e.x+Math.cos(a)*r,e.y-14+Math.sin(a)*r)}g.closePath();g.fill();g.stroke();g.fillStyle="#fff";g.beginPath();g.arc(e.x-4,e.y-16,3,0,7);g.arc(e.x+4,e.y-16,3,0,7);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(e.x-4,e.y-16,1.3,0,7);g.arc(e.x+4,e.y-16,1.3,0,7);g.fill()}
      for(const q of this.shots){g.strokeStyle="#ffe14d";g.lineWidth=3.5;g.beginPath();g.moveTo(q.x0,q.y0);g.lineTo(q.x1,q.y1);g.stroke()}}};
  return s;},
/* ---------- こたつ：みかんを渡す ---------- */
kotatsu(ctx){const P=PLACES.kotatsu;const ps=baseP(ctx);
  const s={ps,dur:14,hold:0,pend:null,mk:[{x:P.x-14,y:P.y-6},{x:P.x+8,y:P.y-12},{x:P.x+14,y:P.y+6},{x:P.x-6,y:P.y+8}],fly:[],ri:0,munch:[],endT:null,z:0,snapAt:null,
    update(dt){this.t+=dt;this.z-=dt;if(this.hold>0){this.hold-=dt;if(this.hold<=0)this.toss(this.pend)}if(this.z<=0){this.z=2.4;tone([330,294],.4,"sine",.035,.35)}
      for(const q of[ps.pl,...ps.m]){q.hop=Math.max(0,(q.hop||0)-dt);q.squash=Math.max(0,(q.squash||0)-dt*2)}
      for(const f of this.fly){f.u+=dt/.55;if(f.u>=1&&!f.got){f.got=true;const m=ps.m[f.to];m.squash=1;m.munch=1.4;sfx.pop();burst(ctx,m.x,m.y-26,"#f5a623",10,80)}}
      this.fly=this.fly.filter(f=>!f.got);ps.m.forEach(m=>{if(m.munch>0){m.munch-=dt;m.squash=Math.abs(Math.sin(m.munch*10))*.6}});
      if(this.t>22&&this.mk.length&&!this.fly.length)this.press();
      if(!this.mk.length&&!this.fly.length){this.endT=this.endT??this.t;if(this.t-this.endT>2.2)this.done=true}},
    press(p){if(!this.mk.length||this.hold>0)return;this.pend=p;this.hold=.22},
    toss(p){if(!this.mk.length)return;let i=0;if(p){let bd=1e9;this.mk.forEach((m,j)=>{const d=Math.hypot(m.x-p.x,m.y-p.y);if(d<bd){bd=d;i=j}})}const m=this.mk.splice(i,1)[0];const to=this.ri++%ps.m.length;const t=ps.m[to];this.fly.push({fx:m.x,fy:m.y,tx:t.x,ty:t.y-30,u:0,to});sfx.tap();if(this.ri===2)this.snapAt=this.t+.5},
    click(p){this.press(p)},
    under(g){g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.roundRect(P.x-64+8,P.y-46+8,128,96,16);g.fill();g.fillStyle="#e98a63";g.beginPath();g.roundRect(P.x-64,P.y-46,128,96,16);g.fill();g.fillStyle="#d2704d";for(let i=0;i<5;i++){g.fillRect(P.x-60+i*26,P.y-44,3,92)}},
    over(g){
      g.fillStyle=C.wood;g.strokeStyle=C.woodD;g.lineWidth=2;g.beginPath();g.roundRect(P.x-42,P.y-32,84,62,6);g.fill();g.stroke();
      for(const m of this.mk)mikan(g,m.x,m.y,1);for(const f of this.fly){const u=ease(Math.min(1,f.u));mikan(g,lerp(f.fx,f.tx,u),lerp(f.fy,f.ty,u)-Math.sin(u*Math.PI)*30,1)}
      if(this.mk.length)glowRing(g,this.mk[0].x,this.mk[0].y+2,this.t,12);
      g.fillStyle="rgba(255,255,255,.6)";g.font="bold 15px sans-serif";for(let i=0;i<3;i++){const ph=(this.t*.4+i/3)%1;g.globalAlpha=(1-ph)*.8;g.fillText("z",P.x+50+ph*18+i*5,P.y-60-ph*40)}g.globalAlpha=1}};
  return s;},
/* ---------- 応援：ポンポンに合わせて跳ぶ ---------- */
cheer(ctx){const P=PLACES.cheer;const ps=baseP(ctx);ps.m.forEach(m=>m.dir=0);
  const s={ps,dur:11,beat:.55,lb:-1,combo:0,snapAt:null,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);const b=Math.floor(this.t/this.beat);
      if(b!==this.lb){this.lb=b;tone([b%2?784:659],.06,"triangle",.05);ps.m.forEach(m=>m.hop=.22+Math.min(.3,this.combo*.03))}
      if(this.combo>=4&&this.snapAt===null)this.snapAt=this.t;
      if(this.t>11.5)this.done=true},
    press(){const ph=(this.t%this.beat)/this.beat;const ok=ph<.22||ph>.78;ps.pl.hop=ok?.5:.2;if(ok){this.combo++;sfx.pop();burst(ctx,ps.pl.x,ps.pl.y-60,CONF,10+this.combo*2)}},
    under(g){g.fillStyle="#fff";g.beginPath();g.roundRect(P.x-70,P.y-60,140,70,30);g.fill();
      const ph=(this.t%this.beat)/this.beat;g.strokeStyle=`rgba(255,226,80,${1-ph})`;g.lineWidth=4;g.beginPath();g.ellipse(ps.pl.x,ps.pl.y,18+ph*24,(18+ph*24)*.45,0,0,7);g.stroke()},
    over(g){ps.m.forEach((m,i)=>{const up=(m.hop||0)>0;const y=m.y-26-(up?Math.sin(m.hop*12)*8:0);pom(g,m.x-14,y-(up?12:0),"#ff8fb1");pom(g,m.x+14,y-(up?12:0),"#fff27a")})}};
  return s;},
/* ---------- ドライブ（島の外へ） ---------- */
drive_cape(ctx){return drive(ctx,"cape")},
/* ---------- ロッククライミング：押すたびに登る ---------- */
climb(ctx){const P=PLACES.climb,bot=P.y+30,top=P.y-150,H=bot-top;const ps=baseP(ctx);
  ps.pl.x=P.x-40;ps.m.forEach((m,i)=>{m.x=P.x+40+(i%2?-1:1)*Math.ceil(i/2)*0;m.x=[P.x+40,P.x+100,P.x-100,P.x+130,P.x-130][i];});
  const s={ps,dur:14,h:0,mh:ps.m.map(()=>0),reach:0,snapAt:null,fin:null,
    update(dt){this.t+=dt;this.reach=Math.max(0,this.reach-dt*4);for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);
      ps.m.forEach((m,i)=>{const sp=this.h>=1?.25:.05+Math.max(0,Math.sin(this.t*1.7+i))*.06;this.mh[i]=Math.min(1,this.mh[i]+sp*dt);if(this.mh[i]>=1&&!m.top){m.top=1;m.hop=.5;sfx.pop()}});
      if(this.t>20)this.h=Math.min(1,this.h+dt*.2);
      if(this.h>=1&&this.fin===null){this.fin=this.t;sfx.yay();burst(ctx,P.x,top-20,CONF,30);this.snapAt=this.t+.2;ps.pl.hop=.6}
      ps.pl.y=bot-this.h*H+20;ps.m.forEach((m,i)=>m.y=bot-this.mh[i]*H+20);
      if(this.fin!==null&&this.t-this.fin>2.2&&this.mh.every(v=>v>=1))this.done=true;if(this.t>28)this.done=true},
    press(){if(this.h>=1||this.reach>0)return;this.reach=1;setTimeout(()=>{this.h=Math.min(1,this.h+.085);tone([520+this.h*300],.05,"triangle",.06)},110)},
    under(g){const wg=g.createLinearGradient(0,top-40,0,bot+20);wg.addColorStop(0,"#8d8173");wg.addColorStop(1,"#b3a58e");g.fillStyle=wg;g.beginPath();g.roundRect(P.x-160,top-50,320,H+90,30);g.fill();
      const holds=["#e8452c","#f5c518","#4fa8e0","#8fd04e"];for(let i=0;i<40;i++){const x=P.x-140+((i*53)%280),y=top-30+((i*37)%(H+60));g.fillStyle=holds[i%4];g.beginPath();g.arc(x,y,5,0,7);g.fill()}
      g.fillStyle="#fff";g.fillRect(P.x-3,top-80,4,40);g.fillStyle=C.shu;g.beginPath();g.moveTo(P.x+1,top-80);g.lineTo(P.x+30+Math.sin(this.t*6)*3,top-70);g.lineTo(P.x+1,top-60);g.fill()},
    over(g){const pl=ps.pl;const r=this.reach;drawHand(g,pl.x-12,pl.y-48-r*10,"r",5);drawHand(g,pl.x+12,pl.y-44+r*4,"r",5);
      ps.m.forEach((m,i)=>{const w=Math.sin(this.t*6+i)*4;drawHand(g,m.x-12,m.y-48+w,ctx.looks[i].fill,5);drawHand(g,m.x+12,m.y-48-w,ctx.looks[i].fill,5)});
      if(this.h<1){g.strokeStyle=`rgba(255,226,80,${.6+.4*Math.sin(this.t*10)})`;g.lineWidth=3;g.beginPath();g.arc(pl.x,pl.y-60-10,7,0,7);g.stroke()}}};
  return s;},
/* ---------- 海で水浴び：水をかけあう ---------- */
swim(ctx){const P=PLACES.swim,cx=P.x+40,cy=P.y;const ps=baseP(ctx);ps.pl.x=cx-90;ps.pl.y=cy+10;ps.m.forEach((m,i)=>{m.x=cx+40+(i%2)*40;m.y=cy-40+i*30;m.dir=-1});
  const s={ps,dur:12,drops:[],wind:0,cnt:0,snapAt:null,back:[],
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m]){q.hop=Math.max(0,(q.hop||0)-dt);q.squash=Math.max(0,(q.squash||0)-dt*2)}
      if(this.wind>0){this.wind-=dt;if(this.wind<=0)this.splash(ps.pl,ps.m[this.cnt%ps.m.length],true)}
      for(const b of this.back){b.t-=dt;if(b.t<=0&&!b.done){b.done=1;this.splash(b.from,ps.pl,false)}}this.back=this.back.filter(b=>!b.done);
      for(const d of this.drops){d.u+=dt/.5}this.drops=this.drops.filter(d=>d.u<1.15);
      if((this.t>13&&!this.back.length)||this.t>14.5)this.done=true},
    splash(a,b,mine){noise(.35,900,.3,"bandpass",1);for(let i=0;i<14;i++)this.drops.push({fx:a.x,fy:a.y-20,tx:b.x+rand(-16,16),ty:b.y-30+rand(-14,10),u:-i*.015,h:30+rand(0,30)});
      setTimeout(()=>{b.squash=1;b.hop=.3;noise(.2,1400,.2,"highpass")},480);
      if(mine){this.cnt++;if(this.cnt===2)this.snapAt=this.t+.5;this.back.push({from:b,t:1.1})}},
    press(){if(this.wind>0)return;this.wind=.22;ps.pl.squash=.6},
    under(g){const wg=g.createRadialGradient(cx,cy,20,cx,cy,240);wg.addColorStop(0,"#6cc6f0");wg.addColorStop(1,"#2d7fc4");g.fillStyle=wg;g.beginPath();g.ellipse(cx,cy,230,150,0,0,7);g.fill();
      g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=3;for(let i=0;i<10;i++){const ph=(this.t*.3+i/10)%1;g.globalAlpha=1-ph;g.beginPath();g.ellipse(cx,cy,60+ph*170,(60+ph*170)*.6,0,0,7);g.stroke()}g.globalAlpha=1},
    over(g){for(const q of[ps.pl,...ps.m]){g.fillStyle="rgba(76,170,230,.75)";g.beginPath();g.ellipse(q.x,q.y-6,22,9,0,0,7);g.fill();g.strokeStyle="rgba(255,255,255,.8)";g.lineWidth=2;g.beginPath();g.ellipse(q.x,q.y-6,22+Math.sin(this.t*4)*2,9,0,0,7);g.stroke()}
      g.fillStyle="#d8f4ff";for(const d of this.drops){if(d.u<0)continue;const u=Math.min(1,d.u);g.globalAlpha=1-Math.max(0,d.u-1)*6;g.beginPath();g.arc(lerp(d.fx,d.tx,u),lerp(d.fy,d.ty,u)-Math.sin(u*Math.PI)*d.h,3.2,0,7);g.fill()}g.globalAlpha=1;
      if(this.wind>0){drawHand(g,ps.pl.x+16,ps.pl.y-10,"r",6)}}};
  return s;},
/* ---------- 大人な会合：スーツでワイン ---------- */
meeting(ctx){const P=PLACES.meeting,cx=P.x,cy=P.y+6;const ps=baseP(ctx);
  const s={ps,dur:9,st:"rest",k:0,u:0,wait:.8,snapAt:null,jz:0,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);this.wait-=dt;this.jz-=dt;if(this.jz<=0){this.jz=1.6;tone([[262,330,392,494],[220,277,330,415],[247,311,370,440]][Math.floor(this.t/1.6)%3],.9,"sine",.018,.02)}
      if(this.st==="rest"&&this.wait<=0){this.st="up";this.wait=.7}
      else if(this.st==="up"){this.k=Math.min(1,this.k+dt*1.6);if(this.wait<=0){this.st="wait";this.wait=7}}
      else if(this.st==="wait"&&this.wait<=0)this.press();
      else if(this.st==="wind"){this.u=Math.min(1,this.u+dt/.5);if(this.u>=1){this.st="swing";this.u=0}}
      else if(this.st==="swing"){this.u=Math.min(1,this.u+dt/.12);if(this.u>=1){this.st="hold";this.wait=1.2;tone([2637,3520],.5,"sine",.06,.01);burst(ctx,cx,cy-58,["#fff","#ffd6e8"],18,90);this.snapAt=this.t+.1}}
      else if(this.st==="hold"&&this.wait<=0){this.st="sip";this.wait=2.4}
      else if(this.st==="sip"){this.k=Math.max(0,this.k-dt*.6);if(this.wait<=0)this.done=true}},
    press(){if(this.st!=="wait")return;this.st="wind";this.u=0},
    gl(q){let toward=.2,lift=this.k*16;if(this.st==="wind"){toward=.2-ease(this.u)*.14;lift+=ease(this.u)*12}if(this.st==="swing")toward=.06+this.u*.5;if(this.st==="hold")toward=.56;if(this.st==="sip"){toward=.1;lift=4}return{x:lerp(q.x,cx,toward),y:lerp(q.y-26,cy-48,toward)-lift}},
    under(g){g.fillStyle="#fff";g.beginPath();g.roundRect(cx-70,cy-30,140,62,10);g.fill();g.fillStyle="#f1ece4";g.fillRect(cx-70,cy+22,140,10);
      for(const x of[-34,34]){g.fillStyle="#fff";g.beginPath();g.arc(cx+x,cy,13,0,7);g.fill();g.strokeStyle="#ddd";g.stroke();g.fillStyle="#8a4b2c";g.beginPath();g.ellipse(cx+x,cy,7,5,0,0,7);g.fill()}
      for(const x of[-8,8]){g.fillStyle="#f8f1d6";g.fillRect(cx+x-2,cy-22,4,14);g.fillStyle=`rgba(255,200,90,${.7+.3*Math.sin(this.t*9+x)})`;g.beginPath();g.ellipse(cx+x,cy-26,3,5,0,0,7);g.fill();const lg=g.createRadialGradient(cx+x,cy-26,1,cx+x,cy-26,40);lg.addColorStop(0,"rgba(255,210,120,.35)");lg.addColorStop(1,"rgba(255,210,120,0)");g.fillStyle=lg;g.fillRect(cx+x-40,cy-66,80,80)}},
    over(g){[ps.pl,...ps.m].forEach((q,i)=>{// スーツ
        const y=q.y-12;g.fillStyle="#22222a";g.beginPath();g.moveTo(q.x-11,y-6);g.lineTo(q.x+11,y-6);g.lineTo(q.x+9,y+8);g.lineTo(q.x-9,y+8);g.fill();g.fillStyle="#fff";g.beginPath();g.moveTo(q.x-4,y-6);g.lineTo(q.x,y+2);g.lineTo(q.x+4,y-6);g.fill();g.fillStyle=i?"#b3123d":C.shu;g.beginPath();g.moveTo(q.x-4,y-5);g.lineTo(q.x,y-3);g.lineTo(q.x+4,y-5);g.lineTo(q.x+4,y-1);g.lineTo(q.x,y-3);g.lineTo(q.x-4,y-1);g.fill();
        const p=this.gl(q);g.save();g.translate(p.x,p.y);g.rotate(this.st==="sip"?(q.x<cx?-.6:.6):0);g.strokeStyle="rgba(255,255,255,.9)";g.lineWidth=1.6;g.fillStyle="rgba(150,10,50,.85)";g.beginPath();g.moveTo(-5,-10);g.lineTo(5,-10);g.quadraticCurveTo(5,-1,0,0);g.quadraticCurveTo(-5,-1,-5,-10);g.fill();g.stroke();g.beginPath();g.moveTo(0,0);g.lineTo(0,8);g.moveTo(-4,8);g.lineTo(4,8);g.stroke();g.restore();drawHand(g,p.x+(q.x<cx?-7:7),p.y+5,i?ctx.looks[i-1].fill:"r",4.5)});
      if(this.st==="wait"){const p=this.gl(ps.pl);glowRing(g,p.x,p.y,this.t,15)}}};
  return s;},
/* ---------- RPGバトル：スライムをたおす ---------- */
rpg(ctx){const P=PLACES.rpg;const ps=baseP(ctx);ps.m.forEach(m=>m.dir=1);
  const sp={x:P.x+90,y:P.y+40};
  const s={ps,dur:15,sl:{hp:3,max:3,k:0,big:1,hit:0,jump:0},n:0,lunge:0,mcd:1.4,snapAt:null,fan:0,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);this.lunge=Math.max(0,this.lunge-dt);const sl=this.sl;sl.hit=Math.max(0,sl.hit-dt*3);sl.jump=(sl.jump+dt)%2.2;
      if(sl.dead){sl.dead-=dt;if(sl.dead<=0){this.n++;if(this.n>=3){this.done=true;return}this.sl={hp:this.n===2?6:3,max:this.n===2?6:3,big:this.n===2?1.8:1,hit:0,jump:0};tone([392,523],.1,"square",.04,.08)}return}
      this.mcd-=dt;if(this.mcd<=0){this.mcd=rand(1.1,1.7);const m=ps.m[Math.floor(rand(0,ps.m.length))];m.hop=.3;setTimeout(()=>this.damage(m),220)}
      if(this.t>24)this.done=true},
    damage(q){const sl=this.sl;if(sl.dead||!sl.hp)return;sl.hp--;sl.hit=1;tone([180],.08,"square",.06);noise(.08,900,.3);burst(ctx,sp.x,sp.y-20*sl.big,["#fff","#6ad1ff"],8,90);if(sl.hp<=0){sl.dead=.9;noise(.4,500,.3,"lowpass");burst(ctx,sp.x,sp.y-20,["#6ad1ff","#fff","#f5c518"],24,160);if(this.n===2){sfx.yay();this.snapAt=this.t+.2}}},
    press(){if(this.lunge>0||this.sl.dead)return;this.lunge=.42;setTimeout(()=>{this.damage(ps.pl);if(this.n===0&&this.snapAt===null)this.snapAt=this.t+.05},230)},
    plPos(){const u=this.lunge>0?1-this.lunge/.42:0;const k=u<.4?-u/.4*.25:u<.6?(u-.4)/.2*1.2-.25:Math.max(0,(1-u)/.4*.95);return k},
    under(g){g.fillStyle="#7ccf5a";g.beginPath();g.ellipse(P.x,P.y+30,190,110,0,0,7);g.fill()},
    over(g){const sl=this.sl;if(!sl.dead||sl.dead>.6){const b=sl.big,j=Math.max(0,Math.sin(sl.jump/2.2*Math.PI*2))*14,sq=sl.hit*.3;g.save();g.translate(sp.x+(sl.hit?Math.sin(this.t*60)*3:0),sp.y-j);g.scale(b*(1+sq),b*(1-sq));
        g.fillStyle="rgba(0,0,0,.2)";g.beginPath();g.ellipse(0,j/b,18,5,0,0,7);g.fill();g.fillStyle=sl.hit>.5?"#fff":"#6ad1ff";g.strokeStyle=C.ink;g.lineWidth=2;g.beginPath();g.moveTo(-18,0);g.quadraticCurveTo(-20,-18,0,-30);g.quadraticCurveTo(20,-18,18,0);g.closePath();g.fill();g.stroke();
        g.fillStyle=C.ink;g.beginPath();g.arc(-6,-12,2.6,0,7);g.arc(6,-12,2.6,0,7);g.fill();g.beginPath();g.arc(0,-6,4,0,Math.PI);g.stroke();if(b>1.5){g.fillStyle="#f5c518";g.beginPath();g.moveTo(-10,-28);g.lineTo(-6,-38);g.lineTo(0,-30);g.lineTo(6,-38);g.lineTo(10,-28);g.fill()}g.restore();
        for(let i=0;i<sl.max;i++){g.fillStyle=i<sl.hp?C.shu:"rgba(255,255,255,.3)";g.beginPath();g.arc(sp.x-(sl.max-1)*6+i*12,sp.y-48*b,4,0,7);g.fill()}}
      const k=this.plPos();if(this.lunge>0){const sx=ps.pl.x+k*80;g.strokeStyle="#e8e8f0";g.lineWidth=3.5;g.beginPath();g.moveTo(sx+10,ps.pl.y-26);g.lineTo(sx+30,ps.pl.y-46+k*20);g.stroke();drawHand(g,sx+10,ps.pl.y-26,"r",5)}}};
  return s;},
/* ---------- 巨人になって戦う ---------- */
giant(ctx){const P=PLACES.giant;const ps=baseP(ctx);ps.pl.scale=2.4;ps.m.forEach(m=>{m.scale=2.2;m.dir=1});
  const mon={x:P.x+120,y:P.y-10};
  const s={ps,dur:12,hp:8,hit:0,punch:0,mcd:1.6,shake:0,snapAt:null,fall:0,
    update(dt){this.t+=dt;for(const q of[ps.pl,...ps.m])q.hop=Math.max(0,(q.hop||0)-dt);this.hit=Math.max(0,this.hit-dt*3);this.punch=Math.max(0,this.punch-dt);this.shake=Math.max(0,this.shake-dt*3);
      if(this.hp<=0){this.fall=Math.min(1,this.fall+dt*1.2);if(this.fall>=1&&!this.end){this.end=this.t}if(this.end&&this.t-this.end>1.4)this.done=true;return}
      this.mcd-=dt;if(this.mcd<=0){this.mcd=rand(1.4,2.2);const m=ps.m[Math.floor(rand(0,ps.m.length))];m.hop=.4;setTimeout(()=>this.dmg(),300)}
      if(this.t>22)this.hp=0},
    dmg(){if(this.hp<=0)return;this.hp--;this.hit=1;this.shake=1;noise(.3,180,.45,"lowpass");burst(ctx,mon.x,mon.y-60,["#cfd8e0","#9aa7b4","#fff"],16,200);if(this.hp<=0){noise(1,120,.5,"lowpass");sfx.yay();burst(ctx,mon.x,mon.y-40,CONF,40,240);this.snapAt=this.t+.3}},
    press(){if(this.punch>0||this.hp<=0)return;this.punch=.5;setTimeout(()=>this.dmg(),280)},
    under(g){for(let i=0;i<14;i++){const x=P.x-180+(i%7)*60,y=P.y+70+Math.floor(i/7)*40;g.fillStyle="rgba(0,0,0,.25)";g.fillRect(x+3,y+3,22,18);g.fillStyle=["#e6dccc","#cfd8e0","#f0d7c8"][i%3];g.fillRect(x,y,22,18)}},
    over(g){const sh=this.shake*6;g.save();g.translate(Math.sin(this.t*70)*sh,0);
      const f=this.fall;g.save();g.translate(mon.x,mon.y);g.rotate(f*1.3);g.globalAlpha=1-Math.max(0,f-.6)*2.5;const k=this.hit;g.fillStyle=k>.5?"#fff":"#7b5ea7";g.strokeStyle=C.ink;g.lineWidth=3;g.beginPath();for(let i=0;i<14;i++){const a=-Math.PI/2+i/14*Math.PI*2,r=(i%2?42:56)*(1+k*.1);g.lineTo(Math.cos(a)*r,-60+Math.sin(a)*r*1.1)}g.closePath();g.fill();g.stroke();
      g.fillStyle="#fff";g.beginPath();g.arc(-14,-70,9,0,7);g.arc(14,-70,9,0,7);g.fill();g.fillStyle=C.ink;g.beginPath();g.arc(-16,-70,4,0,7);g.arc(12,-70,4,0,7);g.fill();g.strokeStyle=C.ink;g.lineWidth=3;g.beginPath();g.moveTo(-14,-44);for(let i=0;i<6;i++)g.lineTo(-14+i*6,-44+(i%2?6:0));g.stroke();g.restore();
      for(let i=0;i<8;i++){g.fillStyle=i<this.hp?C.shu:"rgba(255,255,255,.25)";g.beginPath();g.arc(mon.x-42+i*12,mon.y-150,4,0,7);g.fill()}
      if(this.punch>0){const u=1-this.punch/.5,k=u<.45?-u/.45*.3:u<.6?(u-.45)/.15*1.3-.3:1-(u-.6)/.4;drawHand(g,ps.pl.x+30+k*60,ps.pl.y-60,"r",14)}
      g.restore()}};
  return s;},

};
function drive(ctx,dest){
  const s={screen:true,dur:15,ps:baseP(ctx),fl:0,fw:[],stars:Array.from({length:80},()=>({x:Math.random(),y:Math.random()*.6,r:Math.random()*1.4+.4})),snapAt:null,
    update(dt){this.t+=dt;this.fl=Math.max(0,this.fl-dt*2);if(this.t>7.6&&this.snapAt===null)this.snapAt=10;if(this.t>15)this.done=true;
      for(const f of this.fw)f.t+=dt;this.fw=this.fw.filter(f=>f.t<1.6);
      if(this.t>0.2&&!this.eng){this.eng=1;for(let i=0;i<20;i++)noise(.4,110,.12,"lowpass",1,i*.35)}},
    press(){if(this.t<7){this.fl=1;tone([392,330],.18,"square",.05,.0)}else if(dest==="park"){this.fw.push({x:rand(.2,.8),y:rand(.12,.35),t:0,c:CONF[Math.floor(rand(0,6))]});noise(.4,200,.4,"lowpass",1,.3)}else{noise(1,700,.15,"lowpass");this.fw.push({x:rand(.55,.9),y:rand(.62,.8),t:0,c:"#fff"})}},
    screenDraw(g,W,H){const t=this.t;
      if(t<7.2){// 走る
        const k=Math.max(0,Math.min(1,(t-2.4)/4.4));
        const sky=g.createLinearGradient(0,0,0,H);if(dest==="cape"){sky.addColorStop(0,mix("#05060c","#3b2a6b",k));sky.addColorStop(1,mix("#05060c","#f08a5d",k))}else{sky.addColorStop(0,"#05060c");sky.addColorStop(1,mix("#05060c","#1c2350",k))}
        g.fillStyle=sky;g.fillRect(0,0,W,H);
        // 道
        const rw=Math.min(W*.34,240);g.fillStyle=`rgba(60,60,70,${.5+k*.3})`;g.fillRect(W/2-rw/2,0,rw,H);
        g.fillStyle=`rgba(255,255,255,${.35+k*.4})`;const off=(t*620)%80;for(let y=-80+off;y<H;y+=80)g.fillRect(W/2-3,y,6,40);
        // 両わきを 流れる 木
        for(let i=0;i<14;i++){const y=((i*137+t*620)%(H+200))-100;for(const sd of[-1,1]){const x=W/2+sd*(rw/2+40+(i*53%90));g.fillStyle=dest==="cape"?mix("#000000","#2d3d2a",k):"#04070a";g.beginPath();g.arc(x,y,26+(i%3)*8,0,7);g.fill()}}
        if(dest==="park"&&k>0){for(let i=0;i<20;i++){const y=((i*97+t*300)%(H+60))-30;g.fillStyle=`rgba(255,220,120,${k*.7})`;g.fillRect(i%2?W/2-rw/2-80-(i*31%120):W/2+rw/2+60+(i*31%120),y,4,4)}}
        g.save();g.translate(W/2,H*.68);g.rotate(-Math.PI/2);g.scale(1.6,1.6);drawCar(g,0,0,0,true);g.restore();
        if(this.fl>0){g.fillStyle=`rgba(255,250,210,${this.fl*.35})`;g.fillRect(0,0,W,H)}
        const fade=Math.max(0,(t-6.6)/.6);if(fade>0){g.fillStyle=`rgba(0,0,0,${fade})`;g.fillRect(0,0,W,H)}
        return}
      const a=Math.min(1,(t-7.2)/1.2);
      if(dest==="cape"){const sky=g.createLinearGradient(0,0,0,H*.62);sky.addColorStop(0,"#3b2a6b");sky.addColorStop(.55,"#e46a6a");sky.addColorStop(1,"#ffbe76");g.fillStyle=sky;g.fillRect(0,0,W,H);
        g.fillStyle="#ffe08a";g.beginPath();g.arc(W*.66,H*.62,H*.1,Math.PI,0);g.fill();
        const sea=g.createLinearGradient(0,H*.62,0,H);sea.addColorStop(0,"#d9707a");sea.addColorStop(1,"#3a3f7a");g.fillStyle=sea;g.fillRect(0,H*.62,W,H);
        g.strokeStyle="rgba(255,224,138,.8)";g.lineWidth=3;for(let i=0;i<12;i++){const y=H*.64+i*i*2.2,w=(60-i*3)*(1+Math.sin(t*2+i)*.2);g.beginPath();g.moveTo(W*.66-w,y);g.lineTo(W*.66+w,y);g.stroke()}
        // 崖と灯台
        g.fillStyle="#2a2440";g.beginPath();g.moveTo(0,H*.7);g.lineTo(W*.36,H*.72);g.quadraticCurveTo(W*.42,H*.8,W*.4,H);g.lineTo(0,H);g.fill();
        g.fillStyle="#f4ecd8";g.fillRect(W*.08,H*.44,22,H*.27);g.fillStyle=C.shu;g.fillRect(W*.08,H*.5,22,12);g.fillRect(W*.08,H*.6,22,12);g.fillStyle="#ffe08a";g.fillRect(W*.08-2,H*.42,26,10);
        const lb=g.createRadialGradient(W*.08+11,H*.43,2,W*.08+11,H*.43,120);lb.addColorStop(0,"rgba(255,240,180,.6)");lb.addColorStop(1,"rgba(255,240,180,0)");g.fillStyle=lb;g.fillRect(0,0,W*.4,H*.7);
        sitters(g,ctx,W*.2,H*.72,W);
        for(const f of this.fw){g.fillStyle=`rgba(255,255,255,${1-f.t/1.6})`;for(let i=0;i<6;i++){g.beginPath();g.arc(f.x*W+Math.cos(i)*f.t*40,f.y*H+Math.sin(i)*f.t*6,2,0,7);g.fill()}}
      }else{g.fillStyle="#0c1030";g.fillRect(0,0,W,H);for(const s of this.stars){g.fillStyle=`rgba(255,255,255,${.4+.4*Math.sin(t*3+s.x*50)})`;g.beginPath();g.arc(s.x*W,s.y*H,s.r,0,7);g.fill()}
        const cx=W*.62,cy=H*.42,R=Math.min(W,H)*.3;g.strokeStyle="#c9d4ff";g.lineWidth=3;g.beginPath();g.arc(cx,cy,R,0,7);g.stroke();
        for(let i=0;i<12;i++){const an=i/12*Math.PI*2+t*.25;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+Math.cos(an)*R,cy+Math.sin(an)*R);g.stroke();g.fillStyle=["#ff8fb1","#fff27a","#9fe0ff","#c8ff9a"][i%4];g.beginPath();g.roundRect(cx+Math.cos(an)*R-9,cy+Math.sin(an)*R-4,18,16,5);g.fill()}
        g.strokeStyle="#c9d4ff";g.lineWidth=5;g.beginPath();g.moveTo(cx-R*.5,H*.95);g.lineTo(cx,cy);g.lineTo(cx+R*.5,H*.95);g.stroke();
        for(let i=0;i<30;i++){g.fillStyle=`hsl(${i*37},90%,${60+20*Math.sin(t*6+i)}%)`;g.beginPath();g.arc(W*.08+i*W*.03,H*.86+Math.sin(i)*6,3,0,7);g.fill()}
        g.fillStyle="#141838";g.fillRect(0,H*.88,W,H);
        for(const f of this.fw){const r=f.t*110;for(let i=0;i<24;i++){const an=i/24*Math.PI*2;g.fillStyle=f.c;g.globalAlpha=Math.max(0,1-f.t/1.6);g.beginPath();g.arc(f.x*W+Math.cos(an)*r,f.y*H+Math.sin(an)*r+f.t*f.t*20,2.6,0,7);g.fill()}g.globalAlpha=1}
        sitters(g,ctx,W*.16,H*.9,W);}
      if(a<1){g.fillStyle=`rgba(0,0,0,${1-a})`;g.fillRect(0,0,W,H)}
    }};
  return s;
}
function sitters(g,ctx,x,y,W){const k=Math.min(2.2,W/500);g.save();g.translate(x,y);g.scale(k,k);drawMimeri(g,0,0,PLAYER_LOOK,{lx:.8,ly:-.4,noShadow:true});ctx.looks.forEach((L,i)=>drawMimeri(g,26+i*24,0,L,{lx:.8,ly:-.4,noShadow:true}));g.restore()}
function mix(a,b,t){const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));const A=p(a),B=p(b);return`rgb(${A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(",")})`}
function paddle(g,x,y,fill){g.fillStyle=C.shu;g.strokeStyle=C.ink;g.lineWidth=1.5;g.beginPath();g.arc(x,y-6,7,0,7);g.fill();g.stroke();g.fillStyle=C.woodD;g.fillRect(x-1.5,y-1,3,7);drawHand(g,x,y+5,fill,4.5)}
function dart(g,x,y,c){g.strokeStyle=c;g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(x+6,y+10);g.stroke();g.fillStyle=c;g.beginPath();g.moveTo(x+6,y+10);g.lineTo(x+11,y+11);g.lineTo(x+7,y+15);g.fill()}
function mikan(g,x,y){g.fillStyle="#f5a623";g.strokeStyle="#c27712";g.lineWidth=1.5;g.beginPath();g.arc(x,y,7,0,7);g.fill();g.stroke();g.fillStyle="#4fae5a";g.beginPath();g.ellipse(x+2,y-7,3,1.6,.4,0,7);g.fill()}
function pom(g,x,y,c){g.strokeStyle=c;g.lineWidth=3;g.lineCap="round";g.beginPath();for(let i=0;i<14;i++){const a=i/14*7;g.moveTo(x,y);g.lineTo(x+Math.cos(a)*10,y+Math.sin(a)*10)}g.stroke()}
