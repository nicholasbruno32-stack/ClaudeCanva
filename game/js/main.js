import * as THREE from 'three';
import { buildWorld, getHeightAt, LANDMARKS } from './world.js';
import { Player } from './player.js';
import { Boss } from './enemy.js';
import { InputManager } from './input.js';
import { UI } from './ui.js';
import { MusicEngine } from './audio.js';
import { LockOnSystem, isInHitbox, PLAYER_ATTACK_DAMAGE } from './combat.js';
import { LORE } from './lore.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 500);

const { waystone: waystoneRef, loreItem: loreItemRef } = buildWorld(scene);

const player = new Player(scene, LANDMARKS.spawn);
const boss = new Boss(scene);

const input = new InputManager(canvas);
const ui = new UI();
const music = new MusicEngine();
const lockOn = new LockOnSystem();

// --- Camera state -----------------------------------------------------
let cameraYaw = player.yaw;
let cameraPitch = 0.35;
const CAM_DIST = 6.5;
const CAM_HEIGHT = 2.4;
const LOOK_SENS = 0.0028;

// --- Flags for one-shot story beats ------------------------------------
let loreCollected = false;
let bossIntroShown = false;
let victoryShown = false;
let deathHandled = false;

// --- Intro / start -------------------------------------------------------
document.getElementById('startBtn').addEventListener('click', () => {
  ui.hideIntro();
  music.start();
  canvas.requestPointerLock?.();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Main loop -----------------------------------------------------------
const clock = new THREE.Clock();

function resetEncounter() {
  player.respawn(LANDMARKS.spawn);
  boss.hp = boss.maxHp;
  boss.aggro = false;
  boss.state = 'dormant';
  boss.position.set(LANDMARKS.bossArena.x, 0, LANDMARKS.bossArena.z - LANDMARKS.bossArenaRadius * 0.5);
  boss.position.y = getHeightAt(boss.position.x, boss.position.z);
  boss.mesh.position.copy(boss.position);
  boss.mesh.rotation.set(0, 0, 0);
  boss.glow.intensity = 0;
  lockOn.locked = false;
  bossIntroShown = false;
}

function tick() {
  let dt = clock.getDelta();
  dt = Math.min(dt, 0.05);

  const inp = input.poll();

  // Camera look
  cameraYaw -= inp.look.x * LOOK_SENS;
  cameraPitch = THREE.MathUtils.clamp(cameraPitch + inp.look.y * LOOK_SENS, -0.15, 1.1);

  if (inp.lockOn) lockOn.toggle(player.position, boss.position, boss.hp > 0);
  lockOn.update(player.position, boss.position, boss.hp > 0);

  if (lockOn.locked) {
    const toBoss = new THREE.Vector3().subVectors(boss.position, player.position);
    toBoss.y = 0;
    const desiredYaw = Math.atan2(toBoss.x, toBoss.z) + Math.PI; // camera behind player facing boss
    cameraYaw = lerpAngle(cameraYaw, desiredYaw, 1 - Math.pow(0.0001, dt));
    cameraPitch = THREE.MathUtils.lerp(cameraPitch, 0.55, 1 - Math.pow(0.0005, dt));
  }

  player.update(dt, inp, cameraYaw);
  if (boss.hp > 0) boss.update(dt, player.position);

  // --- Combat resolution ---
  const pHitbox = player.getAttackHitbox();
  if (pHitbox && !player.attackHasHit && boss.hp > 0 && isInHitbox(pHitbox, boss.position)) {
    boss.takeDamage(PLAYER_ATTACK_DAMAGE);
    player.attackHasHit = true;
  }
  const bHitbox = boss.getAttackHitbox();
  if (bHitbox && isInHitbox(bHitbox, player.position)) {
    player.takeDamage(bHitbox.damage);
  }

  // --- Story beats ---
  if (!loreCollected && loreItemRef && player.position.distanceTo(LANDMARKS.loreItem) < 2.4) {
    loreCollected = true;
    ui.showLore(LORE.cinderLocket.title, LORE.cinderLocket.desc, 6000);
    scene.remove(loreItemRef);
  }
  if (loreItemRef && !loreCollected) {
    loreItemRef.position.y = loreItemRef.userData.baseY + Math.sin(performance.now() / 500) * 0.2;
    loreItemRef.rotation.y += dt * 1.2;
  }

  if (boss.aggro && !bossIntroShown) {
    bossIntroShown = true;
    ui.showLore(LORE.bossEncounter.title, LORE.bossEncounter.desc, 6000);
  }
  if (boss.hp <= 0 && !victoryShown) {
    victoryShown = true;
    ui.showCenterMessage('THE VOW IS BROKEN', 'victory', 6000);
    setTimeout(() => ui.showLore(LORE.victory.title, LORE.victory.desc, 7000), 2200);
    lockOn.locked = false;
  }
  if (player.state === 'dead' && !deathHandled) {
    deathHandled = true;
    ui.showCenterMessage('YOU DIED', '', 2600);
    setTimeout(() => {
      resetEncounter();
      ui.showLore(LORE.death.title, LORE.death.desc, 5000);
      deathHandled = false;
    }, 2200);
  }

  // --- Audio intensity ---
  const intensity = boss.aggro && boss.hp > 0 ? 1 : 0;
  music.setIntensity(intensity);

  // --- Camera placement ---
  const camForward = new THREE.Vector3(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
  const camPos = player.position.clone()
    .addScaledVector(camForward, -CAM_DIST * Math.cos(cameraPitch))
    .add(new THREE.Vector3(0, CAM_HEIGHT + CAM_DIST * Math.sin(cameraPitch), 0));

  // Avoid camera clipping below terrain
  const groundAtCam = getHeightAt(camPos.x, camPos.z);
  if (camPos.y < groundAtCam + 0.6) camPos.y = groundAtCam + 0.6;

  camera.position.lerp(camPos, 1 - Math.pow(0.00001, dt));
  camera.lookAt(player.position.x, player.position.y + 1.3, player.position.z);

  // --- UI ---
  ui.updateVitals(player);
  ui.updateBoss(boss, lockOn.locked || boss.aggro);
  ui.setReticle(lockOn.locked);

  // Waystone glow pulse
  if (waystoneRef) {
    waystoneRef.children.forEach((c) => {
      if (c.isPointLight) c.intensity = 1.8 + Math.sin(performance.now() / 400) * 0.4;
    });
  }

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

requestAnimationFrame(tick);
