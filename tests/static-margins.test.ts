import { SoilProfile } from '../src/core/SoilProfile';
import { SoilProfileCollection } from '../src/core/SoilProfileCollection';
import { renderStaticSVG } from '../src/render/static';

const hz = [
    { top: 0, bottom: 50, name: 'A', color: '#555555', clay: 20, sand: 40, ph: 6 },
    { top: 50, bottom: 100, name: 'B', color: '#777777', clay: 30, sand: 30, ph: 7 }
];
const one = () => new SoilProfileCollection([new SoilProfile('P', hz.map(h => ({ ...h })))]);
const two = () => new SoilProfileCollection([new SoilProfile('P1', hz.map(h => ({ ...h }))), new SoilProfile('P2', hz.map(h => ({ ...h })))]);
const margin = { top: 50, right: 10, bottom: 30, left: 80 };
const firstGridLine = (svg: string) => svg.match(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="[\d.]+" stroke="[^"]*" stroke-width="0.5"/)!.slice(1).map(Number);
const horizonRects = (svg: string) =>
    [...svg.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"[^>]*data-horizon-id/g)].map(m => m.slice(1).map(Number));

describe('renderStaticSVG margin and profileGap', () => {
    it.each(['depth', 'texture', 'properties'] as const)('%s mode: grid and depth axis follow the margins', mode => {
        const svg = renderStaticSVG(one(), { width: 300, height: 400, format: 'svg', mode, margin });
        expect(firstGridLine(svg)).toEqual([80, 50, 290]);
        // 100 cm sits at the bottom of the plot area
        expect(svg).toMatch(new RegExp(`<line x1="75" y1="${400 - 30}" x2="80"`));
    });

    it('depth mode: profileGap sets the space between profiles', () => {
        const svg = renderStaticSVG(two(), { width: 400, height: 400, format: 'svg', margin, profileGap: 30 });
        const [a, b] = [horizonRects(svg)[0], horizonRects(svg)[2]];
        expect(a[0]).toBe(80);
        expect(b[0] - (a[0] + a[2])).toBeCloseTo(30, 5);
        expect(b[0] + b[2]).toBeCloseTo(400 - 10, 5);
    });

    it('thumbnail mode: margins and profileGap apply; defaults unchanged', () => {
        const def = horizonRects(renderStaticSVG(two(), { width: 210, height: 110, format: 'svg', mode: 'thumbnail' }));
        expect(def[0]).toEqual([5, 5, 100, 50]);
        expect(def[2][0]).toBe(105);

        const svg = renderStaticSVG(two(), { width: 210, height: 110, format: 'svg', mode: 'thumbnail', margin: { top: 0, right: 0, bottom: 10, left: 0 }, profileGap: 10 });
        const [a, b] = [horizonRects(svg)[0], horizonRects(svg)[2]];
        expect(a).toEqual([0, 0, 100, 50]);
        expect(b[0]).toBe(110);
    });

    it('thumbnail mode: an oversized profileGap shrinks to fit', () => {
        const rects = horizonRects(renderStaticSVG(two(), { width: 210, height: 110, format: 'svg', mode: 'thumbnail', profileGap: 220 }));
        expect(rects[0][2]).toBeGreaterThanOrEqual(0);
        expect(rects[2][0] + rects[2][2]).toBeLessThanOrEqual(210 - 5);
    });

    it('depth axis title stays inside the viewport for a small left margin', () => {
        const svg = renderStaticSVG(one(), { width: 300, height: 400, format: 'svg', margin: { left: 40 } });
        expect(Number(svg.match(/<text x="([\d.-]+)"[^>]*>Depth \(cm\)/)![1])).toBeGreaterThan(0);
    });

    it('properties mode: pH axis sits in the bottom margin', () => {
        const svg = renderStaticSVG(one(), { width: 300, height: 400, format: 'svg', mode: 'properties', margin: { bottom: 60 } });
        expect(svg).toMatch(new RegExp(`<line x1="[\\d.]+" y1="${400 - 30 - 3}" x2="[\\d.]+" y2="${400 - 30 + 3}"`));
    });
});
