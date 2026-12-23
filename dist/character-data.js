/** Unit cubes: x grows right, y grows up from the feet, z grows toward the face. */
const WHITE = '#fffaf1';
const RED_EDGE = '#d9384a';
const RAINBOW = ['#ec3546', '#ff9d2e', '#f9dc31', '#35bb66', '#2ac6df', '#8654cb', '#bd63cb'];
const GOLD_EDGE = '#d49a37';
const GOLD = '#ffd58b';
const THIRTY = '#fff387';
const THIRTY_EDGE = '#c7b64a';
const FORTY = '#b0ed91';
const FORTY_EDGE = '#69b95b';
const FIFTY = '#9be4eb';
const FIFTY_EDGE = '#529ea8';
const SIXTY = '#a56be8';
const SIXTY_EDGE = '#7946b5';
const SEVENTY_STRIPES = ['#ff8989','#ffc27a','#fff382','#9de879','#76e1ed','#ac81ed','#cf96e6'];

function grid(columns, rows, color, outline) {
  return Array.from({ length: columns * rows }, (_, index) => {
    const x = index % columns, y = Math.floor(index / columns);
    return { x, y, color: typeof color === 'function' ? color(x, y) : color, ...(outline ? { outline } : {}) };
  });
}
function ten() { return grid(2, 5, WHITE, RED_EDGE); }
function character(number, name, color, dark, description, cells) {
  return Object.freeze({
    number, name, color, dark, description,
    cells: Object.freeze(cells.map(cell => Object.freeze({z:0,...cell}))),
    width: Math.max(...cells.map(cell => cell.x)) + 1,
    height: Math.max(...cells.map(cell => cell.y)) + 1,
    depth: Math.max(...cells.map(cell => cell.z ?? 0)) + 1,
  });
}

