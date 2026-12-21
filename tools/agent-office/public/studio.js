// A small tabletop office. Y is up, +Z faces the open front of the room.
import * as T from "./three.js";
import { RoundedBoxGeometry } from "./rounded.js";

const scene = new T.Scene();
const canvas = document.querySelector("canvas");
const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const camera=new T.OrthographicCamera(-10,10,6,-6,.1,90);
const ink=0x243046, ivory=0xfff7de, pine=0x24685e, wood=0xd59665, lightWood=0xffcb8a, mint=0x54e9b7;
const palette=[0x18ad99,0xf17261,0x9675df,0xffb42b];
const roles=["dev","qa","review","po"];
const desks=[],robots=[];
const materials=new Map(), geometries=new Map();
function cached(cache,key,make){
  if(!cache.has(key))cache.set(key,make());
  return cache.get(key);
}
function mat(color){
  return color.isMaterial?color:cached(materials,color,()=>new T.MeshStandardMaterial({color,roughness:.54}));
}
function light(color){
  return cached(materials,"lit"+color,()=>new T.MeshBasicMaterial({color}));
}
function place(parent,node,x,y,z){
  parent.add(node);
  node.position.set(x,y,z);
  return node;
}
function group(parent,x,y,z){
  return place(parent,new T.Group(),x,y,z);
}
function mesh(parent,geometry,c,x,y,z){
  const obj=new T.Mesh(geometry,mat(c));
  obj.castShadow=!obj.material.isMeshBasicMaterial;
  obj.receiveShadow=true;
  return place(parent,obj,x,y,z);
}
function block(g,x,y,z,w,h,d,c,r=.04){
  const geo=cached(geometries,[w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d));
  return mesh(g,geo,c,x,y,z);
}
function round(g,x,y,z,r,h,c,bottom=r){
  const geo=cached(geometries,["c",r,h,bottom].join(),()=>new T.CylinderGeometry(r,bottom,h,24));
  return mesh(g,geo,c,x,y,z);
}
function studded(g,x,y,z,n,m,c,size=.55){
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)round(g,x+(i-(n-1)/2)*size,y,z+(j-(m-1)/2)*size,.15,.09,c);
}
function pot(g,x,y,z,scale=1){
  const p=group(g,x,y,z);
  p.scale.setScalar(scale);
  round(p,0,.29,0,.39,.58,ivory,.28);
  round(p,0,.57,0,.42,.13,ivory);
  round(p,0,.64,0,.34,.04,0x674239);
  for(let i=0;i<8;i++){
    const a=i*2.4, h=.7+i%3*.19;
    const leaf=group(p,0,.61,0);
    leaf.rotation.y=a;
    const stem=group(leaf,0,0,0);
    stem.rotation.z=.27+i%4*.23;
    block(stem,0,h/2,0,.26,h,.18,[0x238765,0x76c65c,0x36af7c][i%3],.08);
  }
}
function bookRow(g,x,y,z,count){
  for(let i=0;i<count;i++){
    const h=.52+i%3*.085;
    block(g,x+i*.22,y+h/2,z,.20,h,.47,[0xef7852,0x599bea,ivory,0x2fa495,0xf5b441][i%5],.015);
    block(g,x+i*.22,y+h*.72,z+.238,.14,.035,.01,ivory,0);
  }
}
const set=new T.Group();
scene.add(set);
function architecture(){
  // Brick foundation and offset planks.
  block(set,0,-.31,0,17.4,.65,10.55,0x3a5974,.19);
  block(set,0,-.12,0,17.35,.28,10.5,0xdf885a,.08);
  for(let row=0;row<13;row++){
    const z=-4.8+row*.8;
    const widths=row%2?[2.1,4.2,4.2,4.2,2.1]:[4.2,4.2,4.2,4.2];
    let x=-8.4;
    widths.forEach((w,i)=>{
      block(set,x+w/2,.035,z,w-.012,.095,.789,[0xecba86,0xf5c795,0xf8c08a,0xf4bd88][(row+i)%4],.017);
      x+=w;
    });
  }
  studded(set,0,.115,4.98,30,1,0xf4bd88);
  // A pastel wall, two picture windows and a little city beyond.
  block(set,0,2,-4.95,17.25,4,.38,0x8dc6c7,.07);
  block(set,0,4,-4.95,17.4,.18,.62,0x478692);
  studded(set,0,4.13,-4.95,31,1,0x5999a3);
  block(set,0,.34,-4.67,17,.5,.18,0xf6e6c5);
  for(const sign of [-1,1]){
    const x=sign*4.35;
    block(set,x,2.42,-4.72,4.95,2.69,.2,ivory);
    block(set,x,2.42,-4.59,4.65,2.45,.08,light(0x94d9fa));
    for(let j=0;j<9;j++){
      const h=.42+((j*13+sign*2+8)%7)*.10;
      const xx=x-2.03+j*.51;
      block(set,xx,1.21+h/2,-4.52,.49,h,.085,light(j%2?0x72a5c8:0x5996bb),0);
      for(let k=0;k<2;k++)block(set,xx-.1+k*.2,1.08+h,-4.47,.085,.1,.02,light(0xffedb2),0);
    }
    for(let k=-1;k<2;k++)block(set,x+sign*.82+k*.28,2.94,-4.48,.45,k===0?.43:.24,.08,light(0xfff9eb),.04);
    for(const dx of [-2.32,-.78,.78,2.32])block(set,x+dx,2.42,-4.37,.105,2.55,.15,ivory);
    block(set,x,2.63,-4.36,4.76,.085,.12,ivory);
    block(set,x,1.21,-4.39,5.04,.18,.62,ivory);
    // Short side walls leave the desk labels clear.
    block(set,sign*8.45,1.45,-3.20,.39,2.9,3.6,0x80b8bc);
    block(set,sign*8.45,2.93,-3.20,.48,.15,3.6,0x458391);
    studded(set,sign*8.45,3.04,-3.2,1,6,0x5296a1);
    pot(set,sign*7.56,.09,.12,1.18);
    pot(set,sign*7.65,.09,4.04,.78);
    const shelf=group(set,sign*7.47,.09,-4.04);
    block(shelf,0,1.46,-.23,1.52,2.96,.42,wood);
    for(const dx of [-.75,.75])block(shelf,dx,1.43,0,.11,2.86,.9,lightWood);
    for(let i=0;i<=3;i++){
      block(shelf,0,.12+.91*i,0,1.58,.12,.96,lightWood);
      if(i!==3)bookRow(shelf,-.54,.19+.91*i,.24,6);
    }
    pot(shelf,0,2.91,0,.59);
  }
  block(set,0,2.45,-4.58,3.12,2.19,.19,ink);
  block(set,0,2.45,-4.47,2.89,1.98,.07,0xf9f1dd);
  for(let i=0;i<3;i++){
    block(set,i*.88-.89,3.14,-4.395,.64,.09,.04,ink);
    for(let j=0;j<3-i;j++)block(set,i*.88-.89,2.8-j*.44,-4.397,.56,.32,.05,palette[(i+1)%4],.012);
  }
  // Low storage and reading nook.
  block(set,0,.56,-3.95,2.55,.93,1.03,wood);
  block(set,0,1.06,-3.95,2.68,.15,1.15,lightWood);
  for(let i=-1;i<=1;i++){
    block(set,i*.82,.56,-3.4,.78,.76,.12,ivory);
    block(set,i*.82,.7,-3.3,.25,.055,.11,ink);
  }
  pot(set,.87,1.14,-3.94,.63);
  bookRow(set,-1.05,1.14,-3.91,5);
  for(let i=0;i<4;i++){
    block(set,-7.58,.21+i*.19,2.65,.78,.17,.55,palette[i]).rotation.y=.14*i;
  }
  const stool=group(set,7.48,.12,2.65);
  round(stool,0,.36,0,.46,.62,0x128a8f);
  round(stool,0,.71,0,.49,.12,0x58c1be);
  studded(stool,0,.79,0,2,2,0x58c1be,.34);
}
function character(root,n){
  const g=group(root,.65,.09,-.72), c=palette[n];
  const hair=[0x342737,0xa1452c,0x474258,0x874422][n];
  const skin=[0xffc375,0xffcd94,0xb97450,0xffb469][n];
  // Rolling chair, torso and arms.
  round(g,0,.36,0,.14,.55,ink);
  for(let i=0;i<3;i++)block(g,0,.13,0,1.4,.13,.14,ink).rotation.y=i*Math.PI/3;
  block(g,0,.68,0,1.49,.32,1.24,ink,.12);
  block(g,0,1.33,-.52,1.49,1.55,.36,c,.16);
  block(g,0,1.29,.1,1.09,1.12,.78,c,.17);
  block(g,0,1.56,.52,.26,.39,.045,ivory);
  block(g,0,1.82,.12,1.1,.18,.83,c,.08);
  const arms=[];
  for(const side of [-1,1]){
    block(g,side*.3,.55,.53,.47,.88,.5,0x344265);
    block(g,side*.3,.2,.72,.52,.27,.72,ink);
    const arm=group(g,side*.65,1.6,.2);
    arm.rotation.z=side*.12;
    block(arm,0,-.16,.27,.35,.47,.85,c,.14);
    block(arm,0,-.18,.79,.32,.32,.36,skin,.12);
    arms.push(arm);
  }
  const head=group(g,0,2.43,.15);
  block(head,0,0,0,1.28,1.19,1.15,skin,.23);
  const eyes=[];
  for(const side of [-1,1]){
    const x=side*.265;
    eyes.push(block(head,x,.015,.584,.097,.154,.044,0x261c29,.022));
    block(head,x,.146,.58,.18,.045,.04,hair).rotation.z=side*.14;
    block(head,side*.67,-.04,0,.16,.28,.24,skin,.065);
    if(n===2||n===0){
      for(const dy of [-.17,.19])block(head,x,dy,.61,.47,.052,.052,ink);
      for(const dx of [-.21,.21])block(head,x+dx,.012,.61,.05,.38,.052,ink);
    }else block(head,side*.415,-.13,.573,.18,.062,.025,0xef8771);
  }
  if(n===2||n===0)block(head,0,.04,.616,.1,.045,.05,ink);
  block(head,0,-.286,.581,.22,.049,.045,0x713934);
  for(const s of [-1,1])block(head,s*.125,-.25,.581,.05,.077,.048,0x713934);
  block(head,0,.53,-.04,1.4,.45,1.27,hair,.18);
  block(head,0,.15,-.43,1.4,.77,.49,hair,.12);
  for(let i=0;i<4;i++){
    const x=i*.312-.47;
    block(head,x,.472+(i+n)%3*.077,.482,.37,.37,.31,hair,.08);
  }
  if(n===0){
    block(head,0,.79,-.03,1.38,.13,.23,ink);
    for(const s of [-1,1]){
      block(head,s*.672,.43,-.025,.15,.77,.23,ink);
      block(head,s*.72,.015,0,.245,.54,.53,ink,.12);
      block(head,s*.839,.015,0,.065,.34,.35,c);
    }
  }else if(n===1){
    for(const s of [-1,1]){
      block(head,s*.64,.05,-.16,.28,1.22,.82,hair,.125);
      block(head,s*.52,.71,-.34,.56,.59,.6,hair,.17);
    }
    block(head,.46,.456,.666,.267,.14,.09,ivory);
  }else if(n===2){
    block(head,0,.76,-.05,1.07,.16,.9,hair,.075);
    for(const s of [-1,1])block(head,s*.628,.24,.01,.15,.46,.72,0x867783);
  }else{
    block(head,.0,.57,-.02,1.46,.49,1.39,c,.16);
    block(head,.0,.4,.62,1.42,.13,.54,c,.07);
    round(head,0,.86,0,.18,.12,c);
  }
  return {head,arms,eyes};
}
function workstation(n,x,z){
  const c=palette[n],g=group(set,x,0,z);
  const trim=new T.Color(c).lerp(new T.Color(0xffffff),.32);
  block(g,0,.115,0,5.55,.065,3.8,c,.03);
  block(g,0,.15,0,5.31,.02,3.56,trim.getHex(),.01);
  const figure=character(g,n);
  const desk=group(g,0,0,.59);
  for(const side of [-1,1]){
    block(desk,side*1.99,.67,0,.35,1.1,1.17,ivory);
    block(desk,side*1.99,.21,0,.56,.15,1.32,ink);
  }
  block(desk,0,1.06,0,4.32,.3,1.25,wood);
  block(desk,0,1.238,0,4.75,.19,1.6,lightWood,.08);
  block(desk,-1.02,.74,.035,1.14,.8,1.07,ivory);
  for(const h of [.55,.94]){
    block(desk,-1.02,h,.595,1.04,.335,.09,c);
    block(desk,-1.02,h,.667,.31,.07,.08,ivory);
  }
  // Each monitor has a different working document.
  const screen=group(desk,-.92,1.35,.05);
  screen.rotation.y=.18;
  block(screen,0,.036,0,.87,.07,.55,ink);
  block(screen,0,.24,0,.23,.46,.16,ink);
  block(screen,0,.83,0,1.88,1.23,.16,ink,.07);
  block(screen,0,.85,.084,1.68,1.01,.018,light(0x17263b),0);
  for(let j=0;j<5;j++){
    const y=1.211-.18*j,w=.37+((j*7+n)%5)*.16;
    block(screen,-.69,y,.11,.09,.065,.015,light(j===0?c:0x476387),0);
    block(screen,-.53+w/2+(n%2?0:(j%3)*.085),y,.11,w,.07,.015,light([0x7de6cb,0xffb473,0x92b5fa,0xe19bff][(j+n)%4]),0);
  }
  const cursor=block(screen,.61,.486,.115,.12,.08,.02,light(mint),0);
  block(desk,.65,1.365,.27,1.46,.075,.48,ink);
  for(let i=0;i<9;i++)for(const j of [-1,0,1])block(desk,.072+.144*i,1.422,.27+.122*j,.121,.044,.109,i===8?c:ivory,0);
  round(desk,1.92,1.56,.26,.2,.438,c);
  round(desk,1.92,1.78,.26,.159,.012,0x60362f);
  mesh(desk,new T.TorusGeometry(.12,.04,6,14),c,2.1,1.58,.26);
  pot(desk,-2,1.34,.24,.42);
  const status=block(desk,0,1.18,.806,1.27,.104,.047,light(mint));
  const anchor=place(g,new T.Object3D(),...(n<2?[.44,3.97,-.89]:[0,.2,2.18]));
  desks.push({...figure,anchor,status,cursor,el:document.querySelector('[data-desk="'+roles[n]+'"]')});
}
function robot(color){
  const g=group(scene,0,0,0);
  block(g,0,.4,0,.68,.5,.52,color,.091);
  block(g,0,.84,0,.89,.68,.68,ivory,.14);
  block(g,0,.84,.31,.76,.43,.12,ink,.06);
  round(g,0,1.27,0,.04,.21,ink);
  round(g,0,1.4,0,.09,.11,color);
  for(const s of [-1,1]){
    block(g,s*.163,.84,.38,.084,.177,.03,light(color));
    block(g,s*.184,.157,.05,.257,.17,.442,ink);
    block(g,s*.44,.4,0,.14,.31,.23,color);
  }
  robots.push(g);
}
const specRoles=["architect","devops","security","designer","dba"];
const specColors=[0x18ad99,0xf17261,0x9675df,0xffb42b,0x59a5ff];
const specStations=[];
const specTone={"":0x3a4256,working:0x54e9b7,done:0x7fb0ff,failed:0xff9a62,blocked:0xff9a62};
function annex(){
  // A second, smaller room in front of the office for on-demand specialists.
  block(set,0,-.31,7.15,17.4,.65,3.8,0x3a5974,.19);
  block(set,0,-.12,7.15,17.35,.28,3.75,0xdf885a,.08);
  block(set,0,.035,7.15,17.2,.095,3.6,0xf4bd88,.03);
  block(set,0,.8,5.38,17.25,1.6,.2,0x8dc6c7,.05);
  block(set,0,1.62,5.38,17.4,.12,.34,0x478692);
  specRoles.forEach((role,i)=>{
    const c=specColors[i],g=group(set,(i-2)*3.35,0,7.45);
    const trim=new T.Color(c).lerp(new T.Color(0xffffff),.32);
    block(g,0,.115,0,2.9,.065,2.2,c,.03);
    block(g,0,.15,0,2.7,.02,2,trim.getHex(),.01);
    block(g,0,.74,-.2,2.3,.14,1.0,lightWood,.05);
    block(g,-1,.36,-.2,.2,.72,.9,ivory);block(g,1,.36,-.2,.2,.72,.9,ivory);
    block(g,0,1.22,-.45,1.15,.8,.1,ink);
    const screenMat=new T.MeshBasicMaterial({color:specTone[""]});
    const screen=new T.Mesh(new T.BoxGeometry(1.0,.64,.03),screenMat);
    place(g,screen,0,1.22,-.39);
    block(g,0,.86,-.45,.2,.2,.14,ink);
    block(g,0,.83,.1,.7,.04,.28,ivory,.02);
    const status=block(g,0,.64,.35,1.7,.1,.05,light(mint));
    round(g,0,.45,.95,.34,.1,c,.3);round(g,0,.25,.95,.07,.3,ink);
    pot(g,1.1,.8,-.2,.3);
    const anchor=place(g,new T.Object3D(),0,.1,1.65);
    specStations.push({role,screen,screenMat,status,anchor,el:document.querySelector('[data-spec3d="'+role+'"]')});
  });
}
let specState={};
architecture();
annex();
workstation(0,-3.85,-2.02);
workstation(1,3.85,-2.02);
workstation(2,-3.85,2.37);
workstation(3,3.85,2.37);
robot(0xff8441);robot(0x59a5ff);
scene.add(new T.HemisphereLight(0xfff9f1,0xb7c6e6,1.95));
const sun=place(scene,new T.DirectionalLight(0xffedce,2.05),-6,12,7);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-12,top:12,near:.1,far:37});
sun.shadow.normalBias=.018;
sun.shadow.bias=-.00027;
sun.shadow.mapSize.set(1536,1536);
place(scene,new T.DirectionalLight(0xbadfff,1.17),6,5,-6);

