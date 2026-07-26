# Images

- `group.png` — all of us, built with `tools/collage.html`. Shown first and
  last. Keep it a PNG: the transparent gaps between the torn pieces are what
  stop the sampler drawing particles in the background.
- `solo/<slug>-1.jpg`, `-2.jpg`, `-3.jpg` — three per recipient, `<slug>`
  matching `server/constants/recipients.ts`. `-1` is the one the particles
  reform into; all three appear beside the letter, one per slide, alternating
  sides down the page.

Landscape or square both work; the particle formation follows the image
aspect. ~1200px on the long edge is plenty — the sampler downscales to 150px
anyway, and the crisp photo is what you actually see at rest. The letter-side
photos render at most 256px wide, so they can be smaller.

Missing files degrade to a particle disc instead of crashing.
