// TepeBox ワールド生成：コード（seed）から、毎回同じ3Dの世界を作る
import * as THREE from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

export const WORLD = 26;           // 半径（歩ける範囲は円形）

// ---------- 乱数（コードから同じ並びを作る） ----------
export function hashStr(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return h>>>0}
export function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// ---------- 素材 ----------
const MATS=new Map();
export function mat(c,o={}){
  const k=c+JSON.stringify(o);
  if(!MATS.has(k))MATS.set(k,new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.62,metalness:0},o)));
  return MATS.get(k);
}
const flat=c=>mat(c,{flatShading:true,roughness:.9});
function mesh(geo,m,x=0,y=0,z=0){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o}
const box=(w,h,d,c,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat(c),x,y,z);
const rbox=(w,h,d,c,x,y,z)=>mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(w,h,d)*.22),mat(c),x,y,z);
const sph=(r,c,x,y,z,sx=1,sy=1,sz=1)=>{const o=mesh(new THREE.SphereGeometry(r,24,16),mat(c),x,y,z);o.scale.set(sx,sy,sz);return o};
const cyl=(rt,rb,h,c,x,y,z,seg=24)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat(c),x,y,z);
const cone=(r,h,c,x,y,z,seg=24)=>mesh(new THREE.ConeGeometry(r,h,seg),mat(c),x,y,z);
const tor=(r,t,c,x,y,z)=>mesh(new THREE.TorusGeometry(r,t,10,28),mat(c),x,y,z);
const cap=(r,l,c,x,y,z)=>mesh(new THREE.CapsuleGeometry(r,l,6,14),mat(c),x,y,z);
const G=(...ch)=>{const g=new THREE.Group();ch.forEach(c=>g.add(c));return g};
const rot=(o,x=0,y=0,z=0)=>{o.rotation.set(x,y,z);return o};

