/**
 * Calculates the appropriate text color (black or white) for a given background color
 * based on WCAG luminance formula.
 *
 * Hex and rgb()/rgba() are parsed directly. Named and hsl() colours are resolved by the
 * browser's canvas when a DOM is available.
 *
 * @param color Background color (e.g., "#ffffff", "rgb(255, 255, 0)", "yellow")
 * @returns "#1a1a1a" for light backgrounds, "#ffffff" for dark or unresolvable backgrounds
 */
export function getTextColorForBackground(color: string): string {
  // Hex and rgb() are parsed here only; the canvas is for names and hsl() (some canvases accept invalid rgb()).
  const rgb = parseRgb(color) ?? (/^\s*(#|rgba?\()/i.test(color) ? undefined : parseRgb(resolveWithCanvas(color)));
  if (!rgb) return '#ffffff';

  // WCAG luminance formula
  const luminance = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luminance > 0.5 ? '#1a1a1a' : '#ffffff';
}

const CSS_NUMBER = /^[+-]?(\d+(\.\d+)?|\.\d+)(e[+-]?\d+)?%?$/i;

function parseRgb(color: string | undefined): [number, number, number] | undefined {
  const c = (color ?? '').trim();
  const hex = c.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map(ch => ch + ch).join('') : hex;
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
  }
  const fn = c.match(/^rgba?\(([^)]*)\)$/i)?.[1];
  if (fn) {
    // 3 channels, optionally followed by alpha, each a number or percentage; anything else is unresolved.
    // CSS clamps channels to 0-255.
    const parts = fn.split(/[\s,/]+/).filter(Boolean);
    const values = parts.map(p => parseFloat(p));
    // Legacy comma syntax requires all three colour channels to share a unit.
    const mixedLegacy = fn.includes(',') && new Set(parts.slice(0, 3).map(p => p.endsWith('%'))).size > 1;
    if ((parts.length === 3 || parts.length === 4) && parts.every(p => CSS_NUMBER.test(p)) && !mixedLegacy) {
      return values.slice(0, 3).map((v, i) => Math.min(255, Math.max(0, parts[i].endsWith('%') ? v * 2.55 : v))) as [number, number, number];
    }
  }
  return undefined;
}

// ponytail: named/hsl colours need a DOM canvas; in plain Node they fall back to white text. Add a name table if SSR users hit it.
let colorContext: CanvasRenderingContext2D | null | undefined;
function resolveWithCanvas(color: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  try {
    colorContext ??= document.createElement('canvas').getContext('2d');
  } catch {
    colorContext = null;
  }
  if (!colorContext) return undefined;
  colorContext.fillStyle = '#000000';
  colorContext.fillStyle = color;
  return String(colorContext.fillStyle);
}

/**
 * Detects if the current document is in dark mode.
 * Checks for data-theme="dark" on the html element or prefers-color-scheme.
 * 
 * @returns true if dark mode is detected
 */
export function isDarkMode(): boolean {
  if (typeof document === 'undefined') return false;
  
  const theme = document.documentElement.getAttribute('data-theme');
  if (theme === 'dark') return true;
  
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

/**
 * Shared color palettes for different themes
 */
export const THEMES = {
  light: {
    isDark: false,
    bgColor: '#f5f5f5',
    textColor: '#333333',
    borderColor: '#cccccc',
    gridColor: '#dddddd',
    dimColor: '#aaaaaa'
  },
  dark: {
    isDark: true,
    bgColor: '#1a1c20',
    textColor: '#e8eaf0',
    borderColor: '#333333',
    gridColor: '#333333',
    dimColor: '#666666'
  }
};

/**
 * Resolves the display color for a horizon with proper priority:
 * 1. Texture/properties mode colors (handled by caller)
 * 2. Munsell color if valid
 * 3. Fallback to horizon.color
 *
 * @param munsellColor Calculated Munsell hex color or null
 * @param fallbackColor Default color if Munsell is not available
 * @returns Resolved hex color string
 */
export function resolveHorizonColor(
  munsellColor: string | null,
  fallbackColor: string
): string {
  if (munsellColor !== null) {
    return munsellColor;
  }
  return fallbackColor;
}
