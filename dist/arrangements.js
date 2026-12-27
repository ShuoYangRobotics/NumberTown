import { getCharacterDefinition, getCharacterMetrics, spreadWings } from './character-data.js';
import { collides } from './navigation.js';

const arrangements = new Map();
const freeze = Object.freeze;
const bodyDepth = definition => definition.depth ?? Math.max(1, ...definition.cells.map(cell => (cell.z ?? 0) + 1));
const positionKey = cell => `${cell.x},${cell.y},${cell.z ?? 0}`;
const geometryKey = cells => cells.map(positionKey).sort().join(';');
const directions = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function originalForm(original) {
  const originalShape = freeze({ width: original.width, height: original.height, depth: bodyDepth(original) });
  return freeze({ ...original, depth: originalShape.depth,
    cells: freeze(original.cells.map(cell => freeze({ ...cell }))),
    formId: 'original', transformed: false, shapeKind: 'original', label: 'Original shape', originalShape });
}
function normalize(positions) {
  const minX = Math.min(...positions.map(p => p.x)), minY = Math.min(...positions.map(p => p.y)), minZ = Math.min(...positions.map(p => p.z ?? 0));
  return positions.map(p => ({ x: p.x - minX, y: p.y - minY, z: (p.z ?? 0) - minZ }));
}
function variant(original, positions, metadata, originalShape, styles) {
  const normalized = normalize(positions);
  if (original.number === 70 && !styles) {
    // Keep each ten together. In a 10-by-7 sheet the bands run horizontally,
    // while in a 2-by-5-by-7 prism each layer is a complete ten.
    const axes = ['x', 'y', 'z'];
    const sizes = axes.map(axis => Math.max(...normalized.map(cell => cell[axis])) + 1);
    const axis = axes.find((_, i) => sizes[i] % 7 === 0) ?? axes[sizes.indexOf(Math.max(...sizes))];
    normalized.sort((a, b) => a[axis] - b[axis] || a.y - b.y || a.x - b.x || a.z - b.z);
    styles = [...original.cells].sort((a, b) => a.x - b.x);
  }
  // Seventy-One through Seventy-Nine store seven groups of ten followed by
  // the ones. Read the rows in order for a rainbow instead of scattered pixels.
  if (original.number > 70 && original.number < 80 && !styles) {
    normalized.sort((a, b) => b.y - a.y || a.z - b.z || a.x - b.x);
  }
  styles ??= original.cells;
  return freeze({ ...original, ...metadata, transformed: true,
    width: Math.max(...normalized.map(p => p.x)) + 1,
    height: Math.max(...normalized.map(p => p.y)) + 1,
    depth: Math.max(...normalized.map(p => p.z)) + 1,
    originalShape: originalShape ?? freeze({ width: original.width, height: original.height, depth: bodyDepth(original) }),
    cells: freeze(normalized.map((point, index) => freeze({ ...styles[index], ...point }))),
  });
}
function rectangleCells(width, height) {
  return Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width), z: 0 }));
}
function rowCells(lengths, centered = false) {
  const width = Math.max(...lengths);
  return lengths.flatMap((length, y) => Array.from({ length }, (_, x) => ({ x: x + (centered ? Math.floor((width - length) / 2) : 0), y, z: 0 })));
}
function stairs(number) {
  const columns = Math.floor((Math.sqrt(8 * number + 1) - 1) / 2);
  const heights = Array.from({ length: columns }, (_, i) => i + 1);
  const remainder = number - columns * (columns + 1) / 2;
  for (let i = 0; i < remainder; i++) heights[columns - 1 - i]++;
  return heights.flatMap((height, x) => Array.from({ length: height }, (_, y) => ({ x, y, z: 0 })));
}
function pyramid(number) {
  const height = Math.floor(Math.sqrt(number));
  const lengths = Array.from({ length: height }, (_, y) => 2 * (height - y) - 1);
  for (let i = 0; i < number - height * height; i++) lengths[i % height]++;
  return rowCells(lengths, true);
}
function corner(number) {
  const width = Math.ceil(Math.sqrt(number)), baseHeight = Math.max(1, Math.floor(width / 3)), stemWidth = Math.max(1, Math.floor(width / 2));
  const base = rectangleCells(width, baseHeight);
  return [...base, ...Array.from({ length: number - base.length }, (_, i) => ({ x: i % stemWidth, y: baseHeight + Math.floor(i / stemWidth), z: 0 }))];
}
function tee(number) {
  const width = Math.min(number - 1, Math.max(3, Math.ceil(Math.sqrt(2 * number))));
  const stemWidth = Math.max(1, Math.floor(width / 3)), stemCount = number - width, stemHeight = Math.ceil(stemCount / stemWidth);
  const stem = Array.from({ length: stemCount }, (_, i) => ({ x: Math.floor((width - stemWidth) / 2) + i % stemWidth, y: stemHeight - 1 - Math.floor(i / stemWidth), z: 0 }));
  return [...stem, ...Array.from({ length: width }, (_, x) => ({ x, y: stemHeight, z: 0 }))];
}
function zigzag(number) {
  const width = Math.max(2, Math.round(Math.sqrt(number))), rows = Math.ceil(number / width), cells = [];
  for (let y = 0; y < rows; y++) {
    const length = Math.min(width, number - cells.length), offset = length < width ? Math.max(y % 2, (y - 1) % 2) : y % 2;
    for (let x = 0; x < length; x++) cells.push({ x: x + offset, y, z: 0 });
  }
  return cells;
}
// These silhouettes have a 31-cube core and nineteen ordered additions.
// Every addition touches an existing face and grows a recognizable feature,
// rather than adding a disconnected ornament or an arbitrary counting tail.
function sculpted(number, core, additions) {
  const cells = [], seen = new Set();
  for (const cell of [...core, ...additions]) {
    const point = { x: cell[0], y: cell[1], z: cell[2] ?? 0 }, key = positionKey(point);
    if (!seen.has(key)) { seen.add(key); cells.push(point); }
    if (cells.length === number) return cells;
  }
  // Future larger friends can thicken the same silhouette toward the back.
  // A whole new layer remains connected to the preceding occupied layer.
  const silhouette = [...cells];
  for (let layer = 1; cells.length < number; layer++) for (const cell of silhouette) {
    const point = { ...cell, z: cell.z - layer }, key = positionKey(point);
    if (!seen.has(key)) { seen.add(key); cells.push(point); }
    if (cells.length === number) break;
  }
  return cells;
}
function pixels(rows) {
  const width = Math.max(...rows.map(row => row.length)), middle = Math.floor(width / 2);
  return rows.flatMap((row, index) => [...row].flatMap((pixel, x) => pixel === '#' ? [[x - middle, rows.length - index - 1, 0]] : []));
}
function prism(x, y, z, width, height, depth = 1) {
  return Array.from({ length: width * height * depth }, (_, i) => [x + i % width, y + Math.floor(i / width) % height, z + Math.floor(i / (width * height))]);
}
const asCell = ([x, y, z = 0]) => ({ x, y, z });
function pairs(positions) { return positions.flatMap(([x, y, z = 0]) => [[-x, y, z], [x, y, z]]); }
function diamond(number) {
  // An extra flat ring would be wider than the mountain trail. Build a gem
  // with a broad central slice and two smaller faces instead.
  if (number >= 61) return [
    ...diamond(41), ...diamond(number > 90 ? 25 : 13).map(cell => ({ ...cell, z: 1 })),
    ...diamond(number - (number > 90 ? 66 : 54)).map(cell => ({ ...cell, z: -1 })),
  ];
  const cells = [{ x: 0, y: 0, z: 0 }];
  for (let radius = 1; cells.length < number; radius++) {
    for (let step = 0; step < radius && cells.length < number; step++) {
      for (const [x, y] of [[step, radius - step], [radius - step, -step], [-step, -radius + step], [-radius + step, step]]) {
        cells.push({ x, y, z: 0 }); if (cells.length === number) break;
      }
    }
  }
  return cells;
}
function butterfly(number) {
  return sculpted(number, pixels(['##.#.##', '#######', '.#####.', '...#...', '..###..', '.#####.', '##.#.##']), [
    ...pairs([[4, 5], [3, 4], [3, 1], [1, 0], [2, 2], [1, 6], [1, 7], [4, 6], [3, 2], [4, 4]]),
  ]);
}
function windowFrame(number) {
  const perimeter = prism(0, 0, 0, 7, 7).filter(([x, y]) => x === 0 || x === 6 || y === 0 || y === 6);
  const core = [...perimeter, [1, 1], [5, 1], [1, 5], [5, 5], [2, 5], [3, 5], [4, 5]];
  const sides = [3, 2, 4, 1, 5, 0, 6].flatMap(y => [[-1, y], [7, y]]);
  return sculpted(number, core, [...sides, ...[3, 2, 4, 1, 5, 0, 6].map(x => [x, -1])]);
}
function robot(number) {
  return sculpted(number, pixels(['..#..', '#####', '#####', '#####', '#.#.#', '#####', '.###.', '.#.#.', '.#.#.']), [
    ...pairs([[2, 2]]), [0, 1], ...pairs([[3, 3], [1, 4], [2, 0], [3, 2], [3, 6], [2, 1], [1, 8]]), [0, 9], [-3, 0],
  ]);
}
function rocket(number) {
  return sculpted(number, pixels(['..#..', '.###.', '.###.', '.###.', '.###.', '#####', '#####', '#####', '.###.']), [
    ...pairs([[2, 4], [2, 5], [2, 6], [3, 1], [3, 2], [2, 7], [1, 8], [2, 0], [3, 3]]), [0, 9],
  ]);
}
function puppy(number) {
  const core = [...prism(-2, 2, 0, 5, 2), ...pairs([[2, 0], [2, 1]]), ...prism(2, 4, 0, 3, 3), [5, 4], [5, 5], [2, 7], [-3, 3], [-3, 4], [-3, 5], [-4, 5], [1, 4]];
  return sculpted(number, core, [
    [-2, 4], [-1, 4], [0, 4], [-1, 1], [0, 1], [1, 1], [3, 0], [-3, 0], [3, 7], [4, 7], [4, 8], [5, 6], [-4, 4], [-3, 1], [3, 1], [3, 3], [4, 3], [-4, 6], [6, 5],
    // Keep the widest silhouette one cube deep so it still fits the town's
    // existing wide paths. Larger puppies grow a back, ears, tail and muzzle.
    [-2, 5], [-1, 5], [0, 5], [1, 5], [-3, 6], [3, 8], [2, 8], [4, 9], [6, 4], [6, 6],
    [2, 9], [5, 3], [1, 7], [1, 8], [-4, 7], [-3, 7], [-3, 2], [3, 2], [-4, 3], [4, 2],
    [5, 7], [6, 7], [3, 9], [-4, 8], [-3, 8], [-3, 9], [1, 6], [4, 1], [4, 0], [-4, 1],
    [-4, 9], [-3, 10], [-4, 10], [3, 10], [4, 10], [3, 11], [4, 11], [5, 8], [5, 9], [6, 8],
    [-3, 11], [-4, 11], [2, 10], [1, 9], [5, 10], [6, 9], [0, 6], [-1, 6], [-2, 6], [-1, 7],
    [-2, 7], [0, 7], [1, 10], [1, 11], [-3, 12], [-4, 12], [3, 12], [2, 12], [4, 12], [5, 11],
  ]);
}
function castle(number) {
  const ground = prism(-2, 0, -1, 5, 1, 3).filter(([x, , z]) => Math.abs(x) === 2 || Math.abs(z) === 1);
  const towers = [-2, 2].flatMap(x => [-1, 1].flatMap(z => prism(x, 1, z, 1, 3)));
  const core = [...ground, ...towers, ...prism(-1, 1, -1, 3, 1), ...prism(-1, 2, 1, 3, 1), [0, 2, -1]];
  return sculpted(number, core, [
    ...pairs([[1, 2, -1], [2, 1, 0], [2, 2, 0]]), [-1, 0, 0], [0, 0, 0], [1, 0, 0],
    ...pairs([[2, 4, -1], [2, 4, 1]]), [0, 1, 0], [0, 2, 0], [0, 3, 0], ...pairs([[2, 3, 0]]), [0, 4, 0],
  ]);
}
function bridge(number) {
  const deck = prism(-3, 2, -1, 7, 1, 3);
  const pillars = [-3, 3].flatMap(x => [-1, 1].flatMap(z => prism(x, 0, z, 1, 2)));
  const core = [...deck, ...pillars, [0, 3, -1], [0, 3, 1]];
  const rails = [1, 2, 3].flatMap(x => [-1, 1].flatMap(z => [[-x, 3, z], [x, 3, z]]));
  return sculpted(number, core, [...rails, ...pairs([[3, 0, 0], [3, 1, 0]]), [0, 4, -1], [0, 4, 1], [0, 4, 0]]);
}
const FUNNY_SHAPES = freeze([
  ['diamond', 'Stepped diamond', diamond], ['butterfly', 'Butterfly wings', butterfly],
  ['window-frame', 'Picture frame', windowFrame], ['robot', 'Little robot', robot],
  ['rocket', 'Space rocket', rocket], ['puppy', 'Puppy pose', puppy],
  ['castle', 'Chunky castle', castle], ['bridge', 'Chunky bridge', bridge],
].map(freeze));

