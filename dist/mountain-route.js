import { MOUNTAINS, riverX } from './geography.js';
import { stationFloor, stationTerrain, alpineHeight } from './cable-route.js';

const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
export const SUMMIT=Object.freeze({x:177,z:-203,height:300,pathWidth:16.6,shoulderWidth:16.4,turns:3,innerRadius:24});
export const SUMMIT_DECK=Object.freeze({x:SUMMIT.x,z:SUMMIT.z,width:32,depth:28,height:SUMMIT.height,entranceWidth:SUMMIT.pathWidth});
export const MID_DECK=Object.freeze({x:48,z:-63,width:32,depth:28,height:105,entranceWidth:SUMMIT.pathWidth});
const halfWidth=SUMMIT.pathWidth/2;

// Circular switchbacks meet their straights tangentially. Keep an exact sample
// at every gate so the flat planking and the last row of paving share an edge.
const raw=[{x:104,z:79}],distances=[0],spacing=.7;
function append(x,z){
  const p=raw.at(-1);
  distances.push(distances.at(-1)+Math.hypot(x-p.x,z-p.z));
  raw.push({x,z});
}
function straight(x,z){
  const p=raw.at(-1), count=Math.ceil(Math.hypot(x-p.x,z-p.z)/spacing);
  for(let i=1;i<=count;i++)append(p.x+(x-p.x)*i/count,p.z+(z-p.z)*i/count);
}
function bend(cx,cz,angle){
  const p=raw.at(-1),r=Math.hypot(p.x-cx,p.z-cz),start=Math.atan2(p.z-cz,p.x-cx);
  const count=Math.ceil(Math.abs(angle)*r/spacing);
  for(let i=1;i<=count;i++){
    const a=start+angle*i/count;
    append(cx+r*Math.cos(a),cz+r*Math.sin(a));
  }
}
straight(104,53);
const startClimb=distances.at(-1);
bend(128,53,Math.PI/2);
straight(145,29);
bend(145,5,-Math.PI);
straight(72,-19);
bend(72,-43,Math.PI/2);
const terraceStart=distances.at(-1);
straight(MID_DECK.x,MID_DECK.z+MID_DECK.depth/2);
straight(MID_DECK.x,MID_DECK.z);
export const MID_TRAIL_INDEX=raw.length-1;
straight(MID_DECK.x,MID_DECK.z-MID_DECK.depth/2);
straight(MID_DECK.x,-83);
const terraceEnd=distances.at(-1);
bend(72,-83,Math.PI/2);
straight(146,-107);
bend(146,-135,-Math.PI);
straight(78,-163);
bend(78,-208,Math.PI);
straight(147,-253);
bend(147,-223,Math.PI/2);
export const MOUNTAIN_PAVING_END=raw.length-1;
const summitStart=distances.at(-1);
straight(SUMMIT.x,SUMMIT.z-SUMMIT_DECK.depth/2);
straight(SUMMIT.x,SUMMIT.z);
const length=distances.at(-1);

// Integrate a steady grade with a short run-in and run-out. The flat stretches
// extend past both gates so even a wide footprint reaches each deck level.
function climb(distance,from,to){
  const ramp=24,run=to-from,d=clamp((distance-from)/run)*run;
  const rise=d<ramp ? d*d/(2*ramp) : d>run-ramp ? run-ramp-(run-d)**2/(2*ramp) : d-ramp/2;
  return rise/(run-ramp);
}
export const MOUNTAIN_TRAIL=Object.freeze(raw.map(({x,z},index)=>{
  const d=distances[index];
  const y=MID_DECK.height*climb(d,startClimb,terraceStart)+(SUMMIT.height-MID_DECK.height)*climb(d,terraceEnd,summitStart);
  return Object.freeze({x,y,z});
}));
export const MOUNTAIN_TRAIL_LANDMARK=Object.freeze({id:'mountain-trail',name:'Mountain trail',description:'Follow the paved bends to the 105 m terrace and the 300 m summit.',x:104,z:76,radius:16,arrival:Object.freeze({x:104,z:79})});
export const MID_LANDMARK=Object.freeze({id:'mid-deck',name:'105 m terrace',description:'Rest above the foothills or continue to the 300 m summit.',x:MID_DECK.x,z:MID_DECK.z,radius:14,arrival:Object.freeze({x:MID_DECK.x,z:MID_DECK.z})});
export const SUMMIT_LANDMARK=Object.freeze({id:'summit',name:'Mountain summit',description:'Look out across the river and town from the 300 m summit.',x:SUMMIT.x,z:SUMMIT.z,radius:14,arrival:Object.freeze({x:SUMMIT.x,z:SUMMIT.z})});

