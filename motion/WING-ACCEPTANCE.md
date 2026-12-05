# Wing repair acceptance - 2026-12-05

## Cause and repair

The published sampler retained only the largest connected component. Sparse
feathers in reference.png are intentionally disconnected, so this removed much
of both wings. bird-sampling.js uses an anatomical outline instead, with a lower
brightness threshold and deterministic selection. It preserves the original
reference, particle identities, counts, and seven existing choreographies.

The published bundle adapter replaces its two image-sampling calls. Keep this
adapter (or import the sampler directly in upstream source) on future rebuilds.
Wing deformation now shares one phase about a fixed shoulder. Desktop and mobile
both interpolate the whole bird pose. Native proximity snapping does not cancel
wheel/touch events or prevent reading sections taller than the viewport.

## Actual browser preview

Tested the files at http://localhost:5184/CloudiaXu/ before pushing main.
Visited the production site and webconf.tw as the animation reference.

- Inspected rendered hero, about, what, highlights, experience, work, contact
  screenshots at 1440x900 and 390x844, including the full wings and content lanes.
- Captured six successive close-up wingbeat frames; wings remain attached.
- Scrolled through every section with wheel input in both viewport sizes.
- CDP touch swipe on mobile advanced from scrollY 0 to 476.5 (about).
- Home / End / reverse wheel / contact anchor settled at 0 / 4862.5 / 3962.5 /
  4862.5 on desktop. Waited for stable scroll positions, not a fixed delay only.
- No horizontal overflow at 320, 390, 768, 1024, 1440 and 1920px.
- Reduced-motion preference and return to normal motion exercised.
- Screenshot pixel check found 14,992 desktop and 1,129 mobile blue bird pixels.
- Deterministic sampling compared equal across two loads. Desktop sample kept
  232 upper-wing and 143 right-wing particles among 1,512 primary particles.
- 119 measured frame intervals: median 8.3ms, p95 8.8ms, none above 50ms in this
  browser environment. These are not guarantees for physical device performance.
- No application console errors in the final preview. The local server's
  initial favicon.ico fallback 404 is unrelated to the application.

Physical iOS/Android hardware and Safari were not available. Small wheel deltas
remain native scrolling, not a forced full-section jump. Long sections remain
fully readable. Run `node --test motion/bird-sampling.test.mjs` for outline guards.