// These larger silhouettes start at fifty-one cubes. Ordered additions fill
// out a sail, shell, tail or arch while keeping its defining gaps visible.
function sailboat(number) {
  const hull = [...prism(-3, 0, 0, 7, 1), ...prism(-4, 1, 0, 9, 1), ...prism(-5, 2, 0, 11, 1)];
  const mast = prism(0, 3, 0, 1, 7);
  const rightSail = [4, 3, 2, 1].flatMap((width, row) => prism(1, row + 4, 0, width, 1));
  const leftSail = [3, 2, 1].flatMap((width, row) => prism(-width, row + 4, 0, width, 1));
  return sculpted(number, [...hull, ...mast, ...rightSail, ...leftSail, [1, 9]], [
    [1, 3], [-1, 3], [2, 3], [-2, 3], [3, 3], [-3, 3], [4, 3], [2, 9], [1, 8],
    [-4, 3], [-4, 4], [-3, 5], [-2, 6], [-1, 7], [2, 7], [3, 6], [4, 5], [3, 9], [2, 8],
    [0, 10], [1, 10], [2, 10], [3, 10], [-2, 7], [-1, 8], [3, 7], [4, 6], [-4, 0], [4, 0],
    [0, 11], [1, 11], [2, 11], [3, 11], [4, 11], [4, 10], [4, 9], [-2, 8], [-3, 7], [-3, 6],
    [0, 12], [5, 11], [5, 10], [5, 9], [-1, 9], [-2, 9], [-3, 8], [-4, 7], [-4, 6], [-4, 5],
    [-2, 10], [-1, 10], [-3, 9], [-4, 8], [3, 8], [4, 8], [5, 8], [5, 7], [0, 13], [0, 14],
  ]);
}
function snail(number) {
  return sculpted(number, pixels([
    '..###...#.#', '.#####..#.#', '.##.##..###', '.##.###.###', '.######.##.', '##########.', '.######....',
  ]), [
    [2, 0], [3, 0], [4, 0], [5, 1], [5, 2], [-5, 2], [-5, 3], [1, 5], [0, 6],
    [2, 2], [2, 3], [-5, 0], [5, 0], [1, 4], [-5, 4], [-4, 6], [1, 6], [-2, 7], [-1, 7],
    [-3, 7], [0, 7], [-2, 8], [-1, 8], [3, 7], [5, 7], [-5, 5], [-5, 6], [1, 7], [0, 8],
    [3, 8], [5, 8], [-3, 8], [-1, 9], [-2, 9], [0, 9], [1, 8], [-4, 7], [-4, 8], [-3, 9],
    [3, 9], [5, 9], [1, 9], [-4, 9], [-3, 10], [-2, 10], [-1, 10], [0, 10], [3, 10], [5, 10],
    [-5, 7], [-5, 8], [-5, 9], [-4, 10], [-3, 11], [-2, 11], [-1, 11], [0, 11], [3, 11], [5, 11],
  ]);
}
function dinosaur(number) {
  return sculpted(number, pixels([
    '......####.', '.......####', '.......##..', '......###..', '.....####..',
    '..#######..', '.########..', '#########..', '...##.##...', '..###.###..',
  ]), [
    [-5, 3], [-4, 4], [-4, 5], [-3, 5], [-2, 5], [-1, 5], [1, 7], [1, 8], [5, 9],
    [2, 10], [4, 10], [-2, 6], [0, 6], [4, 3], [4, 4], [-5, 4], [-3, 1], [3, 1], [-4, 6],
    [3, 10], [4, 7], [-3, 6], [-1, 6], [-3, 7], [-5, 5], [-4, 7], [0, 7], [0, 8], [-1, 7],
    [3, 11], [2, 11], [4, 11], [5, 10], [-3, 8], [-4, 8], [-5, 7], [-5, 6], [-1, 8], [-2, 7],
    [-2, 8], [-3, 9], [-2, 9], [-4, 9], [1, 10], [1, 11], [2, 12], [3, 12], [4, 12], [5, 11],
    [-5, 8], [-5, 9], [-5, 10], [-4, 10], [-3, 10], [-2, 10], [0, 9], [0, 10], [0, 11], [1, 12],
  ]);
}
function archedGateway(number) {
  const pillars = [0, 5].flatMap(x => prism(x, 0, 0, 2, 4, 2));
  const crown = [...prism(1, 4, 0, 5, 1, 2), ...prism(2, 5, 0, 3, 1, 2), ...prism(3, 6, 0, 1, 1, 2)];
  return sculpted(number, [...pillars, ...crown, [2, 6, 0]], [
    [4, 6, 0], [2, 6, 1], [4, 6, 1], [0, 4, 0], [6, 4, 0], [0, 4, 1], [6, 4, 1], [1, 5, 0], [5, 5, 0],
  ]);
}
const LARGE_FUNNY_SHAPES = freeze([
  ['sailboat', 'Sailing boat', sailboat], ['snail', 'Garden snail', snail],
  ['dinosaur', 'Long-neck dinosaur', dinosaur], ['arched-gateway', 'Arched gateway', archedGateway],
].map(freeze));

// The heart has two separate lobes. The train keeps its open cab and three
// pairs of wheels as the chassis grows.
function heart(number) {
  return sculpted(number, pixels([
    '..##...##..', '.####.####.', '###########', '###########', '###########',
    '..#######..', '...#####...', '....###....', '.....#.....',
  ]), [...pairs([[4, 8], [5, 7], [4, 3], [3, 2]]), [0, 7],
    ...pairs([[3, 9], [2, 9], [1, 8], [2, 1], [5, 3], [1, 0], [4, 2], [1, 9], [4, 9], [5, 8],
      [2, 10], [3, 10], [3, 1], [2, 0]]), [0, -1], [0, 8], ...pairs([[3, 11], [2, 11], [4, 10], [5, 9], [1, -1]])]);
}
function toyTrain(number) {
  const side = pixels(['.##...####', '.##...#..#', '.##...#..#', '.#########', '##########', '##########', '.##.##.##.']);
  const chassis = [...prism(-5, 1, -1, 10, 1), [-5, 2, -1], [4, 2, -1]];
  return sculpted(number, [...side, ...chassis], [
    ...[-4, -3, -1, 0, 2, 3].map(x => [x, 0, -1]), ...prism(-4, 2, -1, 3, 1),
  ]);
}

