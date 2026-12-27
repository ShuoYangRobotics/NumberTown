import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from '../dist/vendor/three.module.js';
import { createCharacter, getCharacterFaceLayout } from '../dist/characters3d.js';
import { getCharacterArrangements, createCrazyArrangement } from '../dist/arrangements.js';

const forms = getCharacterArrangements(80);
const named = (root, name) => root.getObjectsByProperty('name', name);

test('Eighty has a winged mask, raised octagonal 80, six waving arms and a flowing cape', () => {
  const hero = createCharacter(80);
  const { root } = hero;
  assert.deepEqual([hero.width, hero.height, hero.depth], [8, 10, 1]);
  assert.equal(named(root, 'tentacle').length, 6);
  assert.equal(named(root, 'walking shoe').length, 2);
  assert.equal(named(root, 'hero wristband').length, 1);
  assert.equal(named(root, 'superhero mask').length, 2);
  assert.equal(named(root, 'plum mask wing').length, 4);
  const badge = root.getObjectByName('Eighty octagonal chest badge');
  assert.ok(badge.position.y > 4 && badge.position.y < 5);
  assert.equal(badge.getObjectByName('octagonal frame').geometry.parameters.shapes.curves.length, 8);
  const eight = named(badge, 'badge eight'), zero = badge.getObjectByName('badge zero');
  assert.equal(eight.length, 2);
  for (const ring of eight) {
    assert.ok(new Box3().setFromObject(ring).max.x < new Box3().setFromObject(zero).min.x);
  }
  const arms = root.children.filter(child => child.userData.armAttachment);
  const rotations = arms.map(arm => arm.rotation.x);
  const cape = root.getObjectByName('Eighty flowing cape');
  const vertices = cape.geometry.getAttribute('position');
  const collar = vertices.getZ(0), hem = vertices.getZ(vertices.count - 1);
  hero.update(.1, { moving: true, time: .42 });
  assert.equal(vertices.getZ(0), collar);
  assert.ok(vertices.getZ(vertices.count - 1) < hem);
  const bounds = new Box3().setFromObject(cape);
  assert.ok(bounds.max.z < -.5 && bounds.min.y > 0);
  assert.ok(bounds.min.x < -4 && bounds.max.x > 4);
  assert.equal(arms.length, 6);
  arms.forEach((arm, i) => assert.notEqual(arm.rotation.x, rotations[i]));
  hero.dispose();
});

test('Eighty’s three hero poses use the pictured heads and existing cube limbs', () => {
  for (const [id, headX, eyeRow, arms] of [['robot',0,13,2], ['dinosaur',4,14,2], ['spider',0,12,6]]) {
    const definition = forms.find(form => form.formId === id);
    const hero = createCharacter(80, { definition }), { root } = hero;
    const face = getCharacterFaceLayout(80, definition);
    assert.equal(face.x, headX);
    assert.equal(Math.floor(face.eyeY - .35), eyeRow);
    assert.equal(named(root, 'tentacle').length, 0);
    assert.equal(named(root, 'block boot sole').length, 2);
    assert.equal(root.userData.armAttachments.length, arms);
    assert.equal(Boolean(root.getObjectByName('Eighty flowing cape')), id === 'spider');
    const boot = root.getObjectByName('block boot sole').parent;
    hero.update(.05, { moving: true, time: .1 });
    assert.notEqual(boot.position.z, 0);
    hero.dispose();
  }
});

test('the mask and badge stay visible without overlapping on every Eighty arrangement', () => {
  for (const definition of [...forms, createCrazyArrangement(80, 81), createCrazyArrangement(80, 615)]) {
    const hero = createCharacter(80, { definition });
    const badge = hero.root.getObjectByName('Eighty octagonal chest badge');
    assert.ok(badge, definition.formId);
    assert.ok(hero.face.getObjectByName('superhero mask'));
    hero.root.updateMatrixWorld(true);
    assert.ok(!new Box3().setFromObject(hero.face).intersectsBox(new Box3().setFromObject(badge)), definition.formId);
    hero.dispose();
  }
});
