# Project Goals (`planning/GOALS.md`)

Last Updated: 2026-12-01 (after G14–G22)
Source State: full codebase review on `main` @ `e8cbef9` (STATE_4.md closed; G1–G7 shipped in PR #32)

## Circled Goal (Active)

- **[G25]** `fix/nameless-horizons` is merged and released as 0.4.0 (it contains a breaking output change, G20).
  - Status: waiting on the user (push, PR, merge and npm release are the user's to do).
  - Exit criteria: 0.4.0 on npm; version bumped to 0.4.0 locally (NEWS heading dated 2026-12-01).

## Sequenced Goals (Dependency DAG)

- **[G24]** Vendored bundles in `soillite` and `geolibre-plugin-soillite` are synced (see Blocked / External Watch).
  - Depends on: G25

## Independent Backlog

- (empty: the 2026-12-01 review backlog is cleared)

## Deferred

- **[G8]** Low-value correction table: dark and gley max 1.643 with no aggregate regression, +400 B.
  - Trigger: the user requires dark/gley ≤ 1.7 with zero change outside V < 2.5.
- **[G9]** Packed value × chroma grid model: ≤ 1.55 ΔE00 in every domain, about +1.6–2.4 KB.
  - Trigger: rare-domain worst cases need to be ≤ 1.5, or the size budget grows past ~4 KB gzipped.
- **[G23]** Static texture and properties modes render every profile, not only `profiles[0]` (`static.ts:170,225`).
  - Trigger: a downstream request for multi-profile texture or pH plots.

- **[G26]** Annotation leader connectors route around horizon leader labels when both `horizonLabelLeaders` and annotation `leader: true` are on at overlapping depths (PR #35 review).
  - Trigger: a concrete use case, or broader annotation layout work (more annotation flexibility is expected later).

## Blocked / Pruned

- **[G24]** Vendored bundles in `soillite` and `geolibre-plugin-soillite` are synced after G14.
  - Status: Blocked / External Watch
  - Reason: changes in other repositories; do after G25 (release with G14).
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

- **[G21]** `getTextColorForBackground` handles rgb(), 4/8-digit hex, and named/hsl() via the DOM canvas.
- **[G22]** Stale `TODO.md` removed.
- **[G20]** Horizon colour depends only on the render mode (shared `horizonColorForMode` in `src/render/safety.ts`, used by static, comparison, canvas and 3D). User decision 2026-12-01: renderers make no assumptions from the data fields present.
- **[G19]** Shared UTF-8-safe `svgToDataURL` in `src/render/safety.ts`.
- **[G14]** `parseOSDJson` unwraps nested `HORIZONS` arrays.
- **[G17]** Renderers handle nameless horizons; canvas uses `generateHorizonId` (`7167cd7`).
- **[G18]** `stackLabels` keeps spacing for unsorted input.
- **[G15]**, **[G16]** Centred depth-mode labels from 12 px; opt-in `horizonLabelLeaders` routes thin horizons and wide names to stacked leaders. Long names render inside as before unless leaders are on.

- **[G1]–[G7]** Low-value Munsell fit, model port, rare-domain and holdout bounds, allocation-free hot path, research note, NEWS (PR #32, released in 0.3.0).
- **[G10]** PR #31 merged.
