# Flight acceptance — 2026-12-03 (Asia/Taipei)

Tested in the connected Cloud Browser using real wheel, keyboard, anchor clicks,
and Chrome DevTools touch input. Reference: https://webconf.tw/ (operated live).

## Result

All seven sections passed desktop (1440 × 900) and mobile (390 × 844) visual review:

| Section | Choreography | Desktop | Mobile |
| --- | --- | --- | --- |
| hero | Hover and breathing | Pass | Pass |
| about | Oval orbit | Pass | Pass |
| what | Rising S | Pass | Pass |
| highlights | Figure eight | Pass | Pass |
| experience | Vertical scan | Pass | Pass |
| work | Banking arc | Pass | Pass |
| contact | Gentle landing hover | Pass | Pass |

- Scrolled from the first section to the last and back on desktop and with touch.
- Oversized sections stop at their readable bottom before moving to the next section.
- A burst of 18 wheel events moved one section, without inertia skipping sections.
- Reversed direction during a transition and returned smoothly to the first section.
- Tested the contact anchor, Home/End, and reduced-motion preference (wing phase stayed static).
- Reviewed responsive layouts at 320, 390, 768, 1024, 1440, and 1920px widths.
- Corrected a 320px about-title overflow, desktop service-column crowding, and
  excessive link density when the bird shrinks.
- Reviewed saved screenshots of all fourteen desktop/mobile section states and
  a transition frame. The bird stays in its reserved side/top lane.
- Instrumented preview: 2,430 animation frames, median 8.3ms and p95 9.2ms frame
  interval. Phase advance remained continuous (maximum sampled increment 0.047 rad).
  These are measurements of this browser session, not a promise for all hardware.
- No page errors in the final local preview. Physical iOS/Safari was not available.

## Preview and artifact verification

Iteration used browser-isolated request overrides before any publication. Final
acceptance then ran against the actual files served locally at
`http://127.0.0.1:5175/CloudiaXu/`, with all overrides and test instrumentation removed.
Browser-fetched SHA-256 hashes matched the files prepared for publication:

```
assets/main-Bzz3nPb7.js  e02682f7bc99ac3b7967c23e361273e53c1c2d11c9b28e587d2f007d46d42aa8
motion/flight.js        721543fb32d3cc3650c3ceb1cbe61a03aeb9da789e4216a14bd010a8673048c0
motion/flight.css       48c9848be099898b8020db57d3b789c50a61d5f23ddcf43baa9678bfebc7f2b7
```

## Maintenance

This repository contains built static files. `motion/flight.js` and
`motion/flight.css` are readable source modules. The existing main bundle imports
the flight controller and supplies its existing particle scene and sampled bird.
Particle identities remain constant; movement is a rigid translation/rotation/scale
with bounded wing and tail articulation. Cursor attraction and spring deformation
are bypassed for the bird. Wing frequency is integrated, never multiplied by time.

Future rebuilds of the upstream source project must retain this module integration
and the stylesheet link in index.html. Replacing the main bundle without integrating
the controller would restore the old scroll behavior.
