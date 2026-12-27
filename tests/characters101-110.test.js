import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Matrix4 } from '../dist/vendor/three.module.js';
import { getCharacterDefinition as original } from '../dist/character-data.js';
import { createCharacter, getCharacterFaceLayout } from '../dist/characters3d.js';
import { createCrazyArrangement, getCharacterArrangements as poses } from '../dist/arrangements.js';

const tips=n=>original(n).cells.slice(100);
const positions=n=>tips(n).map(({x,y})=>[x,y]);
const cells=(count,point)=>Array.from({length:count},(_,i)=>point(i));

test('the illustrated portraits keep one red hundred and all their colored cubes',()=>{
  const dimensions=[[10,11],[6,17],[10,11],[8,13],[14,14],[10,11],[10,11],[6,18],[10,13],[10,11]];
  for(let n=101;n<=110;n++){
    const body=original(n);
    assert.equal(body.cells.length,n);
    assert.deepEqual([body.width,body.height],dimensions[n-101]);
    assert.ok(body.cells.slice(0,100).every(c=>c.color===original(100).color));
    assert.ok(tips(n).every(c=>c.color!==body.color));
  }
  assert.deepEqual(positions(101),[[9,10]]);
  assert.deepEqual(positions(102),[[2,8],[3,8]]);
  assert.deepEqual(positions(103),cells(3,i=>[7+i,10]));
  assert.deepEqual(positions(104),cells(4,i=>[2+i,6]));
  assert.deepEqual(positions(105),cells(5,i=>[13,9+i]));
  for(let x=0;x<14;x++)assert.equal(original(105).cells.filter(c=>c.x===x).length,x+1);
  assert.deepEqual(positions(106),cells(6,i=>[i,10]));
  assert.deepEqual(positions(107),cells(7,i=>[i+3,10]));
  assert.equal(new Set(tips(107).map(c=>c.color)).size,7);
  assert.deepEqual(positions(108),cells(8,i=>[2+i%2,7+Math.floor(i/2)]));
  assert.deepEqual(positions(109),cells(9,i=>[7+i%3,10+Math.floor(i/3)]));
  assert.equal(new Set(tips(109).map(c=>c.color)).size,3);
  assert.deepEqual(positions(110),cells(10,i=>[i,10]));
  assert.ok(tips(110).every(c=>c.color==='#fffaf1'));
});

const details={
  101:{'mortarboard':1,'button nose':1,tassel:1},
  102:{'baseball cap':1,'gold coin':1,'visor reflection':2},
  103:{'microphone grille':3,'silver pendant':1},
  104:{'magician hat':1,'green cape':1,'red and green bow tie':1},
  105:{'rainbow badges':1,'climbing boot':2,'green summit mask':4},
  106:{'racing band':1,'racing number':1},
  107:{'purple flame':1,'flame bowl':1},
  108:{'bronze necklace':1,'amber clasp':1},
  109:{'silver glasses trim':2,'silver star pin':1},
  110:{whisker:6,'red boot':2,'white sock':2},
};

test('costumes and expressions fit the portraits, signatures, sculptures, towers, flat rows and random shapes',()=>{
  for(let n=101;n<=110;n++){
    const forms=poses(n);
    const examples=[...forms.slice(0,3),forms.find(f=>f.width===1&&f.height===n),
      forms.find(f=>f.height===1&&f.width===n),createCrazyArrangement(n,n)];
    for(const definition of examples){
      const model=createCharacter(n,{definition}),label=n+'/'+definition.formId;
      const face=new Box3().setFromObject(model.face);
      assert.ok(face.min.x>=-definition.width/2&&face.max.x<=definition.width/2,label);
      assert.ok(face.min.y>.3&&face.max.y<definition.height+.4,label);
      for(const [name,count] of Object.entries(details[n])){
        assert.equal(model.root.getObjectsByProperty('name',name).length,count,label+' '+name);
      }
      if(definition.width===1){
        assert.equal(model.radius,Math.hypot(.5,.5));
        assert.equal(model.body.getObjectByName('ten group borders').count,20);
      }
      const plaque=new Box3().setFromObject(model.root.getObjectByName('number '+n));
      for(const hat of ['mortarboard','magician hat','baseball cap']){
        const obj=model.root.getObjectByName(hat);
        if(!obj)continue;
        const bounds=new Box3().setFromObject(obj);
        assert.ok(!bounds.intersectsBox(face)&&!bounds.intersectsBox(plaque),label+' '+hat);
      }
      if(n===105){
        const badges=model.root.getObjectByName('rainbow badges');
        assert.equal(badges.userData.rainbows,15);
        assert.equal(badges.count,15*7);
        badges.geometry.computeBoundingBox();
        const matrix=new Matrix4();
        for(let i=0;i<badges.count;i++){
          badges.getMatrixAt(i,matrix);
          assert.ok(!face.intersectsBox(badges.geometry.boundingBox.clone().applyMatrix4(matrix)),label+' rainbow '+i);
        }
      }
      for(const emotion of ['happy','excited','curious','surprised','sleepy','sad']){
        model.update(.016,{time:1,moving:true,emotion});
        const visible=model.face.children.filter(c=>c.name.startsWith('expression ')&&c.visible);
        assert.equal(visible.length,1,label);
        assert.equal(visible[0].name,'expression '+emotion);
        assert.equal(visible[0].getObjectsByProperty('name','pupil').length,emotion==='excited'?0:2,label);
      }
      model.dispose();
    }
  }
});

test('the masks follow their new silhouettes and the heads of animals',()=>{
  const targets={microphone:[5.5,14.5],'giant-101':[9.5,1],'sand-timer':[6,7.5],whiskers:[6.5,4.5],
    giraffe:[5.25,6.5],owl:[2.5,4.6],elephant:[5,3.4]};
  for(let n=101;n<=110;n++)for(const form of poses(n)){
    const target=targets[form.formId];
    if(!target)continue;
    const f=getCharacterFaceLayout(n,form);
    const x=f.x+form.width/2,y=(f.eyeY+f.mouthY)/2-.35;
    assert.ok(Math.hypot(x-target[0],y-target[1])<1.45,n+'/'+form.formId);
  }
});
