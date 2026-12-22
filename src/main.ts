import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import './style.css';

type WeaponId='m416'|'akm'|'awm';
const weaponNames:Record<WeaponId,string>={m416:'M416',akm:'AKM',awm:'AWM'};
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`
<main class="game">
 <video id="camera" autoplay playsinline muted></video><div class="shade"></div>
 <header class="hud-top"><div class="game-logo">AR <b>COMBAT</b><small>HYBRID FIELD</small></div><div class="status"><i></i><span id="cam-state">CAMERA OFF</span></div><button id="exit-btn" class="icon-btn" aria-label="Exit camera">×</button></header>
 <section class="stats"><div class="stat"><small>HEALTH</small><b id="hp-number">100</b><div class="hp-track"><i id="hp-fill"></i></div></div><div class="stat"><small>SCORE</small><b id="score">0000</b></div><div class="stat"><small>HITS</small><b id="hits">00</b></div></section>
 <div class="reticle" aria-hidden="true"><i></i></div>
 <div id="target" class="target" aria-label="Virtual practice target"><span></span><small>TARGET</small></div>
 <div id="welcome" class="welcome"><div class="eyebrow">MOBILE AR FPS · TRAINING MODE</div><h1>ENTER THE<br><em>ARENA</em></h1><p>Camera-based virtual target practice.</p><button id="start-btn" class="primary">START GAME <span>↗</span></button></div>
 <div class="weapon-render"><canvas id="weapon-canvas"></canvas></div>
 <div class="weapon-tag"><span id="weapon-label">M416</span><button id="loadout-btn">CHANGE ▴</button></div>
 <div id="loadout" class="loadout hidden"><button data-weapon="m416" class="selected">M416</button><button data-weapon="akm">AKM</button><button data-weapon="awm">AWM</button></div>
 <div class="ammo"><small>AMMO</small><b id="ammo-count">30 <i>/ 120</i></b><button id="reload-btn" class="reload-btn" disabled>↻ RELOAD</button></div>
 <button id="aim-btn" class="aim-btn hidden" disabled>AIM</button>
 <button id="fire-btn" class="fire" disabled aria-label="Fire at virtual target"><span>◎</span><small>FIRE</small></button>
 <div id="message" class="message">WAITING FOR CAMERA</div>
 <footer class="hud-bottom"><span>TRAINING SIMULATION</span><span id="score-foot">SCORE 0000</span></footer>
 <button id="recenter" class="recenter" aria-label="Recenter target">⌖</button>
 <p class="safety">VIRTUAL TARGETS ONLY · KEEP PHONE POINTED AWAY FROM PEOPLE, ANIMALS AND TRAFFIC</p>
</main>`;

