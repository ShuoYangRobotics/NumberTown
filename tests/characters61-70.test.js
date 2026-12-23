import test from 'node:test';
import assert from 'node:assert/strict';
import { getCharacterDefinition } from '../dist/character-data.js';
import { createCharacter } from '../dist/characters3d.js';
import { createCrazyArrangement, getCharacterArrangements } from '../dist/arrangements.js';

const accessories = {
  61: { 'blue diamond lens': 1, 'red diamond lens': 1 },
  62: { 'silver calendar ring': 4 },
  63: { 'striped gray trilby': 1, 'rainbow headband stripe': 7 },
  64: { 'green square glasses': 2 },
  65: { 'purple miniature hat': 1, 'blue bow tie': 1 },
  66: { 'white staircase superhero mask': 2 },
  67: { 'cowboy hat': 1 },
  68: { 'magenta stitch': 7, 'tall violet glasses': 2 },
  69: { 'black bow tie': 2 },
  70: { 'rainbow plume': 7, 'golden rainbow glasses': 2 },
};

test('the purple sixties keep their sixty cubes and their colored ones in the reference positions', () => {
  const accents = n => getCharacterDefinition(n).cells.filter(c => c.color !== '#a56be8');
  const positions = n => accents(n).map(({x,y}) => [x,y]);
  for(let n=61;n<=69;n++) assert.equal(accents(n).length,n-60);
  const diamond = getCharacterDefinition(61);
  assert.ok(diamond.cells.every(({x,y})=>Math.abs(x-5)+Math.abs(y-5)<=5));
  assert.deepEqual(positions(61),[[5,5]]);
  assert.deepEqual(positions(62),[[2,10],[3,10]]);
  assert.deepEqual(positions(63),[[2,4],[3,4],[4,4]]);
  assert.deepEqual(positions(64),[[3,3],[4,3],[3,4],[4,4]]);
  const steps = getCharacterDefinition(65).cells;
  assert.deepEqual([0,1,2,3,4].map(x=>steps.filter(c=>c.x===x).length),[11,12,13,14,15]);
  assert.ok(accents(65).every(c=>c.x===4&&c.y>=10));
  assert.ok(accents(66).every(c=>c.y===10));
  assert.ok(accents(67).every(c=>c.x===6&&c.y<=6));
  assert.equal(new Set(accents(67).map(c=>c.color)).size,7);
  assert.ok(accents(68).every(c=>c.y>=15));
  assert.ok(accents(69).every(c=>c.y>=10&&c.y<=12));
  const stripes=getCharacterDefinition(70).cells;
  assert.equal(new Set(stripes.map(c=>c.color)).size,7);
  for(let x=0;x<7;x++)assert.equal(new Set(stripes.filter(c=>c.x===x).map(c=>c.color)).size,1);
});

test('each new friend keeps its signature details on original, featured, solid, one-row and random forms', () => {
  for(let n=61;n<=70;n++){
    const forms=getCharacterArrangements(n);
    const examples=new Set([forms[0],forms[1],...forms.filter(f=>f.depth>1&&f.width*f.height*f.depth===n||f.height===1),createCrazyArrangement(n,715*n)]);
    for(const definition of examples){
      const model=createCharacter(n,{definition});
      const names=new Map();
      let stripedArms=0;
      model.root.traverse(o=>{
        names.set(o.name,(names.get(o.name)??0)+1);
        if(o.userData.rainbowStripes===7)stripedArms++;
      });
      const label=n+'/'+definition.formId;
      for(const [name,count] of Object.entries(accessories[n]))assert.equal(names.get(name),count,label+' '+name);
      if(n===63||n===70)assert.equal(stripedArms,2,label);
      assert.equal(names.get('walking shoe'),2,label);
      assert.equal(model.root.userData.armAttachments.length,2,label);
      for(const mood of ['happy','excited','curious','surprised','sleepy','sad']){
        model.setEmotion(mood);
        model.update(.016,{time:.5,moving:true});
        assert.equal(model.face.children.filter(c=>c.name.startsWith('expression ')&&c.visible).length,1,label);
      }
      model.dispose();
    }
  }
});
