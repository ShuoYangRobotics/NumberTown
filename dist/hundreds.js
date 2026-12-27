import * as THREE from './vendor/three.module.js';

// The face rig measures the full mask and any attached head ornament when it
// looks for a clear patch of cubes on a different arrangement.
export const HUNDREDS_PORTRAITS = {
  101:{ eyes:3.02, smile:2.38, gap:.591, size:.29, mouth:.85, arm:1.38, lip:'#721e28', brow:'#641722', above:.97 },
  102:{ eyes:3.06, smile:2.20, gap:.398, size:.286, mouth:.86, arm:2.29, lip:'#682346', brow:'#44213b', above:1.12 },
  103:{ eyes:3.04, smile:2.39, gap:.452, size:.32, mouth:.99, arm:2.63, lip:'#68305a', brow:'#40253a', above:.99 },
  104:{ eyes:6.51, smile:5.80, gap:.403, size:.318, mouth:.87, arm:5.85, lip:'#244428', brow:'#28512d', above:1.04 },
  105:{ eyes:2.92, smile:2.12, gap:.405, size:.304, mouth:.87, arm:1.51, lip:'#783229', brow:'#773325', maskWidth:1.19, above:1.48, x:3 },
  106:{ eyes:5.53, smile:4.86, gap:.461, size:.31, mouth:.91, arm:3.34, lip:'#21226a', brow:'#202372', above:1.14 },
  107:{ eyes:3.00, smile:2.34, gap:.449, size:.324, mouth:.91, arm:1.90, lip:'#631e68', brow:'#581266', above:2.33 },
  108:{ eyes:8.10, smile:7.33, gap:.426, size:.32, mouth:.87, arm:6.81, lip:'#772649', brow:'#812551', above:1.10 },
  109:{ eyes:3.00, smile:2.38, gap:.442, size:.295, mouth:.93, arm:1.72, lip:'#384550', brow:'#495260', above:1.03 },
  110:{ eyes:3.01, smile:2.36, gap:.489, size:.303, mouth:.84, arm:1.82, lip:'#742130', brow:'#651926', maskWidth:1.58, above:1.04 },
};

export const HUNDREDS_CENTRES = {
  'giant-101':[9.5,1], storybook:[7,4.5], microphone:[5.5,14.5], 'magic-hat':[7,5.5], 'cyan-row':[5,2.5],
  racer:[8.5,4.5], 'rainbow-edge':[5,2.5], 'sand-timer':[6,7.5], 'silver-plus':[6.5,6.5], whiskers:[6.5,4.5],
  mortarboard:[4,1.5], ballpark:[3.5,2], 'concert-stage':[8,3.5], 'magic-box':[2.5,2.5],
  'step-pyramid':[3.5,1.5], podium:[4.5,2], 'rainbow-loop':[8,3.5], timepiece:[2.5,2.5],
  'space-cross':[5,4.5], piano:[5,2.5], owl:[2.5,4.6], elephant:[5,3.4], giraffe:[5.25,6.5],
  moon:[1.5,3.5], fishbone:[1.5,2.5], 'prism-tree':[3.5,8.5], buttercup:[3,5.5], trophy:[3.5,4.5],
};

function group(parent,name,x,y,z,scale=1) {
  const object=new THREE.Group();
  object.name=name;
  object.position.set(x,y,z);
  object.scale.setScalar(scale);
  parent.add(object);
  return object;
}

