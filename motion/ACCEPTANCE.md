# Native-scroll recovery — 2026-12-03 (Asia/Taipei)

The previous viewport-panel controller blocked sustained desktop wheel input.
This revision removes that controller instead of tuning another gesture lock.

- All seven sections are back in normal document flow, with no fixed panels,
  nested reading scroll containers, inert sections, wheel/touch/key interception,
  gesture thresholds, timers or forced snapping.
- The browser owns scrolling, anchors, keyboard navigation and the scrollbar.
- The same particle bird follows measured document scroll position and retains
  alternating left/right flight and continuous wing phase.
- v4 cache keys are applied to the main script, flight module and stylesheet.

## Preview checks (actual static files, no request overrides)

- Reproduced production failure: 90 wheel events of 12px left document scrollY
  at 0, with only the About viewport panel active.
- Repeated the same input on the fix: document scrollY advanced through
  180, 360, 540, 720, 900, 1080px without pausing between gestures.
- Continued 52 wheel events of 120px: scroll position increased monotonically
  to the actual document bottom. Zero wheel events had defaultPrevented=true.
- Reversed direction at the bottom and observed immediate upward movement.
- Operated Home and the native contact anchor.
- Reviewed the rendered section states and corrected the alternating-margin
  CSS specificity so the left-side bird does not overlap section content.
- Mobile CDP touch input advanced naturally through 315, 630, 945px, with no
  horizontal document overflow at 390px.
- No browser console errors or warnings in the preview checks.
- Physical desktop trackpads and physical iOS/Safari were not available.

This fix deliberately removes forced one-gesture pagination. Scroll position,
not an input-interception controller, drives the animation.

## Maintenance

The repository contains built static files. Keep motion/flight.js and flight.css
integrated when rebuilding the upstream project. Do not restore the removed
viewport-panel wheel controller.
