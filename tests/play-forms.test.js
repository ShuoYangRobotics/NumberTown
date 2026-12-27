import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getCharacterMetrics } from '../dist/character-data.js';
import { getCharacterArrangements, findArrangementPosition } from '../dist/arrangements.js';
import { formName, startingForm, playForms, nextPlayForm } from '../dist/play-forms.js';
import { shapePreview } from '../dist/shape-gallery.js';
import { createCharacter } from '../dist/characters3d.js';
import { OBSTACLES, FRIEND_STARTS, WORLD } from '../dist/world-data.js';
import { PARK_OBSTACLES } from '../dist/park.js';
import { FOOTBALL_OBSTACLES } from '../dist/football.js';
import { TRAIN_OBSTACLES } from '../dist/train-park.js';
import { TERRAIN_OBSTACLES, groundHeight } from '../dist/terrain-data.js';
import { MAGIC_LAND } from '../dist/magic-land.js';
import { collides } from '../dist/navigation.js';

test('one straight column for every positive number, with no duplicate layouts or missing designs', () => {
  assert.equal(startingForm(0).cells.length, 0);
  assert.equal(formName(startingForm(0)), 'Floating smile');
  for (let n=1; n<=110; n++) {
    const column = startingForm(n), cycle = playForms(n), canonical = getCharacterArrangements(n);
    assert.equal(formName(column), 'Tower');
    assert.equal(column.cells.length, n);
    assert.ok(column.cells.every(c => c.x === 0 && (c.z ?? 0) === 0));
    assert.deepEqual(column.cells.map(c=>c.y).sort((a,b)=>a-b), Array.from({length:n},(_,i)=>i));
    assert.equal(cycle[0], column);
    assert.equal(cycle.length, canonical.length);
    assert.ok(cycle.every(f => canonical.includes(f)));
    if (column !== canonical[0]) assert.equal(nextPlayForm(n,column.formId),canonical[0]);
    let current = column;
    const seen = new Set();
    for (let i=0; i<cycle.length; i++) {
      seen.add(current.formId);
      current=nextPlayForm(n,current.formId);
    }
    assert.equal(current,column);
    assert.equal(seen.size,canonical.length);
  }
});

test('the initial 3D bodies use the same small radius for navigation as their one-wide tower', () => {
  for (let n = 1; n <= 110; n++) {
    const definition = startingForm(n), metrics = getCharacterMetrics(definition);
    const model = createCharacter(n,{definition});
    assert.deepEqual([model.width,model.height,model.radius],[1,n,metrics.radius]);
    assert.equal(model.body.children.filter(c => c.userData.unitBlock).length, n);
    if (n===21) assert.ok(model.radius < 1.2, 'includes the scaled backpack');
    else assert.equal(model.radius,Math.SQRT1_2);
    model.dispose();
  }
});

test('all starting towers have ground clearance and 81–110 can unfold twice on arrival', () => {
  const scenery = [...OBSTACLES,...PARK_OBSTACLES,...FOOTBALL_OBSTACLES,...TRAIN_OBSTACLES,...TERRAIN_OBSTACLES];
  assert.equal(FRIEND_STARTS.length, CHARACTERS.length);
  const players = CHARACTERS.map(({number},i)=>({ ...FRIEND_STARTS[i], number, ...getCharacterMetrics(startingForm(number)) }));
  for (const player of players) {
    const obstacles = [...scenery,...players.filter(p=>p!==player).map(p=>({...p,radius:p.radius+.08}))];
    assert.equal(collides(player.x,player.z,obstacles,WORLD,player.radius),false,String(player.number));
    if (player.number<81) continue;
    for (const form of playForms(player.number).slice(1,3)) {
      const result = findArrangementPosition(player,form,{obstacles,world:WORLD,groundHeight});
      assert.ok(result,player.number+' '+form.label);
      Object.assign(player,result.position,result.metrics);
    }
  }
});

test('101–110 can cycle through every shape at the Magic Land arrival point without moving', () => {
  const obstacles = [...OBSTACLES, ...TERRAIN_OBSTACLES, ...PARK_OBSTACLES, ...FOOTBALL_OBSTACLES, ...TRAIN_OBSTACLES];
  for (let number = 101; number <= 110; number++) {
    const player = { number, ...MAGIC_LAND.arrival, ...getCharacterMetrics(startingForm(number)) };
    for (const form of playForms(number)) {
      const result = findArrangementPosition(player, form, { obstacles, world: WORLD, maxDistance: 0, groundHeight });
      assert.ok(result, number + ' ' + form.formId);
      assert.deepEqual(result.position, MAGIC_LAND.arrival);
      Object.assign(player, result.metrics);
    }
  }
});

test('gallery previews cover every positive character and every finite shape in its play cycle', () => {
  for(let n=1;n<=110;n++) for(const form of playForms(n)){
    assert.ok(formName(form));
    const svg=shapePreview(form);
    assert.match(svg,/^<svg viewBox=/);
    assert.match(svg,/<path d="M/);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
  }
});
