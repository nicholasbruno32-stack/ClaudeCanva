import * as THREE from 'three';
import { getHeightAt, LANDMARKS, PALETTE } from './world.js';

const CHASE_SPEED = 3.4;
const DASH_SPEED = 11.0;
const AGGRO_RANGE = LANDMARKS.bossArenaRadius * 1.05;

// Attack timings: [telegraph, active, recovery] in seconds.
const SLAM = { telegraph: 0.9, active: 0.32, recovery: 0.7, range: 4.6, angle: Math.PI * 0.95, damage: 26 };
const DASH = { telegraph: 0.55, active: 0.45, recovery: 1.0, range: 2.6, angle: Math.PI * 0.6, damage: 22 };

export class Boss {
  constructor(scene) {
    this.name = 'The Hollow Warden';
    this.maxHp = 320;
    this.hp = this.maxHp;
    this.position = new THREE.Vector3(LANDMARKS.bossArena.x, 0, LANDMARKS.bossArena.z - LANDMARKS.bossArenaRadius * 0.5);
    this.yaw = 0;
    this.state = 'dormant'; // dormant | idle | chase | telegraph_slam | slam | telegraph_dash | dash | recover | dead
    this._timer = 0;
    this.aggro = false;
    this._attack = null;
    this._dashDir = new THREE.Vector3();

    this.mesh = this._buildMesh();
    this.position.y = getHeightAt(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  _buildMesh() {
    const group = new THREE.Group();
    const dark = 0x32302e;

    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 2.0, 1.0),
      new THREE.MeshStandardMaterial({ color: dark, flatShading: true, roughness: 0.9, emissive: PALETTE.ember, emissiveIntensity: 0.06 })
    );
    torso.position.y = 1.9;
    torso.castShadow = true;
    group.add(torso);
    this.torso = torso;

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.7, 0.8),
      new THREE.MeshStandardMaterial({ color: dark, flatShading: true, roughness: 0.9 })
    );
    head.position.y = 3.25;
    head.castShadow = true;
    group.add(head);

    const eyeMat = new THREE.MeshStandardMaterial({ color: PALETTE.ember, emissive: PALETTE.ember, emissiveIntensity: 2.0 });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.1), eyeMat);
      eye.position.set(side * 0.2, 3.3, 0.41);
      group.add(eye);
    }

    // Arms
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 1.6, 0.45),
        new THREE.MeshStandardMaterial({ color: dark, flatShading: true, roughness: 0.95 })
      );
      arm.position.set(side * 1.05, 1.6, 0);
      arm.castShadow = true;
      group.add(arm);
    }

    // Mace weapon pivot (right side)
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(1.05, 2.6, 0);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 1.6, 5),
      new THREE.MeshStandardMaterial({ color: 0x44382c, flatShading: true })
    );
    handle.position.y = -0.8;
    weaponPivot.add(handle);
    const head2 = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 0),
      new THREE.MeshStandardMaterial({ color: 0x55504a, flatShading: true, emissive: PALETTE.ember, emissiveIntensity: 0.4 })
    );
    head2.position.y = -1.6;
    weaponPivot.add(head2);
    weaponPivot.rotation.z = 0.4;
    group.add(weaponPivot);
    this.weaponPivot = weaponPivot;

    const glow = new THREE.PointLight(PALETTE.ember, 0, 10, 2);
    glow.position.y = 2.6;
    group.add(glow);
    this.glow = glow;

    return group;
  }

  facingVector() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  takeDamage(amount) {
    if (this.state === 'dead') return false;
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.state = 'dead';
      this._timer = 0;
    }
    return true;
  }

  /** Returns hitbox info while a damaging attack is active, else null. */
  getAttackHitbox() {
    if (this.state !== 'slam' && this.state !== 'dash') return null;
    const cfg = this._attack;
    return { position: this.position, range: cfg.range, angle: cfg.angle, forward: this.facingVector(), damage: cfg.damage };
  }

  update(dt, playerPosition) {
    if (this.state === 'dead') {
      this.glow.intensity = THREE.MathUtils.lerp(this.glow.intensity, 0, dt * 2);
      this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, Math.PI / 2.1, dt * 1.5);
      this.mesh.position.y = THREE.MathUtils.lerp(this.mesh.position.y, this.position.y - 0.6, dt * 1.5);
      return;
    }

    const toPlayer = new THREE.Vector3().subVectors(playerPosition, this.position);
    toPlayer.y = 0;
    const dist = toPlayer.length();

    if (!this.aggro) {
      if (dist < AGGRO_RANGE) {
        this.aggro = true;
        this.state = 'idle';
        this._timer = 0.4;
      } else {
        return;
      }
    }

    if (this._timer > 0) this._timer -= dt;

    switch (this.state) {
      case 'idle':
        this._faceToward(toPlayer, dt);
        if (this._timer <= 0) {
          this.state = dist > 6 ? 'chase' : (Math.random() < 0.55 ? 'telegraph_slam' : 'telegraph_dash');
          if (this.state === 'telegraph_slam') this._timer = SLAM.telegraph;
          if (this.state === 'telegraph_dash') this._timer = DASH.telegraph;
        }
        break;

      case 'chase': {
        this._faceToward(toPlayer, dt);
        if (dist > 1.5) {
          const dir = toPlayer.clone().normalize();
          this.position.addScaledVector(dir, CHASE_SPEED * dt);
        }
        if (dist <= 6) {
          this.state = 'idle';
          this._timer = 0.5;
        }
        break;
      }

      case 'telegraph_slam':
        this._faceToward(toPlayer, dt);
        this.glow.intensity = THREE.MathUtils.lerp(0, 4, 1 - this._timer / SLAM.telegraph);
        this.weaponPivot.rotation.x = THREE.MathUtils.lerp(0, -2.4, 1 - this._timer / SLAM.telegraph);
        if (this._timer <= 0) {
          this.state = 'slam';
          this._timer = SLAM.active;
          this._attack = SLAM;
        }
        break;

      case 'slam':
        this.weaponPivot.rotation.x = THREE.MathUtils.lerp(this.weaponPivot.rotation.x, 0.8, dt * 14);
        if (this._timer <= 0) {
          this.state = 'recover';
          this._timer = SLAM.recovery;
          this._attack = null;
        }
        break;

      case 'telegraph_dash':
        this._faceToward(toPlayer, dt, true);
        this.mesh.position.z += Math.sin(performance.now() / 60) * 0.0; // (visual lean handled below)
        this.torso.position.x = -0.15 * (1 - this._timer / DASH.telegraph);
        if (this._timer <= 0) {
          this.state = 'dash';
          this._timer = DASH.active;
          this._attack = DASH;
          this._dashDir = this.facingVector();
        }
        break;

      case 'dash':
        this.position.addScaledVector(this._dashDir, DASH_SPEED * dt);
        this.torso.position.x = 0;
        if (this._timer <= 0) {
          this.state = 'recover';
          this._timer = DASH.recovery;
          this._attack = null;
        }
        break;

      case 'recover':
        this.glow.intensity = THREE.MathUtils.lerp(this.glow.intensity, 0, dt * 4);
        this.weaponPivot.rotation.x = THREE.MathUtils.lerp(this.weaponPivot.rotation.x, 0.4, dt * 6);
        if (this._timer <= 0) {
          this.state = 'idle';
          this._timer = 0.5;
        }
        break;
    }

    // Keep boss roughly within arena
    const fromCenter = new THREE.Vector3(this.position.x - LANDMARKS.bossArena.x, 0, this.position.z - LANDMARKS.bossArena.z);
    const maxR = LANDMARKS.bossArenaRadius * 1.15;
    if (fromCenter.length() > maxR) fromCenter.setLength(maxR), this.position.x = LANDMARKS.bossArena.x + fromCenter.x, this.position.z = LANDMARKS.bossArena.z + fromCenter.z;

    this.position.y = getHeightAt(this.position.x, this.position.z);
    this.mesh.position.x = this.position.x;
    this.mesh.position.z = this.position.z;
    this.mesh.position.y = this.position.y;
    this.mesh.rotation.y = this.yaw;
  }

  _faceToward(toVec, dt, fast = false) {
    if (toVec.lengthSq() < 0.0001) return;
    const targetYaw = Math.atan2(toVec.x, toVec.z);
    const rate = fast ? 10 : 4;
    this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * rate));
  }
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