// ---------- アイテム（24種類。動かない） ----------
export const ITEMS=[
  {name:"ラジオ",r:.9,make(){return G(
    rbox(1.5,.95,.65,"#e8604c",0,.5,0),
    rot(cyl(.3,.3,.06,"#5b4a48",-.35,.52,.33),Math.PI/2),
    rot(cyl(.12,.12,.08,"#f6e3b4",.4,.62,.33),Math.PI/2),
    box(.5,.12,.05,"#f6e3b4",.35,.32,.33),
    rot(cyl(.025,.025,1.1,"#c9c9c9",.55,1.35,-.1,8),0,0,-.45),
    rot(tor(.32,.05,"#5b4a48",0,1.0,0),0,0,0))}},
  {name:"プレゼントばこ",r:.8,make(){return G(
    box(1.1,1.0,1.1,"#5aa9e6",0,.5,0),box(1.14,.25,1.14,"#4a8fcc",0,1.0,0),
    box(.2,1.06,1.16,"#ffd34e",0,.53,0),box(1.16,1.06,.2,"#ffd34e",0,.53,0),
    rot(tor(.2,.07,"#ffd34e",-.18,1.25,0),0,Math.PI/2,.6),rot(tor(.2,.07,"#ffd34e",.18,1.25,0),0,Math.PI/2,-.6))}},
  {name:"いぬ",r:.9,make(){return G(
    sph(.5,"#d99a5b",0,.62,-.1,1,1.05,1.15),sph(.42,"#d99a5b",0,1.25,.25),
    sph(.2,"#f3d2a8",0,1.15,.6,1.1,.8,1),sph(.08,"#2a2020",0,1.22,.78),
    sph(.18,"#8a5a34",-.38,1.32,.15,.5,1.2,.8),sph(.18,"#8a5a34",.38,1.32,.15,.5,1.2,.8),
    sph(.06,"#2a2020",-.15,1.35,.6),sph(.06,"#2a2020",.15,1.35,.6),
    cyl(.1,.1,.5,"#d99a5b",-.22,.25,.3,10),cyl(.1,.1,.5,"#d99a5b",.22,.25,.3,10),
    rot(cap(.07,.4,"#d99a5b",0,.8,-.75),-.9),sph(.2,"#e85d6a",0,.95,.45,1.1,.3,.6))}},
  {name:"ピザ",r:.95,make(){const g=G(cyl(.95,.95,.12,"#e8b65a",0,.08,0,36),cyl(.82,.82,.04,"#d9483a",0,.16,0,36),cyl(.78,.78,.03,"#ffe7a0",0,.19,0,36));
    for(let i=0;i<7;i++){const a=i*0.9,r=i?.5:0;g.add(cyl(.13,.13,.04,"#b5302a",Math.cos(a)*r,.22,Math.sin(a)*r,16))}
    for(let i=0;i<5;i++){const a=i*1.3+.4;g.add(rot(box(.14,.03,.05,"#4f9a4a",Math.cos(a)*.35,.23,Math.sin(a)*.35),0,a))}return g}},
  {name:"ポスト",r:.6,make(){return G(cyl(.45,.45,1.4,"#e04a3c",0,.7,0),sph(.45,"#e04a3c",0,1.4,0,1,.5,1),box(.5,.08,.1,"#3a2a2a",0,1.15,.43),box(.4,.12,.05,"#fff",0,.85,.45))}},
  {name:"くまのぬいぐるみ",r:.8,make(){return G(
    sph(.55,"#c58b5a",0,.6,0,1,1.05,.9),sph(.3,"#f0cfa4",0,.6,.4,1,1.1,.5),sph(.45,"#c58b5a",0,1.35,0),
    sph(.17,"#c58b5a",-.35,1.7,0),sph(.17,"#c58b5a",.35,1.7,0),sph(.16,"#f0cfa4",0,1.27,.38,1.2,.9,.8),
    sph(.06,"#2a2020",-.15,1.43,.4),sph(.06,"#2a2020",.15,1.43,.4),sph(.05,"#2a2020",0,1.32,.52),
    sph(.18,"#c58b5a",-.55,.75,.15),sph(.18,"#c58b5a",.55,.75,.15),sph(.2,"#c58b5a",-.3,.15,.35),sph(.2,"#c58b5a",.3,.15,.35),
    rot(tor(.12,.05,"#e85d6a",0,1.0,.35),Math.PI/2))}},
  {name:"ギター",r:.8,make(){const g=G(sph(.55,"#e89a3c",0,.55,0,1,1,.35),sph(.42,"#e89a3c",0,1.15,0,1,1,.35),rot(cyl(.16,.16,.22,"#3a2a2a",0,1.0,.12),Math.PI/2),
    box(.16,1.3,.1,"#6b4a2a",0,1.9,0),box(.3,.4,.1,"#3a2a2a",0,2.7,0),box(.4,.06,.05,"#2a2020",0,.55,.2));g.rotation.z=.25;return g}},
  {name:"ケーキ",r:.85,make(){const g=G(cyl(.85,.85,.5,"#fff4ea",0,.25,0,36),cyl(.86,.86,.08,"#f7a8c0",0,.5,0,36),cyl(.6,.6,.4,"#fff4ea",0,.72,0,36),cyl(.61,.61,.07,"#f7a8c0",0,.93,0,36),
    cyl(.04,.04,.4,"#7fc4f0",0,1.15,0,8),sph(.06,"#ffcf4a",0,1.4,0,.8,1.4,.8));
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;g.add(sph(.11,"#e0363f",Math.cos(a)*.42,1.02,Math.sin(a)*.42))}return g}},
  {name:"かさ",r:.9,make(){const g=G(rot(cone(1.1,.6,"#8a6fd6",0,.9,0,8),0,.2),cyl(.04,.04,1.6,"#5b4a48",0,.6,0,8),rot(tor(.12,.04,"#5b4a48",.12,-.15,0),0,0,Math.PI));g.rotation.set(.9,0,.4);g.position.y=.3;return G(g)}},
  {name:"テレビ",r:.9,make(){return G(rbox(1.5,1.15,.9,"#7fbf8a",0,.85,0),box(1.05,.8,.05,"#2f3a4a",-.12,.88,.45),sph(.08,"#f6e3b4",.6,1.1,.45),sph(.08,"#f6e3b4",.6,.85,.45),
    cyl(.05,.05,.3,"#5b4a48",-.5,.15,0,8),cyl(.05,.05,.3,"#5b4a48",.5,.15,0,8),
    rot(cyl(.02,.02,.8,"#c9c9c9",-.25,1.7,0,6),0,0,.5),rot(cyl(.02,.02,.8,"#c9c9c9",.25,1.7,0,6),0,0,-.5))}},
  {name:"でんわ",r:.75,make(){return G(rbox(1.1,.55,.9,"#f29bb4",0,.3,0),rot(cyl(.3,.3,.06,"#fff",0,.55,.2),.6),rot(tor(.22,.04,"#d97a95",0,.58,.2),.6+Math.PI/2),
    rot(cap(.13,.8,"#f29bb4",0,.75,-.15),0,0,Math.PI/2),sph(.17,"#f29bb4",-.5,.72,-.15),sph(.17,"#f29bb4",.5,.72,-.15))}},
  {name:"アヒル",r:.8,make(){return G(sph(.6,"#ffd84a",0,.55,0,1,.8,1.2),sph(.38,"#ffd84a",0,1.2,.35),sph(.17,"#ff8a3a",0,1.13,.72,1.2,.5,1),sph(.06,"#2a2020",-.16,1.3,.62),sph(.06,"#2a2020",.16,1.3,.62),sph(.2,"#ffd84a",0,.85,-.65,1,.8,1))}},
  {name:"キノコ",r:.8,make(){const g=G(cyl(.28,.34,.8,"#fff4e0",0,.4,0),sph(.9,"#e5484d",0,.85,0,1,.6,1));
    [[.4,1.25,.4],[-.5,1.2,.2],[.1,1.3,-.45],[-.2,1.35,.5],[.6,1.05,-.3]].forEach(p=>g.add(sph(.13,"#fff",...p,1,.5,1)));return g}},
  {name:"本のやま",r:.75,make(){return G(rot(box(1.2,.25,.85,"#4a7fd6",0,.13,0),0,.1),rot(box(1.1,.22,.8,"#e8604c",0,.37,0),0,-.15),rot(box(1.0,.28,.75,"#7fbf8a",0,.62,0),0,.25),rot(box(.9,.2,.7,"#ffd34e",0,.86,0),0,-.05))}},
  {name:"ベンチ",r:1.2,make(){return G(box(2.4,.12,.7,"#c58b5a",0,.6,0),box(2.4,.5,.1,"#c58b5a",0,1.0,-.33),
    box(.12,.6,.6,"#4a4a52",-1,.3,0),box(.12,.6,.6,"#4a4a52",1,.3,0))}},
  {name:"ビーチボール",r:.75,make(){const g=new THREE.Group();const cols=["#e5484d","#fff","#3fa7f0","#fff","#ffd34e","#fff"];
    cols.forEach((c,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.7,10,16,i*Math.PI/3,Math.PI/3),mat(c));m.castShadow=true;m.position.y=.7;g.add(m)});return g}},
  {name:"カセットテープ",r:.8,make(){return G(rot(G(box(1.4,.9,.18,"#ffcf4a",0,0,0),box(1.1,.35,.2,"#fff4e0",0,.15,0),rot(cyl(.13,.13,.22,"#3a2a2a",-.3,-.1,0),Math.PI/2),rot(cyl(.13,.13,.22,"#3a2a2a",.3,-.1,0),Math.PI/2)),-.35))}},
  {name:"じょうろ",r:.75,make(){return G(cyl(.45,.5,.9,"#4fb3a0",0,.45,0),rot(cyl(.06,.1,1.0,"#4fb3a0",.65,.75,0,10),0,0,-.9),cyl(.14,.06,.1,"#3d9988",1.05,1.08,0,10),rot(tor(.32,.06,"#3d9988",-.2,1.05,0),0,Math.PI/2))}},
  {name:"金魚ばち",r:.7,make(){const g=G(mesh(new THREE.SphereGeometry(.7,28,20),mat("#cfefff",{transparent:true,opacity:.38,roughness:.05}),0,.7,0),
    mesh(new THREE.SphereGeometry(.62,24,16,0,Math.PI*2,Math.PI*.42,Math.PI*.58),mat("#7fc4f0",{transparent:true,opacity:.5}),0,.7,0),
    sph(.14,"#ff7a3a",.1,.6,0,1.3,1,.6),cone(.09,.18,"#ff7a3a",-.12,.6,0,8),cyl(.4,.45,.08,"#e8d6c0",0,.04,0));g.children[4].rotation.z=Math.PI/2;return g}},
  {name:"うえきばち",r:.7,make(){const g=G(cyl(.5,.38,.7,"#d97a4a",0,.35,0),cyl(.53,.53,.12,"#c96a3a",0,.7,0),cyl(.45,.45,.05,"#6b4a2a",0,.72,0));
    [["#f29bb4",-.15,0],["#ffd34e",.2,.1],["#8a6fd6",0,-.2]].forEach(([c,x,z],i)=>{g.add(cyl(.03,.03,.7,"#4f9a4a",x,1.05+i*.05,z,6));g.add(sph(.17,c,x,1.42+i*.05,z,1,.6,1));g.add(sph(.07,"#fff4e0",x,1.48+i*.05,z))});return g}},
  {name:"ハンバーガー",r:.85,make(){return G(sph(.8,"#e8a84a",0,.15,0,1,.3,1),cyl(.82,.82,.18,"#7a4a2a",0,.38,0,32),rot(cyl(.9,.9,.05,"#7fcf5a",0,.5,0,10),0,.3),cyl(.85,.85,.06,"#ffcf4a",0,.55,0,4),sph(.8,"#e8a84a",0,.6,0,1,.55,1),
    sph(.05,"#fff4e0",.2,1.05,.2),sph(.05,"#fff4e0",-.25,1.0,.1),sph(.05,"#fff4e0",0,1.06,-.2))}},
  {name:"ロボット",r:.75,make(){return G(rbox(.9,.9,.7,"#a8b4c8",0,.75,0),rbox(.75,.6,.6,"#c8d2e0",0,1.5,0),sph(.1,"#4fd0ff",-.17,1.55,.3),sph(.1,"#4fd0ff",.17,1.55,.3),
    cyl(.03,.03,.3,"#7a8494",0,1.95,0,6),sph(.09,"#e5484d",0,2.1,0),box(.25,.5,.25,"#7a8494",-.25,.2,0),box(.25,.5,.25,"#7a8494",.25,.2,0),
    rot(cap(.1,.45,"#a8b4c8",-.6,.8,0),0,0,.3),rot(cap(.1,.45,"#a8b4c8",.6,.8,0),0,0,-.3),box(.35,.2,.05,"#ffcf4a",0,.8,.36))}},
  {name:"めざましどけい",r:.7,make(){return G(rot(cyl(.55,.55,.35,"#e5484d",0,.7,0,32),Math.PI/2),rot(cyl(.45,.45,.05,"#fff4e0",0,.7,.18,32),Math.PI/2),
    rot(box(.05,.32,.02,"#2a2020",0,.8,.22),0,0,0),rot(box(.05,.25,.02,"#2a2020",.08,.7,.22),0,0,-1.2),
    sph(.22,"#ffcf4a",-.35,1.25,0,1,.7,1),sph(.22,"#ffcf4a",.35,1.25,0,1,.7,1),cyl(.04,.04,.35,"#5b4a48",-.3,.15,0,6),cyl(.04,.04,.35,"#5b4a48",.3,.15,0,6))}},
  {name:"カエルのおきもの",r:.8,make(){return G(sph(.6,"#6fbf5a",0,.55,0,1.1,.85,1),sph(.25,"#fff",-.3,1.08,.15),sph(.25,"#fff",.3,1.08,.15),sph(.12,"#2a2020",-.3,1.1,.33),sph(.12,"#2a2020",.3,1.1,.33),
    rot(tor(.25,.04,"#3f7a3a",0,.62,.5),0,0,Math.PI),sph(.25,"#6fbf5a",-.45,.15,.35,1,.5,1.4),sph(.25,"#6fbf5a",.45,.15,.35,1,.5,1.4),sph(.4,"#d8f0b0",0,.45,.35,1,1,.5))}},
];

