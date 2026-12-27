import * as THREE from './vendor/three.module.js';

// In these three arrangements the hands and feet are part of the 80 cubes.
// Coordinates are measured in the body grid, from the bottom left corner.
const BLOCK_LIMBS = {
  robot: {
    head: [5, 13.5], scale: 1, badge: [5, 9.45, .82],
    hands: [[0, 4, -1], [9, 4, 1]], soles: [[3, 2], [7, 2]],
  },
  dinosaur: {
    head: [12, 14.45], scale: .74, badge: [12, 8.9, .54],
    hands: [[15, 5, 1], [15, 7, 1]], soles: [[9.5, 1], [13.5, 1]],
  },
  spider: {
    head: [6, 12.5], scale: .96, badge: [6, 9.67, 1.03],
    hands: [[3, 16, 1], [8, 16, -1], [0, 13, -1], [11, 13, 1], [1, 4, -1], [10, 4, 1]],
    soles: [[3.5, 1], [8.5, 1]],
  },
};

export function eightyFace(feet) {
  return { x: 0, eyeY: feet + 8.54, mouthY: feet + 7.57, gap: .57, size: .44, mouth: 1.44, maskWidth: 1.76 };
}

export function eightyHead(data, source, feet) {
  const design = BLOCK_LIMBS[data.formId];
  if (!design) return null;
  const { head: [cx, cy], scale } = design;
  const patch = { x: cx - 1, y: Math.floor(cy) - 1, z: 0, width: 2, height: 2 };
  return {
    source, scale, x: cx - data.width / 2, y: feet + cy - source.eyeY * scale,
    z: .515 - .5 * scale, cell: { x: cx, y: patch.y, z: 0 }, patch,
  };
}

const PLUM = '#64214c';
const MASK = '#97376c';
const ROSE = '#ef73ae';
const LIGHT = '#ffb3d2';

function wingedMask(parent, f, { ball, polygon, tube }) {
  for (const side of [-1, 1]) {
    const x = side * f.gap, y = f.eyeY;
    // Three pointed wings fan out behind each raised, bevelled eye rim.
    const wing = [[.16,.51],[1.02,.68],[.72,.28],[1.15,.17],[.75,-.12],[1.03,-.48],[.24,-.54]];
    for (const [scale, color, z] of [[1, PLUM, .51], [.89, MASK, .548]]) {
      polygon(parent, wing.map(([u,v]) => [u * side * scale, v * scale]), .038, color, x, y, z, 'plum mask wing');
    }
    ball(parent, x, y, .542, .62, .66, .044, PLUM, 'superhero mask');
    ball(parent, x, y, .566, .565, .605, .06, MASK, 'mask rim');
    ball(parent, x, y, .584, f.size, f.size * 1.08, .053, '#fffef8', 'mask lens');
    tube(parent, [[x - .42,y + .35,.60],[x - .28,y + .47,.61],[x - .1,y + .54,.60]], .023, ROSE);
  }
}

const octagon = radius => Array.from({ length: 8 }, (_, i) => {
  const angle = (i + .5) * Math.PI / 4;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
});

function shield(root, x, y, z, radius, { polygon, tube }) {
  const shield = new THREE.Group();
  shield.name = 'Eighty octagonal chest badge';
  shield.position.set(x, y, z);
  shield.scale.setScalar(radius);
  root.add(shield);
  polygon(shield, octagon(1.08), .08, PLUM, 0, 0, 0, 'octagonal frame');
  polygon(shield, octagon(.95), .05, ROSE, 0, 0, .08, 'rose enamel');
  tube(shield, [[-.78,.39,.135],[-.35,.79,.135],[.33,.79,.135]], .022, LIGHT);
  for (const [x, y, rx, ry] of [[-.326,.195,.185,.185], [-.326,-.185,.208,.197], [.318,0,.214,.39]]) {
    const path = Array.from({ length: 20 }, (_, i) => {
      const a = i * Math.PI / 10;
      return [x + rx * Math.cos(a), y + ry * Math.sin(a), .146];
    });
    tube(shield, path, .072, PLUM, true, x < 0 ? 'badge eight' : 'badge zero');
  }
  return shield;
}

