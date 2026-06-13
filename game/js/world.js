import * as THREE from 'three';

// ---- Style formula --------------------------------------------------------
// Painterly low-poly, golden-hour sunset palette: deep indigo sky fading to
// burnt orange/rose at the horizon, warm rim light from a low sun, sage-green
// and ochre flat-shaded terrain, long soft shadows, amber-ember accents on
// magical/important objects (waystone, lore items).
export const PALETTE = {
  skyTop: new THREE.Color(0x2c2a4a),
  skyHorizon: new THREE.Color(0xe8895a),
  fog: 0xcf7a52,
  sunColor: 0xffb37a,
  ambientSky: 0x3a3a5c,
  ambientGround: 0x4a3a28,
  grassLow: new THREE.Color(0x55613a),
  grassHigh: new THREE.Color(0x9c8a52),
  rock: 0x6b5d52,
  tree: 0x3c4a2e,
  trunk: 0x4a352a,
  ember: 0xffa64d,
};

export const LANDMARKS = {
  spawn: new THREE.Vector3(0, 0, 6),
  waystone: new THREE.Vector3(0, 0, 0),
  loreItem: new THREE.Vector3(-16, 0, -22),
  bossArena: new THREE.Vector3(0, 0, -58),
  bossArenaRadius: 20,
};

// Smooth rolling-hill noise built from layered sines (deterministic, no deps).
function noise2D(x, z) {
  return (
    Math.sin(x * 0.045) * Math.cos(z * 0.05) * 3.2 +
    Math.sin(x * 0.12 + 1.7) * Math.cos(z * 0.09 - 0.4) * 1.3 +
    Math.sin((x + z) * 0.21) * 0.5
  );
}

export function getHeightAt(x, z) {
  let h = noise2D(x, z);
  // Flatten the boss arena into a plateau with a smooth blend ring.
  const d = Math.hypot(x - LANDMARKS.bossArena.x, z - LANDMARKS.bossArena.z);
  const r = LANDMARKS.bossArenaRadius;
  if (d < r * 1.6) {
    const t = THREE.MathUtils.clamp((d - r) / (r * 0.6), 0, 1); // 0 inside, 1 outside
    h = THREE.MathUtils.lerp(0, h, t * t);
  }
  // Gentle flatten near spawn so the player starts on solid footing.
  const ds = Math.hypot(x - LANDMARKS.spawn.x, z - LANDMARKS.spawn.z);
  if (ds < 10) {
    const t = THREE.MathUtils.clamp(ds / 10, 0, 1);
    h = THREE.MathUtils.lerp(0, h, t * t);
  }
  return h;
}

function buildSky(scene) {
  const geo = new THREE.SphereGeometry(400, 24, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: PALETTE.skyTop },
      horizon: { value: PALETTE.skyHorizon },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vPos;
      uniform vec3 top;
      uniform vec3 horizon;
      void main() {
        float h = clamp(normalize(vPos).y * 1.4 + 0.15, 0.0, 1.0);
        vec3 col = mix(horizon, top, h);
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(geo, mat);
  scene.add(sky);

  // Low sun disc for a Firewatch-style glowing horizon sun.
  const sunGeo = new THREE.CircleGeometry(28, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.85, depthWrite: false });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.position.set(-120, 38, -260);
  sun.lookAt(0, 38, 0);
  scene.add(sun);
}

function buildTerrain(scene) {
  const size = 220;
  const seg = 110;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getHeightAt(x, z);
    pos.setY(i, y);
    const t = THREE.MathUtils.clamp((y + 2) / 6, 0, 1);
    const c = PALETTE.grassLow.clone().lerp(PALETTE.grassHigh, t);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.95,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(geo, mat);
  ground.receiveShadow = true;
  scene.add(ground);
  return ground;
}

function lowPolyTree(scene, x, z) {
  const y = getHeightAt(x, z);
  const group = new THREE.Group();
  const trunkH = 1.6 + Math.random();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, trunkH, 5),
    new THREE.MeshStandardMaterial({ color: PALETTE.trunk, flatShading: true, roughness: 1 })
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  group.add(trunk);

  const foliageH = 2.4 + Math.random() * 1.4;
  const foliage = new THREE.Mesh(
    new THREE.ConeGeometry(1.1 + Math.random() * 0.5, foliageH, 6),
    new THREE.MeshStandardMaterial({ color: PALETTE.tree, flatShading: true, roughness: 0.9 })
  );
  foliage.position.y = trunkH + foliageH / 2.4;
  foliage.castShadow = true;
  group.add(foliage);

  group.position.set(x, y, z);
  group.rotation.y = Math.random() * Math.PI * 2;
  scene.add(group);
}

