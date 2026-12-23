import * as THREE from './vendor/three.module.js';
import { BASE_DECK, BASE_STATION, SKY_DECK, TOP_STATION, SKY_BENCHES, SKY_TELESCOPES, SECOND_CAR_OFFSET as GAUGE, cablePoint } from './cable-route.js';

const INK='#29495c', STEEL='#547c89', CREAM='#fff4d7', GOLD='#ffbf45', CORAL='#f05645', TEAL='#10a9a3';
const HANGER=10.8;
const paint=new THREE.MeshStandardMaterial({roughness:.68});
const glass=new THREE.MeshStandardMaterial({color:'#78d9eb',roughness:.18,transparent:true,opacity:.27,depthWrite:false});

// Rounded footprint with a small bevel along the top and bottom of each car.
function cabinShape(){
  const shape=new THREE.Shape();
  shape.moveTo(-.35,-.5);shape.lineTo(.35,-.5);shape.quadraticCurveTo(.5,-.5,.5,-.35);
  shape.lineTo(.5,.35);shape.quadraticCurveTo(.5,.5,.35,.5);
  shape.lineTo(-.35,.5);shape.quadraticCurveTo(-.5,.5,-.5,.35);
  shape.lineTo(-.5,-.35);shape.quadraticCurveTo(-.5,-.5,-.35,-.5);
  return new THREE.ExtrudeGeometry(shape,{depth:.16,curveSegments:4,bevelSize:.018,bevelThickness:.02,bevelSegments:2})
    .center().rotateX(-Math.PI/2).scale(1/1.036,5,1/1.036);
}
const geometry={box:new THREE.BoxGeometry(1,1,1),round:cabinShape(),ball:new THREE.SphereGeometry(1,12,8),rod:new THREE.CylinderGeometry(1,1,1,12)};

// Share one draw per shape, with an individual tint for each piece. Keep the
// two stations in separate batches so Three can cull them independently.
function parts(parent){
  const batches=new Map(), dummy=new THREE.Object3D();
  function add(shape,color,x,y,z,w,h,d,rotation){
    if(!batches.has(shape))batches.set(shape,[]);
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);
    if(rotation?.isQuaternion)dummy.quaternion.copy(rotation);
    else dummy.rotation.set(...(rotation||[0,0,0]));
    dummy.updateMatrix();
    batches.get(shape).push({color,matrix:dummy.matrix.clone()});
  }
  function beam(color,start,end,radius){
    const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end);
    const delta=b.clone().sub(a),center=a.add(b).multiplyScalar(.5),length=delta.length();
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    add('rod',color,center.x,center.y,center.z,radius,length,radius,q);
  }
  function finish(){
    for(const [shape,items] of batches){
      const mesh=new THREE.InstancedMesh(geometry[shape],paint,items.length);
      items.forEach(({color,matrix},index)=>{
        mesh.setMatrixAt(index,matrix);mesh.setColorAt(index,new THREE.Color(color));
      });
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();parent.add(mesh);
    }
  }
  return {box:add.bind(null,'box'),round:add.bind(null,'round'),ball:add.bind(null,'ball'),beam,finish};
}

