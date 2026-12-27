import test from 'node:test';
import assert from 'node:assert/strict';
import { EMOTIONS, chooseRemark, getMathFacts } from '../dist/personalities.js';
import { CHARACTERS } from '../dist/character-data.js';
import { createCrazyArrangement, getCharacterArrangements } from '../dist/arrangements.js';
import { startingForm, nextPlayForm } from '../dist/play-forms.js';
import { toSpokenMath } from '../dist/speech.js';

const moods = ['happy', 'excited', 'curious', 'surprised', 'sleepy', 'sad'];
const places = ['library', 'town-square', 'garden', 'pond', 'park', 'football', 'hill', 'river', 'beach', 'mountains', 'mountain-trail', 'summit', 'lookout', 'magic-land'];
const samples = [0, .12, .25, .4, .58, .75, .99];

test('all six moods have usable, unique display options', () => {
  assert.deepEqual(EMOTIONS.map(item => item.id), moods);
  for (const item of EMOTIONS) {
    assert.ok(item.label.length > 0);
    assert.ok(item.icon.length > 0);
  }
});

test('Zero has no blocks and a distinct, gentle voice in all six emotions', () => {
  const zero = CHARACTERS.find(character => character.number === 0);
  assert.ok(zero, 'Zero must be present in the rendered cast');
  assert.deepEqual(zero.cells, []);
  const lines = new Set();
  for (const emotion of moods) {
    const remark = chooseRemark(0, { emotion }, () => 0);
    assert.match(remark.text, /zero/i);
    assert.equal(remark.emotion, emotion);
    assert.notEqual(remark.text, chooseRemark(1, { emotion }, () => 0).text);
    assert.deepEqual(remark, chooseRemark('0', { emotion }, () => 0));
    lines.add(remark.text);
  }
  assert.equal(lines.size, moods.length);
});

test('all friends have at least three different personal happy remarks', () => {
  const signatures = new Set();
  for (const { number } of CHARACTERS) {
    const lines = new Set(samples.map(value => chooseRemark(number, {}, () => value).text));
    assert.ok(lines.size >= 3, `friend ${number} needs more personal dialogue`);
    signatures.add([...lines].sort().join('|'));
  }
  assert.equal(signatures.size, CHARACTERS.length, 'each friend should have a distinct personality');
});

test('every friend preserves each chosen emotion in every landmark and while walking', () => {
  for (const { number } of CHARACTERS) {
    for (const emotion of moods) {
      for (const place of [undefined, ...places]) {
        for (const value of samples) {
          const result = chooseRemark(number, { place, emotion, moving: true, nearbyName: 'Fourteen' }, () => value);
          assert.equal(result.emotion, emotion, `friend ${number}, ${emotion}, ${place}`);
          assert.equal(typeof result.text, 'string');
          assert.ok(result.text.length > 0 && result.text.length <= 70, result.text);
        }
      }
    }
  }
});

test('landmark dialogue stays relevant to its location', () => {
  const patterns = {
    library: /book|stor|read|page|library/i,
    'town-square': /square|fountain|friends/i,
    pond: /duck|pond|ripples/i,
    garden: /flower|garden|blossom|seed|grow/i,
    park: /park|tree/i,
    football: /football|ball|goal|team/i,
    hill: /hill|view/i,
    river: /river/i,
    beach: /beach|sea|sand|shore|wave/i,
    mountains: /mountain|peak/i,
    'mountain-trail': /mountain|trail|path|summit/i,
    summit: /summit|deck/i,
    lookout: /lookout|sea|view/i,
    'magic-land': /coordinate|grid|\b[XYZ]\b/i,
  };
  for (const place of places) {
    for (const emotion of moods) {
      for (const sample of samples) {
        assert.match(chooseRemark(8, { place, emotion }, () => sample).text, patterns[place]);
      }
    }
  }
});

test('Magic Land introduces the three grid directions without assuming where the player is', () => {
  const lines = moods.flatMap(emotion => [0, 1].map(value => chooseRemark(100, { place: 'magic-land', emotion }, () => value).text));
  assert.equal(new Set(lines).size, 12);
  for (const pattern of [/east.*X grow/, /X gets smaller.*west/, /north.*Y grow/, /south.*Y smaller/, /higher.*Z gets/]) {
    assert.ok(lines.some(line => pattern.test(line)), String(pattern));
  }
});

test('the mountain trail and summit have distinct dialogue for every feeling', () => {
  for (const emotion of moods) {
    const trail = samples.map(sample => chooseRemark(11, { place: 'mountain-trail', emotion }, () => sample));
    const summit = samples.map(sample => chooseRemark(11, { place: 'summit', emotion }, () => sample));
    assert.ok(new Set(trail.map(line => line.text)).size >= 2);
    assert.ok(new Set(summit.map(line => line.text)).size >= 2);
    assert.ok(trail.every(line => /trail|path|summit/i.test(line.text)));
    assert.ok(summit.every(line => /summit|deck/i.test(line.text)));
    assert.ok(trail.every(line => !summit.some(other => line.text === other.text)));
    assert.ok([...trail, ...summit].every(line => line.emotion === emotion));
  }
  const mountainLines = samples.map(sample => chooseRemark(1, { place: 'mountains' }, () => sample).text);
  assert.ok(mountainLines.some(text => /paved mountain trail/i.test(text)), 'the foothills should introduce the new route');
});

test('the scenic lookout has sea-view remarks in every emotion', () => {
  for (const emotion of moods) {
    const lines = samples.map(sample => chooseRemark(15, { place: 'lookout', emotion }, () => sample));
    assert.ok(lines.some(line => /sea/i.test(line.text)), `${emotion} needs a sea-view remark`);
    assert.ok(lines.every(line => line.emotion === emotion));
  }
});

test('lastText prevents an immediate repeat for every friend, emotion, and landmark', () => {
  for (const { number } of CHARACTERS) {
    for (const emotion of moods) {
      for (const place of [undefined, ...places]) {
        for (const value of samples) {
          const context = { emotion, place };
          const first = chooseRemark(number, context, () => value);
          const second = chooseRemark(number, { ...context, lastText: first.text }, () => value);
          assert.notEqual(second.text, first.text);
          assert.equal(second.emotion, emotion);
        }
      }
    }
  }
});

test('new friends retain dice, rainbow, helping, square, and counting personalities', () => {
  const patterns = { 6: /six|die|dots/i, 7: /rainbow|color|violet/i, 8: /eight|hand/i, 9: /nine|three|square/i, 10: /ten|five/i };
  for (const [number, pattern] of Object.entries(patterns)) {
    for (const sample of samples) assert.match(chooseRemark(number, {}, () => sample).text, pattern);
  }
});

