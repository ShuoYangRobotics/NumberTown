import * as THREE from './vendor/three.module.js';
import { CHARACTERS, getCharacterMetrics } from './character-data.js';
import { createCharacter, getCharacterFaceLayout } from './characters3d.js';
import { createMagicLand, MAGIC_LAND, GRID, inMagicLand, applyMagicInk, magicSky } from './magic-land.js';
import { mountPlot } from './magic-plot.js';
import { createTown } from './world3d.js';
import { WORLD, OBSTACLES, LANDMARKS, FRIEND_STARTS, BUILDINGS } from './world-data.js';
import { movementVector, moveWithCollisions, nearestOpenPosition, angleLerp, collides } from './navigation.js';
import { EMOTIONS, chooseRemark } from './personalities.js';
import { createRoamingController } from './roaming.js';
import { shouldStayAtScenicSpot } from './scenic-stay.js';
import { conformGroundMarker } from './ground-marker.js';
import { toSpokenMath } from './speech.js';
import { getVoiceProfile } from './voice-profiles.js';
import { mountCharacterShortcut } from './character-shortcut.js';
import { getCharacterArrangements, createCrazyArrangement, findArrangementPosition } from './arrangements.js';
import { startingForm, nextPlayForm, playForms } from './play-forms.js';
import { mountShapeGallery } from './shape-gallery.js';
import { buildingOccluders, characterVisibilityPoints, resolveCameraClearance, orbitCameraPosition, smoothCameraLift } from './camera-clearance.js';

import { createLandscape } from './terrain.js';
import { groundHeight, HILL_LANDMARK, LOOKOUT_LANDMARK, BRIDGE_LANDMARKS, BEACH_LANDMARK, WATER_PLAY_LANDMARK, UNDERWATER_LANDMARK, MOUNTAIN_LANDMARK, TERRAIN_OBSTACLES } from './terrain-data.js';
import { createPark, PARK_LANDMARK, PARK_OBSTACLES } from './park.js';
import { createFootball, createBallState, stepBall, kickBall, updateBallContact, resetBall, FOOTBALL_LANDMARK, FOOTBALL_OBSTACLES } from './football.js';
import { BRIDGES, RIVER, COAST, WATER_PLAY, riverX } from './geography.js';
import { createWaterBall, createWaterBallState, stepWaterBall, pickUpWaterBall, updateHeldWaterBall, throwWaterBall, releaseWaterBall, resetWaterBall } from './water-ball.js';
import { createSeaLife } from './sea-life.js';
import { bodyHeight, stepSwimming, resetSwimming, bodiesOverlap, hasBodyClearance } from './swimming.js';
import { createUnderwaterGarden, gardenTourWaypoints } from './underwater-garden.js';
import { createTrainPark, createTrainState, boardTrain, leaveTrain, stepTrain, trainPose, boardingPoint, isAtTrainPark, TRAIN_LANDMARK, TRAIN_OBSTACLES } from './train-park.js';
import { createAnimalEncounters } from './animal-facts.js';
import { createTownPets } from './town-pets.js';
import { createPetAudio } from './pet-sounds.js';
import { createNumberblobs } from './numberblobs.js';
import { createBlobDialogue, getNumberblobVoiceProfile, toNumberblobSpeech } from './numberblob-dialogue.js';
import { createNumberEncounters } from './number-encounters.js';
import { isInSea, waterDepthAt, immersionFor, cameraWaterBlend } from './water-view.js';
import { mountTownMap } from './town-map.js';
import { createCableCar } from './cable-car.js';
import { BASE_DECK, SKY_DECK, BASE_LANDMARK, SKY_LANDMARK, TOP_STATION, TRIP_SECONDS, boardingStation, stationLanding, onDeck, createCableState, boardCable, stepCable, passengerPose } from './cable-route.js';
import { startMountainWalk, walkVelocity } from './mountain-walk.js';
import { MID_DECK, MID_LANDMARK, SUMMIT_DECK, MOUNTAIN_TRAIL, MOUNTAIN_TRAIL_LANDMARK, SUMMIT_LANDMARK, mountainHeight, isOnMountainRoute, nearestTrailPoint, mountainProgress } from './mountain-route.js';

const ALL_OBSTACLES=[...OBSTACLES,...PARK_OBSTACLES,...FOOTBALL_OBSTACLES,...TERRAIN_OBSTACLES,...TRAIN_OBSTACLES];
const ALL_PLACES=[...LANDMARKS,MAGIC_LAND,PARK_LANDMARK,FOOTBALL_LANDMARK,HILL_LANDMARK,LOOKOUT_LANDMARK,...BRIDGE_LANDMARKS,BEACH_LANDMARK,WATER_PLAY_LANDMARK,UNDERWATER_LANDMARK,MOUNTAIN_LANDMARK,MOUNTAIN_TRAIL_LANDMARK,MID_LANDMARK,SUMMIT_LANDMARK,BASE_LANDMARK,SKY_LANDMARK,TRAIN_LANDMARK];
const roaming=createRoamingController({obstacles:ALL_OBSTACLES,world:WORLD,shouldStay:p=>shouldStayAtScenicSpot(p)||isInSea(p),dynamicObstacles:player=>townResidents().filter(resident=>bodiesOverlap(player,resident)),destinations:ALL_PLACES.filter(p=>!['hill','lookout','mid-deck','cable-base','sky-deck','summit','mountain-trail','mountains','water-play','seabed','train-park'].includes(p.id))});
const BRIDGE_IDS=new Set(BRIDGE_LANDMARKS.map(p=>p.id));
const townCounts={westHouses:BUILDINGS.filter(b=>b.kind==='house'&&b.bank==='west').length,eastHouses:BUILDINGS.filter(b=>b.kind==='house'&&b.bank==='east').length,houses:BUILDINGS.filter(b=>b.kind==='house').length,stores:BUILDINGS.filter(b=>['shop','bakery','cafe'].includes(b.kind)).length,westStores:BUILDINGS.filter(b=>b.bank==='west'&&['shop','bakery','cafe'].includes(b.kind)).length,eastStores:BUILDINGS.filter(b=>b.bank==='east'&&['shop','bakery','cafe'].includes(b.kind)).length};
const $ = selector => document.querySelector(selector);
const canvas = $('#world');
const help = $('#help-dialog'), mapDialog=$('#map-dialog');
const shapeDialog=$('#shapes-dialog');
const modalOpen=()=>help.open||mapDialog.open||shapeDialog.open;
const debug = new URLSearchParams(location.search).get('debug')==='1';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const errors = [];
addEventListener('error', e => errors.push(e.message));
addEventListener('unhandledrejection', e => errors.push(String(e.reason)));