function cabin(root,number,color){
  const car=new THREE.Group();car.name='Gondola '+number;car.userData.cabinNumber=number;root.add(car);
  const {round,box,beam,ball,finish}=parts(car);
  round(INK,0,-.09,0,5.44,.22,4.68);
  round(color,0,.32,0,5.72,.82,4.93);
  round(CREAM,0,.75,0,5.65,.16,4.88);
  round(INK,0,4.37,0,5.56,.21,4.8);
  round(color,0,4.68,0,5.93,.53,5.13);
  round(CREAM,0,4.98,0,5.63,.2,4.83);
  round(color,0,5.12,0,5.22,.22,4.45);
  const windows=new THREE.Mesh(geometry.round,glass);
  windows.name='Panoramic windows';windows.scale.set(5.48,3.94,4.74);windows.position.y=2.55;car.add(windows);
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      beam(INK,[s*2.5,.78,f*2.13],[s*2.5,4.45,f*2.13],.16);
      beam(CREAM,[s*2.59,.78,f*2.22],[s*2.59,4.45,f*2.22],.11);
      ball(CREAM,s*1.66,.29,f*2.45,.22,.22,.08);
      ball(GOLD,s*1.66,.29,f*2.5,.16,.16,.07);
      box(INK,s*2.71,2.56,f*1.14,.14,3.58,.12);
    }
    // Window seats flank the clear centre of the compartment.
    round('#ffca63',s*2.11,.94,0,.9,.27,3.55);
    box('#d9964d',s*2.49,1.36,0,.15,.94,3.46);
    beam(CREAM,[s*2.72,1.38,-1.94],[s*2.72,1.38,1.94],.054);
    for(const z of [-1.92,-1.65])beam('#d3fbff',[s*2.75,3.4,z],[s*2.75,4,z+.39],.045);
    // A number on each side is readable from either ride camera.
    beam(GOLD,[s*2.81,.47,0],[s*2.94,.47,0],.55);
    beam(CREAM,[s*2.94,.47,0],[s*2.98,.47,0],.47);
    const numeral=number===1?[[-.14,.64],[0,.78],[0,.17]]:[[-.18,.74],[.18,.74],[.18,.47],[-.18,.47],[-.18,.2],[.18,.2]];
    const sidePoint=([u,y])=>[s*3,y,-s*u];
    for(let i=1;i<numeral.length;i++)beam(INK,sidePoint(numeral[i-1]),sidePoint(numeral[i]),.063);
    // A mountain crest on both ends stays visible in either travel direction.
    beam(CREAM,[-.65,.06,s*2.48],[-.14,.56,s*2.48],.075);
    beam(CREAM,[-.14,.56,s*2.48],[.35,.06,s*2.48],.075);
    beam(CREAM,[.12,.3,s*2.48],[.35,.49,s*2.48],.075);
    beam(CREAM,[.35,.49,s*2.48],[.79,.06,s*2.48],.075);
    box(INK,0,5.27,s*1.13,3.7,.19,.4);
    beam(STEEL,[0,5.3,s*1.13],[0,6.9,0],.18);
  }
  beam(INK,[0,6.62,0],[0,HANGER,0],.2);
  beam(GOLD,[0,6.94,0],[0,8.8,0],.225);
  beam(INK,[-.38,6.82,0],[.38,6.82,0],.34);
  finish();
  // Only the grip pitches with the rope. The cabin hangs vertically below it.
  const grip=new THREE.Group();grip.name='Cable grip';grip.position.y=HANGER;car.add(grip);
  const trolley=parts(grip);
  trolley.box(INK,0,0,0,.64,.43,2.35);
  for(const z of [-.76,.76]){
    trolley.beam(STEEL,[-.45,.16,z],[.45,.16,z],.34);
    trolley.beam(GOLD,[-.47,.16,z],[.47,.16,z],.18);
  }
  trolley.finish();
  const indicator=new THREE.Mesh(geometry.ball,new THREE.MeshBasicMaterial());
  indicator.position.set(0,4.71,2.57);indicator.scale.set(.2,.12,.065);car.add(indicator);
  return (t,moving)=>{
    const p=cablePoint(t),a=cablePoint(t-.0001),b=cablePoint(t+.0001);
    car.position.set(p.x+(number-1)*GAUGE,p.y,p.z);
    grip.rotation.x=Math.atan2(b.y-a.y,a.z-b.z);
    indicator.material.color.set(moving?GOLD:'#70f4b9');
  };
}

