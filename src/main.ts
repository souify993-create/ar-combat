import * as THREE from 'three';
import './style.css';

type WeaponId = 'm416' | 'akm' | 'awm';
const weapons: { id: WeaponId; name: string; label: string }[] = [
  { id: 'm416', name: 'M416', label: 'TACTICAL' },
  { id: 'akm', name: 'AKM', label: 'BATTLE-WORN' },
  { id: 'awm', name: 'AWM', label: 'SNIPER' }
];

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
<main class="game-shell">
  <header class="topbar"><a class="brand" href="#"><span class="brand-mark">A</span> AR <b>COMBAT</b></a><span class="live-pill"><i></i> ANDROID FIELD TEST</span></header>
  <section class="game-stage" id="stage">
    <video id="camera" autoplay playsinline muted></video>
    <div class="stage-vignette"></div><div class="stage-grid"></div>
    <div class="stage-top"><span id="camera-state">CAMERA OFF</span><span class="mode-pill">HYBRID MODE</span></div>
    <div class="crosshair" aria-hidden="true"><i></i></div>
    <div class="target" id="target" role="img" aria-label="Virtual practice target"><div class="target-core"></div><span>VIRTUAL TARGET</span></div>
    <div class="stage-center" id="stage-message"><div class="radar-icon">⌖</div><b>YOUR ARENA IS WAITING</b><span>Start the camera to enter a safe practice space</span><button id="start-btn" class="start-btn">ENTER ARENA <b>↗</b></button></div>
    <div class="score-hud"><div><small>SCORE</small><b id="score">0000</b></div><div><small>HITS</small><b id="hits">00</b></div><div><small>STREAK</small><b id="streak">x0</b></div></div>
    <div class="weapon-view"><canvas id="weapon-canvas"></canvas><span id="weapon-view-name">M416 / TACTICAL</span></div>
    <button class="fire-btn" id="fire-btn" disabled aria-label="Fire at virtual target"><span class="fire-ring">◎</span><b>FIRE</b></button>
    <div class="reload-hint" id="feedback">TARGET PRACTICE · VIRTUAL ONLY</div>
    <div class="stage-bottom"><span>AR COMBAT <b> // TRAINING SIM</b></span><span id="ammo">READY</span></div>
  </section>
  <section class="loadout">
    <div class="loadout-heading"><div><small>YOUR LOADOUT</small><h1>SELECT <em>WEAPON</em></h1></div><span>01 / 03</span></div>
    <div class="weapon-list">
      ${weapons.map((w,i)=>`<button class="weapon-choice ${i===0?'chosen':''}" data-weapon="${w.id}" aria-pressed="${i===0}"><span class="weapon-num">0${i+1}</span><span class="weapon-copy"><b>${w.name}</b><small>${w.label}</small></span><span class="choice-check">✓</span></button>`).join('')}
    </div>
    <p class="safety"><b>SAFE PLAY:</b> Stay stationary in a clear space. Targets are virtual practice graphics. Never point your phone at people, animals or traffic.</p>
  </section>
