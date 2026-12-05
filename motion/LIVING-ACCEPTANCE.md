# Living connections preview - 2026-12-05

This is a local preview on codex/reference-visual-preview, not a main deployment.
The currently approved reference-bird appearance and original portrait are retained.

## Behavior

- One shared animation clock drives bird and network; no second global RAF loop.
- Persistent nodes morph between hero river, portrait halo, service networks,
  work-card perimeters, thinking diagrams, experience branches and contact mesh.
- Local visible surfaces keep breathing independently of the scroll position.
- Nearby nodes deform with damped pointer forces; connections fade with distance.
- Small light packets travel along selected links. No large glow blobs or loaders.
- Section boundaries use seven interwoven, tapered strands (four on phones),
  replacing the single long divider. Hero nodes use the same braided geometry.
- Real text-line and image bounds are cleared from the network layers. Decorative
  canvases ignore pointer events and are hidden from accessibility APIs.
- The background has 156 desktop / 94 phone nodes. Phone painting is capped at
  30Hz, desktop at 60Hz; offscreen surfaces and hidden tabs skip work.
- Reduced-motion renders a stable state and disables continuous network animation.
- CPU-backed 2D canvases avoid a transparent-layer/WebGL compositing issue found
  during screenshot verification; text was rechecked after this correction.

## Verification

Preview URL: http://localhost:5184/CloudiaXu/

- Inspected actual desktop (1440x900) and mobile (390x844) screenshots of all seven
  sections. Native wheel input produced journey states 0 through 6 in DOM order.
- All 14 states had nonzero painted network pixels and zero missing images.
- No document or navigation overflow at 320, 390, 768, 1024, 1440 and 1920px.
- A CDP touch swipe moved mobile scrollY from 0 to 597.5.
- Compared live canvas pixels over time: local thinking networks change while
  idle; hover responds; reduced-motion canvas pixels stay identical.
- Sampled a rendered heading's text bounds: zero network pixels cover its text.
- The preview had no console errors or warnings after final navigation.
- In this test browser, 120 rAF intervals had median 8.3ms, p95 8.6ms and none
  above 50ms. This measures this browser, not physical phone performance.
- Node regression tests: 11 pass (wordmark convergence/skip, birth convergence/skip, stable star seeds,
  braid crossing/bounds, outline, path endpoints, ring closure,
  frame-rate-independent stable springs and continuous connection fading).
- Portrait asset is unchanged; its SHA-256 is
  6d7395eca050f4cabb1b2bc4168c69fa9e800f818a0343b68d41d17a3742681a.

Physical iOS/Android and Safari are not verified. The native in-app browser is
used for the live user-facing preview in addition to Playwright screenshots.

Run: node --test motion/network-math.test.mjs motion/bird-sampling.test.mjs

## Stars becoming the bird

- Added a 3.7-second, non-blocking formation: a seeded star field converges onto
  sampled anatomical coordinates; sparse stable edges fade in with proximity.
  The approved bird texture fades in continuously rather than changing shape.
- The header, copy, links and native scrolling stay available throughout. Wheel,
  touch, pointer activation and navigation keys can immediately finish formation.
- Reduced motion, deep links and history restoration skip the formation.
- A few wingtip particles drift outward and return, using the same wing phase;
  background stars remain subtle. No flower, loader, modal or scroll lock added.
- Captured actual desktop frames at 120 / 1000 / 2100 / 3000 / 4100ms and mobile
  forming/final states. Verified stars -> connecting -> complete in the browser.
- Mobile scroll interruption: scrollY 300, formation complete. Reduced-motion
  canvas stays byte-identical; #about starts complete at journey 1.
- Retested rendered heading pixels in all seven desktop sections (all nonzero)
  after moving the star layer behind content; no application console errors.
- Run the additional guards with `node --test motion/star-birth.test.mjs`.

## Wordmark stars

- The title now starts with blue/white points, gathers onto the exact vertices
  parsed from text.svg, then reveals the existing line typography by 2.55s.
  Its timing shares the bird's clock; no font, final wordmark or layout changed.
- The body copy, navigation and CTA remain available. Reduced-motion, deep links,
  scroll and pointer interruption restore the original wordmark immediately.
- Mobile opening canvas had 3,315 painted dot pixels while the source image was
  at opacity 0. Scroll interruption restored opacity 1; reduced-motion hides the
  decorative canvas and keeps the wordmark visible. #about also starts visible.
- Inspected desktop frames at 100 / 900 / 1600 / 2800 / 4100ms and mobile dots.
  No browser console errors in final navigation.

## Full-page typography (supersedes the local wordmark canvas)

- Replaced the wordmark-only layer with one viewport-wide text constellation.
  Hero title, supporting copy, navigation and CTA labels share the same field.
  About, services, work, thinking, experience and contact text join on first entry.
- Body glyphs are sampled from the rendered DOM's actual character rectangles
  and computed fonts; SVG title vertices still come from the original text.svg.
  Text, layout, semantics, links and original inline styles are preserved.
- Opening points converge across the entire viewport, not inside individual
  text boxes. Subsequent visible text uses a shorter 1.35s sequence.
- The overlay is removed from the DOM when finished, rather than leaving a
  transparent canvas in place. Portraits and screenshots are masked out.
- Keyboard focus, Escape and activating links/buttons reveal active text
  immediately. Reduced motion and deep-link initial views stay readable.
- Inspected all seven desktop and phone section screenshots after formation.
  Desktop heading pixels were nonzero in all sections; all mobile text restored
  to opacity 1 and every section remained free of horizontal overflow.
- Verified the mobile opening canvas covers x=0,y=0,width=390,height=844, while
  supporting copy and CTA participate in the formation and restore to opacity 1.
- During the desktop sequence, sampled 120 rAF intervals: median 8.3ms, p95
  9.1ms, none over 50ms in this browser. Physical phone performance is unverified.
- Final application console: no errors. Existing 11 Node guards remain passing.
