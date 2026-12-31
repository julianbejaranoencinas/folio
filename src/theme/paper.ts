import { Platform, TextStyle } from 'react-native';

export interface PaperPalette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  inkSoft: string;
  muted: string;
  rule: string;
  income: string;
  expense: string;
  accent: string;
  warning: string;
  inverseBg: string;
  inverseInk: string;
  heat0: string;
  heat1: string;
  heat2: string;
  heat3: string;
  heat4: string;
}

export const PAPER_LIGHT: PaperPalette = {
  bg: '#F8F5EE',
  surface: '#FAF9F6',
  surfaceAlt: '#F0EBE0',
  ink: '#1F1F1F',
  inkSoft: '#3A3833',
  muted: '#6B665D',
  rule: '#DED7C9',
  income: '#2E5A44',
  expense: '#8C3B32',
  accent: '#3B5368',
  warning: '#8A6228',
  inverseBg: '#1F1F1F',
  inverseInk: '#FAF9F6',
  heat0: '#EFEAE0',
  heat1: '#E5CFC9',
  heat2: '#CFA69E',
  heat3: '#B07065',
  heat4: '#8C3B32',
};

export const PAPER_DARK: PaperPalette = {
  bg: '#181818',
  surface: '#1F1F1E',
  surfaceAlt: '#262624',
  ink: '#EAE6DC',
  inkSoft: '#C9C4BA',
  muted: '#969186',
  rule: '#2F2F2B',
  income: '#6FA88B',
  expense: '#D48076',
  accent: '#82A6C4',
  warning: '#CFA463',
  inverseBg: '#EAE6DC',
  inverseInk: '#181818',
  heat0: '#252523',
  heat1: '#422B29',
  heat2: '#683934',
  heat3: '#9C554C',
  heat4: '#D48076',
};

export const TYPO = {
  serif: Platform.select({ android: 'serif', default: 'Georgia' }),
  sans: Platform.select({ android: 'sans-serif', default: 'System' }),
  mono: Platform.select({ android: 'monospace', default: 'Courier' }),
};

export const monoNum: TextStyle = {
  fontFamily: TYPO.mono,
  fontVariant: ['tabular-nums'],
};

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const RADIUS = {
  sm: 4,
  md: 6,
  lg: 10,
};
