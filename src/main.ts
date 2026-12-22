import * as THREE from 'three';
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
 <button id="fire-btn" class="fire" disabled aria-label="Fire at virtual target"><span>◎</span><small>FIRE</small></button>
 <div id="message" class="message">WAITING FOR CAMERA</div>
 <footer class="hud-bottom"><span>TRAINING SIMULATION</span><span id="score-foot">SCORE 0000</span></footer>
 <button id="recenter" class="recenter" aria-label="Recenter target">⌖</button>
 <p class="safety">VIRTUAL TARGETS ONLY · KEEP PHONE POINTED AWAY FROM PEOPLE, ANIMALS AND TRAFFIC</p>
</main>`;

let stream:MediaStream|null=null, selected:WeaponId='m416', score=0,hits=0,ammo=30,reserve=120,reloading=false,reloadTimer=0,targetTimer=0,targetVisible=false;\nconst ammoConfig:Record<WeaponId,{mag:number;reserve:number;reloadMs:number}>={m416:{mag:30,reserve:120,reloadMs:1450},akm:{mag:30,reserve:90,reloadMs:1650},awm:{mag:5,reserve:25,reloadMs:2100}};
const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const stage=$<HTMLElement>('app'),video=$<HTMLVideoElement>('camera'),target=$<HTMLElement>('target');
const fire=$<HTMLButtonElement>('fire-btn'),message=$<HTMLElement>('message');
function say(s:string){message.textContent=s}
function spawnTarget(){
 if(!stream||targetVisible)return;
 target.style.left=(19+Math.random()*62)+'%';target.style.top=(22+Math.random()*42)+'%';
 target.classList.add('visible');targetVisible=true;say('TARGET ACQUIRED');
 window.clearTimeout(targetTimer);
 targetTimer=window.setTimeout(()=>{target.classList.remove('visible');targetVisible=false;say('TARGET LOST');if(stream)window.setTimeout(spawnTarget,850)},7000);
}
function shoot(){
 if(!stream)return;
 if(ammo<=0){say('RELOAD REQUIRED');return}
 ammo--; $('ammo-count').innerHTML=ammo+' <i>/ 120</i>';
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
  $('cam-state').textContent='LIVE';$('welcome').classList.add('hidden');fire.disabled=false;$<HTMLButtonElement>('reload-btn').disabled=false;ammo=ammoConfig[selected].mag;reserve=ammoConfig[selected].reserve;updateAmmo();say('ARENA READY');setTimeout(spawnTarget,1200);
 }catch(e){say(e instanceof Error&&e.name==='NotAllowedError'?'CAMERA PERMISSION DENIED':'CAMERA UNAVAILABLE · USE HTTPS')}
}
$('start-btn').addEventListener('click',()=>void start());
fire.addEventListener('click',shoot);target.addEventListener('click',shoot);$('reload-btn').addEventListener('click',reload);
$('exit-btn').addEventListener('click',()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;window.clearTimeout(reloadTimer);reloading=false;document.querySelector('.game')!.classList.remove('playing');video.srcObject=null;fire.disabled=true;$<HTMLButtonElement>('reload-btn').disabled=true;$('cam-state').textContent='CAMERA OFF';$('welcome').classList.remove('hidden');target.classList.remove('visible');targetVisible=false;say('CAMERA STOPPED')});
$('loadout-btn').addEventListener('click',()=>$('loadout').classList.toggle('hidden'));
document.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach(b=>b.addEventListener('click',()=>{
 selected=b.dataset.weapon as WeaponId;ammo=ammoConfig[selected].mag;reserve=ammoConfig[selected].reserve;updateAmmo();$('weapon-label').textContent=weaponNames[selected];
 document.querySelectorAll('[data-weapon]').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$('loadout').classList.add('hidden');buildWeapon(selected);
}));
$('recenter').addEventListener('click',()=>{if(stream){target.classList.remove('visible');targetVisible=false;setTimeout(spawnTarget,250)}});
window.addEventListener('pagehide',()=>stream?.getTracks().forEach(t=>t.stop()));

// Three.js preview. This is an interim procedural placeholder; production GLB assets
// are a separate art-integration milestone and must replace this geometry.
const canvas=$<HTMLCanvasElement>('weapon-canvas');
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100);
camera.position.set(0,1,7.2);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
scene.add(new THREE.HemisphereLight(0xe4efff,0x29251f,2));const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(-3,5,5);scene.add(light);
let group=new THREE.Group();scene.add(group);
const material=(c:string,m=.5,r=.4)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});
function mesh(g:THREE.Group,s:[number,number,number],p:[number,number,number],m:THREE.Material){const o=new THREE.Mesh(new THREE.BoxGeometry(...s),m);o.position.set(...p);g.add(o);return o}
function buildWeapon(id:WeaponId){
 scene.remove(group);group=new THREE.Group();scene.add(group);
 const steel=material(id==='awm'?'#596b5c':'#4b5157',.85,.3),black=material('#171b1f',.55,.38),wood=material('#754a2d',.12,.6);
 const sniper=id==='awm',ak=id==='akm',len=sniper?4.6:3.9;
 mesh(group,[len,.28,.32],[0,0,0],steel);mesh(group,[.8,.34,.38],[-len*.4,0,0],ak?wood:black);
 mesh(group,[.5,.22,.28],[.25,-.23,0],black);mesh(group,[.22,.53,.22],[.1,-.36,0],black);
 mesh(group,[sniper?2.1:1.45,.09,.09],[len*.5+.5,.04,0],black);
 mesh(group,[.32,.55,.24],[.05,-.49,0],ak?wood:black);
 for(let i=0;i<8;i++)mesh(group,[.06,.06,.36],[-.9+i*.24,.18,0],black);
 if(sniper){mesh(group,[.65,.18,.18],[.1,.42,0],black);mesh(group,[.15,.4,.15],[.1,.62,0],black)}
 else {mesh(group,[.32,.22,.25],[.1,.38,0],black);mesh(group,[.2,.08,.18],[.1,.53,0],steel)}
 group.rotation.set(-.12,-.22,-.1);group.scale.set(sniper?.9:1,sniper?.9:1,1);
}
buildWeapon(selected);
function resize(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
new ResizeObserver(resize).observe(canvas.parentElement!);resize();
function animate(){group.rotation.y=-.22+Math.sin(performance.now()*.0005)*.025;renderer.render(scene,camera);requestAnimationFrame(animate)}animate();
