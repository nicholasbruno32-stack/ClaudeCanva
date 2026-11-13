# Feral Signal — Nature in Collision

A 3-poster collection for Etsy (fulfilled via Printify) that smashes classic
landscape art against deliberately chaotic, clashing art movements. Each piece
takes a recognizable nature scene and lets a second, opposing style "interfere"
with it — the more visual tension, the better.

| # | Poster | Style Collision | Vibe |
|---|--------|------------------|------|
| 1 | [Tsunami Static](posters/01-tsunami-static.md) | Japanese Ukiyo-e (Hokusai) × Glitch / Vaporwave | A Great-Wave-style tsunami torn apart by RGB-split digital noise and neon scanlines |
| 2 | [Bloom Frequency](posters/02-bloom-frequency.md) | Art Nouveau (Mucha) × 1960s Psychedelia | An ornate moonlit forest erupting into kaleidoscopic, melting acid-color chaos |
| 3 | [Mesa Pop](posters/03-mesa-pop.md) | Memphis Design (80s) × Surreal Desert Canyon | A sunset desert mesa invaded by squiggles, confetti, and clashing geometric shapes |

## Files in this repo

- `README.md` — this overview, brand notes, Etsy/Printify strategy
- `posters/0X-*.md` — per-poster design brief and ready-to-paste Etsy listing
  copy
- `posters/assets/svg/0X-*.svg` — the master vector artwork (fully editable —
  open in Illustrator/Inkscape/Figma to tweak colors, swap elements, etc.)
- `posters/assets/png/0X-*.png` — print-ready 300 DPI exports (5400×7200px,
  18×24in at 3:4) rendered directly from the SVGs — upload these straight to
  Printify
- `posters/assets/png/0X-*-preview.png` — small web previews
- `PRINTIFY-SETUP.md` — product setup checklist for turning each design into
  a live Printify listing

## Production notes

Each poster is original hand-built vector artwork (SVG), rendered to 300 DPI
PNGs with `cairosvg`. Because they're vector source files, you can re-export
at any size Printify supports (12x16, 18x24, 24x36, etc. — all crop cleanly
from the 3:4 master) or hand-edit colors/shapes directly in the SVG.

To re-render a different size/DPI from source:

```
python3 -c "import cairosvg; cairosvg.svg2png(url='posters/assets/svg/01-tsunami-static.svg', write_to='out.png', output_width=W, output_height=H)"
```

(keep `W:H` at a 3:4 ratio to match the artwork's composition, e.g. 3600x4800
for 200 DPI at 18x24, or 2400x3200 for 12x16 at 200 DPI).

## Brand notes

**Shop section name:** Feral Signal
**Tagline:** "Where wilderness meets interference."
**Through-line:** every piece pairs one *historic/decorative* art style with
one *disruptive/maximalist* style, always anchored to a real landscape
silhouette (wave, forest, canyon) so the chaos reads as "nature breaking
through" rather than pure noise. Keep this pairing formula for future drops —
it's a strong, repeatable hook for SEO ("ukiyo-e x vaporwave", "art nouveau x
psychedelic", "memphis x desert").

---

# Neonfall Idle (game prototype) — `neonfall/`

A single-file browser idle gacha RPG: urban-myth street-pop visuals and an
element/role character system, paired with AFK-style idle progression.
Open `neonfall/index.html` in any browser — no build step, no dependencies
(Google Fonts only). Progress saves to the browser's localStorage.

| System | What's in it |
|---|---|
| Characters | 16 original agents (5×5★, 6×4★, 5×3★), 4 elements (Volt → Tide → Ember → Bloom → Volt, +30% advantage), 4 roles (Striker, Bulwark, Mender, Hexer), procedurally drawn portraits |
| Upgrade slots | 6 per agent: Weapon, Jacket, Kicks, Mod + 2 Rune sockets with 2-piece set bonuses (Fury, Aegis, Rush, Edge, Mercy); gear rarity, sub-stats, enhance +15, salvage, auto-equip |
| Gacha | Signal Summon ×1/×10, 2% 5★ base, soft pity from pull 45, hard pity 60, 50/50 focus rate-up with guarantee, ×10 4★ floor, duplicates → ascension stars (+10% stats, +10 level cap) |
| Roulette | Lucky Dial: daily free spin, 8 weighted wedges with published odds |
| Idle | Auto-battling campaign with auto-push, 1–3× speed, 12h AFK stash (gold/data/prisms/gear), daily free Quick Loot |
| Play-time nodes | Signal Grid: 12 nodes unlocked by active minutes per day (1m → 120m), 7-day login streak track, and Session Heat (+10/20/30% rewards at 10/20/30 min of continuous play) |

All balance numbers live as constants at the top of the script (`ROLE`, `stageFoes`, `afkRates`, `PLAY_NODES`, `DIAL`, pity in `p5Rate`).
