import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD, OBSTACLES, LANDMARKS, FRIEND_STARTS, BUILDINGS, BUILDING_APPROACHES, EXPANSION_CONNECTIONS, ROAD_SEGMENTS, SQUARE, STATUE, POND, NUMBERBLOB_HOMES } from '../dist/world-data.js';
import { BRIDGES, riverX, riverWidth } from '../dist/geography.js';
import { createTown } from '../dist/world3d.js';
import { getCharacterArrangements } from '../dist/arrangements.js';
import { CHARACTERS, getCharacterMetrics } from '../dist/character-data.js';
import { Matrix4, Vector3, Raycaster } from '../dist/vendor/three.module.js';
import { collides } from '../dist/navigation.js';

// Check the widest funny form as well as the original cast. The route check uses a separate
// occupancy grid, so a safe-looking destination cannot conceal a sealed route.
const radius = Math.max(...CHARACTERS.flatMap(c => getCharacterArrangements(c.number).filter(f => f.shapeKind === 'original' || f.family === 'funny')).map(c => getCharacterMetrics(c).radius));
function blocked(x, z, footprint = radius) {
  const radius = footprint;
  if (x < WORLD.minX + WORLD.margin + radius || z < WORLD.margin + radius ||
      x > WORLD.width - WORLD.margin - radius || z > WORLD.depth - WORLD.margin - radius) return true;
  // Prevent a route check from accidentally walking across the river, or
  // around its southern mouth. Only the three shared bridges join the banks.
  if (z > 398 - radius) return true;
  if (Math.abs(x - riverX(z)) < riverWidth(z) / 2 + radius &&
      !BRIDGES.some(b => Math.abs(z - b.z) <= b.width / 2 - radius)) return true;
  return OBSTACLES.some(o => {
    if (o.radius !== undefined) return Math.hypot(x - o.x, z - o.z) < radius + o.radius;
    const dx = Math.max(o.x - x, 0, x - o.x - o.w);
    const dz = Math.max(o.z - z, 0, z - o.z - o.d);
    return Math.hypot(dx, dz) < radius;
  });
}

test('all selectable friends start clear of scenery and each other, including wide friends', () => {
  assert.equal(FRIEND_STARTS.length, CHARACTERS.length);
  for (const [i, p] of FRIEND_STARTS.entries()) {
    const ownRadius = getCharacterMetrics(CHARACTERS[i]).radius;
    assert.ok(!blocked(p.x, p.z, ownRadius), `Friend ${CHARACTERS[i].number} starts inside scenery`);
    for (let j = i + 1; j < FRIEND_STARTS.length; j++) {
      const q = FRIEND_STARTS[j], otherRadius = getCharacterMetrics(CHARACTERS[j]).radius;
      assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= ownRadius + otherRadius, `Friends overlap near ${p.x},${p.z}`);
    }
  }
});

test('each town arrival selects its own nearby destination, including the pond beside the gardens', () => {
  for (const landmark of LANDMARKS) {
    const nearby = LANDMARKS.map(candidate => ({
      id: candidate.id, radius: candidate.radius,
      distance: Math.hypot(landmark.arrival.x - candidate.x, landmark.arrival.z - candidate.z),
    })).filter(candidate => candidate.distance <= candidate.radius).sort((a, b) => a.distance - b.distance);
    assert.equal(nearby[0]?.id, landmark.id, `${landmark.name} arrival selects a different context`);
    assert.equal(blocked(landmark.arrival.x, landmark.arrival.z), false, `${landmark.name} arrival must remain clear`);
  }
});

test('landmark arrivals and all neighborhoods connect to the town square for a wide friend', () => {
  const reached = new Set(['90,145']);
  const queue = [[90, 145]];
  const occupancy = new Map();
  function gridBlocked(x, z, key) {
    if (!occupancy.has(key)) occupancy.set(key, blocked(x, z));
    return occupancy.get(key);
  }
  for (let head = 0; head < queue.length; head++) {
    const [x, z] = queue[head];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      const key = `${nx},${nz}`;
      if (!reached.has(key) && !gridBlocked(nx, nz, key)) {
        reached.add(key);
        queue.push([nx, nz]);
      }
    }
  }
  for (const landmark of LANDMARKS) {
    assert.ok(!blocked(landmark.arrival.x, landmark.arrival.z), `${landmark.name} arrival is blocked`);
    assert.ok(reached.has(`${landmark.arrival.x},${landmark.arrival.z}`), `${landmark.name} has no safe route`);
  }
  for (const approach of BUILDING_APPROACHES) {
    assert.ok(!blocked(approach.x, approach.z), `${approach.name} approach is blocked`);
    assert.ok(reached.has(`${approach.x},${approach.z}`), `${approach.name} is cut off from the town`);
  }
  for (const entrance of EXPANSION_CONNECTIONS) {
    assert.ok(reached.has(`${entrance.x},${entrance.z}`), `${entrance.id} has no clear connection to the town`);
  }
});

