import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterDefinition } from '../dist/character-data.js';
import { getCharacterArrangements, getNextArrangement } from '../dist/arrangements.js';

const first = number => getNextArrangement(number, 'original');
const at = (form, x, y, z = 0) => form.cells.find(c => c.x === x && c.y === y && c.z === z);
const accents = form => form.cells.filter(c => c.color !== form.color);
const point = c => [c.x, c.y, c.z];

test('Sixty-One through Seventy can each reach a distinct design on the first T press', () => {
  const expected = ['heart', 'open-book', 'rainbow-arch', '4x4x4', 'tens-side',
    'stairs-up', 'rainbow-turrets', 'pink-cross', 'octagon', 'rainbow-arch'];
  for (let n = 61; n <= 70; n++) {
    const form = first(n);
    assert.equal(form.formId, expected[n - 61]);
    assert.equal(form.cells.length, n);
    if (n < 70) assert.equal(accents(form).length, n - 60);
    for (const shape of getCharacterArrangements(n).filter(f => f.family === 'funny')) {
      assert.ok(Math.hypot(shape.width, shape.depth) <= Math.hypot(11, 1), `${n}/${shape.formId} must fit wide trails`);
    }
  }
});

test('the first three designs feature a red heart, two pages of 31 and a golden keystone', () => {
  const heart = first(61), book = first(62), arch = first(63);
  assert.deepEqual(accents(heart).map(point), [[5, 5, 0]]);
  assert.equal(book.cells.filter(c => c.x < 5).length, 31);
  assert.equal(book.cells.filter(c => c.x >= 5).length, 31);
  assert.deepEqual(accents(book).map(point), [[4, 4, 0], [5, 4, 0]]);
  assert.deepEqual(accents(arch).map(point), [[4, 8, 0], [5, 8, 0], [6, 8, 0]]);
  for (let y = 0; y < 4; y++) assert.ok(!at(arch, 5, y), 'the arch must stay open');
});

test('a square of 64 folds into a solid cube with the four green blocks on the front', () => {
  const cube = first(64);
  assert.deepEqual([cube.width, cube.height, cube.depth], [4, 4, 4]);
  for (let z = 0; z < 4; z++) {
    assert.equal(cube.cells.filter(c => c.z === z).length, 16);
  }
  assert.deepEqual(accents(cube).map(point), [[1, 1, 3], [2, 1, 3], [1, 2, 3], [2, 2, 3]]);
  const volumes = {
    63: ['3x3x7'], 64: ['4x4x4', '2x4x8', '2x2x16'], 66: ['2x3x11'], 68: ['2x2x17'], 70: ['2x5x7'],
  };
  for (let n = 61; n <= 70; n++) {
    const solids = getCharacterArrangements(n).filter(f => f.shapeKind === 'cuboid');
    assert.deepEqual(solids.map(f => f.formId), volumes[n] ?? []);
    for (const solid of solids) assert.equal(solid.width * solid.height * solid.depth, n);
  }
});

test('alternate profiles retain the visible accent patterns in the reference sheets', () => {
  const step = first(65), stairs = first(66), tower = first(67), sash = first(68), octagon = first(69);
  assert.ok(accents(step).every(c => c.x === 6 && c.y < 5));
  for (let x = 0; x < 11; x++) assert.equal(stairs.cells.filter(c => c.x === x).length, x + 1);
  assert.ok(accents(stairs).every(c => c.y >= 8));
  assert.deepEqual(tower.cells.filter(c => c.y === 9).map(c => c.x), [0, 2, 4, 6]);
  assert.deepEqual(accents(tower).map(c => c.color), accents(getCharacterDefinition(67)).map(c => c.color));
  assert.ok(accents(tower).every(c => c.x === 3 && c.y >= 1 && c.y <= 7));
  for (const y of [0, 9]) assert.deepEqual(sash.cells.filter(c => c.y === y).map(c => c.x), [3, 4]);
  assert.ok(accents(sash).every(c => c.x >= 2 && c.x <= 5 && (c.y === 5 || c.y === 6)));
  assert.deepEqual(Array.from({ length: 9 }, (_, y) => octagon.cells.filter(c => c.y === y).length),
    [5, 7, 9, 9, 9, 9, 9, 7, 5]);
  assert.ok(accents(octagon).every(c => Math.abs(c.x - 4) <= 1 && Math.abs(c.y - 4) <= 1));
});

test('Seventy has a symmetric rainbow arch, a horizontal rainbow, and seven ten-block layers', () => {
  const arch = first(70);
  for (const cell of arch.cells) assert.equal(at(arch, 9 - cell.x, cell.y).color, cell.color);
  const forms = getCharacterArrangements(70);
  for (const [id, axis] of [['10x7', 'y'], ['2x5x7', 'z']]) {
    const form = forms.find(f => f.formId === id);
    for (let i = 0; i < 7; i++) {
      const strip = form.cells.filter(c => c[axis] === i);
      assert.equal(strip.length, 10);
      assert.ok(strip.every(c => c.color === at(forms[0], i, 0).color));
    }
  }
});

test('all ten friends get connected heart lobes and a toy engine with wheels and a cab window', () => {
  for (let n = 61; n <= 70; n++) {
    const forms = getCharacterArrangements(n);
    const heart = forms.find(f => f.formId === 'heart'), train = forms.find(f => f.formId === 'toy-train');
    assert.ok(at(heart, 3, 8) && at(heart, 7, 8) && !at(heart, 5, 8));
    assert.equal(heart.cells.filter(c => c.y === 0).length, 1);
    assert.equal(train.depth, 2);
    assert.ok(!at(train, 7, 4, 1) && !at(train, 8, 5, 1));
    assert.deepEqual(train.cells.filter(c => c.y === 0 && c.z === 1).map(c => c.x).sort(), [1, 2, 4, 5, 7, 8]);
  }
});