// ---------- 地面のテクスチャ（草と小道） ----------
function groundTexture(R,paths,rand){
  const S=1024,cv=document.createElement("canvas");cv.width=cv.height=S;const g=cv.getContext("2d");
  const W=(R+8)*2,toP=v=>(v/W+.5)*S;
  g.fillStyle="#8fca5a";g.fillRect(0,0,S,S);
  // 草のむら
  for(let i=0;i<900;i++){const x=rand()*S,y=rand()*S,r=6+rand()*30;g.fillStyle=["rgba(120,190,70,.35)","rgba(170,215,90,.3)","rgba(95,160,70,.28)","rgba(200,225,110,.22)"][i%4];g.beginPath();g.ellipse(x,y,r,r*.7,rand()*3,0,7);g.fill()}
  // 小道
  g.lineCap="round";g.lineJoin="round";
  for(const[w,c]of[[2.9,"rgba(190,160,90,.55)"],[2.3,"#e8cf8a"],[1.6,"#f1dca0"]]){
    g.strokeStyle=c;g.lineWidth=w/W*S;
    for(const p of paths){g.beginPath();p.forEach((q,i)=>i?g.lineTo(toP(q.x),toP(q.z)):g.moveTo(toP(q.x),toP(q.z)));g.stroke()}
  }
  for(let i=0;i<2500;i++){const x=rand()*S,y=rand()*S;g.fillStyle=rand()<.5?"rgba(255,255,230,.25)":"rgba(80,120,50,.18)";g.fillRect(x,y,2,2)}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

// ---------- 木・しげみ・石垣・お城 ----------
const LEAF=["#d9566e","#c4486a","#e8789a","#9a4a8a","#7a5ab0","#e88a5a","#5fae6a"];
export function tree(rand,s=1){
  const g=new THREE.Group();
  const h=2.2*s+rand()*1.2*s;
  const tr=cyl(.18*s,.3*s,h,"#6b4a3a",0,h/2,0,8);tr.rotation.z=(rand()-.5)*.15;g.add(tr);
  const c=LEAF[Math.floor(rand()*LEAF.length)];
  const n=4+Math.floor(rand()*4);
  // 手前で子どもを隠したときに透けるよう、木ごとに素材を持つ
  const mA=new THREE.MeshStandardMaterial({color:c,flatShading:true,roughness:.9,transparent:true});
  const mB=new THREE.MeshStandardMaterial({color:new THREE.Color(c).offsetHSL(0,0,-.08),flatShading:true,roughness:.9,transparent:true});
  g.userData.mats=[mA,mB];
  for(let i=0;i<n;i++){
    const r=(.9+rand()*.8)*s,a=rand()*6.28,d=i?rand()*1.1*s:0;
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),i%3===2?mB:mA);
    m.position.set(Math.cos(a)*d,h+(rand()-.2)*1.1*s,Math.sin(a)*d);m.castShadow=true;m.receiveShadow=true;g.add(m);
  }
  return g;
}
export function bush(rand,s=1){
  const g=new THREE.Group();const c=["#8a3a6a","#a8456e","#5f9a4a","#7a4a9a"][Math.floor(rand()*4)];
  for(let i=0;i<3+Math.floor(rand()*3);i++){const r=(.5+rand()*.5)*s,a=rand()*6.28,d=rand()*.7*s;
    const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),flat(c));m.position.set(Math.cos(a)*d,r*.7,Math.sin(a)*d);m.castShadow=true;g.add(m)}
  return g;
}
export function flower(rand){
  const g=new THREE.Group();const c=["#fff","#ffd34e","#f29bb4","#8a6fd6"][Math.floor(rand()*4)];
  g.add(cyl(.02,.02,.3,"#4f9a4a",0,.15,0,4));const h=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),mat(c));h.position.y=.32;g.add(h);return g;
}
export function wall(len,rand){
  const g=new THREE.Group();const h=1.1+rand()*.9;
  for(let y=0;y<h;y+=.42){
    for(let x=-len/2;x<len/2;x+=.9){
      if(y>0.5&&rand()<.18)continue;
      const c=new THREE.Color("#9a9690").offsetHSL(0,0,(rand()-.5)*.08);
      const b=mesh(new THREE.BoxGeometry(.86,.4,.7),mat(c.getStyle(),{roughness:.95}),x+.45+(y%0.84>0.4?.4:0),y+.2,0);
      g.add(b);
    }
  }
  return g;
}
export function castle(){
  const g=new THREE.Group();
  const brick="#f0a066",brick2="#f6c08a";
  g.add(box(3.6,7,3.6,brick,0,3.5,0));
  for(let y=.5;y<7;y+=1.0)g.add(box(3.66,.12,3.66,brick2,0,y,0));
  const roof=mesh(new THREE.ConeGeometry(3.1,3.2,4),mat("#8a8e98",{flatShading:true}),0,8.6,0);roof.rotation.y=Math.PI/4;g.add(roof);
  g.add(box(.6,.9,.1,"#3a3040",0,5.2,1.81),box(.6,.9,.1,"#3a3040",0,3.2,1.81));
  const w=box(9,3,1.4,brick,-6,1.5,0);g.add(w);
  for(let x=-10;x<-1.5;x+=1.1)g.add(box(.6,.6,1.4,brick,x,3.3,0));
  for(let y=.5;y<3;y+=1)g.add(box(9.04,.1,1.44,brick2,-6,y,0));
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  return g;
}

