import * as THREE from './vendor/three.module.js';

// Offsets are measured from the bottom of the stack. The full masks,
// including their wings, are fitted to a contiguous patch in other forms.
export const NINETIES_PORTRAITS = {
  91: { eyes:11.43, smile:10.82, gap:.32, size:.235, mouth:.70, arm:10.43, lip:'#873541', brow:'#88212f', maskWidth:.98, above:1.24 },
  92: { eyes:3.57, smile:2.48, gap:.39, size:.296, mouth:.81, arm:1.64, lip:'#9c6344', brow:'#816651', maskWidth:1.98, above:1.29 },
  93: { eyes:1.76, smile:1.16, gap:.42, size:.296, mouth:.88, arm:1.34, lip:'#6a6014', brow:'#585f13', above:.94 },
  94: { eyes:1.77, smile:1.16, gap:.40, size:.285, mouth:.82, arm:1.36, lip:'#466a1b', brow:'#4b5e14', above:.93 },
  95: { eyes:1.77, smile:1.01, gap:.41, size:.29, mouth:.84, arm:1.28, lip:'#25667a', brow:'#125463', above:.99 },
  96: { eyes:5.98, smile:5.13, gap:.42, size:.32, mouth:.96, arm:5.31, lip:'#77345c', brow:'#462064', above:1.09 },
  97: { eyes:1.76, smile:1.12, gap:.42, size:.29, mouth:.85, arm:1.29, lip:'#77393a', brow:'#213e22', above:1.02 },
  98: { eyes:6.78, smile:5.92, gap:.42, size:.32, mouth:.94, arm:6.08, lip:'#843956', brow:'#76283e', above:1.14 },
  99: { eyes:3.50, smile:2.66, gap:.45, size:.32, mouth:1.02, arm:2.62, lip:'#324562', brow:'#283647', maskWidth:1.46, above:1.06 },
  100:{ eyes:7.07, smile:4.36, gap:0, size:1.52, mouth:3.06, arm:4.60, lip:'#941827', brow:'#941827', above:2.16 },
};

export const NINETIES_CENTRES = {
  'angel-wings':[8,3.7], trident:[6.5,6], fort:[6.5,6], chomper:[2.5,7.5],
  starfish:[7.5,7.5], honeycomb:[5.5,5], kite:[6.5,9.5], 'butterfly-spots':[7,5],
  'giant-nine':[5.5,5.5], hundred:[8,10],
  duck:[5.5,4.48], bunny:[3.5,2], turtle:[8.86,3], shark:[6.8,2.5],
  feline:[3.5,2.5], bird:[5.9,5.4], tulip:[3.5,5.5], cup:[2.5,2.3],
  cloud:[5,2.2], apple:[3.5,2.4], bell:[4,3.2], boat:[4.5,2.4],
};

const RAINBOW = ['#e7353f','#ff9137','#ffdd3c','#58c145','#24c3eb','#5362d2','#a75cdc'];

function group(parent,name,x,y,z,scale=1) {
  const part = new THREE.Group();
  part.name = name;
  part.position.set(x,y,z);
  part.scale.setScalar(scale);
  parent.add(part);
  return part;
}

export function ninetiesGlasses(parent,n,f,parts) {
  const { box, ball, polygon, ring, rectangleRing, roundedPackBox, cylinder } = parts;
  const y = f.eyeY, frame = NINETIES_PORTRAITS[n].brow;
  if (n===100) {
    roundedPackBox(parent,f.x,y,.56,3.52,3.47,.16,'#fffefa','hundred eye white');
    rectangleRing(parent,f.x,y,.61,3.52,3.47,.225,frame).name='hundred eye frame';
    return;
  }
  if (n===92) {
    box(parent,0,y,.54,3.90,.405,.067,'#fffef1','book strap');
    box(parent,0,y,.60,.135,1.62,.09,'#b49274','book spine');
  }
  for (const side of [-1,1]) {
    const x = f.x + f.gap*side;
    if (n===91) {
      const wing = [[-.32,-.34],[.53,-.34],[.53,1.14],[-.32,.27]];
      for (const [s,z,color] of [[1,.507,frame],[.85,.542,'#fff6da']]) {
        polygon(parent,wing.map(([a,b])=>[a*side*s,b*s]),.04,color,x,y,z,'winged mask');
      }
      roundedPackBox(parent,x+side*.53,y+.36,.585,.118,1.40,.105,'#ffce34','gold mask trim');
    }
    if (n===92) {
      polygon(parent,[[-.21,.05],[0,.17],[.21,.05],[0,-.075]],.04,'#383027',side*1.36,y,.577,'mortarboard');
      box(parent,side*1.36,y-.077,.608,.20,.085,.06,'#383027','cap base');
    }
    if (n===99) {
      const tip = polygon(parent,[[0,.1],[.2,.2],[.52,.13],[.58,-.03],[0,-.12]].map(([a,b])=>[side*a,b]),
        .074,'#9d6f28',x+side*.34,y+.20,.54,'brass glasses hinge');
      tip.rotation.z=-side*.08;
      ball(parent,x+side*.73,y+.24,.627,.065,.065,.031,'#ffe38d','hinge stud');
    }
    if ([92,96,98,99].includes(n)) {
      const w = n===92?.67:.73, h = n===92?1.57:.98;
      roundedPackBox(parent,x,y,.556,w,h,.112,'#fffef8','square lens');
      rectangleRing(parent,x,y,.607,w,h,.061,frame).name='silver portrait frame';
    } else {
      const r=f.size*1.16;
      const color=n===93&&side<0?'#4c305f':frame;
      cylinder(parent,x,y,.56,r,.103,'#fffefa','round lens','z');
      ring(parent,x,y,.605,r,r,.064,color).name='silver round frame';
    }
  }
}

