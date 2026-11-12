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

## Pixel Tycoon (idle game)

A retro 8-bit idle tycoon game lives in [`idle-game/`](idle-game/README.md). Open `idle-game/index.html` in a browser to play.
