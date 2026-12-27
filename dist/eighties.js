import * as THREE from './vendor/three.module.js';

// Portrait offsets are in body cubes, before adapting the face to a smaller
// occupied patch. Include the crown and the mask wings in the fitted area.
export const EIGHTIES_PORTRAITS = {
  81: { eyes:5.52, smile:3.83, gap:.54, size:.30, mouth:.95, arm:3.53, lip:'#3a476f', brow:'#333c62' },
  82: { eyes:1.78, smile:1.02, gap:.47, size:.34, mouth:.82, arm:1.22, lip:'#af4b36', brow:'#7c452c' },
  83: { eyes:1.89, smile:1.18, gap:.56, size:.39, mouth:.89, arm:1.17, lip:'#852c50', brow:'#8d4c31', maskWidth:1.88, above:1.92 },
  84: { eyes:5.82, smile:4.88, gap:.50, size:.32, mouth:1.22, arm:2.27, lip:'#ffb6cb', brow:'#206139', above:1.04 },
  85: { eyes:1.61, smile:1.03, gap:.44, size:.32, mouth:.91, arm:1.13, lip:'#195881', brow:'#26476a' },
  86: { eyes:1.61, smile:.96, gap:.47, size:.32, mouth:.85, arm:1.25, lip:'#8e3265', brow:'#aa293f' },
  87: { eyes:1.72, smile:1.02, gap:.52, size:.39, mouth:.88, arm:6.59, lip:'#511945', brow:'#291456', maskWidth:1.59, above:1.83 },
  88: { eyes:1.90, smile:.93, gap:.48, size:.35, mouth:1.13, arm:1.05, lip:'#592646', brow:'#653256', maskWidth:1.95, above:1.06 },
  89: { eyes:1.64, smile:.90, gap:.54, size:.37, mouth:.92, arm:1.21, lip:'#602e50', brow:'#4a425e', maskWidth:1.77, above:.99 },
  90: { eyes:8.03, smile:7.13, gap:.60, size:.34, mouth:1.21, arm:5.38, lip:'#3e5264', brow:'#42536b', above:1.04 },
};

const BLUE = '#166199', RED = '#b23149';

// Preferred face centres in the picture plans. The model still has to
// find a patch of solid cubes there before attaching the eyes and mouth.
export const PICTURE_CENTRES = {
  star:[6.5,6.2], 'bow-tie':[6,5.2], crown:[6.5,3.7], clover:[5,6.8],
  whale:[10.5,4.6], gamepad:[7,5.5], palette:[6.5,4.4], octopus:[7.5,6.5],
  snowflake:[7.5,7.5], lighthouse:[5.5,10.5],
};

// One draw call for the darker borders around complete groups of ten.
// Trace only boundaries between groups, keeping all the finer cube seams.
export function tenBorders(body, data, feet, cube, material) {
  const columns = data.width === 1 && data.depth === 1;
  const portrait = !data.transformed && (data.number === 81 || data.number === 84);
  if (!columns && !portrait) return;
  const bands = new Map(data.cells.map(c => [c.x + c.y * data.width, columns ? Math.floor(c.y/10) : c.ten]));
  const bars = [];
  const width = portrait ? .108 : .065;
  for (const { x, y } of data.cells) {
    const key = x + y * data.width, ten = bands.get(key);
    const left = x - data.width / 2, base = y + feet;
    if (portrait && (!x || ten !== bands.get(key - 1))) bars.push([left, base + .5, width, 1+width]);
    if (portrait && x + 1 === data.width) bars.push([left + 1, base + .5, width, 1+width]);
    if ((!y && portrait) || (y && ten !== bands.get(key-data.width))) bars.push([left + .5, base, 1+width, width]);
    if (portrait && y + 1 === data.height) bars.push([left + .5, base + 1, 1+width, width]);
  }
  const edge = data.number >= 100 ? '#921932' : data.number >= 90 ? '#424f63' : '#af145d';
  const border = new THREE.InstancedMesh(cube, material(edge), bars.length * 2);
  border.name = 'ten group borders';
  const matrix = new THREE.Matrix4();
  let index = 0;
  for (const [x, y, w, h] of bars) for (const z of [-.519, .519]) {
    matrix.makeScale(w, h, .026).setPosition(x, y, z);
    border.setMatrixAt(index++, matrix);
  }
  body.add(border);
}

