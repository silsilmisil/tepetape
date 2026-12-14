// TepeBox 惑星：コード（seed）から、毎回同じ小さな星を作る
import * as THREE from "three";
import {ITEMS,hashStr,rng,tree,bush,flower,wall,castle,mat,sph,cyl,box,cap,cone,makeKid} from "./world.js?v=0.2.0";
export {hashStr};

export const PR=13;                 // 惑星の半径
const Y=new THREE.Vector3(0,1,0);

function randDir(rand){const u=rand()*2-1,a=rand()*Math.PI*2,s=Math.sqrt(1-u*u);return new THREE.Vector3(s*Math.cos(a),u,s*Math.sin(a))}

export function makePlanet(scene,code){
  const rand=rng(hashStr(code||"DEMO"));
  const group=new THREE.Group();scene.add(group);
  const world=new THREE.Group();group.add(world);       // 地形と飾り（クリック判定用）
  const crystals=new THREE.Group();group.add(crystals); // 声のクリスタル

  // ---------- 地形（丘・山・池） ----------
  const hills=[];
  hills.push({d:randDir(rand),A:2.3,w:.36});                 // 大きな山
  for(let i=0;i<7;i++)hills.push({d:randDir(rand),A:.4+rand()*.9,w:.2+rand()*.25});
  const pondD=randDir(rand);
  hills.push({d:pondD,A:-1.4,w:.2,pond:true});
  const H=d=>{let h=0;for(const k of hills){const c=d.dot(k.d);h+=k.A*Math.exp(-2*(1-c)/(k.w*k.w))}return h};
  const surf=d=>d.clone().normalize().multiplyScalar(PR+H(d.clone().normalize()));

  const geo=new THREE.IcosahedronGeometry(1,40);
  const pos=geo.attributes.position,v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).normalize();const r=PR+H(v);pos.setXYZ(i,v.x*r,v.y*r,v.z*r)}
  // 面ごとに色（低いと砂、高いと明るい草、山頂は白っぽく）
  const col=new Float32Array(pos.count*3),c=new THREE.Color();
  const G1=new THREE.Color("#8fca5a"),G2=new THREE.Color("#7cbc4c"),G3=new THREE.Color("#a5d86a"),SAND=new THREE.Color("#ecd294"),PEAK=new THREE.Color("#f3efe0"),ROCK=new THREE.Color("#b9a98e");
  for(let f=0;f<pos.count;f+=3){
    v.set(0,0,0);for(let k=0;k<3;k++)v.add(new THREE.Vector3().fromBufferAttribute(pos,f+k));
    const h=v.length()/3-PR;const n=rand();
    c.copy(n<.33?G1:n<.66?G2:G3);
    if(h<-.35)c.lerp(SAND,Math.min(1,(-.35-h)*2.5));
    if(h>1.1)c.lerp(ROCK,Math.min(1,(h-1.1)*.7));
    if(h>1.9)c.lerp(PEAK,Math.min(1,(h-1.9)*1.5));
    for(let k=0;k<3;k++)c.toArray(col,(f+k)*3);
  }
  geo.setAttribute("color",new THREE.BufferAttribute(col,3));geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  ground.receiveShadow=true;ground.castShadow=true;world.add(ground);

  // 池の水
  const water=new THREE.Mesh(new THREE.SphereGeometry(PR-.75,48,12,0,Math.PI*2,0,.27),
    new THREE.MeshStandardMaterial({color:"#6cc3e8",roughness:.15,metalness:.05,transparent:true,opacity:.85}));
  water.quaternion.setFromUnitVectors(Y,pondD);water.receiveShadow=true;world.add(water);

  // ---------- 置き方 ----------
  const colliders=[],trees=[],taken=[];
  const free=(d,r)=>taken.every(t=>PR*Math.acos(Math.min(1,d.dot(t.d)))>t.r+r);
  taken.push({d:pondD,r:3.2});
  function place(obj,d,spin=rand()*Math.PI*2,sink=.06){
    obj.position.copy(d).multiplyScalar(PR+H(d)-sink);
    obj.quaternion.setFromUnitVectors(Y,d).multiply(new THREE.Quaternion().setFromAxisAngle(Y,spin));
    obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    world.add(obj);return obj;
  }
  function findSpot(r,tries=200,test){for(let t=0;t<tries;t++){const d=randDir(rand);if(free(d,r)&&(!test||test(d)))return d}return null}

  // 大きな木（ひとつ）
  {const d=findSpot(4,300,d=>H(d)<1);if(d){
    const t=tree(rand,2.6);place(t,d,undefined,.3);trees.push({obj:t,d,big:true});
    colliders.push({d,r:1.1});taken.push({d,r:3.4});}}
  // お城（小さめ）
  {const d=findSpot(4,300,d=>H(d)<.8&&H(d)>-.2);if(d){
    const cs=castle();cs.scale.setScalar(.5);place(cs,d,undefined,.15);
    // 塔と壁のぶつかり（ローカル座標を球面へ）
    for(const lx of[0,-1.5,-2.5,-3.5,-4.5]){const p=new THREE.Vector3(lx,0,0).applyQuaternion(cs.quaternion).add(cs.position).normalize();colliders.push({d:p,r:lx?.55:1.1})}
    taken.push({d,r:4})}}
  // 石垣
  for(let i=0;i<4;i++){const d=findSpot(2.6);if(!d)continue;const len=3+rand()*3;const w=wall(len,rand);place(w,d);
    for(let s=-len/2;s<=len/2;s+=.8){const p=new THREE.Vector3(s+.45,0,0).applyQuaternion(w.quaternion).add(w.position).normalize();colliders.push({d:p,r:.5})}
    taken.push({d,r:len/2+.6})}
  // 岩
  const ROCKC=["#a8a39b","#9a958e","#b8b2a8"];
  for(let i=0;i<10;i++){const d=findSpot(1.2);if(!d)continue;const s=.5+rand()*1.1;
    const m=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),mat(ROCKC[i%3],{flatShading:true,roughness:.95}));m.scale.y=.75;m.position.y=s*.4;
    const g=new THREE.Group();g.add(m);place(g,d,undefined,.1);colliders.push({d,r:s*.85});taken.push({d,r:s+.3})}
  // 飾りのアイテム（隠し場所になる）
  const order=[...ITEMS.keys()].sort(()=>rand()-.5).slice(0,9);
  for(const idx of order){const d=findSpot(1.8);if(!d)continue;const o=ITEMS[idx].make();place(o,d);colliders.push({d,r:ITEMS[idx].r});taken.push({d,r:ITEMS[idx].r+.8})}
  // 木
  for(let i=0;i<24;i++){const d=findSpot(1.5);if(!d)continue;const t=tree(rand,.75+rand()*.55);place(t,d);trees.push({obj:t,d});colliders.push({d,r:.42});taken.push({d,r:1.3})}
  // しげみ
  for(let i=0;i<16;i++){const d=findSpot(1.1);if(!d)continue;const b=bush(rand,.9+rand()*.4);place(b,d);colliders.push({d,r:.75});taken.push({d,r:1})}
  // 花（ぶつからない）
  for(let i=0;i<220;i++){const d=randDir(rand);if(H(d)<-.5)continue;place(flower(rand),d,undefined,0)}

  // スタート地点（池から一番遠く、空いている場所）
  let start=pondD.clone().negate();
  if(!free(start,1.5)){const s=findSpot(1.5,400);if(s)start=s}

  return {group,world,crystals,ground,H,surf,colliders,trees,start,pondD};
}