export function ninetiesBrow(parent,n,x,f,emotion,side,{tube,polygon,box,roundedPackBox}) {
  if (n===91) return;
  const color=NINETIES_PORTRAITS[n].brow;
  const offset=n===92?1.016:[96,98,99].includes(n)?.756:.576;
  const y=f.eyeY+offset+(emotion==='curious'&&side>0?.096:0);
  const tilt=emotion==='sad'?side*.26:emotion==='curious'?.155:-side*.068;
  if (n===97 || n===95) {
    const outline=n===97
      ? [[-.36,-.14],[-.36,.19],[-.21,.19],[-.13,0],[.11,0],[.20,.19],[.36,.19],[.36,-.14]]
      : [[-.34,-.08],[-.17,.15],[0,0],[.19,.15],[.34,-.08],[.17,0],[0,-.15],[-.17,0]];
    polygon(parent,outline,.127,color,x,y,.54,n===97?'leaf brows':'wave brows').rotation.z=tilt;
  } else if (n===98) {
    const row=group(parent,'rainbow eyebrow',x,y,.58);
    row.rotation.z=tilt;
    RAINBOW.forEach((shade,i)=>box(row,(i-3)*.098,-Math.abs(i-3)*.015,.022,.097,.161,.117,shade,'rainbow stitch'));
  } else if (n===93 || n===96 || n===94) {
    roundedPackBox(parent,x,y,.57,.68,.205,.156,color,'silver block brow').rotation.z=tilt;
  } else {
    tube(parent,[[x-.33,y-tilt*.33,.61],[x,y+.068,.624],[x+.33,y+tilt*.33,.61]],.077,color,false,'arched brow');
  }
}

// One Hundred's eye has one pupil in every form, even on the 1 × 100 tower.
export function hundredExpression(parent,f,emotion,{ball,tube,ring,roundedPackBox}) {
  const x=f.x, y=f.eyeY, mouth=f.mouthY, lip=NINETIES_PORTRAITS[100].lip;
  if (emotion==='excited') {
    tube(parent,[[x-1,y-.2,.735],[x,y+.52,.75],[x+1,y-.2,.735]],.115,'#271e2c',false,'laughing eye');
  } else {
    const radius=emotion==='surprised'?.414:.654;
    const px=x+(emotion==='curious'?.46:0), py=y+(emotion==='sad'?-.29:emotion==='curious'?.24:0);
    ball(parent,px,py,.68,radius,radius,.102,'#141321','pupil');
    ball(parent,px+.23*radius,py+.40*radius,.782,.15*radius,.15*radius,.021,'#fffefa','eye glint');
    if (emotion==='sleepy') {
      roundedPackBox(parent,x,y+.72,.81,3.10,1.58,.104,'#ee6069','sleepy eyelid');
      tube(parent,[[x-1.55,y,.86],[x,y-.12,.86],[x+1.55,y,.86]],.10,lip);
    }
  }
  if (emotion==='excited') {
    ball(parent,x,mouth-.18,.60,1.16,.63,.08,'#511626','laugh');
    ball(parent,x,mouth-.5,.67,.65,.23,.047,'#ff93a9','tongue');
    ring(parent,x,mouth-.18,.655,1.16,.63,.13,lip);
  } else if (emotion==='sleepy'||emotion==='surprised') {
    const size=emotion==='sleepy'?.28:.52;
    ball(parent,x,mouth,.6,size,size*1.26,.08,'#511626','round mouth');
    ring(parent,x,mouth,.66,size,size*1.26,.13,lip);
  } else {
    const a=emotion==='sad'?-.22:.22;
    const points=[[x-1.03,mouth+a,.65],[x,mouth-a*.79,.67],[x+1.03,mouth+a+(emotion==='curious'?.29:0),.65]];
    tube(parent,points,.249,lip,false,'hundred smile');
    for(const p of [points[0],points[2]])ball(parent,...p,.246,.246,.246,lip,'smile tip');
    tube(parent,points.map(([u,v])=>[u,v+.04,.906]),.041,'#671328',false,'smile crease');
  }
}

