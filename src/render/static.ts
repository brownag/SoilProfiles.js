import { SoilProfileCollection } from '../core/SoilProfileCollection';
import { StaticRenderOptions } from '../core/types';
import { escapeSvgAttribute, escapeSvgText, finiteNumber, generateHorizonId, serializeHorizonData, getSafeProfileId, svgToDataURL, horizonColorForMode } from './safety';
import { getPhColor, clampPh } from '../core/phScale';
import { isDarkMode, THEMES, getTextColorForBackground } from '../core/colors';
import { renderAnnotationsSVG, renderAnnotationLegendSVG } from './annotations';
import { attachHorizonEventListeners, hasHorizonEventHandlers } from './events';
import { stackLabels } from '../core/layout';

const LABEL_FONT_SIZE = 10;
const MIN_INSIDE_LABEL_HEIGHT = 12;
// ponytail: ~0.65 em per glyph estimate (wide glyphs like W exceed it); measure text if labels get clipped.
const MIN_LEADER_COLUMN_WIDTH = 50;
const estimateLabelWidth = (name: string) => name.length * LABEL_FONT_SIZE * 0.65;

const DEFAULT_MARGIN = { top: 40, right: 20, bottom: 40, left: 60 };
const THUMBNAIL_MARGIN = { top: 5, right: 5, bottom: 5, left: 5 };

function resolveMargin(options: StaticRenderOptions, defaults: typeof DEFAULT_MARGIN) {
    const m = options.margin;
    return {
        top: finiteNumber(m?.top, defaults.top),
        right: finiteNumber(m?.right, defaults.right),
        bottom: finiteNumber(m?.bottom, defaults.bottom),
        left: finiteNumber(m?.left, defaults.left)
    };
}

function shouldRenderTitle(tooltipMode: string): boolean {
  return tooltipMode === 'native' || tooltipMode === undefined;
}

export function renderStaticSVG(profiles: SoilProfileCollection, options: StaticRenderOptions): string {
    const width = finiteNumber(options.width, 800);
    const height = finiteNumber(options.height, 600);
    const mode = options.mode || 'depth';
    const tooltipMode = options.tooltips?.mode ?? 'native';

    const theme = isDarkMode() ? THEMES.dark : THEMES.light;

    let svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" style="background:${theme.bgColor}; border:1px solid ${theme.borderColor};">`;

    // Background
    svg += `<rect width="${width}" height="${height}" fill="${theme.bgColor}" stroke="none" />`;

    if (profiles.profiles.length === 0) {
        svg += `</svg>`;
        return svg;
    }

    if (mode === 'depth') {
        svg += renderDepthMode(profiles, width, height, theme, options);
    } else if (mode === 'texture') {
        svg += renderTextureMode(profiles, width, height, theme, options);
    } else if (mode === 'properties') {
        svg += renderPropertyMode(profiles, width, height, theme, options);
    } else if (mode === 'thumbnail') {
        svg += renderThumbnailMode(profiles, width, height, theme, options);
    }

    if (options.annotations?.enabled && options.annotations?.showLegend !== false) {
        svg += renderAnnotationLegendSVG(profiles, 40, height - 35, theme);
    }

    svg += `</svg>`;
    return svg;
}

function renderThumbnailMode(profiles: SoilProfileCollection, width: number, height: number, theme: any, options: StaticRenderOptions): string {
    const margin = resolveMargin(options, THUMBNAIL_MARGIN);
    const maxDepth = profiles.getMaxDepth() || 100;
    const depthScale = (height - margin.top - margin.bottom) / maxDepth;
    const profileCount = Math.max(1, profiles.profiles.length);
    const available = Math.max(0, width - margin.left - margin.right);
    // A gap wider than the available space would give negative profile widths: shrink it to fit.
    const gap = profileCount > 1 ? Math.min(finiteNumber(options.profileGap, 0), available / (profileCount - 1)) : 0;
    const profileWidth = (available - gap * (profileCount - 1)) / profileCount;
    const showTitle = shouldRenderTitle(options.tooltips?.mode ?? 'native');

    let svg = '';

    profiles.profiles.forEach((profile, i) => {
        const xOffset = margin.left + (i * (profileWidth + gap));

        profile.horizons.forEach((horizon, hIdx) => {
            const hTop = margin.top + (horizon.top * depthScale);
            const hHeight = (horizon.bottom - horizon.top) * depthScale;
            const horizonId = generateHorizonId(profile.id, horizon.name, hIdx);

            const color = horizonColorForMode(horizon, 'depth');
            const textColor = getTextColorForBackground(color);

            const horizonData = escapeSvgAttribute(serializeHorizonData(horizon));
            const profileIdAttr = escapeSvgAttribute(getSafeProfileId(profile.id));
            svg += `<rect x="${xOffset}" y="${hTop}" width="${profileWidth}" height="${hHeight}" fill="${escapeSvgAttribute(color)}" stroke="none" data-profile-id="${profileIdAttr}" data-horizon-id="${horizonId}" data-horizon-properties="${horizonData}">`;
            if (showTitle) {
              svg += `<title>${escapeSvgText(`${horizon.name} (${horizon.top}-${horizon.bottom}cm)`)}</title>`;
            }
            svg += `</rect>`;

            // Labels inside, only if there's space
            if (hHeight > 8) {
                const fontSize = Math.min(24, Math.floor(hHeight * 0.8));
                svg += `<text x="${xOffset + profileWidth / 2}" y="${hTop + hHeight / 2}" font-family="Arial" font-size="${fontSize}" font-weight="bold" fill="${textColor}" text-anchor="middle" dominant-baseline="middle" pointer-events="none">${escapeSvgText(horizon.name)}</text>`;
            }
        });
    });

    return svg;
}