function lowPolyRock(scene, x, z) {
  const y = getHeightAt(x, z);
  const scale = 0.6 + Math.random() * 1.4;
  const rock = new THREE.Mesh(
    new THREE.IcosahedronGeometry(scale, 0),
    new THREE.MeshStandardMaterial({ color: PALETTE.rock, flatShading: true, roughness: 1 })
  );
  rock.position.set(x, y + scale * 0.35, z);
  rock.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

function buildWaystone(scene) {
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.3, 0.5, 8),
    new THREE.MeshStandardMaterial({ color: 0x4a4640, flatShading: true })
  );
  base.position.y = 0.25;
  group.add(base);

  const obelisk = new THREE.Mesh(
    new THREE.ConeGeometry(0.4, 2.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x5c554c, flatShading: true, emissive: PALETTE.ember, emissiveIntensity: 0.35 })
  );
  obelisk.position.y = 1.8;
  group.add(obelisk);

  const glow = new THREE.PointLight(PALETTE.ember, 2.2, 14, 2);
  glow.position.y = 1.6;
  group.add(glow);

  const y = getHeightAt(LANDMARKS.waystone.x, LANDMARKS.waystone.z);
  group.position.set(LANDMARKS.waystone.x, y, LANDMARKS.waystone.z);
  scene.add(group);
  return group;
}

function buildLoreItem(scene) {
  const group = new THREE.Group();
  const blade = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.4, 4),
    new THREE.MeshStandardMaterial({ color: 0xd8d0c0, flatShading: true, emissive: PALETTE.ember, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 })
  );
  blade.rotation.x = Math.PI;
  group.add(blade);

  const glow = new THREE.PointLight(PALETTE.ember, 1.6, 8, 2);
  group.add(glow);

  const y = getHeightAt(LANDMARKS.loreItem.x, LANDMARKS.loreItem.z);
  group.position.set(LANDMARKS.loreItem.x, y + 1.4, LANDMARKS.loreItem.z);
  scene.add(group);
  group.userData.baseY = group.position.y;
  return group;
}

function buildBossArenaDecor(scene) {
  // A ring of broken pillars marking the arena.
  const center = LANDMARKS.bossArena;
  const r = LANDMARKS.bossArenaRadius * 0.92;
  const count = 8;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = center.x + Math.cos(a) * r;
    const z = center.z + Math.sin(a) * r;
    const h = 1.5 + Math.random() * 2.5;
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.6, h, 6),
      new THREE.MeshStandardMaterial({ color: 0x55504a, flatShading: true, roughness: 1 })
    );
    pillar.position.set(x, getHeightAt(x, z) + h / 2, z);
    pillar.rotation.z = (Math.random() - 0.5) * 0.3;
    pillar.castShadow = true;
    scene.add(pillar);
  }
}

export function buildWorld(scene) {
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.012);

  buildSky(scene);
  buildTerrain(scene);

  // Lighting: low warm "sun" + cool ambient fill, Firewatch-style long shadows.
  const sun = new THREE.DirectionalLight(PALETTE.sunColor, 2.4);
  sun.position.set(-60, 40, -90);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 300;
  sun.shadow.camera.left = -120;
  sun.shadow.camera.right = 120;
  sun.shadow.camera.top = 120;
  sun.shadow.camera.bottom = -120;
  sun.shadow.bias = -0.0015;
  scene.add(sun);

  const hemi = new THREE.HemisphereLight(PALETTE.ambientSky, PALETTE.ambientGround, 0.9);
  scene.add(hemi);

  // Scatter trees and rocks, avoiding the spawn clearing and the boss arena.
  const rand = mulberry32(1337);
  for (let i = 0; i < 90; i++) {
    const x = (rand() - 0.5) * 200;
    const z = (rand() - 0.5) * 200;
    if (Math.hypot(x, z) < 9) continue;
    if (Math.hypot(x - LANDMARKS.bossArena.x, z - LANDMARKS.bossArena.z) < LANDMARKS.bossArenaRadius * 1.3) continue;
    if (rand() < 0.6) lowPolyTree(scene, x, z);
    else lowPolyRock(scene, x, z);
  }

  const waystone = buildWaystone(scene);
  const loreItem = buildLoreItem(scene);
  buildBossArenaDecor(scene);

  return { waystone, loreItem };
}

// Simple seeded PRNG so scenery layout is stable across reloads.
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
