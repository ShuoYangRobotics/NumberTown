import * as THREE from './vendor/three.module.js';
import { SUMMIT, SUMMIT_DECK, SUMMIT_RAILS, MID_DECK, MID_RAILS, MOUNTAIN_TRAIL, SUMMIT_OBSTACLES } from './mountain-route.js';

/** Paved mountain walk, protective rails, and two furnished lookouts. */
export function createMountainSummit(){
  const root=new THREE.Group();root.name='Mountain summit trail and lookout';
  const batches=new Map(),dummy=new THREE.Object3D();
  const geometries={box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,8)};
  const pine='#43756e',brass='#e6a44c',cream='#ffedc2',wood='#a96b45';
  function instance(shape,color,x,y,z,sx,sy,sz,quaternion){
    if(!batches.has(shape))batches.set(shape,[]);
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);
    if(quaternion)dummy.quaternion.copy(quaternion);else dummy.quaternion.identity();
    dummy.updateMatrix();batches.get(shape).push({matrix:dummy.matrix.clone(),color});
  }
  const box=(color,x,y,z,w,h,d)=>instance('box',color,x,y,z,w,h,d);
  function beam(a,b,radius,color){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),center=start.clone().add(end).multiplyScalar(.5);
    if(delta.length()<.001)return;
    const rotation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.clone().normalize());
    instance('cylinder',color,center.x,center.y,center.z,radius,delta.length(),radius,rotation);
  }
  function sign(text,x,y,z,width=6,yaw=0){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=896;canvas.height=160;
    const context=canvas.getContext('2d');if(!context)return;
    context.fillStyle='#235752';context.fillRect(0,0,896,160);
    context.strokeStyle=brass;context.lineWidth=8;context.strokeRect(10,10,876,140);
    context.fillStyle='#fff6d9';context.font='bold 68px sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(text,448,84,810);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const object=new THREE.Mesh(new THREE.BoxGeometry(width,1.2,.2),new THREE.MeshStandardMaterial({map:texture,roughness:.85}));
    object.name=text;object.position.set(x,y,z);object.rotation.y=yaw;root.add(object);
  }

  // One continuous stone ribbon. The curved rows stay level across their
  // width, with a light kerb, dark edging, and a skirt to meet the hillside.
  const vertices=[],indices=[],colors=[],edges=[],half=SUMMIT.pathWidth/2;
  const offsets=[-half,-half,.3-half,.42-half,.69-half,.86-half,0,half-.86,half-.69,half-.42,half-.3,half,half];
  const palette=['#9b866f','#b69269','#ffefbc','#ffefbc','#a48567','#e8d8b1','#eddcb8'].map(color=>new THREE.Color(color));
  const stride=offsets.length;
  const overDeck=({x,z})=>[MID_DECK,SUMMIT_DECK].some(deck=>Math.abs(x-deck.x)<deck.width/2&&Math.abs(z-deck.z)<deck.depth/2);
  MOUNTAIN_TRAIL.forEach((p,index)=>{
    const before=MOUNTAIN_TRAIL[Math.max(0,index-1)],after=MOUNTAIN_TRAIL[Math.min(MOUNTAIN_TRAIL.length-1,index+1)];
    const dx=after.x-before.x,dz=after.z-before.z,length=Math.hypot(dx,dz);
    const row=[];
    for(let column=0;column<stride;column++){
      const offset=offsets[column],x=p.x+dz/length*offset,z=p.z-dx/length*offset;
      const edge=Math.min(column,stride-1-column),color=palette[edge];
      vertices.push(x,p.y-(edge===0 ? .36 : 0),z);
      colors.push(color.r,color.g,color.b);
      if(edge===1)row.push({x,y:p.y,z});
    }
    edges.push(row);
    if(p!==after&&!overDeck(p)&&!overDeck(after)){
      for(let column=0;column<stride-1;column++){
        const i=index*stride+column;
        indices.push(i,i+stride,i+1,i+1,i+stride,i+stride+1);
      }
    }
  });
  const pathGeometry=new THREE.BufferGeometry();
  pathGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  pathGeometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  pathGeometry.setIndex(indices);pathGeometry.computeVertexNormals();
  const pathMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.98,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-5});
  const path=new THREE.Mesh(pathGeometry,pathMaterial);path.name='Paved mountain spiral';path.receiveShadow=true;root.add(path);

  function rail(a,b){
    beam([a.x,a.y+1.22,a.z],[b.x,b.y+1.22,b.z],.095,wood);
    beam([a.x,a.y+.59,a.z],[b.x,b.y+.59,b.z],.055,pine);
  }
  function post({x,y,z},accent){
    box(pine,x,y+.67,z,.17,1.34,.17);
    if(accent)box(brass,x,y+1.35,z,.25,.12,.25);
  }
  // End every run of rails on a gatepost, leaving the full deck accessible.
  let lastRail=0,sincePost=0,postNumber=0,nextMarker=50;
  for(let i=1;i<MOUNTAIN_TRAIL.length;i++){
    const p=MOUNTAIN_TRAIL[i],previous=MOUNTAIN_TRAIL[i-1],next=MOUNTAIN_TRAIL[i+1];
    if(overDeck(p)||overDeck(previous)||p.z>74){lastRail=i;continue;}
    sincePost+=Math.hypot(p.x-previous.x,p.z-previous.z);
    if(sincePost>=3.6||(next&&overDeck(next))){
      for(let side=0;side<2;side++){
        const a=edges[lastRail][side],b=edges[i][side];
        if(!postNumber)post(a,true);
        rail(a,b);post(b,postNumber%3===0);
      }
      lastRail=i;sincePost=0;postNumber++;
    }
    if(p.y>=nextMarker&&nextMarker<SUMMIT.height){
      const marker=edges[i][0];
      box(pine,marker.x,marker.y+1.2,marker.z,.18,2.4,.18);
      // Cantilever the sign outward from its post to clear the walking lane.
      const x=marker.x+(marker.x-p.x)*1.5/half,z=marker.z+(marker.z-p.z)*1.5/half;
      sign(nextMarker+' m',x,marker.y+2.25,z,3,Math.atan2(previous.x-p.x,previous.z-p.z));
      nextMarker+=50;
    }
  }

  // A compass rose set into the floor helps orient the view across the town.
  function compass({x,z,height}){
    if(typeof document==='undefined')return;
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.translate(256,256);
    ctx.fillStyle=pine;ctx.fillRect(-256,-256,512,512);
    for(const radius of [246,194]){
      ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);
      ctx.strokeStyle=cream;ctx.lineWidth=radius===246?6:2;ctx.stroke();
    }
    for(let i=0;i<8;i++){
      for(const side of [-1,1]){
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(40*side,-40);ctx.lineTo(0,i%2?-112:-186);
        ctx.fillStyle=side<0?cream:brass;ctx.fill();
      }
      ctx.rotate(Math.PI/4);
    }
    ctx.fillStyle=cream;ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    for(const direction of ['N','E','S','W']){ctx.fillText(direction,0,-217);ctx.rotate(Math.PI/2);}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const rose=new THREE.Mesh(new THREE.CircleGeometry(3.4,48),new THREE.MeshStandardMaterial({map:texture,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));
    rose.rotation.x=-Math.PI/2;rose.position.set(x,height+.024,z);rose.receiveShadow=true;root.add(rose);
  }

  function lookout(deck,rails,name){
    const {x,z,width,depth,height:y}=deck;
    const floor=new THREE.Mesh(new THREE.BoxGeometry(width,.48,depth),new THREE.MeshStandardMaterial({color:wood,roughness:.88}));
    floor.name=name;floor.position.set(x,y-.24,z);floor.receiveShadow=true;floor.castShadow=true;
    path.add(floor);
    const timbers=['#dfb780','#eac590','#e8bf86','#e0b17b'];
    const count=Math.round(width/.6),pitch=(width-.4)/count;
    for(let i=0;i<count;i++){
      const cx=x+(i+.5-count/2)*pitch;
      for(let j=0;j<4;j++){
        const dz=(depth-.4)/4;
        box(timbers[(i+3*j)%timbers.length],cx,y+.008,z+(j-1.5)*dz,pitch-.024,.016,dz-.027);
      }
    }
    compass(deck);
    for(const {x1,z1,x2,z2} of rails){
      const steps=Math.ceil(Math.hypot(x2-x1,z2-z1)/2.5);
      rail({x:x1,y,z:z1},{x:x2,y,z:z2});
      for(let i=0;i<=steps;i++)post({x:x1+(x2-x1)*i/steps,y,z:z1+(z2-z1)*i/steps},true);
    }
    for(const item of SUMMIT_OBSTACLES){
      if(item.kind!=='furniture'||Math.abs(item.x-x)>width/2||Math.abs(item.z-z)>depth/2)continue;
      if(item.radius){
        const {x:cx,z:cz}=item;
        instance('cylinder',pine,cx,y+.8,cz,.13,1.6,.13);
        instance('cylinder',brass,cx,y+.09,cz,.55,.18,.55);
        beam([cx+.16,y+1.52,cz-.52],[cx-.32,y+1.95,cz+1.03],.26,pine);
        beam([cx-.32,y+1.95,cz+1.03],[cx-.38,y+2.01,cz+1.22],.32,brass);
        beam([cx+.16,y+1.52,cz-.52],[cx+.21,y+1.47,cz-.69],.14,wood);
      }else{
        const cx=item.x+item.w/2,cz=item.z+item.d/2,back=cx+Math.sign(cx-x)*.46;
        for(let i=-1;i<=1;i++)box(wood,cx+i*.36,y+.55,cz,.33,.15,item.d);
        for(const dy of [1,1.34])box(wood,back,y+dy,cz,.16,.29,item.d);
        for(const dz of [-1.15,1.15]){
          box(pine,cx,y+.26,cz+dz,.82,.52,.15);box(pine,back,y+.73,cz+dz,.14,1.46,.15);
        }
      }
    }
    const north=z-depth/2;
    sign((deck===MID_DECK?'TERRACE':'SUMMIT')+'  ·  '+y+' m',x+11.5,y+1.7,north,7);
    if(deck===MID_DECK)sign('SUMMIT  '+SUMMIT.height+' m  ↑',x-11.5,y+1.7,north,7);
  }
  lookout(MID_DECK,MID_RAILS,'Mountain terrace deck');
  lookout(SUMMIT_DECK,SUMMIT_RAILS,'Mountain summit deck');
  for(const x of [92,96])box(pine,x,.76,78,.19,1.52,.19);
  sign('SUMMIT TRAIL  ↑',94,1.62,78,5.6);

  // Shared geometry and per-instance colours keep the long walk inexpensive.
  const material=new THREE.MeshStandardMaterial({roughness:.85});
  for(const [shape,items] of batches){
    const mesh=new THREE.InstancedMesh(geometries[shape],material,items.length);
    items.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(color));});
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
  }
  return root;
}