// Order the positions to match tensStyles: sixty purple cubes, then the ones.
// The same colored cubes can form a face, a stripe or the top of a staircase.
function highlightsLast(cells, accent) {
  return cells.sort((a, b) => Number(accent(a)) - Number(accent(b)) || a.y - b.y || a.x - b.x);
}

function addSixtiesShapes(original, addShape) {
  const n = original.number;
  const illustrated = (id, label, cells, accent) =>
    addShape(id, id, label, highlightsLast(cells, accent), { family: 'funny' }, tensStyles(original));
  if (n === 61) illustrated('heart', 'Red-centered heart', heart(n), c => c.x === 0 && c.y === 5);
  else addShape('heart', 'heart', 'Heart', heart(n), { family: 'funny' });
  addShape('toy-train', 'toy-train', 'Toy train', toyTrain(n), { family: 'funny' });

  if (n === 62) {
    // Each page is 4 × 7 plus its half of the six-block spine: 31 + 31.
    const pages = [...prism(0, 0, 0, 4, 7), ...prism(6, 0, 0, 4, 7), ...prism(4, 2, 0, 2, 3)];
    illustrated('open-book', 'Two pages of 31', pages.map(asCell), c => c.y === 4 && (c.x === 4 || c.x === 5));
  }
  if (n === 63) {
    const arch = pixels([
      '....###....', '...#####...', '..#######..', '.#########.', '###########',
      '####...####', '####...####', '###.....###', '###.....###',
    ]);
    illustrated('rainbow-arch', 'Golden arch', arch.map(asCell), c => c.y === 8);
  }
  if (n === 64) {
    const cube = prism(0, 0, 0, 4, 4, 4).map(asCell);
    const green = c => c.z === 3 && (c.x === 1 || c.x === 2) && (c.y === 1 || c.y === 2);
    addShape('4x4x4', 'cuboid', '4 by 4 by 4 cube', highlightsLast(cube, green), {}, tensStyles(original));
  }
  if (n === 66) {
    addShape('stairs-up', 'stairs', 'Eleven steps', highlightsLast(stairs(n), c => c.y >= 8), {}, tensStyles(original));
  }
  if (n === 67) {
    const towers = [0, 2, 4, 6].map(x => ({ x, y: 9, z: 0 }));
    illustrated('rainbow-turrets', 'Rainbow battlements', [...rectangleCells(7, 9), ...towers], c => c.x === 3 && c.y >= 1 && c.y <= 7);
  }
  if (n === 68) {
    const tabs = [0, 9].flatMap(y => [3, 4].map(x => ({ x, y, z: 0 })));
    const middle = rectangleCells(8, 8).map(c => ({ ...c, y: c.y + 1 }));
    illustrated('pink-cross', 'Pink sash', [...middle, ...tabs], c => c.x >= 2 && c.x <= 5 && (c.y === 5 || c.y === 6));
  }
  if (n === 69) {
    const octagon = rowCells([5, 7, 9, 9, 9, 9, 9, 7, 5], true);
    illustrated('octagon', 'Silver-centered octagon', octagon, c => Math.abs(c.x - 4) < 2 && Math.abs(c.y - 4) < 2);
  }
  if (n === 70) {
    const arch = pixels([
      '...####...', '..######..', '.########.', '##########', '##########', '####..####',
      '###....###', '###....###', '###....###', '###....###',
    ]);
    // Work in symmetric pairs from the crown down to the feet.
    const rows = arch.map(asCell).sort((a, b) => b.y - a.y || Math.abs(b.x + .5) - Math.abs(a.x + .5));
    const bands = [...original.cells].sort((a, b) => a.x - b.x);
    addShape('rainbow-arch', 'rainbow-arch', 'Rainbow arch', rows, { family: 'funny' }, bands);
  }
}

function addSeventiesShapes(original, addShape) {
  const n = original.number;
  // Read across each row in mirrored pairs. Keep the bright ones together
  // on the house door, basket, keystone or other feature of this silhouette.
  function rainbow(id, label, cells, highlight) {
    const middle = (Math.min(...cells.map(c => c.x)) + Math.max(...cells.map(c => c.x))) / 2;
    cells.sort((a, b) => Number(highlight(a)) - Number(highlight(b))
      || b.y - a.y || Math.abs(a.x - middle) - Math.abs(b.x - middle));
    addShape(id, id, label, cells, { family: 'funny' }, tensStyles(original));
  }
  if (n === 71) {
    rainbow('jewel', 'Rainbow jewel', rowCells([3,5,7,9,11,11,9,7,5,3,1], true), c => c.y === 10);
  }
  if (n === 72) {
    const prism72 = prism(0, 0, 0, 3, 4, 6).map(asCell);
    const orange = c => c.z === 5 && c.x === 1 && (c.y === 1 || c.y === 2);
    addShape('3x4x6', 'cuboid', '3 by 4 by 6 cuboid', highlightsLast(prism72, orange), {}, tensStyles(original));
  }
  if (n === 73) {
    const wings = spreadWings();
    addShape('spread-wings', 'wings', 'Rainbow wings', wings, {}, wings);
    const star = pixels([
      '.....#.....', '....###....', '....###....', '...#####...',
      '###########', '.#########.', '..#######..', '..#######..',
      '.#########.', '.####.####.', '####...####', '#.........#',
    ]);
    rainbow('star', 'Shooting star', star.map(asCell), c => Math.abs(c.x) <= 1 && c.y === 6);
  }
  if (n === 74) {
    const lobes = pixels([
      '.###..###.', '####..####', '##########', '##########', '##########',
      '##########', '.########.', '..######..', '...####...', '....##....',
    ]);
    rainbow('heart', 'Green-centered heart', lobes.map(asCell), c => [-1, 0].includes(c.x) && [4, 5].includes(c.y));
  }
  if (n === 75) {
    const portal = pixels([
      '...#####...', '..#######..', '.#########.', '###########', '###########',
      '####...####', '###.....###', '###.....###', '###.....###', '###.....###',
    ]);
    rainbow('portal', 'Rainbow portal', portal.map(asCell), c => c.y === 9);
  }
  if (n === 76) {
    const cottage = pixels([
      '.......##.', '....##.##.', '...######.', '..######..', '.########.', '##########',
      '.########.', '.########.', '.########.', '.########.', '.########.',
    ]);
    rainbow('cottage', 'Rainbow cottage', cottage.map(asCell), c => [-1, 0].includes(c.x) && c.y < 3);
  }
  if (n === 77) {
    const pipes = Array.from({ length: 7 }, (_, x) => prism(x, x, 0, 1, 10)).flat();
    const caps = Array.from({ length: 7 }, (_, x) => [x, x + 10]);
    addShape('panpipes', 'panpipes', 'Seven rainbow pipes', [...pipes, ...caps].map(asCell),
      { family: 'funny' }, tensStyles(original));
  }
  if (n === 78) {
    const glass = rowCells([10,10,8,6,4,2,4,6,8,10,10], true);
    rainbow('hourglass', 'Pink hourglass', glass, c => c.y === 4 || c.y === 6);
  }
  if (n === 79) {
    const balloon = pixels([
      '...#####...', '..#######..', '.#########.', '###########', '###########',
      '.#########.', '..#######..', '...#####...', '....#.#....', '....#.#....',
      '....#.#....', '....###....', '....###....', '....###....',
    ]);
    rainbow('balloon', 'Hot air balloon', balloon.map(asCell), c => c.y < 3);
  }
}

// Read Eighty’s plans from top to bottom. Each # is one actual body cube.
// The robot’s arm gaps, open dinosaur jaws and the eight separate tips of
// the spider are part of the silhouettes, so do not fill their empty cells.
const HERO_SHAPES = [
  ['robot', 'Super robot', [
    '....##....',
    '...####...',
    '....##....',
    '##########',
    '#.######.#',
    '#.######.#',
    '#.######.#',
    '#.######.#',
    '#...##...#',
    '#..####..#',
    '#..####..#',
    '...####...',
    '...#..#...',
    '..##..##..',
    '..##..##..',
  ]],
  ['dinosaur', 'Roaring dinosaur', [
    '...........#####',
    '...........##...',
    '...........#####',
    '...........###..',
    '...........###..',
    '..........####..',
    '..........####..',
    '.........#######',
    '........######..',
    '......##########',
    '##############..',
    '.......#######..',
    '........######..',
    '.........#...#..',
    '.........#...#..',
  ]],
  ['spider', 'Eight-legged spider', [
    '..##....##..',
    '..#......#..',
    '..#......#..',
    '#.#..##..#.#',
    '#.########.#',
    '#....##....#',
    '############',
    '.....##.....',
    '.##########.',
    '.#...##...#.',
    '.#.######.#.',
    '.#.#....#.#.',
    '.#.#....#.#.',
    '...#....#...',
    '...#....#...',
    '...#....#...',
    '...#....#...',
  ]],
  ['lightning', 'Lightning bolt', [
    '.....######',
    '...#######.',
    '..#######..',
    '..######...',
    '.######....',
    '######.....',
    '###########',
    '....######.',
    '...######..',
    '..######...',
    '.######....',
    '.####......',
    '.##........',
    '.#.........',
  ]],
  ['shield', 'Super shield', [
    '...####...',
    '.########.',
    '##########',
    '##########',
    '##########',
    '##########',
    '.########.',
    '.########.',
    '..######..',
    '...####...',
    '....##....',
  ]],
  ['jet', 'Rescue jet', [
    '.....#.....',
    '....###....',
    '....###....',
    '...#####...',
    '..#######..',
    '.#########.',
    '###########',
    '###########',
    '..#######..',
    '....###....',
    '....###....',
    '...#####...',
    '..#######..',
    '..##.#.##..',
  ]],
  ['digits', 'Giant 80', [
    '#####.#####',
    '#####.#####',
    '#...#.#...#',
    '#...#.#...#',
    '#...#.#...#',
    '#######...#',
    '#######...#',
    '#...#.#...#',
    '#...#.#...#',
    '#...#.#...#',
    '#####.#####',
    '#####.#####',
  ]],
];