// A prop is pinned to the closest free front cube. A very compact prism
// can fill its entire front with the face, so pin to the right side then.
function pin(root,data,face,visible,frontDecoration,x,y,name) {
  const clear=visible.filter(cell=>Math.abs(cell.x+.5-data.width/2-face.x)>1.57 ||
    Math.abs(cell.y+.85-(face.eyeY+face.mouthY)/2)>1.86);
  const side=clear.length===0;
  const right=side?Math.max(...visible.map(c=>c.x)):data.width-1;
  const candidates=side?visible.filter(c=>c.x===right):clear;
  const distance=c=>Math.hypot(c.x+.5-x*data.width,c.y+.5-y*data.height);
  const best=candidates.reduce((a,b)=>distance(a)<distance(b)?a:b);
  visible.splice(visible.indexOf(best),1); // Keep the other pins on separate cubes.
  const anchor=frontDecoration(root,data,best,name);
  if(side){
    anchor.rotation.y=Math.PI/2;
    anchor.position.x+=.515;
    anchor.position.z-=.515;
  }
  return anchor;
}

function hat(root,top,n,{cylinder,box}) {
  const scale=Math.min(1,top.width/1.65);
  const hat=group(root,n===91?'silver top hat':'woven green hat',top.x,top.y,top.z,scale);
  const silver=n===91;
  hat.scale.z=scale*.77;
  cylinder(hat,0,.073,0,.89,.146,silver?'#777c87':'#326430','hat brim');
  cylinder(hat,0,.51,0,.656,.88,silver?'#a8b2be':'#71b343','hat crown');
  cylinder(hat,0,.21,0,.68,.201,silver?'#ec3142':'#326430','hat band');
  cylinder(hat,0,.953,0,.732,.083,silver?'#c3cbd1':'#325832','hat rim');
  if(!silver) for(let row=0;row<3;row++) for(let i=0;i<7;i++){
    const panel=group(hat,'weave panel',0,.404+row*.20,0);
    panel.rotation.y=i*2*Math.PI/7+(row%2)*Math.PI/7;
    box(panel,0,0,.650,.48,.14,.049,'#427028','basket weave');
  }
  root.userData.headroom=1.02*scale;
  root.userData.visualHeight+=root.userData.headroom;
}

