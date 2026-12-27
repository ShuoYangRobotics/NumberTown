import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTS, GRID, MAGIC_LAND, actAt, applyMagicInk, dancePoint, inMagicLand, plotPosition } from '../dist/magic-land.js';
import { LANDMARKS, WORLD, OBSTACLES, ROAD_SEGMENTS } from '../dist/world-data.js';
import { TERRAIN_OBSTACLES, groundHeight } from '../dist/terrain-data.js';
import { createRoamingController } from '../dist/roaming.js';
import { collides } from '../dist/navigation.js';
import { createCharacter } from '../dist/characters3d.js';
import { playForms } from '../dist/play-forms.js';
import { getCharacterMetrics } from '../dist/character-data.js';

test('north is up on the XY map, with the positive Z axis rising above the same origin', () => {
  assert.deepEqual(plotPosition(GRID), {x:0,y:0,z:0});
  assert.deepEqual(plotPosition(MAGIC_LAND.arrival), {x:2,y:-3,z:0});
  const {x,z,unit,limit} = GRID;
  for (const sign of [-1,1]) {
    const corner = {x:x+sign*unit*limit, z:z-sign*unit*limit};
    assert.ok(inMagicLand(corner));
    assert.deepEqual(plotPosition(corner,unit*5), {x:sign*limit,y:sign*limit,z:5});
    assert.ok(!inMagicLand({...corner,x:corner.x+.01*sign}));
    assert.ok(!inMagicLand({...corner,z:corner.z-.01*sign}));
  }
});

test('the west market road leads to a walkable stage with room for even the longest pose', () => {
  const market = LANDMARKS.find(p=>p.id==='market');
  const path = ROAD_SEGMENTS.find(r=>r.id==='magic-approach');
  assert.equal(path.x1,GRID.x+GRID.unit*GRID.limit);
  assert.equal(path.z1,GRID.z);
  const obstacles=[...OBSTACLES,...TERRAIN_OBSTACLES];
  for(let x=market.x;x>=GRID.x;x--) {
    assert.equal(collides(x,GRID.z,obstacles,WORLD,3.6),false,'blocked road at '+x);
  }
  for(let x=-10;x<=10;x++)for(let y=-10;y<=10;y++){
    const east=GRID.x+x*GRID.unit, south=GRID.z-y*GRID.unit;
    assert.equal(groundHeight(east,south),0);
    assert.equal(collides(east,south,obstacles,WORLD,.71),false);
  }
  const row=playForms(110).find(f=>f.width===110);
  const {x,z}=MAGIC_LAND.arrival;
  assert.equal(collides(x,z,obstacles,WORLD,getCharacterMetrics(row).radius),false);
});

test('ink is local to the visitor and restores shared materials on leaving, including after a transformation', () => {
  const materials = model => {
    const result=[];
    model.root.traverse(child=>{if(child.material)result.push(child.material)});
    return result;
  };
  for (const number of [0,1,21,27,80,90,91,98,100]) {
    const other=createCharacter(number);
    const palette=materials(other);
    for (const definition of playForms(number).slice(0,3)) {
      const model=createCharacter(number,{definition});
      const before=materials(model);
      applyMagicInk(model.root,true);
      const ink=materials(model);
      assert.ok(ink.length>0 && ink.every((m,i)=>m!==before[i]));
      applyMagicInk(model.root,true);
      assert.ok(materials(model).every((m,i)=>m===ink[i]));
      assert.ok(materials(other).every((m,i)=>m===palette[i]));
      applyMagicInk(model.root,false);
      applyMagicInk(model.root,false);
      assert.ok(materials(model).every((m,i)=>m===before[i]));
      model.dispose();
    }
    other.dispose();
  }
});

test('all four acts loop and every dancing glyph moves within the stage', () => {
  assert.deepEqual([0,16,32,48,64].map(actAt), [0,1,2,3,0]);
  for(const [act] of ACTS.entries()) {
    for (let i=0;i<32;i++) {
      const pose=dancePoint(act,i,32,0);
      assert.ok(pose.distanceTo(dancePoint(act,i,32,1))>.05);
      assert.ok(Math.abs(pose.x)<=51 && Math.abs(pose.y)<28 && Math.abs(pose.z)<=12);
      if(act===1) {
        const next=dancePoint(act,(i+1)%32,32,0);
        assert.ok(pose.distanceTo(next)>4, 'symbols crowded at the cusp of the heart');
      }
    }
  }
});

test('a roaming One Hundred can visit Magic Land from West Market and walk back', () => {
  const market=LANDMARKS.find(place=>place.id==='market');
  const visitor={number:100,...market.arrival,moving:false,yaw:0,...getCharacterMetrics(playForms(100)[1])};
  const controller=createRoamingController({
    obstacles:[...OBSTACLES,...TERRAIN_OBSTACLES],world:WORLD,
    destinations:[MAGIC_LAND,market],random:()=>.5,
  });
  let entered=false;
  for(let frame=0;frame<4000;frame++){
    controller.update([visitor],null,.1,frame/10);
    if(inMagicLand(visitor)) entered=true;
    if(controller.stateFor(visitor).visits===2)break;
  }
  assert.ok(entered);
  assert.equal(controller.stateFor(visitor).visits,2);
  assert.ok(Math.hypot(market.x-visitor.x,market.z-visitor.z)<market.radius);
});