function placeShield(root, data, face, feet, parts) {
  const design = BLOCK_LIMBS[data.formId];
  if (design || !data.transformed) {
    const [cx, cy, radius] = design?.badge ?? [4, 4.5, 1.04];
    shield(root, cx - data.width / 2, feet + cy, .515, radius, parts);
    return;
  }
  // Reserve the entire mask and mouth area. A compact badge stays on a
  // single exposed cube even when the torso becomes a row, arch or spiral.
  const half = data.width / 2;
  const exposed = parts.frontCells(data);
  const candidates = exposed.map(cell => {
    const x = cell.x + .5 - half, y = cell.y + .5 + feet;
    const rank = Math.abs(x - face.x) + Math.abs(y - (face.mouthY - 1.4)) + (data.depth - 1 - cell.z) * .25;
    return { x, y, z: cell.z, rank };
  }).sort((a, b) => a.rank - b.rank);
  const free = c => Math.abs(c.x - face.x) > .5 + 4 * face.size ||
    c.y < face.mouthY - face.mouth * .48 - .5 || c.y > face.eyeY + face.size * 1.8 + .5;
  const pos = candidates.find(free);
  if (pos) {
    shield(root, pos.x, pos.y, pos.z - (data.depth - 1) / 2 + .515, .456, parts);
  } else {
    // The 2 × 2 end of the 20-deep prism is filled entirely by the face.
    const sides = data.cells.filter(c => c.x === data.width - 1);
    const cell = sides[Math.floor(sides.length / 2)];
    const side = shield(root, half + .015, feet + cell.y + .5, cell.z - (data.depth - 1) / 2, .456, parts);
    side.rotation.y = Math.PI / 2;
  }
}

// A pleated cloth surface pinned to the shoulders. Only the hem streams out
// when walking. The lining and narrow stitched edge are visible from below.
const cloth = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, vertexColors: true, roughness: .72 });
function cape(root, data, feet) {
  const spider = data.formId === 'spider';
  const solid = data.width * data.height * data.depth === data.number;
  if (!spider && (!solid || data.height < 3 || data.width < 2)) return null;
  const w = spider ? 10 : Math.min(10, data.width);
  const shoulder = spider ? 9.7 : data.height * .76;
  const length = spider ? 7.6 : Math.min(12, shoulder * .88);
  const cols = 32, rows = 14;
  const geometry = new THREE.PlaneGeometry(1, 1, cols, rows);
  const position = geometry.getAttribute('position').setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  const silk = new THREE.Color('#7e174d'), hem = new THREE.Color('#d84685');
  for (let i = 0; i < position.count; i++) {
    const edge = i % (cols + 1) === 0 || i % (cols + 1) === cols || i >= rows * (cols + 1);
    (edge ? hem : silk).toArray(colors.array, i * 3);
  }
  geometry.setAttribute('color', colors);
  const cape = new THREE.Mesh(geometry, cloth);
  cape.name = 'Eighty flowing cape';
  cape.castShadow = cape.receiveShadow = true;
  cape.position.set(0, feet + shoulder, -data.depth / 2 - .024);
  root.add(cape);
  let lift = 0;
  return (time, moving, dt) => {
    lift += ((moving ? 1 : 0) - lift) * (1 - Math.exp(-5 * dt));
    for (let row = 0; row <= rows; row++) {
      const t = row / rows;
      const half = w * (spider ? .09 + .425 * Math.pow(t, .65) : .46 + .16 * t);
      const wind = Math.sin(2.7 * time - t * 4.5);
      for (let col = 0; col <= cols; col++) {
        const u = col * 2 / cols - 1;
        const pleat = Math.cos(u * 4 * Math.PI + t * wind * .5);
        const x = u * half + wind * t * .035 * w;
        const y = -t * length * (1 - t * (.105 * lift + .021 * pleat + .02 * u * u));
        const z = -t * length * (.21 + .32 * lift + .046 * pleat + .043 * wind + .056 * u * u);
        position.setXYZ(row * (cols + 1) + col, x, y, z);
      }
    }
    position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  };
}

function cubeLimbs(root, data, design, feet, { box }) {
  // Do not add a second set of arms on top of the block silhouettes.
  for (const [x, y, side] of design.hands) {
    root.userData.armAttachments.push({ side, x: x + (side > 0 ? 1 : 0) - data.width / 2,
      y: y + feet + .5, z: 0, cell: { x, y, z: 0 }, blockLimb: true });
  }
  return design.soles.map(([cx, width], index) => {
    const x = cx - data.width / 2;
    root.userData.footAttachments.push({ side: index ? 1 : -1, x, y: feet, z: 0,
      cell: { x: Math.floor(cx), y: 0, z: 0 }, blockLimb: true });
    const boot = new THREE.Group();
    boot.position.set(x, feet, 0);
    root.add(boot);
    box(boot, 0, -feet / 2, 0, width - .04, feet, .95, MASK, 'block boot');
    box(boot, 0, .055 - feet, 0, width, .11, .99, PLUM, 'block boot sole');
    return boot;
  });
}