// Eight tens in each plan, with up to ten more positions marked A–J.
// The bright ones become details of each design. Read the letters in order
// so every prefix stays attached and each new cube adds a visible feature.
const PICTURE_PLANS = [
  ['star', 'Twinkling star', [
    '......A......', '.....###.....', '....D###E....', '....#####....', '#############',
    '.###########.', '..#########..', '..F#######G..', '..#########..', '.H####J####I.',
    '.###B...C###.', '.##.......##.', '.#.........#.',
  ]],
  ['bow-tie', 'Bow tie', [
    '#I........J#', '###......###', '####C..D####', '############', '##A######B##',
    '############', '############', '####E..F####', '###G....H###', '##........##',
  ]],
  ['crown', 'Royal crown', [
    'B.....J.....C', '#....DAE....#', '##...###...##', '###F#####G###', '.###########.',
    '.###########.', '.###########.', '.H#########I.', '..#########..', '..#########..',
  ]],
  ['clover', 'Four-leaf clover', [
    '.###..###.', '####EF####', '####IJ####', '##########', '.###AB###.',
    '.###CD###.', '##########', '####..####', '####..####', '.###.####.',
    '.....#....', '.....##GH.',
  ]],
  ['whale', 'Spouting whale', [
    '.......DBCE...', '.......FA.G...', '..I...######..', '#.H.#########.', '###.##########',
    '.#############', '..############', '..############', '...J########..', '.....######...',
  ]],
  ['gamepad', 'Game controller', [
    '.G###....###H.', '.############.', '###A######D###', '##B#C####E#F##', '##############',
    '#####....#####', '####......####', '###........###', 'I#..........#J',
  ]],
  ['palette', 'Paint palette', [
    '..H#####I...', '.##C##D###..', '##B#####E##.', '############', '#A#######F##',
    '#########G#.', '##..####....', '##..####J...', '.########...', '...#######..',
  ]],
  ['octopus', 'Eight-armed octopus', [
    '....I#####J....', '....#######....', '...#########...', '...#########...', '....#######....',
    '....#######....', '.#############.', '###############', '#.#.#.#.#.#.#.#', 'A.B.C.D.E.F.G.H',
  ]],
  ['snowflake', 'Snowflake', [
    '.......#.......', '...#...#...#...', '...#.#####.#...', '.####.###.####.', '...#########...',
    '....##ABC##....', '.#####DEF#####.', '....##GHI##....', '...#########...', '.####.###.####.',
    '...#.#####.#...', '...#...#...#...', '.......#.......', '.......J.......',
  ]],
  ['lighthouse', 'Lighthouse', [
    '.....J.....', '.....#.....', '....###....', '...#####...', '..#######..',
    '...#ABC#...', '...#DEF#...', '.#########.', '...#####...', '...#####...',
    '...#####...', '...#####...', '..#######..', '..#######..', '.#########.',
    '####GHI####',
  ]],
];

function buildPicture(number, rows) {
  const base = [], accents = [];
  rows.forEach((row, i) => [...row].forEach((mark, x) => {
    if (mark === '.') return;
    const cell = { x, y: rows.length - 1 - i, z: 0 };
    if (mark === '#') base.push(cell);
    else accents[mark.charCodeAt(0) - 65] = cell;
  }));
  return base.concat(accents.slice(0, number - base.length));
}

// Each sculpture has 80 structural cubes and ten safe positions for the
// colored ones. The frame, for example, needs 8 corners + 12 × 6 edge cubes.
const rim = (size, y, height) => prism(0, y, 0, size, height, size)
  .filter(([x, , z]) => x === 0 || z === 0 || x === size - 1 || z === size - 1);
const posts = (width, depth, height) => [0, width - 1].flatMap(x =>
  [0, depth - 1].flatMap(z => prism(x, 0, z, 1, height)));
const SCULPTURES = [
  ['cube-frame', 'Giant cube frame', [
    ...rim(8, 0, 1), ...rim(8, 7, 1), ...posts(8, 8, 6).map(([x, y, z]) => [x, y + 1, z]),
    ...prism(1, 0, 1, 5, 1, 2),
  ]],
  ['well', 'Wishing well', [
    ...rim(5, 0, 3), ...[0, 4].flatMap(x => prism(x, 3, 2, 1, 4)),
    ...prism(0, 7, 1, 5, 1, 3), ...prism(1, 8, 1, 3, 1, 3),
    ...[4, 0].flatMap(z => prism(0, 7, z, 5, 1)),
  ]],
  ['cake', 'Birthday cake', [
    ...prism(0, 0, 0, 6, 2, 5), ...prism(1, 2, 0, 4, 1, 5),
    ...[3, 4].flatMap(y => [[1,y,1], [4,y,3], [4,y,1], [1,y,3], [2,y,2]]),
  ]],
  ['cross', 'Six-way star', [
    ...prism(-3, 0, 0, 8, 2, 2),
    ...[-3, 2].flatMap(i => [...prism(0, i, 0, 2, 3, 2), ...prism(0, 0, i, 2, 2, 3)]),
    ...prism(0, 5, 0, 2, 1, 2), ...prism(-4, 0, 0, 1, 2, 2), ...prism(5, 0, 0, 1, 2),
  ]],
  ['windmill', 'Windmill', [
    ...prism(-2, 0, 0, 5, 11), [0, 8, 1],
    ...[[0,1], [1,0], [0,-1], [-1,0]].flatMap(([dx, dy]) =>
      [[0,1], [0,2], [0,3], [0,4], [1,3], [1,4]].map(([u,v]) => [dx*v + dy*u, 8 + dy*v - dx*u, 1])),
    ...prism(-2, 0, 1, 5, 2),
  ]],
  ['terraces', 'Garden terraces', [
    ...[4, 3, 2, 1].flatMap((h, z) => prism(0, 0, z, 8, h)),
    ...[4, 3].flatMap((h, z) => prism(1, h, z, 5, 1)),
  ]],
  ['chair', 'Royal throne', [
    ...posts(6, 4, 3), ...prism(0, 3, 0, 6, 1, 4), ...prism(0, 4, 0, 6, 6),
    ...[0, 5].flatMap(x => [[x,4,3], ...prism(x, 5, 1, 1, 1, 3)]),
    ...prism(0, 10, 0, 6, 1), ...prism(1, 11, 0, 4, 1),
  ]],
  ['lookout', 'Mountain lookout', [
    ...posts(6, 6, 5), ...prism(0, 5, 0, 6, 1, 6), ...rim(6, 6, 1),
    ...[0, 5].flatMap(x => [[x,7,0], [x,7,5]]),
    ...[0, 5].flatMap(x => prism(x, 7, 1, 1, 1, 4)), [0,8,0], [5,8,0],
  ]],
  ['temple', 'Stepped temple', [
    ...prism(0, 0, 0, 7, 1, 7), ...prism(1, 1, 1, 5, 1, 5), ...prism(2, 2, 2, 3, 1, 2),
    ...prism(2, 2, 4, 3, 1), ...prism(2, 3, 2, 3, 1, 2), [3,4,3],
  ]],
  ['viaduct', 'Double railway viaduct', [
    ...[0, 4, 8].flatMap(x => prism(x, 0, 0, 2, 3, 2)), ...prism(0, 3, 0, 10, 1, 3),
    ...prism(0, 4, 0, 10, 1), ...[0, 9].flatMap(x => [[x,4,1], [x,4,2]]),
    ...prism(1, 4, 2, 8, 1), [0,5,2], [9,5,2],
  ]],
];

// Bottom-up profiles. Five pairs of extra cubes grow the brim of a hat,
// the branches of a tree, the bowl of a spoon, and so on.
const PROFILES = [
  ['fir', 'Winter fir', [2,2,12,10,8,6,10,8,6,4,6,4,2], [2,3,6,7,10]],
  ['ice-cream', 'Ice cream cone', [2,2,4,4,6,6,8,10,10,10,8,6,4], [7,8,9,6,10]],
  ['hat', 'Magician’s hat', [12,12,8,8,8,8,8,8,8], [0,1,2,3,4]],
  ['chess', 'Chess pawn', [10,12,10,6,4,4,8,4,6,8,6,2], [0,1,2,6,9]],
  ['snowman', 'Snowman', [6,8,10,10,8,6,4,6,8,8,6], [2,3,7,8,9]],
  ['vase', 'Flower vase', [6,8,10,12,12,10,6,4,4,8], [3,4,2,5,9]],
  ['mushroom', 'Toadstool', [6,6,4,4,4,12,14,12,10,8], [6,7,8,5,9]],
  ['bottle', 'Potion bottle', [8,10,12,12,12,10,6,2,2,4,2], [2,3,4,5,1]],
  ['hourglass', 'Hourglass', [10,8,8,6,4,4,4,4,6,8,8,10], [0,11,1,10,2]],
  ['umbrella', 'Umbrella', [2,2,2,2,2,2,2,2,14,14,12,10,8,4,2], [8,9,10,11,12]],
  ['lamp', 'Table lamp', [8,8,4,2,2,2,2,2,14,12,10,8,6], [8,9,10,11,12]],
  ['berry', 'Strawberry', [2,4,6,8,10,12,12,12,10,4], [5,6,7,4,8]],
  ['spoon', 'Soup spoon', [2,2,2,2,2,2,2,2,4,6,8,10,10,8,8,6,4], [11,12,10,13,14]],
  ['keyhole', 'Keyhole', [10,10,8,6,4,4,6,8,8,8,6,2], [0,1,7,8,9]],
  ['canopy', 'Oak tree', [6,4,4,4,4,10,12,12,10,8,6], [6,7,5,8,9]],
];
function profile(number, widths, extensions) {
  const cells = rowCells(widths, true), widest = Math.max(...widths);
  for (const y of extensions) {
    const left = (widest - widths[y]) / 2;
    cells.push({ x: left - 1, y }, { x: left + widths[y], y });
  }
  return cells.slice(0, number);
}

