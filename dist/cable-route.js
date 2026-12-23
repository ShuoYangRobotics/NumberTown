// Heights are in world metres. North is negative z. The car's origin is its floor.
export const BASE_STATION = Object.freeze({ x:-32, z:56, height:0 });
export const TOP_STATION = Object.freeze({ x:-32, z:-540, height:1000 });
export const BASE_DECK = Object.freeze({ x:-32, z:61, width:44, depth:36, height:0 });
export const SKY_DECK = Object.freeze({ x:-32, z:-584, width:104, depth:88, height:1000 });
export const BASE_LANDMARK = Object.freeze({
  id:'cable-base', name:'Cable car', x:BASE_STATION.x, z:BASE_STATION.z, radius:24,
  arrival:Object.freeze({x:BASE_STATION.x,z:BASE_STATION.z+12}),
  description:'Board the gondola for the 1,000 m sky deck.',
});
export const SKY_LANDMARK = Object.freeze({
  id:'sky-deck', name:'Sky deck', x:SKY_DECK.x, z:SKY_DECK.z, radius:45,
  arrival:Object.freeze({x:TOP_STATION.x,z:TOP_STATION.z-14}),
  description:'See both riverbanks and the sea from 1,000 metres up.',
});

export function onDeck(point, deck, inset=0) {
  return Math.abs(point.x-deck.x)<=deck.width/2-inset && Math.abs(point.z-deck.z)<=deck.depth/2-inset;
}

export function stationFloor(x,z,radius=0) {
  if (onDeck({x,z},SKY_DECK,radius>0?radius+.35:0)) return SKY_DECK.height;
  if (onDeck({x,z},BASE_DECK,radius)) return BASE_DECK.height;
  return null;
}

const span=BASE_STATION.z-TOP_STATION.z;
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));

// Horizontal loading bays, parabolic transitions and a straight central span.
// The cables and the moving cabins are sampled from exactly the same curve.
export function cablePoint(t) {
  const d=span*clamp(t);
  const u=Math.max(0,Math.min(d,span-d)-7);
  const rise=(u<10 ? u*u/20 : u-5)/(span-24);
  return {x:BASE_STATION.x, y:.4+TOP_STATION.height*(d<span/2 ? rise : 1-rise), z:BASE_STATION.z-d};
}

// A broad summit with fluted ridges and a steep south face. Keep the two
// lower walking terraces in a separate foothill, clear of the cable line.
const spurs=[
  [-304,-505,585,222,298],[-198,-378,435,208,262],[122,-600,658,215,246],
  [353,-472,476,280,310],[569,-517,701,310,379],[850,-396,398,285,280],
  [1030,-535,550,290,337],
];
export function alpineHeight(x,z) {
  if(z>-104)return 0;
  const dx=Math.max(0,Math.abs(x-SKY_DECK.x)-SKY_DECK.width/2);
  const dz=Math.max(0,Math.abs(z-SKY_DECK.z)-SKY_DECK.depth/2);
  const r=Math.hypot(dx/323,dz/396);
  const ridge=Math.sin(.032*x+.013*z)*Math.cos(.027*z-.008*x);
  let h=SKY_DECK.height-2-r*(1010+80*ridge);
  for (const [px,pz,peak,w,d] of spurs) {
    const radius=Math.hypot((x-px)/w,(z-pz)/d);
    if(radius<1)h=Math.max(h,peak*(1-radius)**.78*(1+.11*ridge));
  }
  return Math.max(0,h)*smooth((-z-104)/110);
}

export function stationTerrain(x,z,height) {
  const dx=Math.abs(x-BASE_STATION.x);
  // Carve a level forecourt and keep the first part of the ascent out of rock.
  if (dx<38 && z>-20) {
    const edge=Math.max(0,dx-BASE_DECK.width/2-2);
    height*=smooth(Math.hypot(edge/14,Math.max(0,40-z)/46));
  }
  return height;
}