export function hundredsGlasses(parent,n,f,parts) {
  const { polygon,box,tube,roundedPackBox,rectangleRing,cylinder,ring,ball }=parts;
  const y=f.eyeY, frame=HUNDREDS_PORTRAITS[n].brow;
  if(n===101){
    ball(parent,0,y-.02,.631,.164,.362,.151,'#531a26','button nose');
    ball(parent,-.039,y+.091,.754,.053,.085,.025,'#ed958e','nose glint');
  }
  if(n===107){
    const plume=group(parent,'purple flame',0,y,.54);
    polygon(plume,[[0,1.27],[-.25,1.62],[-.22,1.84],[.013,2.251],[.067,1.956],[.237,1.79],[.226,1.56]],
      .089,'#651695',0,0,0,'violet flame');
    polygon(plume,[[0,1.38],[-.104,1.62],[.027,1.919],[.13,1.662]],.084,'#c344df',0,0,.088,'flame heart');
    ball(plume,0,1.219,.056,.441,.204,.161,'#591b89','flame bowl');
    tube(plume,[[-.47,1.29,.101],[0,1.27,.19],[.47,1.29,.101]],.056,'#34125c',false,'bowl rim');
  }
  for(const side of [-1,1]){
    const x=f.x+f.gap*side;
    if(n===105){
      const wing=[[-.392,-.51],[.57,-.51],[.65,1.385],[-.392,.36]];
      for(const [s,color,z] of [[1,'#42731d',.509],[.852,'#fff5dd',.551]]){
        polygon(parent,wing.map(([a,b])=>[side*a*s,b*s]),.048,color,x,y,z,'green summit mask');
      }
      tube(parent,[[x-side*.353,y+.361,.613],[x+.1*side,y+.856,.614],[x+.568*side,y+1.31,.61]],
        .047,'#a43135',false,'scarlet mask seam');
    }
    if(n===110){
      for(let i=-1;i<=1;i++){
        tube(parent,[[x+side*.18,y+i*.081,.549],[x+side*.589,y+i*.129,.583],
          [x+side*(.996-Math.abs(i)*.075),y+.086+i*.212,.59]],.034,'#621c2c',false,'whisker');
      }
    }
    if([102,104,105,108].includes(n)){
      const h=n===102?1.169:n===104?.86:.983;
      const w=n===105?.635:.696;
      const tint=n===102?'#453553':'#fffdf4';
      const rim=n===102?'#251932':n===105?'#74352c':frame;
      roundedPackBox(parent,x,y,.564,w,h,.094,tint,'square lens');
      rectangleRing(parent,x,y,.613,w,h,.06,rim).name='tall spectacle frame';
      if(n===102){
        box(parent,x,y+.418,.655,.37,.078,.035,'#bdc8e8','visor reflection').rotation.z=.141;
        box(parent,x,y-.435,.644,.469,.076,.046,'#31233b','visor trim');
      }
    } else {
      const r=f.size*1.15*(n===110&&side>0?.79:1);
      const rim=n===103&&side>0?'#583543':frame;
      cylinder(parent,x,y,.553,r,.111,'#fffdf6','round lens','z');
      ring(parent,x,y,.608,r,r,.071,rim).name='hundreds round frame';
      if(n===109)ring(parent,x,y,.593,r+.087,r+.072,.028,'#bcc5cd').name='silver glasses trim';
    }
  }
}

export function hundredsBrow(parent,n,x,f,emotion,side,{tube,roundedPackBox,box}) {
  if(n===105)return;
  const y=f.eyeY+([102,108].includes(n)?.782:n===104?.682:.611)+(emotion==='curious'&&side>0?.115:0);
  const tilt=emotion==='sad'?side*.254:emotion==='curious'?.166:-side*.057;
  const brow=group(parent,'hundreds eyebrow',x,y,.622);
  brow.rotation.z=tilt;
  const color=HUNDREDS_PORTRAITS[n].brow;
  if(n===106){
    box(brow,0,.067,0,.734,.175,.146,color,'comb brow');
    for(const i of [-1,0,1])box(brow,i*.288,-.065,0,.146,.201,.131,color,'comb tooth');
  }else if(n===107 || n===109){
    tube(brow,[[-.352,0,0],[0,.082,.025],[.352,0,0]],.098,color,false,'arched brow');
  }else{
    const w=n===110&&side>0?.583:.746;
    roundedPackBox(brow,0,0,0,w,.218,.131,color,'block brow');
    if(n===103&&side>0)roundedPackBox(brow,0,0,.072,w-.051,.159,.059,'#fffbef','ivory brow');
    if(n===102)for(const i of [-1,0,1])box(brow,i*.219,.014,.067,.116,.162,.057,'#a4379a','violet brow stripe');
  }
}

