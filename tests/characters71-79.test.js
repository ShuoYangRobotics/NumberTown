import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from '../dist/vendor/three.module.js';
import { getCharacterDefinition as original } from '../dist/character-data.js';
import { getCharacterArrangements as forms, createCrazyArrangement } from '../dist/arrangements.js';
import { createCharacter } from '../dist/characters3d.js';

test('Seventy-One to Seventy-Nine show each ten in its own color and the ones in the reference positions', () => {
  const palette = new Set(original(70).cells.map(c=>c.color));
  const accents = n => original(n).cells.filter(c=>!palette.has(c.color));
  for(let n=71;n<80;n++){
    for (const color of palette) assert.equal(original(n).cells.filter(c=>c.color===color).length,10);
    assert.equal(accents(n).length,n-70);
  }
  assert.deepEqual(accents(71).map(c=>[c.x,c.y]), [[6,10]]);
  assert.deepEqual(accents(72).map(c=>[c.x,c.y]), [[2,4],[5,4]]);
  assert.ok(accents(73).every(c=>c.y===5));
  assert.ok(accents(74).every(c=>[3,4].includes(c.x)&&c.y>=8));
  assert.ok(accents(75).every(c=>c.y===0&&c.x>=5));
  assert.deepEqual(Array.from({length:10},(_,i)=>original(76).cells.filter(c=>c.y===i).length),[4,6,8,10,10,10,10,8,6,4]);
  assert.equal(new Set(accents(77).map(c=>c.color)).size,7);
  assert.ok(accents(77).every(c=>c.y===10));
  assert.ok(original(78).cells.every(c=>c.y<=c.x));
  assert.ok(accents(79).every(c=>c.x===7&&c.y<9));
});

test('Seventy-Three spreads a rigid pair of diagonal wings and keeps the eyes level', () => {
  const definition=forms(73)[1], model=createCharacter(73,{definition});
  assert.equal(definition.formId,'spread-wings');
  assert.equal(model.body.rotation.z,Math.PI/4);
  const bounds=new Box3();
  model.root.updateMatrixWorld();
  for(const cube of model.body.children.filter(c=>c.userData.unitBlock))bounds.expandByObject(cube,true);
  const size=bounds.getSize(new Vector3());
  assert.ok(Math.abs(size.x-model.width)<1e-6 && Math.abs(size.y-model.height)<1e-6);
  assert.ok(Math.abs(bounds.min.y-.35)<1e-6);
  assert.ok(Math.abs(model.radius-Math.hypot(size.x,size.z)/2)<1e-6);
  const pupils=model.root.getObjectByName('expression happy').getObjectsByProperty('name','pupil');
  assert.equal(pupils.length,2);
  assert.equal(pupils[0].getWorldPosition(new Vector3()).y,pupils[1].getWorldPosition(new Vector3()).y);
  model.dispose();
});

test('Rainbow masks, pins and headwear follow the body through transformations', () => {
  const costumes = ['rainbow round frame','pink starburst mask','rainbow round frame','rainbow round frame','three-quarter pin','rainbow square frame','rainbow fan feather','step hero mask','gold headlamp'];
  for (let n=71;n<80;n++){
    const all=forms(n);
    for(const definition of [all[0],all[1],all.find(f=>f.height===1),createCrazyArrangement(n,2026)]) {
      const model=createCharacter(n,{definition});
      assert.ok(model.root.getObjectByName(costumes[n-71]),n+'/'+definition.formId);
      if(n===77)assert.equal(model.root.getObjectsByProperty('name','rainbow fan feather').length,7);
      if(n===78)assert.ok(model.root.getObjectByName('gold hat star'));
      if(n===79)assert.ok(model.root.getObjectByName('golden beard'));
      model.dispose();
    }
  }
});
