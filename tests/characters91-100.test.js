import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3 } from '../dist/vendor/three.module.js';
import { getCharacterDefinition as original } from '../dist/character-data.js';
import { createCharacter, getCharacterFaceLayout } from '../dist/characters3d.js';
import { getCharacterArrangements as poses, createCrazyArrangement } from '../dist/arrangements.js';

const positions = n => original(n).cells.slice(90).map(c=>[c.x,c.y]);
const cells = (count,position) => Array.from({length:count},(_,i)=>position(i));

test('nine silver tens with the pictured ones, then a ten-by-ten red square', () => {
  for (let n=91;n<100;n++) {
    const body=original(n).cells;
    const shades=new Set(body.slice(0,90).map(c=>c.color));
    assert.equal(shades.size,3);
    for(const shade of shades)assert.equal(body.slice(0,90).filter(c=>c.color===shade).length,30);
    assert.equal(body.length,n);
    assert.ok(body.slice(90).every(c=>!shades.has(c.color)));
  }
  assert.deepEqual(positions(91),[[3,11]]);
  assert.deepEqual(positions(92),[[1,11],[2,11]]);
  assert.deepEqual(positions(93),cells(3,i=>[i+3,10]));
  assert.deepEqual(positions(94),cells(4,i=>[i+3,9]));
  assert.deepEqual(positions(95),cells(5,i=>[i,18]));
  assert.deepEqual(positions(96),cells(6,i=>[i+1,6]));
  assert.deepEqual(positions(97),cells(7,i=>[9,i]));
  assert.equal(new Set(original(97).cells.slice(90).map(c=>c.color)).size,7);
  assert.deepEqual(positions(98),cells(8,i=>[5+i%2,10+Math.floor(i/2)]));
  assert.deepEqual(positions(99),cells(9,i=>[9,i]));
  assert.equal(original(99).cells.some(c=>c.x===9&&c.y===9),false);
  const hundred=original(100);
  assert.equal(hundred.name,'One Hundred');
  assert.deepEqual([hundred.width,hundred.height,hundred.cells.length],[10,10,100]);
  assert.ok(hundred.cells.every(c=>c.color==='#ff777c'));
});

const details = {
  91:{'silver top hat':1,'rainbow bow tie':1,'gold mask trim':2},
  92:{notebook:1,pencil:1,mortarboard:2},
  93:{'red sash':1,'red mitten':2},
  94:{'flower pin':2,'trefoil blade':3},
  95:{'pink paw pin':1,'silver round frame':2},
  96:{'silver portrait frame':2,'violet boot cuff':2},
  97:{'gold medal':1,'woven green hat':1},
  98:{'pink ribbon':1,'ribbon edge':2},
  99:{'silver necktie':1,'brass glasses hinge':2},
  100:{'hundred eye frame':1,'hundred eye white':1},
};
const pins=['rainbow bow tie','red sash','yellow trefoil badge','flower pin','pink paw pin','gold medal','pink ribbon','silver necktie'];

test('costumes and expressions fit on portraits, towers, pictures, thin rows, solids and random forms',()=>{
  for(let n=91;n<=100;n++){
    const forms=poses(n);
    const examples=new Set([forms[0],forms[1],...forms.filter(f=>f.width===1||f.height===1||f.shapeKind==='cuboid'),
      forms.find(f=>f.depth>1),createCrazyArrangement(n,n)]);
    for(const definition of examples){
      if(!definition)continue;
      const model=createCharacter(n,{definition});
      const label=n+'/'+definition.formId;
      for(const [name,count] of Object.entries(details[n])) {
        assert.equal(model.root.getObjectsByProperty('name',name).length,count,label+' '+name);
      }
      const face=new Box3().setFromObject(model.face);
      assert.ok(face.min.x>=-definition.width/2&&face.max.x<=definition.width/2,label);
      assert.ok(face.min.y>.3&&face.max.y<definition.height+.4,label);
      if(definition.width===1&&definition.height===n){
        const ridges=model.body.getObjectByName('ten group borders');
        assert.equal(ridges.count,18,label+' has nine ten-boundary seams on each side');
        assert.equal(ridges.material.color.getHexString(),n===100?'921932':'424f63');
      }
      const occupied=[face];
      for(const name of pins){
        for(const obj of model.root.getObjectsByProperty('name',name)){
          const area=new Box3().setFromObject(obj);
          assert.ok(occupied.every(bounds=>!bounds.intersectsBox(area)),label+' '+name);
          occupied.push(area);
        }
      }
      for(const emotion of ['happy','excited','surprised','curious','sleepy','sad']) {
        model.update(.016,{time:1,emotion,moving:true});
        const expression=model.face.getObjectByName('expression '+emotion);
        assert.ok(expression.visible,label+'/'+emotion);
        const expected=emotion==='excited'?0:n===100?1:2;
        assert.equal(expression.getObjectsByProperty('name','pupil').length,expected,label+'/'+emotion);
      }
      model.dispose();
    }
  }
});

test('the faces of toy animals sit on the heads, clear of wings, shells and tails',()=>{
  const heads={duck:[5.5,4.5],turtle:[9,3],bird:[6,5.2],whale:[10.5,4.5],shark:[6.8,2.5]};
  for(let n=91;n<=100;n++)for(const form of poses(n)){
    const target=heads[form.formId];
    if(!target)continue;
    const face=getCharacterFaceLayout(n,form);
    const x=face.x+form.width/2,y=(face.eyeY+face.mouthY)/2-.35;
    assert.ok(Math.hypot(x-target[0],y-target[1])<1,n+'/'+form.formId);
  }
});

test('One Hundred has a single large eye and room for all three digits on the plaque',()=>{
  const model=createCharacter(100);
  const eye=new Box3().setFromObject(model.face.getObjectByName('hundred eye frame'));
  assert.ok(eye.max.x-eye.min.x>3.5);
  const label=model.root.getObjectByName('number 100');
  const plaque=new Box3().setFromObject(label.getObjectByName('number plaque'));
  const strokes=label.children.filter(c=>c.name!=='number plaque');
  assert.ok(strokes.length>=3);
  for(const digit of strokes){
    const box=new Box3().setFromObject(digit);
    assert.ok(box.min.x>plaque.min.x&&box.max.x<plaque.max.x);
    assert.ok(box.min.y>plaque.min.y&&box.max.y<plaque.max.y);
  }
  model.dispose();
  const digits=createCharacter(100,{definition:poses(100).find(f=>f.formId==='hundred')});
  assert.ok(digits.root.userData.faceCell.y>=9);
  assert.ok(digits.root.userData.faceCell.x>=6&&digits.root.userData.faceCell.x<=9);
  digits.dispose();
});
