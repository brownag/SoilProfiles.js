import { getTextColorForBackground } from '../src/core/colors';

const DARK = '#1a1a1a';
const LIGHT = '#ffffff';

describe('getTextColorForBackground', () => {
    it.each([
        ['#ffff00', DARK], ['#ff0', DARK], ['#000000', LIGHT], ['#ffff0080', DARK],
        ['rgb(255, 255, 0)', DARK], ['rgba(255,255,0,0.5)', DARK], ['rgb(0 0 0)', LIGHT], ['rgb(100%, 100%, 0%)', DARK]
    ])('parses %s without a DOM', (color, expected) => {
        expect(getTextColorForBackground(color)).toBe(expected);
    });

    it.each([['yellow', DARK], ['navy', LIGHT], ['hsl(60, 100%, 50%)', DARK]])('resolves %s through the DOM', (color, expected) => {
        expect(getTextColorForBackground(color)).toBe(expected);
    });
});