function headwear(root,data,top,parts) {
  const { cylinder,box,ball,tube,roundedPackBox,drawDigits }=parts;
  const n=data.number;
  // The mortarboard rests on the broad row below the extra red block.
  const low=n===101&&!data.transformed;
  const x=low?0:top.x+(n===102&&!data.transformed?top.width/2-.689:0);
  const scale=data.transformed?Math.min(1,top.width/(n===101?2.65:1.75)):1;
  const hat=group(root,({101:'mortarboard',102:'baseball cap',104:'magician hat'})[n],
    x,top.y-(low?1:0),top.z,scale);
  if(n===101){
    cylinder(hat,0,.232,0,.586,.507,'#262231','graduation cap').scale.z=.796;
    box(hat,0,.532,0,2.644,.114,1.692,'#171526','mortarboard top');
    ball(hat,0,.607,0,.114,.067,.111,'#453441','cap button');
    tube(hat,[[0,.605,0],[.801,.642,.242],[1.264,.598,.45],[1.427,.405,.517],[1.448,.253,.521]],.033,'#ffc958',false,'tassel cord');
    cylinder(hat,1.45,.167,.52,.091,.248,'#ca434c','tassel');
  }else if(n===102){
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1,24,12,0,2*Math.PI,0,Math.PI/2),parts.material('#29232f'));
    crown.name='cap crown';
    crown.position.y=.139;
    crown.scale.set(.86,.772,.601);
    crown.castShadow=true;
    hat.add(crown);
    roundedPackBox(hat,.242,.08,.355,1.962,.288,1.104,'#211f2c','cap visor').scale.y=.5;
    ball(hat,0,.896,0,.125,.08,.126,'#594760','cap button');
    for(const side of [-1,1]){
      tube(hat,[[0,.91,.038],[side*.45,.775,.247],[side*.648,.473,.354],[side*.749,.14,.306]],
        .021,'#836c94',false,'cap stitch');
    }
    const logo=group(hat,'cap number',0,.436,.569,.51);
    drawDigits(logo,102,'#fff9f0',.041);
  }else{
    cylinder(hat,0,.071,0,.898,.143,'#211a29','hat brim').scale.z=.708;
    cylinder(hat,0,.598,0,.594,1.016,'#201b29','silk hat').scale.z=.803;
    cylinder(hat,0,.246,0,.614,.201,'#297840','emerald hat band').scale.z=.799;
    roundedPackBox(hat,0,.242,.531,.247,.21,.068,'#ffda60','brass buckle');
  }
  const clearance=low?0:(n===101?.714:n===102?1.02:1.13)*scale;
  root.userData.headroom=clearance;
  root.userData.visualHeight+=clearance;
}

// Leave breathing room around the face, including the whiskers and the
// tongue of flame. All other front ornaments can move to occupied cubes.
function clearCells(data,face,visible) {
  const portrait=HUNDREDS_PORTRAITS[data.number];
  const scale=face.size/portrait.size;
  const left=Math.max(portrait.maskWidth??0,portrait.gap+.49)*scale+.54;
  const high=face.eyeY+portrait.above*scale+.52;
  const low=face.mouthY-face.mouth*.51-.55;
  return visible.filter(c=>Math.abs(c.x+.5-data.width/2-face.x)>left || c.y+.85>high || c.y+.85<low);
}

function pin(root,data,clear,visible,x,y,name,parts) {
  const side=!clear.length;
  const options=side?visible.filter(c=>c.x===data.width-1):clear;
  const distance=c=>Math.hypot(c.x+.5-data.width*x,c.y+.5-data.height*y);
  const cell=options.reduce((a,b)=>distance(a)<distance(b)?a:b);
  const pin=parts.frontDecoration(root,data,cell,name);
  if(side){
    pin.position.x+=.515;
    pin.position.z-=.515;
    pin.rotation.y=Math.PI/2;
  }
  return pin;
}

