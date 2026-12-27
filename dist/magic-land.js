import * as THREE from './vendor/three.module.js';

// The floor is an XY graph, with north pointing up the page. World Y becomes
// height (Z) in the graph. All readouts use the same origin and unit spacing.
export const GRID = Object.freeze({ x: -460, z: 218, unit: 12, limit: 10 });
const edge = GRID.unit * GRID.limit;
export const MAGIC_LAND = Object.freeze({
  id: 'magic-land', name: 'Magic Land', x: GRID.x, z: GRID.z, radius: edge,
  description: 'Find your coordinates on a glowing grid and watch the numbers dance.',
  arrival: Object.freeze({x: GRID.x + 24, z: GRID.z + 36}),
  arrivalSpread: 32,
});
export function inMagicLand(p) {
  return Math.abs(p.x-GRID.x) <= edge && Math.abs(p.z-GRID.z) <= edge;
}
export function plotPosition(p, height = 0) {
  return { x: (p.x-GRID.x)/GRID.unit, y: (GRID.z-p.z)/GRID.unit, z: height/GRID.unit };
}
export const ACTS = ['Infinity dance', 'Heart in the sky', 'Double helix', 'Star parade'];
const TAU = Math.PI * 2;
const ink = '#101122', white = '#ffffff', mint = '#55f1dc', gold = '#ffd175', pink = '#ff83cf';
const originals = new WeakMap();
const black = new THREE.MeshBasicMaterial({color:'#11111a',toneMapped:false});
// White faces, grey sides, dark seams. The normal changes on every turn.
const paper = new THREE.MeshLambertMaterial({color:'#fafafa',toneMapped:false,fog:false});
paper.onBeforeCompile = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>',
    `#include <colorspace_fragment>
     gl_FragColor.rgb = vec3(dot(gl_FragColor.rgb,vec3(.25,.60,.15)));`);
};
const seam = new THREE.LineBasicMaterial({color:'#171717',toneMapped:false,fog:false});
const blackAndWhite = new WeakMap();
function inkMaterial(material) {
  if (!blackAndWhite.has(material)) {
    // Accessories can use vertex colors, so recolor the final pixel as well.
    const mono = material.clone();
    mono.fog = false;
    mono.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>',
        `#include <colorspace_fragment>
         float lightness = dot(gl_FragColor.rgb,vec3(.25,.60,.15));
         gl_FragColor.rgb=vec3(smoothstep(.23,.84,lightness));`);
    };
    blackAndWhite.set(material, mono);
  }
  return blackAndWhite.get(material);
}

// Materials are shared by characters all over town. Swap just this model's
// references on crossing the edge. Never change its cube data or palette.
export function applyMagicInk(root, inside) {
  if (inside === originals.has(root)) return;
  if (!inside) {
    for (const [mesh, material] of originals.get(root)) mesh.material = material;
    originals.delete(root);
    return;
  }
  const saved = [];
  root.traverse(mesh => {
    if (!mesh.material) return;
    saved.push([mesh,mesh.material]);
    if (mesh.isLine) mesh.material = seam;
    else if (mesh.userData.unitBlock) mesh.material = paper;
    else if (mesh.name === 'black zero numeral') mesh.material = black;
    else mesh.material = Array.isArray(mesh.material) ? mesh.material.map(inkMaterial) : inkMaterial(mesh.material);
  });
  originals.set(root, saved);
}

