import { CABLE_OBSTACLES } from './cable-route.js';
/** Rendering and walking share the immutable geographic plan. */
import { WORLD, HILL, DECK, HILL_TRAIL, RIVER, BRIDGES, COAST, WATER_PLAY, MOUNTAINS, riverX, riverWidth } from './geography.js';
import { mountainWalkHeight, isOnMountainRoute, SUMMIT_OBSTACLES } from './mountain-route.js';
export { HILL, DECK, HILL_TRAIL, RIVER, BRIDGES, COAST, WATER_PLAY, MOUNTAINS, riverX, riverWidth } from './geography.js';

const smoothstep = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
export function hillHeight(x, z) {
  const radius = Math.hypot(x - HILL.x, z - HILL.z);
  if (radius >= HILL.radius) return 0;
  if (radius <= HILL.plateau) return HILL.height;
  return HILL.height * (1 - smoothstep((radius - HILL.plateau) / (HILL.radius - HILL.plateau)));
}
export function bridgeHeight(bridge, x) {
  const distanceToEnd = bridge.span / 2 - Math.abs(x - bridge.x);
  return bridge.height * smoothstep(distanceToEnd / 6);
}
/** The beach rolls gently into a broad, deep sandy floor. */
export function waterPlayHeight(x, z) {
  if(x<WATER_PLAY.xMin||x>WATER_PLAY.xMax)return 0;
  return -WATER_PLAY.maxDepth * smoothstep((z - WATER_PLAY.shoreZ) / WATER_PLAY.depthRamp);
}
export function groundHeight(x, z) {
  const mountain = mountainWalkHeight(x, z);
  if (mountain !== null) return mountain;
  let height = hillHeight(x, z);
  if (Math.abs(x - DECK.x) <= DECK.width / 2 && Math.abs(z - DECK.z) <= DECK.depth / 2) height = DECK.height;
  for (const bridge of BRIDGES) {
    if (Math.abs(z - bridge.z) <= bridge.width / 2 && Math.abs(x - bridge.x) < bridge.span / 2) height = Math.max(height, bridgeHeight(bridge, x));
  }
  return height + waterPlayHeight(x, z);
}

export const HILL_LANDMARK = Object.freeze({ id: 'hill', name: 'Hill trail', description: 'Follow the winding path up to the seaside lookout.', x: HILL.x, z: HILL.z - 7, radius: 37, arrival: Object.freeze({ x: HILL_TRAIL[0][0], z: HILL_TRAIL[0][1] }) });
export const LOOKOUT_LANDMARK = Object.freeze({ id: 'lookout', name: 'Scenic deck', description: 'Look south over the sandy beach and the open sea.', x: DECK.x, z: DECK.z, radius: 8, arrival: Object.freeze({ x: DECK.x, z: DECK.z - 1 }) });
export const BRIDGE_LANDMARKS = Object.freeze(BRIDGES.map((bridge, index) => Object.freeze({
  id: index === 1 ? 'river' : bridge.id, name: bridge.name,
  description: ['Cross the river below the mountain gorge.', 'Watch the river flow through town from the market crossing.', 'Take the southern crossing on your way to the coast.'][index],
  x: bridge.x, z: bridge.z, radius: 34,
  arrival: Object.freeze({ x: bridge.x - bridge.span / 2 - 7, z: bridge.z }),
})));
export const RIVER_LANDMARK = BRIDGE_LANDMARKS[1];
export const BEACH_LANDMARK = Object.freeze({ id: 'beach', name: 'Seaside beach', description: 'Walk along the sand and watch the rolling waves.', x: 160, z: 385, radius: 36, arrival: Object.freeze({ x: 160, z: 385 }) });
export const WATER_PLAY_LANDMARK = Object.freeze({ id: 'water-play', name: 'Water play', description: 'Follow the sandy beach into the turquoise bay and play with the floating beach ball.', x: 160, z: 410, radius: 31, arrival: Object.freeze({ x: 160, z: 403 }) });
export const UNDERWATER_LANDMARK = Object.freeze({ id: 'seabed', name: 'Underwater garden', description: 'Explore the deep sandy floor beneath the clear blue bay.', x: 125, z: 535, radius: 110, arrival: Object.freeze({ x: 125, z: 535 }) });
export const MOUNTAIN_LANDMARK = Object.freeze({ id: 'mountains', name: 'Mountain view', description: 'Look up at the rugged peaks and the river gorge.', x: 130, z: 79, radius: 34, arrival: Object.freeze({ x: 130, z: 79 }) });
export const HILL_TREES = Object.freeze([.12, .75, 1.24, 1.98, 2.65, 3.35, 5.06, 5.5].map((angle, index) => Object.freeze({ x: HILL.x + Math.cos(angle) * (30 + index % 3), z: HILL.z + Math.sin(angle) * (30 + index % 3), height: 4.5 + index % 3 * .6, radius: 1.8 })));
export const BEACH_UMBRELLAS = Object.freeze([[54, 384], [104, 386], [189, 384], [294, 385], [350, 384], [405, 386]].map(([x, z], index) => Object.freeze({ x, z, index, radius: 2.9 })));
export const WATER_PLAY_BUOYS = Object.freeze([
  ...[WATER_PLAY.xMin, WATER_PLAY.xMax].flatMap(x => Array.from({ length: 10 }, (_, index) => ({ x, z: WATER_PLAY.shoreZ + (index + .5) * (WATER_PLAY.deepZ - WATER_PLAY.shoreZ) / 10 }))),
  ...Array.from({ length: 9 }, (_, index) => ({ x: WATER_PLAY.xMin + (WATER_PLAY.xMax - WATER_PLAY.xMin) * index / 8, z: WATER_PLAY.deepZ })),
].map((point, index) => Object.freeze({ ...point, radius: .6, index })));