function addEightiesShapes(original, addShape, forms) {
  const n = original.number, previous = forms.length;
  // Keep all factor arrangements. A prime gets more picture plans to make
  // up for having fewer rectangles, so every new number still gains two forms.
  const total = 45 + 2 * (n - 81);
  const featured = PICTURE_PLANS[n - 81];
  const picture = ([id, label, rows]) => addShape(id, id, label, buildPicture(n, rows), { family: 'picture' });
  picture(featured);
  // Alternate silhouettes and real sculptures, starting with a different
  // sculpture for each new friend.
  for (let i = 0; i < SCULPTURES.length && forms.length < total; i++) {
    const [id, label, blocks] = SCULPTURES[(n - 81 + i) % SCULPTURES.length];
    addShape(id, id, label, blocks.slice(0, n).map(asCell), { family: 'sculpture' });
    if (forms.length >= total) break;
    const plan = PICTURE_PLANS[i];
    if (plan !== featured) picture(plan);
  }
  for (const [id, label, rows, extensions] of PROFILES) {
    if (forms.length >= total) break;
    addShape(id, id, label, profile(n, rows, extensions), { family: 'picture' });
  }
  forms.splice(1, 0, ...forms.splice(previous));
}

// The gray backgrounds contain three groups of thirty. Letters mark the
// colored units, so a trident has three gold points and each wing holds 46.
const NINETIES_PICTURES = [
  ['angel-wings', 'Angel wings', [
    '#..............#', '##............##', '####........####', '#####......#####',
    '#######..#######', '##A##########B##', '.##############.', '..############..',
    '...####..####...', '....##....##....',
  ]],
  ['trident', 'Golden trident', [
    '......A......', 'B....###....C', '##...###...##', '###..###..###',
    '###..###..###', '###..###..###', '###..###..###', '.###########.',
    '..#########..', '...#######...', '.....###.....', '.....###.....',
    '.....###.....', '.....###.....', '....#####....',
  ]],
  ['fort', 'Four-tower fort', [
    'A...B...C...D', '##.###.###.##', '##.###.###.##', '#############',
    '#############', '#####...#####', '####.....####', '#####...#####',
    '#####...#####', '###.......###',
  ]],
  ['starfish', 'Starfish', [
    '.......A.......', '.......#.......', '......###......', '.....#####.....',
    '.....#####.....', 'B#############C', '.#############.', '..###########..',
    '....#######....', '....#######....', '...#########...', '..####...####..',
    '..###.....###..', '..D#.......#E..',
  ]],
  ['honeycomb', 'Honeycomb', [
    '###########', '##..###..##', 'A....#....B', '##..###..##',
    '###########', '##..###..##', 'C...##....D', '##..###..##',
    '###########', '##..###..##', 'E....#....F', '##..###..##',
    '###########',
  ]],
  ['kite', 'Rainbow kite', [
    '......A......', '.....#B#.....', '....##C##....', '...###D###...',
    '..####E####..', '.#####F#####.', '######G######', '.###########.',
    '..#########..', '...#######...', '....#####....', '.....###.....',
    '......#......', '....###......', '....#........', '....###......',
    '......###....', '.......##....',
  ]],
  ['butterfly-spots', 'Spotted butterfly', [
    '.##........##.', '####..##..####', '#A###.##.###B#', '###C######D###',
    '.############.', '...########...', '..##########..', '.##E######F##.',
    '.#G###..###H#.', '..###....###..',
  ]],
  ['giant-nine', 'Giant nine', [
    '..#######..', '.#########.', '###########', '###.....###',
    '###.....###', '###.....###', '########ABC', '.#######DEF',
    '..######GHI', '.......####', '......#####', '..########.',
    '..#######..',
  ]],
  ['hundred', 'Giant 100', [
    '.##...####...####.', '###..######.######', '###..#....#.#....#', '.##..#....#.#....#',
    '.##..#....#.#....#', '.##..#....#.#....#', '.##..#....#.#....#', '.##..#....#.#....#',
    '.##..#....#.#....#', '.##..######.######', '##################',
  ]],
];

function addNinetiesShapes(original, addShape) {
  const n = original.number;
  if (n === 91) {
    addShape('stairs-up', 'stairs', 'Thirteen steps', stairs(n));
  } else {
    const [id, label, rows] = NINETIES_PICTURES[n - 92];
    addShape(id, id, label, buildPicture(n, rows), { family: 'picture' });
  }
  if (n === 94) {
    // Three overlapping slabs of thirty leave an open mouth on the left.
    const jaws = [0, 5, 0].flatMap((x, layer) => prism(x, layer * 3, 0, 10, 3));
    addShape('chomper', 'chomper', 'Chomping jaws', [...jaws, ...prism(3, 9, 0, 4, 1)].map(asCell), { family: 'picture' });
  }
  if (n === 100) {
    // Three rings of 28 minus a 2-by-2 gateway, then twelve tower
    // blocks and eight battlements. You can see the courtyard from above.
    const walls = rim(8, 0, 3).filter(([x, y, z]) => !(z === 7 && y < 2 && (x === 3 || x === 4)));
    const turrets = posts(8, 8, 3).map(([x, y, z]) => [x, y + 3, z]);
    const battlements = [0, 7].flatMap(x => [2, 5].flatMap(z => [[x, 3, z], [z, 3, x]]));
    addShape('great-castle', 'great-castle', 'Castle courtyard', [...walls, ...turrets, ...battlements].map(asCell), { family: 'sculpture' });
  }
}

// Each stencil is thirty cubes. Three layers make ninety, so the last
// one to ten can form a raised crest without changing the outline.
const STENCILS = [
  ['duck', 'Duckling', ['....###..','....#####','....###..','##.####..','########.','.#####...']],
  ['bunny', 'Long-eared hare', ['.#...#.','.#...#.','.#...#.','.#####.','#######','#######','.#####.']],
  ['tulip', 'Tulip', ['#..#..#','#######','#######','.#####.','...#...','...#...','..###..','..###..']],
  ['key', 'Treasure key', ['.###.......','#####......','##.########','#####..#..#','.###...#..#']],
  ['turtle', 'Sea turtle', ['..####....','.######.##','##########','.######...','..#..#....']],
  ['plus', 'Plus sign', ['...##...','...##...','...##...','########','########','...##...','...##...','...##...','...##...']],
  ['shark', 'Reef shark', ['#...##....','##.#####..','##########','##.#####..','#...##....']],
  ['feline', 'Kitten', ['#.....#','##...##','#######','#######','.#####.','.#####.']],
  ['bell', 'School bell', ['...##...','..####..','.######.','.######.','########','...##...','...##...']],
  ['cloud', 'Cloud', ['....##....','...####...','.########.','##########','..######..']],
  ['bolt', 'Lightning bolt', ['...####..','..####...','.####....','#########','....####.','...###...','..##.....']],
  ['car', 'Race car', ['..####....','..##.##...','.########.','##########','.##....##.']],
  ['apple', 'Apple', ['...#...','..##...','.##.##.','#######','#######','.#####.','.##.##.']],
  ['boat', 'Steamship', ['...##....','...##....','..#####..','..#####..','#########','.#######.']],
  ['home', 'Little house', ['...#...','..###..','.#####.','#######','.#####.','.#####.','.##.##.']],
  ['cactus', 'Cactus', ['...##...','#..##...','##.##..#','##.##.##','.####.##','...####.','...##...','...##...']],
  ['bird', 'Little bird', ['.....##..','....#####','#...###..','#######..','.######..','..####...','...#.#...']],
  ['anchor', 'Ship’s anchor', ['..###..','..#.#..','..###..','...#...','.#####.','...#...','#..#..#','#######','.#####.']],
  ['cup', 'Cocoa mug', ['#####..','#######','#####.#','#######','#####..']],
  ['note', 'Music note', ['..######','..######','..#....#','..#..###','###..###','###..###']],
];