export const CHARACTERS = Object.freeze([
  Object.freeze({number:0,name:'Zero',color:'#f27880',dark:'#d75062',description:'No blocks at all, just a little smile and a big imagination.',cells:Object.freeze([]),width:.82,height:.9,depth:.24}),
  character(1, 'One', '#ef5352', '#ae292f', 'Small, brave, and ready to explore.', grid(1, 1, '#ef5352')),
  character(2, 'Two', '#ffb349', '#a13786', 'Two blocks, twice the adventure.', grid(1, 2, '#ffb349')),
  character(3, 'Three', '#f6d649', '#d5433a', 'A little crown and a big imagination.', grid(1, 3, '#f6d649')),
  character(4, 'Four', '#61c981', '#278b52', 'A cheerful green friend.', grid(1, 4, '#61c981')),
  character(5, 'Five', '#4dc5df', '#187fb1', 'A star with a friendly high five.', grid(1, 5, '#4dc5df')),
  character(6, 'Six', '#9460d1', '#ce278c', 'Six spots and a playful purple smile.', grid(2, 3, '#9460d1')),
  character(7, 'Seven', '#9d59d2', '#a43fa5', 'Seven rainbow blocks, full of wonder.', grid(1, 7, (_, y) => RAINBOW[y])),
  character(8, 'Eight', '#f93e9b', '#713a2e', 'An eight-limbed, pink superhero.', grid(2, 4, '#f93e9b')),
  character(9, 'Nine', '#a5adae', '#344b58', 'A thoughtful friend, three by three.', grid(3, 3, (_, y) => ['#c3c8c6', '#afb5b4', '#969e9f'][y])),
  character(10, 'Ten', WHITE, '#c82c40', 'Ten bright blocks and two starry eyes.', ten()),
  character(11, 'Eleven', '#ef5352', '#4d7427', 'A football-loving friend, ten and one.', [...ten(), { x: 1, y: 5, color: '#ef5352' }]),
  character(12, 'Twelve', '#ffb349', '#9e2845', 'Three by four, with lots to discover.', grid(3, 4, (x, y) => x === 1 && (y === 1 || y === 2) ? '#ffb349' : WHITE, RED_EDGE)),
  character(13, 'Thirteen', '#f6d649', '#803b7e', 'Ten and three, full of happy surprises.', [...ten(), { x: 1, y: 5, color: '#f6d649' }, { x: 2, y: 5, color: '#f6d649' }, { x: 2, y: 4, color: '#f6d649' }]),
  character(14, 'Fourteen', '#61c981', '#278b52', 'Ten and four, ready for an adventure.', [...ten(), ...grid(2, 2, '#61c981').map(cell => ({ ...cell, y: cell.y + 5 }))]),
  character(15, 'Fifteen', '#4dc5df', '#233f80', 'A staircase of friends, step by step.', Array.from({ length: 5 }, (_, x) => Array.from({ length: x + 1 }, (_, y) => ({ x, y, color: x === 4 ? '#4dc5df' : WHITE, ...(x === 4 ? {} : { outline: RED_EDGE }) }))).flat()),
  character(16, 'Sixteen', '#7541c2', '#532989', 'A square sixteen with a purple smile and a cheer to share.', grid(4, 4, (x, y) => y === 0 || y === 1 && (x === 1 || x === 2) ? '#7541c2' : WHITE).map(cell => ({...cell,...(cell.color===WHITE?{outline:RED_EDGE}:{})}))),
  character(17, 'Seventeen', '#ad52d0', '#81369d', 'A rainbow artist who finds inspiration everywhere.', [
    ...ten().map(cell=>({...cell,x:cell.x+1})),
    ...[[0,3],[0,4],[0,5],[1,5],[2,5],[3,5],[3,6]].map(([x,y],index)=>({x,y,color:index===6?'#bc79df':index===5?'#8038d2':RAINBOW[index]})),
  ]),
  character(18, 'Eighteen', '#f132c4', '#832276', 'A bright rectangular friend, ready to try something new.', grid(3,6,(x,y)=>y===0||x===2?'#f132c4':WHITE).map(cell=>({...cell,...(cell.color===WHITE?{outline:RED_EDGE}:{})}))),
  character(19, 'Nineteen', '#a6adab', '#3e494c', 'Ten and nine, with a thoughtful face and a tall perspective.', [
    ...grid(1,10,WHITE,RED_EDGE),
    ...grid(1,9,(_,y)=>['#b4bcba','#a7afad','#969f9d'][Math.floor(y/3)]).map(cell=>({...cell,x:1})),
  ]),
  character(20, 'Twenty', '#f7c96b', '#805070', 'Twenty golden blocks, a top hat, and a little showtime sparkle.', grid(2,10,(x,y)=>x===0?(y%2?'#ffd080':'#ffc56b'):'#ffe09a','#c58b35')),
  character(21, 'Twenty-One', GOLD, '#68482c', 'An adventurous explorer with a backpack full of possibilities.', grid(3,7,(x,y)=>x===1&&y===3?'#ed292d':GOLD,GOLD_EDGE)),
  character(22, 'Twenty-Two', GOLD, '#305b86', 'Two little orange blocks and twenty golden reasons to smile.', [
    ...grid(4,5,GOLD,GOLD_EDGE),
    {x:1,y:5,color:'#ff9f19',outline:GOLD_EDGE},{x:2,y:5,color:'#ff9f19',outline:GOLD_EDGE},
  ]),
  character(23, 'Twenty-Three', GOLD, '#a92c4c', 'A tall golden friend with three bright yellow blocks.', [
    ...grid(2,10,GOLD,GOLD_EDGE),...grid(1,3,'#f6db2c',GOLD_EDGE).map(cell=>({...cell,x:2})),
  ]),
  character(24, 'Twenty-Four', GOLD, '#215791', 'Twenty-four hours of wonder, from sunny mornings to starry nights.', grid(3,8,(x,y)=>x===1&&y>=2&&y<=5?'#77c627':GOLD,GOLD_EDGE)),
  character(25, 'Twenty-Five', GOLD, '#285780', 'A five-by-five square with a bright blue smile.', grid(5,5,(_,y)=>y===0?'#37c5dc':GOLD,GOLD_EDGE)),
  character(26, 'Twenty-Six', GOLD, '#7025a6', 'A cool secret agent with twenty golden cubes and six purple ones.', [
    ...grid(4,6,(x,y)=>y===0||y===1&&(x===0||x===3)?'#7c26c4':GOLD,GOLD_EDGE),
    {x:1,y:6,color:GOLD,outline:GOLD_EDGE},{x:2,y:6,color:GOLD,outline:GOLD_EDGE},
  ]),
  character(27, 'Twenty-Seven', GOLD, '#753d83', 'Three by three by three: a golden cube with a rainbow secret.', Array.from({length:27},(_,i)=>{
    const x=i%3,y=Math.floor(i/3)%3,z=Math.floor(i/9);
    const rainbow=['2,0,0','2,1,0','2,2,0','2,2,1','2,1,1','2,0,1','1,2,0'].indexOf(`${x},${y},${z}`);
    return{x,y,z,color:rainbow<0?GOLD:RAINBOW[rainbow],outline:GOLD_EDGE};
  })),
  character(28, 'Twenty-Eight', GOLD, '#ae36b4', 'A tall windowed friend with twenty golden cubes and a pink eight.', grid(3,11,(_,y)=>y>=8?'#ef2ad7':GOLD,GOLD_EDGE).filter(c=>!(c.x===1&&[1,3,5,7,9].includes(c.y)))),
  character(29, 'Twenty-Nine', GOLD, '#545654', 'Twenty and nine, collecting little number discoveries.', [
    ...grid(2,10,GOLD,GOLD_EDGE),...grid(1,9,(_,y)=>['#b7b9b8','#979b99','#626866'][Math.floor(y/3)],'#666b67').map(c=>({...c,x:2})),
  ]),
  character(30, 'Thirty', '#f7e548', '#b6a326', 'Three golden tens and a crown full of cheerful ideas.', grid(3,10,'#f7e548','#c8af28')),
  character(31, 'Thirty-One', THIRTY, '#9e342f', 'A cheerful calendar friend who finds something special in every day.', [
    ...grid(7,4,THIRTY,THIRTY_EDGE).map(cell=>({...cell,y:cell.y+1})),
    ...grid(3,1,(x)=>x===2?'#eb403c':THIRTY,THIRTY_EDGE),
  ]),
  character(32, 'Thirty-Two', THIRTY, '#d58a30', 'A tall four-by-eight friend with two bright orange blocks.', grid(4,8,(x,y)=>y===6&&(x===1||x===2)?'#f49a24':THIRTY,THIRTY_EDGE)),
  character(33, 'Thirty-Three', THIRTY, '#e28f39', 'A sporting friend with three golden blocks and a team spirit.', grid(3,11,(_,y)=>y===10?'#e9ce22':THIRTY,THIRTY_EDGE)),
  character(34, 'Thirty-Four', THIRTY, '#54a840', 'A happy painter with a green cap and a fresh idea.', [
    ...grid(6,5,THIRTY,THIRTY_EDGE),...grid(2,2,'#63ce46','#389d40').map(cell=>({...cell,x:cell.x+2,y:cell.y+5})),
  ]),
  character(35, 'Thirty-Five', THIRTY, '#21809b', 'Five rainbow flowers and a cheerful tune for a seven-by-five day.', grid(5,7,(_,y)=>y===6?'#30bfd8':THIRTY,THIRTY_EDGE)),
  character(36, 'Thirty-Six', THIRTY, '#7636b8', 'A six-by-six superhero with a bright pink mask.', grid(6,6,(_,y)=>y===0?'#7338bc':THIRTY,THIRTY_EDGE)),
  character(37, 'Thirty-Seven', THIRTY, '#8d489f', 'A rainbow explorer who is always ready to find a new path.', [
    ...grid(3,10,THIRTY,THIRTY_EDGE).map(cell=>({...cell,x:cell.x+1})),
    ...[[0,9],[0,10],[1,10],[2,10],[3,10],[4,10],[4,9]].map(([x,y],index)=>({x,y,color:RAINBOW[index],outline:THIRTY_EDGE})),
  ]),
  character(38, 'Thirty-Eight', THIRTY, '#ae438a', 'Thirty yellow blocks and a pink eight, full of playful possibilities.', [
    ...grid(2,10,THIRTY,THIRTY_EDGE),...grid(2,9,(_,y)=>y>=5?'#dc3f9f':THIRTY,THIRTY_EDGE).map(cell=>({...cell,x:cell.x+2})),
  ]),
  character(39, 'Thirty-Nine', THIRTY, '#637177', 'A thoughtful tall friend with nine gray blocks and a friendly round nose.', [
    ...grid(3,10,THIRTY,THIRTY_EDGE).map(cell=>({...cell,x:cell.x+1})),
    ...grid(5,1,(x)=>x<2?'#b4baba':'#989fa1','#737e80').map(cell=>({...cell,y:10})),
    ...[0,4].flatMap(x=>[8,9].map(y=>({x,y,color:x===0?'#aeb6b6':'#959ea0',outline:'#737e80'}))),
  ]),
  character(40, 'Forty', '#a9e888', '#358a48', 'Four bright green tens with smart checkered eyebrows.', grid(4,10,(x,y)=>(x+y)%2?'#b1ed92':'#a7e684','#66af5b')),
  character(41, 'Forty-One', FORTY, '#55923b', 'Forty green blocks and one bright red spark of curiosity.', [
    ...grid(4,10,FORTY,FORTY_EDGE),{x:1,y:10,color:'#ed313d',outline:'#b92e37'},
  ]),
  character(42, 'Forty-Two', FORTY, '#367d9b', 'A rainbow-belted explorer of multiplication and cheerful patterns.', [
    ...grid(4,10,FORTY,FORTY_EDGE),...grid(2,1,'#f6a12f','#d88c29').map(cell=>({...cell,x:cell.x+1,y:10})),
  ]),
  character(43, 'Forty-Three', FORTY, '#ae4d31', 'A friendly picture frame with a sunny three and a window on the world.', [
    ...grid(10,8,FORTY,FORTY_EDGE).filter(cell=>cell.y===0||cell.y>=6||cell.x===0||cell.x===9),
    ...grid(3,1,'#ffe33c','#d2b52b').map(cell=>({...cell,x:cell.x+3,y:1})),
  ]),
  character(44, 'Forty-Four', FORTY, '#348d6f', 'Four green teammates above forty, ready for a friendly match.', grid(4,11,(_,y)=>y===10?'#39c923':FORTY,FORTY_EDGE)),
  character(45, 'Forty-Five', FORTY, '#3ea3aa', 'A staircase superhero who reaches new heights one step at a time.', Array.from({length:9},(_,x)=>Array.from({length:x+1},(_,y)=>({x,y,color:x===8&&y>=4?'#29bfd7':FORTY,outline:FORTY_EDGE}))).flat()),
  character(46, 'Forty-Six', FORTY, '#7960b3', 'A purple block hat, a little flower, and a great big smile.', [
    ...grid(4,10,FORTY,FORTY_EDGE),...grid(4,1,'#7839cc','#6331a9').map(cell=>({...cell,y:10})),
    ...grid(2,1,'#7839cc','#6331a9').map(cell=>({...cell,x:cell.x+1,y:11})),
  ]),
  character(47, 'Forty-Seven', FORTY, '#713b26', 'An adventurous rainbow explorer with a tower of colorful ideas.', [
    ...grid(4,10,FORTY,FORTY_EDGE),...grid(1,7,(_,y)=>RAINBOW[y]).map(cell=>({...cell,x:2,y:cell.y+10})),
  ]),
  character(48, 'Forty-Eight', FORTY, '#8739a3', 'A wide cheerful rectangle with eight pink blocks and playful purple glasses.', grid(8,6,(_,y)=>y===5?'#e533a8':FORTY,FORTY_EDGE)),
  character(49, 'Forty-Nine', FORTY, '#38734a', 'A seven-by-seven square with a thoughtful gray nine and rainbow combs.', grid(7,7,(x,y)=>x>=2&&x<=4&&y>=2&&y<=4?['#b5bab7','#a0a6a2','#7f8881'][y-2]:FORTY,FORTY_EDGE)),
  character(50, 'Fifty', '#84d3dc', '#347487', 'Five bright blue tens, a golden star, and a sweeping showtime smile.', grid(5,10,'#84d3dc','#5099a3')),
  character(51, 'Fifty-One', FIFTY, '#ad303a', 'Fifty blue blocks, one red block, and a collection of colorful triangles.', grid(3,17,(x,y)=>x===1&&y===15?'#ed3943':FIFTY,FIFTY_EDGE)),
  character(52, 'Fifty-Two', FIFTY, '#74441f', 'A top-hatted showtime friend with two orange blocks and a smart suit.', grid(4,13,(x,y)=>y===12&&(x===1||x===2)?'#ff9e26':FIFTY,FIFTY_EDGE)),
  character(53, 'Fifty-Three', FIFTY, '#919b26', 'Fifty blue blocks with three sunny yellow blocks on top.', [
    ...grid(5,10,FIFTY,FIFTY_EDGE),...grid(3,1,'#edda29','#b4a624').map(cell=>({...cell,x:cell.x+1,y:10})),
  ]),
  character(54, 'Fifty-Four', FIFTY, '#286b9a', 'A nine-by-six games friend with blue square glasses and a dice bow tie.', grid(9,6,(x,y)=>[3,4].includes(x)&&y>=4?'#57c548':FIFTY,FIFTY_EDGE)),
  character(55, 'Fifty-Five', '#a8e3f3', '#269ab5', 'Ten staircase steps and a red-edged white superhero mask.', Array.from({length:10},(_,x)=>Array.from({length:x+1},(_,y)=>({x,y,color:x===9&&y>=5?'#2bc4dc':'#a8e3f3',outline:FIFTY_EDGE}))).flat()),
  character(56, 'Fifty-Six', FIFTY, '#6e36a3', 'Six purple blocks, six helping arms, and a rainbow superhero mask.', [
    ...grid(5,10,FIFTY,FIFTY_EDGE),...grid(3,2,'#6840bb','#4f3097').map(cell=>({...cell,x:cell.x+1,y:cell.y+10})),
  ]),
  character(57, 'Fifty-Seven', FIFTY, '#763897', 'A tall rainbow friend with seven colorful blocks and purple zigzag eyebrows.', grid(3,19,(x,y)=>y===18?RAINBOW[x]:y===17?RAINBOW[5-x]:y===16&&x===0?RAINBOW[6]:FIFTY,FIFTY_EDGE)),
  character(58, 'Fifty-Eight', FIFTY, '#ae347e', 'Fifty blue blocks and eight pink blocks tucked into a playful notch.', grid(6,10,(x,y)=>[2,3].includes(x)&&y>=5?'#ed33ad':FIFTY,FIFTY_EDGE).filter(cell=>!(cell.y===9&&[2,3].includes(cell.x)))),
  character(59, 'Fifty-Nine', FIFTY, '#484f59', 'A friendly horseshoe magnet with nine gray blocks and red and blue poles.', [
    ...grid(5,10,FIFTY,FIFTY_EDGE),...grid(5,1,'#a8acab','#737d7d').map(cell=>({...cell,y:10})),
    ...[0,4].flatMap(x=>[11,12].map(y=>({x,y,color:x===0?'#b9bdbc':'#747c7c',outline:'#737d7d'}))),
  ]),
  character(60, 'Sixty', SIXTY, '#6d35a6', 'Six purple tens with bright red eyelashes and a warm pink smile.', grid(6,10,SIXTY,SIXTY_EDGE)),
  character(61, 'Sixty-One', SIXTY, '#542b94', 'A purple diamond with one bright red heart at the center.',
    grid(11,11,(x,y)=>x===5&&y===5?'#f43f4c':SIXTY,SIXTY_EDGE)
      .filter(({x,y})=>Math.abs(x-5)+Math.abs(y-5)<=5)),
  character(62, 'Sixty-Two', SIXTY, '#472b79', 'A calendar friend with two orange blocks on top and a plan for every day.', [
    ...grid(6,10,SIXTY,SIXTY_EDGE),
    ...[2,3].map(x=>({x,y:10,color:'#ff992a',outline:'#cd691f'})),
  ]),
  character(63, 'Sixty-Three', SIXTY, '#805329', 'Seven blocks across, nine high, and a rainbow under a silver hat.',
    grid(7,9,(x,y)=>y===4&&x>=2&&x<=4?'#ffe438':SIXTY,SIXTY_EDGE)),
  character(64, 'Sixty-Four', SIXTY, '#4d357d', 'Eight by eight makes a square. Can you turn me into a cube?',
    grid(8,8,(x,y)=>[3,4].includes(x)&&[3,4].includes(y)?'#72cc43':SIXTY,SIXTY_EDGE)),
  character(65, 'Sixty-Five', SIXTY, '#22718a', 'Five steps up to a tiny hat, with five blue blocks on the tallest step.',
    grid(5,15,(x,y)=>x===4&&y>=10?'#38cce4':SIXTY,SIXTY_EDGE).filter(({x,y})=>y<11+x)),
  character(66, 'Sixty-Six', SIXTY, '#53348e', 'A masked hero with six dark purple blocks across the top.',
    grid(6,11,(_,y)=>y===10?'#592aa0':SIXTY,SIXTY_EDGE)),
  character(67, 'Sixty-Seven', SIXTY, '#784431', 'A cowboy with a seven-color rainbow riding alongside six tens.', [
    ...grid(6,10,SIXTY,SIXTY_EDGE),
    ...RAINBOW.map((color,y)=>({x:6,y,color,outline:SIXTY_EDGE})),
  ]),
  character(68, 'Sixty-Eight', SIXTY, '#4b388e', 'Seventeen rows of four with two bright pink rows at the top.',
    grid(4,17,(_,y)=>y>=15?'#ed4599':SIXTY,SIXTY_EDGE)),
  character(69, 'Sixty-Nine', SIXTY, '#474052', 'Two bow ties and a three-by-three silver square between two thirties.',
    grid(3,23,(_,y)=>y>=10&&y<=12?['#b0b4bb','#c0c4cb','#ced1d6'][y-10]:SIXTY,SIXTY_EDGE)),
  character(70, 'Seventy', '#76e1ed', '#7853a2', 'Seven colorful towers of ten and a crown to match.',
    grid(7,10,x=>SEVENTY_STRIPES[x]).map(cell=>({...cell,outline:RAINBOW[cell.x]}))),
]);
const CHARACTERS_BY_NUMBER = new Map(CHARACTERS.map(character => [character.number, character]));