function renderDepthMode(profiles: SoilProfileCollection, width: number, height: number, theme: any, options: StaticRenderOptions): string {
    const { top, bottom, left: marginLeft, right: marginRight } = resolveMargin(options, DEFAULT_MARGIN);
    const gap = finiteNumber(options.profileGap, 20);
    const maxDepth = profiles.getMaxDepth() || 100;
    const depthScale = (height - top - bottom) / maxDepth;
    const tooltipMode = options.tooltips?.mode ?? 'native';

    const leaders = options.horizonLabelLeaders === true;
    // Sized from the longest name in the collection: an upper bound, since which names need leaders depends on profileWidth.
    const leaderColumnWidth = leaders
        ? Math.max(MIN_LEADER_COLUMN_WIDTH, ...profiles.profiles.flatMap(p => p.horizons.map(h => estimateLabelWidth(String(h.name ?? '')) + 12)))
        : 0;
    let profileSpacing = gap + leaderColumnWidth;
    if (options.annotations?.enabled && options.annotations?.position === 'right') {
        profileSpacing += (options.annotations?.width || 60);
    }

    // Each profile reserves profileSpacing after it, except the gap after the last one.
    const profileCount = Math.max(1, profiles.profiles.length);
    const profileWidth = Math.max(20, (width - marginLeft - marginRight + gap) / profileCount - profileSpacing);
    const showTitle = shouldRenderTitle(tooltipMode);

    let svg = '';

    // Draw depth scale
    svg += drawDepthScale(marginLeft, maxDepth, depthScale, width, height, theme, top, marginRight, bottom);

    profiles.profiles.forEach((profile, i) => {
        const xOffset = marginLeft + (i * (profileWidth + profileSpacing));

        // Profile ID text
        svg += `<text x="${xOffset + profileWidth / 2}" y="${top - 10}" font-family="Arial" font-size="12" font-weight="bold" text-anchor="middle" fill="${theme.textColor}">${escapeSvgText(profile.id)}</text>`;

        const leaderLabels: Array<{ name: string; y: number }> = [];

        profile.horizons.forEach((horizon, hIdx) => {
            const hTop = top + (horizon.top * depthScale);
            const hHeight = (horizon.bottom - horizon.top) * depthScale;
            const horizonId = generateHorizonId(profile.id, horizon.name, hIdx);

            const color = horizonColorForMode(horizon, 'depth');

            const textColor = getTextColorForBackground(color);
            const horizonData = escapeSvgAttribute(serializeHorizonData(horizon));
            const profileIdAttr = escapeSvgAttribute(getSafeProfileId(profile.id));

            svg += `<rect x="${xOffset}" y="${hTop}" width="${profileWidth}" height="${hHeight}" fill="${escapeSvgAttribute(color)}" stroke="#333" stroke-width="1" data-profile-id="${profileIdAttr}" data-horizon-id="${horizonId}" data-horizon-properties="${horizonData}">`;
            if (showTitle) {
              svg += `<title>${escapeSvgText(`${horizon.name} (${horizon.top}-${horizon.bottom}cm)`)}</title>`;
            }
            svg += `</rect>`;

            const name = String(horizon.name ?? '');
            const fits = hHeight >= MIN_INSIDE_LABEL_HEIGHT && estimateLabelWidth(name) <= profileWidth - 10;
            if (fits || (!leaders && hHeight >= MIN_INSIDE_LABEL_HEIGHT)) {
                svg += `<text x="${xOffset + 5}" y="${hTop + hHeight / 2}" font-family="Arial" font-size="${LABEL_FONT_SIZE}" font-weight="bold" fill="${textColor}" dominant-baseline="middle">${escapeSvgText(name)}</text>`;
            } else if (leaders && name) {
                leaderLabels.push({ name, y: hTop + hHeight / 2 });
            }
        });

        const stackedY = stackLabels(leaderLabels.map(l => l.y), LABEL_FONT_SIZE + 1, height - bottom);
        leaderLabels.forEach((l, j) => {
            const edge = xOffset + profileWidth;
            svg += `<line class="horizon-leader" x1="${edge}" y1="${l.y}" x2="${edge + 8}" y2="${stackedY[j]}" stroke="${theme.dimColor}" stroke-width="0.5" />`;
            svg += `<text x="${edge + 10}" y="${stackedY[j]}" font-family="Arial" font-size="${LABEL_FONT_SIZE}" fill="${theme.textColor}" dominant-baseline="middle">${escapeSvgText(l.name)}</text>`;
        });

        // Add annotations
        if (options.annotations?.enabled) {
            svg += renderAnnotationsSVG(profile, xOffset, profileWidth, top, depthScale, options.annotations, theme, leaderColumnWidth);
        }
    });

    return svg;
}

