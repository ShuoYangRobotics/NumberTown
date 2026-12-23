import { MOUNTAIN_TRAIL, MID_TRAIL_INDEX, MID_DECK, SUMMIT_DECK, nearestTrailPoint } from './mountain-route.js';
import { onDeck } from './cable-route.js';

/** Walk to the next rest stop, in either direction. Rejoin the path down
 * the middle of the gate if a visitor has explored the sides of a deck. */
export function startMountainWalk(player,direction) {
  const here=nearestTrailPoint(player.x,player.z);
  const atTerrace=onDeck(player,MID_DECK);
  const stopHere=!atTerrace && (MID_TRAIL_INDEX-here.index-here.t)*direction>0;
  const end=stopHere ? MID_TRAIL_INDEX : direction>0 ? MOUNTAIN_TRAIL.length-1 : 0;
  let index=here.index+(direction>0?1:0);
  if(atTerrace)index=MID_TRAIL_INDEX;
  if(onDeck(player,SUMMIT_DECK))index=MOUNTAIN_TRAIL.length-1;
  return {direction,index,end,autoCamera:true,stalled:0};
}

// Bound each step by the distance left to the waypoint so low frame rates
// cannot skip a gate or overshoot a landing.
export function walkVelocity(walk,player,dt,fast=false) {
  while((walk.end-walk.index)*walk.direction>=0) {
    const p=MOUNTAIN_TRAIL[walk.index];
    const dx=p.x-player.x,dz=p.z-player.z,distance=Math.hypot(dx,dz);
    if(distance>.12) {
      const speed=Math.min(fast?18:10,distance/Math.max(.001,dt));
      return {x:dx/distance*speed,z:dz/distance*speed};
    }
    walk.index+=walk.direction;
  }
  return null;
}
