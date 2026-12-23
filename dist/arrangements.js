import { getCharacterDefinition, getCharacterMetrics } from './character-data.js';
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
function variant(original, positions, metadata, originalShape, styles = original.cells) {
  const normalized = normalize(positions);
  if (original.number === 70 && styles === original.cells) {
    // Keep each ten together. In a 10-by-7 sheet the bands run horizontally,
    // while in a 2-by-5-by-7 prism each layer is a complete ten.
    const axes = ['x', 'y', 'z'];
    const sizes = axes.map(axis => Math.max(...normalized.map(cell => cell[axis])) + 1);
    const axis = axes.find((_, i) => sizes[i] % 7 === 0) ?? axes[sizes.indexOf(Math.max(...sizes))];
    normalized.sort((a, b) => a[axis] - b[axis] || a.y - b.y || a.x - b.x || a.z - b.z);
    styles = [...original.cells].sort((a, b) => a.x - b.x);
  }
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
    ...diamond(41), ...diamond(13).map(cell => ({ ...cell, z: 1 })),
    ...diamond(number - 54).map(cell => ({ ...cell, z: -1 })),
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
  ]);
}
function snail(number) {
  return sculpted(number, pixels([
    '..###...#.#', '.#####..#.#', '.##.##..###', '.##.###.###', '.######.##.', '##########.', '.######....',
  ]), [
    [2, 0], [3, 0], [4, 0], [5, 1], [5, 2], [-5, 2], [-5, 3], [1, 5], [0, 6],
    [2, 2], [2, 3], [-5, 0], [5, 0], [1, 4], [-5, 4], [-4, 6], [1, 6], [-2, 7], [-1, 7],
  ]);
}
function dinosaur(number) {
  return sculpted(number, pixels([
    '......####.', '.......####', '.......##..', '......###..', '.....####..',
    '..#######..', '.########..', '#########..', '...##.##...', '..###.###..',
  ]), [
    [-5, 3], [-4, 4], [-4, 5], [-3, 5], [-2, 5], [-1, 5], [1, 7], [1, 8], [5, 9],
    [2, 10], [4, 10], [-2, 6], [0, 6], [4, 3], [4, 4], [-5, 4], [-3, 1], [3, 1], [-4, 6],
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
// pairs of wheels as the rear chassis grows from 61 through 70 cubes.
function heart(number) {
  return sculpted(number, pixels([
    '..##...##..', '.####.####.', '###########', '###########', '###########',
    '..#######..', '...#####...', '....###....', '.....#.....',
  ]), [...pairs([[4, 8], [5, 7], [4, 3], [3, 2]]), [0, 7]]);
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
  const width = tallBody ? tens : tens === 6 ? 10 : tens * 2;
  const height = tens * 10 / width;
  const body = rectangleCells(width, height);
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
  if (original.number > 30) for (const [kind, label, generate] of FUNNY_SHAPES) {
    addShape(kind, kind, label, generate(original.number), { family: 'funny' });
  }
  if (original.number >= 51) {
    for (const [kind, label, generate] of LARGE_FUNNY_SHAPES) {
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
