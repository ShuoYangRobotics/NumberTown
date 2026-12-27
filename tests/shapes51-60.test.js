import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getCharacterDefinition } from '../dist/character-data.js';
import { getCharacterArrangements, getNextArrangement, createCrazyArrangement } from '../dist/arrangements.js';

const key = cell => `${cell.x},${cell.y},${cell.z ?? 0}`;
const geometry = form => form.cells.map(key).sort().join(';');
const palette = cells => cells.map(({ color, outline }) => JSON.stringify([color, outline ?? null])).sort();
const directions = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const oldKinds = ['diamond', 'butterfly', 'window-frame', 'robot', 'rocket', 'puppy', 'castle', 'bridge'];
const newKinds = ['sailboat', 'snail', 'dinosaur', 'arched-gateway'];

function exactConnectedShape(form, original) {
  const context = `${original.number}/${form.formId}`;
  assert.equal(form.cells.length, original.number, `${context}: wrong cube count`);
  const unvisited = new Set(form.cells.map(key));
  assert.equal(unvisited.size, original.number, `${context}: overlapping cubes`);
  assert.deepEqual(palette(form.cells), palette(original.cells), `${context}: changed block colors or outlines`);
  assert.ok(Object.isFrozen(form) && Object.isFrozen(form.cells) && Object.isFrozen(form.originalShape));
  assert.equal(form.number, original.number);
  assert.equal(form.name, original.name);
  assert.ok(form.label.length && form.shapeKind.length);
  for (const cell of form.cells) {
    assert.ok(Object.isFrozen(cell));
    for (const axis of ['x', 'y', 'z']) assert.ok(Number.isInteger(cell[axis]) && cell[axis] >= 0, `${context}: fractional or negative cube`);
  }
  if (!original.number) return;
  for (const [axis, dimension] of [['x', 'width'], ['y', 'height'], ['z', 'depth']]) {
    assert.equal(Math.min(...form.cells.map(cell => cell[axis])), 0, `${context}: unnormalized ${axis}`);
    assert.equal(Math.max(...form.cells.map(cell => cell[axis])) + 1, form[dimension], `${context}: wrong ${dimension}`);
  }
  const queue = [form.cells[0]];
  unvisited.delete(key(queue[0]));
  for (let i = 0; i < queue.length; i++) for (const [dx, dy, dz] of directions) {
    const cell = queue[i], next = { x: cell.x + dx, y: cell.y + dy, z: cell.z + dz };
    if (unvisited.delete(key(next))) queue.push(next);
  }
  assert.equal(unvisited.size, 0, `${context}: floating cubes or diagonal-only connections`);
}

test('all ninety-one characters retain exact cubes, colors, dimensions and connected arrangements', () => {
  assert.deepEqual(CHARACTERS.map(character => character.number), Array.from({ length: 111 }, (_, number) => number));
  for (const original of CHARACTERS) {
    const forms = getCharacterArrangements(original.number);
    assert.equal(getCharacterArrangements(original.number), forms);
    assert.equal(forms[0].formId, 'original');
    assert.deepEqual(forms[0].cells, original.cells);
    assert.equal(new Set(forms.map(form => form.formId)).size, forms.length);
    assert.equal(new Set(forms.map(geometry)).size, forms.length);
    for (const form of forms) exactConnectedShape(form, original);
    let current = forms[0];
    for (let i = 1; i < forms.length; i++) {
      current = getNextArrangement(original.number, current.formId);
      assert.equal(current, forms[i]);
    }
    assert.equal(getNextArrangement(original.number, current.formId), forms[0]);
  }
});

