import { Platform, TextStyle } from 'react-native';

export interface PaperPalette {
  /** Warm aged paper background */
  bg: string;
  /** Crisp inner sheet surface */
  surface: string;
  /** Subtle ledger stripe / recessed field */
  surfaceAlt: string;
  /** Primary fountain-pen ink */
  ink: string;
  /** Secondary body ink */
  inkSoft: string;
  /** Pencil / metadata ink */
  muted: string;
  /** Thin ruled ledger lines */
  rule: string;
  /** Strong outer card border / letterpress lip */
  borderStrong: string;
  /** Archival forest green — income / positive */
  income: string;
  incomeBg: string;
  /** Sealing-wax oxblood / terracotta — expense / negative */
  expense: string;
  expenseBg: string;
  /** Prussian fountain-pen blue — rates / transfers / info */
  accent: string;
  accentBg: string;
  /** Brass / ochre seal — highlights / manual rates / stamps */
  brass: string;
  brassBg: string;
  /** Alias for warning states */
  warning: string;
  /** Primary button / active chip fill */
  inverseBg: string;
  inverseInk: string;
  /** Heatmap archival steps */
  heat0: string;
  heat1: string;
  heat2: string;
  heat3: string;
  heat4: string;
}

export const PAPER_LIGHT: PaperPalette = {
  bg: '#F3EDE0',
  surface: '#FCFBF7',
  surfaceAlt: '#ECE4D3',
  ink: '#1C1B18',
  inkSoft: '#37342E',
  muted: '#696256',
  rule: '#D8CEBA',
  borderStrong: '#2C2A24',
  income: '#1E513B',
  incomeBg: '#E4EDE8',
  expense: '#8E2F26',
  expenseBg: '#F4E5E2',
  accent: '#22415E',
  accentBg: '#E3EAF0',
  brass: '#8F641A',
  brassBg: '#F3EBD8',
  warning: '#8F641A',
  inverseBg: '#1C1B18',
  inverseInk: '#FCFBF7',
  heat0: '#EAE2D2',
  heat1: '#E5CAC4',
  heat2: '#CFA096',
  heat3: '#B0675B',
  heat4: '#8E2F26',
};

export const PAPER_DARK: PaperPalette = {
  bg: '#151513',
  surface: '#1D1D1A',
  surfaceAlt: '#262520',
  ink: '#ECE7DC',
  inkSoft: '#CCC6B9',
  muted: '#948E82',
  rule: '#32312B',
  borderStrong: '#4A473E',
  income: '#72B394',
  incomeBg: '#1D2D25',
  expense: '#DE8278',
  expenseBg: '#32201E',
  accent: '#82A9CA',
  accentBg: '#1C2833',
  brass: '#D6AE62',
  brassBg: '#2C2518',
  warning: '#D6AE62',
  inverseBg: '#ECE7DC',
  inverseInk: '#151513',
  heat0: '#252420',
  heat1: '#422B29',
  heat2: '#6A3B35',
  heat3: '#A35A50',
  heat4: '#DE8278',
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
  none: 0,
  sm: 3,
  md: 5,
  lg: 8,
};