export function getCharacterDefinition(number) {
  if (typeof number !== 'number' && (typeof number !== 'string' || !number.trim())) return CHARACTERS_BY_NUMBER.get(1);
  const value = Number(number);
  if (!Number.isFinite(value) || value < 0) return CHARACTERS_BY_NUMBER.get(1);
  const resolved = Math.min(CHARACTERS.at(-1).number, Math.round(value));
  return CHARACTERS_BY_NUMBER.get(resolved) ?? CHARACTERS_BY_NUMBER.get(1);
}

/** Body width/height; depth and radius include Twenty-One's substantial backpack.
 * The asymmetric pack extends 2.1 units behind the body center. All number cubes
 * remain exactly one unit deep, regardless of the collision footprint.
 */
export function getCharacterMetrics(numberOrDefinition) {
  const data = typeof numberOrDefinition === 'object' && numberOrDefinition?.cells ? numberOrDefinition : getCharacterDefinition(numberOrDefinition);
  if(data.number===0)return{width:.82,height:.9,depth:.24,radius:Math.hypot(.41,.12)};
  const { number: id, width, height } = data, bodyDepth = data.depth ?? Math.max(...data.cells.map(c=>c.z??0))+1;
  const transformed=data.transformed===true||data.formId&&data.formId!=='original';
  const packScale=id===21&&transformed?Math.min(1,width/3,height/7):1;
  const rearExtent = bodyDepth/2 + (id===21?1.6*packScale:0);
  return { width, height, depth: rearExtent + bodyDepth/2, radius: Math.hypot(width / 2, rearExtent) };
}
