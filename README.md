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
- `posters/0X-*.md` — per-poster design brief, the exact AI generation prompt
  (for regenerating/upscaling), and ready-to-paste Etsy listing copy
- `PRINTIFY-SETUP.md` — product setup checklist for turning each design into
  a live Printify listing

## Production status & next steps

A first-pass preview of each poster (1536×2048px, 3:4) was generated during
this session using the Higgsfield `z_image` model from the prompts in each
poster's brief. These previews were rendered in-chat but **could not be saved
into this repo** — the sandbox's outbound network allowlist blocks the image
CDN (`*.cloudfront.net`), so `curl`/`WebFetch` can't pull the binary files
down to disk.

To get print-ready master files:

1. Re-run the prompt in each `posters/0X-*.md` file through `nano_banana_pro`
   at `2k` or `4k` resolution (aspect ratio `2:3` for standard 16x24/24x36
   posters, or `3:4` for 12x16/18x24).
2. Run the result through the `upscale_image` tool to push it to print DPI
   (aim for 150–300 DPI at your largest planned print size).
3. Download the final PNG and drop it into `posters/assets/` (create the
   folder), then upload directly to Printify's catalog.

> Note: image generation in this workspace is metered (free-tier credits ran
> out mid-session — only ~0.15 credits per `z_image` preview were available).
> Re-running step 1 above from an account with credits will produce
> publish-ready art in one pass.

## Brand notes

**Shop section name:** Feral Signal
**Tagline:** "Where wilderness meets interference."
**Through-line:** every piece pairs one *historic/decorative* art style with
one *disruptive/maximalist* style, always anchored to a real landscape
silhouette (wave, forest, canyon) so the chaos reads as "nature breaking
through" rather than pure noise. Keep this pairing formula for future drops —
it's a strong, repeatable hook for SEO ("ukiyo-e x vaporwave", "art nouveau x
psychedelic", "memphis x desert").
