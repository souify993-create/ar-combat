import * as THREE from 'three';
import './style.css';

type WeaponId = 'm416' | 'akm' | 'awm';
type Weapon = { id: WeaponId; name: string; subtitle: string; className: string };

const weapons: Weapon[] = [
  { id: 'm416', name: 'M416', subtitle: 'TACTICAL', className: 'm416' },
  { id: 'akm', name: 'AKM', subtitle: 'BATTLE-WORN', className: 'akm' },
  { id: 'awm', name: 'AWM', subtitle: 'SNIPER', className: 'awm' }
];

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <a class="brand" href="#" aria-label="AR Combat home"><span class="brand-mark">A</span><span>AR <b>COMBAT</b></span></a>
      <span class="build-tag">ANDROID PROTOTYPE <i></i></span>
    </header>
    <section class="hero">
      <div class="eyebrow"><span></span> REAL WORLD. VIRTUAL BATTLEFIELD.</div>
      <h1>YOUR WORLD.<br><em>YOUR ARENA.</em></h1>
      <p class="intro">Turn a safe space around you into an augmented reality game arena. Choose your loadout and enter the simulation.</p>
      <div class="status-row"><span class="status-dot"></span><span id="status">CAMERA NOT ACTIVE</span><span class="status-divider">/</span><span id="ar-status">CHECKING AR SUPPORT</span></div>
    </section>
    <section class="arena" id="arena">
      <video id="camera" autoplay playsinline muted></video>
      <div class="camera-shade"></div>
      <div class="scan-grid"></div>
      <div class="arena-corners"></div>
      <div class="arena-message" id="arena-message"><div class="crosshair-large">+</div><b>ARENA STANDBY</b><span>Activate the camera to preview your surroundings</span></div>
      <div class="camera-label"><span class="rec-dot"></span> LIVE ENVIRONMENT <small id="camera-mode">CAMERA OFF</small></div>
      <div class="hud-top"><span>SIMULATION <b>01</b></span><span>SAFE-SPACE MODE</span></div>
      <div class="target" id="target" aria-hidden="true"><span></span><b>VIRTUAL TARGET</b></div>
      <div class="hud-bottom"><span>AR COMBAT // FIELD TEST</span><span id="fps-label">READY</span></div>
    </section>
    <section class="controls">
      <div class="section-heading"><div><span class="eyebrow">01 / LOADOUT</span><h2>CHOOSE YOUR <em>GEAR</em></h2></div><span class="section-note">3 SIGNATURE DESIGNS</span></div>
      <div class="weapon-grid">
        ${weapons.map((w, i) => `<button class="weapon-card ${i === 0 ? 'selected' : ''}" data-weapon="${w.id}" aria-pressed="${i === 0}"><span class="weapon-index">0${i + 1}</span><span class="weapon-art ${w.className}"><span class="weapon-body"></span><span class="weapon-barrel"></span><span class="weapon-stock"></span><span class="weapon-grip"></span><span class="weapon-sight"></span></span><span class="weapon-name">${w.name}</span><span class="weapon-subtitle">${w.subtitle}</span><span class="selected-mark">SELECTED</span></button>`).join('')}
      </div>
      <div class="action-row">
        <button class="primary-btn" id="camera-btn"><span class="btn-icon">◎</span><span id="camera-btn-label">ACTIVATE CAMERA</span><span class="btn-arrow">↗</span></button>
        <button class="secondary-btn" id="target-btn" disabled>TEST TARGET</button>
      </div>
      <p class="safety-note"><span>ⓘ</span> Prototype mode: use only in a clear, stationary, safe space. Virtual targets are game graphics; never aim a device at people, animals or traffic.</p>
      <div class="tech-note"><span>BUILD 0.1.0</span><span>CAMERA PREVIEW · WEAPON SELECTOR · AR READINESS CHECK</span></div>
    </section>
  </main>
