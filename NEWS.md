# SoilProfiles.js 0.4.0 (2026-12-01)

* **Output change:** the render `mode` decides which colour scheme is used; the data fields present no longer switch it. `mode: 'texture'` uses texture-class colours for horizons with `clay`, and `mode: 'properties'` uses pH colours for horizons with `ph`. Every other case, including those modes when `clay` or `ph` is missing, uses the Munsell colour, then `color`. Before, `renderStaticSVG()`, `renderInteractive2D()` and `renderInteractive3D()` drew any horizon with `clay` in its texture-class colour even in `depth` and `thumbnail` mode. `renderComparisonSVG()` already behaved this way.
* Horizons without a `name` no longer crash the SVG, comparison and canvas renderers.
* Canvas hover, leave and click events now report the same `horizonId` as the SVG renderers (`<profile>_hz_<name>_<index>`, sanitised). Before, canvas sent `<profile>_hz_<name>` with no index.
* Static depth mode uses a 60 px left margin (was 40) so the "Depth (cm)" title no longer overlaps 3-digit depth labels, and a 20 px right margin with no gap after the last profile (was 60 px of empty space). Profiles shift right and widen slightly (by 20 px divided by the number of profiles).
* New `renderStaticSVG()` layout options:
  * `margin`: `{ top, right, bottom, left }` in px, any subset, for every mode. Default `{ top: 40, right: 20, bottom: 40, left: 60 }`, or 5 on every side in `thumbnail` mode. The depth axis and its title sit in the left margin and follow it; the pH axis in `properties` mode sits in the bottom margin.
  * `profileGap`: space between profiles in px for `depth` (default 20) and `thumbnail` (default 0) modes.
  * Both are ignored by `renderComparisonSVG()`, which sizes itself from its content.
* Static depth-mode horizon labels are vertically centred and now appear on horizons 12 px tall or more (was more than 15 px).
* New `horizonLabelLeaders` option for `renderStaticSVG()` depth mode: horizons too thin or too narrow for their name are labelled with stacked leader lines in a right-hand column sized from the longest horizon name (at least 50 px). Stacked labels are shifted up to stay within the profile height when they fit; when they cannot, spacing is kept and the top labels may extend above the image (use a larger `height`). Right-hand annotations move past that column.
* `parseOSDJson()` unwraps nested `HORIZONS` arrays (`[[...]]`, as in SoilKnowledgeBase JSON). Before, it returned no horizons.
* `renderStaticToDataURL()` and `renderComparisonToDataURL()` no longer throw in browsers on non-Latin1 text (e.g. `土`); the SVG is encoded as UTF-8.
* `getTextColorForBackground()` parses `rgb()`/`rgba()` and 4- and 8-digit hex, and resolves named and `hsl()` colours through the browser canvas. Before, all of these got white text (unreadable on e.g. `yellow`). Malformed `rgb()` (e.g. five arguments) falls back to white, and channels are clamped to 0–255. In Node without a DOM, named colours still fall back to white.
* `stackLabels()` keeps the minimum spacing when positions are not given in depth order, and takes an optional `maxY` that shifts an overflowing stack upward.

# SoilProfiles.js 0.3.1 (2026-11-30)

* Depth annotations accept `leader: true`. A leader draws a short line from the depth (or range midpoint) on the profile edge to a label in the right-hand annotation column, and labels are spaced so they do not overlap. Useful for thin horizons that are too short to label inside. Default output is unchanged for annotations without `leader`.

# SoilProfiles.js 0.3.0 (2026-11-29)

* `munsellToHex()` returns different (more accurate) hex colours for chromatic Munsell notations. Neutral grays (`N v/0`) are unchanged.
* Hue is interpolated continuously between the 20 standard anchors (5R, 10R, … 5RP), so intermediate hues such as 2.5YR and 7.5YR are no longer snapped to a neighbouring anchor.
* a\*/b\* now depend on Value as well as Hue and Chroma (fitted polynomial model). Against munsellinterpol, typical soil colours (10R–5Y, values 2–8, chromas 1–8) average 0.38 ΔE00 with a maximum of 1.4, down from 1.12 and 5.1. Every rare soil-colour domain (gley, red, high-chroma, dark, light and redox) stays within 2.0 ΔE00 (chroma ≤ 12).
* A hash-selected 20% of the munsellinterpol grid (1,187 points) stays within a mean of 0.5 and a maximum of 2.9 ΔE00. These points are part of the fit, so this is a regression check, not an out-of-sample estimate. Chromatic colours below Value 1 are not calibrated.
* `munsellToHex()` caches up to 4,096 recent results and no longer builds and re-parses an intermediate `"H V/C"` string.
* Peer dependency `three` range moved from `^0.186.0` to `^0.187.0`. Dev dependencies `@types/three` and `three` follow.
* Removed the internal `munsellToRgbApprox()`, `hueData` and `interpolateLab` from `src/utils/munsell-approx.ts`. None of them were exported from the package entry points.
* Corrected the documented source of the Munsell Value → Y polynomial: Newhall, Nickerson & Judd (1943), not ASTM D1535-08.
* Munsell tests use a munsellinterpol reference fixture (`scripts/make_munsellinterpol_fixture.py`) and CIEDE2000 instead of aqp's sRGB table. The study behind the model is in `docs/research/munsell-approximation.md`.

# SoilProfiles.js 0.2.0 (2026-09-01)

Breaking changes:
* `Horizon` interface: only `top` and `bottom` are required. Removed hardcoded fields like `name`, `color`, `clay`, and `sand`. Pass them as regular fields.
* Parsers (`DelimitedParser`, `OSDParser`, `SimpleParser`): require `fieldMapping` to map source columns to horizon fields. Removed `NASIS_ALIASES`.
* Depth validation: now opt-in via `SoilProfileConfig.validateDepths`. Defaults to `true`.
* `OSDParser`: no longer converts Munsell values to hex colors automatically. Call `munsellToHex()` directly.

New features:
* `SoilProfileConfig`: set custom column names (`idColumn`, `depthTopColumn`, `depthBottomColumn`) and configure validation.
* `fieldMapping`: map input columns to horizon properties. Unmapped columns pass through unchanged.
* Depth utilities: exported `repairDepths()` and `validateDepths()` in `src/core/depthRepair.ts`.
* Texture classification: added `TEXTURE_SYSTEM` constant. Added `classifyTextureUSDA()` and deprecated `classifyTexture()`.
* Deprecation warnings: older APIs log warnings and continue working.

Migration:
* See [MIGRATION.md](docs/MIGRATION.md) for code examples.
* Existing `Horizon` and `SoilProfile` constructors continue to work with default settings.
* Legacy parser wrappers (`parseDelimitedProfile()`, `parseOSDProfile()`, `parseSimpleProfile()`) still work. Switch to parser classes when possible.

# SoilProfiles.js 0.1.3 (2026-08-14)
* Support neutral Munsell colors (hue "N", e.g. "N 2/0", "N 2/", "N 2/-", "N 2.5/"). Default missing or dash ("-") chroma to 0.

# SoilProfiles.js 0.1.2 (2026-07-03)
* Add `onHorizonLeave` canvas listener, export `attachHorizonEventListeners`, and fix web demo paths.

# SoilProfiles.js 0.1.1 (2026-07-03)
* Update README, documentation, and demo code.

# SoilProfiles.js 0.1.0 (2026-06-20)
* Initial release with SVG, 2D canvas, and 3D visualizers, custom annotations, tooltips, and soil property support.