function crown(parent, number, f, { polygon, ball, tube }) {
  const jester = number === 87;
  const x = f.x, y = f.eyeY, shade = jester ? '#321665' : '#ce345b';
  for (const side of [-1,0,1]) {
    const px = side * (jester ? 1.36 : 1.22), py = side === 0 ? 1.66 : 1.37;
    const base = side * .77, half = side ? .47 : .54;
    const points = [[base-half,.35],[base-half*.74,.77],[px-.15,py-.19],[px,py],
      [px+.15,py-.19],[base+half*.74,.77],[base+half,.35]];
    polygon(parent, points, .067, side ? shade : jester ? '#5c2f99' : '#f35672', x,y,.512, jester ? 'jester point' : 'crown point');
    tube(parent, [[x+base-half,y+.38,.58],[x+base-half*.74,y+.77,.58],[x+px,y+py,.58],
      [x+base+half*.74,y+.77,.58],[x+base+half,y+.38,.58]], .026, jester?'#251545':'#932237');
    ball(parent,x+px,y+py,.593,.128,.128,.115,jester?'#e93743':'#ffbb29',jester?'jester bell':'crown jewel');
    ball(parent,x+px-.035,y+py+.04,.69,.043,.043,.02,'#fff6c1','jewel glint');
  }
}

export function eightiesGlasses(parent, n, f, parts) {
  const { polygon, box, roundedPackBox, rectangleRing, cylinder, ring, ball } = parts;
  if (n === 83 || n === 87) crown(parent, n, f, parts);
  const y = f.eyeY;
  for (const side of [-1,1]) {
    const x = f.x + side * f.gap;
    const color = n === 86 ? (side < 0 ? BLUE : RED) : EIGHTIES_PORTRAITS[n].brow;
    if ([83,88,89].includes(n)) {
      const size = n === 88 ? 1.15 : n === 89 ? .95 : 1;
      const spikes = [[-.37,-.51],[.34,-.52],[1.22,-.73],[.84,-.25],[1.28,-.10],[.86,.16],[1.22,.49],[.75,.43],[1.11,.82],[.41,.45],[-.37,.51]];
      for (const [scale,shade,z] of [[1,color,.505],[.85,n===83?'#d08354':n===88?'#9c5480':'#746883',.544]]) {
        polygon(parent,spikes.map(([u,v])=>[u*side*size*scale,v*size*scale]),.04,shade,x,y,z,'starburst mask');
      }
    }
    if ([81,84,88,90].includes(n)) {
      const width = n === 81 ? .62 : n === 84 ? .71 : .84;
      const height = n === 81 ? .62 : n === 84 ? .96 : n === 88 ? (side < 0 ? 1.32 : 1.09) : 1.04;
      roundedPackBox(parent,x,y,.555,width,height,.11,'#fffef8','square lens');
      rectangleRing(parent,x,y,.61,width,height,.057,color).name='square portrait frame';
      if (n === 90) box(parent,x,y-.384,.618,.75,.21,.07,'#627386','silver bifocal');
    } else {
      const r = f.size * 1.18;
      cylinder(parent,x,y,.56,r,.113,'#fffef8','round lens','z');
      ring(parent,x,y,.60,r,r,.07,color).name='round portrait frame';
      if (n === 82) {
        ball(parent,x,y-.28,.637,.407,.185,.043,'#df7024','amber half moon');
        ball(parent,x-.12,y-.26,.681,.13,.034,.013,'#ffd780','amber glint');
      }
    }
  }
}

export function eightiesBrow(group, n, x, f, emotion, side, { tube, roundedPackBox }) {
  if ([82,83,85,87,88].includes(n)) return;
  const color = n === 86 ? (side < 0 ? BLUE : RED) : EIGHTIES_PORTRAITS[n].brow;
  const y = f.eyeY + (n===84||n===89||n===90 ? .802 : .614) + (emotion==='curious' && side>0 ? .09 : 0);
  const tilt = emotion==='sad' ? side*.28 : emotion==='curious' ? .16 : -side*.09;
  if (n===90) {
    roundedPackBox(group,x,y,.57,.88,.27,.15,color,'charcoal eyebrow').rotation.z=tilt;
  } else {
    const span = n===84 ? .38 : .32;
    tube(group,[[x-span,y-tilt*span,.615],[x,y+.056,.62],[x+span,y+tilt*span,.615]],.077,color,false,'arched eyebrow');
  }
}

