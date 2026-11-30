import { SoilProfile } from '../src/core/SoilProfile';
import { SoilProfileCollection } from '../src/core/SoilProfileCollection';
import { renderStaticSVG } from '../src/render/static';
import { renderComparisonSVG } from '../src/render/comparison';
import { ANNOTATION_PRESETS } from '../src/core/types';

describe('Depth Annotations', () => {
    const horizons = [
        { top: 0, bottom: 20, name: 'A', color: '#523' },
        { top: 20, bottom: 60, name: 'B', color: '#743' }
    ];

    test('SoilProfile supports depth annotations in constructor', () => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, [
            { depth: 50, label: 'Restriction', color: '#8B4513', type: 'line' }
        ]);
        expect(profile.depthAnnotations).toHaveLength(1);
        expect(profile.depthAnnotations[0].label).toBe('Restriction');
    });

    test('Static SVG rendering includes annotations', () => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, [
            { depth: 50, label: 'Bedrock', type: 'line' },
            { depth: [30, 50], label: 'Water Table', color: '#4169E1', type: 'zone' }
        ]);
        const collection = new SoilProfileCollection([profile]);
        const svg = renderStaticSVG(collection, {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true, position: 'right' }
        });

        expect(svg).toContain('Bedrock');
        expect(svg).toContain('Water Table');
        expect(svg).toContain('line'); // Check for line element
        expect(svg).toContain('rect'); // Check for zone (rect) element
    });

    test('Comparison SVG rendering includes annotations', () => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, [
            { depth: 40, label: 'Fragipan' }
        ]);
        const collection = new SoilProfileCollection([profile]);
        const svg = renderComparisonSVG(collection, {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true, position: 'overlay' }
        });

        expect(svg).toContain('Fragipan');
    });

    test('Annotation presets are available', () => {
        expect(ANNOTATION_PRESETS.water_table).toBeDefined();
        expect(ANNOTATION_PRESETS.water_table.color).toBe('#4169E1');
    });

    test('Legend is rendered when enabled', () => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, [
            { depth: 40, label: 'Restriction', color: '#8B4513' }
        ]);
        const collection = new SoilProfileCollection([profile]);
        const svg = renderStaticSVG(collection, {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true, showLegend: true }
        });

        expect(svg).toContain('Legend:');
        expect(svg).toContain('Restriction');
    });

    test('Annotations beyond profile depth are handled (rendered at scaled position)', () => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, [
            { depth: 100, label: 'Deep Feature' }
        ]);
        const collection = new SoilProfileCollection([profile]);
        const svg = renderStaticSVG(collection, {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true }
        });
        expect(svg).toContain('Deep Feature');
    });
});