let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
} catch (error) {
  $('#loading').hidden = true; $('#error').hidden = false; $('#error-message').textContent = `Please enable hardware acceleration and try again. ${error.message}`;
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const alpineSky=new THREE.Color('#96cce4');
const skyColor=new THREE.Color('#dcecf0'),underwaterColor=new THREE.Color('#73bac6');
scene.background = skyColor.clone();
scene.fog = new THREE.Fog(skyColor, 260, 800);
scene.add(new THREE.HemisphereLight('#fff8de', '#8fbd9a', 2.0));
const sunlight = new THREE.DirectionalLight('#fff1d4', 2.5);
sunlight.position.set(24, 63, 40);
sunlight.target.position.set(48, 0, 42);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
Object.assign(sunlight.shadow.camera, {left:-65,right:65,top:65,bottom:-65,near:1,far:140});
sunlight.shadow.bias = -.0003;
sunlight.shadow.normalBias = .035;
scene.add(sunlight, sunlight.target);
const fillLight = new THREE.DirectionalLight('#d8eaf5', .8); fillLight.position.set(85,25,10); scene.add(fillLight);
const magicLand=createMagicLand();
const updatePlot=mountPlot($('#magic-plot'),magicLand,focusGame);
scene.add(magicLand.root);
const town = createTown(), landscape=createLandscape(), park=createPark(), football=createFootball(), ballState=createBallState();
const cable=createCableCar(),cableState=createCableState();
const riding=()=>cableState.rider!==null;
let panorama=null;
let watchingShow=false;
function watchStage(on) {
  if(watchingShow===on)return;
  watchingShow=on;
  magicLand.setStageView(on);
  $('#watch-show').textContent=on?'Back to me':'Stage view';
  $('#watch-show').setAttribute('aria-pressed',String(on));
}
scene.add(cable.root);
cable.update(0,false);
const waterBall=createWaterBall(), waterBallState=createWaterBallState();
const seaLife=createSeaLife(),underwaterGarden=createUnderwaterGarden(),trainPark=createTrainPark(),trainState=createTrainState();
const encounters=createAnimalEncounters(),numberEncounters=createNumberEncounters();
const petAudio=createPetAudio(),blobDialogue=createBlobDialogue();
scene.add(town.root,landscape.root,park.root,football.root,waterBall.root,seaLife.root,underwaterGarden.root,trainPark.root);
trainPark.update(trainState,0);
football.update(ballState,0);
waterBall.update(waterBallState,0);

const players = CHARACTERS.map(({number},index) => {
  const definition = startingForm(number);
  const model = createCharacter(number, {definition});
  const metrics = getCharacterMetrics(definition);
  const {radius} = metrics;
  const start = nearestOpenPosition(FRIEND_STARTS[index], ALL_OBSTACLES, WORLD, radius);
  const player = {...definition, ...metrics, definition, formCursor:definition.formId, model, ...start, jump:0, jumpVelocity:0, moving:false, emotion:'happy', moodUntil:0, lastText:'', lastRemarkKind:'', yaw:0};
  model.root.position.set(player.x,groundHeight(player.x,player.z),player.z);
  model.root.userData.playerNumber = definition.number;
  scene.add(model.root);
  return player;
});
const townPets=createTownPets({obstacles:ALL_OBSTACLES,world:WORLD,players:players.map(player=>({...player,y:bodyHeight(player)}))});
const numberblobs=createNumberblobs({obstacles:ALL_OBSTACLES,world:WORLD,graph:townPets.graph,players:[...players.map(player=>({...player,y:bodyHeight(player)})),...townPets.animalPoses()]});
scene.add(townPets.root,numberblobs.root);
function townResidents(){return [...townPets.animalPoses(),...numberblobs.animalPoses()];}
let active = players.find(player=>player.number===27);
const camera = new THREE.PerspectiveCamera(42, 1, .3, 2950);
const orbit = {yaw:.26, elevation:.64, distance:76, targetDistance:76};
const cameraOccluders=buildingOccluders(BUILDINGS);
let cameraLift=0;
const target = new THREE.Vector3(active.x, active.height / 2, active.z);
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const projection = new THREE.Vector3();
const selectedRing = new THREE.Mesh(new THREE.RingGeometry(.88,1.02,48),new THREE.MeshBasicMaterial({color:'#fff8d0',transparent:true,opacity:.9,side:THREE.DoubleSide,depthWrite:false}));
selectedRing.rotation.x = -Math.PI/2; selectedRing.position.y = .16; scene.add(selectedRing);
const selectionShadow = new THREE.Mesh(new THREE.CircleGeometry(1,40),new THREE.MeshBasicMaterial({color:'#54734e',transparent:true,opacity:.12,depthWrite:false}));
selectionShadow.rotation.x=-Math.PI/2;selectionShadow.position.y=.13;scene.add(selectionShadow);

let time=0, lastTime=0, muted=true, nextRemark=9, currentPlace=null, audioContext;
let nextAutoSpeech=9,lastMathMode='solo';
let frameCount=0, fps=60, statsAt=0, lastJumpAt=-1, hopCount=0, kickCount=0, throwCount=0, activityUntil=0, activityMessage='';
let guidedWalk=null,gardenTour=null,trainCameraFollow=true,trailNoticeUntil=0,nextEncounter=0;
const keys = new Set(), touches = new Set(), tapUntil = new Map(), pointerPositions = new Map();
let drag=null, pinchDistance=0, suppressClick=false;
const bubbles = [{element:$('#speech'),player:active,until:0}];
const petBubble={element:$('#pet-speech'),id:null,until:0};
let petGreetingCount=0,lastPetGreeting=null;
const blobBubble={element:$('#blob-speech'),id:null,until:0};
let blobGreetingCount=0,lastBlobGreeting=null,lastAutomaticSpeaker='number';
let voiceUtterance=null;
const voiceState={text:'',number:null,playing:false};
let availableVoices='speechSynthesis' in window?speechSynthesis.getVoices():[];
if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',()=>{availableVoices=speechSynthesis.getVoices();});

function miniSVG(definition) {
  if(definition.number===0)return `<svg viewBox="-.5 0 1 1.6" aria-hidden="true"><text x="0" y=".94" text-anchor="middle" fill="#141b18" font-family="Arial,sans-serif" font-weight="700" font-size="1.2">0</text><path d="M-.35 1.18q.35 .15 .7-.04q.02 .42-.35 .36q-.35-.02-.35-.32Z" fill="#a43346" stroke="#f17b85" stroke-width=".12" stroke-linejoin="round"/><path d="M-.27 1.23q.25 .07 .53-.03" fill="none" stroke="#fff5da" stroke-width=".075"/></svg>`;
  const w=definition.width, h=definition.height;
  const depth=definition.depth||1;
  const frontCells=definition.cells.filter(cell=>(cell.z||0)===depth-1);
  const depthFaces=depth>1?definition.cells.flatMap(cell=>{
    const x=cell.x,y=h-1-cell.y,z=depth-1-(cell.z||0),dx=z*.4,dy=z*.25,faces=[];
    if(cell.x===w-1)faces.push(`<path d="M${w+dx} ${y-dy}l.4 -.25v1l-.4 .25Z" fill="${cell.color}" stroke="${definition.dark}" stroke-width=".035"/>`);
    if(cell.y===h-1)faces.push(`<path d="M${x+dx} ${-dy}h1l.4 -.25h-1Z" fill="${cell.color}" stroke="${definition.dark}" stroke-width=".035"/>`);
    return faces;
  }).join(''):'';
  const cubes=frontCells.map(cell=>`<rect x="${cell.x}" y="${h-1-cell.y}" width="1" height="1" rx=".035" fill="${cell.color}" stroke="${cell.outline||definition.dark}" stroke-width=".04"/>`).join('');
  const faceLayout=getCharacterFaceLayout(definition.number),cx=w/2+faceLayout.x;
  const eyeY=h+.35-faceLayout.eyeY,mouthY=h+.35-faceLayout.mouthY,eyeSize=faceLayout.size*1.1;
  const eyes=[1,100].includes(definition.number)?[0]:[-faceLayout.gap,faceLayout.gap];
  const hero=definition.number===80;
  const cape=hero?'<path fill="#86194f" d="M 0 2 L -1.15 9 Q4 8 9.15 9 L 8 2 Z"/>':'';
  const mask=hero?'<path fill="#7d285e" d="M 4 1 L 2.33 .7 L 2.7 1.35 L 2.19 1.7 L 2.94 1.83 L 2.52 2.25 L 4 2 L 5.48 2.25 L 5.06 1.83 L 5.81 1.7 L 5.3 1.35 L 5.67 .7 Z"/><path fill="#b43875" stroke="#76214c" stroke-width=".2" d="M 3.6 4.48 H4.4 L5 5.08 V5.92 L4.4 6.52 H3.6 L3 5.92 V5.08 Z"/><text x="4" y="5.95" fill="white" text-anchor="middle" font-size="1.19" font-weight="900">80</text>':'';
  const face=eyes.map(offset=>`<circle cx="${cx+offset}" cy="${eyeY}" r="${eyeSize}" fill="white" stroke="${definition.dark}" stroke-width=".05"/><circle cx="${cx+offset+.035}" cy="${eyeY+.02}" r="${eyeSize*.52}" fill="#283b36"/>`).join('');
  return `<svg viewBox="${hero?-1.2:-.2} ${-.1-(depth-1)*.25} ${w+(hero?2.4:.4)+(depth-1)*.4} ${h+.4+(depth-1)*.25}" aria-hidden="true">${cape}${depthFaces}${cubes}${mask}${face}<path d="M ${cx-.22} ${mouthY} q .22 .2 .44 0" fill="none" stroke="#854352" stroke-width=".07" stroke-linecap="round"/></svg>`;
}
for(const definition of CHARACTERS){
  const button=document.createElement('button');button.type='button';button.className='friend-card';button.dataset.number=definition.number;
  button.title=`${definition.name} · ${definition.number} blocks`;
  button.setAttribute('aria-label',`Play as ${definition.name}, ${definition.number} blocks`);button.setAttribute('aria-pressed','false');
  button.innerHTML=`<span class="friend-number">${definition.number}</span>${definition.number===0?'<span class="new-dot" aria-hidden="true"></span>':''}<span class="mini">${miniSVG(definition)}</span><span class="friend-label">${definition.name}</span>`;
  button.addEventListener('click',()=>selectFriend(definition.number));$('#friends').append(button);
}
function focusGame(){canvas.focus({preventScroll:true});}
function selectFriend(number, initial=false){
  if(riding())return;
  panorama=null;
  const next=players.find(p=>p.number===number)||players.find(p=>p.number===1);
  if(next!==active){exitTrain();releaseWaterBall(waterBallState,active);}
  cancelVoice();
  if(Math.abs(bodyHeight(next)-bodyHeight(active))>60){
    target.set(next.x,bodyHeight(next)+Math.max(1.4,next.height*.5),next.z);
    orbit.targetDistance=60;orbit.elevation=.63;
  }
  active=next;clearInput();roaming.select(active,time);active.yaw=orbit.yaw-(active.number===27&&active.formId==='original'?.45:0);
  document.querySelectorAll('.friend-card').forEach(button=>button.setAttribute('aria-pressed',String(+button.dataset.number===active.number)));
  $('#friend-name').classList.toggle('long-name',active.name.length>16);
  $('#friend-name').textContent=active.name;$('#friend-description').textContent=active.description;
  $('#block-count').textContent=`${active.number} ${active.number===1?'cube':'cubes'}`;
  updateShapeInfo();
  // Switching from a tall tower to One should also bring the camera back in.
  fitCharacterView();
  if(initial)orbit.distance=orbit.targetDistance;
  updateMood();currentPlace=null;updateLocation();
  bubbles[0].until=0;petBubble.until=0;blobBubble.until=0;petAudio.stop();$('#inspect-backpack').hidden=active.number!==21;updateBackpackButton();
  if(!initial){remark(active,{math:true});focusGame();}
  keepSelectedCardVisible();
}
function keepSelectedCardVisible(){
  const card=$(`.friend-card[data-number="${active.number}"]`),strip=$('#friends');if(!card)return;
  const item=card.getBoundingClientRect(),row=strip.getBoundingClientRect();
  if(item.left<row.left||item.right>row.right||active.number>20)strip.scrollTo({left:strip.scrollLeft+item.left-row.left-(row.width-item.width)/2,behavior:reducedMotion?'instant':'smooth'});
}
function adjacentFriend(step){const index=players.indexOf(active);selectFriend(players[(index+step+players.length)%players.length].number);}
$('#previous-friend').addEventListener('click',()=>adjacentFriend(-1));
$('#next-friend').addEventListener('click',()=>adjacentFriend(1));

// The full T cycle is long. Give Eighty's four signature poses direct, visual
// shortcuts that use the same collision checks and cube data as the keyboard.
const heroPicker=$('#hero-shapes');
for(const [index,form] of getCharacterArrangements(80).slice(0,4).entries()){
  const button=document.createElement('button');
  button.type='button';
  button.title=index===0?'Superhero':form.label;
  button.dataset.form=form.formId;
  const silhouette=form.cells.map(c=>'M'+c.x+' '+(form.height-1-c.y)+'h1v1h-1Z').join('');
  button.innerHTML=`<svg viewBox="0 0 ${form.width} ${form.height}" aria-hidden="true"><path fill="currentColor" d="${silhouette}"/></svg>${['Hero','Robot','Dino','Spider'][index]}`;
  button.addEventListener('click',()=>{
    if(active.number===80)transformFriend(false,form);
  });
  heroPicker.append(button);
}

const showShapes=mountShapeGallery(shapeDialog, form=>transformFriend(false,form));
function openShapes(){
  if(modalOpen()||riding()||trainState.rider!==null||playForms(active.number).length<2)return;
  clearInput();closeMood();showShapes(active);
}
function standTall(){
  if(active.number>0)transformFriend(false,startingForm(active.number));
}
$('#open-shapes').addEventListener('click',openShapes);
$('#stand-tall').addEventListener('click',standTall);
shapeDialog.addEventListener('close',focusGame);

function updateShapeInfo(message=''){
  const tower=active.number>0&&active.definition===startingForm(active.number);
  $('#friend-description').textContent=tower&&active.definition.transformed?'Press T to unfold my original design.':active.definition.transformed?`Still ${active.number} cubes. ${active.definition.label}.`:active.description;
  $('#shape-size').textContent=active.number===0?'A floating smile':active.formId==='spread-wings'?'Wings tilted 45°':`${active.width} wide · ${active.height} tall${active.definition.depth>1?` · ${active.definition.depth} deep`:''}`;
  heroPicker.hidden=active.number!==80;
  if(!heroPicker.hidden)for(const button of heroPicker.children){
    button.setAttribute('aria-pressed',String(button.dataset.form===active.formId));
  }
  const shapes=playForms(active.number);
  $('#form-tools').hidden=shapes.length<2||trainState.rider!==null||riding();
  $('#stand-tall').setAttribute('aria-pressed',String(tower));
  $('#open-shapes span').textContent=shapes.length;
  $('#transform-shape').disabled=shapes.length<2;
  $('#crazy-shape').disabled=active.number<3;
  $('#transform-shape').title=active.number===0?'Zero has no blocks to rearrange.':shapes.length<2?'One has just one 1 × 1 arrangement.':'Change shape (T). Choose a shape with G or stand tall with V. Shift+T makes a new crazy shape.';
  $('#shape-status').textContent=message||(active.number===0?'No blocks to rearrange':tower?`1 × ${active.number} = ${active.number}`:active.formId==='original'?'Original shape':active.definition.shapeKind==='rectangle'?`${active.width} × ${active.height} = ${active.number}`:`${active.definition.label} · ${active.number} cubes`);
}
function fitCharacterView(preserve=false){
  if(active.number===28&&active.formId==='original')orbit.elevation=Math.min(orbit.elevation,.32);
  const visualHeight=active.model.root.userData.visualHeight||active.height+2;
  const fitted=Math.max(26,visualHeight*2.6,(active.width+2.5)/camera.aspect*2.3);
  orbit.targetDistance=preserve?Math.max(orbit.targetDistance,fitted):fitted;zoom(0);
}
function transformFriend(crazy=false,preset=null){
  if(modalOpen()||trainState.rider!==null||riding())return;
  if(crazy&&active.number<3)return;
  let definition;
  if(crazy){
    const signature=form=>form.cells.map(cell=>`${cell.x},${cell.y},${cell.z||0}`).sort().join(';');
    const current=signature(active.definition);
    for(let attempt=0;attempt<20;attempt++){
      definition=createCrazyArrangement(active.number,Math.floor(Math.random()*0x100000000));
      if(signature(definition)!==current)break;
    }
  }else definition=preset??nextPlayForm(active.number,active.formCursor);
  if(preset&&definition.formId===active.formId){
    active.formCursor=active.formId;
    updateShapeInfo();focusGame();return;
  }
  if(definition.formId===active.formId&&getCharacterArrangements(active.number).length===1){updateShapeInfo(active.number===0?'Zero has no blocks to rearrange.':'One makes a 1 × 1 square.');return;}
  // Advance the attempted shape even when it does not fit, so another press
  // can reach a narrow rectangle or restore the original body on a small path.
  if(!crazy)active.formCursor=definition.formId;
  const placement=findArrangementPosition(active,definition,{obstacles:walkingObstacles(active),world:WORLD,maxDistance:8,groundHeight,
    canPlace:(position,metrics)=>hasBodyClearance({...active,...definition,...metrics,...position,jump:0},players.filter(p=>p!==active&&p.number!==trainState.rider))});
  if(!placement){updateShapeInfo(`More room needed for ${definition.width} × ${definition.height}. Try an open street or the square.`);focusGame();return;}
  applyShape(definition,placement);
  updateShapeInfo();updateLocation();fitCharacterView();remark(active,{shape:true});tone();focusGame();
}
function applyShape(definition,placement){
  const model=createCharacter(active.number,{definition}),oldModel=active.model;
  clearInput();cancelVoice();
  Object.assign(active,definition,placement.metrics,placement.position,{definition,model,formId:definition.formId,jump:0,jumpVelocity:0});
  model.root.position.set(active.x,bodyHeight(active),active.z);model.root.rotation.y=active.yaw;
  model.root.userData.playerNumber=active.number;model.setEmotion(active.emotion);
  scene.add(model.root);scene.remove(oldModel.root);oldModel.dispose();
  roaming.pause(active,time);bubbles[0].until=0;active.lastText='';
}
function restoreTravelShape(){
  const tower=startingForm(active.number);
  if(active.definition===tower)return;
  applyShape(tower,{metrics:getCharacterMetrics(tower),position:{x:active.x,z:active.z}});
  active.formCursor=tower.formId;
  updateShapeInfo('Standing tall to fit here.');
}
$('#transform-shape').addEventListener('click',()=>transformFriend());
$('#crazy-shape').addEventListener('click',()=>transformFriend(true));


for(const emotion of EMOTIONS){
  const button=document.createElement('button');button.type='button';button.dataset.emotion=emotion.id;
  button.setAttribute('aria-label',`Feel ${emotion.label.toLowerCase()}`);
  button.innerHTML=`<span>${emotion.icon}</span>${emotion.label}`;
  button.addEventListener('click',()=>{setEmotion(active,emotion.id,25);remark(active);closeMood();focusGame();});
  $('#emotion-options').append(button);
}
function updateMood(){
  const mood=EMOTIONS.find(m=>m.id===active.emotion)||EMOTIONS[0];$('#mood-icon').textContent=mood.icon;$('#mood-name').textContent=`Feeling ${mood.label.toLowerCase()}`;
  document.querySelectorAll('[data-emotion]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.emotion===mood.id)));
}
function setEmotion(player,emotion,seconds=16){player.emotion=emotion;player.moodUntil=time+seconds;player.model.setEmotion(emotion);if(player===active)updateMood();}
function closeMood(){$('#mood-menu').hidden=true;$('#mood-toggle').setAttribute('aria-expanded','false');}
$('#mood-toggle').addEventListener('click',()=>{const open=$('#mood-menu').hidden;$('#mood-menu').hidden=!open;$('#mood-toggle').setAttribute('aria-expanded',String(open));clearInput();});
$('#next-show').addEventListener('click',()=>{
  magicLand.next();updateLocation();focusGame();
});
$('#watch-show').addEventListener('click',()=>{
  watchStage(!watchingShow);focusGame();
});
const placeIcons={'magic-land':'✦','town-square':'⌘',pond:'≈',park:'☼',football:'⚽',hill:'△',river:'≋',beach:'☀','mountain-trail':'△','cable-base':'🚠','train-park':'🚂'};
for(const id of ['town-square','magic-land','pond','park','football','hill','river','beach','mountain-trail','cable-base','train-park']){
  const place=ALL_PLACES.find(item=>item.id===id);if(!place)continue;
  const button=document.createElement('button');button.type='button';button.dataset.place=id;button.innerHTML=`<span aria-hidden="true">${placeIcons[id]}</span>${id==='river'?'River':id==='mountains'?'Mountains':place.name}`;
  button.addEventListener('click',()=>visit(place));$('#destinations').append(button);
}
function walkingObstacles(player){return [...ALL_OBSTACLES,...players.filter(p=>p!==player&&p.number!==trainState.rider&&bodiesOverlap(p,player)).map(p=>({x:p.x,z:p.z,radius:p.radius+.08})),...townResidents().filter(resident=>bodiesOverlap(player,resident))];}
function enterCable(){
  if(modalOpen()||trainState.rider!==null||!boardCable(cableState,active))return;
  releaseWaterBall(waterBallState,active);resetSwimming(active);
  clearInput();closeMood();cancelVoice();petAudio.stop();
  bubbles[0].until=blobBubble.until=petBubble.until=0;
  active.jump=active.jumpVelocity=0;
  // Fit just the passenger model between the seats. Its walking footprint and
  // number of blocks stay unchanged and the world scale returns at the stop.
  const scale=Math.min(1,3.3/active.model.root.userData.visualHeight,3.1/(active.width+1.5),3.1/(active.depth||1));
  active.model.root.scale.setScalar(scale);
  active.yaw=cableState.secondary?Math.PI/2:-Math.PI/2;
  roaming.pause(active,time);
  $('#game').classList.add('riding');$('#open-map').disabled=true;
  const pose=passengerPose(cableState);
  active.x=pose.x;active.z=pose.z;
  target.set(pose.x,pose.y+3.6,pose.z);
  orbit.yaw=(cableState.secondary?1:-1)*(cableState.ascending?1.32:Math.PI-1.32);
  orbit.elevation=.41;orbit.distance=orbit.targetDistance=26;zoom(0);
  updateLocation();focusGame();tone();
}

function updateCable(dt){
  const destination=stepCable(cableState,dt,isDown(' '));
  cable.update(cableState.t,riding());
  const pose=passengerPose(cableState);
  active.x=pose.x;active.z=pose.z;
  if(!destination)return;
  $('#game').classList.remove('riding');$('#open-map').disabled=false;
  active.model.root.scale.setScalar(1);
  visit(destination);
  tone();
}

function enterTrain(){
  if(riding())return;
  if(trainState.rider!==null)return;
  if(!boardTrain(trainState,active)){activityMessage='Walk closer to the train, or choose Find train.';activityUntil=time+4;updateLocation();focusGame();return;}
  releaseWaterBall(waterBallState,active);clearInput();resetSwimming(active);active.jump=0;active.jumpVelocity=0;roaming.pause(active,time);
  active.model.root.visible=false;bubbles[0].until=0;blobBubble.until=0;petBubble.until=0;petAudio.stop();cancelVoice();
  trainCameraFollow=true;orbit.elevation=.5;orbit.targetDistance=78;zoom(0);activityUntil=0;updateLocation();focusGame();
}
function exitTrain(focus=false){
  if(trainState.rider===null)return;
  const rider=players.find(p=>p.number===trainState.rider),point=leaveTrain(trainState);
  if(rider){
    const peers=[...players.filter(p=>p!==rider&&p.model.root.visible&&p.number!==trainState.rider),...townResidents()];
    const canPlace=position=>hasBodyClearance({...rider,...position,jump:0,swimY:null},peers);
    const safe=nearestOpenPosition(point,ALL_OBSTACLES,WORLD,rider.radius,canPlace);
    Object.assign(rider,safe,{jump:0,jumpVelocity:0});resetSwimming(rider);rider.model.root.visible=true;rider.model.root.position.set(rider.x,bodyHeight(rider),rider.z);roaming.pause(rider,time);
  }
  clearInput();activityUntil=0;trainPark.update(trainState,time);if(rider===active)fitCharacterView(true);if(focus){updateLocation();focusGame();}
}
function visit(place){
  if(riding())return;
  cancelVoice();blobBubble.until=0;petBubble.until=0;petAudio.stop();
  exitTrain();resetSwimming(active);
  releaseWaterBall(waterBallState,active);
  clearInput();closeMood();
  const peers=[...players.filter(p=>p!==active&&p.model.root.visible&&p.number!==trainState.rider),...townResidents()];
  const canPlace=position=>hasBodyClearance({...active,...position,jump:0,swimY:null},peers);
  active.queueSpot=null;
  const isStation=place.id===BASE_LANDMARK.id||place.id===SKY_LANDMARK.id;
  const isHike=['mountain-trail','mid-deck','summit'].includes(place.id);
  if(isHike&&active.radius>MID_DECK.entranceWidth/2-.2)restoreTravelShape();
  const findLanding=()=>stationLanding(place,active.radius,p=>!collides(p.x,p.z,ALL_OBSTACLES,WORLD,active.radius)&&canPlace(p));
  let landing=isStation?findLanding():null;
  if(isStation&&!landing&&active.definition!==startingForm(active.number)){
    restoreTravelShape();
    landing=findLanding();
  }
  const arrival=place.id==='train-park'?boardingPoint({...trainState,riderRadius:active.radius}):place.id==='mountain-trail'?(MOUNTAIN_TRAIL.find(p=>!collides(p.x,p.z,ALL_OBSTACLES,WORLD,active.radius)&&canPlace(p))||place.arrival):place.arrival;
  Object.assign(active,landing??nearestOpenPosition({x:arrival.x,z:arrival.z},ALL_OBSTACLES,WORLD,active.radius,canPlace));
  roaming.pause(active,time);active.jump=0;active.jumpVelocity=0;currentPlace=place;
  const presets={
    'magic-land':[-.06,.26,166],
    'numberblob-homes':[Math.PI+.3,.4,30],market:[.3,.7,110],'east-market':[.3,.7,110],'orchard-lane':[.3,.64,90],'town-square':[.3,.64,76],pond:[.28,.68,90],park:[0,.48,115],football:[0,.64,70],
    hill:[Math.PI,.64,72],beach:[Math.PI,.45,100],'water-play':[Math.PI,.55,44],seabed:[Math.PI+.3,.32,30],mountains:[0,.43,180],
    'mountain-trail':[.16,.59,78],'mid-deck':[Math.PI+.15,.65,53],summit:[Math.PI,.64,64],
    'cable-base':[-.4,.42,48],'sky-deck':[Math.PI+.41,.88,60],'train-park':[-Math.PI/2,.6,85],
  };
  const preset=presets[place.id]||(BRIDGE_IDS.has(place.id)?[0,.64,100]:[.26,.64,55]);
  [orbit.yaw,orbit.elevation,orbit.targetDistance]=preset;fitCharacterView(true);
  active.yaw=place.id==='football'?Math.PI:orbit.yaw;
  active.model.root.position.set(active.x,bodyHeight(active),active.z);
  // Fast travel should feel immediate, without flying through buildings.
  target.set(active.x,groundHeight(active.x,active.z)+Math.max(1.4,active.height*.5),active.z);
  setEmotion(active,place.id==='library'?'curious':'excited',14);remark(active,{place:BRIDGE_IDS.has(place.id)?'river':place.id});updateLocation();focusGame();
}
function findPlace(player){
  if(inMagicLand(player))return MAGIC_LAND;
  if(trainState.rider===player.number||isAtTrainPark(player.x,player.z))return TRAIN_LANDMARK;
  if(inWaterPlayArea(player))return waterDepthAt(player)>10?UNDERWATER_LANDMARK:player.z>=WATER_PLAY.shoreZ-1?WATER_PLAY_LANDMARK:BEACH_LANDMARK;
  if(riding() && player===active)return cableState.ascending?BASE_LANDMARK:SKY_LANDMARK;
  if(onDeck(player,SKY_DECK))return SKY_LANDMARK;
  if(onDeck(player,BASE_DECK))return BASE_LANDMARK;
  if(isOnMountainRoute(player.x,player.z)){
    if(onDeck(player,MID_DECK))return MID_LANDMARK;
    if(Math.abs(player.x-SUMMIT_DECK.x)<=SUMMIT_DECK.width/2&&Math.abs(player.z-SUMMIT_DECK.z)<=SUMMIT_DECK.depth/2)return SUMMIT_LANDMARK;
    return MOUNTAIN_TRAIL_LANDMARK;
  }
  return ALL_PLACES.filter(place=>!['mountain-trail','summit','mid-deck','sky-deck','cable-base','water-play','seabed'].includes(place.id)&&Math.hypot(player.x-place.x,player.z-place.z)<place.radius).sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z))[0]||null;
}
function inWaterPlayArea(player){return player.x>=WATER_PLAY.xMin&&player.x<=WATER_PLAY.xMax&&player.z>=WATER_PLAY.beachZ&&player.z<=WATER_PLAY.deepZ;}
function isWaterActivity(player,place){return inWaterPlayArea(player)||place?.id==='beach'||waterBallState.heldBy===player.number;}
function carrierPose(player){return {...player,groundY:bodyHeight(player)-player.jump};}
function updateLocation(){
  const place=findPlace(active);
  if(place?.id!==currentPlace?.id){currentPlace=place;}
  $('#location-name').textContent=riding()?'Cable car':place?.name||'Neighborhood lanes';
  $('#bank-name').textContent=place?.id==='magic-land'?'West of town':place?.id==='train-park'?'East discovery park':['water-play','seabed'].includes(place?.id)?'Southern Sea':['mountain-trail','mid-deck','summit','sky-deck','cable-base'].includes(place?.id)?'Northern range':active.x<riverX(active.z)?'West bank':'East bank';
  document.querySelectorAll('[data-place]').forEach(button=>button.classList.toggle('active',button.dataset.place===place?.id||(button.dataset.place==='river'&&BRIDGE_IDS.has(place?.id))||(button.dataset.place==='mountain-trail'&&['summit','mid-deck'].includes(place?.id))||(button.dataset.place==='cable-base'&&place?.id==='sky-deck')||(button.dataset.place==='beach'&&['water-play','seabed'].includes(place?.id))));
  updateActivity(place);if(mapDialog.open)townMap.update(active);
}
function remark(player,context={}){
  // Only the friend under the user's control speaks; wandering friends stay quiet.
  if(player!==active||riding())return;
  const next=chooseRemark(player.number,{emotion:player.emotion,lastText:player.lastText,...context,arrangement:player.definition,math:context.place!=='magic-land'});
  const nearby=Number.isInteger(context.nearbyNumber)&&context.nearbyNumber!==player.number&&players.some(p=>p.number===context.nearbyNumber);
  lastMathMode=nearby?'nearby':'solo';player.lastNearbyNumber=nearby?context.nearbyNumber:null;
  say(player,next.text,'math');
}
function say(player,text,kind='math'){
  if(player!==active||riding())return;
  cancelVoice();blobBubble.until=0;petBubble.until=0;petAudio.stop();lastAutomaticSpeaker='number';
  player.lastText=text;player.lastRemarkKind=kind;
  if(kind!=='math')player.lastNearbyNumber=null;
  const bubble=bubbles[0];bubble.player=player;bubble.until=time+(kind==='animal'?9:6.5);
  bubble.element.replaceChildren();const name=document.createElement('span');name.className='speaker';name.textContent=`${player.name} · ${kind==='animal'?'animal explorer':'number facts'}`;
  bubble.element.append(name,document.createTextNode(text));bubble.element.dataset.spoken=toSpokenMath(text);
  // All automatic speech shares one quiet interval. Animal discoveries defer an
  // overdue math turn without repeatedly moving it another full cycle away.
  nextAutoSpeech=time+12;numberEncounters.noteSpeech(time);
  nextRemark=kind==='math'?time+14+Math.random()*6:Math.max(nextRemark,nextAutoSpeech);speak(text,player);
}
function updateAutomaticSpeech(){
  if(riding()||panorama)return;
  const poses=players.map(player=>({number:player.number,x:player.x,y:bodyHeight(player),z:player.z,height:player.height,radius:player.radius,visible:player.model.root.visible,onFoot:player.number!==trainState.rider}));
  const selectedPose=poses.find(player=>player.number===active.number);
  // Observe arrivals while a line is playing, so a still-nearby friend can be
  // mentioned later, while someone who already walked away cannot.
  numberEncounters.update(selectedPose,poses,time,{allowSpeech:false});
  if(time<nextAutoSpeech||voiceUtterance||petAudio.state.playing||petAudio.state.pending)return;
  // Alternate nearby residents with number facts; ninety neighbors never form a chorus.
  if(lastAutomaticSpeaker!=='blob'&&trainState.rider===null){
    const greeting=numberblobs.greet(selectedPose,time);
    if(greeting){sayBlob(greeting);return;}
  }
  if(time>=nextRemark){
    const meeting=numberEncounters.update(selectedPose,poses,time,{allowSpeech:lastMathMode!=='nearby',periodic:true});
    remark(active,meeting?{nearbyNumber:meeting.nearbyNumber}:{});return;
  }
  const poseTime=reducedMotion?0:time;
  const creatures=[...seaLife.animalPoses(poseTime),...town.animalPoses(poseTime),...underwaterGarden.animalPoses(poseTime),...trainPark.animals,...townPets.animalPoses()];
  const animal=encounters.update({...active,y:trainState.rider===active.number?0:bodyHeight(active)},creatures,time);
  if(animal){say(active,animal.text,'animal');return;}
  const meeting=numberEncounters.update(selectedPose,poses,time,{allowSpeech:lastMathMode!=='nearby'});
  if(meeting)remark(active,{nearbyNumber:meeting.nearbyNumber});
}
$('#math-fact').addEventListener('click',()=>{remark(active);focusGame();});
function cancelVoice(){
  voiceUtterance=null;voiceState.playing=false;numberblobs.stopTalking();
  if('speechSynthesis'in window)speechSynthesis.cancel();
}
function playVoice(text,profile,identity,onStart=()=>{},onFinish=()=>{}){
  const utterance=new SpeechSynthesisUtterance(text);voiceUtterance=utterance;
  utterance.lang=profile.lang;utterance.rate=profile.rate;utterance.pitch=profile.pitch;utterance.volume=profile.volume;
  if(profile.voice)utterance.voice=profile.voice;
  Object.assign(voiceState,{text,number:null,blobId:null,...identity,playing:false,voiceName:profile.voice?.name||'Browser default',lang:profile.lang,pitch:profile.pitch,rate:profile.rate,volume:profile.volume});
  utterance.onstart=()=>{if(voiceUtterance===utterance){voiceState.playing=true;onStart();}};
  const finished=()=>{if(voiceUtterance===utterance){voiceUtterance=null;voiceState.playing=false;onFinish();}};
  utterance.onend=finished;utterance.onerror=finished;speechSynthesis.speak(utterance);
}
function voicesNow(){const loaded=speechSynthesis.getVoices();return loaded.length?loaded:availableVoices;}
function speak(text,player){
  if(player!==active||muted||!('speechSynthesis'in window))return;
  cancelVoice();
  playVoice(toSpokenMath(text),getVoiceProfile(player.number,voicesNow()),{number:player.number,kind:'number'});
}
function sayBlob(greeting){
  cancelVoice();petAudio.stop();petBubble.until=0;bubbles[0].until=0;
  const response=blobDialogue.next();
  blobGreetingCount++;lastBlobGreeting={...greeting,responseId:response.id,topic:response.topic,text:response.text,time};
  blobBubble.id=greeting.id;blobBubble.until=time+9;
  const name=document.createElement('span');name.className='speaker';name.textContent='Friendly numberblob';
  blobBubble.element.replaceChildren(name,document.createTextNode(response.text));
  blobBubble.element.dataset.spoken=toSpokenMath(response.text);
  numberblobs.setTalking(greeting.id,blobBubble.until);
  lastAutomaticSpeaker='blob';nextAutoSpeech=time+15;nextRemark=Math.max(nextRemark,time+12);numberEncounters.noteSpeech(time);
  if(muted||!('speechSynthesis'in window))return;
  const profile=getNumberblobVoiceProfile(voicesNow(),greeting.index??0);
  playVoice(toNumberblobSpeech(response.text),profile,{blobId:greeting.id,kind:'blob'},
    ()=>numberblobs.setTalking(greeting.id,time+30),()=>numberblobs.stopTalking());
}
function updateBackpackButton(){
  const rear=Math.cos(orbit.yaw-active.yaw)<0;
  $('#inspect-backpack').textContent=rear?'↶ View face':'↶ View backpack';
  $('#inspect-backpack').setAttribute('aria-label',rear?"View Twenty-One's face":"View Twenty-One's backpack");
}
$('#inspect-backpack').addEventListener('click',()=>{
  if(active.number!==21)return;
  if(guidedWalk)guidedWalk.autoCamera=false;
  const rear=Math.cos(orbit.yaw-active.yaw)<0;
  orbit.yaw=active.yaw+(rear?.3:Math.PI+.38);orbit.elevation=.34;orbit.targetDistance=Math.max(25,active.height*1.7,active.width*2.1);
  zoom(0);updateBackpackButton();focusGame();
});
function tone(){if(muted)return;try{audioContext ||= new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();oscillator.frequency.setValueAtTime(490,audioContext.currentTime);oscillator.frequency.exponentialRampToValueAtTime(780,audioContext.currentTime+.13);gain.gain.setValueAtTime(.025,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.2);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+.2);}catch{}}
function jump(){if(riding()||trainState.rider!==null||isInSea(active))return;if(modalOpen()||active.jump>.01||time-lastJumpAt<.4)return;active.jumpVelocity=7.4;hopCount++;lastJumpAt=time;setEmotion(active,'excited',6);tone();}
$('#sound').addEventListener('click',()=>{muted=!muted;$('#sound').setAttribute('aria-pressed',String(!muted));$('#sound').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');$('#sound').title=muted?'Turn voices and animal sounds on':'Turn voices and animal sounds off';$('#sound-wave').setAttribute('d',muted?'m16 9 6 6m0-6-6 6':'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14');petAudio.setMuted(muted);if(muted)cancelVoice();else remark(active);focusGame();});
addEventListener('pointerdown',()=>petAudio.unlock());
addEventListener('keydown',()=>petAudio.unlock());
addEventListener('pagehide',()=>{petAudio.stop();cancelVoice();});

const moves=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','z','x'];
function clearInput(){watchStage(false);panorama=null;guidedWalk=null;gardenTour=null;keys.clear();touches.clear();tapUntil.clear();players.forEach(p=>p.moving=false);document.querySelectorAll('[data-move]').forEach(button=>button.classList.remove('active'));}
addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey)return;
  if(['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName)||event.target.isContentEditable)return;
  const key=event.key.toLowerCase();
  if(!event.repeat&&key==='m'&&!help.open&&!shapeDialog.open){event.preventDefault();if(mapDialog.open)mapDialog.close();else openMap();return;}
  if(modalOpen())return;
  if(riding() && !['q','r','c','+','=','-','_',' '].includes(key)){event.preventDefault();return;}
  if(moves.includes(key)){event.preventDefault();keys.add(key);if(!event.repeat)tapUntil.set(key,time+.075);closeMood();}
  if(key==='shift')keys.add('shift');
  if(event.code==='Space'&&event.target.tagName!=='BUTTON'){event.preventDefault();if(trainState.rider!==null||riding()){keys.add(' ');if(!event.repeat)tapUntil.set(' ',time+.2);}else if(!event.repeat)jump();}
  if(!event.repeat&&/^Digit[0-9]$/.test(event.code)){
    const digit=+event.code.slice(-1);const number=event.shiftKey?(digit===0?20:digit+10):(digit===0?10:digit);selectFriend(number);
  }
  if(!event.repeat&&key==='k'){remark(active,{math:true});}
  if(!event.repeat&&key==='v'){event.preventDefault();standTall();}
  if(!event.repeat&&key==='g'){event.preventDefault();openShapes();}
  if(!event.repeat&&key==='t'){event.preventDefault();transformFriend(event.shiftKey);}
  if(!event.repeat&&key==='e'){const index=EMOTIONS.findIndex(m=>m.id===active.emotion);setEmotion(active,EMOTIONS[(index+1)%EMOTIONS.length].id,25);remark(active);}
  if(key==='q'||key==='r'){event.preventDefault();watchStage(false);trainCameraFollow=false;if(guidedWalk)guidedWalk.autoCamera=false;keys.add(key);if(!event.repeat)orbit.yaw+=(key==='q'?-.12:.12);}
  if(!event.repeat&&key==='c')resetCamera();
  if(!event.repeat&&key==='f'){event.preventDefault();if(boardingStation(active))enterCable();else if(findPlace(active)?.id==='train-park'){if(trainState.rider===null)enterTrain();}else playBall();}
  if(!event.repeat&&(key==='+'||key==='='))zoom(-3);
  if(!event.repeat&&(key==='-'||key==='_'))zoom(3);
  if(!event.repeat&&key==='[')adjacentFriend(-1);
  if(!event.repeat&&key===']')adjacentFriend(1);
  if(key==='escape'){event.preventDefault();watchStage(false);panorama=null;exitTrain();gardenTour=null;closeMood();}
});
mountCharacterShortcut({
  canvas,input:$('#jump-number'),button:$('#jump-to-friend'),status:$('#jump-status'),
  minNumber:players[0].number,maxNumber:players.at(-1).number,onSelect:selectFriend,
  onBegin:()=>{clearInput();closeMood();},isBlocked:()=>modalOpen()||riding(),focusGame,
});
addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{clearInput();pointerPositions.clear();drag=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();lastTime=0;cancelVoice();petAudio.stop();}});
for(const button of document.querySelectorAll('[data-move]')){
  button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture(event.pointerId);touches.add(button.dataset.move);tapUntil.set(button.dataset.move,time+.12);button.classList.add('active');});
  const release=()=>{touches.delete(button.dataset.move);button.classList.remove('active');};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,release);
}
$('#touch-jump').addEventListener('pointerdown',event=>{event.preventDefault();jump();});
function isDown(...names){return names.some(name=>keys.has(name)||touches.has(name)||(tapUntil.get(name)||0)>time);}

