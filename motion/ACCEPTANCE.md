# Flight v3 acceptance — 2026-12-03 (Asia/Taipei)

This revision addresses reported sticky scrolling and the bird remaining on the right.

## Changes

- Desktop: seven viewport panels, moved together by a 620ms shared transition.
  A wheel gesture selects one scene; inertia tails do not trigger additional scenes.
- Long content scrolls natively inside its scene. Reaching its bottom does not truncate
  content; the next deliberate gesture advances. No one-second animation per content step.
- Desktop bird alternates right / left / right / left / right / left / right.
  It rises, crosses a masked top corridor, and descends into the opposite lane.
  Continuous particle identities and integrated wing phase are retained.
- Mobile: removed JavaScript wheel/touch interception. Native CSS scroll snapping uses
  scroll-snap-stop: always, with oversized sections still freely readable.
- Corrected overflow-x:hidden on the body, which created a competing scroll container
  and prevented root scroll snapping from working as intended.
- Keyboard reading, anchors, reverse transitions, reduced motion and resize are retained.
- Module and stylesheet URLs use v3 cache keys.

## Browser acceptance before publication

All tests operated the actual static files at http://127.0.0.1:5175/CloudiaXu/.
No request overrides were used for this revision.

- Real wheel input visited all seven desktop panels; every settled panel top was 0.
- Twenty wheel events at 30ms intervals advanced exactly one scene.
- Reversed a transition after 200ms and returned to the first scene.
- Inspected left-side About, right-side What, and the intermediate cross-screen frame.
  Corrected an outgoing-text collision discovered in that intermediate frame.
- Saved and reviewed seven desktop scene screenshots.
- Real CDP touch swipes visited 0,1,2,3,4,5,6 in order on a 390x844 viewport.
  Long About, Experience and Work sections remained readable.
- Checked 1024x700 desktop and 320px mobile layouts and resizing between the modes.
  No horizontal document overflow or stranded inert panels.
- Browser reported zero errors and warnings in final preview.
- During interaction testing: 845 sampled frames, median 8.3ms and p95 9.3ms interval.
  This describes the test browser, not all hardware. Physical iOS/Safari was not available.

## Maintenance

This repository contains built static files. motion/flight.js and flight.css are readable
source modules imported by the existing main bundle. Future upstream rebuilds must
retain this integration; overwriting the bundle alone restores the old controller.