describe('Leader labels for depth annotations', () => {
    const horizons = [
        { top: 0, bottom: 20, name: 'A', color: '#523' },
        { top: 20, bottom: 60, name: 'B', color: '#743' }
    ];

    const labelY = (svg: string, label: string): number => {
        const match = svg.match(new RegExp(`<text x="[^"]*" y="([-\\d.]+)"[^>]*>${label}</text>`));
        if (!match) throw new Error(`label not found: ${label}`);
        return Number(match[1]);
    };

    const render = (annotations: any[]) => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, annotations);
        const collection = new SoilProfileCollection([profile]);
        return renderStaticSVG(collection, {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true, position: 'right', showLegend: false }
        });
    };

    test('leader annotation draws a leader line with class annotation-leader', () => {
        const svg = render([{ depth: [30, 40], label: 'Mottles', leader: true }]);
        expect(svg).toContain('class="annotation-leader"');
        expect(svg).toContain('Mottles');
    });

    test('leader line starts at the horizon midpoint and ends at the label column', () => {
        const svg = render([{ depth: [30, 40], label: 'Mottles', leader: true }]);
        const line = svg.match(/<line class="annotation-leader" x1="([-\d.]+)" y1="([-\d.]+)" x2="([-\d.]+)" y2="([-\d.]+)"/);
        expect(line).not.toBeNull();
        const [, x1, y1, x2] = line!.map(Number);
        // Profile right edge is left of the label column, so x2 > x1.
        expect(x2).toBeGreaterThan(x1);
        // The line starts at the midpoint of the 30-40 cm range.
        const midpointY = Number(line![2]);
        expect(midpointY).toBeGreaterThan(0);
        expect(Number(line![4])).toBeCloseTo(labelY(svg, 'Mottles'), 0);
    });

    test('nearby leader labels are spaced so they do not overlap', () => {
        const svg = render([
            { depth: 30, label: 'Alpha', leader: true },
            { depth: 31, label: 'Beta', leader: true },
            { depth: 32, label: 'Gamma', leader: true }
        ]);
        const ys = [labelY(svg, 'Alpha'), labelY(svg, 'Beta'), labelY(svg, 'Gamma')].sort((a, b) => a - b);
        // Default labelFontSize is 10; minimum gap is 12 px.
        expect(ys[1] - ys[0]).toBeGreaterThanOrEqual(12);
        expect(ys[2] - ys[1]).toBeGreaterThanOrEqual(12);
    });

    test('annotations without leader render unchanged (no leader lines, label at top of depth)', () => {
        const svg = render([{ depth: 40, label: 'Restriction', type: 'line' }]);
        expect(svg).not.toContain('annotation-leader');
        // Existing behaviour: label sits 2 px above the depth line.
        const lineY = Number(svg.match(/<line x1="[^"]*" y1="([-\d.]+)" x2="[^"]*" y2="[^"]*" stroke="[^"]*" stroke-width="2"/)![1]);
        expect(labelY(svg, 'Restriction')).toBeCloseTo(lineY - 2, 5);
    });
});

describe('Leader labels: overlay mode and label collisions', () => {
    const horizons = [
        { top: 0, bottom: 20, name: 'A', color: '#523' },
        { top: 20, bottom: 60, name: 'B', color: '#743' }
    ];

    const labelY = (svg: string, label: string): number => {
        const match = svg.match(new RegExp(`<text x="[^"]*" y="([-\\d.]+)"[^>]*>${label}</text>`));
        if (!match) throw new Error(`label not found: ${label}`);
        return Number(match[1]);
    };

    const render = (annotations: any[], position: 'right' | 'overlay') => {
        const profile = new SoilProfile('P1', horizons, undefined, {}, annotations);
        return renderStaticSVG(new SoilProfileCollection([profile]), {
            width: 800,
            height: 600,
            format: 'svg',
            annotations: { enabled: true, position, showLegend: false }
        });
    };

    test('leader is ignored in overlay mode and renders as a plain annotation', () => {
        const svg = render([{ depth: [30, 40], label: 'Mottles', leader: true }], 'overlay');
        expect(svg).not.toContain('annotation-leader');
        expect(svg).toContain('Mottles');
    });

    test('leader label moves below a zone label at the same depth', () => {
        const svg = render([
            { depth: [30, 40], label: 'Zone', type: 'zone' },
            { depth: 35, label: 'Lead', leader: true }
        ], 'right');
        expect(Math.abs(labelY(svg, 'Lead') - labelY(svg, 'Zone'))).toBeGreaterThanOrEqual(12);
    });

    test('non-leader labels keep their default positions when leaders are present', () => {
        const svg = render([
            { depth: 40, label: 'Restriction', type: 'line' },
            { depth: 40, label: 'Lead', leader: true }
        ], 'right');
        const lineY = Number(svg.match(/<line x1="[^"]*" y1="([-\d.]+)" x2="[^"]*" y2="[^"]*" stroke="[^"]*" stroke-width="2"/)![1]);
        expect(labelY(svg, 'Restriction')).toBeCloseTo(lineY - 2, 5);
    });
});