// Choose clear front-facing cells, even when reshaping into a 3D figure.
// The prop stays with the character rather than hovering over a hole.
function freeCells(data, layout, cells) {
  const [xClearance, yClearance] = data.number === 90 ? [1.7,2.1] : [1.38,1.6];
  return cells.filter(c => Math.abs(c.x + .5 - data.width/2 - layout.x) > xClearance ||
    Math.abs(c.y + .5 + .35 - (layout.eyeY+layout.mouthY)/2) > yClearance);
}

export function eightiesAccessories(root, data, face, top, visible, parts) {
  const { frontDecoration, roundedPackBox, tube, polygon, box, star } = parts;
  const n = data.number;
  if (n === 85) {
    const available = freeCells(data, face, visible);
    const spots = [[1,15],[3,12],[0,9],[4,8],[2,6],[3,4],[0,2]];
    const colors = ['#ffd551','#fff4dc','#ffd551','#ffcf3c','#ffd551','#4ed1f6','#fffdf8'];
    spots.forEach(([x,y],i) => {
      if (!available.length) return;
      const targetX = (x+.5)*data.width/5, targetY = (y+.5)*data.height/17;
      const distance = cell => Math.hypot(cell.x+.5-targetX,cell.y+.5-targetY);
      const best = available.reduce((a,b) => distance(a)<distance(b)?a:b);
      available.splice(available.indexOf(best),1);
      const patch = frontDecoration(root,data,best,'shooting star');
      patch.rotation.z = i%2 ? .24 : -.23;
      star(patch,.05,0,.015,.325,.16,colors[i]);
      tube(patch,[[-.39,.19,.03],[-.25,.12,.04],[-.11,.08,.05]],.035,'#fff4ca',false,'comet tail');
    });
  }
  if (n === 86) {
    const half = top.width/2;
    for (const side of [-1,1]) {
      const x = top.x+side*half/2;
      const shade = side<0?'#25164e':'#702036';
      roundedPackBox(root,x,top.y+.218,top.z,half,.49,1.08,shade,'two-tone cap');
      box(root,x,top.y+.066,top.z+.54,half,.15,.24,side<0?'#452f85':'#a03251','cap visor');
      box(root,top.x+side*half,top.y-.074,top.z,.14,.37,.76,shade,'cap side');
    }
    root.userData.headroom = .5;
    root.userData.visualHeight += .5;
  }
  if (n === 90) {
    const scale = Math.min(1,top.width/1.52);
    for (let i=-1;i<=1;i++) {
      const tuft = polygon(root,[[-.226,-.02],[.226,-.02],[.20,.55],[.32,1.06],[.02,1.06],[-.168,.64]]
        .map(([x,y])=>[x*scale,y*scale]),.54,['#bdc6cf','#edf2f4','#9ba5ae'][i+1],
        top.x+i*.48*scale,top.y,top.z-.27,'silver hair');
      tuft.rotation.z=-.06;
    }
    root.userData.headroom = 1.13*scale;
    root.userData.visualHeight += root.userData.headroom;
    const clear = freeCells(data,face,visible);
    const distance = c => Math.hypot(c.x+.5-data.width*.83,c.y+.5-data.height*.55);
    // On the 2 × 3 × 15 and 3 × 3 × 10 blocks the face fills the entire
    // front. Sew the pocket to the exposed right side of one of those cubes.
    const side = !clear.length;
    const candidates = side ? visible.filter(c => c.x === data.width-1) : clear;
    const cell = candidates.reduce((a,b)=>distance(a)<distance(b)?a:b);
    const pocket = frontDecoration(root,data,cell,'silver pocket');
    if (side) {
      pocket.rotation.y = Math.PI/2;
      pocket.position.x += .515;
      pocket.position.z -= .515;
    }
    polygon(pocket,[[-.43,.4],[-.43,-.16],[-.31,-.36],[0,-.46],[.31,-.36],[.43,-.16],[.43,.4]],.084,'#c9d1d6',0,0,0,'pocket lining');
    box(pocket,0,.34,.09,.91,.14,.085,'#6f7f90','pocket flap');
    tube(pocket,[[-.44,.31,.11],[-.44,-.15,.11],[0,-.46,.11],[.44,-.15,.11],[.44,.31,.11]],.037,'#505e6d',false,'pocket seam');
  }
}