function zoom(delta){
  if(delta)watchStage(false);
  // A full-height tower may start hundreds of units from the camera.
  // Cover that distance quickly, retaining fine control close to the face.
  const step=active.width===1&&active.height>=16?Math.max(1,orbit.targetDistance/40):1;
  orbit.targetDistance=THREE.MathUtils.clamp(orbit.targetDistance+delta*step,17,330);
  $('#zoom-label').textContent=`${Math.round(46/orbit.targetDistance*100)}%`;
  $('#zoom-in').disabled=orbit.targetDistance<=17;
  $('#zoom-out').disabled=orbit.targetDistance>=330;
}
function resetCamera(){watchStage(false);panorama=null;trainCameraFollow=false;if(guidedWalk)guidedWalk.autoCamera=false;orbit.yaw=.26;orbit.elevation=.64;fitCharacterView();focusGame();}
$('#zoom-in').addEventListener('click',()=>{zoom(-4);focusGame();});$('#zoom-out').addEventListener('click',()=>{zoom(4);focusGame();});
canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.sign(event.deltaY)*2);},{passive:false});
canvas.addEventListener('contextmenu',event=>event.preventDefault());
canvas.addEventListener('pointerdown',event=>{
  focusGame();closeMood();canvas.setPointerCapture(event.pointerId);pointerPositions.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointerPositions.size===1){drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY};suppressClick=false;}
  else{const p=[...pointerPositions.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);suppressClick=true;drag=null;}
});
canvas.addEventListener('pointermove',event=>{
  if(!pointerPositions.has(event.pointerId))return;
  pointerPositions.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointerPositions.size===2){const p=[...pointerPositions.values()];const distance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);zoom((pinchDistance-distance)*.07);pinchDistance=distance;return;}
  if(!drag||drag.id!==event.pointerId)return;
  const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
  if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>4)suppressClick=true;
  if(guidedWalk)guidedWalk.autoCamera=false;
  watchStage(false);trainCameraFollow=false;orbit.yaw-=dx*.007;orbit.elevation=THREE.MathUtils.clamp(orbit.elevation+dy*.005,.26,1.25);drag.x=event.clientX;drag.y=event.clientY;
});
function pointerEnd(event){
  if(event.type==='pointerup'&&!riding()&&!panorama&&!suppressClick&&drag){
    const rect=canvas.getBoundingClientRect();ndc.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(ndc,camera);
    const hits=raycaster.intersectObjects(players.filter(p=>p.number!==trainState.rider).map(p=>p.model.root),true);
    if(hits.length){let object=hits[0].object;while(object&&object.userData.playerNumber===undefined)object=object.parent;if(object)selectFriend(object.userData.playerNumber);}
  }
  pointerPositions.delete(event.pointerId);drag=null;
}
canvas.addEventListener('pointerup',pointerEnd);canvas.addEventListener('pointercancel',pointerEnd);canvas.addEventListener('lostpointercapture',pointerEnd);
$('#help').addEventListener('click',()=>{clearInput();closeMood();help.showModal();});
function closeHelp(){help.close();focusGame();}
$('#close-help').addEventListener('click',closeHelp);$('#lets-play').addEventListener('click',closeHelp);help.addEventListener('close',()=>{clearInput();focusGame();});
help.addEventListener('click',event=>{if(event.target===help){const r=help.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeHelp();}});