test('Eleven through One Hundred and Ten retain their own personality in every emotion', () => {
  const patterns = {
    11: /eleven|football|ball|team|goal/i,
    12: /twelve|rectangle/i,
    13: /thirteen|try|trying|wobble|tumble/i,
    14: /fourteen|rainbow|skateboard/i,
    15: /fifteen|step|squad|staircase/i,
    16: /sixteen|square/i,
    17: /seventeen|paint|color|rainbow/i,
    18: /eighteen|rectangle/i,
    19: /nineteen|shape|creative/i,
    20: /twenty|dance|dancing|two.*ten/i,
    21: /twenty-one|backpack|travel/i,
    22: /twenty|two/i,
    23: /twenty|three|yellow/i,
    24: /twenty-four|rectangle/i,
    25: /twenty-five|five|square/i,
    26: /twenty-six|agent|mission|hat|shades/i,
    27: /twenty-seven|cube/i,
    28: /twenty-eight|twenty and eight|frame/i,
    29: /twenty-nine|gray/i,
    30: /thirty|crown|royal/i,
    31: /thirty-one|calendar/i,
    32: /thirty-two|orange|pattern/i,
    33: /thirty-three|team|football|sporting/i,
    34: /thirty-four|paint|roller/i,
    35: /thirty-five|flower|music|song|tune/i,
    36: /thirty-six|superhero|mask/i,
    37: /thirty-seven|rainbow|compass|explor/i,
    38: /thirty-eight|playful|zigzag|pink/i,
    39: /thirty-nine|thoughtful|gray/i,
    40: /forty|four|checkered/i,
    41: /forty-one|red|spark/i,
    42: /forty-two|spectacles|pattern|rainbow|multiplication/i,
    43: /forty-three|fram|picture/i,
    44: /forty-four|team|football|goal/i,
    45: /forty-five|step|staircase|hero|mask/i,
    46: /forty-six|flower|hat|perform/i,
    47: /forty-seven|rainbow|explor/i,
    48: /forty-eight|rectangle|pattern|spectacles/i,
    49: /forty-nine|square|rainbow/i,
    50: /fifty|five tens|star|showtime/i,
    51: /fifty-one|sticker|collection/i,
    52: /fifty-two|top.hat|perform|show/i,
    53: /fifty-three|sunny|yellow/i,
    54: /fifty-four|board game|game/i,
    55: /fifty-five|staircase|step/i,
    56: /fifty-six|helping hands|superhero|rainbow spikes/i,
    57: /fifty-seven|rainbow/i,
    58: /fifty-eight|spectacles|tilted hat/i,
    59: /fifty-nine|magnet/i,
    60: /sixty|six tens/i,
    61: /sixty-one|red|diamond/i,
    62: /sixty-two|calendar/i,
    63: /sixty-three|rainbow|hat/i,
    64: /sixty-four|square|cube/i,
    65: /sixty-five|steps|hat/i,
    66: /sixty-six|superhero|mask/i,
    67: /sixty-seven|cowboy|rainbow/i,
    68: /sixty-eight|pink|stitch/i,
    69: /sixty-nine|bow ties?|silver/i,
    70: /seventy|rainbow/i,
    71: /seventy|red block|rainbow/i,
    72: /seventy-two|glasses/i,
    73: /seventy-three|wings|butterfly/i,
    74: /seventy-four|green|garden/i,
    75: /seventy-five|pie/i,
    76: /seventy-six|spin/i,
    77: /seven|rainbow/i,
    78: /seventy-eight|step/i,
    79: /seventy-nine|treasure|lamp/i,
    80: /eighty|superhero|cape/i,
    81: /eighty-one|square|nine/i,
    82: /eighty-two|two|bow/i,
    83: /eighty-three|crown/i,
    84: /eighty-four|clover|weeks/i,
    85: /eighty-five|fives?|whale/i,
    86: /eighty-six|button|play|purple/i,
    87: /eighty-seven|paint|rainbow/i,
    88: /eight|octopus/i,
    89: /snowflake|nine|ninety/i,
    90: /ninety|lighthouse|hundred/i,
    91: /ninety-one|top hat|steps|staircase/i,
    92: /ninety-two|notebook|pencil|wings|forty-six/i,
    93: /ninety-three|three|mittens?|sash/i,
    94: /ninety-four|four|flower|fort/i,
    95: /ninety-five|five|sea|starfish/i,
    96: /ninety-six|bee|six|honeycomb/i,
    97: /ninety-seven|rainbow|kite/i,
    98: /ninety-eight|eight|butterfl|forty-nine/i,
    99: /ninety-nine|nine|hundred/i,
    100: /hundred|ten|square/i,
    101: /hundred|101|cap|two ones/i,
    102: /story|pages?|orange|book/i,
    103: /microphone|three/i,
    104: /four|cape|hat/i,
    105: /five|fourteen|stair|step|badges/i,
    106: /106|starting|rac[ei]/i,
    107: /rainbow|seven/i,
    108: /time|sand|eight/i,
    109: /nine|plus|eleven tens/i,
    110: /ten|whisker|boots/i,
  };
  for (const [number, pattern] of Object.entries(patterns)) {
    const personalLines = new Set();
    for (const emotion of moods) {
      // The first candidate is always this character's own emotional line.
      const result = chooseRemark(number, { emotion }, () => 0);
      assert.match(result.text, pattern, `friend ${number} needs its own ${emotion} voice`);
      assert.equal(result.emotion, emotion);
      personalLines.add(result.text);
    }
    assert.equal(personalLines.size, moods.length);
    for (const sample of samples) assert.match(chooseRemark(number, {}, () => sample).text, pattern);
  }
});

test('new friends can greet each other and retain location-specific dialogue', () => {
  const names = CHARACTERS.filter(character => character.number >= 11).map(character => character.name);
  for (const { number } of CHARACTERS.filter(character => character.number >= 11)) {
    for (const emotion of moods) {
      const name = names[(number - 10) % names.length];
      const greeting = chooseRemark(number, { emotion, nearbyName: name }, () => 1);
      assert.ok(greeting.text.includes(name));
      assert.ok(greeting.text.length <= 70);
      assert.equal(greeting.emotion, emotion);
      const library = chooseRemark(number, { emotion, nearbyName: name, place: 'library' }, () => 0);
      assert.match(library.text, /book|stor|read|page|library/i);
      assert.equal(library.emotion, emotion);
      assert.notEqual(library.text, greeting.text);
    }
  }
});

test('friend and walking context can produce fitting remarks', () => {
  for (const emotion of moods) {
    const greeting = chooseRemark(1, { emotion, nearbyName: 'Ten' }, () => 1);
    assert.match(greeting.text, /Ten/);
    assert.equal(greeting.emotion, emotion);
    const walking = chooseRemark(1, { emotion, moving: true }, () => 1);
    assert.match(walking.text, /step|adventure|road|walk|spot/i);
  }
});

test('injected randomness is deterministic, bounded, and does not mutate caller context', () => {
  const context = Object.freeze({ emotion: 'curious', place: 'library', lastText: 'previous' });
  assert.deepEqual(chooseRemark(7, context, () => .75), chooseRemark(7, context, () => .75));
  assert.deepEqual(chooseRemark(7, context, () => -1), chooseRemark(7, context, () => 0));
  assert.deepEqual(chooseRemark(7, context, () => 2), chooseRemark(7, context, () => 1));
  assert.deepEqual(chooseRemark(7, context, () => NaN), chooseRemark(7, context, () => 0));
  assert.deepEqual(chooseRemark(-1, { emotion: 'unknown' }, () => 0), chooseRemark(1, {}, () => 0));
  assert.deepEqual(chooseRemark(Math.max(...CHARACTERS.map(character => character.number)) + 1, {}, () => 0), chooseRemark(1, {}, () => 0));
  assert.notDeepEqual(chooseRemark(20, {}, () => 0), chooseRemark(1, {}, () => 0));
});

// Compare every pair's Manhattan distance, then grow the connected component.
// Edge/corner contacts alone do not make one face-connected block arrangement.
function isConnected(cells) {
  if (!cells.length) return false;
  const reached = new Set([0]);
  let changed = true;
  while (changed) {
    changed = false;
    for (let a = 0; a < cells.length; a++) if (reached.has(a)) {
      for (let b = 0; b < cells.length; b++) if (!reached.has(b)) {
        const distance = Math.abs(cells[a].x - cells[b].x) + Math.abs(cells[a].y - cells[b].y)
          + Math.abs((cells[a].z ?? 0) - (cells[b].z ?? 0));
        if (distance === 1) { reached.add(b); changed = true; }
      }
    }
  }
  return reached.size === cells.length;
}

const specialShapes = new Map([
  [81, ['star', /star has 80 pink blocks and 1 red/]],
  [82, ['bow-tie', /bow tie has two equal halves/]],
  [83, ['crown', /3 golden tips of my crown/]],
  [84, ['clover', /clover has 4 leaves and 4 green blocks/]],
  [85, ['whale', /whale spouts 5 blue blocks/]],
  [86, ['gamepad', /6 purple buttons/]],
  [87, ['palette', /7 paint colors/]],
  [88, ['octopus', /octopus can wave 4 pairs/]],
  [89, ['snowflake', /snowflake hides a 3 by 3/]],
  [90, ['lighthouse', /lighthouse has 9 groups of 10/]],
  [92, ['angel-wings', /wing has 46 blocks/]],
  [93, ['trident', /3 tips of my trident/]],
  [94, ['fort', /fort has 4 towers/]],
  [95, ['starfish', /starfish has 5 arms/]],
  [96, ['honeycomb', /6 openings in my honeycomb/]],
  [97, ['kite', /kite has 7 rainbow blocks/]],
  [98, ['butterfly-spots', /butterfly has 8 pink spots/]],
  [99, ['giant-nine', /giant 9 hides a 3 by 3/]],
  [100, ['hundred', /made 100 with 100 blocks/]],
  [101, ['giant-101', /101 both ways/]],
  [102, ['storybook', /51 blocks on each page/]],
  [103, ['microphone', /3 gold buttons/]],
  [104, ['magic-hat', /4 green blocks on my magic hat/]],
  [105, ['cyan-row', /hundred square with 5 blue blocks/]],
  [106, ['racer', /race car has 100 blocks plus 6 purple/]],
  [107, ['rainbow-edge', /7 colors down my side/]],
  [108, ['sand-timer', /2 columns of 4 pink blocks/]],
  [109, ['silver-plus', /plus sign has a silver square/]],
  [110, ['whiskers', /cat has 10 white blocks/]],
]);

const modelDetails = new Map([
  [101, ['mortarboard', /cap has a flat square top/]],
  [102, ['ballpark', /stadium fits a square field/]],
  [103, ['concert-stage', /stage floor is 8 blocks across/]],
  [104, ['magic-box', /under my magic box/]],
  [105, ['step-pyramid', /pyramid starts with a square/]],
  [106, ['podium', /Three 3 by 3 squares/]],
  [107, ['rainbow-loop', /two layers of 50/]],
  [108, ['timepiece', /50 red blocks above and 50 below/]],
  [109, ['space-cross', /6 arms of 6 around a cube of 64/]],
  [110, ['piano', /10 white keys/]],
]);