// Batch repeated static bricks without combining animated eyes, hands or cursors.
const dynamic=new Set([...desks.flatMap(d=>[d.head,...d.arms,d.cursor,d.status]),...specStations.flatMap(s=>[s.screen,s.status])]);
const batches=new Map();
function collect(node){
  if(dynamic.has(node)) return;
  if(node.isMesh){
    const key=node.geometry.id+":"+node.material.id;
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(node);
  }
  node.children.forEach(collect);
}
scene.updateMatrixWorld();
collect(set);
for(const batch of batches.values()){
  if(batch.length<2)continue;
  const first=batch[0],inst=new T.InstancedMesh(first.geometry,first.material,batch.length);
  batch.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});
  inst.castShadow=first.castShadow;
  inst.receiveShadow=true;
  scene.add(inst);
}
const point=new T.Vector3();
let yaw=.195,pitch=.625,zoom=1;
let active=[],workers=[],dirty=true;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function frame(){
  const aspect=canvas.clientWidth/canvas.clientHeight;
  if(!Number.isFinite(aspect)||!aspect)return;
  const half=Math.max(9.94, (14.4*Math.sin(pitch)+4.84*Math.cos(pitch)+12*Math.abs(Math.sin(yaw))*Math.sin(pitch))/2*aspect)/zoom;
  Object.assign(camera,{left:-half,right:half,top:half/aspect,bottom:-half/aspect});
  camera.position.set(Math.sin(yaw)*Math.cos(pitch)*27,1.7+Math.sin(pitch)*27,1.9+Math.cos(yaw)*Math.cos(pitch)*27);
  camera.lookAt(0,1.7,1.9);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for(const d of desks){
    d.anchor.getWorldPosition(point).project(camera);
    d.el.style.left=clamp(50*(point.x+1),16,84)+"%";
    d.el.style.top=clamp(50*(1-point.y),5,94)+"%";
  }
  for(const s of specStations){
    if(!s.el)continue;
    s.anchor.getWorldPosition(point).project(camera);
    s.el.style.left=clamp(50*(point.x+1),8,92)+"%";
    s.el.style.top=clamp(50*(1-point.y),5,96)+"%";
  }
  dirty=true;
}
function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  frame();
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let drag;
canvas.addEventListener("pointerdown",e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX,y:e.clientY,yaw,pitch};
});
canvas.addEventListener("lostpointercapture",()=>{drag=null;});
canvas.addEventListener("pointermove",e=>{
  if(!drag)return;
  yaw=clamp(drag.yaw+(drag.x-e.clientX)*.004,-.68,.68);
  pitch=clamp(drag.pitch+(e.clientY-drag.y)*.003,.43,.96);
  frame();
});
const controls=document.getElementById("camera");
controls.hidden=false;
controls.onclick=e=>{
  const op=e.target.closest("button")?.value;
  if(!op)return;
  if(op==="reset"){yaw=.195;pitch=.625;zoom=1}
  if(op==="left"||op==="right")yaw=clamp(yaw+(op==="left"?-.18:.18),-.68,.68);
  if(op==="in"||op==="out")zoom=clamp(zoom+(op==="in"?.1:-.1),.8,1.25);
  frame();
};
new ResizeObserver(resize).observe(canvas);
canvas.classList.add("three");
resize();
let last=0;
function animate(now){
  if(document.hidden||(!dirty&&(reduced.matches||now-last<(active.length||workers.length?55:150))))return;
  last=now;
  const t=reduced.matches?0:now/1000;
  desks.forEach((d,i)=>{
    const working=active.includes(roles[i]),phase=t+i*1.69;
    d.status.visible=working;
    d.cursor.visible=working && Math.cos(phase*4)>-.2;
    d.head.rotation.y=-.195+Math.sin(phase*(working?1.7:.75))*.115;
    d.head.rotation.x=.05+Math.sin(phase*(working?4.5:1.3))*.043;
    d.eyes.forEach(eye=>eye.scale.y=phase%4.6<.135?.1:1);
    d.arms.forEach((arm,j)=>arm.rotation.x=working?.07+.105*Math.sin(phase*14+j*Math.PI):0);
  });
  for(const s of specStations){
    const st=specState[s.role]||"";
    s.screenMat.color.setHex(specTone[st]??specTone[""]);
    s.status.visible=st==="working";
  }
  robots.forEach((g,i)=>{
    g.visible=workers.includes(i?"codex":"claude");
    g.position.set(i?.5:-.5,.2+Math.sin(t*3+i)*.06,(i?1:-1)*1.57+Math.sin(t*.82)*1.58);
    g.rotation.y=Math.sin(t*.89)*.5;
  });
  renderer.render(scene,camera);
  dirty=false;
}
renderer.setAnimationLoop(animate);
window.addEventListener("specs",e=>{specState=e.detail||{};dirty=true;});
export function draw(roles){active=roles;dirty=true;}
export function setWorkers(list){workers=list;dirty=true;}
