# Project Goals (`planning/GOALS.md`)

Last Updated: 2026-12-01
Source State: full codebase review on `main` @ `e8cbef9` (STATE_4.md closed; G1–G7 shipped in PR #32)

## Circled Goal (Active)

- **[G17]** All renderers handle horizons with no `name`, and they all build horizon IDs with `generateHorizonId`.
  - Why now: valid input (`name` has been optional since 0.2.0) crashed every renderer (`safeName(undefined)` in `src/render/safety.ts`). Canvas events used a different ID format. Fixing this unblocks testing G14, G15 and G16 with real SKB data.
  - Exit criteria: `tests/render.test.ts` "horizons without a name" passes for the 4 static modes, comparison and canvas hover (`horizonId` = `p_hz__0`); `make check` is green.
  - Status: implemented on `fix/nameless-horizons`, not yet committed.

## Sequenced Goals (Dependency DAG)

- **[G18]** `stackLabels` (`src/core/layout.ts`) keeps the minimum spacing whatever order the input is in. Today `stackLabels([10, 5], 11)` returns `[10, 5]` because the loop stops on the original index, not on the order labels were placed.
  - Depends on: none (feeds G15, G16)
- **[G15]** Depth-mode inside labels (`src/render/static.ts`) are vertically centred (`dominant-baseline="middle"` at `hTop + hHeight / 2`), so 10 px labels fit down to about 11–12 px. Thin horizons fall back to a right-hand leader, reusing the `thinHorizons` and `stackLabels` pattern already in `src/render/comparison.ts`.
  - Depends on: G17, G18
- **[G16]** Long horizon designations (`name.length > 5`, e.g. `2Btkqmb1`) in static SVG sketches skip inside text and go to the G15 leader column.
  - Depends on: G15

## Independent Backlog

- **[G14]** `parseOSDJson` unwraps nested `HORIZONS` arrays (`[[...]]` from SKB JSON), with unit tests. Today it returns 0 horizons.
- **[G19]** One shared `svgToDataURL` helper that is UTF-8 safe replaces the copies at `static.ts:300` and `comparison.ts:152`. In the browser path, `btoa` throws on non-Latin1 text (`'土'`).
- **[G20]** Static depth and thumbnail modes colour horizons by Munsell, then `color`, matching comparison. Today any horizon with `clay` gets a texture colour even in depth mode (`static.ts:71,131`).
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

- **[G1]–[G7]** Low-value Munsell fit, model port, rare-domain and holdout bounds, allocation-free hot path, research note, NEWS (PR #32, released in 0.3.0).
- **[G10]** PR #31 merged.