// The performers follow closed parametrized curves and move smoothly
// between them. The coordinates below are relative to the north stage.
function curvePoint(act, a, out) {
  const s = Math.sin(a), c = Math.cos(a);
  switch (act) {
    case 0: return out.set(49*c, 17*Math.sin(2*a), 10*s);
    case 1: return out.set(39*s*s*s, 3+1.45*(13*c-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)), 4*c);
    default: {
      const r = 31+10*Math.cos(5*a);
      return out.set(r*s*1.22, r*c*.65, 5*Math.sin(5*a));
    }
  }
}
// Space dancers by distance travelled, especially around the two sharp
// turns in the heart. Equal angle steps pile up symbols at both corners.
const tracks = ACTS.map((_,act) => {
  if (act===2) return null;
  const samples=512, lengths=[0];
  const previous=new THREE.Vector3(), current=new THREE.Vector3();
  curvePoint(act,0,previous);
  for (let i=1;i<=samples;i++) {
    curvePoint(act,i*TAU/samples,current);
    lengths.push(lengths[i-1]+previous.distanceTo(current));
    previous.copy(current);
  }
  return lengths;
});
export function dancePoint(act, i, count, time, out = new THREE.Vector3()) {
  if (act===2) {
    const b = i/count * TAU*2.5 + time*.85 + (i%2)*Math.PI;
    return out.set((i/(count-1)-.5)*98,17*Math.sin(b),12*Math.cos(b));
  }
  const lengths=tracks[act];
  const distance=((i/count+time*.16/TAU)%1)*lengths.at(-1);
  let low=0, high=lengths.length-1;
  while(high-low>1){
    const mid=(high+low)>>1;
    if(lengths[mid]>distance)high=mid;
    else low=mid;
  }
  const fraction=(distance-lengths[low])/(lengths[high]-lengths[low]);
  return curvePoint(act,TAU*(low+fraction)/(lengths.length-1),out);
}
const interval = 16;
export function actAt(time) { return Math.floor(time/interval) % ACTS.length; }
function solid(color, options = {}) {
  return new THREE.MeshBasicMaterial({color,toneMapped:false,fog:false,...options});
}
function add(parent, geometry, material, x=0, y=0, z=0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function beam(parent, a, b, width, material, head=false) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start), length = delta.length();
  const rod=add(parent, new THREE.CylinderGeometry(width,width,length,12),material);
  rod.position.lerpVectors(start, end, .5);
  rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  if(head) {
    const arrow=add(parent,new THREE.ConeGeometry(1.5,4,16),material,...b);
    arrow.quaternion.copy(rod.quaternion);
  }
  return rod;
}
function ring(parent,r,tube,material,x,y,z) {
  const hoop=add(parent,new THREE.TorusGeometry(r,tube,6,90),material,x,y,z);
  hoop.rotation.x=Math.PI/2;
  return hoop;
}
function glyphTexture(label, reverse=false) {
  const canvas=document.createElement('canvas');
  canvas.width=256; canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.lineJoin='round';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='900 '+(label.length>1?142:202)+'px "Arial Rounded MT Bold", Arial, sans-serif';
  ctx.fillStyle=reverse?ink:white;
  ctx.strokeStyle=reverse?white:ink;
  ctx.lineWidth=label.length>1?13:18;
  ctx.strokeText(label,128,137,224);ctx.fillText(label,128,137,224);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
function makeLabels(root) {
  const materials = new Map();
  return (text, x, y, z, size, reverse=false, parent=root) => {
    const key=text+reverse;
    if(!materials.has(key)) materials.set(key,new THREE.SpriteMaterial({
      map:glyphTexture(text,reverse),toneMapped:false,fog:false,depthWrite:false,
    }));
    const sprite=new THREE.Sprite(materials.get(key));
    sprite.name='Glyph '+text;
    sprite.position.set(x,y,z);sprite.scale.set(size,size,1);parent.add(sprite);
    return sprite;
  };
}

// The shader keeps the whole walkable grid to one draw call. Use derivatives
// for stable line widths as the camera moves from a face to a tall tower.
function makeFloor(root) {
  const material = new THREE.ShaderMaterial({
    uniforms:{ unit:{value:GRID.unit}, span:{value:edge}, point:{value:new THREE.Vector2()},time:{value:0},onGrid:{value:0} },
    vertexShader:`varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    uniform vec2 point;
    uniform float unit,span,time,onGrid;
    float grid(vec2 q) {
      vec2 w = max(fwidth(q),vec2(.0001));
      vec2 d = abs(fract(q-.5)-.5)/w;
      return 1.-smoothstep(.2,1.1,min(d.x,d.y));
    }
    void main(){
      vec2 uv=p/unit;
      float r=length(p);
      vec3 col=mix(vec3(.024,.042,.132),vec3(.095,.046,.219),.5+.5*sin(.046*p.x+.035*p.y));
      col+=vec3(.035,.08,.12)*exp(-r*.017);
      col+=vec3(.074,.086,.174)*grid(uv);
      col+=vec3(.10,.095,.18)*grid(uv/5.);
      col+=vec3(.05,.084,.155)*exp(-abs(mod(r-time*3.,36.)-18.)*1.6);
      float rim=span-max(abs(p.x),abs(p.y));
      col+=vec3(.55,.26,.88)*exp(-.6*rim);
      float w=max(fwidth(p.x),fwidth(p.y))*.65+.13;
      col=mix(col,vec3(.075,.91,.77),1.-smoothstep(w,w*1.6,abs(p.y)));
      col=mix(col,vec3(1.,.62,.13),1.-smoothstep(w,w*1.6,abs(p.x)));
      vec2 d=abs(p-point);
      float horizontal=step(min(0.,point.x),p.x)*step(p.x,max(0.,point.x))*step(d.y,w);
      float vertical=step(min(0.,point.y),p.y)*step(p.y,max(0.,point.y))*step(d.x,w);
      col+=onGrid*(horizontal*vec3(.15,.9,.75)+vertical*vec3(.97,.75,.25))*step(.3,fract((p.x+p.y)/2.8));
      float dotDist=length(p-point);
      col+=onGrid*vec3(1.,.77,.3)*exp(-abs(dotDist-2.6-.3*sin(time*3.))*2.5);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  });
  const floor=add(root,new THREE.PlaneGeometry(edge*2,edge*2),material,0,.077,0);
  floor.rotation.x=-Math.PI/2;floor.name='Cartesian dance floor';
  return material.uniforms;
}

function axes(root,label) {
  const xMat=solid(mint),yMat=solid(gold),zMat=solid(pink);
  // The three axes meet at zero and have no physical barriers.
  beam(root,[-edge,.34,0],[edge,.34,0],.19,xMat,true);
  beam(root,[0,.36,edge],[0,.36,-edge],.19,yMat,true);
  beam(root,[0,0,0],[0,62,0],.31,zMat,true);
  for(let k=-GRID.limit;k<=GRID.limit;k++) {
    if(!k)continue;
    const v=k*GRID.unit;
    beam(root,[v,.3,-1],[v,.3,1],.13,xMat);
    beam(root,[-1,.32,-v],[1,.32,-v],.13,yMat);
    const number=String(k).replace('-','−');
    label(number,v,2.1,1.2,3.6);
    label(number,-2.2,2.1,-v,3.6);
    if(k>0 && k<=5) {
      ring(root,1.12,.13,zMat,0,v,0);
      label(number,-2.7,v,0,3.5);
    }
  }
  label('0',-2.6,2.1,1.5,4);
  for(const [text,x,y,z] of [['X',edge-1,6,0],['Y',0,6,1-edge],['Z',4,57,0],
    ['X',31,3,-.7],['Y',3,3,-31]])label(text,x,y,z,6.3);
  ring(root,2.2,.22,solid(white),0,.26,0);
  ring(root,3,.09,zMat,0,.24,0);
  add(root,new THREE.OctahedronGeometry(1.3),solid(white),0,1.4,0);
}

function starField(root) {
  // Seeded so returning to the same point reveals the same constellations.
  let seed=407;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const positions=[],colors=[];
  const color=new THREE.Color();
  for(let i=0;i<1650;i++){
    const a=TAU*random(), r=130+100*random();
    positions.push(Math.cos(a)*r,random()*155,Math.sin(a)*r);
    colors.push(...color.set([gold,'#afaaff',mint,white][i%4]).toArray());
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const stars=new THREE.Points(geom,new THREE.PointsMaterial({size:.85,vertexColors:true,toneMapped:false,fog:false,transparent:true,opacity:.85,depthWrite:false}));
  stars.name='Constellations';root.add(stars);
  return stars;
}

function createShow(root,label,plaza) {
  const stage = new THREE.Group();
  stage.name='Sky theatre';stage.position.set(55,29,-64);root.add(stage);
  const letters='0123456789+−×÷=π√∞%±<>Σ';
  const count=32;
  const dancers=Array.from({length:count},(_,i)=>label(letters[i%letters.length],0,0,0,7.6,i%3===1,stage));
  const links=[];
  for(const color of ['#d5a9ff','#82ebff']){
    const pos=new THREE.BufferAttribute(new Float32Array(3*count),3);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',pos);
    const ribbon=new THREE.LineLoop(geometry,new THREE.LineBasicMaterial({color,transparent:true,opacity:.76,toneMapped:false,fog:false}));
    ribbon.frustumCulled=false;stage.add(ribbon);links.push(ribbon);
  }
  // Four equations carousel around raised rings. Each glyph takes a bow on
  // its own beat. The orbital hoop and its satellite turn in three dimensions.
  const balconies = [];
  for (const [x,z,equation,tint] of [[-68,-26,'2+3=5',mint],[68,-26,'7−4=3',gold],
    [-65,61,'3×2=6',pink],[65,61,'8÷2=4','#ae9eff']]) {
    const platform=new THREE.Group();plaza.add(platform);platform.position.set(x,0,z);
    const bright=solid(tint);
    for (let i=0;i<3;i++)ring(platform,16+i*2.6,.13,bright,0,.19+i*.06,0);
    const orbit=new THREE.Group();orbit.position.y=13;platform.add(orbit);
    const rim=ring(orbit,21,.115,bright,0,0,0);
    rim.rotation.x+=.36;
    add(rim,new THREE.OctahedronGeometry(1.3),solid(white),21,0,0);
    for(let j=0;j<12;j++){
      const a=j*TAU/12;
      label(letters[10+j],Math.cos(a)*21,0,Math.sin(a)*21,5.8,false,orbit);
    }
    const sum=Array.from(equation,(text,i)=>label(text,(i-2)*6.2,7,0,7.8,i%2===1,platform));
    balconies.push({sum,orbit,rim});
  }
  const next=new THREE.Vector3();
  const aim = new THREE.Vector3();
  function frameStage(camera) {
    // Distance is based on the 98-unit width and the height of the heart.
    // Keep the full performance between the menus, even in portrait.
    stage.getWorldPosition(aim);
    const distance = Math.max(149, 205/camera.aspect);
    camera.position.set(aim.x,aim.y+distance*.04,aim.z+distance);
    camera.lookAt(aim);
  }
  function animate(time,clock) {
    const act=actAt(clock);
    const blend=THREE.MathUtils.smoothstep(clock%interval,interval-2.2,interval);
    dancers.forEach((glyph,i)=>{
      const p=dancePoint(act,i,count,time,glyph.position);
      if(blend)p.lerp(dancePoint((act+1)%ACTS.length,i,count,time,next),blend);
      const size=7.4+.68*Math.sin(time*2+i);
      glyph.scale.set(size,size,1);
      links.forEach((line,j)=>{
        const attr=line.geometry.attributes.position;
        const k=act===2?Math.floor(i/2)+(i%2)*(count/2):i;
        attr.setXYZ(k,p.x,p.y+(j?-.8:.8),p.z-1);
      });
    });
    for(const line of links)line.geometry.attributes.position.needsUpdate=true;
    for(const {sum,orbit,rim} of balconies) {
      orbit.rotation.y=time*.22;
      orbit.rotation.z=.25*Math.sin(time*.5);
      rim.rotation.z=time*.8;
      sum.forEach((digit,i)=>{
        const phase=Math.sin(time*2.6-i*.85);
        digit.position.y=6+3*Math.max(0,phase);
        digit.position.z=Math.cos(time*1.3-i*.45);
        digit.scale.y=7.6+.7*phase;
      });
    }
  }
  return {animate,frameStage};
}

// Scale the night sky and visibility with the approach. The main town keeps
// its own fog, sun, water and materials unchanged outside the new district.
const night=new THREE.Color('#21183e');
export function magicSky(scene, player) {
  const d=Math.max(Math.abs(player.x-GRID.x),Math.abs(player.z-GRID.z));
  const mix=1-THREE.MathUtils.smoothstep(d,edge-12,edge+25);
  scene.background.lerp(night,mix);
  scene.fog.color.copy(scene.background);
  scene.fog.near=THREE.MathUtils.lerp(scene.fog.near,Math.max(95,player.height*2.8),mix);
  scene.fog.far=THREE.MathUtils.lerp(scene.fog.far,Math.max(240,player.height*3.7),mix);
}

export function createMagicLand() {
  const root=new THREE.Group();
  root.name='Magic Land';root.position.set(GRID.x,0,GRID.z);
  const plaza=new THREE.Group();
  root.add(plaza);
  const label=makeLabels(plaza);
  const floor=makeFloor(root);
  axes(plaza,label);
  const stars=starField(root);
  const show=createShow(root,label,plaza);
  let clock=0;
  function update(player, time, delta) {
    const inside=inMagicLand(player);
    if(inside)clock+=delta;
    const p=plotPosition(player);
    floor.onGrid.value=inside?1:0;
    floor.point.value.set(p.x*GRID.unit,p.y*GRID.unit);
    floor.time.value=time;
    stars.visible=inside;
    if(root.visible)show.animate(time,clock);
  }
  return {root,update,frameStage:show.frameStage,
    setStageView(on){plaza.visible=!on;},
    get act(){return ACTS[actAt(clock)]},next(){
    clock=(actAt(clock)+1)%ACTS.length*interval;
  }};
}