function necklace(root,data,clear,visible,parts) {
  const { tube,box,roundedPackBox,ball,ring,cylinder }=parts;
  const n=data.number;
  const gold=n===102, silver=n===103;
  const color=gold?'#edaf2f':silver?'#322a3d':'#a66837';
  const y=gold?1.08:silver?1.36:5.51;
  const pinName=gold?'gold necklace':silver?'silver pendant':'bronze necklace';
  const collar=data.transformed?pin(root,data,clear,visible,.5,.146,pinName,parts)
    :group(root,pinName,0,y+.35,.523);
  const end=data.transformed?.46:data.width/2;
  const drop=data.transformed?.226:gold?1.48:silver?.749:1.379;
  const radius=data.transformed?.033:gold?.048:silver?.039:.083;
  for(const side of [-1,1]){
    tube(collar,[[side*end,drop,.016],[side*end*.54,drop*(silver?.43:.229),.053],[0,0,.092]],
      radius,color,false,'necklace cord');
  }
  if(data.transformed)collar.position.y+=.085;
  if(gold){
    const coin=group(collar,'sun medal',0,0,0,data.transformed?.567:1);
    ring(coin,0,-.067,.082,.092,.102,.032,'#c97a11');
    cylinder(coin,0,-.452,.109,.378,.136,'#ffd54d','gold coin','z');
    ring(coin,0,-.452,.182,.335,.335,.048,'#c68916');
    parts.star(coin,0,-.451,.178,.246,.118,'#fff4ab');
  }else if(silver){
    const tag=group(collar,'silver microphone',0,0,.052,data.transformed?.603:1);
    roundedPackBox(tag,0,0,0,.978,.978,.092,'#fffdf7','microphone badge');
    box(tag,0,-.281,.064,.202,.361,.087,'#666775','microphone handle');
    ball(tag,0,.118,.112,.347,.347,.112,'#a5adbc','microphone head');
    for(const y of [-.12,0,.12])box(tag,0,.118+y,.216,.493,.035,.036,'#6f717c','microphone grille');
    ring(tag,0,.122,.138,.353,.353,.026,'#5a5568');
  }else{
    ball(collar,0,-.046,.139,data.transformed?.112:.169,data.transformed?.126:.212,.077,'#fed278','amber clasp');
  }
}

function greenCape(root,data,parts) {
  const { polygon,tube }=parts;
  // A full cape on the tall rectangle. For a pierced or layered shape pick
  // a real back face and keep its cape local so openings still show through.
  const rear=data.cells.filter(c=>!c.z);
  const distance=c=>Math.hypot(c.x+.5-data.width/2,c.y+.5-data.height*.42);
  const anchor=rear.reduce((a,b)=>distance(a)<distance(b)?a:b);
  const x=data.transformed?anchor.x+.5-data.width/2:0;
  const y=data.transformed?anchor.y+1.251:6.26;
  const w=data.transformed?Math.min(2.84,data.width*1.131):8.61;
  const h=data.transformed?Math.min(2.83,y-.34):5.84;
  const cape=group(root,'green cape',x,y,-data.depth/2-.136);
  polygon(cape,[[-w*.437,0],[w*.437,0],[w*.513,-h],[0,-h*.947],[-w*.513,-h]],
    .134,'#215d2f',0,0,0,'cape lining');
  for(const side of [-1,1]){
    polygon(cape,[[0,0],[side*w*.445,0],[side*w*.519,-h],[side*w*.23,-h*.94]],
      .036,'#318842',0,0,-.034,'emerald fold');
    tube(cape,[[side*w*.427,0,0],[side*w*.455,-h*.394,-.025],[side*w*.513,-h,-.034]],
      .044,'#79b437',false,'cape hem');
  }
}