`;

let stream: MediaStream | null = null;
let selected: WeaponId = 'm416';
let targetTimer: number | undefined;
const video = document.querySelector<HTMLVideoElement>('#camera')!;
const status = document.querySelector<HTMLElement>('#status')!;
const arStatus = document.querySelector<HTMLElement>('#ar-status')!;
const cameraBtn = document.querySelector<HTMLButtonElement>('#camera-btn')!;
const targetBtn = document.querySelector<HTMLButtonElement>('#target-btn')!;
const target = document.querySelector<HTMLElement>('#target')!;

async function checkARSupport() {
  const xr = (navigator as Navigator & { xr?: { isSessionSupported?: (mode: string) => Promise<boolean> } }).xr;
  if (!xr?.isSessionSupported) {
    arStatus.textContent = 'WEBXR CHECK UNAVAILABLE';
    return;
  }
  try {
    const supported = await xr.isSessionSupported('immersive-ar');
    arStatus.textContent = supported ? 'IMMERSIVE AR AVAILABLE' : 'CAMERA FALLBACK MODE';
  } catch {
    arStatus.textContent = 'CAMERA FALLBACK MODE';
  }
}
void checkARSupport();

async function toggleCamera() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    app.classList.remove('camera-active');
    status.textContent = 'CAMERA NOT ACTIVE';
    document.querySelector('#camera-mode')!.textContent = 'CAMERA OFF';
    document.querySelector('#arena-message')!.classList.remove('hidden');
    document.querySelector('#camera-btn-label')!.textContent = 'ACTIVATE CAMERA';
    cameraBtn.classList.remove('active');
    targetBtn.disabled = true;
    target.classList.remove('visible');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'CAMERA NEEDS HTTPS';
    return;
  }
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = stream;
    await video.play();
    app.classList.add('camera-active');
    status.textContent = 'CAMERA ACTIVE';
    document.querySelector('#camera-mode')!.textContent = 'LIVE';
    document.querySelector('#arena-message')!.classList.add('hidden');
    document.querySelector('#camera-btn-label')!.textContent = 'STOP CAMERA';
    cameraBtn.classList.add('active');
    targetBtn.disabled = false;
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    status.textContent = name === 'NotAllowedError' ? 'CAMERA PERMISSION DENIED' : 'CAMERA UNAVAILABLE';
  }
}

cameraBtn.addEventListener('click', () => void toggleCamera());
targetBtn.addEventListener('click', () => {
  target.classList.remove('visible');
  void target.offsetWidth;
  target.style.left = `${22 + Math.random() * 55}%`;
  target.style.top = `${25 + Math.random() * 45}%`;
  target.classList.add('visible');
  window.clearTimeout(targetTimer);
  targetTimer = window.setTimeout(() => target.classList.remove('visible'), 3500);
});

document.querySelectorAll<HTMLButtonElement>('.weapon-card').forEach(card => {
  card.addEventListener('click', () => {
    selected = card.dataset.weapon as WeaponId;
    document.querySelectorAll('.weapon-card').forEach(item => {
      item.classList.remove('selected');
      item.setAttribute('aria-pressed', 'false');
    });
    card.classList.add('selected');
    card.setAttribute('aria-pressed', 'true');
    document.querySelector('#fps-label')!.textContent = `LOADOUT: ${selected.toUpperCase()}`;
  });
});

// Lightweight Three.js scene proves the 3D rendering pipeline is available.
// The actual authored weapon GLB assets will replace this abstract preview in a later milestone.
const previewScene = new THREE.Scene();
previewScene.background = new THREE.Color('#101820');
const previewCamera = new THREE.PerspectiveCamera(42, 1, 0.1, 30);
previewCamera.position.set(0, 1.3, 5);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(1, 1);
renderer.domElement.className = 'three-preview';
renderer.domElement.setAttribute('aria-hidden', 'true');
const previewMount = document.createElement('div');
previewMount.className = 'three-runtime';
previewMount.appendChild(renderer.domElement);
document.querySelector('.hero')!.appendChild(previewMount);
previewScene.add(new THREE.HemisphereLight(0xd9e8ff, 0x26313a, 2));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2, 4, 3);
previewScene.add(key);
const sample = new THREE.Group();
const metal = new THREE.MeshStandardMaterial({ color: '#59616a', metalness: .78, roughness: .34 });
const dark = new THREE.MeshStandardMaterial({ color: '#171d22', metalness: .45, roughness: .55 });
const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, .22, .28), metal);
sample.add(body);
const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1.15, 12), dark);
barrel.rotation.z = Math.PI / 2;
barrel.position.set(1.48, .02, 0);
sample.add(barrel);
const stock = new THREE.Mesh(new THREE.BoxGeometry(.72, .27, .22), dark);
stock.position.x = -1.35;
sample.add(stock);
const grip = new THREE.Mesh(new THREE.BoxGeometry(.2, .5, .2), dark);
grip.rotation.z = -.25;
grip.position.set(-.15, -.32, 0);
sample.add(grip);
const sight = new THREE.Mesh(new THREE.BoxGeometry(.3, .2, .18), dark);
sight.position.set(.25, .2, 0);
sample.add(sight);
previewScene.add(sample);
function resizePreview() {
  const width = Math.max(1, previewMount.clientWidth);
  const height = Math.max(1, previewMount.clientHeight);
  renderer.setSize(width, height, false);
  previewCamera.aspect = width / height;
  previewCamera.updateProjectionMatrix();
}
new ResizeObserver(resizePreview).observe(previewMount);
resizePreview();
function animate() {
  sample.rotation.y = Math.sin(performance.now() * .00035) * .12;
  renderer.render(previewScene, previewCamera);
  requestAnimationFrame(animate);
}
animate();

window.addEventListener('pagehide', () => stream?.getTracks().forEach(track => track.stop()));
