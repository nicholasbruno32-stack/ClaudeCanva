import * as THREE from 'three';
import { getHeightAt } from './world.js';

const WALK_SPEED = 4.2;
const RUN_SPEED = 8.0;
const DODGE_SPEED = 13.0;
const DODGE_DURATION = 0.30;
const DODGE_COST = 22;
const ATTACK_DURATION = 0.46;
const ATTACK_HIT_WINDOW = [0.14, 0.28];
const ATTACK_COST = 16;
export const ATTACK_RANGE = 2.6;
const STAMINA_REGEN = 24;
const STAMINA_REGEN_DELAY = 0.45;

export class Player {
  constructor(scene, spawnPos) {
    this.maxHp = 100;
    this.hp = this.maxHp;
    this.maxStamina = 100;
    this.stamina = this.maxStamina;
    this._regenDelay = 0;

    this.position = spawnPos.clone();
    this.yaw = Math.PI; // facing -Z (into the world) by default
    this.velocity = new THREE.Vector3();

    this.state = 'idle'; // idle | move | dodge | attack | hit | dead
    this._stateTimer = 0;
    this.invulnerable = false;
    this.attackHasHit = false;

    this.mesh = this._buildMesh();
    this.mesh.position.copy(this.position);
    scene.add(this.mesh);
  }

  _buildMesh() {
    const group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 1.0, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x4f5a4a, flatShading: true, roughness: 0.85 })
    );
    body.position.y = 0.9;
    body.castShadow = true;
    group.add(body);
    this.body = body;

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.36, 0.36),
      new THREE.MeshStandardMaterial({ color: 0xcaa07a, flatShading: true })
    );
    head.position.y = 1.58;
    head.castShadow = true;
    group.add(head);

    const cloak = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 1.0, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x6b3a2a, flatShading: true, roughness: 1 })
    );
    cloak.position.set(0, 0.85, 0.22);
    cloak.castShadow = true;
    group.add(cloak);
    this.cloak = cloak;

    // Weapon: pivoted at the shoulder so it can swing.
    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.42, 1.05, 0);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.1, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xd8d4c8, flatShading: true, metalness: 0.5, roughness: 0.35 })
    );
    blade.position.set(0, -0.55, 0);
    weaponPivot.add(blade);
    weaponPivot.rotation.z = -0.3;
    group.add(weaponPivot);
    this.weaponPivot = weaponPivot;

    return group;
  }

  takeDamage(amount) {
    if (this.invulnerable || this.state === 'dead') return false;
    this.hp = Math.max(0, this.hp - amount);
    this.state = 'hit';
    this._stateTimer = 0.3;
    if (this.hp <= 0) {
      this.state = 'dead';
    }
    return true;
  }

  respawn(spawnPos) {
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.state = 'idle';
    this._stateTimer = 0;
    this.invulnerable = false;
    this.mesh.position.copy(this.position);
  }

  getAttackHitbox() {
    if (this.state !== 'attack') return null;
    if (this._stateTimer < ATTACK_HIT_WINDOW[0] || this._stateTimer > ATTACK_HIT_WINDOW[1]) return null;
    return { position: this.position, range: ATTACK_RANGE, forward: this.facingVector(), angle: Math.PI / 2.2 };
  }

  facingVector() {
    return new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
  }

  update(dt, input, cameraYaw) {
    if (this.state === 'dead') return;

    // Stamina regen
    if (this._regenDelay > 0) this._regenDelay -= dt;
    else this.stamina = Math.min(this.maxStamina, this.stamina + STAMINA_REGEN * dt);

    // State timers
    if (this._stateTimer > 0) {
      this._stateTimer -= dt;
      if (this._stateTimer <= 0) {
        if (this.state === 'dodge' || this.state === 'attack' || this.state === 'hit') {
          this.state = 'idle';
          this.invulnerable = false;
          this.attackHasHit = false;
        }
      }
    }

    const canAct = this.state === 'idle' || this.state === 'move';

    // Queue actions
    if (canAct && input.dodge && this.stamina >= DODGE_COST) {
      this.state = 'dodge';
      this._stateTimer = DODGE_DURATION;
      this.invulnerable = true;
      this.stamina -= DODGE_COST;
      this._regenDelay = STAMINA_REGEN_DELAY;
      const moveLen = Math.hypot(input.move.x, input.move.z);
      const dir = moveLen > 0.1
        ? new THREE.Vector3(input.move.x, 0, input.move.z).normalize()
        : new THREE.Vector3(0, 0, 1);
      // Rotate input direction by camera yaw into world space.
      const worldDir = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw + Math.PI);
      this.velocity.copy(worldDir).multiplyScalar(DODGE_SPEED);
      if (worldDir.lengthSq() > 0.0001) this.yaw = Math.atan2(worldDir.x, worldDir.z);
    } else if (canAct && input.attack && this.stamina >= ATTACK_COST) {
      this.state = 'attack';
      this._stateTimer = ATTACK_DURATION;
      this.attackHasHit = false;
      this.stamina -= ATTACK_COST;
      this._regenDelay = STAMINA_REGEN_DELAY;
      this.velocity.set(0, 0, 0);
    } else if (this.state === 'idle' || this.state === 'move') {
      // Movement
      const moveLen = Math.hypot(input.move.x, input.move.z);
      if (moveLen > 0.08) {
        const speed = input.sprint ? RUN_SPEED : WALK_SPEED;
        const dir = new THREE.Vector3(input.move.x, 0, input.move.z).normalize();
        const worldDir = dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw + Math.PI);
        this.velocity.copy(worldDir).multiplyScalar(speed);
        this.yaw = Math.atan2(worldDir.x, worldDir.z);
        this.state = 'move';
      } else {
        this.velocity.set(0, 0, 0);
        this.state = 'idle';
      }
    }

    // Apply velocity with damping during dodge
    if (this.state === 'dodge') {
      this.position.addScaledVector(this.velocity, dt);
      this.velocity.multiplyScalar(0.92);
    } else {
      this.position.addScaledVector(this.velocity, dt);
    }

    // Clamp to world bounds
    const bound = 105;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -bound, bound);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -bound, bound);

    this.position.y = getHeightAt(this.position.x, this.position.z);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;

    this._animate(dt);
  }

  _animate(dt) {
    const t = performance.now() / 1000;
    if (this.state === 'move') {
      this.cloak.rotation.x = Math.sin(t * 10) * 0.15 - 0.05;
      this.weaponPivot.rotation.z = -0.3 + Math.sin(t * 10) * 0.05;
    } else if (this.state === 'attack') {
      const p = 1 - Math.max(0, this._stateTimer) / ATTACK_DURATION;
      this.weaponPivot.rotation.z = -1.6 + p * 2.4;
      this.weaponPivot.rotation.x = Math.sin(p * Math.PI) * -0.4;
    } else if (this.state === 'dodge') {
      this.mesh.rotation.x = Math.sin((1 - this._stateTimer / DODGE_DURATION) * Math.PI) * 0.5;
    } else if (this.state === 'hit') {
      this.body.position.x = (Math.random() - 0.5) * 0.05;
    } else {
      this.weaponPivot.rotation.z = -0.3;
      this.weaponPivot.rotation.x = 0;
      this.cloak.rotation.x = 0;
      this.mesh.rotation.x = 0;
      this.body.position.x = 0;
    }
  }
}