test('Fifty-One through Sixty gain four silhouettes and retain all eight earlier funny families', () => {
  for (let number = 31; number <= 60; number++) {
    const forms = getCharacterArrangements(number), funny = forms.filter(form => form.family === 'funny');
    assert.deepEqual(funny.map(form => form.shapeKind), number < 51 ? oldKinds : [...oldKinds, ...newKinds]);
    if (number < 51) continue;
    assert.deepEqual(forms.slice(1, 13), funny, 'the first twelve transformations should be playful shapes');
    for (const form of funny) {
      assert.ok(form.width <= 11 && form.height <= 11 && form.depth <= 4, `${number}/${form.formId}: oversized silhouette`);
      assert.ok(Math.hypot(form.width, form.depth) <= Math.hypot(11, 1), `${number}/${form.formId}: exceeds the existing wide trail clearance`);
      assert.notEqual(form.width * form.height * form.depth, number, 'funny forms should not be solid boxes');
      exactConnectedShape(form, getCharacterDefinition(number));
    }
    for (const kind of ['butterfly', 'window-frame', 'robot', 'rocket', 'puppy', 'castle', 'bridge']) {
      const previous = getCharacterArrangements(50).find(form => form.shapeKind === kind);
      const form = funny.find(form => form.shapeKind === kind);
      const projection = shape => new Set(shape.cells.map(cell => `${cell.x},${cell.y}`));
      const largerProjection = projection(form);
      // Extending toward the back keeps all earlier visible silhouette cells.
      for (const cell of projection(previous)) assert.ok(largerProjection.has(cell), `${number}/${kind}: lost the fifty-cube silhouette`);
    }
  }
});

test('new shapes preserve sails, snail antennae, dinosaur feet and an open three-dimensional arch', () => {
  for (let number = 51; number <= 60; number++) {
    const forms = getCharacterArrangements(number), get = kind => forms.find(form => form.shapeKind === kind);
    const boat = get('sailboat'), boatCells = new Set(boat.cells.map(key));
    assert.equal(boat.depth, 1);
    const hullWidths = [0, 1, 2].map(y => boat.cells.filter(cell => cell.y === y).length);
    assert.ok(hullWidths[0] < hullWidths[1] && hullWidths[1] < hullWidths[2], 'boat hull must taper toward the keel');
    for (let y = 3; y < boat.height; y++) assert.ok(boatCells.has(`5,${y},0`), 'boat needs an unbroken mast');
    for (const side of [-1, 1]) assert.ok(boat.cells.some(cell => (cell.x - 5) * side >= 2 && cell.y >= 4), 'boat needs two sails');
    assert.equal(boatCells.has('9,7,0'), false, 'sails should keep a triangular outline');

    const snail = get('snail'), snailCells = new Set(snail.cells.map(key));
    assert.equal(snail.depth, 1);
    for (const x of [8, 10]) for (const y of [5, 6]) assert.ok(snailCells.has(`${x},${y},0`), 'snail needs two raised antennae');
    assert.equal(snailCells.has('9,6,0'), false, 'snail antennae need a gap');
    assert.equal(snailCells.has('3,4,0'), false, 'snail shell needs its curled opening');
    assert.ok(snail.cells.filter(cell => cell.y === 1).length >= 10, 'snail needs a long crawling foot');

    const dinosaur = get('dinosaur'), dinosaurCells = new Set(dinosaur.cells.map(key));
    assert.equal(dinosaur.depth, 1);
    assert.equal(dinosaurCells.has('5,0,0'), false, 'dinosaur feet must stay separate');
    assert.ok(dinosaurCells.has('3,0,0') && dinosaurCells.has('7,0,0'), 'dinosaur needs two sturdy feet');
    assert.ok(dinosaurCells.has('0,2,0') && dinosaurCells.has('10,8,0'), 'dinosaur needs its long tail and snout');
    assert.ok(dinosaur.cells.filter(cell => cell.y === 7).length < dinosaur.cells.filter(cell => cell.y === 3).length, 'dinosaur needs a slender neck');

    const arch = get('arched-gateway'), archCells = new Set(arch.cells.map(key));
    assert.equal(arch.depth, 2, 'gateway should have true depth');
    for (let z = 0; z < arch.depth; z++) {
      for (let y = 0; y < 4; y++) {
        for (const x of [0, 1, 5, 6]) assert.ok(archCells.has(`${x},${y},${z}`), 'gateway needs supported pillars');
        for (let x = 2; x <= 4; x++) assert.equal(archCells.has(`${x},${y},${z}`), false, 'gateway passage must remain open');
      }
      assert.ok(archCells.has(`3,6,${z}`), 'gateway needs a connected crown');
    }
  }
});