function deckRails(deck,id,through){
  const west=deck.x-deck.width/2,east=deck.x+deck.width/2,north=deck.z-deck.depth/2,south=deck.z+deck.depth/2;
  const gate=(side,z)=>[
    {id:id+'-'+side+'-west-rail',x1:west,z1:z,x2:deck.x-deck.entranceWidth/2,z2:z},
    {id:id+'-'+side+'-east-rail',x1:deck.x+deck.entranceWidth/2,z1:z,x2:east,z2:z},
  ];
  return Object.freeze([
    {id:id+'-west-rail',x1:west,z1:north,x2:west,z2:south},
    {id:id+'-east-rail',x1:east,z1:north,x2:east,z2:south},
    ...gate('north',north),
    ...(through?gate('south',south):[{id:id+'-south-rail',x1:west,z1:south,x2:east,z2:south}]),
  ].map(Object.freeze));
}
export const SUMMIT_RAILS=deckRails(SUMMIT_DECK,'summit',false);
export const MID_RAILS=deckRails(MID_DECK,'mid-deck',true);
function furniture(deck,id){
  return [
    {id:id+'-west-bench',kind:'furniture',x:deck.x-13.55,z:deck.z+.4,w:1.1,d:3.2},
    {id:id+'-east-bench',kind:'furniture',x:deck.x+12.45,z:deck.z-3.6,w:1.1,d:3.2},
    {id:id+'-telescope',kind:'furniture',x:deck.x+13,z:deck.z+11,radius:.75},
  ];
}
export const SUMMIT_OBSTACLES=Object.freeze([
  ...[...SUMMIT_RAILS,...MID_RAILS].map(rail=>({id:rail.id,kind:'rail',x:Math.min(rail.x1,rail.x2)-.09,z:Math.min(rail.z1,rail.z2)-.09,w:Math.abs(rail.x2-rail.x1)+.18,d:Math.abs(rail.z2-rail.z1)+.18})),
  ...furniture(SUMMIT_DECK,'summit'),...furniture(MID_DECK,'mid-deck'),
].map(Object.freeze));

const bounds={minX:Math.min(...raw.map(p=>p.x))-halfWidth,maxX:Math.max(...raw.map(p=>p.x))+halfWidth,minZ:Math.min(...raw.map(p=>p.z))-halfWidth,maxZ:79};
const segments=MOUNTAIN_TRAIL.slice(0,-1).map((a,index)=>{
  const b=MOUNTAIN_TRAIL[index+1],dx=b.x-a.x,dz=b.z-a.z;
  return {a,b,dx,dz,squared:dx*dx+dz*dz,index};
});
const bucketSize=8,buckets=new Map(),reach=halfWidth+SUMMIT.shoulderWidth+1;
for(const segment of segments){
  const {a,b}=segment;
  for(let x=Math.floor((Math.min(a.x,b.x)-reach)/bucketSize);x<=Math.floor((Math.max(a.x,b.x)+reach)/bucketSize);x++){
    for(let z=Math.floor((Math.min(a.z,b.z)-reach)/bucketSize);z<=Math.floor((Math.max(a.z,b.z)+reach)/bucketSize);z++){
      const key=`${x},${z}`;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(segment);
    }
  }
}
const withinBounds=(x,z,padding=0)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=bounds.minX-padding&&x<=bounds.maxX+padding&&z>=bounds.minZ-padding&&z<=bounds.maxZ+padding;
function project(x,z,nearbyOnly=false){
  const candidates=buckets.get(`${Math.floor(x/bucketSize)},${Math.floor(z/bucketSize)}`);
  if(!candidates&&nearbyOnly)return null;
  let best=null,bestSquared=Infinity,fraction=0;
  for(const segment of candidates||segments){
    const {a,dx,dz,squared}=segment,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/squared);
    const d=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2;
    if(d<bestSquared){bestSquared=d;best=segment;fraction=t;}
  }
  if(!best)return null;
  const {a,b,dx,dz,squared,index}=best,t=fraction;
  return {x:a.x+dx*t,y:a.y+(b.y-a.y)*t,z:a.z+dz*t,distance:Math.sqrt(bestSquared),progress:(distances[index]+Math.sqrt(squared)*t)/length,index,t};
}
export const nearestTrailPoint=(x,z)=>project(x,z);
export const mountainProgress=(x,z)=>nearestTrailPoint(x,z)?.progress??0;
const inside=(deck,x,z,inset=0)=>Math.abs(x-deck.x)<=deck.width/2-inset&&Math.abs(z-deck.z)<=deck.depth/2-inset;
function insideDeck(x,z,inset=0){return inside(SUMMIT_DECK,x,z,inset)||inside(MID_DECK,x,z,inset);}
function insideFootprint(x,z,inset=0){
  if(insideDeck(x,z,inset))return true;
  if(!withinBounds(x,z))return false;
  return project(x,z,true)?.distance<=halfWidth-inset;
}
export function isOnMountainRoute(x,z,radius=0){
  if(stationFloor(x,z,radius)!==null)return true;
  const edgeMargin=radius>0?.12:0;
  if(insideDeck(x,z,radius+edgeMargin))return true;
  if(!withinBounds(x,z,radius))return false;
  const nearest=project(x,z,true);
  if(!nearest)return false;
  // A wide character may straddle the trailhead and the open plain to its south.
  if(nearest.distance+radius<=halfWidth-edgeMargin)return true;
  if(!insideDeck(x,z,-radius)||!insideFootprint(x,z,edgeMargin))return false;
  // A footprint can straddle both the timber and the paving at the gates.
  // Check the unsupported corners between them to within the edge margin.
  const probes=Math.max(24,Math.ceil(Math.PI*radius/.1));
  for(let i=0;i<probes;i++)if(!insideFootprint(x+Math.cos(i*Math.PI*2/probes)*radius,z+Math.sin(i*Math.PI*2/probes)*radius,edgeMargin))return false;
  return true;
}
export function mountainWalkHeight(x,z){
  const station=stationFloor(x,z);
  if(station!==null)return station;
  if(inside(SUMMIT_DECK,x,z))return SUMMIT_DECK.height;
  if(inside(MID_DECK,x,z))return MID_DECK.height;
  if(!withinBounds(x,z))return null;
  const nearest=project(x,z,true);
  return nearest&&nearest.distance<=halfWidth?nearest.y:null;
}