export const SECOND_CAR_OFFSET=8;
export const SKY_TELESCOPES=[[-72,-544],[-52,-544],[-4,-544],[9,-544],[-80,-582],[16,-582],[-52,-624],[-12,-624]];
export const SKY_BENCHES=[[-62,-554],[0,-554],[-62,-614],[0,-614],[-72,-588],[8,-588]];
export const CABLE_OBSTACLES=Object.freeze([
  {id:'lower-bays',kind:'station',x:BASE_STATION.x-8,z:BASE_STATION.z-10,w:24,d:15},
  {id:'upper-bays',kind:'station',x:TOP_STATION.x-8,z:TOP_STATION.z-5,w:24,d:5},
  ...SKY_TELESCOPES.map(([x,z],i)=>({id:'sky-scope-'+i,kind:'furniture',x,z,radius:1.25})),
  ...SKY_BENCHES.map(([x,z],i)=>({id:'sky-bench-'+i,kind:'furniture',x:x-3,z:z-.8,w:6,d:1.6})),
].map(Object.freeze));

// The paired cars trade places on every trip, so a cabin is always available
// at both ends, even after changing friends at the summit.
export const TRIP_SECONDS=24;
export function createCableState() {
  return {rider:null,ascending:true,secondary:false,elapsed:0,t:0};
}

export function boardingStation(player) {
  const station=onDeck(player,SKY_DECK)?TOP_STATION:BASE_STATION;
  if(station===BASE_STATION&&!onDeck(player,BASE_DECK))return null;
  if(player.queueSpot?.x===player.x&&player.queueSpot.z===player.z)return station;
  const dx=Math.max(0,Math.abs(player.x-station.x-SECOND_CAR_OFFSET/2)-SECOND_CAR_OFFSET/2);
  return Math.hypot(dx,player.z-station.z)<=18+(player.radius??0) ? station : null;
}

// Look for a free spot on the boarding apron before considering the rest of
// the deck. If the apron fills up, the next visitor boards from the end of
// the queue. Walking away from that exact spot restores normal proximity.
export function stationLanding(landmark,radius,isFree) {
  const deck=landmark.id===SKY_LANDMARK.id?SKY_DECK:BASE_DECK;
  const {x,z}=landmark.arrival;
  const station=deck===SKY_DECK?TOP_STATION:BASE_STATION;
  const limit=Math.hypot(deck.width/2,deck.depth);
  const lastBoardingRing=18+radius+Math.hypot(SECOND_CAR_OFFSET,z-station.z);
  let overflow=null;
  for(let r=0;r<=limit;r++){
    const samples=Math.max(1,Math.ceil(2*Math.PI*r));
    for(let i=0;i<samples;i++){
      const angle=i*2*Math.PI/samples;
      const point={x:x+r*Math.cos(angle),z:z+r*Math.sin(angle)};
      if(!onDeck(point,deck,radius))continue;
      const inRange=boardingStation({...point,radius});
      if((!inRange&&overflow)||!isFree(point))continue;
      if(inRange)return point;
      overflow={...point,queueSpot:point};
    }
    if(overflow&&r>=lastBoardingRing)break;
  }
  return overflow;
}

export function boardCable(state,player) {
  const station=boardingStation(player);
  if(state.rider!==null || !station || player.jump>0)return false;
  state.ascending=station===BASE_STATION;
  state.secondary=state.ascending ? state.t===1 : state.t===0;
  state.rider=player.number;
  state.elapsed=0;
  return true;
}

export function passengerPose(state) {
  const pose=cablePoint(state.secondary?1-state.t:state.t);
  if(state.secondary)pose.x+=SECOND_CAR_OFFSET;
  return pose;
}

// There is intentionally no "leave" transition. A trip finishes at a station.
export function stepCable(state,dt,fast=false) {
  if(state.rider===null || !Number.isFinite(dt) || dt<=0)return null;
  state.elapsed=Math.min(TRIP_SECONDS,state.elapsed+dt*(fast?2:1));
  // Ease for the first and last tenth of each trip, cruise at constant speed.
  const u=state.elapsed/TRIP_SECONDS;
  const progress=u<.1 ? u*u/.18 : u>.9 ? 1-(1-u)**2/.18 : (u-.05)/.9;
  state.t=state.ascending!==state.secondary ? progress : 1-progress;
  if(state.elapsed<TRIP_SECONDS)return null;
  state.rider=null;
  return state.ascending ? SKY_LANDMARK : BASE_LANDMARK;
}