test('factor cuboids include every three-factor volume and compact 54 and 60 arrangements', () => {
  const expected = {
    51: [], 52: ['2x2x13'], 53: [], 54: ['2x3x9', '3x3x6'], 55: [],
    56: ['2x2x14', '2x4x7'], 57: [], 58: [], 59: [], 60: ['2x2x15', '2x3x10', '2x5x6', '3x4x5'],
  };
  for (const [value, identifiers] of Object.entries(expected)) {
    const number = Number(value), cuboids = getCharacterArrangements(number).filter(form => form.shapeKind === 'cuboid');
    assert.deepEqual(cuboids.map(form => form.formId).sort(), identifiers.sort());
    for (const form of cuboids) {
      assert.ok(form.width > 1 && form.height > 1 && form.depth > 1);
      assert.equal(form.width * form.height * form.depth, number);
      assert.equal(form.formId, `${form.width}x${form.height}x${form.depth}`);
      assert.match(form.label, /cuboid/);
      exactConnectedShape(form, getCharacterDefinition(number));
    }
  }
});

test('reference alternatives place the colored ones outside a fifty-cube cyan body', () => {
  const original51 = getCharacterDefinition(51), l = getCharacterArrangements(51).find(form => form.formId === 'compact-l');
  assert.ok(l);
  assert.deepEqual([l.width, l.height, l.depth], [6, 10, 1]);
  assert.equal(l.cells.filter(cell => cell.color === original51.cells[0].color).length, 50);
  const red = l.cells.find(cell => cell.color !== original51.cells[0].color);
  assert.deepEqual([red.x, red.y, red.z], [4, 5, 0]);
  assert.equal(l.cells.some(cell => cell.x === 5 && cell.y === 9), false);

  for (const [number, placement] of [[57, 'side'], [58, 'top']]) {
    const original = getCharacterDefinition(number), form = getCharacterArrangements(number).find(shape => shape.shapeKind === `tens-${placement}`);
    const bodyColor = original.cells[0].color, ones = form.cells.filter(cell => cell.color !== bodyColor);
    assert.equal(form.cells.filter(cell => cell.color === bodyColor).length, 50);
    assert.deepEqual(palette(ones), palette(original.cells.filter(cell => cell.color !== bodyColor)));
    if (number === 57) {
      assert.deepEqual([form.width, form.height, form.depth], [6, 10, 1]);
      assert.equal(ones.length, 7);
      assert.equal(new Set(ones.map(cell => cell.color)).size, 7);
      assert.ok(ones.every(cell => cell.x === 5));
    } else {
      assert.deepEqual([form.width, form.height, form.depth], [10, 6, 1]);
      assert.equal(ones.length, 8);
      assert.ok(ones.every(cell => cell.y === 5));
      assert.equal(new Set(ones.map(cell => cell.x)).size, 8);
    }
  }
});

test('seeded crazy transformations preserve all 111 identities and vary across seeds', () => {
  for (const original of CHARACTERS) {
    const geometries = new Set();
    for (let seed = 0; seed < 12; seed++) {
      const form = createCrazyArrangement(original.number, `sixty-friends-${seed}`);
      exactConnectedShape(form, original);
      assert.deepEqual(form, createCrazyArrangement(original.number, `sixty-friends-${seed}`));
      geometries.add(geometry(form));
      if (original.number >= 3) assert.notEqual(form.width * form.height * form.depth, original.number);
    }
    if (original.number >= 7) assert.ok(geometries.size >= 10, `${original.number}: repeated crazy shapes`);
  }
});