function checkModelDetail(text, number, definition) {
  const red = definition.cells.filter(c => c.color === CHARACTERS[100].color);
  assert.equal(red.length, 100);
  const extras = definition.cells.filter(c => c.color !== CHARACTERS[100].color);
  assert.equal(extras.length, number - 100);
  for (const [, a, b, answer] of text.matchAll(/(\d+) × (\d+) = (\d+)/g)) assert.equal(+a * +b, +answer);
  if (number <= 106) {
    const level = number === 101 ? 3 : 0;
    const [width, depth] = [[8, 8], [7, 7], [8, 5], [5, 5], [7, 7], [9, 3]][number - 101];
    const plate = red.filter(c => c.y === level && c.z < depth);
    assert.equal(plate.length, width * depth);
    assert.equal(new Set(plate.map(c => c.x)).size, width);
    assert.equal(new Set(plate.map(c => c.z)).size, depth);
  } else if (number === 107) {
    for (const z of [0, 1]) assert.equal(red.filter(c => c.z === z).length, 50);
    assert.equal(new Set(extras.map(c => c.color)).size, 7);
  } else if (number === 108) {
    assert.equal(red.filter(c => c.y < 3).length, 50);
  } else if (number === 109) {
    assert.equal(red.filter(c => [c.x, c.y, c.z].every(i => i >= 3 && i < 7)).length, 64);
    for (const axis of ['x', 'y', 'z']) {
      assert.equal(red.filter(c => c[axis] < 3).length, 6);
      assert.equal(red.filter(c => c[axis] >= 7).length, 6);
    }
  } else {
    assert.equal(new Set(extras.map(c => c.x)).size, 10);
    assert.ok(extras.every(c => c.z === definition.depth - 1));
  }
}