const peaks=[[-75,4,64,90,76],[20,12,68,78,70],[104,1,74,76,79],[177,14,70,67,70],[304,5,74,76,79],[382,16,71,74,70],[478,0,74,94,83],[565,12,65,80,70]];
export function baseMountainHeight(x,z){
  let y=13+5*Math.sin(x*.027+.3)**2;
  for(const [px,pz,h,rx,rz] of peaks){const r=Math.hypot((x-px)/rx,(z-pz)/rz);if(r<1)y=Math.max(y,h*Math.pow(1-r,.69));}
  y*=.94+.06*Math.sin(x*.67+z*.19)*Math.cos(z*.47-x*.13);
  y*=smooth((MOUNTAINS.maxZ-z)/22);
  const gorge=smooth((Math.abs(x-riverX(z))-10)/14),backWall=smooth((-52-z)/13);
  const original=Math.max(0,y*(gorge+(1-gorge)*backWall));
  return stationTerrain(x,z,Math.max(original,alpineHeight(x,z)));
}

// A chain of overlapping spurs supports both lookouts. Keep the foothills
// clear of the gorge to the east and the cable line to the west.
const spurs=[
  [53,-57,111,79,95],[112,-75,118,102,105],[150,-140,168,89,117],
  [68,-158,202,106,125],[83,-226,258,128,142],[157,-230,286,134,141],
  [SUMMIT.x,SUMMIT.z,SUMMIT.height,136,133],
];
export function mountainHeight(x,z){
  let result=baseMountainHeight(x,z);
  if(x<=0||x>=214||z<=-335||z>79)return result;
  let ridge=0;
  for(const [px,pz,h,w,d] of spurs){
    const r=Math.hypot((x-px)/w,(z-pz)/d);
    if(r<1)ridge=Math.max(ridge,h*(1-r)**.69);
  }
  ridge*=1+.045*Math.sin(x*.19-z*.08)*Math.cos(z*.15+x*.069);
  const fade=smooth(Math.min(x,214-x,z+335,53-z)/28);
  result+=Math.max(0,ridge-result)*fade;
  const nearest=project(x,z,true);
  if(nearest){
    // Leave space for the diagonal of a terrain grid cell beyond each curb.
    const blend=1-smooth((nearest.distance-halfWidth-2.2)/(SUMMIT.shoulderWidth-2.2));
    result+=(Math.max(0,nearest.y-.2)-result)*blend;
  }
  for(const deck of [MID_DECK,SUMMIT_DECK]){
    const dx=Math.max(0,Math.abs(x-deck.x)-deck.width/2);
    const dz=Math.max(0,Math.abs(z-deck.z)-deck.depth/2);
    const blend=1-smooth((Math.hypot(dx,dz)-2.2)/12);
    result+=(deck.height-.2-result)*blend;
  }
  return result;
}
