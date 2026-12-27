import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterArrangements as forms } from '../dist/arrangements.js';
import { playForms } from '../dist/play-forms.js';

const signature = n => playForms(n)[2];
const at = (form, x, y, z = 0) => form.cells.some(c => c.x === x && c.y === y && c.z === z);

test('91–100 each start with a tower, the illustrated design, and their own signature', () => {
  const ids = ['stairs-up', 'angel-wings', 'trident', 'fort', 'starfish', 'honeycomb', 'kite', 'butterfly-spots', 'giant-nine', 'hundred'];
  for (let n = 91; n <= 100; n++) {
    const cycle = playForms(n);
    assert.equal(cycle.length, n === 100 ? 100 : 80 + 2 * (n - 91));
    assert.deepEqual([cycle[0].width, cycle[0].height, cycle[0].depth], [1, n, 1]);
    assert.equal(cycle[1].formId, 'original');
    assert.equal(signature(n).formId, ids[n - 91]);
    assert.ok(cycle.filter(f => f.depth > 1).length >= 50);
    assert.equal(cycle.at(-1).shapeKind, 'crazy');
  }
});

test('the first pictures show the number patterns and the colored ones', () => {
  const stairs = signature(91);
  assert.equal(stairs.width, 13);
  for (let x = 0; x < 13; x++) assert.equal(stairs.cells.filter(c => c.x === x).length, x + 1);
  assert.equal(stairs.cells.at(-1).y, 12);
  const wings = signature(92);
  assert.equal(wings.cells.filter(c => c.x < 8).length, 46);
  for (const { x, y } of wings.cells) assert.ok(at(wings, 15 - x, y));
  assert.deepEqual(signature(93).cells.slice(90).map(c => [c.x, c.y]), [[6, 14], [0, 13], [12, 13]]);
  assert.deepEqual(signature(94).cells.slice(90).map(c => c.x), [0, 4, 8, 12]);
  const mouth = playForms(94)[3];
  assert.equal(mouth.formId, 'chomper');
  assert.ok(!at(mouth, 0, 4) && at(mouth, 5, 4));
  assert.deepEqual(signature(95).cells.slice(90).map(c => [c.x, c.y]), [[7, 13], [0, 8], [14, 8], [2, 0], [12, 0]]);
  for (const x of [3, 7]) for (const y of [2, 6, 10]) {
    assert.ok(!at(signature(96), x, y));
    assert.ok(at(signature(96), x, y - 2) && at(signature(96), x, y + 2));
  }
  const rainbow = signature(97).cells.slice(90);
  assert.equal(new Set(rainbow.map(c => c.color)).size, 7);
  assert.ok(rainbow.every(c => c.x === 6));
  assert.equal(signature(98).cells.slice(90).filter(c => c.x < 7).length, 4);
  assert.ok(signature(99).cells.slice(90).every(c => c.x >= 8 && c.y >= 4 && c.y <= 6));
});

test('100 has separate digit outlines on one connected base and a hollow castle with an open gate', () => {
  const digits = signature(100);
  assert.deepEqual([digits.width, digits.height, digits.depth], [18, 11, 1]);
  assert.equal(digits.cells.filter(c => c.y === 0).length, 18);
  for (let y = 1; y <= 10; y++) {
    for (const gap of [3, 4, 11]) assert.ok(!at(digits, gap, y));
    assert.ok(at(digits, 1, y) && at(digits, 2, y));
    for (const x of [5, 12]) assert.equal(at(digits, x + 2, y), y === 1 || y >= 9);
  }
  const castle = playForms(100)[3];
  assert.equal(castle.formId, 'great-castle');
  assert.equal(castle.cells.filter(c => c.y < 3).length, 80);
  assert.equal(castle.cells.filter(c => c.y === 5).length, 4);
  for (const x of [3, 4]) {
    assert.ok(!at(castle, x, 0, 7) && !at(castle, x, 1, 7) && at(castle, x, 2, 7));
    assert.ok(!castle.cells.some(c => c.x === x && c.z === 3));
  }
});

test('the twenty toy sculptures stack three matching layers of thirty under a raised crest', () => {
  const ids = ['duck', 'bunny', 'tulip', 'key', 'turtle', 'plus', 'shark', 'feline', 'bell', 'cloud',
    'bolt', 'car', 'apple', 'boat', 'home', 'cactus', 'bird', 'anchor', 'cup', 'note'];
  for (const id of ids) {
    const toy = forms(100).find(shape => shape.formId === id);
    assert.ok(toy, id);
    for (let z = 0; z < 4; z++) assert.equal(toy.cells.filter(c => c.z === z).length, z === 3 ? 10 : 30);
    for (const { x, y, z } of toy.cells) if (z > 0) assert.ok(at(toy, x, y, z - 1), id);
  }
});

test('all friends from two upward receive creative alternatives, including real depth', () => {
  assert.deepEqual(forms(2).map(f => [f.width, f.height, f.depth]), [[1,2,1], [2,1,1], [1,1,2]]);
  const three = forms(3);
  assert.equal(three.length, 15); // Three straight axes and four bends in each of three planes.
  assert.equal(three.filter(f => f.width * f.height * f.depth === 3).length, 3);
  for (let n = 3; n <= 110; n++) {
    const all = forms(n), inventions = all.filter(f => f.family === 'invention');
    assert.ok(inventions.length >= 10, String(n));
    assert.ok(inventions.some(f => f.depth > 1), String(n));
    assert.equal(all.at(-1).shapeKind, 'crazy');
  }
});