export function ninetiesAccessories(root,data,face,top,visible,parts) {
  const { ball,box,polygon,cylinder,ring,tube,roundedPackBox,frontDecoration }=parts;
  const n=data.number;
  const free=visible.slice();
  const attach=(x,y,name)=>pin(root,data,face,free,frontDecoration,x,y,name);
  if(n===91 || n===97)hat(root,top,n,parts);
  if(n===91){
    const bow=attach(.5,.725,'rainbow bow tie');
    RAINBOW.forEach((color,i)=>{
      const height=.29+Math.abs(i-3)*.102;
      roundedPackBox(bow,(i-3)*.137,0,.098,.142,height,.172,color,'bow pleat');
    });
    ball(bow,0,0,.18,.16,.16,.117,'#37b778','green knot');
  }
  if(n===93){
    // On a solid torso the sash goes all the way around the waist. Fold it
    // into a small rosette when the body is split into prongs or thin strips.
    const sash=attach(.05,.40,'red sash');
    if(!data.transformed) {
      sash.position.x-=.50;
      box(sash,4.5,0,-.515,9.11,1.18,1.122,'#be1424','waist band');
      for(const side of [-1,1])box(sash,4.5,.58*side,-.515,9.14,.084,1.158,'#860b2b','sash seam');
    } else {
      roundedPackBox(sash,0,0,.06,.91,.56,.13,'#d8162a','folded sash');
      sash.scale.setScalar(.75);
    }
    for(const side of [-1,1]){
      polygon(sash,[[0,0],[side*.29,-.08],[side*.46,-.62],[side*.26,-.50],[side*.13,-.74]],
        .116,'#960e2a',0,-.16,.11,'sash tail');
    }
    ball(sash,0,-.10,.24,.257,.262,.18,'#d42332','sash knot');
  }
  if(n===94){
    const badge=attach(.50,.458,'yellow trefoil badge');
    if(!data.transformed){badge.position.x=0;badge.scale.setScalar(1.55);}
    cylinder(badge,0,0,.067,.437,.132,'#ffe52b','yellow disc','z');
    ring(badge,0,0,.139,.431,.431,.029,'#8a661e');
    cylinder(badge,0,0,.15,.08,.047,'#211a23','hub','z');
    for(let i=0;i<3;i++){
      polygon(badge,[[-.057,.102],[-.198,.332],[0,.39],[.198,.332],[.057,.102]],
        .037,'#211a23',0,0,.136,'trefoil blade').rotation.z=(i*2+1)*Math.PI/3;
    }
    for(const side of [-1,1]){
      const flower=data.transformed ? attach(side<0?0:1,side<0?.84:.08,'flower pin')
        : group(root,'flower pin',side*4.98,badge.position.y,.525,1.24);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        ball(flower,.29*Math.cos(a),.29*Math.sin(a),.12,.19,.129,.07,i%2?'#da5dc4':'#fc9beb','petal').rotation.z=a;
      }
      ball(flower,0,0,.186,.175,.175,.107,'#ffd535','pollen');
    }
  }
  if(n===95){
    const paw=attach(.36,.93,'pink paw pin');paw.rotation.z=.24;
    ball(paw,0,-.119,.09,.28,.207,.078,'#ef3ba8','paw pad');
    for(const side of [-1,0,1])ball(paw,.26*side,.24-Math.abs(side)*.104,.08,.109,.128,.072,'#ef3ba8','paw toe');
  }
  if(n===97){
    const award=attach(.73,.135,'gold medal');
    polygon(award,[[-.41,.54],[.41,.54],[.41,-.31],[0,-.54],[-.41,-.31]],.082,'#ffeeb0',0,0,0,'medal ribbon');
    tube(award,[[-.13,.206,.11],[0,.32,.11],[0,-.14,.11]],.055,'#ae5321',false,'first place');
    box(award,0,-.177,.114,.369,.092,.088,'#ae5321','number foot');
    box(award,0,-.31,.10,.486,.082,.061,'#ed9932','gold bar');
  }
  if(n===98){
    const width=top.width;
    const band=group(root,'pink ribbon',top.x,top.y,top.z);
    // Raise the ribbon clear of face patches on a single-row bridge.
    const height=data.transformed?.236:.582;
    const y=data.transformed?.115:-.265;
    roundedPackBox(band,0,y,0,width+.04,height,1.11,'#c5316e','velvet band');
    for(const side of [-1,1]){
      const end=side*width/2;
      tube(band,[[end*.64,y,.588],[end*.88,y+.022,.617],[end+side*.071,y-.198,.609]],height*.22,'#fa78b3',false,'ribbon edge');
    }
    roundedPackBox(band,0,y,0,Math.min(width*.32,1.94),height+.052,1.179,'#aab1bc','silver ribbon clasp');
    root.userData.headroom=data.transformed?.272:.085;
    root.userData.visualHeight+=root.userData.headroom;
  }
  if(n===99){
    const tie=attach(.45,.15,'silver necktie');
    if(!data.transformed){tie.position.x=0;tie.scale.setScalar(1.22);}
    polygon(tie,[[-.272,.52],[.272,.52],[.10,.28],[-.10,.28]],.096,'#f3f7fc',0,0,0,'collar');
    polygon(tie,[[0,.29],[.165,-.34],[0,-.50],[-.165,-.34]],.102,'#485064',0,0,.08,'tie blade');
    polygon(tie,[[-.137,.47],[.137,.47],[.073,.21],[-.073,.21]],.096,'#69738b',0,0,.148,'tie knot');
  }
}

export function ninetiesHands(parent,n,side,{box,ball,cylinder,polygon,roundedPackBox}) {
  if(n===92&&side<0){
    const book=group(parent,'notebook',-.08,.135,.138);
    book.rotation.z=.117;
    roundedPackBox(book,0,0,0,.718,1.10,.16,'#5f945a','notebook cover');
    box(book,.018,0,.083,.632,1.016,.047,'#fffce8','paper');
    for(let i=0;i<5;i++){
      box(book,.058,.315-i*.128,.112,.413,.028,.021,'#52705e','notebook line');
      cylinder(book,-.32,.365-i*.18,.088,.039,.183,'#374a52','binding','x');
    }
  }
  if(n===92&&side>0){
    const pencil=group(parent,'pencil',.032,.17,.166);
    pencil.rotation.z=-.266;
    cylinder(pencil,0,0,0,.125,1.023,'#ffa733','gold pencil');
    cylinder(pencil,0,-.459,0,.131,.128,'#b4b8c0','ferrule');
    cylinder(pencil,0,-.601,0,.124,.157,'#f88293','eraser');
    polygon(pencil,[[-.126,.511],[0,.84],[.126,.511]],.169,'#ffe0a6',0,0,-.085,'pencil wood');
    ball(pencil,0,.799,0,.046,.073,.046,'#2d2432','lead');
  }
  if(n===93) {
    ball(parent,0,0,.052,.205,.237,.19,'#d2172a','red mitten');
    ball(parent,-side*.166,.046,.161,.089,.117,.076,'#d2172a','thumb');
  }
}