function tentacles(root, data, face, feet, { armAttachment, ball, tube }) {
  const arms = [];
  const scale = Math.min(1, data.height / 5, data.width * .6);
  const level = data.transformed ? Math.max(.48, data.height / 3) : 4.35;
  const spacing = data.transformed ? Math.min(1.45, data.height * .16) : 2;
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const anchor = armAttachment(data, side, feet + level + (1 - i) * spacing, face);
    root.userData.armAttachments.push({ side, ...anchor });
    const pivot = new THREE.Group();
    pivot.userData.armAttachment = true;
    pivot.position.set(anchor.x, anchor.y, anchor.z);
    pivot.scale.setScalar(Math.min(scale, (anchor.y - .13) / 1.39));
    root.add(pivot);
    const reach = i === 0 ? .67 : i === 1 ? -.17 : -.43;
    const arm = tube(pivot, [[0,0,0],[side * .49,-.3,.13],[side * .98,-.31,.32],[side * 1.23,reach,.57]],
      .164, PLUM, false, 'tentacle');
    ball(pivot, side * 1.23, reach, .57, .17, .17, .17, PLUM, 'hand');
    if (side === 1 && i === 0) {
      const curve = arm.geometry.parameters.path;
      tube(pivot, [.65,.72,.79].map(t => curve.getPoint(t).toArray()), .2, ROSE, false, 'hero wristband');
    }
    arms.push({ pivot, side, phase: i * 1.25 });
  }
  return arms;
}

function boots(root, data, feet, { frontCells, ball, tube }) {
  const bottom = frontCells(data).filter(cell => cell.y === 0).sort((a,b) => a.x - b.x);
  return [-1, 1].map(side => {
    const desired = data.width / 2 + side * Math.min(1.24, data.width * .24);
    const mid = Math.floor(bottom.length / 2);
    const support = !mid ? bottom : side < 0 ? bottom.slice(0, mid) : bottom.slice(mid);
    const cell = support.reduce((a,b) => Math.abs(a.x + .5 - desired) < Math.abs(b.x + .5 - desired) ? a : b);
    const x = cell.x + .5 - data.width / 2 + (!mid ? side * .258 : 0);
    const z = cell.z - (data.depth - 1) / 2;
    root.userData.footAttachments.push({ side, x, y: feet, z, cell: { x: cell.x, y: 0, z: cell.z } });
    const pivot = new THREE.Group();
    pivot.position.set(x, feet, z);
    if (!mid) pivot.scale.x = .6;
    tube(pivot, [[0,.02,0],[0,-.115,.015],[side * .14,-.19,.07]], .125, PLUM);
    ball(pivot, side * .15, -.206, .14, .392, .144, .36, PLUM, 'walking shoe');
    root.add(pivot);
    return pivot;
  });
}

export function dressEighty(root, faceRoot, data, placement, face, feet, parts) {
  wingedMask(faceRoot, placement.source, parts);
  placeShield(root, data, face, feet, parts);
  const wave = cape(root, data, feet);
  const design = BLOCK_LIMBS[data.formId];
  const arms = design ? [] : tentacles(root, data, face, feet, parts);
  const shoes = design ? cubeLimbs(root, data, design, feet, parts) : boots(root, data, feet, parts);
  const animate = (time, moving, dt) => {
    wave?.(time, moving, dt);
    const stride = moving ? Math.sin(time * 10) : 0;
    shoes.forEach((shoe, index) => {
      const step = index ? stride : -stride;
      if (design) {
        shoe.position.z = step * .16;
        shoe.scale.y = 1 - Math.max(0, step) * .36;
      } else {
        shoe.rotation.x = step * .35;
        shoe.position.y = feet + Math.max(0, step) * .1;
      }
    });
    for (const { pivot, side, phase } of arms) {
      pivot.rotation.x = -.37 * stride * side + .09 * Math.cos(time * 2.2 + phase);
      pivot.rotation.z = side * (.14 * Math.sin(time * 2.4 + phase + side) + .13 * stride);
    }
  };
  animate(0, false, 0);
  return animate;
}
