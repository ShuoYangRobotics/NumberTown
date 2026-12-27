import { writeFile } from 'node:fs/promises';
import { CHARACTERS } from '../dist/character-data.js';
import { playForms, formName } from '../dist/play-forms.js';

// Use the playable order, including the starting columns. Only curated /
// repeatable gallery entries count. Shift+T produces additional variations.
const rows = CHARACTERS.map(({number}) => {
  const forms = playForms(number);
  const deep = forms.filter(f=>f.depth>1).length;
  const inventions = forms.filter(f=>f.family==='invention');
  const pictures = forms.filter(f=>f.family==='sculpture'||f.family==='funny');
  const suggestions = [];
  function suggest(form) {
    if (form && !suggestions.includes(form)) suggestions.push(form);
  }
  if (number<=2) forms.forEach(suggest);
  else if (number===80 || number>=100) forms.slice(2,5).forEach(suggest);
  else if (number>=91) {
    forms.slice(2,4).forEach(suggest);
    suggest(pictures[number%pictures.length]);
  }
  else {
    if(number>=61) suggest(forms[2]);
    if(pictures.length) suggest(pictures[number%pictures.length]);
    for(let i=0;i<inventions.length&&suggestions.length<3;i++) {
      suggest(inventions[(number+i*Math.ceil(inventions.length/3))%inventions.length]);
    }
  }
  return {number,count:forms.length,deep,examples:suggestions.map(formName).join(' · ')};
});
const total=rows.reduce((sum,row)=>sum+row.count,0);
const lines = [
  '# NumberTown shape guide', '',
  'Press **Tab**, type a number and press **Enter**. Press **G** to pick a shape or **T** to try them in order. **V** brings back the tower.', '',
  'The gallery has **'+total.toLocaleString('en-US')+' entries** across '+rows.length+' characters. The last two count columns separate shapes that fit in one layer from those that extend into the third dimension. Different orientations count separately. Zero keeps its floating smile and One has one cube.', '',
  'From Three onward, try **Shift + T** for a random arrangement. Every cube stays connected to its neighbors by a face. Extra rolls do not count toward the gallery totals.', '',
  '| Number | Total | One layer | Multiple layers | Try these |',
  '| ---: | ---: | ---: | ---: | --- |',
  ...rows.map(({number,count,deep,examples})=>'| '+[number,count,number===0?'—':count-deep,deep,examples].join(' | ')+' |'),
  '', '[Playing guide](PLAYING.md) · [Back to NumberTown](../README.md)', '',
  '<!-- Regenerate with node scripts/shape-catalogue.mjs -->',''
];
await writeFile(new URL('../docs/SHAPES.md',import.meta.url),lines.join('\n'));