test('the expanded banks have sixty-five west homes, twenty-five east homes, and thirty spacious stores', () => {
  assert.deepEqual(WORLD, { width: 1040, depth: 690, minX: -320, minZ: -760, margin: 2 });
  assert.equal(BUILDINGS.filter(b => b.kind === 'house' && b.bank === 'west').length, 65);
  assert.equal(BUILDINGS.filter(b => b.kind === 'house' && b.bank === 'east').length, 25);
  assert.equal(BUILDINGS.filter(b => ['shop', 'bakery', 'cafe'].includes(b.kind)).length, 30);
  for (const [bank, count] of [['west', 20], ['east', 10]]) {
    const shops = BUILDINGS.filter(b => ['shop','bakery','cafe'].includes(b.kind) && b.bank === bank);
    assert.equal(shops.length, count);
    assert.ok(shops.every(b => b.w >= 26 && b.d >= 22 && b.doorWidth >= 12 && b.doorHeight >= 9));
    for (const a of shops) for (const b of shops) if (a !== b) {
      const gapX = Math.abs(a.x - b.x) - (a.w + b.w) / 2;
      const gapZ = Math.abs(a.z - b.z) - (a.d + b.d) / 2;
      assert.ok(gapX >= 20 || gapZ >= 20, 'Market aisles allow wide friends to pass');
    }
  }
  for (const kind of ['library', 'school', 'hall']) assert.equal(BUILDINGS.filter(b => b.kind === kind).length, 1);
  assert.equal(new Set(BUILDINGS.map(b => b.id)).size, BUILDINGS.length);
  assert.equal(BUILDING_APPROACHES.length, BUILDINGS.length);
  assert.ok(ROAD_SEGMENTS.every(r => r.width >= 10), 'Main streets need room for wide friends');
  assert.equal(SQUARE.w, 64); assert.equal(SQUARE.d, 56);
  for (const b of BUILDINGS) {
    const o = OBSTACLES.find(obstacle => obstacle.id === b.id);
    if (b.bank === 'west') assert.ok(o.x >= WORLD.minX + 2 && o.x + o.w <= 214 && o.z >= 78 && o.z + o.d <= 350, `${b.id} leaves the west town bounds`);
    else assert.ok(o.x >= 270 && o.x + o.w < 610 && o.z >= 78, `${b.id} enters the river or reserved activity area`);
    const overlapsSquare = o.x < SQUARE.x + SQUARE.w / 2 && o.x + o.w > SQUARE.x - SQUARE.w / 2 &&
      o.z < SQUARE.z + SQUARE.d / 2 && o.z + o.d > SQUARE.z - SQUARE.d / 2;
    assert.equal(overlapsSquare, false, `${b.id} intrudes into the square`);
  }
  assert.equal(POND.rx, 17); assert.equal(POND.rz, 12);
  assert.ok(ROAD_SEGMENTS.every(r => Math.min(r.z1, r.z2) >= 78), 'Town roads must stay south of the mountains');
});

