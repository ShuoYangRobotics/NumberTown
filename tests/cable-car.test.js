import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getCharacterMetrics } from '../dist/character-data.js';
import { WORLD, OBSTACLES } from '../dist/world-data.js';
import { groundHeight, TERRAIN_OBSTACLES } from '../dist/terrain-data.js';
import { collides, moveWithCollisions } from '../dist/navigation.js';
import { MOUNTAIN_TRAIL, MID_DECK, SUMMIT_DECK, mountainHeight } from '../dist/mountain-route.js';
import { startMountainWalk, walkVelocity } from '../dist/mountain-walk.js';
import { shouldStayAtScenicSpot } from '../dist/scenic-stay.js';
import { createCableCar } from '../dist/cable-car.js';
import {
  BASE_LANDMARK, SKY_LANDMARK, BASE_STATION, TOP_STATION, SKY_DECK,
  TRIP_SECONDS, SECOND_CAR_OFFSET, boardCable, boardingStation, stationLanding, createCableState,
  passengerPose, stepCable, cablePoint
} from '../dist/cable-route.js';

const obstacles=[...OBSTACLES,...TERRAIN_OBSTACLES];

test('guided walking uses the actual collision path and stops at 105 m in both directions',()=>{
  const player={...MOUNTAIN_TRAIL[0],radius:5.53};
  let distance=0;
  for(const [direction,destination,altitude] of [
    [1,MID_DECK,105],[1,SUMMIT_DECK,300],[-1,MID_DECK,105],[-1,MOUNTAIN_TRAIL[0],0]
  ]) {
    const walk=startMountainWalk(player,direction);
    const dt=.05;
    for(let i=0;i<1800;i++){
      const v=walkVelocity(walk,player,dt,direction<0);
      if(!v)break;
      distance+=moveWithCollisions(player,v.x*dt,v.z*dt,obstacles,WORLD);
    }
    assert.ok(Math.hypot(player.x-destination.x,player.z-destination.z)<.15, JSON.stringify({player,walk,destination}));
    assert.equal(groundHeight(player.x,player.z),altitude);
    assert.equal(shouldStayAtScenicSpot(player),altitude>0);
  }
  assert.ok(distance>1600);
});

test('every friend fits on both boarding areas and cannot step off the sky deck',()=>{
  for(const [landmark,station] of [[BASE_LANDMARK,BASE_STATION],[SKY_LANDMARK,TOP_STATION]]){
    const {x,z}=landmark.arrival;
    assert.equal(groundHeight(x,z),station.height);
    assert.equal(boardingStation({x,z}),station);
    for(const friend of CHARACTERS){
      assert.equal(collides(x,z,obstacles,WORLD,getCharacterMetrics(friend).radius),false);
      assert.ok(boardCable(createCableState(),{x,z,number:friend.number}));
    }
  }
  assert.equal(shouldStayAtScenicSpot(SKY_LANDMARK.arrival),true);
  for(const [dx,dz] of [[0,44],[0,-44],[52,0],[-52,0]]) {
    const x=SKY_DECK.x+dx,z=SKY_DECK.z+dz;
    assert.equal(groundHeight(x,z),1000);
    assert.ok(collides(x,z,obstacles,WORLD));
  }
});

test('only arrival releases the passenger, including Zero, with a return or a second ascent ready',()=>{
  const state=createCableState();
  const base={number:0,...BASE_LANDMARK.arrival},top={number:60,...SKY_LANDMARK.arrival};
  assert.equal(boardCable(state,{...base,jump:1}),false);
  assert.equal(boardCable(state,{...base,z:100}),false);
  assert.ok(boardCable(state,base));
  assert.equal(stepCable(state,TRIP_SECONDS/2),null);
  assert.equal(state.rider,0);
  assert.ok(Math.abs(passengerPose(state).y-500.4)<1e-6);
  assert.equal(boardCable(state,top),false);
  assert.equal(stepCable(state,TRIP_SECONDS/4,true),SKY_LANDMARK);
  assert.equal(state.rider,null);
  assert.equal(stepCable(state,1),null);
  assert.ok(boardCable(state,{...base,number:21}));
  assert.equal(state.secondary,true);
  assert.equal(passengerPose(state).y,.4);
  assert.equal(stepCable(state,TRIP_SECONDS/2,true),SKY_LANDMARK);
  assert.ok(boardCable(state,top));
  assert.equal(passengerPose(state).y,1000.4);
  assert.equal(stepCable(state,TRIP_SECONDS-.01),null);
  assert.equal(state.rider,60);
  assert.equal(stepCable(state,.02),BASE_LANDMARK);
  assert.equal(state.rider,null);
});

test('both gondolas follow the same cable as their passengers and clear the mountain',()=>{
  const car=createCableCar();
  for(let i=0;i<=200;i++){
    const t=i/200;
    car.update(t,true);
    for(const secondary of [false,true]){
      const position=car.root.getObjectByName(secondary?'Gondola 2':'Gondola 1').position;
      const pose=passengerPose({t,secondary});
      assert.deepEqual(position.toArray(),[pose.x,pose.y,pose.z]);
      assert.equal(pose.x,cablePoint(t).x+(secondary?SECOND_CAR_OFFSET:0));
      assert.ok(pose.y>mountainHeight(pose.x,pose.z));
    }
  }
});

test('a crowded platform still has a safe boarding spot for the next visitor',()=>{
  const visitors=[];
  for(const number of [43,55,45,54,60,50,49,48]){
    const radius=getCharacterMetrics(number).radius;
    const isFree=p=>!collides(p.x,p.z,obstacles,WORLD,radius)&&
      visitors.every(v=>Math.hypot(v.x-p.x,v.z-p.z)>=v.radius+radius+.08);
    const spot=stationLanding(SKY_LANDMARK,radius,isFree);
    assert.ok(spot&&isFree(spot));
    const player={number,radius,...spot};
    assert.equal(boardingStation(player),TOP_STATION);
    visitors.push(player);
    assert.ok(boardCable(createCableState(),player));
  }
  const overflow=stationLanding(SKY_LANDMARK,1,p=>p.z<-570);
  assert.equal(boardingStation(overflow),TOP_STATION);
  assert.equal(boardingStation({...overflow,z:overflow.z-1}),null);
  assert.equal(stationLanding(BASE_LANDMARK,30,()=>true),null);
  const wide=stationLanding(SKY_LANDMARK,13.1,p=>!collides(p.x,p.z,obstacles,WORLD,13.1));
  assert.ok(wide);
  assert.equal(boardingStation({...wide,radius:13.1}),TOP_STATION);
});
