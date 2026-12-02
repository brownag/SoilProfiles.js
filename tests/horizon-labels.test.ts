import { SoilProfile } from '../src/core/SoilProfile';
import { SoilProfileCollection } from '../src/core/SoilProfileCollection';
import { renderStaticSVG } from '../src/render/static';

// height 620, padding 40, max depth 100 -> 5.4 px/cm. O = 10.8 px (thin), A = 16.2 px.
const horizons = [
    { top: 0, bottom: 2, name: 'O', color: '#332211' },
    { top: 2, bottom: 5, name: 'A', color: '#443322' },
    { top: 5, bottom: 100, name: '2Btkqmb1', color: '#aa7744' }
];

function textFor(svg: string, label: string): Record<string, string> | undefined {
    const m = svg.match(new RegExp(`<text([^>]*)>${label}</text>`));
    if (!m) return undefined;
    return Object.fromEntries([...m[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(a => [a[1], a[2]]));
}

describe('depth-mode horizon labels', () => {
    const col = (annotations: any[] = []) =>
        new SoilProfileCollection([new SoilProfile('P', horizons, undefined, {}, annotations)]);

    it('centres inside labels vertically and labels horizons down to 12 px', () => {
        const svg = renderStaticSVG(col(), { width: 400, height: 620, format: 'svg' });
        const a = textFor(svg, 'A')!;
        expect(a['dominant-baseline']).toBe('middle');
        expect(Number(a.y)).toBeCloseTo(40 + 3.5 * 5.4, 5);
        expect(textFor(svg, 'O')).toBeUndefined();
        expect(svg).not.toContain('horizon-leader');
    });

    it('routes thin horizons and wide names to leader labels when opted in', () => {
        const svg = renderStaticSVG(col(), { width: 140, height: 620, format: 'svg', horizonLabelLeaders: true });
        expect(svg.match(/class="horizon-leader"/g)).toHaveLength(2);
        const edge = 60 + 20; // left margin + profileWidth (clamped to 20)
        expect(Number(textFor(svg, 'O')!.x)).toBeGreaterThan(edge);
        expect(Number(textFor(svg, '2Btkqmb1')!.x)).toBeGreaterThan(edge);
        expect(Number(textFor(svg, 'A')!.x)).toBeLessThan(edge);
        const oy = Number(textFor(svg, 'O')!.y);
        const ay = Number(textFor(svg, '2Btkqmb1')!.y);
        expect(Math.abs(ay - oy)).toBeGreaterThanOrEqual(11);
    });

    it('moves right-hand annotations past the leader column', () => {
        const opts = { width: 800, height: 620, format: 'svg' as const, annotations: { enabled: true, position: 'right' as const, showLegend: false } };
        const ann = [{ depth: [20, 40] as [number, number], label: 'Zone' }];
        const zoneX = (svg: string) => Number(svg.match(/<rect x="([\d.]+)"[^>]*opacity="0.3"/)![1]);
        const profileRight = (svg: string) => {
            const r = svg.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"[^>]*data-horizon-id/)!;
            return Number(r[1]) + Number(r[2]);
        };
        const plain = renderStaticSVG(col(ann), opts);
        const lead = renderStaticSVG(col(ann), { ...opts, horizonLabelLeaders: true });
        expect(zoneX(plain) - profileRight(plain)).toBeCloseTo(5, 5);
        expect(zoneX(lead) - profileRight(lead)).toBeCloseTo(5 + 8 * 6.5 + 12, 5); // column sized from "2Btkqmb1"
    });

    it('keeps stacked leader labels inside the profile height', () => {
        const hz = [{ top: 0, bottom: 90, name: 'A', color: '#888888' }];
        for (let i = 0; i < 10; i++) hz.push({ top: 90 + i, bottom: 91 + i, name: `L${i}`, color: '#888888' });
        const svg = renderStaticSVG(new SoilProfileCollection([new SoilProfile('P', hz)]), { width: 400, height: 200, format: 'svg', horizonLabelLeaders: true });
        const ys = [...svg.matchAll(/<text x="[\d.]+" y="([\d.]+)"[^>]*>L\d<\/text>/g)].map(m => Number(m[1]));
        expect(ys).toHaveLength(10);
        expect(Math.max(...ys)).toBeLessThanOrEqual(200 - 40);
        ys.slice(1).forEach((y, i) => expect(y - ys[i]).toBeGreaterThanOrEqual(11 - 1e-9));
    });

    it('sizes the leader column from the longest horizon name', () => {
        const long = 'ABCDEFGHIJKL'; // 12 chars -> estimated 78 px -> 90 px column
        const hz = [{ top: 0, bottom: 1, name: long, color: '#888888' }, { top: 1, bottom: 100, name: 'B', color: '#888888' }];
        const ann = [{ depth: [20, 40] as [number, number], label: 'Zone' }];
        const svg = renderStaticSVG(new SoilProfileCollection([new SoilProfile('P', hz, undefined, {}, ann)]), {
            width: 400, height: 620, format: 'svg', horizonLabelLeaders: true,
            annotations: { enabled: true, position: 'right', showLegend: false }
        });
        const r = svg.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"[^>]*data-horizon-id/)!;
        const edge = Number(r[1]) + Number(r[2]);
        const zoneX = Number(svg.match(/<rect x="([\d.]+)"[^>]*opacity="0.3"/)![1]);
        expect(zoneX - edge).toBeCloseTo(5 + 90, 5);
        expect(Number(textFor(svg, long)!.x) + 78).toBeLessThanOrEqual(zoneX);
    });

    it('leaves room for the depth axis title on the left and no gap after the last profile', () => {
        const svg = renderStaticSVG(col(), { width: 250, height: 380, format: 'svg' });
        const r = svg.match(/<rect x="([\d.]+)" y="[\d.]+" width="([\d.]+)"[^>]*data-horizon-id/)!;
        const left = Number(r[1]);
        expect(left).toBe(60);
        expect(left + Number(r[2])).toBeCloseTo(250 - 20, 5);
        // 3-digit tick labels ("100", right-aligned at left - 8, ~6 px per glyph) clear the rotated title at x = 15 (12 px font)
        const tick = svg.match(/<text x="([\d.]+)"[^>]*text-anchor="end"[^>]*>100<\/text>/)!;
        expect(Number(tick[1]) - 3 * 6).toBeGreaterThan(15 + 6);
    });

    it('accepts custom margins for the profile area, grid and axis title', () => {
        const svg = renderStaticSVG(col(), { width: 300, height: 400, format: 'svg', margin: { left: 80, right: 10, top: 50, bottom: 30 } });
        const r = svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"[^>]*data-horizon-id/)!;
        expect(Number(r[1])).toBe(80);
        expect(Number(r[2])).toBe(50);
        expect(Number(r[1]) + Number(r[3])).toBeCloseTo(300 - 10, 5);
        const last = [...svg.matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"[^>]*data-horizon-id/g)].pop()!;
        expect(Number(last[1]) + Number(last[2])).toBeCloseTo(400 - 30, 5);
        expect(svg).toMatch(/<line x1="80" y1="50" x2="290" y2="50"/);
        const title = svg.match(/<text x="([\d.]+)" y="([\d.]+)" transform="rotate\(-90[^>]*>Depth \(cm\)</)!;
        expect(Number(title[1])).toBe(80 - 45);
        expect(Number(title[2])).toBe((50 + 400 - 30) / 2);
    });
});
