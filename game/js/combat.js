import * as THREE from 'three';

export const PLAYER_ATTACK_DAMAGE = 22;
const LOCK_ON_RANGE = 28;

/** True if `targetPos` lies within a hitbox's range and facing cone. */
export function isInHitbox(hitbox, targetPos) {
  const toTarget = new THREE.Vector3().subVectors(targetPos, hitbox.position);
  toTarget.y = 0;
  const dist = toTarget.length();
  if (dist > hitbox.range) return false;
  if (dist < 0.0001) return true;
  toTarget.normalize();
  const angle = hitbox.forward.angleTo(toTarget);
  return angle <= hitbox.angle / 2;
}

/** Tracks whether the player is locked onto the boss. */
export class LockOnSystem {
  constructor() {
    this.locked = false;
  }

  toggle(playerPos, bossPos, bossAlive) {
    if (this.locked) {
      this.locked = false;
      return;
    }
    if (bossAlive && playerPos.distanceTo(bossPos) <= LOCK_ON_RANGE) {
      this.locked = true;
    }
  }

  update(playerPos, bossPos, bossAlive) {
    if (this.locked && (!bossAlive || playerPos.distanceTo(bossPos) > LOCK_ON_RANGE * 1.4)) {
      this.locked = false;
    }
  }
}
