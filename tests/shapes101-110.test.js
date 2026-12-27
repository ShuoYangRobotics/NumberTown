import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterArrangements } from '../dist/arrangements.js';
import { playForms } from '../dist/play-forms.js';

const picture = n => playForms(n)[2];
const model = n => playForms(n)[3];
const extras = shape => shape.cells.slice(100);
const at = (shape, x, y, z = 0) => shape.cells.some(c => c.x === x && c.y === y && c.z === z);
const geometry = shape => shape.cells.map(c => [c.x,c.y,c.z].join(',')).sort().join(';');

test('101–110 add two forms each, starting with a tower, illustration, picture and sculpture', () => {
  const pictures = ['giant-101', 'storybook', 'microphone', 'magic-hat', 'cyan-row',
    'racer', 'rainbow-edge', 'sand-timer', 'silver-plus', 'whiskers'];
  const models = ['mortarboard', 'ballpark', 'concert-stage', 'magic-box', 'step-pyramid',
    'podium', 'rainbow-loop', 'timepiece', 'space-cross', 'piano'];
  for (let n = 101; n <= 110; n++) {
    const forms = playForms(n);
    assert.equal(forms.length, 100 + 2 * (n - 100));
    assert.equal(new Set(forms.map(geometry)).size, forms.length);
    assert.deepEqual([forms[0].width, forms[0].height, forms[0].depth], [1, n, 1]);
    assert.equal(forms[1].formId, 'original');
    assert.equal(picture(n).formId, pictures[n - 101]);
    assert.equal(picture(n).family, 'picture');
    assert.equal(model(n).formId, models[n - 101]);
    assert.equal(model(n).family, 'sculpture');
    assert.equal(forms.at(-1).shapeKind, 'crazy');
    assert.ok(forms.filter(f => f.depth > 1).length >= 75);
    for (const shape of forms.filter(f => f.family === 'funny')) {
      assert.ok(Math.hypot(shape.width, shape.depth) <= Math.hypot(11, 1), n + '/' + shape.formId);
    }
    for (const shape of forms.filter(f => ['picture', 'sculpture'].includes(f.family))) {
      assert.deepEqual(extras(shape).map(c => c.color), extras(forms[1]).map(c => c.color));
    }
  }
});

test('the signature pictures keep their digits, pages, colored details and reference poses', () => {
  const digits = picture(101);
  for (let y = 1; y < digits.height; y++) {
    assert.ok(at(digits, 2, y) && at(digits, 16, y));
    assert.ok(!at(digits, 5, y) && !at(digits, 13, y));
    assert.equal(at(digits, 9, y), y === 1 || y === 11);
  }
  const book = picture(102);
  assert.equal(book.cells.filter(c => c.x < book.width / 2).length, 51);
  for (const c of book.cells) assert.ok(at(book, book.width - 1 - c.x, c.y));
  assert.deepEqual(extras(picture(103)).map(c => c.y), [9, 7, 5]);
  assert.deepEqual(extras(picture(104)).map(c => c.x), [5, 6, 7, 8]);
  assert.ok(extras(picture(105)).every(c => c.y === 10));
  assert.deepEqual(extras(picture(106)).map(c => c.x), [3, 4, 5, 11, 12, 13]);
  assert.deepEqual(extras(picture(107)).map(c => [c.x, c.y]), Array.from({ length: 7 }, (_, y) => [10, y]));
  assert.equal(new Set(extras(picture(107)).map(c => c.color)).size, 7);
  assert.ok(extras(picture(108)).every(c => [5, 6].includes(c.x) && c.y >= 6 && c.y <= 9));
  assert.ok(extras(picture(109)).every(c => c.x >= 6 && c.x <= 8 && c.y >= 10));
  assert.equal(extras(picture(110)).filter(c => c.x < 6).length, 5);
  assert.ok(at(playForms(101)[4], 0, 10));
  assert.deepEqual(extras(playForms(103)[4]).map(c => [c.x, c.y]), [[9,10], [10,10], [10,9]]);
});

test('turning the models reveals a stadium, pillars, hollow box, podium, arch and white keys', () => {
  const base = n => model(n).cells.slice(0, 100);
  assert.equal(base(101).filter(c => c.y === 3).length, 64);
  assert.ok(!at(model(102), 3, 1, 3));
  for (let y = 1; y <= 5; y++) assert.equal(base(103).filter(c => c.y === y).length, 8);
  assert.ok(!at(model(104), 2, 2, 2));
  assert.equal(base(105).filter(c => c.y === 4).length, 4);
  assert.deepEqual([0, 3, 6].map(x => base(106).filter(c => c.x === x).length), [12, 15, 6]);
  for (let z = 0; z < 2; z++) {
    assert.equal(base(107).filter(c => c.z === z).length, 50);
    for (let y = 0; y < 6; y++) for (let x = 3; x <= 6; x++) assert.ok(!at(model(107), x, y, z));
  }
  assert.deepEqual(extras(model(107)).map(c => c.x), [1,2,3,4,5,6,7]);
  assert.deepEqual([0,1,2,3,4,5].map(y => base(108).filter(c => c.y === y).length), [25,16,9,9,16,25]);
  assert.equal(base(109).filter(c => [c.x, c.y, c.z].every(k => k >= 3 && k < 7)).length, 64);
  assert.ok(extras(model(110)).every((c, i) => c.x === i && c.y === 2 && c.z === 5));
});

test('fifteen toys show four matching quarters of a hundred, with the extra cubes in front', () => {
  const ids = ['buttercup', 'owl', 'glider', 'spaceship', 'arrow', 'elephant', 'trophy', 'giraffe',
    'skate', 'moon', 'fishbone', 'prism-tree', 'tent', 'target', 'plane'];
  for (let n = 101; n <= 110; n++) for (const id of ids) {
    const toy = getCharacterArrangements(n).find(shape => shape.formId === id);
    assert.ok(toy, n + '/' + id);
    assert.equal(toy.depth, 5);
    for (let z = 0; z < 5; z++) assert.equal(toy.cells.filter(c => c.z === z).length, z === 4 ? n - 100 : 25);
    for (const { x, y, z } of toy.cells) if (z > 0) assert.ok(at(toy, x, y, z - 1), id);
  }
});
