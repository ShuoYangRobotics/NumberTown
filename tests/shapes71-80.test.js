import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, getCharacterDefinition, getCharacterMetrics, spreadWings } from '../dist/character-data.js';
import { findArrangementPosition, getCharacterArrangements, getNextArrangement } from '../dist/arrangements.js';
import { WORLD, OBSTACLES, FRIEND_STARTS } from '../dist/world-data.js';
import { PARK_OBSTACLES } from '../dist/park.js';
import { FOOTBALL_OBSTACLES } from '../dist/football.js';
import { TRAIN_OBSTACLES } from '../dist/train-park.js';
import { TERRAIN_OBSTACLES, groundHeight } from '../dist/terrain-data.js';

const first = n => getNextArrangement(n, 'original');
const shape = (n, id) => getCharacterArrangements(n).find(form => form.formId === id);
const at = (form, x, y, z = 0) => form.cells.find(cell => cell.x === x && cell.y === y && cell.z === z);
const row = (form, y) => Array.from({ length: form.width }, (_, x) => at(form, x, y) ? '#' : '.').join('');
const palette = cells => cells.map(c => [c.color, c.outline].join('/')).sort();

test('Seventy-One through Eighty have distinct first transformations and compact town-friendly poses', () => {
  const ids = ['jewel', '3x4x6', 'spread-wings', 'heart', 'portal', 'cottage', 'panpipes', 'hourglass', 'balloon', 'robot'];
  for (let n = 71; n <= 80; n++) {
    assert.equal(first(n).formId, ids[n - 71]);
    const forms = getCharacterArrangements(n);
    assert.ok(forms.length >= (n === 80 ? 40 : 27));
    for (const form of forms.filter(f => f.family === 'funny')) {
      assert.ok(Math.hypot(form.width, form.depth) <= Math.hypot(11, 1), `${n}/${form.formId} is too wide`);
    }
  }
});

test('the seven tens form intact rainbow bands next to the actual colored ones on top or beside them', () => {
  for (let n = 71; n < 80; n++) {
    const original = getCharacterDefinition(n);
    for (const placement of ['top', 'side']) {
      const form = shape(n, `tens-${placement}`);
      const { body, tens, ones } = form.decomposition;
      assert.deepEqual([tens, ones], [7, n - 70]);
      for (let i = 0; i < 7; i++) {
        const band = Array.from({ length: 10 }, (_, j) => placement === 'top'
          ? at(form, body.x + j, body.y + 6 - i) : at(form, body.x + i, body.y + j));
        assert.deepEqual(palette(band), palette(original.cells.slice(10 * i, 10 * i + 10)));
      }
      const extras = form.cells.filter(c => placement === 'top' ? c.y >= body.height : c.x >= body.width);
      assert.deepEqual(palette(extras), palette(original.cells.slice(70)));
    }
  }
});

test('the colored ones form the details of the rainbow poses, from a jewel tip to a balloon basket', () => {
  const details = {
    71: c => c.y === 10,
    72: c => c.x === 1 && c.z === 5 && (c.y === 1 || c.y === 2),
    74: c => [4, 5].includes(c.x) && [4, 5].includes(c.y),
    75: c => c.y === 9,
    76: c => [4, 5].includes(c.x) && c.y < 3,
    77: c => c.y === c.x + 10,
    78: c => c.y === 4 || c.y === 6,
    79: c => c.y < 3,
  };
  for (const [number, highlight] of Object.entries(details)) {
    const n = Number(number), form = first(n);
    assert.deepEqual(palette(form.cells.filter(highlight)), palette(getCharacterDefinition(n).cells.slice(70)));
  }
  assert.deepEqual(first(73).cells, spreadWings());
  assert.equal(shape(73, 'star').cells.length, 73);
  for (let x = 0; x < 7; x++) {
    const pipe = first(77).cells.filter(c => c.x === x && c.y < x + 10);
    assert.equal(pipe.length, 10);
    assert.ok(pipe.every(c => c.color === getCharacterDefinition(77).cells[x * 10].color));
  }
});

test('Eighty reaches its seven special silhouettes first, followed by solid cuboids and factor rectangles', () => {
  const ids = ['robot', 'dinosaur', 'spider', 'lightning', 'shield', 'jet', 'digits'];
  let current = 'original';
  for (const id of ids) {
    const form = getNextArrangement(80, current);
    assert.equal(form.formId, id);
    assert.equal(form.family, 'hero');
    assert.equal(form.depth, 1);
    assert.equal(form.cells.length, 80);
    assert.deepEqual(palette(form.cells), palette(getCharacterDefinition(80).cells));
    current = id;
  }
  const cuboids = getCharacterArrangements(80).filter(f => f.shapeKind === 'cuboid');
  assert.deepEqual(cuboids.map(f => f.formId), ['4x4x5', '2x5x8', '2x4x10', '2x2x20']);
});

test('the robot has a head, ten-block shoulders, long separated arms and a pair of square boots', () => {
  const bot = first(80);
  assert.equal(row(bot, 14), '....##....');
  assert.equal(row(bot, 13), '...####...');
  assert.equal(row(bot, 11), '##########');
  for (let y = 4; y < 11; y++) assert.match(row(bot, y), /^#\..{6}\.#$/);
  for (const y of [0, 1]) assert.equal(row(bot, y), '..##..##..');
});

test('the dinosaur has an open jaw, two short forearms, a long tail and two hind legs', () => {
  const dino = shape(80, 'dinosaur');
  for (const y of [12, 14]) assert.equal(row(dino, y), '...........#####');
  assert.equal(row(dino, 13), '...........##...');
  for (const y of [5, 7]) assert.ok(row(dino, y).endsWith('##'));
  assert.equal(row(dino, 6), '........######..');
  assert.equal(row(dino, 4), '##############..');
  for (const y of [0, 1]) assert.equal(row(dino, y), '.........#...#..');
});

test('the spider has exactly eight distinct leg tips and a symmetrical body', () => {
  const spider = shape(80, 'spider');
  const tips = spider.cells.filter(({ x, y }) => {
    assert.ok(at(spider, 11 - x, y));
    return [at(spider, x + 1, y), at(spider, x - 1, y), at(spider, x, y + 1), at(spider, x, y - 1)]
      .filter(Boolean).length === 1;
  });
  assert.deepEqual(tips.map(c => [c.x, c.y]), [[3,16],[8,16],[0,13],[11,13],[1,4],[10,4],[3,0],[8,0]]);
});

test('all ten first transformations and all seven superhero shapes fit at their town starting points', () => {
  const scenery = [...OBSTACLES, ...PARK_OBSTACLES, ...FOOTBALL_OBSTACLES, ...TRAIN_OBSTACLES, ...TERRAIN_OBSTACLES];
  const players = CHARACTERS.map(({ number }, i) => ({
    number, ...FRIEND_STARTS[i], radius: getCharacterMetrics(number).radius,
  }));
  for (const player of players.filter(p => p.number >= 71 && p.number <= 80)) {
    const obstacles = [...scenery, ...players.filter(p => p !== player).map(p => ({ ...p, radius: p.radius + .08 }))];
    const forms = getCharacterArrangements(player.number).slice(1, player.number === 80 ? 8 : 2);
    for (const form of forms) {
      const result = findArrangementPosition(player, form, { obstacles, world: WORLD, groundHeight });
      assert.ok(result, `${player.number} needs space for ${form.label}`);
      Object.assign(player, result.position, result.metrics);
    }
  }
});