let stream:MediaStream|null=null, selected:WeaponId='m416', score=0,hits=0,ammo=30,reserve=120,reloading=false,aimHeld=false,reloadTimer=0,targetTimer=0,targetVisible=false;
const ammoConfig:Record<WeaponId,{mag:number;reserve:number;reloadMs:number}>={m416:{mag:30,reserve:120,reloadMs:1450},akm:{mag:30,reserve:90,reloadMs:1650},awm:{mag:5,reserve:25,reloadMs:2100}};
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const stage=$<HTMLElement>('app'),video=$<HTMLVideoElement>('camera'),target=$<HTMLElement>('target');
const fire=$<HTMLButtonElement>('fire-btn'),message=$<HTMLElement>('message');
function say(s:string){message.textContent=s}
function updateAmmo(){ $('ammo-count').innerHTML=ammo+' <i>/ '+reserve+'</i>'; const rb=$<HTMLButtonElement>('reload-btn'); rb.disabled=!stream||reloading||reserve===0||ammo===ammoConfig[selected].mag; rb.textContent=reloading?'RELOADING…':'↻ RELOAD'; }
function reload(){ if(!stream||reloading||reserve<=0||ammo===ammoConfig[selected].mag)return; reloading=true;aimHeld=false;reloadMotion=1; playWeaponAction('AWM_Reload_Blockout'); fire.disabled=true; updateAmmo(); $('reload-btn').classList.add('is-reloading'); say('RELOADING'); reloadTimer=window.setTimeout(()=>{const need=ammoConfig[selected].mag-ammo;const loaded=Math.min(need,reserve);ammo+=loaded;reserve-=loaded;reloading=false;reloadMotion=0;playWeaponAction('AWM_Idle',true);fire.disabled=false;$('reload-btn').classList.remove('is-reloading');updateAmmo();say('RELOAD COMPLETE');},ammoConfig[selected].reloadMs); }
function spawnTarget(){
 if(!stream||targetVisible)return;
 target.style.left=(19+Math.random()*62)+'%';target.style.top=(22+Math.random()*42)+'%';
 target.classList.add('visible');targetVisible=true;say('TARGET ACQUIRED');
 window.clearTimeout(targetTimer);
 targetTimer=window.setTimeout(()=>{target.classList.remove('visible');targetVisible=false;say('TARGET LOST');if(stream)window.setTimeout(spawnTarget,850)},7000);
}
function shoot(){
 if(!stream||reloading)return;
 if(ammo<=0){say('MAGAZINE EMPTY · RELOAD');reload();return}
 ammo--; recoil=Math.min(recoil+.22,.48); playWeaponAction('AWM_Fire'); updateAmmo();
 if(ammo===0&&reserve>0)window.setTimeout(reload,350);
 fire.classList.remove('kick');void fire.offsetWidth;fire.classList.add('kick');
 if(targetVisible){
  clearTimeout(targetTimer);target.classList.remove('visible');targetVisible=false;
  score+=100;hits++;
  $('score').textContent=String(score).padStart(4,'0');$('score-foot').textContent='SCORE '+String(score).padStart(4,'0');
  $('hits').textContent=String(hits).padStart(2,'0');say('TARGET HIT  +100');
  setTimeout(spawnTarget,800);
 }else say('MISS · TRACK THE TARGET');
}
async function start(){
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
  video.srcObject=stream;await video.play();document.querySelector('.game')!.classList.add('playing');
  $('cam-state').textContent='LIVE';$('welcome').classList.add('hidden');fire.disabled=false;$<HTMLButtonElement>('aim-btn').disabled=selected!=='awm';$<HTMLButtonElement>('reload-btn').disabled=false;ammo=ammoConfig[selected].mag;reserve=ammoConfig[selected].reserve;updateAmmo();say('ARENA READY');setTimeout(spawnTarget,1200);
 }catch(e){say(e instanceof Error&&e.name==='NotAllowedError'?'CAMERA PERMISSION DENIED':'CAMERA UNAVAILABLE · USE HTTPS')}
}
$('start-btn').addEventListener('click',()=>void start());
fire.addEventListener('click',shoot);target.addEventListener('click',shoot);$('reload-btn').addEventListener('click',reload);
const aimButton=$<HTMLButtonElement>('aim-btn');
aimButton.addEventListener('pointerdown',(event)=>{if(!stream||selected!=='awm'||reloading)return;event.preventDefault();aimHeld=true;aimButton.setPointerCapture(event.pointerId);playWeaponAction('AWM_Aim');});
const releaseAim=()=>{if(!aimHeld)return;aimHeld=false;if(!reloading)playWeaponAction('AWM_Aim_Release');};
aimButton.addEventListener('pointerup',releaseAim);aimButton.addEventListener('pointercancel',releaseAim);aimButton.addEventListener('lostpointercapture',releaseAim);
$('exit-btn').addEventListener('click',()=>{aimHeld=false;playWeaponAction('AWM_Idle',true);stream?.getTracks().forEach(t=>t.stop());stream=null;window.clearTimeout(reloadTimer);reloading=false;document.querySelector('.game')!.classList.remove('playing');video.srcObject=null;fire.disabled=true;$<HTMLButtonElement>('reload-btn').disabled=true;$('cam-state').textContent='CAMERA OFF';$('welcome').classList.remove('hidden');target.classList.remove('visible');targetVisible=false;say('CAMERA STOPPED')});
$('loadout-btn').addEventListener('click',()=>$('loadout').classList.toggle('hidden'));
document.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach(b=>b.addEventListener('click',()=>{
 if(reloading)return;
 selected=b.dataset.weapon as WeaponId;aimHeld=false;$('aim-btn').classList.toggle('hidden',selected!=='awm');$<HTMLButtonElement>('aim-btn').disabled=selected!=='awm'||!stream;ammo=ammoConfig[selected].mag;reserve=ammoConfig[selected].reserve;updateAmmo();$('weapon-label').textContent=weaponNames[selected];
 document.querySelectorAll('[data-weapon]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$('loadout').classList.add('hidden');buildWeapon(selected);
}));
$('recenter').addEventListener('click',()=>{if(stream){target.classList.remove('visible');targetVisible=false;setTimeout(spawnTarget,250)}});
window.addEventListener('pagehide',()=>stream?.getTracks().forEach(t=>t.stop()));

// Load the uploaded AWM GLB as the real in-game weapon asset.
const canvas=$<HTMLCanvasElement>('weapon-canvas');
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100);
camera.position.set(0,.15,6.0);camera.lookAt(0,-.18,0);
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.2;
scene.add(new THREE.HemisphereLight(0xeaf2ff,0x51463a,2.4));
scene.add(new THREE.AmbientLight(0xffffff,0.65));
const light=new THREE.DirectionalLight(0xffffff,3.0);light.position.set(-3,5,5);scene.add(light);
const fillLight=new THREE.DirectionalLight(0xb8d4ff,1.15);fillLight.position.set(4,1,3);scene.add(fillLight);
let group=new THREE.Group();scene.add(group);
const loader=new GLTFLoader();
let loadToken=0;
let recoil=0, reloadMotion=0, idleBob=0;
let activeMixer:THREE.AnimationMixer|null=null;
let weaponActions=new Map<string,THREE.AnimationAction>();
let currentWeaponAction:THREE.AnimationAction|null=null;
const animationClock=new THREE.Clock();
function playWeaponAction(name:string,loop=false){
 const action=weaponActions.get(name);
 if(!action)return;
 if(currentWeaponAction&&currentWeaponAction!==action)currentWeaponAction.fadeOut(.055);
 action.reset();
 action.enabled=true;
 action.setEffectiveTimeScale(1);
 action.setEffectiveWeight(1);
 if(loop){action.setLoop(THREE.LoopRepeat,Infinity);action.clampWhenFinished=false;}
 else{action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;}
 action.fadeIn(.055).play();
 currentWeaponAction=action;
 // The AWM reload is authored across three synchronized GLB actions:
 // arm pose + magazine extraction/seating + bolt cycle.
 if(name==='AWM_Reload_Blockout'){
  for(const partName of ['AWM_Magazine_Reload','AWM_Bolt_Cycle']){
   const partAction=weaponActions.get(partName);
   if(!partAction)continue;
   partAction.reset();
   partAction.enabled=true;
   partAction.setLoop(THREE.LoopOnce,1);
   partAction.clampWhenFinished=true;
   partAction.setEffectiveTimeScale(1);
   partAction.setEffectiveWeight(1);
   partAction.fadeIn(.055).play();
  }
 }
 if(!loop&&activeMixer){
  const onFinished=(event:any)=>{
   if(event.action!==action)return;
   activeMixer?.removeEventListener('finished',onFinished);
   if(currentWeaponAction===action){currentWeaponAction=null;playWeaponAction(aimHeld?'AWM_Aim_Hold':'AWM_Idle',true);}
  };
  activeMixer.addEventListener('finished',onFinished);
 }
}
// Keep the authored first-person pivot. AWM assets include weapon-view metadata;
// centering their full bounding box breaks the hand-to-grip alignment.
const weaponHomes:Record<WeaponId,THREE.Vector3>={
 m416:new THREE.Vector3(.52,-.62,0),
 akm:new THREE.Vector3(.52,-.62,0),
 // The AWM is angled across the lower foreground so its side profile,
 // optic and both supporting arms read clearly in portrait first-person view.
 awm:new THREE.Vector3(.10,-.62,0)
};
const weaponHomeRotationY:Record<WeaponId,number>={m416:0,akm:0,awm:Math.PI/4};
const assetPaths:Record<WeaponId,string>={m416:'/assets/weapons/m416_first_person.glb',akm:'/assets/weapons/akm_first_person.glb',awm:'/assets/weapons/awm_first_person_animated.glb'};
function buildFallback(id:WeaponId){
 const g=new THREE.Group(),metal=new THREE.MeshStandardMaterial({color:id==='awm'?'#586858':'#424950',metalness:.7,roughness:.36});
 const part=(size:[number,number,number],pos:[number,number,number])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...size),metal);m.position.set(...pos);g.add(m)};
 part([3.5,.24,.22],[0,0,0]);part([1.0,.32,.28],[-1.1,-.22,0]);part([.22,.7,.2],[.1,-.42,0]);part([2.2,.08,.08],[2.2,.03,0]);return g;
}
function buildWeapon(id:WeaponId){
 const token=++loadToken;
 activeMixer=null;weaponActions.clear();currentWeaponAction=null;
 scene.remove(group);group=new THREE.Group();scene.add(group);
 const path=assetPaths[id];
 if(!path){group.add(buildFallback(id));say('3D MODEL NOT UPLOADED · USING PREVIEW');return}
 say('LOADING 3D WEAPON…');
 loader.load(path,(gltf)=>{
  if(token!==loadToken)return;
  const model=gltf.scene;
  // Read the first-person authoring data embedded in the GLB (scale + hip pose).
  // Unlike bounding-box recentering, this preserves the authored relationship
  // between the rifle, both hands and the armature.
  const fpNode=model.getObjectByName('FP_'+id);
  const fpRaw=(fpNode?.userData?.fp ?? model.userData?.fp) as string|undefined;
  let fpMeta:{K?:number;hip?:{pos?:number[];rot?:number[]}}|null=null;
  if(fpRaw){try{fpMeta=JSON.parse(fpRaw)}catch{fpMeta=null}}
  if(fpMeta?.K){
    model.scale.setScalar(fpMeta.K);
    const p=fpMeta.hip?.pos;
    if(p?.length===3)model.position.set(p[0],p[1],p[2]);
    const r=fpMeta.hip?.rot;
    if(r?.length===3)model.rotation.set(THREE.MathUtils.degToRad(r[0]),THREE.MathUtils.degToRad(r[1]),THREE.MathUtils.degToRad(r[2]));
  }else{
    // Fallback only for GLBs without first-person authoring metadata.
    model.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    const targetLength=id==='awm'?2.52:3.2;
    const scale=targetLength/(Math.max(size.x,size.y,size.z)||1);
    model.scale.setScalar(scale);
    model.position.set(-center.x*scale,-center.y*scale,-center.z*scale);
  }
  group.add(model);
  group.rotation.set(0,weaponHomeRotationY[id],0); group.position.copy(weaponHomes[id]);
  if(id==='awm'){
   // Restore a clean military palette when the source GLB has no external maps.
   const palette:Record<string,{color:number;metalness:number;roughness:number}>={
    arms:{color:0x66705b,metalness:.04,roughness:.86},
    lambert3:{color:0x69785b,metalness:.28,roughness:.68},
    lambert2:{color:0x242b30,metalness:.76,roughness:.38},
    glass_lambert1:{color:0x1f4357,metalness:.12,roughness:.16}
   };
   model.traverse((node)=>{
    if(!(node instanceof THREE.Mesh))return;
    const materials=Array.isArray(node.material)?node.material:[node.material];
    for(const material of materials){
     const look=palette[material.name];
     if(look&&material instanceof THREE.MeshStandardMaterial){
      material.color.setHex(look.color);
      material.metalness=look.metalness;
      material.roughness=look.roughness;
      material.needsUpdate=true;
     }
    }
    node.frustumCulled=false;
   });
  }else{
   model.traverse((node)=>{if(node instanceof THREE.Mesh)node.frustumCulled=false;});
  }
  activeMixer=gltf.animations.length?new THREE.AnimationMixer(model):null;
  weaponActions=new Map();
  currentWeaponAction=null;
  if(activeMixer){
   for(const clip of gltf.animations)weaponActions.set(clip.name,activeMixer.clipAction(clip));
   // Do not play every exported clip at once: Idle is the base pose, while
   // Fire and Reload are one-shots triggered by their corresponding controls.
   if(id==='awm')playWeaponAction('AWM_Idle',true);
  }
  say(weaponNames[id]+' FIRST-PERSON RIG LOADED');
 },undefined,(error)=>{
  if(token!==loadToken)return;
  console.error('Could not load weapon GLB',error);
  activeMixer=null;weaponActions.clear();currentWeaponAction=null;
  group.add(buildFallback(id));say('MODEL LOAD FAILED · CHECK GLB FILE');
 });
}
buildWeapon(selected);
function resize(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas.parentElement!);resize();
function animate(){
 const t=performance.now()*.001;
 recoil*=.84;
 if(group.children.length){
  const reloadDip=reloading?Math.sin(t*8)*.035:0;
  const sway=Math.sin(t*1.7)*.009;
  const home=weaponHomes[selected];
  group.position.x=THREE.MathUtils.lerp(group.position.x,home.x+sway,.12);
  group.position.y=THREE.MathUtils.lerp(group.position.y,home.y-recoil*.18-reloadDip,.18);
  group.position.z=THREE.MathUtils.lerp(group.position.z,recoil*.28,.2);
  group.rotation.x=THREE.MathUtils.lerp(group.rotation.x,recoil*.42+(reloading?-.08:0),.16);
  group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,weaponHomeRotationY[selected]+Math.sin(t*1.1)*.008,.08);
  group.rotation.z=THREE.MathUtils.lerp(group.rotation.z,reloading?Math.sin(t*5)*.025:0,.12);
 }
 if(activeMixer)activeMixer.update(Math.min(animationClock.getDelta(),.05));else animationClock.getDelta();
 renderer.render(scene,camera);requestAnimationFrame(animate)
}animate();