const townMap=mountTownMap($('#map-content'),ALL_PLACES,place=>{mapDialog.close();visit(place);});
function openMap(){if(riding())return;clearInput();closeMood();townMap.update(active);mapDialog.showModal();}
$('#open-map').addEventListener('click',openMap);
$('#close-map').addEventListener('click',()=>mapDialog.close());
mapDialog.addEventListener('close',()=>{clearInput();focusGame();});
mapDialog.addEventListener('click',event=>{if(event.target===mapDialog){const r=mapDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)mapDialog.close();}});
function kick(){
  if(modalOpen()||active.jump>.3)return;
  if(kickBall(ballState,active)){kickCount++;tone();activityMessage='Nice kick! Follow the ball for another pass.';activityUntil=time+2.5;}
  else{activityMessage='Walk closer to the ball, then press F to kick.';activityUntil=time+2.5;}
  updateActivity(findPlace(active));focusGame();
}
function playBall(){
  if(riding()||trainState.rider!==null)return;
  if(modalOpen()||active.jump>.3)return;
  if(!isWaterActivity(active,findPlace(active))){kick();return;}
  const pose=carrierPose(active);
  if(waterBallState.heldBy===active.number){
    if(throwWaterBall(waterBallState,pose)){throwCount++;tone();activityMessage=waterBallState.mode==='rising'?'Up it floats! The ball rises to the surface, then drifts toward shore.':'Splash! The waves will bring the ball back toward the beach.';}
  }else if(pickUpWaterBall(waterBallState,pose)){
    tone();activityMessage='Got it! Face a direction with WASD, then press F to throw.';
  }else activityMessage=waterDepthAt(active)>3?'Reach the ball at the same depth, then press F. Floating balls can be reached from the shallows.':'Walk closer to the beach ball, then press F to pick it up.';
  activityUntil=time+3.5;updateActivity(findPlace(active));focusGame();
}
$('#kick-ball').addEventListener('click',kick);
$('#reset-ball').addEventListener('click',()=>{resetBall(ballState);activityMessage='Ball back at the center. Ready to play!';activityUntil=time+3;updateActivity(findPlace(active));focusGame();});
$('#water-ball-action').addEventListener('click',playBall);
$('#reset-water-ball').addEventListener('click',()=>{resetWaterBall(waterBallState);activityMessage='The beach ball is back in the shallows.';activityUntil=time+3;updateActivity(findPlace(active));focusGame();});
$('#enter-water').addEventListener('click',()=>visit(WATER_PLAY_LANDMARK));
$('#garden-tour').addEventListener('click',()=>{
  if(gardenTour){gardenTour=null;}else{clearInput();active.swimY=groundHeight(active.x,active.z);active.jump=0;gardenTour={points:gardenTourWaypoints(active),index:0,stalled:0};}
  updateLocation();focusGame();
});
$('#board-train').addEventListener('click',enterTrain);
$('#leave-train').addEventListener('click',()=>exitTrain(true));
$('#find-train').addEventListener('click',()=>visit(TRAIN_LANDMARK));
$('#water-depth-trip').addEventListener('click',()=>visit(waterDepthAt(active)>10?BEACH_LANDMARK:UNDERWATER_LANDMARK));
$('#board-cable').addEventListener('click',enterCable);
$('#return-to-station').addEventListener('click',()=>visit(onDeck(active,SKY_DECK)?SKY_LANDMARK:BASE_LANDMARK));
function scenicView(sea){
  if(guidedWalk)guidedWalk.autoCamera=false;
  if(onDeck(active,SKY_DECK)){
    // Look south from beside the gondola station, above the front guard rail.
    panorama={x:SKY_DECK.x+29,y:SKY_DECK.height+3.4,z:TOP_STATION.z-.2};
    orbit.yaw=Math.PI+(sea?.13:.18);orbit.elevation=sea?.71:.91;
    updateActivity(currentPlace);
  }else{
    const north=currentPlace?.id!=='lookout';
    orbit.yaw=north||sea?Math.PI:0;orbit.elevation=north?(sea?.45:.68):(sea?.35:.44);
    orbit.targetDistance=north?(sea?165:100):(sea?95:100);
    zoom(0);
  }
  focusGame();
}
$('#view-sea').addEventListener('click',()=>scenicView(true));
$('#view-town').addEventListener('click',()=>scenicView(false));
$('#back-to-deck').addEventListener('click',()=>{panorama=null;updateLocation();focusGame();});
function followTrail(direction){
  if(guidedWalk){guidedWalk=null;updateActivity(findPlace(active));focusGame();return;}
  clearInput();
  guidedWalk=startMountainWalk(active,direction);
  orbit.targetDistance=40;orbit.elevation=.72;fitCharacterView(true);updateActivity(findPlace(active));focusGame();
}
$('#follow-trail').addEventListener('click',()=>followTrail(1));
$('#descend-trail').addEventListener('click',()=>followTrail(-1));
function updateActivity(place){
  const id=place?.id,isTrain=id==='train-park',aboard=trainState.rider===active.number,isFootball=id==='football',isLookout=['lookout','mid-deck','summit','sky-deck'].includes(id)&&!riding()&&!guidedWalk,isTrail=['mountain-trail','mid-deck','summit'].includes(id),isWater=isWaterActivity(active,place);
  const isCable=id==='cable-base'||id==='sky-deck';
  const atStation=!!boardingStation(active);
  $('#cable-actions').hidden=!isCable||riding()||!!panorama;
  $('#board-cable').hidden=!atStation;
  $('#board-cable').innerHTML=(id==='sky-deck'?'Ride down':'Ride up')+' <kbd>F</kbd>';
  $('#return-to-station').hidden=atStation;
  $('#back-to-deck').hidden=!panorama;
  $('#magic-actions').hidden=id!=='magic-land';
  $('#activity').hidden=id!=='magic-land'&&!isTrain&&!isTrail&&!isCable&&!isWater&&!['park','football','hill','lookout','beach','water-play','mountains','town-square','pond','mountain-trail','summit'].includes(id)&&!BRIDGE_IDS.has(id);
  $('#train-actions').hidden=!isTrain;$('#board-train').hidden=aboard;$('#leave-train').hidden=!aboard;$('#find-train').hidden=aboard;
  heroPicker.hidden=active.number!==80||aboard||riding();
  $('#form-tools').hidden=active.number<2||aboard||riding();
  $('#transform-shape').disabled=aboard||getCharacterArrangements(active.number).length<2;
  $('#crazy-shape').disabled=aboard||active.number<3;
  $('#garden-tour').hidden=id!=='seabed';$('#garden-tour').textContent=gardenTour?'Stop tour':'Tour garden';
  $('#football-actions').hidden=!isFootball;$('#lookout-actions').hidden=!isLookout;
  $('#water-actions').hidden=!isWater;$('#enter-water').hidden=id==='water-play'||id==='seabed';
  $('#water-depth-trip').hidden=!isWater||id==='beach';$('#water-depth-trip').textContent=waterDepthAt(active)>10?'Back to beach':'Explore seabed';
  $('#water-ball-action').innerHTML=`${waterBallState.heldBy===active.number?'Throw':'Pick up'} <kbd>F</kbd>`;
  $('#water-ball-action').setAttribute('aria-label',waterBallState.heldBy===active.number?'Throw beach ball':'Pick up beach ball');
  $('#trail-actions').hidden=!isTrail;$('#trail-progress').hidden=!isTrail&&!riding();
  $('#trail-progress').setAttribute('aria-label',riding()?'Cable car trip':'Progress to 300 m deck');
  $('#trail-progress').value=riding()?100*cableState.elapsed/TRIP_SECONDS:isTrail?mountainProgress(active.x,active.z)*100:0;
  $('#follow-trail').hidden=id==='summit'&&!guidedWalk;$('#follow-trail').textContent=guidedWalk?'Pause walk':id==='mid-deck'?'Continue to 300 m':'Follow trail';
  $('#descend-trail').hidden=!!guidedWalk||!isTrail||mountainProgress(active.x,active.z)<.02;
  let title='',detail='';
  if(isFootball){title=`Football · ${ballState.goals} ${ballState.goals===1?'goal':'goals'}`;detail=time<activityUntil?activityMessage:'Walk into the ball to dribble · F to kick in your walking direction';}
  if(id==='park'){title='Wheel Park · 18 cabins';detail='Count the colorful cabins as they turn. Take a stroll through the park.';}
  if(id==='hill'){title=`Sunny Hill · ${Math.round(groundHeight(active.x,active.z))} / 12 m`;detail='WASD to follow the cream trail. Your friend stays on the hill when you switch away.';}
  if(isLookout){title='You made it! · Scenic deck';detail='Enjoy the view. Your friend stays here, even when you choose another number. WASD to leave.';}
  if(BRIDGE_IDS.has(id)){title=place.name;detail='Follow the river from the mountains to the sea. Three bridges join the banks.';}
  if(isWater){
    const immersion=immersionFor(active,active.model.root.userData.visualHeight);
    const below=Math.max(0,WATER_PLAY.waterY-bodyHeight(active));
    title=id==='beach'?'Long Beach · Southern Sea':`${id==='seabed'?'Underwater garden':'Water play'} · ${below.toFixed(1)} blocks below surface`;
    detail=time<activityUntil?activityMessage:waterBallState.heldBy===active.number?'Face a direction with WASD, then F to throw. An underwater ball floats back up.':immersion.submerged?gardenTour?'Touring the garden loop. WASD, Z or X takes over.':'WASD to swim · Z up · X down. Release Z/X to hold your height. Tour the garden loop below.':id==='beach'?'Turtles swim ashore to bask. Enter the water to find fish, sea stars, and the beach ball.':'WASD to swim · Z up · X down. Your height stays steady when you release Z/X. F to play ball.';
  }
  if(id==='mountains'){title='The northern mountains';detail='Choose Mountain trail for the 105 m and 300 m decks, or Cable car for 1,000 m.';}
  if(isTrail){
    const altitude=Math.round(groundHeight(active.x,active.z));
    title=id==='summit'?'Mountain lookout · 300 m':id==='mid-deck'?'Rest terrace · 105 m':`Mountain trail · ${altitude} m`;
    const stop=guidedWalk&&MOUNTAIN_TRAIL[guidedWalk.end].y;
    detail=time<trailNoticeUntil?'The trail is busy. Walk around your friend with WASD.':
      guidedWalk?`Walking to ${stop===0?'the trailhead':stop+' m'} · Shift to speed up · WASD to steer`:
      id==='summit'?'Enjoy the view. Walk down when you’re ready.':
      id==='mid-deck'?'Rest here or take the next trail to 300 m.':'Walk with WASD or follow the path to 105 m and 300 m.';
  }
  if(isCable){
    title=id==='sky-deck'?'Sky deck · 1,000 m':'Cable car · Valley station';
    detail=panorama?'Drag to look around. Walk to return to your friend.':!atStation?'Explore on foot or go back to the station.':
      id==='sky-deck'?'Explore the deck or press F to return to town.':'Press F to ride to the 1,000 m sky deck.';
    if(riding()){
      const altitude=Math.round(passengerPose(cableState).y-.4);
      title=`Cable car · ${altitude} m · ${cableState.ascending?'Up to 1,000 m':'Down to town'}`;
      detail='Step off automatically at the station · Hold Space for 2× speed';
    }
  }
  if(id==='magic-land'){
    title='✦ '+magicLand.act;
    detail=`X runs east, Y north and Z up. Each square is ${GRID.unit} blocks.`;
  }
  if(id==='town-square'){title="Cube Square · Rubik’s cube statue";detail='A colorful cube balances on one corner, spinning at 50° per second.';}
  if(id==='pond'){title='The big duck pond';detail='Follow the shore and say hello to the ducks.';}

  if(isTrain){title=aboard?`Discovery Express · ${isDown(' ')?'2× speed':'all aboard'}`:'Discovery Train Park';detail=time<activityUntil?activityMessage:aboard?'Hold Space for twice the speed. Esc to step off. Switching friends also leaves the train.':'Ride through desert, rainforest, snowy peaks and farms. Approach animals to learn about them. F or Board train to ride.';}
  $('#activity-title').textContent=title;$('#activity-detail').textContent=detail;
}