</main>`;

let stream: MediaStream | null = null;
let selected: WeaponId = 'm416';
let score = 0, hits = 0, streak = 0, targetTimeout = 0, targetVisible = false;
const video = document.querySelector<HTMLVideoElement>('#camera')!;
const stage = document.querySelector<HTMLElement>('#stage')!;
const target = document.querySelector<HTMLElement>('#target')!;
const fireBtn = document.querySelector<HTMLButtonElement>('#fire-btn')!;
const feedback = document.querySelector<HTMLElement>('#feedback')!;
const scoreEl = document.querySelector<HTMLElement>('#score')!;
const hitsEl = document.querySelector<HTMLElement>('#hits')!;
const streakEl = document.querySelector<HTMLElement>('#streak')!;
const ammoEl = document.querySelector<HTMLElement>('#ammo')!;

function showFeedback(message: string) { feedback.textContent = message; }
function spawnTarget() {
  if (!stream || targetVisible) return;
  const rect = stage.getBoundingClientRect();
  const x = 18 + Math.random() * 64;
  const y = 22 + Math.random() * 43;
  target.style.left = x + '%'; target.style.top = y + '%';
  target.classList.add('visible'); targetVisible = true;
  showFeedback('TARGET DETECTED · TAP FIRE');
  window.clearTimeout(targetTimeout);
  targetTimeout = window.setTimeout(() => {
    target.classList.remove('visible'); targetVisible = false;
    streak = 0; streakEl.textContent = 'x0';
    if (stream) window.setTimeout(spawnTarget, 700);
  }, 6500);
}
function fire() {
  if (!stream) { showFeedback('ACTIVATE THE CAMERA FIRST'); return; }
  fireBtn.classList.remove('recoil'); void fireBtn.offsetWidth; fireBtn.classList.add('recoil');
  if (targetVisible) {
    window.clearTimeout(targetTimeout);
    target.classList.remove('visible'); targetVisible = false;
    score += 100 + streak * 25; hits += 1; streak += 1;
    scoreEl.textContent = String(score).padStart(4,'0');
    hitsEl.textContent = String(hits).padStart(2,'0');
    streakEl.textContent = 'x' + streak;
    showFeedback('TARGET HIT  +'+(100+(streak-1)*25)+' POINTS');
    ammoEl.textContent = 'HIT CONFIRMED';
    window.setTimeout(spawnTarget, 900);
  } else {
    streak = 0; streakEl.textContent = 'x0';
    showFeedback('MISSED · WAIT FOR THE NEXT TARGET');
    ammoEl.textContent = 'SHOT FIRED';
  }
}
async function startCamera() {
  if (stream) return;
  if (!navigator.mediaDevices?.getUserMedia) { showFeedback('CAMERA NEEDS HTTPS AND A SUPPORTED BROWSER'); return; }
  try {
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
    video.srcObject = stream; await video.play();
    stage.classList.add('active');
    document.querySelector('#camera-state')!.textContent = 'LIVE CAMERA';
    document.querySelector('#stage-message')!.classList.add('gone');
    fireBtn.disabled = false;
    document.querySelector('#start-btn')!.textContent = 'CAMERA ACTIVE';
    showFeedback('ARENA READY · FIND A CLEAR SPACE');
    window.setTimeout(spawnTarget, 1400);
  } catch (e) {
    const name = e instanceof Error ? e.name : '';
    showFeedback(name === 'NotAllowedError' ? 'CAMERA PERMISSION DENIED · ALLOW CAMERA ACCESS' : 'CAMERA COULD NOT START · TRY AGAIN');
  }
}
document.querySelector('#start-btn')!.addEventListener('click', () => void startCamera());
fireBtn.addEventListener('click', fire);
target.addEventListener('click', fire);
document.querySelectorAll<HTMLButtonElement>('.weapon-choice').forEach(button => button.addEventListener('click', () => {
  selected = button.dataset.weapon as WeaponId;
  document.querySelectorAll('.weapon-choice').forEach(b => { b.classList.remove('chosen'); b.setAttribute('aria-pressed','false'); });
  button.classList.add('chosen'); button.setAttribute('aria-pressed','true');
  document.querySelector('#weapon-view-name')!.textContent = selected.toUpperCase() + ' / ' + weapons.find(w=>w.id===selected)!.label;
  buildWeapon(selected);
}));
window.addEventListener('pagehide', () => stream?.getTracks().forEach(t=>t.stop()));

// Procedural, lit 3D weapon geometry for the in-hand preview. These are real Three.js meshes,
// not CSS drawings; licensed high-detail GLB assets can replace them in the asset milestone.
const canvas = document.querySelector<HTMLCanvasElement>('#weapon-canvas')!;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34,1,.1,100);
camera.position.set(0,1.0,7.2); camera.lookAt(0,0,0);
const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
scene.add(new THREE.HemisphereLight(0xe4efff,0x2a241d,2.1));
const keyLight = new THREE.DirectionalLight(0xffffff,2.6); keyLight.position.set(-3,5,5); scene.add(keyLight);
const fill = new THREE.DirectionalLight(0x91a9bc,1.2); fill.position.set(3,-2,2); scene.add(fill);
let weaponGroup = new THREE.Group(); scene.add(weaponGroup);
const mat=(color:string,metalness=.45,roughness=.42)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
function box(parent:THREE.Group, size:[number,number,number], pos:[number,number,number], material:THREE.Material, bevel=0) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material); mesh.position.set(...pos); parent.add(mesh); return mesh;
}
function cylinder(parent:THREE.Group,r1:number,r2:number,length:number,pos:[number,number,number],material:THREE.Material,axis='x') {
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,length,16),material);
  if(axis==='x') mesh.rotation.z=Math.PI/2; mesh.position.set(...pos); parent.add(mesh); return mesh;
}
function buildWeapon(id:WeaponId) {
  scene.remove(weaponGroup); weaponGroup=new THREE.Group(); scene.add(weaponGroup);
  const metal=mat(id==='awm'?'#59695a':'#59616a',.82,.28), dark=mat('#171c20',.65,.34), rubber=mat('#252a2b',.05,.78);
  const wood=mat('#805332',.12,.58), accent=mat('#a0a8a9',.8,.25);
  const isAwm=id==='awm', isAkm=id==='akm';
  const length=isAwm?4.9:3.8;
  box(weaponGroup,[length,.28,.34],[0,0,0],metal);
  box(weaponGroup,[.85,.34,.39],[-length*.42,0,0],isAkm?wood:rubber);
  box(weaponGroup,[.62,.23,.29],[.35,-.24,0],rubber);
  box(weaponGroup,[.2,.55,.25],[.12,-.36,0],dark).rotation.z=-.18;
  cylinder(weaponGroup,.055,.055,isAwm?2.1:1.45,[length*.48,.035,0],dark);
  cylinder(weaponGroup,.105,.105,.16,[length*.48+.9,.035,0],accent);
  box(weaponGroup,[.52,.12,.29],[-.12,.2,0],dark);
  box(weaponGroup,[.22,.16,.2],[.2,.26,0],accent);
  // Rails, vents, pins and receiver details add readable depth at phone scale.
  for(let i=0;i<7;i++) box(weaponGroup,[.045,.055,.37],[-.9+i*.27,.17,0],dark);
  for(let i=0;i<5;i++) cylinder(weaponGroup,.035,.035,.025,[-.35+i*.16,-.01,.19],accent,'z');
  // Sight / optic.
  if(isAwm) {
    cylinder(weaponGroup,.17,.17,.72,[.15,.48,0],dark,'x');
    cylinder(weaponGroup,.2,.2,.08,[.15,.48,.37],accent,'x');
    cylinder(weaponGroup,.2,.2,.08,[.15,.48,-.37],accent,'x');
    box(weaponGroup,[.28,.12,.22],[.15,.3,0],dark);
  } else {
    box(weaponGroup,[.34,.16,.24],[.12,.37,0],dark);
    box(weaponGroup,[.22,.12,.18],[.12,.49,0],accent);
  }
  // Magazine.
  const mag=box(weaponGroup,[.34,.62,.25],[.05,-.49,0],isAkm?wood:dark);
  mag.rotation.z=.12;
  // Front handguard bands and muzzle details.
  for(let i=0;i<4;i++) box(weaponGroup,[.055,.31,.38],[.65+i*.16,.01,0],dark);
  box(weaponGroup,[.18,.13,.36],[length*.48+.55,.03,0],dark);
  weaponGroup.rotation.set(-.12,-.24,-.10);
  weaponGroup.scale.set(isAwm?.88:1, isAwm?.88:1, 1);
}
buildWeapon('m416');
function resize() { const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight); renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(canvas.parentElement!); resize();
function animate(){ weaponGroup.rotation.y=-.24+Math.sin(performance.now()*.00055)*.035; renderer.render(scene,camera); requestAnimationFrame(animate); }
animate();