// ---------- クリスタル ----------
const CRYS=["#9fe8ff","#ffb3e0","#c9b8ff","#b8ffd8","#ffe7a3"];
export function makeCrystal(seed=0,ghost=false){
  const g=new THREE.Group();
  const cl=CRYS[seed%CRYS.length];
  const m=new THREE.MeshStandardMaterial({color:cl,emissive:cl,emissiveIntensity:ghost?.25:.45,roughness:.12,metalness:.1,
    transparent:true,opacity:ghost?.35:.88,flatShading:true,depthWrite:!ghost});
  const main=new THREE.Mesh(new THREE.OctahedronGeometry(.5,0),m);main.scale.set(1,2,1);main.position.y=.95;
  const s1=new THREE.Mesh(new THREE.OctahedronGeometry(.28,0),m);s1.scale.set(1,1.8,1);s1.position.set(.42,.5,.1);s1.rotation.z=-.5;
  const s2=new THREE.Mesh(new THREE.OctahedronGeometry(.22,0),m);s2.scale.set(1,1.8,1);s2.position.set(-.35,.42,-.15);s2.rotation.z=.6;
  g.add(main,s1,s2);
  if(!ghost)g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  // 根もとのリング（ポインター用）
  if(ghost){const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.75,32),new THREE.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;g.add(ring)}
  g.userData.mat=m;
  return g;
}
// 割れたあとのかけら
export function makeShards(seed=0){
  const g=new THREE.Group();const cl=CRYS[seed%CRYS.length];
  const m=new THREE.MeshStandardMaterial({color:cl,emissive:cl,emissiveIntensity:.15,roughness:.2,transparent:true,opacity:.7,flatShading:true});
  for(let i=0;i<5;i++){const s=new THREE.Mesh(new THREE.TetrahedronGeometry(.12+((seed*7+i*13)%5)*.03),m);
    const a=i*1.3+seed;s.position.set(Math.cos(a)*.35,.06,Math.sin(a)*.35);s.rotation.set(a,a*2,a*.5);g.add(s)}
  return g;
}

// ---------- ハンマーを持った子 ----------
export function makeHero(){
  const k=makeKid();
  const piv=new THREE.Group();piv.position.set(.42,.82,0);piv.rotation.order="ZXY";k.userData.body.add(piv);
  const h=new THREE.Group();piv.add(h);
  h.add(cyl(.06,.07,1.7,"#c58b5a",0,.85,0,10));                  // 柄
  const head=new THREE.Group();head.position.y=1.85;h.add(head);
  const hd=cyl(.42,.42,1.1,"#ef4b4b",0,0,0,24);hd.rotation.z=Math.PI/2;head.add(hd);   // ピコピコハンマー風
  for(const s of[-1,1]){const cp=cyl(.44,.44,.18,"#ffcf4a",s*.6,0,0,24);cp.rotation.z=Math.PI/2;head.add(cp)}
  head.add(cyl(.1,.1,.3,"#ffcf4a",0,-.35,0,12));
  h.traverse(o=>{if(o.isMesh)o.castShadow=true});
  k.userData.arms[1].visible=false;   // 右うではハンマーの柄でかくれる
  k.userData.hammer=piv;
  return k;
}
