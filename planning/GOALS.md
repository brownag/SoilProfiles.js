# Project Goals (`planning/GOALS.md`)

Last Updated: 2026-12-01 (after G14–G18)
Source State: full codebase review on `main` @ `e8cbef9` (STATE_4.md closed; G1–G7 shipped in PR #32)

## Circled Goal (Active)

- **[G19]** One shared `svgToDataURL` helper that is UTF-8 safe replaces the copies in `src/render/static.ts` and `src/render/comparison.ts`. In the browser path, `btoa` throws on non-Latin1 text (`'土'`).
  - Why now: crash on valid input in browsers; small, no decision needed. G20 is higher impact but waits on a user decision.
  - Exit criteria: a test with `Buffer` unavailable and a non-Latin1 name returns a decodable data URL from both renderers; `make check` green.
  - First action: add the failing test to `tests/render.test.ts`.

## Sequenced Goals (Dependency DAG)

- **[G24]** see Blocked / External Watch.
  - Depends on: a release that includes G14

## Independent Backlog

- **[G20]** Static depth and thumbnail modes colour horizons by Munsell, then `color`, matching comparison. Today any horizon with `clay` gets a texture colour even in depth mode (depth and thumbnail loops in `static.ts`).
  - Decision needed: is the texture override intended? This changes output.
- **[G21]** `getTextColorForBackground` handles named and `rgb()` colours. Today it returns white for both.
- **[G22]** `TODO.md` is removed. It still tracks the v0.2.0 release.

## Deferred

- **[G8]** Low-value correction table: dark and gley max 1.643 with no aggregate regression, +400 B.
  - Trigger: the user requires dark/gley ≤ 1.7 with zero change outside V < 2.5.
- **[G9]** Packed value × chroma grid model: ≤ 1.55 ΔE00 in every domain, about +1.6–2.4 KB.
  - Trigger: rare-domain worst cases need to be ≤ 1.5, or the size budget grows past ~4 KB gzipped.
- **[G23]** Static texture and properties modes render every profile, not only `profiles[0]` (`static.ts:170,225`).
  - Trigger: a downstream request for multi-profile texture or pH plots.

## Blocked / Pruned

- **[G24]** Vendored bundles in `soillite` and `geolibre-plugin-soillite` are synced after G14.
  - Status: Blocked / External Watch
  - Reason: changes in other repositories; do after a release that includes G14.
- **[G11]** Polar (LCh) hue blending.
  - Status: Pruned
  - Reason: +88 B and +92 ns with no change to dark/gley max.
- **[G12]** 40 hue anchors.
  - Status: Pruned
  - Reason: +1,196 B and the dark/gley max stays at 2.546.
- **[G13]** Single-slope low-value correction.
  - Status: Pruned
  - Reason: +209 B and the max stays at 2.546.

## Completed

- **[G14]** `parseOSDJson` unwraps nested `HORIZONS` arrays.
- **[G17]** Renderers handle nameless horizons; canvas uses `generateHorizonId` (`7167cd7`).
- **[G18]** `stackLabels` keeps spacing for unsorted input.
- **[G15]**, **[G16]** Centred depth-mode labels from 12 px; opt-in `horizonLabelLeaders` routes thin horizons and wide names to stacked leaders. Long names render inside as before unless leaders are on.

- **[G1]–[G7]** Low-value Munsell fit, model port, rare-domain and holdout bounds, allocation-free hot path, research note, NEWS (PR #32, released in 0.3.0).
- **[G10]** PR #31 merged.