// Grow a crest out of the front of a complete ninety. The nearest cell in
// each column supports one extra, even over a hole or on a sloping roof.
function raisedCrest(n, base) {
  const front = new Map();
  for (const { x, y, z = 0 } of base) {
    const key = x + ',' + y;
    if (!front.has(key) || front.get(key).z < z) front.set(key, { x, y, z });
  }
  const xs = base.map(c => c.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const crest = [...front.values()].sort((a, b) => b.y - a.y || Math.abs(a.x - mid) - Math.abs(b.x - mid));
  return base.concat(crest.slice(0, n - base.length).map(({ x, y, z }) => ({ x, y, z: z + 1 })));
}

function addNinetiesExtras(n, addShape, forms) {
  const total = n === 100 ? 100 : 80 + 2 * (n - 91);
  const previous = forms.length;
  addReliefs(n, addShape, forms, total);
  // Keep the first toy next to the signature picture. All other new
  // sculptures come after the factor and number-bond forms, before crazy.
  const [firstToy, ...rest] = forms.splice(previous);
  forms.splice(previous - 1, 0, ...rest);
  forms.splice(n === 94 || n === 100 ? 3 : 2, 0, firstToy);
}

function addReliefs(n, addShape, forms, total) {
  const decorate = (id, label, base) => {
    if (forms.length >= total) return;
    // Larger friends have another complete ten to attach at the back.
    if (n > 100) {
      const flip = ({x, y, z = 0}) => ({x, y, z: -z});
      base = raisedCrest(100, base.map(flip)).map(flip);
    }
    addShape(id, id, label, raisedCrest(n, base), { family: 'sculpture' });
  };
  // Each number gets a different first toy. Interleave the toys with
  // relief versions of the pictures and sculptures introduced by 81–90.
  for (let i = 0; i < STENCILS.length && forms.length < total; i++) {
    const [id, label, rows] = STENCILS[(i + n - 91) % STENCILS.length];
    decorate(id, label, sweep(90, pixels(rows), [0, 0, 1]));
    if (i < PICTURE_PLANS.length) {
      const [picture, title, plan] = PICTURE_PLANS[i];
      decorate(picture, title, buildPicture(90, plan));
      const [sculpture, name, blocks] = SCULPTURES[i];
      decorate(sculpture, name, blocks.map(asCell));
    }
  }
  for (const [id, name, widths, extensions] of PROFILES) {
    if (forms.length >= total) break;
    decorate(id, name, profile(90, widths, extensions));
  }
}

// The first hundred cubes form each picture. Lettered cells are kept in
// order, from the red tip of 101 to the white ears of 110.
const HUNDRED_PICTURES = [
  ['giant-101', 'Giant 101', [
    '..##..###A###...##.', '.###..#.....#..###.', '####..#.....#.####.',
    '..##..#.....#...##.', '..##..#.....#...##.', '..##..#.....#...##.',
    '..##..#.....#...##.', '..##..#.....#...##.', '..##..#.....#...##.',
    '..##..#.....#...##.', '..##..#######...##.', '###################',
  ]],
  ['storybook', 'Storybook', [
    '.###......###.', '######..######', '##############', '##############',
    '######AB######', '##############', '##############', '.############.', '......##......',
  ]],
  ['microphone', 'Golden microphone', [
    '...#####...', '..#######..', '.#########.', '.#########.', '.#########.',
    '.#########.', '..#######..', '...#####...', '....###....', '....#A#....',
    '....###....', '....#B#....', '....###....', '....#C#....', '....###....',
    '....###....', '....###....', '...#####...', '###########',
  ]],
  ['magic-hat', 'Magician’s top hat', [
    '...########...', '...########...', '...########...', '...########...',
    '...########...', '...########...', '...########...', '..##########..',
    '..###ABCD###..', '##############', '##############',
  ]],
  ['cyan-row', 'Five in a row', ['..ABCDE...', ...Array(10).fill('##########')]],
  ['racer', 'Racing car', [
    '.....######......', '....#######......', '...##...#..##....', '#..##...#...##...',
    '#################', '#################', '#################', '.###############.',
    '..#ABC#...#DEF#..', '...###.....###...',
  ]],
  ['rainbow-edge', 'Rainbow on the right', [
    ...Array(3).fill('##########.'), ...[...'GFEDCBA'].map(tint => '##########' + tint),
  ]],
  ['sand-timer', 'Pink hourglass', [
    '...######...', '..########..', '.##########.', '############', '..########..',
    '...######...', '.....AB.....', '.....CD.....', '.....EF.....', '.....GH.....',
    '...######...', '..########..', '############', '.##########.', '..########..', '...######...',
  ]],
  ['silver-plus', 'Silver plus', [
    '.....#ABC#...', '.....#DEF#...', '.....#GHI#...', '##########...', '##########...',
    '#############', '#############', '#############', '...##########', '...##########',
    '...#####.....', '...#####.....', '...#####.....',
  ]],
  ['whiskers', 'Whiskers', [
    '#...........#', '##.........##', '#A#.......#F#', '#BC#.....#GH#', '#DE#######IJ#',
    '#############', '#############', '#############', '#############', '.###########.',
    '..#########..', '....#####....',
  ]],
];

// Each model stands on its own with exactly 100 cubes. A layer of
// colored detail then projects out of its front face.
const HUNDRED_MODELS = [
  ['mortarboard', 'Graduation cap', [
    ...prism(2, 0, 2, 4, 3, 3), ...prism(0, 3, 0, 8, 1, 8),
  ]],
  ['ballpark', 'Baseball stadium', [
    ...prism(0, 0, 0, 7, 1, 7), ...rim(7, 1, 2), ...prism(2, 0, 7, 3, 1),
  ]],
  ['concert-stage', 'Concert stage', [
    ...prism(0, 0, 0, 8, 1, 5),
    ...[0, 6].flatMap(x => prism(x, 1, 0, 2, 5, 2)), ...prism(-1, 6, 0, 10, 2),
  ]],
  ['magic-box', 'Magic box', [
    ...prism(0, 0, 0, 5, 1, 5), ...rim(5, 1, 4), ...prism(0, 5, 0, 5, 2), [2,7,0],
  ]],
  ['step-pyramid', 'Pyramid with four spires', [
    ...[7,5,3,1].flatMap((size,y) => prism(y, y, y, size, 1, size)),
    ...posts(7, 7, 4).map(([x,y,z]) => [x,y+1,z]),
  ]],
  ['podium', 'Winner’s podium', [
    ...[4,5,2].flatMap((h,i) => prism(3*i, 0, 0, 3, h, 3)), [4,5,1],
  ]],
  ['rainbow-loop', 'Rainbow tunnel', prism(0, 0, 0, 10, 8, 2).filter(([x,y]) =>
    !(x >= 3 && x <= 6 && y < 6) && Math.min(x,9-x) >= y - 5)],
  ['timepiece', 'Sand clock', [
    ...[5,4,3,3,4,5].flatMap((size,y) => {
      const edge = Math.floor((5 - size) / 2);
      return prism(edge, y, edge, size, 1, size);
    }),
  ]],
  ['space-cross', 'Six-way plus', [
    ...prism(0, 0, 0, 4, 4, 4),
    ...[-3,4].flatMap(i => [...prism(i,1,1,3,2), ...prism(1,i,1,2,3), ...prism(1,1,i,2,1,3)]),
  ]],
  ['piano', 'Grand piano', [
    ...posts(10, 5, 2), ...prism(0,2,0,10,1,5), ...prism(0,3,0,10,1,3), ...prism(0,4,0,10,1),
    [0,3,3], [9,3,3],
  ]],
];

// A cross section of 25, repeated four times in depth, also makes 100.
const QUARTER_PLANS = [
  ['buttercup', 'Buttercup', ['..##..','######','######','..##..','..##..','..##..','#####.']],
  ['owl', 'Little owl', ['#...#','##.##','#####','#####','#####','..##.','..##.']],
  ['glider', 'Glider', ['...#...','..###..','#######','#######','...#...','..###..','..###..']],
  ['spaceship', 'Flying saucer', ['...###...','..#####..','#########','.#######.','....#....']],
  ['arrow', 'Right arrow', ['...#...','...##..','######.','#######','######.','...##..','...#...']],
  ['elephant', 'Little elephant', ['.####...','######..','########','#.##.#.#','..#..#..']],
  ['trophy', 'Champion cup', ['#######','#.###.#','#######','..###..','...#...','..##...']],
  ['giraffe', 'Baby giraffe', ['....##.','....###','....##.','....##.','######.','######.','.#..#..','.#..#..']],
  ['skate', 'Roller skate', ['###....','###....','###....','#####..','#######','.##.##.']],
  ['moon', 'Crescent moon', ['..#####','.###...','###....','###....','###....','.###...','..#####']],
  ['fishbone', 'Fish skeleton', ['..#.#.#..','#.#.#.#.#','#########','#.#.#.#.#','..#.#.#..']],
  ['prism-tree', 'Palm tree', ['##...##','.#####.','#######','...#...','...#...','...#...','...#...','...#...','...#...','..###..']],
  ['tent', 'Camping tent', ['...#...','..###..','.#####.','#######','###.###','##...#.']],
  ['target', 'Bullseye', ['.###.','#####','#####','#####','#####','..##.']],
  ['plane', 'Jet plane', ['....#....','...###...','#########','...###...','....#....','...###...','..#####..']],
];

function addHundredShapes(n, addShape) {
  const [id, label, rows] = HUNDRED_PICTURES[n - 101];
  addShape(id, id, label, buildPicture(n, rows), { family: 'picture' });
  const [model, title, blocks] = HUNDRED_MODELS[n - 101];
  addModel(n, addShape, model, title, blocks);
  if (n === 101) {
    addShape('left-tassel', 'left-tassel', 'Tassel on the left', [...rectangleCells(10,10), {x:0,y:10}], { family: 'picture' });
  }
  if (n === 103) {
    const corner = [{x:9,y:10}, {x:10,y:10}, {x:10,y:9}];
    addShape('yellow-elbow', 'yellow-elbow', 'Golden elbow', [...rectangleCells(10,10), ...corner], { family: 'picture' });
  }
}

function addModel(n, addShape, id, label, blocks) {
  const body = blocks.map(asCell);
  // Keep the rainbow in sequence, the nine silver cubes in a square,
  // and the ten white keys in one row along the edge of the keyboard.
  let detail;
  if (n === 107 && id === 'rainbow-loop') detail = prism(1,6,2,7,1);
  if (n === 109 && id === 'space-cross') detail = prism(0,0,7,3,3);
  if (n === 110 && id === 'piano') detail = prism(0,2,5,10,1);
  const cells = detail ? body.concat(detail.map(asCell)) : raisedCrest(n, body);
  addShape(id, id, label, cells, { family: 'sculpture' });
}

function addHundredExtras(n, addShape, forms) {
  const total = 100 + 2 * (n - 100);
  const previous = forms.length;
  for (const [id, label, blocks] of HUNDRED_MODELS) {
    if (id !== HUNDRED_MODELS[n - 101][0]) addModel(n, addShape, id, label, blocks);
  }
  for (const [id, label, rows] of QUARTER_PLANS) {
    const body = sweep(100, pixels(rows), [0,0,1]);
    addShape(id, id, label, raisedCrest(n, body), { family: 'sculpture' });
  }
  addReliefs(n, addShape, forms, total);
  forms.splice(previous - 1, 0, ...forms.splice(previous));
}

// Hand a friend a pair of axes to bend around. These are all the right-angle
// triominoes in space, and also make small L and J tetrominoes in every plane.
const bends = [
  ['floor', 'Floor', 0, 2], ['wall', 'Wall', 0, 1], ['side', 'Side', 2, 1],
];
function addBends(n, addShape) {
  const pointOnAxis = (axis, amount) => {
    const point = [0, 0, 0];
    point[axis] = amount;
    return point;
  };
  for (const [plane, name, a, b] of bends) {
    for (const [label, x, y] of [['NE',1,1], ['SE',1,-1], ['SW',-1,-1], ['NW',-1,1]]) {
      const first = Array.from({ length: n - 1 }, (_, i) => pointOnAxis(a, x * i));
      const second = pointOnAxis(b, y);
      const id = 'bend-' + plane + '-' + label;
      addShape(id, id, name + ' corner ' + label, [...first, second].map(asCell), { family: 'invention' });
    }
  }
}

// Each path lays a new cube against the preceding one. A turn can be on
// the drawing plane or out towards the camera. No step is diagonal.
function trail(n, segments) {
  let x = 0, y = 0, z = 0;
  const cells = [{ x, y, z }];
  for (let i = 0; cells.length < n; i++) {
    const [dx, dy, dz, length] = segments(i);
    for (let j = 0; j < length && cells.length < n; j++) {
      x += dx; y += dy; z += dz;
      cells.push({ x, y, z });
    }
  }
  return cells;
}

// Lay one complete cross section under the next. Any partial final row
// still has a face resting on the previous one.
function sweep(n, section, run) {
  return Array.from({ length: n }, (_, i) => {
    const [x, y, z] = section[i % section.length], distance = Math.floor(i / section.length);
    return { x: x + run[0] * distance, y: y + run[1] * distance, z: z + run[2] * distance };
  });
}

function addInventions(n, addShape) {
  const invent = (id, label, cells) => addShape(id, id, label, cells, { family: 'invention' });
  if (n >= 3 && n <= 5) addBends(n, addShape);
  if (n <= 3) {
    invent('depth-line', 'Front to back', prism(0, 0, 0, 1, 1, n).map(asCell));
    return;
  }
  const side = Math.ceil(Math.sqrt(n));
  const radius = Math.max(1, Math.floor(side / 2));
  const turn = [[1,0], [0,1], [-1,0], [0,-1]];
  const sign = i => i % 4 === 0 ? 1 : -1;
  invent('coil', 'Square spiral', trail(n, i => [...turn[i % 4], 0, 2 + 2 * Math.floor(i / 2)]));
  invent('spring', 'Bouncy spring', trail(n, i => {
    if (i % 2) return [0,1,0,1];
    const [dx, dz] = turn[(i / 2) % 4];
    return [dx, 0, dz, radius];
  }));
  invent('river-bends', 'Winding river', trail(n, i => i % 2 ? [0,1,0,2] : [sign(i),0,0,side]));
  invent('ladder', 'Zigzag climb', trail(n, i => i % 2 ? [1,0,0,2] : [0,sign(i),0,side]));
  invent('zigzag-steps', 'Zigzag steps', trail(n, i => i % 2 ? [0,1,0,1] : [sign(i),0,0,i % 4 === 0 ? radius : radius - 1]));
  const page = Array.from({ length: side + 1 }, (_, i) => [Math.max(0, i - radius), 0, Math.max(0, radius - i)]);
  invent('book', 'Pop-up book', sweep(n, page, [0,1,0]));
  invent('deck-chair', 'Folded seat', sweep(n, page.map(([x,,z]) => [0,x,z]), [1,0,0]));
  const steps = Array.from({ length: side + 1 }, (_, i) => [Math.ceil(i / 2), Math.floor(i / 2), 0]);
  invent('loft-steps', 'Loft stairs', sweep(n, steps, [0,0,1]));
  invent('corrugated', 'Paper fan', sweep(n, steps.map(([x,y]) => [x,0,y]), [0,1,0]));

  const grid = [];
  for (let y = 0; grid.length < n; y++) for (let x = 0; x <= side && grid.length < n; x++) {
    if (x % 2 === 0 || y % 2 === 0) grid.push({ x, y, z: 0 });
  }
  invent('waffle', 'Waffle windows', grid);

  const wave = Array.from({ length: n }, (_, i) => {
    const y = Math.floor(i / side);
    const shift = row => Math.round(Math.sin(row / side * 2 * Math.PI) * side / 3);
    const index = i % side;
    return { x: shift(y) + (shift(y) < shift(y - 1) ? side - 1 - index : index), y, z: 0 };
  });
  invent('wave', 'Ocean wave', wave);
  const towers = Array.from({ length: n }, (_, i) => {
    const x = i % side, floor = Math.floor(i / side);
    return { x, y: floor + Math.min(x, side - 1 - x), z: 0 };
  });
  if (n >= 6) invent('chevron', 'Mountain ridge', towers);

  // Increasing distance from the center keeps each partial shell attached.
  const extent = Math.ceil(Math.cbrt(n));
  const cloud = prism(-extent, -extent, -extent, 2 * extent + 1, 2 * extent + 1, 2 * extent + 1).map(asCell);
  const distance = p => p.x ** 2 + p.y ** 2 + p.z ** 2;
  const stepsFromCenter = p => Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z);
  const closest = (cells, score) => cells.sort((a, b) => score(a) - score(b)).slice(0, n);
  invent('globe', 'Little planet', closest(cloud, distance));
  invent('pavilion', 'Garden dome', closest(cloud.filter(c => c.y >= 0), distance));
  invent('gem', 'Crystal cluster', closest(cloud, stepsFromCenter));
}