test('twenty Numberblob homes connect their doorways to existing streets without crossing other scenery', () => {
  assert.equal(NUMBERBLOB_HOMES.length, 20);
  assert.equal(new Set(NUMBERBLOB_HOMES.map(home => home.id)).size, 20);
  assert.equal(NUMBERBLOB_HOMES.filter(home => Number(home.id.slice(6)) > 80).length, 10);
  const profiles = BUILDINGS.filter(b => b.kind === 'house').map(({ w, d, h, roofHeight, doorWidth, doorHeight }) =>
    JSON.stringify({ w, d, h, roofHeight, doorWidth, doorHeight }));
  assert.equal(new Set(profiles).size, 1, 'all ninety cottages retain the same generous scale');
  for (const home of NUMBERBLOB_HOMES) {
    const building = BUILDINGS.find(b => b.id === home.id);
    assert.ok(building.numberblobHome);
    assert.ok(ROAD_SEGMENTS.some(road => Math.abs(road.z1 - road.z2) < 1e-9
      && Math.abs(home.approach.z - road.z1) < 1e-9
      && home.approach.x >= Math.min(road.x1, road.x2) && home.approach.x <= Math.max(road.x1, road.x2))
      || (Math.abs(home.approach.x - SQUARE.x) <= SQUARE.w / 2 && Math.abs(home.approach.z - SQUARE.z) <= SQUARE.d / 2),
    `${home.id} approach must join the street or the paved square`);
    assert.equal(collides(home.doorstep.x, home.doorstep.z, OBSTACLES, WORLD, .55), false);
    assert.ok(collides(home.inside.x, home.inside.z, OBSTACLES, WORLD, .55), 'the home stays solid to ordinary character navigation');
    const passageObstacles = OBSTACLES.filter(o => o.id !== home.id);
    for (let step = 0; step <= 60; step++) {
      const t = step / 60, x = home.approach.x + (home.inside.x - home.approach.x) * t;
      const z = home.approach.z + (home.inside.z - home.approach.z) * t;
      assert.equal(collides(x, z, passageObstacles, WORLD, .55), false, `${home.id} entrance meets other scenery`);
    }
  }
});

test('Numberblob doorways are actual open geometry with a low floor and visible side walls', () => {
  const town = createTown(); town.root.updateWorldMatrix(true, true);
  const walls = town.root.children.filter(mesh => mesh.isInstancedMesh
    && ['BoxGeometry', 'ExtrudeGeometry'].includes(mesh.geometry.type));
  const ray = new Raycaster();
  for (const home of NUMBERBLOB_HOMES) {
    const building = BUILDINGS.find(b => b.id === home.id);
    const inward = home.facing === 'north' ? 1 : -1;
    const distance = Math.abs(home.inside.z - home.doorstep.z);
    for (const offset of [-.55, 0, .55]) for (const height of [.12, .6, 1.1]) {
      ray.set(new Vector3(home.doorstep.x + offset, height, home.doorstep.z), new Vector3(0, 0, inward));
      ray.near = 0; ray.far = distance;
      assert.equal(ray.intersectObjects(walls, false).length, 0, `${home.id} resident corridor is visibly blocked at ${offset},${height}`);
    }
    for (const side of [-1, 1]) {
      ray.set(new Vector3(building.x + side * 3.2, .8, home.doorstep.z), new Vector3(0, 0, inward));
      ray.near = 0; ray.far = distance;
      assert.ok(ray.intersectObjects(walls, false).length > 0, `${home.id} must retain a solid wall beside the opening`);
    }
  }
});

test('the centerpiece is a real 27-cubie statue with six tiled faces and a solid pedestal', () => {
  const town = createTown(); town.update(10);
  assert.deepEqual([town.statue.position.x, town.statue.position.z], [SQUARE.x, SQUARE.z]);
  const core = town.statue.getObjectByName('27 black cubies');
  assert.ok(core?.isInstancedMesh); assert.equal(core.count, 27);
  const faces = core.parent.children.filter(part => part !== core);
  assert.equal(faces.length, 6);
  assert.ok(faces.every(face => face.isInstancedMesh && face.count === 9));
  assert.equal(new Set(faces.map(face => face.material.color.getHex())).size, 6);
  assert.ok(blocked(STATUE.x, STATUE.z), 'The pedestal must stop characters walking through the statue');
});

function statueVertices(statue) {
  const vertices = [], instance = new Matrix4(), worldMatrix = new Matrix4();
  statue.updateWorldMatrix(true, true);
  statue.traverse(mesh => {
    if (!mesh.isInstancedMesh) return;
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, instance); worldMatrix.multiplyMatrices(mesh.matrixWorld, instance);
      // Every statue instance is an actual box. These eight transformed
      // corners determine its lowest point, including the raised face tiles.
      for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) {
        vertices.push({ part: mesh.name, point: new Vector3(x, y, z).applyMatrix4(worldMatrix) });
      }
    }
  });
  return vertices;
}