function rainbowBadges(root,data,clear,parts) {
  // Fifteen rainbows of seven colors make 105 stripes in one draw call.
  // Compact sculptures can carry several rainbows on one exposed tile.
  const distance=c=>Math.hypot(c.x+.5-data.width*.794,c.y+.5-data.height*.603);
  const spots=data.transformed ? clear.slice().sort((a,b)=>distance(a)-distance(b)).slice(0,15)
    : clear.filter(c=>c.x>=9&&c.y>=5&&c.y<=7);
  if(!spots.length)return;
  const shades=['#cc3653','#ff9a33','#fbd737','#3da55e','#28b6d5','#4953be','#8338a8'];
  const arc=new THREE.TorusGeometry(1,.079,6,16,Math.PI);
  const stripes=new THREE.InstancedMesh(arc,parts.material('#ffffff'),15*shades.length);
  stripes.name='rainbow badges';
  stripes.userData.rainbows=15;
  root.add(stripes);
  const matrix=new THREE.Matrix4();
  const perRow=Math.ceil(Math.sqrt(15/spots.length));
  for(let i=0;i<15;i++){
    const cell=spots[i%spots.length], index=Math.floor(i/spots.length);
    const x=cell.x-data.width/2+(index%perRow+.5)/perRow;
    const y=cell.y+.35+(Math.floor(index/perRow)+.28)/perRow;
    const z=(cell.z??0)-(data.depth-1)/2+.563;
    shades.forEach((color,j)=>{
      const r=(.428-j*.048)/perRow;
      stripes.setMatrixAt(i*shades.length+j,matrix.makeScale(r,r,r).setPosition(x,y,z+j*.007));
      stripes.setColorAt(i*shades.length+j,new THREE.Color(color));
    });
  }
}

function racingBand(root,data,clear,visible,parts) {
  const { box,roundedPackBox,drawDigits }=parts;
  const band=data.transformed ? pin(root,data,clear,visible,.5,.789,'racing band',parts)
    : group(root,'racing band',0,8.46,.515);
  const w=data.transformed?.942:10.06;
  const h=data.transformed?.741:2.157;
  roundedPackBox(band,0,0,.079,w,h,.159,'#39229e','indigo edging');
  box(band,0,0,.151,w-.031,h*.666,.069,'#a698ff','lavender stripe');
  const lettering=group(band,'racing number',0,0,.209,data.transformed?.582:1.87);
  drawDigits(lettering,106,'#b81a35',.049);
}

export function hundredsAccessories(root,data,face,top,visible,parts) {
  const { ball,polygon,star }=parts;
  const n=data.number,clear=clearCells(data,face,visible);
  if([101,102,104].includes(n))headwear(root,data,top,parts);
  if([102,103,108].includes(n))necklace(root,data,clear,visible,parts);
  if(n===104){
    greenCape(root,data,parts);
    const bow=data.transformed ? pin(root,data,clear,visible,.5,.396,'red and green bow tie',parts)
      :group(root,'red and green bow tie',0,4.844,.527,1.475);
    for(const side of [-1,1]){
      polygon(bow,[[0,.069],[side*.31,.258],[side*.436,.175],[side*.436,-.175],[side*.31,-.258],[0,-.069]],
        .135,side<0?'#d52e3c':'#40882b',0,0,0,'bow wing');
    }
    ball(bow,0,0,.141,.131,.129,.098,'#90cb40','bow knot');
  }
  if(n===105)rainbowBadges(root,data,clear,parts);
  if(n===106)racingBand(root,data,clear,visible,parts);
  if(n===109){
    const badge=pin(root,data,clear,visible,.718,.152,'silver star pin',parts);
    ball(badge,0,0,.079,.409,.409,.088,'#ecf0ee','pin backing');
    star(badge,0,0,.154,.314,.148,'#389b6a');
  }
}

export function hundredsBoot(pivot,n,side,{box,cylinder,roundedPackBox}) {
  if(n===105){
    cylinder(pivot,0,-.124,.023,.157,.202,side<0?'#913636':'#1688ac','climbing boot');
    for(const y of [-.087,-.176])box(pivot,0,y,.163,.253,.032,.025,'#fff4db','boot lace');
  }
  if(n===110){
    cylinder(pivot,0,-.108,.02,.154,.195,'#f7f7f5','white sock');
    roundedPackBox(pivot,0,-.242,.136,.426,.226,.579,'#b52034','red boot');
    box(pivot,0,-.193,.416,.35,.064,.027,'#fffaf1','white boot stripe');
  }
}
