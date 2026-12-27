import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterArrangements as forms, getNextArrangement } from '../dist/arrangements.js';
import { getCharacterDefinition } from '../dist/character-data.js';

const picture = n => getNextArrangement(n, 'original');
const at = (form, x, y, z = 0) => form.cells.find(c => c.x === x && c.y === y && c.z === z);
const geometry = form => form.cells.map(({ x, y, z }) => [x, y, z].join(',')).sort().join(';');
const palette = cells => cells.map(c => [c.color, c.outline].join('/')).sort();

test('each new friend adds two more unique arrangements, with a tower, a picture and a sculpture', () => {
  const pictures = ['star', 'bow-tie', 'crown', 'clover', 'whale', 'gamepad', 'palette', 'octopus', 'snowflake', 'lighthouse'];
  const sculptures = ['cube-frame', 'well', 'cake', 'cross', 'windmill', 'terraces', 'chair', 'lookout', 'temple', 'viaduct'];
  for (let n = 81; n <= 90; n++) {
    const all = forms(n);
    assert.equal(all.length, 60 + (n - 81) * 2);
    assert.equal(new Set(all.map(geometry)).size, all.length);
    assert.equal(picture(n).formId, pictures[n - 81]);
    assert.equal(getNextArrangement(n, picture(n).formId).formId, sculptures[n - 81]);
    assert.ok(all[2].depth > 1);
    assert.equal(all.filter(f => f.width === 1 && f.height === n && f.depth === 1).length, 1);
    assert.ok(all.filter(f => f.depth > 1).length >= 18);
    for (const shape of all.filter(f => f.family === 'funny')) {
      assert.ok(Math.hypot(shape.width, shape.depth) <= Math.hypot(11, 1), n + '/' + shape.formId);
    }
  }
});

test('the colored ones make recognizable details from the red star tip to a silver snowflake center', () => {
  const areas = {
    81: c => c.y === 12,
    82: c => c.y === 5 && (c.x === 2 || c.x === 9),
    83: c => c.y === 9 || c.x === 6 && c.y === 8,
    84: c => [4, 5].includes(c.x) && [6, 7].includes(c.y),
    85: c => c.y >= 8,
    86: c => c.y === 6 && [3, 10].includes(c.x) || c.y === 5 && [2, 4, 9, 11].includes(c.x),
    87: c => c.y === 8 && [3, 6].includes(c.x) || c.y === 7 && [2, 8].includes(c.x)
      || c.y === 5 && [1, 9].includes(c.x) || c.y === 4 && c.x === 9,
    88: c => c.y === 0,
    89: c => Math.abs(c.x - 6) <= 1 && Math.abs(c.y - 6) <= 1,
  };
  for (const [key, area] of Object.entries(areas)) {
    const n = Number(key), original = getCharacterDefinition(n);
    assert.deepEqual(palette(picture(n).cells.filter(area)), palette(original.cells.slice(80)), key);
  }
  assert.equal(picture(82).cells.filter(c => c.x < 6).length, 41);
  assert.equal(picture(82).cells.filter(c => c.x >= 6).length, 41);
  assert.equal(new Set(picture(87).cells.slice(80).map(c => c.color)).size, 7);
  for (let x = 0; x < 15; x++) {
    for (const y of [0, 1]) assert.equal(Boolean(at(picture(88), x, y)), x % 2 === 0, 'eight separate arm tips');
  }
  for (const color of new Set(picture(90).cells.map(c => c.color))) {
    assert.equal(picture(90).cells.filter(c => c.color === color).length, 30);
  }
});

test('turning the camera reveals a hollow frame and well, seats, candles, lookout legs and viaduct arches', () => {
  const frame = forms(81)[2];
  assert.deepEqual([frame.width, frame.height, frame.depth], [8, 8, 8]);
  assert.equal(frame.cells.filter(c => [c.x, c.y, c.z].filter(k => k === 0 || k === 7).length >= 2).length, 80);
  assert.ok(at(frame, 1, 0, 1));
  const well = forms(82)[2];
  for (let y = 0; y < 7; y++) assert.ok(!at(well, 2, y, 2));
  assert.equal(forms(83)[2].cells.filter(c => c.y === 3).length, 3);
  const chair = forms(87)[2];
  assert.equal(chair.cells.filter(c => c.y === 0).length, 4);
  assert.equal(chair.cells.filter(c => c.y === 3).length, 24);
  const lookout = forms(88)[2];
  assert.equal(lookout.cells.filter(c => c.y === 0).length, 4);
  assert.equal(lookout.cells.filter(c => c.y === 5).length, 36);
  const viaduct = forms(90)[2];
  for (const x of [2, 3, 6, 7]) for (const z of [0, 1, 2]) {
    assert.ok(at(viaduct, x, 3, z));
    for (let y = 0; y < 3; y++) assert.ok(!at(viaduct, x, y, z));
  }
});

test('the top and side decompositions keep eight complete tens and every colored one', () => {
  for (let n = 81; n <= 89; n++) for (const side of ['top', 'side']) {
    const shape = forms(n).find(f => f.formId === 'tens-' + side);
    const { width, height } = shape.decomposition.body;
    assert.equal(width * height, 80);
    const ones = shape.cells.filter(c => side === 'top' ? c.y >= height : c.x >= width);
    assert.deepEqual(palette(ones), palette(getCharacterDefinition(n).cells.slice(80)));
  }
});