function cables(root){
  const lines=new THREE.Group();lines.name='Gondola cables';root.add(lines);
  const {beam,finish}=parts(lines);
  // Sample the short curved approaches closely. The straight central reach
  // needs just one cylinder, even though it spans over a kilometre.
  const span=BASE_STATION.z-TOP_STATION.z;
  const end=[0,...Array.from({length:21},(_,i)=>(7+i*.5)/span)];
  const points=[...end,...end.map(t=>1-t).reverse()].map(cablePoint);
  for(const dx of [0,GAUGE]){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      beam(INK,[a.x+dx,a.y+HANGER,a.z],[b.x+dx,b.y+HANGER,b.z],.124);
    }
  }
  finish();
}

function artwork(parent,name,width,height){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*height/width);
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map,transparent:true,toneMapped:false}));
  mesh.name=name;parent.add(mesh);
  ctx.textAlign='center';ctx.textBaseline='middle';
  return {mesh,ctx};
}

function station(root,stop){
  const upper=stop===TOP_STATION,facing=upper?-1:1,accent=upper?TEAL:CORAL;
  const group=new THREE.Group();group.name=upper?'Upper cable station':'Lower cable station';
  group.position.set(stop.x+GAUGE/2,stop.height,stop.z);root.add(group);
  const {box,beam,ball,finish}=parts(group);
  // A short cantilever lets the cabin stop at the very edge of the summit.
  box(STEEL,0,-.46,0,24,1.08,8);
  box(CREAM,0,.1,0,24,.08,8);
  for(const side of [-1,1]){
    const x=side*10.65,bay=side*GAUGE/2,tint=side<0?CORAL:TEAL;
    if(upper)beam(INK,[x,-7.5,-.5],[x,-.77,3.6],.46);
    // Cantilever from the boarding side so the ride camera can see through
    // the open side as the car docks, without passing behind a rear pillar.
    const z=3.24*facing,rear=upper?3.7:-9.5;
    box(INK,x,.7,z,1.84,1.36,1.5);
    box(GOLD,x,1.45,z,1.6,.24,1.4);
    box(STEEL,x,7,z,1.14,11.7,1.12);
    box(CREAM,x,4,z,1.2,.36,1.18);
    beam(STEEL,[x,8.6,z],[side*7.4,13.8,z],.38);
    beam(STEEL,[x,9,z],[x,12.5,-z],.38);
    box(INK,x,12.45,.9*facing,1.5,.72,13.06);
    for(const h of [.82,1.52])beam(INK,[x,h,rear],[x,h,z],.1);
    for(let i=0;i<4;i++)box(STEEL,x,.83,rear+(z-rear)*i/4,.22,1.55,.22);
    // Striped platform noses and paired chevrons mark the two berths.
    box(tint,bay,.17,3.38*facing,6.5,.1,1);
    for(let i=-3;i<=3;i++)box(CREAM,bay+i*.92,.226,3.38*facing,.32,.023,.8,[0,.4,0]);
    for(const z of [6.3,8.8])for(const s of [-1,1]){
      box(tint,bay+s*.91,.081,z*facing,2.25,.03,.48,[0,-s*facing*.51,0]);
    }
    // Ribbed gable roof, snow cap at the upper terminal.
    const slope=[0,0,-side*.218];
    box(INK,side*6.32,14.02,.9*facing,13.1,.79,13.6,slope);
    box(accent,side*6.32,14.49,.9*facing,13.25,.34,13.8,slope);
    if(upper)box('#f6ffff',side*6.32,14.75,.9*facing,13.16,.23,13.74,slope);
    for(let rib=-5.4;rib<=7.3;rib+=1.8)box(upper?'#d7edf6':'#ffd397',side*6.32,upper?14.87:14.68,rib*facing,13.15,.12,.14,slope);
  }
  // The return wheel sits behind both grips, under the ridge of the canopy.
  const wheelY=.4+HANGER,wheelZ=3.4*facing;
  for(const x of [-GAUGE/2,GAUGE/2])beam(INK,[x,wheelY,0],[x,wheelY,wheelZ],.124);
  beam(GOLD,[0,wheelY-.3,wheelZ],[0,wheelY+.3,wheelZ],GAUGE/2);
  beam(INK,[0,wheelY-.14,wheelZ],[0,wheelY+.14,wheelZ],GAUGE/2+.1);
  beam(INK,[0,wheelY-.54,wheelZ],[0,15.5,wheelZ],.69);
  beam(CREAM,[0,16,-6.05*facing],[0,16,7.85*facing],.27);
  const signY=12.45;
  box(INK,0,signY,7.94*facing,21.4,2.93,.5);
  box(CREAM,0,signY,8.22*facing,20.87,2.5,.14);
  for(const s of [-1,1]){
    beam(INK,[s*8.18,signY,7.86*facing],[s*8.18,13.92,7.28*facing],.13);
    ball(accent,s*9.16,signY,8.31*facing,.7,.7,.1);
    ball(GOLD,s*9.16,signY,8.37*facing,.39,.39,.1);
  }
  const title=upper?'SKY DECK  ·  1,000 m':'CABLE CAR  ·  1,000 m';
  const sign=artwork(group,title,16.35,2.28);
  if(sign){
    const {mesh,ctx}=sign;
    ctx.font='900 96px "Trebuchet MS", sans-serif';ctx.fillStyle=INK;ctx.fillText(title,512,76,1000);
    mesh.position.set(0,signY,8.31*facing);mesh.rotation.y=upper?Math.PI:0;
  }
  finish();
}