function renderTextureMode(profiles: SoilProfileCollection, width: number, height: number, theme: any, options: StaticRenderOptions): string {
    const { top: padding, bottom, left: marginLeft, right: marginRight } = resolveMargin(options, DEFAULT_MARGIN);
    const maxDepth = profiles.getMaxDepth() || 100;
    const depthScale = (height - padding - bottom) / maxDepth;
    const showTitle = shouldRenderTitle(options.tooltips?.mode ?? 'native');

    // For simplicity in static multi-profile texture mode, we'll just stack them or show the first one if too many
    // In soillite it was mostly single-profile.
    const profile = profiles.profiles[0];
    const usableWidth = width - marginLeft - marginRight;

    let svg = '';
    svg += drawDepthScale(marginLeft, maxDepth, depthScale, width, height, theme, padding, marginRight, bottom);

    // Title
    svg += `<text x="${width / 2}" y="${padding / 2}" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="${theme.textColor}">${escapeSvgText(profile.id)} - Texture</text>`;

    // Define texture axes
    const clayAxis = { label: 'Clay %', color: '#d4a574', x: marginLeft + usableWidth * 0.2 };
    const sandAxis = { label: 'Sand %', color: '#c2b280', x: marginLeft + usableWidth * 0.5 };
    const siltAxis = { label: 'Silt %', color: '#a89968', x: marginLeft + usableWidth * 0.8 };

    [clayAxis, sandAxis, siltAxis].forEach(axis => {
        svg += `<text x="${axis.x}" y="${padding - 10}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="600" fill="${theme.textColor}">${escapeSvgText(axis.label)}</text>`;
    });

    profile.horizons.forEach((hz, hIdx) => {
        const depth = (hz.top + hz.bottom) / 2;
        const y = padding + depth * depthScale;
        const horizonId = generateHorizonId(profile.id, hz.name, hIdx);
        const horizonData = escapeSvgAttribute(serializeHorizonData(hz));
        const profileIdAttr = escapeSvgAttribute(getSafeProfileId(profile.id));

        const clay = hz.clay ?? 0;
        const sand = hz.sand ?? 0;
        const silt = hz.silt ?? Math.max(0, 100 - clay - sand);

        const xClay = clayAxis.x + (clay / 100) * 40 - 20;
        const xSand = sandAxis.x + (sand / 100) * 40 - 20;
        const xSilt = siltAxis.x + (silt / 100) * 40 - 20;

        [
            { x: xClay, color: clayAxis.color, val: clay },
            { x: xSand, color: sandAxis.color, val: sand },
            { x: xSilt, color: siltAxis.color, val: silt }
        ].forEach(point => {
            svg += `<circle cx="${point.x}" cy="${y}" r="4" fill="${point.color}" stroke="#333" stroke-width="0.5" data-profile-id="${profileIdAttr}" data-horizon-id="${horizonId}" data-horizon-properties="${horizonData}">`;
            if (showTitle) {
              svg += `<title>${point.val.toFixed(1)}%</title>`;
            }
            svg += `</circle>`;
        });
    });

    return svg;
}