const firstTransformation = {
  61: 'heart', 62: 'open-book', 63: 'rainbow-arch', 64: '4x4x4', 65: 'tens-side',
  66: 'stairs-up', 67: 'rainbow-turrets', 68: 'pink-cross', 69: 'octagon', 70: 'rainbow-arch',
};

function factorCuboids(number) {
  const cuboids = [];
  // Keep one orientation of every factor triple, ordered from compact to long.
  for (let width = 2; width ** 3 <= number; width++) {
    if (number % width) continue;
    for (let height = width; width * height * height <= number; height++) {
      if (number % (width * height)) continue;
      cuboids.push({ width, height, depth: number / (width * height) });
    }
  }
  return cuboids.sort((a, b) => a.depth - a.width - (b.depth - b.width) || b.width - a.width || b.height - a.height);
}

function tensStyles(original) {
  // A rainbow has seven different tens colors. Its cells are already grouped
  // in tens, with the brighter ones last. Preserve this explicit ordering.
  if (original.number > 70 && original.number < 80 || original.number > 90 && original.number < 100) return original.cells;
  const counts = new Map();
  for (const cell of original.cells) counts.set(cell.color, (counts.get(cell.color) ?? 0) + 1);
  const bodyColor = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
  const body = original.cells.filter(cell => cell.color === bodyColor);
  // Eleven through Sixty-Nine use one tens body color,
  // even when the bright last-digit cubes begin in a stripe or a frame.
  if (body.length !== original.number - original.number % 10) return original.cells;
  return [...body, ...original.cells.filter(cell => cell.color !== bodyColor)];
}
function tensShape(number, placement, alternate = false) {
  const tens = Math.floor(number / 10), ones = number % 10;
  const tallBody = number >= 51 && placement === 'side';
  const width = tallBody ? tens : tens >= 6 ? 10 : tens * 2;
  const height = tens * 10 / width;
  const body = rectangleCells(width, height);
  if (tens === 7) body.sort(tallBody ? (a, b) => a.x - b.x : (a, b) => b.y - a.y);
  const onesWidth = tallBody ? 1 : number === 58 && placement === 'top' ? 8 : Math.ceil(Math.sqrt(ones));
  // A slight offset keeps a two- or four-block cap visibly separate from the
  // factor rectangles already in the cycle, while remaining face-connected.
  let ox = placement === 'top' ? Math.floor((width - onesWidth) / 2) : width;
  let oy = placement === 'top' ? height : 0;
  if (placement === 'top' && (alternate || onesWidth === width && ones % onesWidth === 0)) ox++;
  if (placement === 'side' && alternate) oy = 1;
  const extra = Array.from({ length: ones }, (_, i) => ({ x: ox + i % onesWidth, y: oy + Math.floor(i / onesWidth), z: 0 }));
  const minX = Math.min(0, ox);
  return { positions: [...body, ...extra], decomposition: freeze({ tens, ones, placement,
    body: freeze({ x: -minX, y: 0, z: 0, width, height }),
    extra: freeze({ x: ox - minX, y: oy, z: 0, count: ones }),
  }) };
}
function hashSeed(number, seed) {
  const text = `${number}:${String(seed)}`;
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) { value ^= text.charCodeAt(i); value = Math.imul(value, 16777619); }
  return value >>> 0;
}
function randomFromSeed(seed) {
  let value = seed;
  return () => {
    value += 0x6D2B79F5;
    let mixed = value; mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
    return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
  };
}
function growConnected(number, random) {
  const limit = Math.max(3, Math.ceil(Math.sqrt(number) * 1.55));
  const depth = number < 7 || random() < .58 ? 1 : number < 15 || random() < .65 ? 2 : 3;
  const cells = [{ x: 0, y: 0, z: 0 }], occupied = new Set(['0,0,0']);
  let minX = 0, maxX = 0;
  while (cells.length < number) {
    const candidates = new Map();
    for (const cell of cells) for (const [dx, dy, dz] of directions) {
      const point = { x: cell.x + dx, y: cell.y + dy, z: cell.z + dz }, key = positionKey(point);
      if (occupied.has(key) || candidates.has(key) || point.y < 0 || point.y >= limit || point.z < 0 || point.z >= depth || Math.max(maxX, point.x) - Math.min(minX, point.x) >= limit) continue;
      let neighbors = 0;
      for (const [nx, ny, nz] of directions) if (occupied.has(`${point.x + nx},${point.y + ny},${point.z + nz}`)) neighbors++;
      // Multiple contacts favor sturdy clusters. The bounded footprint and a
      // distance penalty stop a sequence of lucky choices becoming a long arm.
      const distance = point.x * point.x + .7 * point.y * point.y + 1.25 * point.z * point.z;
      const weight = (neighbors * neighbors + .55) / (1 + distance / Math.sqrt(number));
      candidates.set(key, { point, weight });
    }
    const options = [...candidates.values()];
    let choice = random() * options.reduce((sum, option) => sum + option.weight, 0), selected = options.at(-1).point;
    for (const option of options) { choice -= option.weight; if (choice <= 0) { selected = option.point; break; } }
    cells.push(selected); occupied.add(positionKey(selected)); minX = Math.min(minX, selected.x); maxX = Math.max(maxX, selected.x);
  }
  return normalize(cells);
}