function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();requestAnimationFrame(keepSelectedCardVisible);}
addEventListener('resize',resize);resize();selectFriend(27,true);
// Keep the number legible when a whole tower fits on screen. Only the plaque
// scales and faces the camera. Its home position includes hats and other props.
const towerPlaques=new WeakMap();
function updateTowerPlaques(distance){
  const unitsPerPixel=2*distance*Math.tan(camera.fov*Math.PI/360)/innerHeight;
  for(const player of players){
    if(player.height<16||player.width!==1||player.height!==player.number)continue;
    const root=player.model.root;
    if(!towerPlaques.has(root)){
      const plaque=root.getObjectByName('number '+player.number);
      towerPlaques.set(root,{plaque,home:plaque.position.y});
    }
    const {plaque,home}=towerPlaques.get(root);
    const size=player===active&&!riding()?THREE.MathUtils.clamp(unitsPerPixel*26,1,8):Math.max(1,player.height*.038);
    plaque.position.y=home+(size-1)*.62;
    plaque.scale.setScalar(size);
    plaque.quaternion.copy(root.quaternion).invert().multiply(camera.quaternion);
  }
}
function updateCamera(dt){
  if(trainState.rider!==null&&trainCameraFollow){const outward=trainPose(trainState).outward;orbit.yaw=angleLerp(orbit.yaw,Math.atan2(outward.x,outward.z),1-Math.exp(-dt*2));}
  if(keys.has('q'))orbit.yaw-=dt*1.25;if(keys.has('r'))orbit.yaw+=dt*1.25;
  const desired=new THREE.Vector3(active.x,trainState.rider===active.number?4:bodyHeight(active)+Math.max(1.4,active.height*.5),active.z);
  if(trainState.rider===null&&active.width===1&&active.height>=16){
    // Frame the label with the tower, but center on its face when zoomed in.
    const overview=THREE.MathUtils.smoothstep(orbit.targetDistance/active.height,1,2.4);
    desired.y=bodyHeight(active)+THREE.MathUtils.lerp(active.model.root.userData.faceCenter.y,active.height*.58,overview);
  }
  // Lift scenic framing above the visitor so tall landmarks clear the toolbar.
  if(inMagicLand(active)) {
    const lift=THREE.MathUtils.smoothstep(orbit.targetDistance,65,166);
    desired.y=Math.max(desired.y,30*lift);
  }
  if(currentPlace?.id==='town-square'&&orbit.targetDistance>=55){desired.y+=4;desired.z-=4;}
  if(currentPlace?.id==='park'&&orbit.targetDistance>=80){desired.y+=11;desired.z-=15;}
  if(BRIDGE_IDS.has(currentPlace?.id)&&orbit.targetDistance>=80){desired.x+=14;desired.y+=2;}
  if(currentPlace?.id==='beach'&&orbit.targetDistance>=80){desired.z+=15;desired.y+=3;}
  if(currentPlace?.id==='cable-base'&&!riding()&&orbit.targetDistance>=40){desired.y+=4;desired.z-=4;}
  if(currentPlace?.id==='sky-deck'&&!riding()&&orbit.targetDistance>=50)desired.y+=6;
  if(currentPlace?.id==='mountains'&&orbit.targetDistance>=80){desired.z-=10;desired.y+=18;}
  if(currentPlace?.id==='mountain-trail'&&orbit.targetDistance>=90){desired.y+=20;desired.z-=13;}
  if(guidedWalk?.autoCamera){
    const ahead=MOUNTAIN_TRAIL[THREE.MathUtils.clamp(guidedWalk.index+guidedWalk.direction*9,0,MOUNTAIN_TRAIL.length-1)];
    orbit.yaw=angleLerp(orbit.yaw,Math.atan2(active.x-ahead.x,active.z-ahead.z),1-Math.exp(-dt*2.5));
  }
  if(riding()){
    const pose=passengerPose(cableState);
    target.set(pose.x,pose.y+3.6,pose.z);
  }else target.lerp(desired,1-Math.exp(-dt*5));
  orbit.distance=THREE.MathUtils.lerp(orbit.distance,orbit.targetDistance,1-Math.exp(-dt*7));
  // Keep the character in the open space above the card tray, also on portrait screens.
  const distance=orbit.distance*(innerWidth<700&&!riding()?1.23:1);
  const focusPoints=riding()?[target]:trainState.rider===active.number?[{x:active.x,y:2,z:active.z}]:characterVisibilityPoints({
    x:active.x,y:bodyHeight(active),z:active.z,yaw:active.yaw,width:active.width,
    depth:active.definition.depth||1,cells:active.cells,face:active.model.root.userData.faceCenter,
  });
  const clearance=resolveCameraClearance({target,yaw:orbit.yaw,elevation:orbit.elevation,distance,focusPoints,occluders:cameraOccluders});
  cameraLift=smoothCameraLift(cameraLift,clearance.lift,dt);
  const effectiveElevation=THREE.MathUtils.clamp(orbit.elevation+cameraLift,.26,1.25);
  const position=orbitCameraPosition(target,orbit.yaw,effectiveElevation,distance);
  camera.position.set(position.x,position.y,position.z);
  camera.userData.effectiveElevation=effectiveElevation;
  if(watchingShow){
    magicLand.frameStage(camera);
  }else if(panorama){
    camera.position.copy(panorama);
    const out=orbitCameraPosition(panorama,orbit.yaw,effectiveElevation,-10);
    camera.lookAt(out.x,out.y,out.z);
  }else{
    // Keep the entire line of sight clear when a switchback or another
    // ridge lies between the orbit camera and the walker.
    if(Math.min(target.z,position.z)<68){
      let minimum=position.y;
      const samples=Math.ceil(distance/3);
      for(let i=1;i<=samples;i++){
        const t=i/samples;
        const x=target.x+(position.x-target.x)*t,z=target.z+(position.z-target.z)*t;
        if(z>=68)continue;
        const terrain=mountainHeight(x,z);
        minimum=Math.max(minimum,target.y+(terrain+.6-target.y)/t);
      }
      camera.position.y=minimum;
    }
    camera.lookAt(target);
  }
  camera.updateMatrixWorld();
  updateTowerPlaques(distance);
  const near=camera.position.y>400?2:.3;
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix();}
  const waterBlend=cameraWaterBlend(camera.position);
  const skyBlend=THREE.MathUtils.smoothstep(camera.position.y,65,970);
  landscape.setAerialView(skyBlend);
  scene.background.copy(skyColor).lerp(alpineSky,skyBlend).lerp(underwaterColor,waterBlend);
  scene.fog.color.copy(scene.background);
  scene.fog.near=THREE.MathUtils.lerp(260+skyBlend*865,28,waterBlend);
  scene.fog.far=THREE.MathUtils.lerp(800+skyBlend*1660,170,waterBlend);
  magicSky(scene,active);
  canvas.dataset.underwater=String(waterBlend>.5);
}
function updateBubbles(){
  const pickerTop=$('.friends-panel').getBoundingClientRect().top;
  for(const bubble of bubbles){
    const visible=!watchingShow&&!panorama&&!riding()&&time<bubble.until;
    if(visible){projection.set(bubble.player.x,trainState.rider===bubble.player.number?8:bubble.player.model.root.position.y+bubble.player.height+1.7,bubble.player.z).project(camera);
      const x=(projection.x*.5+.5)*innerWidth,y=(-projection.y*.5+.5)*innerHeight;
      const inView=projection.z<1&&projection.z>-1&&x>90&&x<innerWidth-90&&y>120&&y<pickerTop-12;
      const minTop=innerHeight<520?118:innerWidth<700?285:145;
      const bubbleY=Math.max(y,minTop+bubble.element.offsetHeight);
      // When the destination bar pushes a bubble down, keep it away from
      // off-center faces such as the dinosaur's head, even after a camera turn.
      let bubbleX=x;
      const half=bubble.element.offsetWidth/2;
      const root=bubble.player.model.root;
      if((bubbleY>y+8||bubble.player.height>=16&&bubble.player.width===1||inMagicLand(active)) && innerWidth>700){
        const face=root.userData.faceCenter;
        const headX=face?(root.localToWorld(projection.copy(face)).project(camera).x*.5+.5)*innerWidth:x;
        const direction=inMagicLand(active)||headX>x+12?-1:1;
        bubbleX=x+direction*(half+34);
      }
      bubbleX=THREE.MathUtils.clamp(bubbleX,half+6,innerWidth-half-6);
      bubble.element.classList.toggle('hidden',!inView||bubbleY>pickerTop-8);bubble.element.style.left=`${bubbleX}px`;bubble.element.style.top=`${bubbleY}px`;
    }else bubble.element.classList.add('hidden');
  }
  const pet=townPets.animalPoses().find(pose=>pose.id===petBubble.id);
  if(pet&&time<petBubble.until&&!modalOpen()){
    projection.set(pet.x,pet.y+(pet.height||1.6)+1.2,pet.z).project(camera);
    const x=(projection.x*.5+.5)*innerWidth,y=(-projection.y*.5+.5)*innerHeight;
    const visible=projection.z>-1&&projection.z<1&&x>55&&x<innerWidth-55&&y>135&&y<pickerTop-8;
    petBubble.element.classList.toggle('hidden',!visible);
    petBubble.element.style.left=`${x}px`;petBubble.element.style.top=`${y}px`;
  }else petBubble.element.classList.add('hidden');
  const blob=numberblobs.animalPoses().find(pose=>pose.id===blobBubble.id);
  if(blob&&time<blobBubble.until&&!modalOpen()){
    projection.set(blob.x,blob.y+(blob.height||1.2)+1.1,blob.z).project(camera);
    const x=(projection.x*.5+.5)*innerWidth,y=(-projection.y*.5+.5)*innerHeight;
    const visible=projection.z>-1&&projection.z<1&&x>65&&x<innerWidth-65&&y>125&&y<pickerTop-8;
    blobBubble.element.classList.toggle('hidden',!visible);
    blobBubble.element.style.left=`${THREE.MathUtils.clamp(x,135,innerWidth-135)}px`;blobBubble.element.style.top=`${y}px`;
  }else blobBubble.element.classList.add('hidden');
}