function renderPropertyMode(profiles: SoilProfileCollection, width: number, height: number, theme: any, options: StaticRenderOptions): string {
    const { top: padding, bottom, left: marginLeft, right: marginRight } = resolveMargin(options, DEFAULT_MARGIN);
    const maxDepth = profiles.getMaxDepth() || 100;
    const depthScale = (height - padding - bottom) / maxDepth;
    const profile = profiles.profiles[0];
    const showTitle = shouldRenderTitle(options.tooltips?.mode ?? 'native');

    let svg = '';
    svg += drawDepthScale(marginLeft, maxDepth, depthScale, width, height, theme, padding, marginRight, bottom);

    // Title
    svg += `<text x="${width / 2}" y="${padding / 2}" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle" fill="${theme.textColor}">${escapeSvgText(profile.id)} - pH Profile</text>`;

    const phMin = 4;
    const phRange = 4; // 4-8
    const barMaxWidth = 100;

    profile.horizons.forEach((hz, hIdx) => {
        const y1 = padding + hz.top * depthScale;
        const y2 = padding + hz.bottom * depthScale;
        const horizonId = generateHorizonId(profile.id, hz.name, hIdx);
        const horizonData = escapeSvgAttribute(serializeHorizonData(hz));
        const profileIdAttr = escapeSvgAttribute(getSafeProfileId(profile.id));

        if (hz.ph !== undefined) {
            const pH = hz.ph;
            const offset = ((clampPh(pH) - phMin) / phRange) * barMaxWidth;
            const color = getPhColor(pH);
            const textColor = theme.textColor;

            svg += `<rect x="${marginLeft + 20}" y="${y1}" width="${offset}" height="${y2 - y1}" fill="${color}" opacity="0.7" stroke="${theme.textColor}" stroke-width="1" data-profile-id="${profileIdAttr}" data-horizon-id="${horizonId}" data-horizon-properties="${horizonData}">`;
            if (showTitle) {
              svg += `<title>pH: ${pH}</title>`;
            }
            svg += `</rect>`;

            svg += `<text x="${marginLeft + 20 + offset + 5}" y="${(y1 + y2) / 2 + 4}" font-family="Arial" font-size="10" font-weight="bold" fill="${textColor}">${pH.toFixed(1)}</text>`;
        }
    });

    // pH Scale at bottom
    const axisY = height - bottom / 2;
    for (let ph = phMin; ph <= phMin + phRange; ph++) {
        const x = marginLeft + 20 + ((ph - phMin) / phRange) * barMaxWidth;
        svg += `<line x1="${x}" y1="${axisY - 3}" x2="${x}" y2="${axisY + 3}" stroke="${theme.textColor}" stroke-width="1" />`;
        svg += `<text x="${x}" y="${axisY + 12}" text-anchor="middle" font-family="Arial" font-size="10" fill="${theme.textColor}">${ph}</text>`;
    }
    svg += `<text x="${marginLeft + 20 + barMaxWidth / 2}" y="${axisY + 25}" text-anchor="middle" font-family="Arial" font-size="11" font-weight="bold" fill="${theme.textColor}">Soil pH</text>`;

    return svg;
}

function drawDepthScale(marginLeft: number, maxDepth: number, depthScale: number, width: number, height: number, theme: any, marginTop = 40, marginRight = 20, marginBottom = 40): string {
    let svg = '';

    for (let d = 0; d <= maxDepth; d += 20) {
        const y = marginTop + d * depthScale;
        
        // Grid line
        svg += `<line x1="${marginLeft}" y1="${y}" x2="${width - marginRight}" y2="${y}" stroke="${theme.gridColor}" stroke-width="0.5" opacity="0.3" />`;
        
        // Tick
        svg += `<line x1="${marginLeft - 5}" y1="${y}" x2="${marginLeft}" y2="${y}" stroke="${theme.textColor}" stroke-width="1" />`;
        
        // Label
        svg += `<text x="${marginLeft - 8}" y="${y + 4}" text-anchor="end" font-family="Arial" font-size="10" fill="${theme.textColor}">${d}</text>`;
    }

    // Y-axis label, centred on the profile area, 45 px left of the axis but kept inside the viewport
    const titleX = Math.max(12, marginLeft - 45);
    const titleY = (marginTop + height - marginBottom) / 2;
    svg += `<text x="${titleX}" y="${titleY}" transform="rotate(-90 ${titleX} ${titleY})" text-anchor="middle" font-family="Arial" font-size="12" font-weight="bold" fill="${theme.textColor}">Depth (cm)</text>`;

    return svg;
}

export function renderStaticToDataURL(profiles: SoilProfileCollection, options: StaticRenderOptions): string {
    const svg = renderStaticSVG(profiles, options);
    return svgToDataURL(svg);
}

export function renderStaticToDOM(container: HTMLElement, profiles: SoilProfileCollection, options: StaticRenderOptions): void {
    const svg = renderStaticSVG(profiles, options);
    container.innerHTML = svg;

    if (hasHorizonEventHandlers(options)) {
        attachHorizonEventListeners(container, options);
    }
}