/** A deterministic compact polycube, with no new or missing character blocks. */
export function createCrazyArrangement(number, seed = 0) {
  const original = getCharacterDefinition(number), count = original.number;
  if (count < 2) return getCharacterArrangements(count)[0];
  const seedValue = hashSeed(count, seed), random = randomFromSeed(seedValue);
  if (count === 2) return variant(original, random() < .5 ? rectangleCells(1, 2) : rectangleCells(2, 1), {
    formId: `crazy:${seedValue.toString(36)}`, shapeKind: 'rectangle', label: 'Random domino', crazySeed: String(seed),
  });
  let positions;
  for (let attempt = 0; attempt < 16; attempt++) {
    positions = growConnected(count, random);
    const volume = ['x', 'y', 'z'].reduce((value, axis) => value * (Math.max(...positions.map(cell => cell[axis])) + 1), 1);
    if (volume !== count) break;
    positions = null;
  }
  positions ??= stairs(count);
  return variant(original, positions, { formId: `crazy:${seedValue.toString(36)}`, shapeKind: 'crazy', label: 'Crazy shape', crazySeed: String(seed) });
}

/** Exact original, funny silhouettes for larger friends, all rectangles, and a crazy sample. */
export function getCharacterArrangements(number) {
  const original = getCharacterDefinition(number);
  if (arrangements.has(original.number)) return arrangements.get(original.number);
  const first = originalForm(original), forms = [first], seen = new Set([geometryKey(first.cells)]);
  function add(form) {
    const key = geometryKey(form.cells);
    if (seen.has(key)) return false;
    seen.add(key); forms.push(form); return true;
  }
  function addShape(formId, shapeKind, label, positions, metadata = {}, styles) {
    return add(variant(original, positions, { formId, shapeKind, label, ...metadata }, first.originalShape, styles));
  }
  const featured = firstTransformation[original.number];
  if (featured) addSixtiesShapes(original, addShape);
  if (original.number > 70 && original.number < 80) addSeventiesShapes(original, addShape);
  if (original.number >= 91 && original.number <= 100) addNinetiesShapes(original, addShape);
  if (original.number >= 101 && original.number <= 110) addHundredShapes(original.number, addShape);
  if (original.number === 80) {
    for (const [kind, label, rows] of HERO_SHAPES) {
      addShape(kind, kind, label, pixels(rows).map(asCell), { family: 'hero' });
    }
  }
  if (original.number > 70) {
    if (original.number !== 74) addShape('heart', 'heart', 'Heart', heart(original.number), { family: 'funny' });
    addShape('toy-train', 'toy-train', 'Toy train', toyTrain(original.number), { family: 'funny' });
  }
  if (original.number > 30) for (const [kind, label, generate] of FUNNY_SHAPES) {
    if (original.number === 80 && kind === 'robot') continue;
    addShape(kind, kind, label, generate(original.number), { family: 'funny' });
  }
  if (original.number >= 51) {
    for (const [kind, label, generate] of LARGE_FUNNY_SHAPES) {
      if (original.number === 80 && kind === 'dinosaur') continue;
      addShape(kind, kind, label, generate(original.number), { family: 'funny' });
    }
    for (const { width, height, depth } of factorCuboids(original.number)) {
      const positions = prism(0, 0, 0, width, height, depth).map(asCell);
      addShape(`${width}x${height}x${depth}`, 'cuboid', `${width} by ${height} by ${depth} cuboid`, positions);
    }
    if (original.number === 51) {
      const positions = [...rectangleCells(4, 10), ...rectangleCells(2, 5).map(cell => ({ ...cell, x: cell.x + 4 })), { x: 4, y: 5, z: 0 }];
      addShape('compact-l', 'compact-l', 'Fifty and one L', positions, {}, tensStyles(original));
    }
  }
  const factors = [];
  for (let width = 1; width <= original.number; width++) if (original.number % width === 0) factors.push({ width, height: original.number / width });
  factors.sort((a, b) => Math.abs(a.width - a.height) - Math.abs(b.width - b.height) || a.width - b.width);
  for (const { width, height } of factors) addShape(`${width}x${height}`, 'rectangle', `${width} by ${height}`, rectangleCells(width, height));
  if (original.number >= 3) {
    const count = original.number;
    if (count >= 11 && count % 10) for (const placement of ['top', 'side']) {
      for (const alternate of [false, true]) {
        const { positions, decomposition } = tensShape(count, placement, alternate);
        if (addShape(`tens-${placement}`, `tens-${placement}`, `${count - count % 10} with ${count % 10} ${placement === 'top' ? 'on top' : 'beside'}`, positions, { decomposition }, tensStyles(original))) break;
      }
    }
    const steps = stairs(count);
    addShape('stairs-up', 'stairs', 'Stairs rising right', steps);
    addShape('stairs-down', 'stairs', 'Stairs rising left', steps.map(cell => ({ ...cell, x: -cell.x })));
    addShape('corner', 'corner', 'L-shaped corner', corner(count));
    if (count >= 4) {
      addShape('tee', 'tee', 'T-shaped tower', tee(count));
      addShape('pyramid', 'pyramid', 'Stepped pyramid', pyramid(count));
    }
    if (count >= 5) addShape('zigzag', 'zigzag', 'Zigzag stack', zigzag(count));
    // Skip coincident geometry, including an occasional small random L that is
    // already a stair. The same sampled form returns on every trip around T.
    for (let attempt = 0; attempt < 64; attempt++) if (add(createCrazyArrangement(count, `cycle-${attempt}`))) break;
  }
  if (featured) {
    const index = forms.findIndex(form => form.formId === featured);
    if (index > 1) forms.splice(1, 0, forms.splice(index, 1)[0]);
  }
  if (original.number >= 81 && original.number <= 90) addEightiesShapes(original, addShape, forms);
  if (original.number >= 2) {
    const previous = forms.length;
    addInventions(original.number, addShape);
    // Generate against the full collection before moving the inventions
    // ahead of the pre-existing random sample. Earlier form IDs stay stable.
    if (original.number >= 3) forms.splice(previous - 1, 0, ...forms.splice(previous));
  }
  if (original.number >= 91 && original.number <= 100) addNinetiesExtras(original.number, addShape, forms);
  if (original.number >= 101 && original.number <= 110) addHundredExtras(original.number, addShape, forms);
  const frozen = freeze(forms); arrangements.set(original.number, frozen); return frozen;
}

export function getNextArrangement(number, currentFormId = 'original') {
  const forms = getCharacterArrangements(number), index = forms.findIndex(form => form.formId === currentFormId);
  return forms[index < 0 ? 0 : (index + 1) % forms.length];
}

/** Find a short, unobstructed step before growing, without changing the player. */
export function findArrangementPosition(player, definition, { obstacles, world, maxDistance = 8, groundHeight, canPlace } = {}) {
  const metrics = getCharacterMetrics(definition), oldRadius = player.radius ?? getCharacterMetrics(player.definition ?? player.number).radius;
  if (![player.x, player.z, oldRadius, metrics.radius, maxDistance].every(Number.isFinite) || maxDistance < 0) return null;
  const original = { x: player.x, z: player.z };
  const heightAt = typeof groundHeight === 'function' ? groundHeight : null;
  const originalHeight = heightAt?.(original.x, original.z);
  if (heightAt && !Number.isFinite(originalHeight)) return null;
  function safe(point) {
    if (canPlace && !canPlace(point, metrics)) return false;
    if (collides(point.x, point.z, obstacles, world, metrics.radius)) return false;
    // Move in the old body, then transform at the clear endpoint. Requiring
    // the enlarged body at the start would reject a safe step away from a wall.
    const distance = Math.hypot(point.x - original.x, point.z - original.z);
    const steps = Math.max(1, Math.ceil(distance / .15));
    let previousHeight = originalHeight;
    for (let step = 0; step <= steps; step++) {
      const t = step / steps, x = original.x + (point.x - original.x) * t, z = original.z + (point.z - original.z) * t;
      if (collides(x, z, obstacles, world, oldRadius)) return false;
      if (heightAt) {
        const height = heightAt(x, z);
        if (!Number.isFinite(height) || Math.abs(height - previousHeight) > distance / steps * 1.25 + .12) return false;
        previousHeight = height;
      }
    }
    return true;
  }
  const result = point => ({ position: point, metrics: { ...metrics } });
  if (safe(original)) return result(original);
  // Increasing quarter-unit rings keep any relocation local and near the
  // current position; a straight corridor may never cross a wall or river.
  for (let ring = 1; ring <= Math.ceil(maxDistance / .25); ring++) {
    const distance = Math.min(maxDistance, ring * .25), samples = Math.max(16, Math.ceil(2 * Math.PI * distance / .4));
    for (let i = 0; i < samples; i++) {
      const angle = 2 * Math.PI * i / samples;
      const point = { x: original.x + Math.cos(angle) * distance, z: original.z + Math.sin(angle) * distance };
      if (safe(point)) return result(point);
    }
  }
  return null;
}