// Independently interpret every public sentence rather than checking only that
// the generator emits its own templates. Unknown formats must add a validator.
function checkMathFact(text, number, definition = CHARACTERS.find(item => item.number === number)) {
  let match;
  if ((match = text.match(/^I have (\d+) (?:equal blocks|blocks|block)\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(definition.cells.length, number);
  } else if ((match = text.match(/^(\d+) ([+−×-]) (\d+) = (\d+)\.$/))) {
    const a = +match[1], b = +match[3], result = +match[4];
    const actual = match[2] === '+' ? a + b : match[2] === '×' ? a * b : a - b;
    assert.equal(actual, result, text);
    if (number === 0) assert.ok(result === 0 || a === 0 || b === 0, text);
    else assert.equal(result, number);
  } else if ((match = text.match(/^(\d+) divided by (\d+) is (\d+)\.$/))) {
    assert.ok(+match[2] > 0);
    assert.equal(+match[1] / +match[2], +match[3], text);
    assert.equal(+match[3], number);
  } else if ((match = text.match(/^(\d+) is (\d+) tens? and (\d+) ones?\.$/))) {
    assert.equal(+match[1], number);
    assert.ok(+match[3] >= 0 && +match[3] < 10);
    assert.equal(+match[2] * 10 + +match[3], number);
  } else if ((match = text.match(/^(\d+) is (\d) hundred, (\d) tens? and (\d) ones?\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(+match[2] * 100 + +match[3] * 10 + +match[4], number);
  } else if ((match = text.match(/^My (\d+) blocks form one connected shape\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(definition.cells.length, number);
    assert.ok(isConnected(definition.cells), text);
  } else if ((match = text.match(/^(\d+) is even: (\d+) pairs of blocks\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(number % 2, 0);
    assert.equal(+match[2] * 2, number);
  } else if ((match = text.match(/^(\d+) is odd: (\d+) pairs and 1 left over\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(number % 2, 1);
    assert.equal(+match[2] * 2 + 1, number);
  } else if ((match = text.match(/^I (am|can arrange into) an? (\d+) by (\d+) (square|rectangle)!$/))) {
    const width = +match[2], height = +match[3];
    assert.equal(width * height, number, text);
    assert.equal(match[4], width === height ? 'square' : 'rectangle');
    if (match[1] === 'am') {
      assert.equal(definition.width, width);
      assert.equal(definition.height, height);
      assert.ok(definition.cells.every(cell => (cell.z ?? 0) === (definition.cells[0].z ?? 0)), 'a flat rectangle cannot hide extra depth');
      for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
        assert.ok(definition.cells.some(cell => cell.x === x && cell.y === y), `${text} has a missing cell at ${x},${y}`);
      }
    }
  } else if ((match = text.match(/^(\d+) × (\d+) × (\d+) = (\d+)\.$/))) {
    assert.equal(+match[1] * +match[2] * +match[3], +match[4], text);
    assert.equal(+match[4], number);
  } else if ((match = text.match(/^I am an? (\d+) by (\d+) by (\d+) (cube|cuboid)!$/))) {
    const width = +match[1], height = +match[2], depth = +match[3];
    assert.ok(width > 1 && height > 1 && depth > 1);
    assert.equal(match[4], width === height && height === depth ? 'cube' : 'cuboid');
    assert.equal(width * height * depth, number);
    assert.equal(definition.width, width); assert.equal(definition.height, height);
    assert.equal(definition.depth, depth);
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) for (let z = 0; z < depth; z++) {
      assert.ok(definition.cells.some(cell => cell.x === x && cell.y === y && (cell.z ?? 0) === z), `${text} has a missing cube at ${x},${y},${z}`);
    }
  } else if ((match = text.match(/^(\d+) is prime: its only factors are 1 and (\d+)\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(+match[2], number);
    const divisors = Array.from({ length: number }, (_, i) => i + 1).filter(divisor => number % divisor === 0);
    assert.deepEqual(divisors, [1, number]);
  } else if ((match = text.match(/^(\d+) is composite: (\d+) × (\d+) = (\d+)\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(+match[4], number);
    assert.ok(+match[2] > 1 && +match[3] > 1);
    assert.equal(+match[2] * +match[3], number);
  } else if ((match = text.match(/^(\d+) is a square number: (\d+) × (\d+) = (\d+)\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(+match[2], +match[3]);
    assert.equal((+match[2]) ** 2, number);
    assert.equal(+match[4], number);
  } else if ((match = text.match(/^(\d+) is a cube number: (\d+) × (\d+) × (\d+) = (\d+)\.$/))) {
    assert.equal(+match[1], number);
    assert.equal(+match[2], +match[3]); assert.equal(+match[3], +match[4]);
    assert.equal((+match[2]) ** 3, number);
    assert.equal(+match[5], number);
  } else if ((match = text.match(/^My (\d+) by (\d+) frame has (\d+) holes\.$/))) {
    const width = +match[1], height = +match[2], holes = [];
    assert.equal(definition.width, width); assert.equal(definition.height, height);
    assert.ok(definition.cells.every(cell => (cell.z ?? 0) === 0));
    const occupied = (x, y) => definition.cells.some(cell => cell.x === x && cell.y === y);
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) if (!occupied(x, y)) holes.push({ x, y });
    assert.equal(holes.length, +match[3]);
    assert.equal(width * height - holes.length, number);
    assert.ok(holes.every(({ x, y }) => x > 0 && x < width - 1 && y > 0 && y < height - 1));
    for (const { x, y } of holes) assert.ok([[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].every(([a, b]) => occupied(a, b)), 'holes must be separate empty cells');
  } else if ((match = text.match(/^My diamond has (\d+) rows and (\d+) blocks across the middle\.$/))) {
    const size = +match[1];
    assert.equal(size, +match[2]);
    assert.equal(definition.height, size);
    assert.equal(definition.width, size);
    for (let y = 0; y < size; y++) {
      const indent = Math.abs(y - (size - 1) / 2);
      const row = definition.cells.filter(cell => cell.y === y).map(cell => cell.x).sort((a, b) => a - b);
      assert.deepEqual(row, Array.from({ length: size - 2 * indent }, (_, i) => indent + i));
    }
  } else if ((match = text.match(/^I have (\d+) rows\. My bottom row has (\d+) blocks?\.$/))) {
    assert.equal(new Set(definition.cells.map(cell => cell.y)).size, +match[1]);
    assert.equal(definition.cells.filter(cell => cell.y === 0).length, +match[2]);
  } else if ((match = text.match(/^I have (\d+) layers from front to back\.$/))) {
    assert.equal(new Set(definition.cells.map(cell => cell.z ?? 0)).size, +match[1]);
  } else if ((match = text.match(/^I stand (\d+) blocks tall in one column!$/))) {
    assert.equal(+match[1], number);
    assert.ok(number > 1);
    assert.equal(new Set(definition.cells.map(c => c.y)).size, number);
    assert.ok(definition.cells.every(c => c.x === 0 && (c.z ?? 0) === 0));
  } else if (text === 'Wings wide! I still have 70 + 3 = 73 blocks.') {
    assert.equal(number, 73);
    assert.equal(definition.formId, 'spread-wings');
    assert.equal(definition.cells.length, 70 + 3);
  } else if (text === 'Robot power! Count the 10 blocks across my shoulders.') {
    assert.equal(number, 80);
    assert.equal(definition.formId, 'robot');
    const shoulders = definition.cells.filter(cell => cell.y === definition.height - 4);
    assert.equal(shoulders.length, 10);
    assert.equal(new Set(shoulders.map(cell => cell.x)).size, 10);
  } else if (text === 'Roar! My dinosaur jaws have 5 + 5 = 10 blocks.') {
    assert.equal(number, 80);
    assert.equal(definition.formId, 'dinosaur');
    const jaw = offset => definition.cells.filter(cell => cell.y === definition.height - offset);
    assert.equal(jaw(1).length, 5);
    assert.equal(jaw(3).length, 5);
    assert.ok(jaw(2).length < 5, 'the mouth is open');
  } else if (text === 'Spider power! I have 4 + 4 = 8 legs.') {
    assert.equal(number, 80);
    assert.equal(definition.formId, 'spider');
    const tips = definition.cells.filter(a => definition.cells.filter(b =>
      Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1).length === 1);
    assert.equal(tips.length, 8);
    assert.equal(tips.filter(cell => cell.x < definition.width / 2).length, 4);
  } else if (text === 'Zap! My lightning bolt is 14 blocks tall.') {
    assert.equal(definition.formId, 'lightning');
    assert.equal(new Set(definition.cells.map(cell => cell.y)).size, 14);
  } else if (text === 'Shield up! My shield is 10 blocks wide.') {
    assert.equal(definition.formId, 'shield');
    assert.equal(new Set(definition.cells.map(cell => cell.x)).size, 10);
  } else if (text === 'Rescue jet! My wings stretch 11 blocks across.') {
    assert.equal(definition.formId, 'jet');
    assert.equal(new Set(definition.cells.map(cell => cell.x)).size, 11);
  } else if (text === 'I made an 8 and a 0 with 80 blocks!') {
    assert.equal(definition.formId, 'digits');
    assert.equal(definition.cells.length, 80);
  } else if ((match = text.match(/^(.+)! Count (\d+) columns and (\d+) rows\.$/))) {
    assert.equal(match[1], definition.label);
    assert.equal(new Set(definition.cells.map(c => c.x)).size, +match[2]);
    assert.equal(new Set(definition.cells.map(c => c.y)).size, +match[3]);
    assert.equal(definition.depth, 1);
  } else if ((match = text.match(/^(.+)! The front layer has (\d+) blocks?\.$/))) {
    assert.equal(match[1], definition.label);
    assert.ok(definition.depth > 1);
    assert.equal(definition.cells.filter(c => c.z === definition.depth - 1).length, +match[2]);
  } else if ((match = text.match(/^(.+)! Four layers of 25, then (\d+) more\. 100 \+ (\d+) = (\d+)!$/))) {
    assert.equal(match[1], definition.label);
    assert.equal(match[2], match[3]);
    assert.equal(+match[4], number);
    assert.equal(100 + +match[2], number);
    assert.deepEqual(Array.from({ length: definition.depth }, (_, z) => definition.cells.filter(c => c.z === z).length),
      [25, 25, 25, 25, +match[2]]);
  } else if (text === 'One corner missing from my square! 100 - 1 = 99.') {
    assert.equal(number, 99);
    assert.equal(definition.width, 10);
    assert.equal(definition.height, 10);
    assert.ok(!definition.cells.some(c => c.x === 9 && c.y === 9));
  } else if ((match = text.match(/^I have 90 blocks with (\d) on top\. 90 \+ (\d) = (\d+)!$/))) {
    assert.equal(+match[1], definition.cells.filter(c => c.y === definition.height - 1).length);
    assert.equal(match[1], match[2]);
    assert.equal(90 + +match[1], number);
    assert.equal(+match[3], number);
  } else if ((match = text.match(/^My 10 by 10 square has (\d) blocks? on top\. 100 \+ (\d) = (\d+)!$/))) {
    assert.equal(definition.width, 10);
    assert.equal(definition.depth, 1);
    assert.equal(definition.cells.filter(c => c.y < 10).length, 100);
    assert.equal(+match[1], definition.cells.filter(c => c.y >= 10).length);
    assert.equal(match[1], match[2]);
    assert.equal(100 + +match[2], number);
    assert.equal(+match[3], number);
  } else if ((match = text.match(/^I have (\d+) columns of 10 and (\d) more\. (\d+) \+ (\d) = (\d+)!$/))) {
    assert.equal(+match[1] * 10, +match[3]);
    assert.equal(match[2], match[4]);
    assert.equal(+match[3] + +match[4], number);
    assert.equal(+match[5], number);
    assert.deepEqual(Array.from({ length: definition.width }, (_, x) => definition.cells.filter(c => c.x === x).length),
      [...Array(+match[1]).fill(10), +match[2]]);
  } else if (modelDetails.has(number) && modelDetails.get(number)[0] === definition.formId && modelDetails.get(number)[1].test(text)) {
    checkModelDetail(text, number, definition);
  } else if (number >= 81 && specialShapes.get(number)?.[0] === definition.formId
    && specialShapes.get(number)[1].test(text)) {
    assert.equal(definition.cells.length, number);
    for (const [, a, operation, b, answer] of text.matchAll(/(\d+) ([+×]) (\d+) = (\d+)/g)) {
      assert.equal(operation === '+' ? +a + +b : a * b, +answer, text);
    }
    if (number % 10 === 0) {
      assert.equal((number / 10) * 10, definition.cells.length);
      if (number === 110) assert.equal(definition.cells.filter(c => c.color !== CHARACTERS[100].color).length, 10);
    } else {
      const baseColors = new Set(CHARACTERS[number - number % 10].cells.map(c => c.color));
      const accents = definition.cells.filter(c => !baseColors.has(c.color));
      assert.equal(accents.length, number % 10);
      if (number % 10 === 2) assert.equal(definition.cells.filter(c => c.x < definition.width / 2).length, number / 2);
      if (number % 10 === 7) assert.equal(new Set(accents.map(c => c.color)).size, 7);
      if (number === 108) {
        assert.equal(new Set(accents.map(c => c.x)).size, 2);
        assert.equal(new Set(accents.map(c => c.y)).size, 4);
      }
      if (number % 10 === 9) {
        assert.equal(new Set(accents.map(c => c.x)).size, 3);
        assert.equal(new Set(accents.map(c => c.y)).size, 3);
      }
    }
  } else if ((match = text.match(/^My (\d+) steps have ([\d +]+) = (\d+) blocks\.$/))) {
    const steps = match[2].split('+').map(Number);
    assert.equal(steps.length, +match[1]);
    assert.deepEqual(steps, Array.from({ length: steps.length }, (_, i) => i + steps[0]));
    assert.equal(steps.reduce((sum, value) => sum + value, 0), number);
    assert.equal(+match[3], number);
    assert.deepEqual(steps, Array.from({ length: definition.width }, (_, x) => definition.cells.filter(cell => cell.x === x).length));
  } else if ((match = text.match(/^([01]) is neither prime nor composite\.$/))) {
    assert.equal(number, +match[1]);
  } else {
    assert.fail(`Unverified mathematical claim: ${text}`);
  }
}

test('all facts for Zero through One Hundred and Ten are short, unique, and mathematically true', () => {
  assert.deepEqual(CHARACTERS.map(character => character.number), Array.from({ length: CHARACTERS.length }, (_, number) => number));
  for (const { number } of CHARACTERS) {
    const facts = getMathFacts(number);
    assert.ok(Object.isFrozen(facts));
    assert.ok(facts.length >= 8);
    assert.equal(new Set(facts).size, facts.length);
    for (const text of facts) {
      assert.ok(text.length > 0 && text.length <= 70, text);
      checkMathFact(text, number);
    }
  }
});

test('Zero teaches identities and valid division without claiming a block shape', () => {
  const facts = getMathFacts(0), zero = CHARACTERS.find(character => character.number === 0);
  for (const required of ['I have 0 blocks.', '5 + 0 = 5.', '0 + 5 = 5.', '5 - 0 = 5.',
    '5 - 5 = 0.', '5 × 0 = 0.', '0 × 5 = 0.', '0 divided by 2 is 0.',
    '0 divided by 5 is 0.', '0 is even: 0 pairs of blocks.', '0 is neither prime nor composite.']) {
    assert.ok(facts.includes(required), `Missing Zero fact: ${required}`);
  }
  for (const text of facts) {
    checkMathFact(text, 0);
    assert.doesNotMatch(text, /(?:divided by|[÷/])\s*0\b/);
    assert.doesNotMatch(text, /^(?:I am a|I can arrange|My )/);
    assert.doesNotMatch(text, /Infinity|NaN|undefined/);
  }
  for (const arrangement of [zero, null, {}, { number: 0, cells: [] }, CHARACTERS.find(character => character.number === 1)]) {
    assert.deepEqual(getMathFacts(0, arrangement), facts, 'no supplied arrangement may invent blocks for Zero');
  }
  assert.deepEqual(getMathFacts('0'), facts);
  assert.notDeepEqual(getMathFacts(1), facts, 'prepending Zero must not shift the cached facts for One');
});

test('every friend teaches operations, parity, factors, and accurate number categories', () => {
  const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109];
  const squares = [0, 1, 4, 9, 16, 25, 36, 49, 64, 81, 100];
  const cubes = [0, 1, 8, 27, 64];
  for (const { number } of CHARACTERS) {
    const facts = getMathFacts(number);
    assert.ok(facts.some(text => /^\d+ \+ \d+ = /.test(text)));
    assert.ok(facts.some(text => /^\d+ - \d+ = /.test(text)));
    assert.ok(facts.includes(`${number * 2} divided by 2 is ${number}.`));
    assert.ok(facts.some(text => text.includes(number % 2 ? 'is odd:' : 'is even:')));
    assert.ok(facts.some(text => /^\d+ × \d+ = /.test(text)));
    assert.equal(facts.some(text => text.includes('is prime:')), primes.includes(number));
    assert.equal(facts.some(text => text.includes('is composite:')), number > 1 && !primes.includes(number));
    assert.equal(facts.some(text => text.includes('is a square number:')), squares.includes(number));
    assert.equal(facts.some(text => text.includes('is a cube number:')), cubes.includes(number));
  }
});

test('shape statements distinguish current bodies from possible rearrangements', () => {
  assert.ok(getMathFacts(4).includes('I can arrange into a 2 by 2 square!'));
  assert.ok(!getMathFacts(4).includes('I am a 2 by 2 square!'), 'Four currently has a tall body');
  assert.ok(getMathFacts(9).includes('I am a 3 by 3 square!'));
  assert.ok(getMathFacts(15).includes('My 5 steps have 1 + 2 + 3 + 4 + 5 = 15 blocks.'));
  assert.ok(getMathFacts(16).includes('I am a 4 by 4 square!'));
  assert.ok(getMathFacts(16).includes('32 divided by 2 is 16.'));
  assert.ok(getMathFacts(16).includes('12 + 4 = 16.'));
  for (const definition of CHARACTERS) {
    if (definition.width * definition.height !== definition.number) {
      assert.ok(getMathFacts(definition.number).every(text => !/^I am an? \d+ by \d+ (square|rectangle)!$/.test(text)), `${definition.name} has an incomplete or nonflat bounding rectangle`);
    }
  }
});

test('Twenty-One through Twenty-Five describe their twenty-plus parts and actual layouts', () => {
  for (let number = 21; number <= 25; number++) {
    const facts = getMathFacts(number);
    assert.ok(facts.includes(`20 + ${number - 20} = ${number}.`));
    assert.ok(facts.includes(`${number * 2} divided by 2 is ${number}.`));
  }
  assert.ok(getMathFacts(21).includes('I am a 3 by 7 rectangle!'));
  assert.ok(getMathFacts(22).includes('2 × 11 = 22.'));
  assert.ok(getMathFacts(22).includes('I can arrange into a 2 by 11 rectangle!'));
  assert.ok(getMathFacts(22).every(text => !text.startsWith('I am ')), 'two extra top cubes do not fill the bounding box');
  assert.ok(getMathFacts(23).includes('23 is prime: its only factors are 1 and 23.'));
  assert.ok(getMathFacts(23).every(text => !text.startsWith('I am ')), 'three side cubes do not fill the bounding box');
  assert.ok(getMathFacts(24).includes('I am a 3 by 8 rectangle!'));
  assert.ok(getMathFacts(24).includes('3 × 8 = 24.'));
  assert.ok(getMathFacts(24).includes('4 × 6 = 24.'));
  assert.ok(getMathFacts(24).includes('I can arrange into a 4 by 6 rectangle!'));
  assert.ok(getMathFacts(25).includes('I am a 5 by 5 square!'));
  assert.ok(getMathFacts(25).includes('25 is a square number: 5 × 5 = 25.'));
});

test('Twenty-Six through Thirty describe their numbers, cube, and five-hole frame accurately', () => {
  for (let number = 26; number <= 30; number++) {
    assert.ok(getMathFacts(number).includes(`20 + ${number - 20} = ${number}.`));
    assert.ok(getMathFacts(number).includes(`${number * 2} divided by 2 is ${number}.`));
  }
  assert.ok(getMathFacts(26).includes('2 × 13 = 26.'));
  assert.ok(getMathFacts(27).includes('I am a 3 by 3 by 3 cube!'));
  assert.ok(getMathFacts(27).includes('27 is a cube number: 3 × 3 × 3 = 27.'));
  assert.ok(!getMathFacts(27).includes('I am a 3 by 3 square!'));
  assert.ok(getMathFacts(28).includes('My 3 by 11 frame has 5 holes.'));
  assert.ok(getMathFacts(28).includes('33 - 5 = 28.'));
  assert.ok(getMathFacts(28).every(text => !text.startsWith('I am ')));
  assert.ok(getMathFacts(29).includes('29 is prime: its only factors are 1 and 29.'));
  assert.ok(getMathFacts(30).includes('I am a 3 by 10 rectangle!'));
  assert.ok(getMathFacts(30).includes('3 × 10 = 30.'));
  assert.ok(getMathFacts(30).includes('5 × 6 = 30.'));
});

test('Thirty-One through Forty teach tens, exact arithmetic, and their actual current shapes', () => {
  for (let number = 31; number <= 40; number++) {
    const facts = getMathFacts(number);
    assert.ok(facts.includes(`30 + ${number - 30} = ${number}.`));
    assert.ok(facts.includes(`${2 * number} divided by 2 is ${number}.`));
    assert.ok(facts.includes(`${number} is ${Math.floor(number / 10)} tens and ${number % 10} ${number % 10 === 1 ? 'one' : 'ones'}.`));
  }
  assert.ok(getMathFacts(31).includes('31 is prime: its only factors are 1 and 31.'));
  assert.ok(getMathFacts(32).includes('I am a 4 by 8 rectangle!'));
  assert.ok(getMathFacts(33).includes('I am a 3 by 11 rectangle!'));
  assert.ok(getMathFacts(35).includes('I am a 5 by 7 rectangle!'));
  assert.ok(getMathFacts(36).includes('I am a 6 by 6 square!'));
  assert.ok(getMathFacts(36).includes('36 is a square number: 6 × 6 = 36.'));
  assert.ok(getMathFacts(37).includes('37 is prime: its only factors are 1 and 37.'));
  assert.ok(getMathFacts(40).includes('40 is 4 tens and 0 ones.'));
  assert.ok(getMathFacts(40).includes('I am a 4 by 10 rectangle!'));
});

test('Forty-One through Fifty describe their frames, staircase, rectangles and square accurately', () => {
  for (let number = 41; number <= 50; number++) {
    assert.ok(getMathFacts(number).includes(`40 + ${number - 40} = ${number}.`));
    assert.ok(getMathFacts(number).includes(`${number * 2} divided by 2 is ${number}.`));
  }
  assert.ok(getMathFacts(41).includes('41 is prime: its only factors are 1 and 41.'));
  assert.ok(getMathFacts(43).every(text => !text.startsWith('I am ')), 'Forty-Three has an open frame, not a complete ten-by-eight rectangle');
  assert.ok(getMathFacts(43).includes('My 43 blocks form one connected shape.'));
  assert.ok(getMathFacts(45).includes('My 9 steps have 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 = 45 blocks.'));
  assert.ok(getMathFacts(47).every(text => !text.startsWith('I am ')), 'the rainbow tower leaves space beside its upper blocks');
  assert.ok(getMathFacts(48).includes('I am an 8 by 6 rectangle!'));
  assert.ok(getMathFacts(49).includes('I am a 7 by 7 square!'));
  assert.ok(getMathFacts(49).includes('49 is a square number: 7 × 7 = 49.'));
  assert.ok(getMathFacts(50).includes('I am a 5 by 10 rectangle!'));
  assert.ok(getMathFacts(50).includes('50 is 5 tens and 0 ones.'));
});

test('Fifty-One through Sixty describe their real shapes, primes and five-tens splits', () => {
  for (let number = 51; number <= 60; number++) {
    const facts = getMathFacts(number);
    assert.ok(facts.includes(`50 + ${number - 50} = ${number}.`));
    assert.ok(facts.includes(`${2 * number} divided by 2 is ${number}.`));
  }
  for (const [number, width, height] of [[51, 3, 17], [52, 4, 13], [54, 9, 6], [57, 3, 19], [60, 6, 10]]) {
    assert.ok(getMathFacts(number).includes(`I am a ${width} by ${height} rectangle!`));
  }
  for (const number of [53, 59]) {
    assert.ok(getMathFacts(number).includes(`${number} is prime: its only factors are 1 and ${number}.`));
  }
  for (const number of [53, 55, 56, 58, 59]) {
    assert.ok(getMathFacts(number).includes(`My ${number} blocks form one connected shape.`));
    assert.ok(getMathFacts(number).every(text => !text.startsWith('I am ')));
  }
  assert.ok(getMathFacts(55).includes('My 10 steps have 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 = 55 blocks.'));
  assert.ok(getMathFacts(60).includes('60 is 6 tens and 0 ones.'));
});

test('Sixty-One through Seventy teach the shape on screen and count their tens', () => {
  const descriptions = [
    'My diamond has 11 rows and 11 blocks across the middle.',
    'I have 11 rows. My bottom row has 6 blocks.',
    'I am a 7 by 9 rectangle!',
    'I am an 8 by 8 square!',
    'My 5 steps have 11 + 12 + 13 + 14 + 15 = 65 blocks.',
    'I am a 6 by 11 rectangle!',
    'I have 10 rows. My bottom row has 7 blocks.',
    'I am a 4 by 17 rectangle!',
    'I am a 3 by 23 rectangle!',
    'I am a 7 by 10 rectangle!',
  ];
  for (const [offset, text] of descriptions.entries()) {
    const number = 61 + offset;
    assert.ok(getMathFacts(number).includes(`60 + ${number - 60} = ${number}.`));
    const context = { math: true, shape: true, emotion: 'excited' };
    assert.deepEqual(chooseRemark(number, context), { text, kind: 'math', emotion: 'excited' });
    for (const arrangement of getCharacterArrangements(number)) {
      const remark = chooseRemark(number, { ...context, arrangement });
      assert.ok(getMathFacts(number, arrangement).includes(remark.text));
      checkMathFact(remark.text, number, arrangement);
      assert.notEqual(chooseRemark(number, { ...context, arrangement, lastText: remark.text }).text, remark.text);
    }
  }
  const cube = getCharacterArrangements(64).find(form => form.depth === 4 && form.width === 4 && form.height === 4);
  assert.ok(cube);
  assert.equal(chooseRemark(64, { math: true, shape: true, arrangement: cube }).text, 'I am a 4 by 4 by 4 cube!');
  assert.ok(getMathFacts(64, cube).includes('4 × 4 × 4 = 64.'));
  assert.ok(getMathFacts(64).includes('64 is a square number: 8 × 8 = 64.'));
  assert.ok(getMathFacts(64).includes('64 is a cube number: 4 × 4 × 4 = 64.'));
  assert.ok(getMathFacts(70).includes('70 is 7 tens and 0 ones.'));
});

test('Seventy-One through Eighty can count their tens and describe each new form', () => {
  for (let number = 71; number <= 80; number++) {
    assert.ok(getMathFacts(number).includes(`70 + ${number - 70} = ${number}.`));
    for (const arrangement of getCharacterArrangements(number)) {
      const context = { math: true, shape: true, arrangement, emotion: 'excited' };
      const remark = chooseRemark(number, context);
      checkMathFact(remark.text, number, arrangement);
      assert.equal(remark.kind, 'math');
      assert.equal(remark.emotion, 'excited');
      assert.ok(getMathFacts(number, arrangement).includes(remark.text));
      assert.notEqual(chooseRemark(number, { ...context, lastText: remark.text }).text, remark.text);
    }
  }
  assert.ok(getMathFacts(80).includes('I am an 8 by 10 rectangle!'));
  const wings = getCharacterArrangements(73).find(form => form.formId === 'spread-wings');
  assert.ok(wings);
  assert.ok(getMathFacts(73, wings).every(text => !text.includes('bottom row')), 'rotated wings have diagonal rows');
});

test('Eighty counts visible superhero features only while using the matching cubes', () => {
  const forms = getCharacterArrangements(80);
  const context = { math: true, shape: true };
  const themes = { robot: 'Robot', dinosaur: 'dinosaur', spider: 'Spider', lightning: 'lightning',
    shield: 'Shield', jet: 'jet', digits: '8 and a 0' };
  const heroWords = new RegExp(Object.values(themes).join('|'), 'i');
  for (const [formId, keyword] of Object.entries(themes)) {
    const arrangement = forms.find(form => form.formId === formId);
    assert.ok(arrangement);
    const { text } = chooseRemark(80, { ...context, arrangement });
    assert.ok(text.includes(keyword));
    checkMathFact(text, 80, arrangement);
    assert.doesNotMatch(toSpokenMath(text), /[+=]/);
    const mislabeled = { ...forms.find(form => form.formId === 'heart'), formId };
    assert.ok(getMathFacts(80, mislabeled).every(fact => !heroWords.test(fact)));
  }
  assert.ok(getMathFacts(80).every(fact => !heroWords.test(fact)));
});

test('tower facts apply only while the character stacks one cube per row', () => {
  for (const { number } of CHARACTERS.filter(c => c.number > 1)) {
    const tower = startingForm(number);
    assert.deepEqual([tower.width, tower.height, tower.depth], [1, number, 1]);
    const context = { math: true, shape: true, arrangement: tower };
    const first = chooseRemark(number, context);
    assert.equal(first.text, `I am a 1 by ${number} rectangle!`);
    const second = chooseRemark(number, { ...context, lastText: first.text });
    assert.equal(second.text, `I stand ${number} blocks tall in one column!`);
    checkMathFact(second.text, number, tower);
    const horizontal = getCharacterArrangements(number).find(f => f.width === number);
    assert.ok(getMathFacts(number, horizontal).every(text => !text.includes('one column')));
  }
});

test('Eighty-One through One Hundred and Ten count their picture details only on a matching design', () => {
  for (const [number, [formId, theme]] of specialShapes) {
    const forms = getCharacterArrangements(number);
    const portrait = nextPlayForm(number, startingForm(number).formId);
    assert.equal(portrait.formId, 'original');
    const arrangement = nextPlayForm(number, portrait.formId);
    assert.equal(arrangement.formId, formId);
    const tens = Math.floor((number - 1) / 10) * 10;
    assert.ok(getMathFacts(number).includes(`${tens} + ${number - tens} = ${number}.`));
    const context = { math: true, shape: true, arrangement };
    const { text } = chooseRemark(number, context);
    assert.match(text, theme);
    checkMathFact(text, number, arrangement);
    assert.doesNotMatch(toSpokenMath(text), /[×+=]/);
    const borrowed = { ...forms.find(form => form.formId === 'heart'), formId };
    assert.ok(getMathFacts(number, borrowed).every(fact => !theme.test(fact)));
    const recolored = { ...arrangement, cells: arrangement.cells.map(c => ({ ...c, color: 'black' })) };
    assert.ok(getMathFacts(number, recolored).every(fact => !theme.test(fact)));
  }
});

test('Eighty-One through Ninety count the rows and columns in their illustrated shapes', () => {
  for (const number of [82, 83, 86, 87, 89]) {
    const text = chooseRemark(number, { math: true, shape: true }).text;
    assert.equal(text, `I have 8 columns of 10 and ${number - 80} more. 80 + ${number - 80} = ${number}!`);
    checkMathFact(text, number);
  }
  assert.ok(getMathFacts(81).includes('I am a 9 by 9 square!'));
  assert.ok(getMathFacts(84).includes('I am a 7 by 12 rectangle!'));
  assert.ok(getMathFacts(85).includes('I am a 5 by 17 rectangle!'));
  assert.ok(getMathFacts(88).includes('I am an 8 by 11 rectangle!'));
  assert.ok(getMathFacts(90).includes('I am a 9 by 10 rectangle!'));
});

test('Ninety-One through One Hundred count the cubes in each illustrated arrangement', () => {
  for (const [n, width, height] of [[91,7,13], [92,4,23], [95,5,19], [96,8,12], [98,7,14], [100,10,10]]) {
    assert.ok(getMathFacts(n).includes(`I am ${width === 8 ? 'an' : 'a'} ${width} by ${height} ${width === height ? 'square' : 'rectangle'}!`));
  }
  assert.ok(getMathFacts(93).includes('I have 90 blocks with 3 on top. 90 + 3 = 93!'));
  assert.ok(getMathFacts(94).includes('I have 90 blocks with 4 on top. 90 + 4 = 94!'));
  assert.ok(getMathFacts(97).includes('I have 9 columns of 10 and 7 more. 90 + 7 = 97!'));
  assert.ok(getMathFacts(99).includes('One corner missing from my square! 100 - 1 = 99.'));
  assert.ok(getMathFacts(100).includes('100 is a square number: 10 × 10 = 100.'));
  assert.ok(getMathFacts(100).includes('100 is 10 tens and 0 ones.'));
  const stairs = getCharacterArrangements(91).find(f => f.formId === 'stairs-up');
  const text = chooseRemark(91, { math: true, shape: true, arrangement: stairs }).text;
  assert.match(text, /13 steps.*= 91/);
  checkMathFact(text, 91, stairs);
});

test('the new friends teach place value and count the blocks in their pictured designs', () => {
  assert.ok(getMathFacts(100).includes('100 is 1 hundred, 0 tens and 0 ones.'));
  assert.ok(getMathFacts(101).includes('101 is 1 hundred, 0 tens and 1 one.'));
  assert.ok(getMathFacts(110).includes('110 is 1 hundred, 1 ten and 0 ones.'));
  for (const number of [101, 103, 106, 107, 109]) {
    const text = chooseRemark(number, { math: true, shape: true }).text;
    assert.match(text, /^My 10 by 10 square/);
    checkMathFact(text, number);
  }
  for (const [number, width, height] of [[102, 6, 17], [104, 8, 13], [108, 6, 18], [110, 10, 11]]) {
    const text = chooseRemark(number, { math: true, shape: true }).text;
    assert.ok(text.endsWith(width + ' by ' + height + ' rectangle!'));
    checkMathFact(text, number);
  }
  assert.match(chooseRemark(105, { math: true, shape: true }).text, /^My 14 steps.*= 105 blocks\.$/);
});

test('each signature model describes a real feature of its cubes, from a flat cap to piano keys', () => {
  for (const [number, [formId, pattern]] of modelDetails) {
    const arrangement = nextPlayForm(number, specialShapes.get(number)[0]);
    assert.equal(arrangement.formId, formId);
    const { text } = chooseRemark(number, { math: true, shape: true, arrangement });
    assert.match(text, pattern);
    assert.doesNotMatch(toSpokenMath(text), /[×+=]/);
    checkModelDetail(text, number, arrangement);
    const borrowed = { ...startingForm(number), formId };
    assert.ok(getMathFacts(number, borrowed).every(fact => !pattern.test(fact)));
  }
});

test('three-dimensional builds show how four layers of 25 make a hundred before the extras', () => {
  for (let number = 101; number <= 110; number++) {
    const arrangement = getCharacterArrangements(number).find(form => form.formId === 'elephant');
    const context = { math: true, shape: true, arrangement };
    const { text } = chooseRemark(number, context);
    assert.ok(text.startsWith('Little elephant! Four layers of 25'));
    checkMathFact(text, number, arrangement);
    const next = chooseRemark(number, { ...context, lastText: text });
    assert.ok(next.text.includes('front layer'));
    checkMathFact(next.text, number, arrangement);
  }
});

test('named pictures and sculptures count the grid or visible front layer without trusting a borrowed title', () => {
  for (const [number, family] of [
    [3, 'invention'], [31, 'funny'], [81, 'sculpture'], [90, 'picture'], [94, 'picture'], [100, 'invention'],
  ]) {
    const forms = getCharacterArrangements(number);
    const form = forms.find(f => f.family === family && getMathFacts(number, f).some(text => text.startsWith(f.label + '!')));
    assert.ok(form, `${number} should have a measured ${family}`);
    const text = chooseRemark(number, { math: true, shape: true, arrangement: form }).text;
    assert.ok(text.startsWith(form.label + '!'));
    checkMathFact(text, number, form);
    const borrowed = { ...forms[0], family, formId: form.formId, label: form.label };
    assert.ok(!getMathFacts(number, borrowed).includes(text));
  }
});

test('every nonnegative addition split and varied exact operations are selectable', () => {
  for (const { number } of CHARACTERS) {
    const facts = getMathFacts(number);
    for (let a = 0; a <= number; a++) {
      const line = `${a} + ${number - a} = ${number}.`, index = facts.indexOf(line);
      assert.ok(index >= 0, line);
      assert.equal(chooseRemark(number, { math: true }, () => (index + .5) / facts.length).text, line);
    }
    if (number) for (let part = 1; part <= 10; part++) {
      assert.ok(facts.includes(`${number + part} - ${part} = ${number}.`));
      assert.ok(facts.includes(`${number * part} divided by ${part} is ${number}.`));
    }
  }
  assert.ok(getMathFacts(30).includes('11 + 19 = 30.'));
  assert.ok(getMathFacts(30).includes('10 + 20 = 30.'));
  assert.ok(getMathFacts(30).includes('19 + 11 = 30.'));
});

test('mutable cubes get fresh measurements, even inside a frozen shape wrapper', () => {
  const cells = Object.freeze(CHARACTERS.find(friend => friend.number === 64).cells.map(cell => ({ ...cell })));
  const arrangement = Object.freeze({ number: 64, cells });
  assert.ok(getMathFacts(64, arrangement).includes('I am an 8 by 8 square!'));
  for (let i = 0; i < cells.length; i++) {
    Object.assign(cells[i], { x: i % 4, y: Math.floor(i / 4) % 4, z: Math.floor(i / 16) });
  }
  const facts = getMathFacts(64, arrangement);
  assert.ok(!facts.includes('I am an 8 by 8 square!'));
  assert.ok(facts.includes('I am a 4 by 4 by 4 cube!'));
});

test('every real arrangement teaches its current orientation without stale original-shape claims', () => {
  let formsChecked = 0;
  for (const character of CHARACTERS) {
    for (const arrangement of getCharacterArrangements(character.number)) {
      const facts = getMathFacts(character.number, arrangement);
      assert.ok(Object.isFrozen(facts));
      for (const text of facts) {
        assert.ok(text.length <= 70, text);
        checkMathFact(text, character.number, arrangement);
      }
      if (arrangement.formId === 'original') {
        assert.deepEqual(facts, getMathFacts(character.number), 'the default API must keep original-shape compatibility');
      } else if (arrangement.depth === 1 && arrangement.width * arrangement.height === character.number) {
        const { width, height } = arrangement;
        assert.deepEqual(facts.filter(text => text.startsWith('I am ')), [`I am ${[8,11,18].includes(width) || /^8\d$/.test(width) ? 'an' : 'a'} ${width} by ${height} ${width === height ? 'square' : 'rectangle'}!`]);
        assert.ok(facts.every(text => !text.startsWith('My ')), 'a rectangle must not describe original steps or holes');
        assert.ok(facts.every(text => !/^I am .* cube!$/.test(text)), 'a flattened 27 must not call its current body a cube');
      } else {
        assert.ok(facts.every(text => !/^I am an? \d+ by \d+ (square|rectangle)!$/.test(text)), 'irregular or deep shapes must not claim their bounding rectangle is full');
        if (isConnected(arrangement.cells)) assert.ok(facts.includes(`My ${character.number} blocks form one connected shape.`)
          || facts.some(text => /^I am .* (cube|cuboid)!$/.test(text)), 'connected irregular and solid variants get a truthful current-shape fact');
      }
      for (const emotion of moods) for (let index = 0; index < facts.length; index++) {
        const sample = (index + .5) / facts.length;
        const context = { math: true, arrangement, emotion, place: 'summit' };
        const first = chooseRemark(character.number, context, () => sample);
        assert.equal(first.text, facts[index]);
        assert.equal(first.emotion, emotion); assert.equal(first.kind, 'math');
        const second = chooseRemark(character.number, { ...context, lastText: first.text }, () => sample);
        assert.notEqual(second.text, first.text);
        assert.ok(facts.includes(second.text));
      }
      formsChecked++;
    }
  }
  assert.ok(formsChecked > 150, 'cover every original and both rectangle orientations');
});

test('connected and disconnected irregular arrangements are judged by cells rather than shape labels', () => {
  const cells = [
    ...Array.from({ length: 16 }, (_, x) => ({ x, y: 0, z: 0 })),
    ...Array.from({ length: 15 }, (_, i) => ({ x: 0, y: i + 1, z: 0 })),
  ];
  const irregular = { number: 31, width: 16, height: 16, depth: 1, cells, shapeKind: 'rectangle', formId: 'crazy:test' };
  const facts = getMathFacts(31, irregular);
  assert.ok(facts.includes('My 31 blocks form one connected shape.'));
  assert.ok(facts.every(text => !text.startsWith('I am ')));
  assert.ok(facts.includes('I can arrange into a 1 by 31 rectangle!'));
  for (const text of facts) checkMathFact(text, 31, irregular);

  const deepCells = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) deepCells.push({ x, y, z });
  for (let i = 0; i < 5; i++) deepCells.push({ x: 3, y: i % 3, z: Math.floor(i / 3) });
  const deep = { number: 32, cells: deepCells, width: 4, height: 3, depth: 3, shapeKind: 'crazy' };
  assert.ok(getMathFacts(32, deep).includes('My 32 blocks form one connected shape.'));
  assert.ok(getMathFacts(32, deep).every(text => !text.startsWith('I am ')));
  for (const text of getMathFacts(32, deep)) checkMathFact(text, 32, deep);

  const disconnected = { number: 31, shapeKind: 'crazy', cells: Array.from({ length: 31 }, (_, i) => ({ x: i, y: i, z: 0 })) };
  assert.ok(getMathFacts(31, disconnected).every(text => !text.startsWith('I am ') && !text.startsWith('My ')), 'corner contacts must not masquerade as a connected body');
  assert.ok(getMathFacts(31, disconnected).includes('30 + 1 = 31.'));
});

test('fresh crazy shapes retain truthful and speakable math across every character and multiple seeds', () => {
  const depths = new Set();
  for (const { number } of CHARACTERS) for (const seed of [0, 1, 'seaside', 'a new shape']) {
    const arrangement = createCrazyArrangement(number, seed), facts = getMathFacts(number, arrangement);
    depths.add(arrangement.depth);
    if (number >= 3) {
      assert.ok(facts.includes(`My ${number} blocks form one connected shape.`));
      assert.ok(facts.every(text => !text.startsWith('I am ')), 'a crazy outline must not claim to be a complete rectangle or cube');
    }
    for (const text of facts) {
      assert.ok(text.length <= 70, text);
      checkMathFact(text, number, arrangement);
      const spoken = toSpokenMath(text);
      assert.ok(spoken.length > 0);
      assert.doesNotMatch(spoken, /[×+÷=]|\d\s*[-−]\s*\d/, 'all written arithmetic must pass through the existing spoken-math normalizer');
      if (text.includes('×')) assert.ok(spoken.includes('times'));
      if (text.includes('=')) assert.ok(spoken.includes('equals'));
    }
    const chosen = chooseRemark(number, { math: true, arrangement, emotion: 'curious' }, () => .5);
    assert.ok(facts.includes(chosen.text)); assert.equal(chosen.kind, 'math');
  }
  assert.ok(depths.has(1) && depths.has(2) && depths.has(3), 'exercise planar shapes and both generated depth ranges');
});

test('rotated rectangles, flattened cubes, and changed stairs/frame keep only truthful shape facts', () => {
  const form = (number, width, height) => getCharacterArrangements(number).find(shape => shape.width === width && shape.height === height && shape.depth === 1);
  assert.ok(getMathFacts(12, form(12, 4, 3)).includes('I am a 4 by 3 rectangle!'));
  assert.ok(!getMathFacts(12, form(12, 4, 3)).includes('I am a 3 by 4 rectangle!'));
  assert.ok(getMathFacts(15, form(15, 3, 5)).every(text => !text.includes('steps have')));
  assert.ok(getMathFacts(27, form(27, 9, 3)).includes('I am a 9 by 3 rectangle!'));
  assert.ok(!getMathFacts(27, form(27, 9, 3)).includes('I am a 3 by 3 by 3 cube!'));
  assert.ok(getMathFacts(27, form(27, 9, 3)).includes('27 is a cube number: 3 × 3 × 3 = 27.'), 'being a cube number does not depend on the current shape');
  assert.ok(getMathFacts(28, form(28, 4, 7)).every(text => !/frame|holes/.test(text)));
  assert.ok(getMathFacts(28, form(28, 4, 7)).includes('33 - 5 = 28.'), 'ordinary subtraction remains true after the frame changes shape');
});

test('solid cuboids teach their actual three dimensions and omit claims for hollow or mislabeled bodies', () => {
  const cuboid = getCharacterArrangements(60).find(form => form.width === 3 && form.height === 4 && form.depth === 5);
  assert.ok(cuboid, 'Sixty needs its three-by-four-by-five solid transformation');
  const facts = getMathFacts(60, cuboid);
  assert.ok(facts.includes('I am a 3 by 4 by 5 cuboid!'));
  assert.ok(facts.includes('3 × 4 × 5 = 60.'));
  assert.ok(facts.every(text => !/^I am .* (rectangle|cube)!$/.test(text)));
  for (const text of facts) checkMathFact(text, 60, cuboid);
  assert.equal(toSpokenMath('3 × 4 × 5 = 60.'), '3 times 4 times 5 equals 60.');
  const translated = { ...cuboid, width: 99, height: 99, depth: 99,
    cells: cuboid.cells.map(cell => ({ ...cell, x: cell.x + 10, y: cell.y - 8, z: cell.z + 7 })) };
  assert.deepEqual(getMathFacts(60, translated), facts, 'occupied cubes, rather than labels, determine dimensions');
  const incomplete = { ...cuboid, cells: cuboid.cells.map((cell, index) => index ? cell : { ...cell, x: 30 }) };
  assert.ok(getMathFacts(60, incomplete).every(text => !text.includes('cuboid') && text !== '3 × 4 × 5 = 60.'));
  assert.ok(getMathFacts(60).includes('I am a 6 by 10 rectangle!'), 'the original Sixty remains flat');
  assert.ok(getMathFacts(27).includes('I am a 3 by 3 by 3 cube!'), 'equal dimensions keep the cube name');
});

test('malformed current arrangements omit shape claims instead of reverting to the original body', () => {
  const original = CHARACTERS.find(character => character.number === 27);
  const malformed = [null, {}, { cells: [] }, { ...original, number: 26 },
    { ...original, cells: original.cells.map(() => original.cells[0]) },
    { ...original, cells: original.cells.map((cell, index) => index ? cell : null) },
    { ...original, cells: original.cells.map((cell, index) => index ? cell : { ...cell, z: NaN }) },
    { ...original, cells: original.cells.map((cell, index) => index ? cell : { ...cell, x: 1e15 }) }];
  for (const arrangement of malformed) {
    const facts = getMathFacts(27, arrangement);
    assert.ok(facts.includes('54 divided by 2 is 27.'));
    assert.ok(facts.every(text => !text.startsWith('I am ') && !text.startsWith('My ')));
  }
});

test('the character range follows the data and invalid inputs safely fall back to One', () => {
  const highest = CHARACTERS.at(-1).number;
  assert.equal(highest, 110);
  assert.equal(CHARACTERS.length, 111);
  assert.deepEqual(getMathFacts(CHARACTERS.length), getMathFacts(1), 'cast length is not the highest number');
  assert.ok(getMathFacts(highest).includes(`I have ${highest} equal blocks.`));
  assert.deepEqual(getMathFacts(String(highest)), getMathFacts(highest));
  assert.notEqual(chooseRemark(highest, {}, () => 0).text, chooseRemark(1, {}, () => 0).text);
  for (const invalid of [-1, highest + 1, 1.5, NaN, Infinity, -Infinity, undefined, null, '', '   ', '\n\t', 'not a number', true, {}, [], Symbol('invalid')]) {
    assert.deepEqual(getMathFacts(invalid), getMathFacts(1));
    assert.deepEqual(chooseRemark(invalid, {}, () => 0), chooseRemark(1, {}, () => 0));
    assert.deepEqual(chooseRemark(invalid, { math: true }, () => .5), chooseRemark(1, { math: true }, () => .5));
  }
});

test('math mode guarantees a fact, preserves every emotion, and avoids repetition', () => {
  for (const { number } of CHARACTERS) {
    const facts = getMathFacts(number);
    for (const emotion of moods) for (const place of [undefined, ...places]) {
      for (let index = 0; index < facts.length; index++) {
        const sample = (index + .5) / facts.length;
        const context = { math: true, emotion, place, moving: true, nearbyName: 'Twenty' };
        const first = chooseRemark(number, context, () => sample);
        assert.equal(first.kind, 'math');
        assert.equal(first.emotion, emotion);
        assert.equal(first.text, facts[index]);
        const second = chooseRemark(number, { ...context, lastText: first.text }, () => sample);
        assert.equal(second.kind, 'math');
        assert.equal(second.emotion, emotion);
        assert.ok(facts.includes(second.text));
        assert.notEqual(first.text, second.text);
      }
    }
  }
});

test('math mode is opt-in, deterministic, and has a safe unknown-number fallback', () => {
  const context = Object.freeze({ math: true, emotion: 'curious', place: 'summit', lastText: 'old fact' });
  assert.deepEqual(chooseRemark(20, context, () => .6), chooseRemark(20, context, () => .6));
  assert.deepEqual(chooseRemark(20, context, () => NaN), chooseRemark(20, context, () => 0));
  assert.deepEqual(getMathFacts(CHARACTERS.length), getMathFacts(1));
  assert.deepEqual(chooseRemark(CHARACTERS.length, { math: true }, () => 0), chooseRemark(1, { math: true }, () => 0));
  const ordinary = chooseRemark(20, { emotion: 'curious', place: 'summit' }, () => 0);
  assert.equal(ordinary.kind, undefined);
  assert.match(ordinary.text, /summit|deck/i);
  assert.deepEqual(ordinary, chooseRemark(20, { math: false, emotion: 'curious', place: 'summit' }, () => 0));
});