function updatePets(dt){
  const poses=players.filter(player=>player.number!==trainState.rider&&player.number!==cableState.rider&&player.model.root.visible)
    .map(player=>({number:player.number,x:player.x,y:bodyHeight(player),z:player.z,height:player.height,radius:player.radius}));
  townPets.update(dt,time,[...poses,...numberblobs.animalPoses()]);
  numberblobs.update(dt,time,[...poses,...townPets.animalPoses()]);
  if(riding()||trainState.rider===active.number||voiceUtterance||time<blobBubble.until)return;
  const greeting=townPets.greet(poses.find(player=>player.number===active.number),time);
  if(!greeting)return;
  petGreetingCount++;lastPetGreeting={...greeting,time};
  petBubble.id=greeting.id;petBubble.until=time+2.5;
  const name=document.createElement('span');name.className='speaker';name.textContent=greeting.species==='cat'?'Friendly cat':'Friendly dog';
  petBubble.element.replaceChildren(name,document.createTextNode(greeting.text));
  petAudio.play(greeting.species,Number(greeting.id.match(/\d+/)?.[0]||0));
  nextAutoSpeech=Math.max(nextAutoSpeech,time+2);
}
function animate(timestamp){
  requestAnimationFrame(animate);
  const dt=lastTime?Math.min((timestamp-lastTime)/1000,.05):1/60;lastTime=timestamp;if(document.hidden)return;time+=dt;
  if(!modalOpen()){
    const horizontal=Number(isDown('d','arrowright','right'))-Number(isDown('a','arrowleft','left'));
    const vertical=Number(isDown('s','arrowdown','down'))-Number(isDown('w','arrowup','up'));
    const swimmingInput=Number(isDown('z'))-Number(isDown('x'));
    if(horizontal||vertical||swimmingInput){watchStage(false);panorama=null;guidedWalk=null;gardenTour=null;}
    let velocity=movementVector(horizontal,vertical,orbit.yaw,keys.has('shift')?9:6);
    if(guidedWalk){
      const walking=walkVelocity(guidedWalk,active,dt,keys.has('shift'));
      if(walking)velocity=walking;
      else{guidedWalk=null;setEmotion(active,'excited',12);remark(active);updateLocation();}
    }
    if(gardenTour){
      let waypoint=gardenTour.points[gardenTour.index];
      while(waypoint&&Math.hypot(waypoint.x-active.x,waypoint.z-active.z)<.22){gardenTour.index++;waypoint=gardenTour.points[gardenTour.index];}
      if(!waypoint){gardenTour=null;activityMessage='Garden tour complete! Z to rise, or keep exploring with WASD.';activityUntil=time+5;}
      else{const dx=waypoint.x-active.x,dz=waypoint.z-active.z,d=Math.hypot(dx,dz),speed=Math.min(4,d/Math.max(dt,.001));velocity={x:dx/d*speed,z:dz/d*speed};}
    }
    const beforeY=bodyHeight(active);
    const travelled=riding()||trainState.rider!==null?0:moveWithCollisions(active,velocity.x*dt,velocity.z*dt,walkingObstacles(active),WORLD);
    if(guidedWalk){guidedWalk.stalled=travelled<.001?guidedWalk.stalled+dt:0;if(guidedWalk.stalled>1.5){guidedWalk=null;trailNoticeUntil=time+6;updateLocation();}}
    if(gardenTour){gardenTour.stalled=travelled<.001?gardenTour.stalled+dt:0;if(gardenTour.stalled>2){gardenTour=null;activityMessage='The path is busy. Use WASD to go around your friend.';activityUntil=time+5;}}
    if(riding())updateCable(dt);
    else if(trainState.rider!==null){stepTrain(trainState,dt,isDown(' '));const pose=trainPose(trainState);active.x=pose.x;active.z=pose.z;active.yaw=pose.yaw;}
    else{if(gardenTour)active.swimY=groundHeight(active.x,active.z);stepSwimming(active,dt,swimmingInput,beforeY);}
    active.moving=travelled>.001;
    if(active.moving)active.yaw=angleLerp(active.yaw,Math.atan2(velocity.x,velocity.z),1-Math.exp(-dt*13));
    roaming.update(players,active,dt,time);
    for(const player of players){
      if(player!==active)stepSwimming(player,0);
      if(!isInSea(player)&&(player.jump>0||player.jumpVelocity>0)){player.jumpVelocity-=18*dt;player.jump=Math.max(0,player.jump+player.jumpVelocity*dt);if(!player.jump)player.jumpVelocity=0;}
      player.model.root.visible=player.number!==trainState.rider&&!(watchingShow&&inMagicLand(player));
      const feetY=player.number===cableState.rider?passengerPose(cableState).y+.83:bodyHeight(player);
      player.model.root.position.set(player.x,feetY,player.z);player.model.root.rotation.y=player.yaw;
      applyMagicInk(player.model.root,inMagicLand(player));
      player.model.update(dt,{time:reducedMotion?0:time,moving:player.moving,emotion:player.emotion});
      if(player.moodUntil<time){setEmotion(player,['happy','happy','curious','excited','surprised','sleepy'][Math.floor(Math.random()*6)],18+Math.random()*19);}
    }
    updatePets(dt);
    if(time>=nextEncounter){
      nextEncounter=time+.25;
      updateAutomaticSpeech();
    }
    town.update(reducedMotion?0:time);park.update(reducedMotion?0:time);landscape.update(reducedMotion?0:time);seaLife.update(reducedMotion?0:time);underwaterGarden.update(reducedMotion?0:time);if(trainState.rider!==null)trainPark.update(trainState,reducedMotion?0:time);
    if(trainState.rider===null&&active.jump<.3)updateBallContact(ballState,active,dt);
    const goal=stepBall(ballState,dt);football.update(ballState,time);
    if(goal){activityMessage=`Goal! ${ballState.goals} scored. Back to the center!`;activityUntil=time+4;setEmotion(active,'excited',8);tone();}
    if(waterBallState.heldBy!==null){
      const carrier=players.find(player=>player.number===waterBallState.heldBy);
      if(!carrier||!inWaterPlayArea(carrier))releaseWaterBall(waterBallState,carrier);
      else updateHeldWaterBall(waterBallState,carrierPose(carrier),time);
    }
    stepWaterBall(waterBallState,dt,time);waterBall.update(waterBallState,reducedMotion?0:time);

  }else active.moving=false;
  updatePlot(active,reducedMotion?0:time,reducedMotion||modalOpen()?0:dt);
  updateCamera(dt);
  // An oversized selection ring must never spill over the edge of a cliff.
  const limit=isOnMountainRoute(active.x,active.z)?active.radius/1.02:Infinity;
  const radiusX=Math.min(limit,Math.max(.9,active.width*.57)),radiusZ=Math.min(limit,Math.max(.85,(active.depth||1)*.65));
  conformGroundMarker(selectedRing,{x:active.x,z:active.z,yaw:active.yaw,scaleX:radiusX,scaleZ:radiusZ,offset:.16},groundHeight);
  conformGroundMarker(selectionShadow,{x:active.x,z:active.z,yaw:active.yaw,scaleX:radiusX*.9,scaleZ:radiusZ*.85,offset:.13},groundHeight);
  selectedRing.visible=selectionShadow.visible=trainState.rider===null&&!riding()&&!panorama&&!watchingShow;
  const lightHeight=riding()?passengerPose(cableState).y:groundHeight(active.x,active.z);
  sunlight.target.position.set(active.x,lightHeight,active.z);sunlight.position.set(active.x-24,lightHeight+63,active.z-2);
  updateBubbles();renderer.render(scene,camera);
  frameCount++;
  if(timestamp-statsAt>500){
    fps=Math.round(frameCount*1000/(timestamp-statsAt));frameCount=0;statsAt=timestamp;updateLocation();if(active.number===21)updateBackpackButton();
    canvas.dataset.selected=String(active.number);canvas.dataset.ready='true';
    if(debug){$('#diagnostics').hidden=false;$('#diagnostics').textContent=JSON.stringify({renderer:'WebGL 2 · Three.js r180',fps,drawCalls:renderer.info.render.calls,geometries:renderer.info.memory.geometries,triangles:renderer.info.render.triangles,world:{...townCounts,roadFlowers:town.root.userData.roadFlowers,cabins:park.cabinCount,bridges:BRIDGES.length,riverFrom:RIVER.startZ,riverTo:RIVER.endZ,seaStart:COAST.seaStart,width:WORLD.width,depth:WORLD.depth,minX:WORLD.minX,minZ:WORLD.minZ},ball:{x:+ballState.x.toFixed(2),z:+ballState.z.toFixed(2),speed:+Math.hypot(ballState.vx,ballState.vz).toFixed(2),goals:ballState.goals,kicks:kickCount},waterBall:{x:+waterBallState.x.toFixed(2),y:+waterBallState.y.toFixed(2),z:+waterBallState.z.toFixed(2),vx:+waterBallState.vx.toFixed(2),vz:+waterBallState.vz.toFixed(2),mode:waterBallState.mode,heldBy:waterBallState.heldBy,throws:throwCount},pets:{counts:townPets.counts,greetings:petGreetingCount,lastGreeting:lastPetGreeting,audio:{...petAudio.state,muted},animals:townPets.diagnosticSnapshot()},numberblobs:{count:numberblobs.blobs.length,greetings:blobGreetingCount,lastGreeting:lastBlobGreeting,residents:numberblobs.diagnosticSnapshot()},seaLife:{counts:seaLife.counts},garden:{counts:underwaterGarden.counts,touring:!!gardenTour,waypoint:gardenTour?.index},cable:{...cableState,pose:passengerPose(cableState),hidden:!active.model.root.visible},train:{...trainState,pose:trainPose(trainState),hidden:!active.model.root.visible},trail:guidedWalk?{direction:guidedWalk.direction,index:guidedWalk.index}:null,characters:players.length,hopCount:hopCount,unitCubes:CHARACTERS.reduce((sum,p)=>sum+p.cells.length,0),selected:{number:active.number,x:+active.x.toFixed(2),z:+active.z.toFixed(2),width:active.width,height:active.height,depth:active.depth,form:active.formId,shapeKind:active.definition.shapeKind||'original',shapeLabel:active.definition.label||'Original shape',cubes:active.cells.length,mood:active.emotion,jump:+active.jump.toFixed(2),altitude:+(riding()?passengerPose(cableState).y-.4:bodyHeight(active)).toFixed(3),floor:+groundHeight(active.x,active.z).toFixed(2),swimY:active.swimY,staying:shouldStayAtScenicSpot(active),water:immersionFor(active,active.model.root.userData.visualHeight)},speech:{text:active.lastText,kind:active.lastRemarkKind,spoken:bubbles[0].element.dataset.spoken||'',speaker:active.number,nearbyNumber:active.lastNearbyNumber??null,mathMode:lastMathMode,nextAutomaticAt:nextAutoSpeech,numberEncounters:numberEncounters.state(),voices:!muted,voice:voiceState},roaming:players.filter(p=>p!==active).map(p=>({number:p.number,x:+p.x.toFixed(2),z:+p.z.toFixed(2),moving:p.moving,...roaming.stateFor(p)})),camera:{underwater:cameraWaterBlend(camera.position)>.5,y:+camera.position.y.toFixed(2),yaw:+orbit.yaw.toFixed(2),elevation:+orbit.elevation.toFixed(2),distance:+orbit.distance.toFixed(1)},place:currentPlace?.id,errors},null,2);}
  }
}
updatePlot(active,0,0);updateCamera(1);renderer.render(scene,camera);$('#loading').hidden=true;
requestAnimationFrame(animate);
setTimeout(()=>{if(!active.lastText&&!modalOpen()&&!document.hidden){remark(active);if(document.activeElement===document.body)focusGame();}},900);
