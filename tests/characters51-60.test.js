import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterDefinition } from '../dist/character-data.js';
import { createCharacter, getCharacterFaceLayout } from '../dist/characters3d.js';
import { createCrazyArrangement } from '../dist/arrangements.js';
import { Vector3 } from '../dist/vendor/three.module.js';

const key=cell=>`${cell.x},${cell.y},${cell.z??0}`;
const countName=(root,name)=>{let count=0;root.traverse(object=>{if(object.name===name)count++;});return count;};
const expectedShapes=[[3,17],[4,13],[5,11],[9,6],[10,10],[5,12],[3,19],[6,10],[5,13],[6,10]];

test('Fifty-One through Sixty keep exact connected cube totals and their reference silhouettes',()=>{
  for(let number=51;number<=60;number++){
    const data=getCharacterDefinition(number),occupied=new Set(data.cells.map(key));
    assert.equal(data.number,number);assert.equal(data.cells.length,number);assert.equal(occupied.size,number);
    assert.deepEqual([data.width,data.height],expectedShapes[number-51]);
    const reached=new Set([key(data.cells[0])]),pending=[data.cells[0]];
    for(let index=0;index<pending.length;index++)for(const[dx,dy,dz]of[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]){
      const cell=pending[index],next={x:cell.x+dx,y:cell.y+dy,z:(cell.z??0)+dz},id=key(next);
      if(occupied.has(id)&&!reached.has(id)){reached.add(id);pending.push(next);}
    }
    assert.equal(reached.size,number,`${number} has a detached cube`);
    if(number<60)assert.equal(data.cells.filter(cell=>cell.color===(number===55?'#a8e3f3':'#9be4eb')).length,50);
    else assert.ok(data.cells.every(cell=>cell.color==='#a56be8'));
    assert.ok(data.cells.every(cell=>!['#b0ed91','#69b95b'].includes(cell.color)));
    const model=createCharacter(number);let blocks=0;
    model.body.traverse(object=>{if(object.userData.unitBlock){blocks++;assert.deepEqual(object.scale.toArray(),[1,1,1]);assert.deepEqual(object.geometry.parameters,{width:1,height:1,depth:1,widthSegments:1,heightSegments:1,depthSegments:1});}});
    assert.equal(blocks,number);
    assert.equal(model.body.getObjectByName('raised golden unit grid').material.color.getHexString(),number===60?'7946b5':'478d98');
    model.dispose();
  }
  const fiftyFive=getCharacterDefinition(55);for(let x=0;x<10;x++)assert.equal(fiftyFive.cells.filter(cell=>cell.x===x).length,x+1);
  const notch=new Set(getCharacterDefinition(58).cells.map(key));assert.ok(!notch.has('2,9,0')&&!notch.has('3,9,0'));
  const magnet=getCharacterDefinition(59).cells.filter(cell=>cell.y>=10);
  assert.equal(magnet.length,9);assert.deepEqual(magnet.filter(cell=>cell.y>10).map(cell=>cell.x),[0,0,4,4]);
});

const accessories={
  51:{'colorful triangular sticker':7},
  52:{'black showtime top hat':1,'black jacket panel':2,'red showtime necktie':1},
  53:{'eye rim':2},
  54:{'blue rectangular game glasses':2,'grid and dice bow tie':1,'back checker game board':1,'back tic tac toe board':1,'bow tie checker square':9,'bow tie dice pip':6,'bow tie multiplication sign':1,'multiplication sign stroke':2},
  55:{'white staircase superhero mask':2,'red superhero mask border':2},
  56:{'magenta rainbow superhero mask':2,'rainbow mask spike':8},
  57:{'purple rainbow eye rim':2,'rainbow friend belt buckle':1},
  58:{'pink spectacle mask':2,'tiny tilted cyan hat':1},
  59:{'red magnet pole cap':1,'blue magnet pole cap':1,'magnet eye band':2,'positive pole horizontal':1,'positive pole vertical':1,'negative pole sign':1},
  60:{'external red eye rim':2,'red external eyelash':8},
};

test('distinct accessories and expressions survive both a one-high row and a layered crazy shape',()=>{
  for(let number=51;number<=60;number++){
    const original=getCharacterDefinition(number);
    const row={...original,transformed:true,formId:'row-regression',width:number,height:1,depth:1,cells:original.cells.map((cell,index)=>({...cell,x:index,y:0,z:0}))};
    const crazy=createCrazyArrangement(number,6041+number);
    for(const definition of[original,row,crazy]){
      const model=createCharacter(number,{definition});
      for(const[name,expected]of Object.entries(accessories[number]))assert.equal(countName(model.root,name),expected,`${number}/${definition.formId??'original'}: ${name}`);
      assert.equal(model.root.userData.armAttachments.length,number===56?6:2);assert.equal(countName(model.root,'walking shoe'),2);
      for(const mood of['happy','excited','curious','surprised','sleepy','sad']){
        model.setEmotion(mood);assert.equal(model.face.children.filter(child=>child.name.startsWith('expression ')&&child.visible).length,1);
      }
      model.root.traverse(object=>{if(object.geometry)assert.ok(Array.from(object.geometry.getAttribute('position').array).every(Number.isFinite),`${number} ${object.name} has invalid geometry`);});
      if(definition.transformed){
        const face=getCharacterFaceLayout(number,definition),occupied=new Set(definition.cells.map(key));
        assert.ok(occupied.has(key(model.root.userData.faceCell)));
        assert.ok(face.eyeY>.35&&face.eyeY<definition.height+.35);
        assert.ok(face.mouthY>.35&&face.mouthY<definition.height+.35);
        assert.ok(Math.abs(model.root.userData.faceCenter.y-(.35+definition.height/3))<1.1,`${number}: face remains near the lower third`);
        for(const attachment of model.root.userData.armAttachments)assert.ok(occupied.has(key(attachment.cell)));
        model.root.traverse(object=>{if(object.userData.attachedCell)assert.ok(occupied.has(key(object.userData.attachedCell)),`${number} accessory is attached to a cube`);});
      }
      model.dispose();
    }
  }
});

test('Sixty has eyes outside the purple body and Fifty-Six animates all six independent arms',()=>{
  const sixty=createCharacter(60);sixty.root.updateMatrixWorld(true);
  const positions=[];sixty.face.traverse(object=>{if(object.name==='external red eye rim'){object.geometry.computeBoundingBox();positions.push(object.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(object.matrixWorld).x);}});
  assert.ok(positions[0]<-3&&positions[1]>3);
  const fiftySix=createCharacter(56);fiftySix.update(.016,{time:.5,moving:true});
  const arms=fiftySix.root.children.filter(child=>child.userData.armAttachment);assert.equal(arms.length,6);assert.ok(arms.every(arm=>arm.rotation.x!==0));
  sixty.dispose();fiftySix.dispose();
});
