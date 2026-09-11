// ─────────────────────────────────────────────────────────────────────────────
//  Confettis & Cake — Thèmes couleur utilisateur
// ─────────────────────────────────────────────────────────────────────────────

export interface AppTheme {
  id: string;
  name: string;
  emoji: string;
  gradient: [string, string, string];   // hero + welcome
  primary: string;                       // boutons, badges, onglet actif
  primaryContainer: string;             // fonds clairs
}

export const APP_THEMES: AppTheme[] = [
  {
    id: 'rose',
    name: 'Rose',
    emoji: '🌸',
    gradient: ['#FF6B9D', '#E91E63', '#C2185B'],
    primary: '#E91E63',
    primaryContainer: '#FFD6E8',
  },
  {
    id: 'corail',
    name: 'Corail',
    emoji: '🧡',
    gradient: ['#FF6B6B', '#FF5722', '#E64A19'],
    primary: '#FF5722',
    primaryContainer: '#FFE0CC',
  },
  {
    id: 'soleil',
    name: 'Soleil',
    emoji: '🌅',
    gradient: ['#FFB300', '#F57C00', '#E65100'],
    primary: '#F57C00',
    primaryContainer: '#FFF3E0',
  },
  {
    id: 'ocean',
    name: 'Océan',
    emoji: '🔵',
    gradient: ['#1E88E5', '#1565C0', '#0D47A1'],
    primary: '#1E88E5',
    primaryContainer: '#BBDEFB',
  },
  {
    id: 'nature',
    name: 'Nature',
    emoji: '🌿',
    gradient: ['#43A047', '#2E7D32', '#1B5E20'],
    primary: '#43A047',
    primaryContainer: '#C8E6C9',
  },
  {
    id: 'prune',
    name: 'Prune',
    emoji: '🍇',
    gradient: ['#8E24AA', '#6A1B9A', '#4A148C'],
    primary: '#8E24AA',
    primaryContainer: '#E1BEE7',
  },
  {
    id: 'or',
    name: 'Or',
    emoji: '💛',
    gradient: ['#FFD740', '#FFC107', '#F9A825'],
    primary: '#F9A825',
    primaryContainer: '#FFF8E1',
  },
  {
    id: 'gris',
    name: 'Gris',
    emoji: '🩶',
    gradient: ['#78909C', '#607D8B', '#455A64'],
    primary: '#607D8B',
    primaryContainer: '#CFD8DC',
  },
  {
    id: 'noir',
    name: 'Noir',
    emoji: '🖤',
    gradient: ['#424242', '#212121', '#111111'],
    primary: '#212121',
    primaryContainer: '#E0E0E0',
  },
];

export const DEFAULT_THEME_ID = 'prune';

export function getThemeById(id: string): AppTheme {
  return APP_THEMES.find((t) => t.id === id) ?? APP_THEMES[0];
}

export const CUSTOM_THEME_ID = 'custom';

// h: 0-360, s/v: 0-1
export function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60)       { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else              { r = c; g = 0; b = x; }
  const toHex = (n: number) => Math.round((n + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function hexToHsv(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16) / 255;
  const g = parseInt(h.substring(2, 4), 16) / 255;
  const b = parseInt(h.substring(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  const v = max;
  const s = max === 0 ? 0 : d / max;
  let hue = 0;
  if (d !== 0) {
    if (max === r) hue = ((g - b) / d) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return [hue, s, v];
}

// Couleur unique appliquée telle quelle partout (pas de dérivation, comme l'autre appli) :
// primary, primaryContainer et les 3 tons du dégradé sont tous la même teinte plate.
export function themeFromHSV(h: number, s: number, v: number): AppTheme {
  const hex = hsvToHex(h, s, v);
  return {
    id: CUSTOM_THEME_ID,
    name: 'Personnalisé',
    emoji: '🎨',
    gradient: [hex, hex, hex],
    primary: hex,
    primaryContainer: hex,
  };
}