function platform(root,deck){
  const {x,z,height,width,depth}=deck,high=deck===SKY_DECK;
  const slab=new THREE.Mesh(new THREE.BoxGeometry(width,2.5,depth),new THREE.MeshStandardMaterial({color:'#a27a5c'}));
  slab.name=high?'Sky deck':'Cable car base deck';
  slab.position.set(x,height-1.21,z);slab.receiveShadow=true;root.add(slab);
  const {box,finish}=parts(slab);
  const boards=['#eac795','#efd2a3','#f4d7a6','#eac795','#eeca99'];
  for(let i=0;i<width;i++)box(boards[i%boards.length],-width/2+i+.5,1.261,0,.97,.03,depth-.94);
  for(const s of [-1,1]){
    box('#ba8663',0,1.261,s*(depth/2-.23),width,.03,.46);
    if(high){
      box(INK,0,.78,s*(depth/2+.04),width,.45,.12);
      box(INK,s*(width/2+.04),.78,0,.12,.45,depth);
    }
  }
  finish();
}

function compass(root){
  const rose=artwork(root,'Sky deck compass',36,36);if(!rose)return;
  const {mesh,ctx}=rose;
  mesh.rotation.x=-Math.PI/2;mesh.position.set(SKY_DECK.x,SKY_DECK.height+.084,SKY_DECK.z);
  mesh.material.depthWrite=false;
  ctx.translate(512,512);
  function circle(r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  }
  circle(508,INK);circle(496,CREAM);circle(478,STEEL);circle(374,CREAM);circle(358,'#f5dca8');
  for(let i=0;i<32;i++){
    if(i%8){
      ctx.fillStyle=i%4?CREAM:GOLD;
      ctx.fillRect(-4,-460,8,i%4?28:54);
    }
    if(i%4===0){
      const tip=i%8?242:354;
      for(const s of [-1,1]){
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*64,-63);ctx.lineTo(0,-tip);
        ctx.fillStyle=s<0?CREAM:i===0?CORAL:INK;ctx.fill();
      }
    }
    ctx.rotate(Math.PI/16);
  }
  circle(78,INK);circle(59,GOLD);
  ctx.font='900 78px sans-serif';ctx.fillStyle=CREAM;
  ctx.fillText('N',0,-419);ctx.fillText('S',0,431);ctx.fillText('E',425,6);ctx.fillText('W',-425,6);
}

