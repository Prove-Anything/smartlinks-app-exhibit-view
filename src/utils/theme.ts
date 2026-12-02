// =============================================================================
// SMARTLINKS THEME UTILITIES
// =============================================================================
// Core utilities for dynamic theming in SmartLinks iframe apps.
// Supports URL parameter and postMessage-based theme configuration.

export interface SmartLinksTheme {
  /** Mode: 'd' (dark) or 'l' (light) */
  m?: 'd' | 'l';
  /** Background color (HSL values) */
  bg?: string;
  /** Foreground/text color */
  fg?: string;
  /** Primary brand color */
  p?: string;
  /** Text on primary */
  pf?: string;
  /** Secondary color */
  s?: string;
  /** Text on secondary */
  sf?: string;
  /** Accent color */
  a?: string;
  /** Text on accent */
  af?: string;
  /** Muted backgrounds */
  mt?: string;
  /** Muted text */
  mf?: string;
  /** Border color */
  bd?: string;
  /** Input border color */
  inp?: string;
  /** Focus ring color */
  ring?: string;
  /** Border radius */
  r?: string;
  /** Font family name */
  fn?: string;
  /** Font URL (CSS or woff2) */
  fu?: string;
}

/** Mapping from theme keys to CSS variables */
const THEME_CSS_MAP: Record<string, string> = {
  bg: '--background',
  fg: '--foreground',
  p: '--primary',
  pf: '--primary-foreground',
  s: '--secondary',
  sf: '--secondary-foreground',
  a: '--accent',
  af: '--accent-foreground',
  mt: '--muted',
  mf: '--muted-foreground',
  bd: '--border',
  inp: '--input',
  ring: '--ring',
  r: '--radius',
};

/**
 * Convert hex color to HSL values string
 */
function hexToHsl(hex: string): string {
  // Remove # if present
  hex = hex.replace(/^#/, '');
  
  // Parse hex values
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      case b:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Normalize color value to HSL format
 */
function normalizeColor(value: string): string {
  if (!value) return value;
  
  // Already HSL values (e.g., "217 91% 60%")
  if (/^\d+\s+\d+%\s+\d+%$/.test(value.trim())) {
    return value.trim();
  }
  
  // Hex color
  if (value.startsWith('#')) {
    return hexToHsl(value);
  }
  
  // HSL function format - extract values
  const hslMatch = value.match(/hsl\(\s*(\d+)\s*,?\s*(\d+)%\s*,?\s*(\d+)%\s*\)/i);
  if (hslMatch) {
    return `${hslMatch[1]} ${hslMatch[2]}% ${hslMatch[3]}%`;
  }
  
  return value;
}

/**
 * Detect font format from URL
 */
function getFontFormat(url: string): string {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('.woff2')) return 'woff2';
  if (lowerUrl.includes('.woff')) return 'woff';
  if (lowerUrl.includes('.ttf')) return 'truetype';
  if (lowerUrl.includes('.otf')) return 'opentype';
  return 'opentype'; // default for unknown
}

/**
 * Load a custom font from URL
 */
function loadFont(fontName: string, fontUrl: string): void {
  // Remove existing custom font element if present
  const existingElement = document.getElementById('smartlinks-custom-font');
  if (existingElement) {
    existingElement.remove();
  }

  // Check if it's a CSS URL (Google Fonts) or direct font file
  if (fontUrl.includes('.css') || fontUrl.includes('fonts.googleapis.com')) {
    // Google Fonts or CSS URL - inject as stylesheet link
    const link = document.createElement('link');
    link.id = 'smartlinks-custom-font';
    link.rel = 'stylesheet';
    link.href = fontUrl;
    document.head.appendChild(link);
  } else {
    // Direct font file (.otf, .ttf, .woff, .woff2) - inject @font-face
    const format = getFontFormat(fontUrl);
    const style = document.createElement('style');
    style.id = 'smartlinks-custom-font';
    style.textContent = `@font-face { font-family: '${fontName}'; src: url('${fontUrl}') format('${format}'); font-weight: 100 900; font-display: swap; }`;
    document.head.appendChild(style);
  }
}

/**
 * Apply theme to document root
 */
export function applyTheme(theme: SmartLinksTheme): void {
  const root = document.documentElement;

  // Handle dark/light mode
  if (theme.m === 'd') {
    root.classList.add('dark');
  } else if (theme.m === 'l') {
    root.classList.remove('dark');
  }

  // Apply CSS variables
  for (const [key, cssVar] of Object.entries(THEME_CSS_MAP)) {
    const value = theme[key as keyof SmartLinksTheme];
    if (value && typeof value === 'string') {
      // Normalize color values (except radius)
      const normalizedValue = key === 'r' ? value : normalizeColor(value);
      root.style.setProperty(cssVar, normalizedValue);
    }
  }

  // Handle font
  if (theme.fn) {
    const fontFamily = `'${theme.fn}', system-ui, -apple-system, sans-serif`;
    root.style.setProperty('--font-family', fontFamily);
    
    if (theme.fu) {
      loadFont(theme.fn, theme.fu);
    }
  }

  
}

/**
 * Parse theme from base64-encoded string
 */
export function decodeTheme(encoded: string): SmartLinksTheme | null {
  try {
    const json = atob(encoded);
    return JSON.parse(json) as SmartLinksTheme;
  } catch (error) {
    console.warn('Failed to decode theme:', error);
    return null;
  }
}

/**
 * Encode theme to base64 string for URL parameter
 */
export function encodeTheme(theme: SmartLinksTheme): string {
  return btoa(JSON.stringify(theme));
}

/**
 * Get theme parameter from URL (search or hash)
 */
export function getThemeFromUrl(): SmartLinksTheme | null {
  // Check search params
  const searchParams = new URLSearchParams(window.location.search);
  let themeParam = searchParams.get('theme');
  
  // Check hash params if not in search
  if (!themeParam && window.location.hash) {
    const hashIndex = window.location.hash.indexOf('?');
    if (hashIndex !== -1) {
      const hashParams = new URLSearchParams(window.location.hash.substring(hashIndex));
      themeParam = hashParams.get('theme');
    }
  }
  
  if (themeParam) {
    return decodeTheme(themeParam);
  }
  
  return null;
}

/**
 * Send theme acknowledgment to parent frame
 */
export function sendThemeAck(success: boolean, error?: string): void {
  if (window.parent !== window) {
    window.parent.postMessage({
      type: 'smartlinks-theme-applied',
      success,
      error,
    }, '*');
  }
}