// ---------- ワールドを組み立てる ----------
export function buildWorld(scene,code){
  const rand=rng(hashStr(code||"DEMO"));
  const root=new THREE.Group();scene.add(root);
  const R=WORLD;
  const colliders=[];     // {x,z,r}
  const trees=[];
  const occupied=[];      // 置いた物（重ならないように）
  const free=(x,z,r)=>Math.hypot(x,z)<R-1.5&&occupied.every(o=>Math.hypot(o.x-x,o.z-z)>o.r+r);

  // アイテムの位置：真ん中（スタート）からはなして、ばらばらに
  const order=[...ITEMS.keys()].sort(()=>rand()-.5);
  const count=18;
  occupied.push({x:0,z:0,r:3});
  const placed=[];
  for(const idx of order){
    if(placed.length>=count)break;
    for(let t=0;t<200;t++){
      const a=rand()*Math.PI*2,d=5+Math.sqrt(rand())*(R-8);
      const x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(free(x,z,3.2)){placed.push({idx,x,z,ry:rand()*Math.PI*2});occupied.push({x,z,r:2.2});break}
    }
  }
  // 小道：真ん中から、角度順にアイテムをつなぐ
  const byAng=[...placed].sort((a,b)=>Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x));
  const paths=[];
  const wig=(a,b)=>{const pts=[];for(let i=0;i<=8;i++){const t=i/8,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;const k=Math.sin(t*Math.PI)*(rand()-.5)*2.5;pts.push({x:x+(b.z-a.z)/12*k,z:z-(b.x-a.x)/12*k})}return pts};
  const ring=byAng.map(p=>({x:p.x*.82,z:p.z*.82}));
  for(let i=0;i<ring.length;i++)paths.push(wig(ring[i],ring[(i+1)%ring.length]));
  for(let i=0;i<4;i++){const p=byAng[Math.floor(i*byAng.length/4)];paths.push(wig({x:0,z:0},{x:p.x*.82,z:p.z*.82}))}

  // 地面
  const ground=new THREE.Mesh(new THREE.PlaneGeometry((R+8)*2,(R+8)*2),new THREE.MeshStandardMaterial({map:groundTexture(R,paths,rand),roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;root.add(ground);
  const far=new THREE.Mesh(new THREE.CircleGeometry(140,48),new THREE.MeshStandardMaterial({color:"#86c057",roughness:1}));
  far.rotation.x=-Math.PI/2;far.position.y=-.02;root.add(far);

  // お城（すみっこ）
  const ca=rand()*Math.PI*2;
  const cs=castle();cs.position.set(Math.cos(ca)*(R+3),0,Math.sin(ca)*(R+3));cs.rotation.y=-ca+Math.PI/2;root.add(cs);

  // アイテム
  const items=[];
  for(const p of placed){
    const def=ITEMS[p.idx];const o=def.make();
    o.position.set(p.x,0,p.z);o.rotation.y=p.ry;
    o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
    root.add(o);
    items.push({idx:p.idx,name:def.name,obj:o,x:p.x,z:p.z,r:def.r});
    colliders.push({x:p.x,z:p.z,r:def.r});
  }

  // 石垣（道のそばに、いくつか）
  for(let i=0;i<7;i++){
    for(let t=0;t<60;t++){
      const a=rand()*Math.PI*2,d=7+rand()*(R-10),x=Math.cos(a)*d,z=Math.sin(a)*d,len=3+rand()*4;
      if(!free(x,z,len/2+1.2))continue;
      const w=wall(len,rand);w.position.set(x,0,z);const ry=rand()*Math.PI;w.rotation.y=ry;root.add(w);
      for(let s=-len/2;s<=len/2;s+=.8)colliders.push({x:x+Math.cos(ry)*s,z:z-Math.sin(ry)*s,r:.55});
      occupied.push({x,z,r:len/2+.5});break;
    }
  }
  // まわりを囲む木
  for(let i=0;i<46;i++){
    const a=i/46*Math.PI*2+rand()*.1,d=R+.5+rand()*3.5;
    const t=tree(rand,1+rand()*.5);t.position.set(Math.cos(a)*d,0,Math.sin(a)*d);t.rotation.y=rand()*6;root.add(t);trees.push({obj:t,x:t.position.x,z:t.position.z,o:1});
    if(rand()<.6){const b=bush(rand,1.2);b.position.set(Math.cos(a+.07)*(R-.3),0,Math.sin(a+.07)*(R-.3));root.add(b)}
  }
  // 中の木・しげみ
  for(let i=0;i<22;i++){
    for(let t=0;t<40;t++){
      const a=rand()*Math.PI*2,d=4+rand()*(R-5),x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(!free(x,z,1.6))continue;
      if(i%3===0){const b=bush(rand);b.position.set(x,0,z);root.add(b);colliders.push({x,z,r:.8});occupied.push({x,z,r:1.1})}
      else{const tr=tree(rand,.8+rand()*.5);tr.position.set(x,0,z);tr.rotation.y=rand()*6;root.add(tr);trees.push({obj:tr,x,z,o:1});colliders.push({x,z,r:.45});occupied.push({x,z,r:1.4})}
      break;
    }
  }
  // 小さい花
  for(let i=0;i<140;i++){const a=rand()*6.28,d=rand()*(R-1);const f=flower(rand);f.position.set(Math.cos(a)*d,0,Math.sin(a)*d);root.add(f)}

  return {root,items,colliders,trees,R};
}

// ---------- 歩く子 ----------
export function makeKid(){
  const g=new THREE.Group();
  const body=new THREE.Group();g.add(body);
  body.add(cap(.32,.35,"#ff8a5a",0,.62,0));
  body.add(sph(.36,"#ffe0c0",0,1.25,0));
  const hat=new THREE.Group();hat.add(sph(.38,"#3fa7f0",0,1.38,-.02,1,.7,1));hat.add(cyl(.42,.42,.04,"#3fa7f0",0,1.3,.12,24));hat.children[1].scale.z=1.1;body.add(hat);
  body.add(sph(.05,"#2a2020",-.13,1.25,.33),sph(.05,"#2a2020",.13,1.25,.33),sph(.07,"#ffb0a0",-.22,1.15,.28,1,.6,.5),sph(.07,"#ffb0a0",.22,1.15,.28,1,.6,.5));
  const legs=[-1,1].map(s=>{const l=cap(.1,.2,"#4a5a8a",s*.14,.2,0);body.add(l);return l});
  const arms=[-1,1].map(s=>{const a=cap(.08,.25,"#ff8a5a",s*.38,.7,0);a.rotation.z=s*.3;body.add(a);return a});
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  g.userData={body,legs,arms};
  g.scale.setScalar(1.3);
  return g;
}
export {sph,cyl,box,cap,cone,mesh,rbox};
