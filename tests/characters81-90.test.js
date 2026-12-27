import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from '../dist/vendor/three.module.js';
import { getCharacterDefinition as original } from '../dist/character-data.js';
import { createCharacter } from '../dist/characters3d.js';
import { getCharacterArrangements as poses, createCrazyArrangement } from '../dist/arrangements.js';

const count = (model, name) => model.root.getObjectsByProperty('name', name).length;
const extras = n => original(n).cells.slice(80);
const accents = n => extras(n).map(({ x,y }) => [x,y]);

test('Eighty-One to Eighty-Nine use eight pink tens with the pictured ones, and Ninety uses three silver bands', () => {
  for (let n=81; n<90; n++) {
    const cells=original(n).cells;
    assert.equal(cells.length,n);
    assert.ok(cells.slice(0,80).every(c => c.color===original(80).color));
    assert.ok(extras(n).every(c => c.color!==original(80).color));
  }
  assert.deepEqual(accents(81),[[4,4]]);
  for (const n of [82,83,86,87,89]) assert.deepEqual(accents(n),Array.from({length:n-80},(_,y)=>[8,y]));
  assert.deepEqual(accents(84),[[3,4],[3,5],[3,6],[3,7]]);
  assert.deepEqual(accents(85),Array.from({length:5},(_,x)=>[x,0]));
  assert.equal(new Set(extras(87).map(c=>c.color)).size,7);
  assert.deepEqual(accents(88),Array.from({length:8},(_,x)=>[x,10]));
  assert.equal(new Set(extras(89).map(c=>c.color)).size,3);
  const shades = original(90).cells.map(c=>c.color);
  assert.equal(new Set(shades).size,3);
  for (let band=0;band<3;band++) assert.equal(new Set(shades.slice(30*band,30*band+30)).size,1);
});

test('the dark ten frames on Eighty-One and Eighty-Four outline eight connected groups of ten', () => {
  for (const n of [81,84]) {
    const cells=original(n).cells, groups=new Set(cells.filter(c=>c.ten).map(c=>c.ten));
    assert.equal(groups.size,8);
    for(const ten of groups) {
      const part=cells.filter(c=>c.ten===ten);
      const queue=part.splice(0,1);
      for(const cell of queue) for(let i=part.length-1;i>=0;i--) {
        if(Math.abs(part[i].x-cell.x)+Math.abs(part[i].y-cell.y)===1) queue.push(...part.splice(i,1));
      }
      assert.equal(queue.length,10);
      assert.equal(part.length,0);
    }
    const model=createCharacter(n);
    assert.equal(count(model,'ten group borders'),1);
    model.dispose();
  }
});

const details = {
  81:['square portrait frame',2], 82:['amber half moon',2], 83:['crown jewel',3],
  84:['rainbow sock stripe',14], 85:['shooting star',7], 86:['two-tone cap',2],
  87:['jester bell',3], 88:['pink hero wristband',1], 89:['round portrait frame',2],
  90:['silver pocket',1],
};
test('all ten characters retain their details in portrait, featured, tall, flat, layered and random arrangements', () => {
  for(let n=81;n<=90;n++){
    const forms=poses(n);
    const examples=new Set([forms[0],forms[1],...forms.filter(f=>f.height===1||f.width===1||f.shapeKind==='cuboid'),createCrazyArrangement(n,n)]);
    for(const definition of examples){
      const model=createCharacter(n,{definition});
      const [name,expected]=details[n], label=n+'/'+definition.formId;
      assert.equal(count(model,name),expected,label+' '+name);
      if(n===90)assert.equal(count(model,'silver hair'),3);
      if(n===84||n===87)assert.equal(model.root.getObjectsByProperty('name','arm').filter(a=>a.userData.rainbowStripes===7).length,n===84?2:1);
      if(n===88||n===89)assert.equal(count(model,'starburst mask'),4);
      if(definition.width===1&&definition.height===n){
        assert.equal(model.radius,Math.hypot(.5,.5));
        assert.equal(model.height,n);
        assert.equal(count(model,'ten group borders'),1);
        const bounds=new Box3().setFromObject(model.face);
        assert.ok(bounds.min.x>=-.5&&bounds.max.x<=.5,label);
      }
      for(const emotion of ['happy','excited','curious','surprised','sleepy','sad']){
        model.update(.016,{moving:true,emotion,time:.5});
        const visible=model.face.children.filter(child=>child.visible&&child.name.startsWith('expression '));
        assert.equal(visible.length,1,label);
        assert.equal(visible[0].name,'expression '+emotion);
      }
      model.dispose();
    }
  }
});

test('the faces of the octopus and whale sit on their heads', () => {
  const whale=createCharacter(85,{definition:poses(85).find(f=>f.formId==='whale')});
  const octopus=createCharacter(88,{definition:poses(88).find(f=>f.formId==='octopus')});
  assert.ok(whale.root.userData.faceCenter.x>2.5);
  assert.ok(octopus.root.userData.faceCenter.y>5.5);
  whale.dispose(); octopus.dispose();
});

test('the pocket and shooting stars stay clear of the face, even on a narrow prism or a stair', () => {
  for (const n of [85,90]) for (const definition of poses(n)) {
    const model=createCharacter(n,{definition});
    const face=new Box3().setFromObject(model.face);
    const props=model.root.getObjectsByProperty('name',n===85?'shooting star':'silver pocket');
    assert.equal(props.length,n===85?7:1);
    for (const prop of props) {
      assert.ok(!face.intersectsBox(new Box3().setFromObject(prop)),n+'/'+definition.formId);
    }
    model.dispose();
  }
});

test('picture arms reach out from the silhouette, away from interior holes', () => {
  for (let n=81;n<=90;n++) {
    const definition=poses(n)[1],model=createCharacter(n,{definition});
    for (const { cell,side } of model.root.userData.armAttachments) {
      assert.ok(!definition.cells.some(c => c.y===cell.y && side*(c.x-cell.x)>0),n+'/'+definition.formId);
    }
    model.dispose();
  }
});