test('the entire rigid statue balances on exactly one fixed vertex without clipping the pedestal', () => {
  const town = createTown(), instance = new Matrix4(), pedestalTops = [];
  for (const mesh of town.root.children) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') continue;
    for (let index = 0; index < mesh.count; index++) {
      mesh.getMatrixAt(index, instance);
      const center = new Vector3().setFromMatrixPosition(instance), scale = new Vector3().setFromMatrixScale(instance);
      if (center.x === STATUE.x && center.z === STATUE.z && center.y < 2 && scale.x >= 10 && scale.z >= 10) pedestalTops.push(center.y + scale.y / 2);
    }
  }
  assert.equal(pedestalTops.length, 3, 'the existing three-level pedestal stays in place');
  const pedestalTop = Math.max(...pedestalTops), contact = new Vector3(STATUE.x, pedestalTop, STATUE.z);
  assert.ok(Math.abs(pedestalTop - STATUE.baseHeight) < 1e-5, 'the contact height must match the rendered pedestal');
  for (const time of [0, .25, 1, 3.6, 7.2, 19.37, 1000]) {
    town.update(time);
    const vertices = statueVertices(town.statue), touching = vertices.filter(({ point }) => Math.abs(point.y - pedestalTop) < 1e-5);
    assert.equal(vertices.length, (27 + 54) * 8);
    assert.equal(touching.length, 1, 'contact must be a vertex, not an edge or face');
    assert.equal(touching[0].part, '27 black cubies', 'the black cube corner carries the statue');
    assert.ok(touching[0].point.distanceTo(contact) < 1e-5, 'the corner must remain centered on the pedestal');
    for (const { point } of vertices) {
      assert.ok(point.y >= pedestalTop - 1e-5, 'no cubie or colored tile may pierce the pedestal');
      assert.ok(Math.hypot(point.x - STATUE.x, point.z - STATUE.z) < STATUE.pedestalWidth / 2, 'the sculpture stays inside the pedestal collision footprint');
    }
  }
});

test('elapsed-time animation rotates every cubie and face tile about world vertical at exactly fifty degrees per second', () => {
  const town = createTown(), vertical = new Vector3(0, 1, 0), pivot = new Vector3(STATUE.x, STATUE.baseHeight, STATUE.z);
  town.update(0);
  const initial = statueVertices(town.statue).map(({ point }) => point);
  for (const time of [1 / 60, 1, 3.6, 7.2, 123.45]) {
    town.update(time);
    const actual = statueVertices(town.statue);
    for (let index = 0; index < actual.length; index++) {
      const expected = initial[index].clone().sub(pivot).applyAxisAngle(vertical, time * 50 * Math.PI / 180).add(pivot);
      assert.ok(expected.distanceTo(actual[index].point) < 1e-8, 'spin must use world Y and preserve the rigid cube');
      assert.ok(Math.abs(initial[index].y - actual[index].point.y) < 1e-8, 'spinning cannot rock the corner off the base');
    }
  }
  // Elapsed time, rather than accumulated frame deltas, makes pausing and
  // different frame rates deterministic and prevents drift after a full turn.
  town.update(0);
  assert.deepEqual(statueVertices(town.statue).map(({ point }) => point.toArray()), initial.map(point => point.toArray()));
});

test('bridge approach paving stops at each bridge edge and broad exits allow a turn onto both promenades', () => {
  for (const b of BRIDGES) {
    for (const [bank, edge] of [['west', b.x - b.span / 2], ['east', b.x + b.span / 2]]) {
      const approach = ROAD_SEGMENTS.find(r => r.id === `${b.id}-${bank}-approach`);
      assert.ok(approach); assert.equal(approach.x2, edge); assert.equal(approach.z2, b.z);
    }
    const eastExit = Math.max(266, b.x + b.span / 2 + radius + .2);
    const westExit = Math.min(218, b.x - b.span / 2 - radius - .2);
    for (const points of [
      [[b.x - 31, b.z], [eastExit, b.z], [eastExit, b.z + 9], [266, b.z + 9]],
      [[b.x, b.z], [westExit, b.z], [westExit, b.z + 9], [218, b.z + 9]],
    ]) for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1], [bx, bz] = points[i];
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / .1);
      for (let step = 0; step <= steps; step++) {
        const x = ax + (bx - ax) * step / steps, z = az + (bz - az) * step / steps;
        assert.equal(blocked(x, z), false, `${b.id} exit is blocked near ${x},${z}`);
      }
    }
  }
});
