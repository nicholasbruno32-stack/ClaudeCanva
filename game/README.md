# Embercrest Hollow

A small browser-based action prototype that fuses:

- **Visuals — Firewatch**: painterly, flat-shaded low-poly world bathed in a
  golden-hour gradient sky, long warm shadows, and an amber "ember" accent
  color on anything magical or important.
- **Gameplay & story — Elden Ring**: third-person Souls-like combat with
  stamina, lock-on targeting, an i-framed dodge roll, a telegraphed boss
  fight ("The Hollow Warden"), a waystone checkpoint/respawn, and
  item-based environmental storytelling.
- **Soundtrack — NieR: Automata**: a fully procedural Web Audio score —
  a slow, breathing ambient pad in D dorian under a fragile music-box
  melody, with a driving glitch/bass layer that fades in during combat.

## Running it

Browsers block ES module imports over `file://`, so serve the folder over
HTTP:

```bash
cd game
python3 -m http.server 8123
# then open http://localhost:8123/
```

## Controls

| Action | Keyboard / Mouse | Gamepad | Touch |
|---|---|---|---|
| Move | WASD / Arrows | Left stick | On-screen joystick |
| Camera | Mouse look (click to lock pointer) | Right stick | Drag screen |
| Sprint | Shift | — | — |
| Dodge (i-frames) | Space | B / Circle | DODGE button |
| Attack | Left click or J | A / Cross | ATTACK button |
| Lock-on | Tab or Q | RB / R1 | LOCK-ON button |

## Project structure

- `index.html`, `style.css` — page shell and HUD styling
- `vendor/three.module.min.js` — Three.js, vendored locally (no CDN access needed)
- `js/world.js` — terrain, sky, lighting, scenery, landmarks
- `js/player.js` — movement, stamina, dodge, attack state machine
- `js/enemy.js` — "Hollow Warden" boss AI and attack patterns
- `js/combat.js` — hitbox checks and lock-on targeting
- `js/audio.js` — procedural ambient/combat soundtrack
- `js/ui.js` — HUD, lore popups, vitals/boss bars
- `js/input.js` — unified keyboard, mouse, touch and gamepad input
- `js/lore.js` — environmental story text
- `js/main.js` — scene setup and game loop

## Scope

This is a vertical-slice prototype: one explorable valley, one lore item,
and one boss encounter. It's meant as a foundation to build further areas,
enemies, and story beats on top of.