const water = [];
for (let z = Math.floor(RIVER.startZ); z < RIVER.endZ; z++) {
  if (BRIDGES.some(bridge => z >= bridge.z - bridge.width / 2 && z < bridge.z + bridge.width / 2)) continue;
  // End-point envelopes cover the flowing, widening channel without tiny gaps.
  const left = Math.min(riverX(z) - riverWidth(z) / 2, riverX(z + 1) - riverWidth(z + 1) / 2);
  const right = Math.max(riverX(z) + riverWidth(z) / 2, riverX(z + 1) + riverWidth(z + 1) / 2);
  water.push({ id: `river-${z}`, kind: 'water', x: left, z, w: right - left, d: 1 });
}
const west = DECK.x - DECK.width / 2, east = DECK.x + DECK.width / 2;
const north = DECK.z - DECK.depth / 2, south = DECK.z + DECK.depth / 2;
export const HILL_DECK_RAILS = Object.freeze([
  { id: 'deck-west', x1: west, z1: north, x2: west, z2: south },
  { id: 'deck-east', x1: east, z1: north, x2: east, z2: south },
  { id: 'deck-south', x1: west, z1: south, x2: east, z2: south },
  { id: 'deck-north-west', x1: west, z1: north, x2: DECK.x-DECK.entranceWidth/2, z2: north },
  { id: 'deck-north-east', x1: DECK.x+DECK.entranceWidth/2, z1: north, x2: east, z2: north },
].map(Object.freeze));
export const HILL_TELESCOPE = Object.freeze({ x: DECK.x+8.5, z: DECK.z+6.6, radius: .7 });
export const TERRAIN_OBSTACLES = Object.freeze([
  ...water,
  { id: 'mountain-range', kind: 'mountain', x: (WORLD.minX??0)-100, z: RIVER.startZ - 40, w: WORLD.width-(WORLD.minX??0)+200, d: MOUNTAINS.maxZ - RIVER.startZ + 40,
    blocks: (x, z, radius) => z - radius < MOUNTAINS.maxZ && !isOnMountainRoute(x, z, radius) },
  ...SUMMIT_OBSTACLES, ...CABLE_OBSTACLES,
  // The beach opens into the bay. Ordinary rectangle collisions keep the
  // whole footprint inside its sides and the offshore swimming boundary.
  { id: 'open-sea-west', kind: 'sea', x: WORLD.minX - 1, z: COAST.seaStart, w: WATER_PLAY.xMin - WORLD.minX + 1, d: WATER_PLAY.deepZ - COAST.seaStart },
  { id: 'open-sea-east', kind: 'sea', x: WATER_PLAY.xMax, z: COAST.seaStart, w: WORLD.width + 500 - WATER_PLAY.xMax, d: WATER_PLAY.deepZ - COAST.seaStart },
  { id: 'open-sea', kind: 'sea', x: WORLD.minX - 1, z: WATER_PLAY.deepZ, w: WORLD.width - WORLD.minX + 2, d: COAST.seaEnd - WATER_PLAY.deepZ + 100 },
  ...HILL_DECK_RAILS.map(rail => ({ id: rail.id, kind: 'rail', x: Math.min(rail.x1,rail.x2)-.1, z: Math.min(rail.z1,rail.z2)-.1, w: Math.abs(rail.x2-rail.x1)+.2, d: Math.abs(rail.z2-rail.z1)+.2 })),
  { id: 'deck-telescope', kind: 'furniture', ...HILL_TELESCOPE },
  ...BRIDGES.flatMap(bridge => [-1, 1].map(side => ({ id: `${bridge.id}-${side < 0 ? 'north' : 'south'}-rail`, kind: 'rail', x: bridge.x - (bridge.span - 14) / 2 - .1, z: bridge.z + side * (bridge.width / 2 + .2) - .1, w: bridge.span - 14 + .2, d: .2 }))),
  ...HILL_TREES.map((tree, index) => ({ ...tree, id: `hill-tree-${index}`, kind: 'tree' })),
  ...BEACH_UMBRELLAS.map(umbrella => ({ ...umbrella, id: `beach-umbrella-${umbrella.index}`, kind: 'umbrella' })),
  ...WATER_PLAY_BUOYS.map(buoy => ({ ...buoy, id: `water-play-buoy-${buoy.index}`, kind: 'buoy' })),
].map(obstacle => Object.freeze(obstacle)));