function lookout(root){
  const group=new THREE.Group();group.name='Sky deck rails, telescopes and seating';
  group.position.y=SKY_DECK.height;root.add(group);
  const {beam,box,ball,finish}=parts(group);
  const {x:cx,z:cz,width,depth}=SKY_DECK;
  const left=cx-width/2,right=cx+width/2,north=cz-depth/2,south=cz+depth/2;
  function rail(x1,z1,x2,z2){
    const count=Math.ceil(Math.hypot(x2-x1,z2-z1)/3.8);
    for(const h of [.54,1.03,1.55])beam(h>1.5?INK:STEEL,[x1,h,z1],[x2,h,z2],h>1.5?.115:.06);
    for(let i=0;i<=count;i++){
      const x=x1+(x2-x1)*i/count,z=z1+(z2-z1)*i/count;
      box(STEEL,x,.84,z,.23,1.56,.23);
      box(GOLD,x,1.64,z,.27,.16,.27);
    }
  }
  // Only the two loading bays interrupt the rail along the south edge.
  rail(left,north,right,north);
  rail(left,south,TOP_STATION.x+GAUGE/2-12,south);
  rail(TOP_STATION.x+GAUGE/2+12,south,right,south);
  for(const x of [left,right]){
    rail(x,north,x,south);
    for(const z of [north,south]){
      beam(INK,[x,.05,z],[x,4.4,z],.15);
      beam(GOLD,[x,4.2,z],[x,4.52,z],.26);
      ball(CREAM,x,4.96,z,.42,.54,.42);
      box(INK,x,5.45,z,.72,.14,.72);
    }
  }
  for(const [x,z] of SKY_TELESCOPES){
    const angle=Math.atan2(x-cx,z-cz);
    const axis=d=>[x+d*Math.sin(angle),2.22-.18*d,z+d*Math.cos(angle)];
    beam(INK,[x,.06,z],[x,.25,z],.82);
    beam(CREAM,[x,.24,z],[x,.4,z],.57);
    beam(STEEL,[x,.4,z],axis(0),.21);
    beam(GOLD,[x,1.5,z],[x,1.7,z],.27);
    ball(INK,x,2.16,z,.46,.46,.46);
    beam(INK,axis(-1.19),axis(-.68),.225);
    beam(CREAM,axis(-.92),axis(.88),.38);
    beam(TEAL,axis(-.7),axis(.53),.4);
    beam(GOLD,axis(.63),axis(.88),.47);
    beam(INK,axis(.88),axis(1.1),.47);
    beam('#6ed6e8',axis(1.1),axis(1.15),.36);
  }
  for(const [x,z] of SKY_BENCHES){
    const back=z<cz?1:-1;
    for(const s of [-1,1]){
      box(INK,x+s*2.3,.52,z,.32,1.04,1.34);
      box(INK,x+s*2.3,1.54,z+.68*back,.22,1.54,.2);
      box(STEEL,x+s*2.8,1.27,z,.15,.58,.14);
      box(STEEL,x+s*2.8,1.55,z,.22,.13,1.26);
    }
    for(const i of [-1,0,1]){
      box('#b56f46',x,1.03,z+i*.47,6,.17,.43);
      box('#cf8f59',x,1.86+i*.4,z+.51*back,6,.34,.15);
    }
  }
  finish();compass(root);
}

/** t is the first car's progress. Reversing it swaps the occupied platforms. */
export function createCableCar(){
  const root=new THREE.Group();root.name='Mountain cable car';
  platform(root,BASE_DECK);platform(root,SKY_DECK);lookout(root);
  station(root,BASE_STATION);station(root,TOP_STATION);cables(root);
  const first=cabin(root,1,CORAL),second=cabin(root,2,TEAL);
  function update(t=0,moving=false){
    first(t,moving);second(1-t,moving);
  }
  update();
  return {root,update};
}
