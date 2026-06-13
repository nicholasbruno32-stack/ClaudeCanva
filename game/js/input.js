// Unified input: keyboard + mouse (pointer lock) + touch (joystick/buttons) + gamepad.
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.lookDelta = { x: 0, y: 0 };
    this.moveVector = { x: 0, z: 0 };
    this.sprint = false;

    this._attackQueued = false;
    this._dodgeQueued = false;
    this._lockOnQueued = false;

    this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

    this._bindKeyboard();
    this._bindMouse();
    if (this.isTouch) this._bindTouch();
    this._bindGamepad();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space') this._dodgeQueued = true;
      if (e.code === 'KeyJ') this._attackQueued = true;
      if (e.code === 'KeyQ' || e.code === 'Tab') { this._lockOnQueued = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  _bindMouse() {
    this.canvas.addEventListener('click', () => {
      if (document.pointerLockElement !== this.canvas) {
        this.canvas.requestPointerLock?.();
      }
      this._attackQueued = true;
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.canvas) {
        this.lookDelta.x += e.movementX || 0;
        this.lookDelta.y += e.movementY || 0;
      }
    });
  }

  _bindTouch() {
    const zone = document.getElementById('joystickZone');
    const thumb = document.getElementById('joystickThumb');
    let joyId = null, center = { x: 0, y: 0 };

    const start = (e) => {
      const t = e.changedTouches[0];
      const r = zone.getBoundingClientRect();
      center = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      joyId = t.identifier;
      e.preventDefault();
    };
    const move = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        let dx = t.clientX - center.x;
        let dy = t.clientY - center.y;
        const max = 45;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        thumb.style.transform = `translate(${dx}px, ${dy}px)`;
        this.moveVector.x = dx / max;
        this.moveVector.z = dy / max;
      }
      e.preventDefault();
    };
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        joyId = null;
        thumb.style.transform = 'translate(0,0)';
        this.moveVector.x = 0;
        this.moveVector.z = 0;
      }
    };
    zone.addEventListener('touchstart', start, { passive: false });
    zone.addEventListener('touchmove', move, { passive: false });
    zone.addEventListener('touchend', end);
    zone.addEventListener('touchcancel', end);

    // Camera drag on the rest of the screen
    let lookId = null, lastX = 0, lastY = 0;
    const sceneEl = document.getElementById('scene');
    sceneEl.addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (lookId !== null) continue;
        const r = zone.getBoundingClientRect();
        if (t.clientX < r.right + 40 && t.clientY > r.top - 40) continue; // ignore joystick area
        lookId = t.identifier;
        lastX = t.clientX; lastY = t.clientY;
      }
    }, { passive: true });
    sceneEl.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== lookId) continue;
        this.lookDelta.x += (t.clientX - lastX) * 1.8;
        this.lookDelta.y += (t.clientY - lastY) * 1.8;
        lastX = t.clientX; lastY = t.clientY;
      }
    }, { passive: true });
    const lookEnd = (e) => {
      for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null;
    };
    sceneEl.addEventListener('touchend', lookEnd);
    sceneEl.addEventListener('touchcancel', lookEnd);

    document.getElementById('btnAttack').addEventListener('touchstart', (e) => { this._attackQueued = true; e.preventDefault(); }, { passive: false });
    document.getElementById('btnDodge').addEventListener('touchstart', (e) => { this._dodgeQueued = true; e.preventDefault(); }, { passive: false });
    document.getElementById('btnLock').addEventListener('touchstart', (e) => { this._lockOnQueued = true; e.preventDefault(); }, { passive: false });

    document.getElementById('touchControls').classList.remove('hidden');
  }

  _bindGamepad() {
    this._prevButtons = {};
  }

  _pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (!pad) return;
    const dead = 0.15;
    const lx = pad.axes[0] || 0, ly = pad.axes[1] || 0;
    if (Math.abs(lx) > dead || Math.abs(ly) > dead) {
      this.moveVector.x = lx;
      this.moveVector.z = ly;
    }
    const rx = pad.axes[2] || 0, ry = pad.axes[3] || 0;
    if (Math.abs(rx) > dead) this.lookDelta.x += rx * 35;
    if (Math.abs(ry) > dead) this.lookDelta.y += ry * 35;

    this.sprint = this.sprint || pad.buttons[10]?.pressed; // L1 sprint (optional)

    const pressed = (i) => pad.buttons[i]?.pressed && !this._prevButtons[i];
    if (pressed(0)) this._attackQueued = true;   // A / X
    if (pressed(1)) this._dodgeQueued = true;    // B / Circle
    if (pressed(5)) this._lockOnQueued = true;   // RB / R1
    this._prevButtons = {};
    pad.buttons.forEach((b, i) => this._prevButtons[i] = b.pressed);
  }

  // Called once per frame by the game loop.
  poll() {
    this._pollGamepad();

    let mx = 0, mz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    if (mx || mz) { this.moveVector.x = mx; this.moveVector.z = mz; }
    else if (!this.isTouch) { this.moveVector.x = 0; this.moveVector.z = 0; }

    this.sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    const result = {
      move: { ...this.moveVector },
      look: { ...this.lookDelta },
      sprint: this.sprint,
      attack: this._attackQueued,
      dodge: this._dodgeQueued,
      lockOn: this._lockOnQueued,
    };

    this.lookDelta.x = 0;
    this.lookDelta.y = 0;
    this._attackQueued = false;
    this._dodgeQueued = false;
    this._lockOnQueued = false;
    if (this.isTouch) { /* moveVector persists until touchend */ }

    return result;
  }
}
