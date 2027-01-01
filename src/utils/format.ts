import { getCurrencyMeta } from '../constants/currencies';

const MONTHS_SHORT = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

const WEEKDAYS_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

export function formatMoney(
  amount: number,
  currencyCode: string,
  options?: { hidden?: boolean; showSign?: boolean; compact?: boolean }
): string {
  if (options?.hidden) {
    return '••••••';
  }
  const meta = getCurrencyMeta(currencyCode);
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const decimals = options?.compact && abs >= 1000 ? 0 : meta.decimals;

  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const numStr = decPart !== undefined ? `${withThousands},${decPart}` : withThousands;

  let prefix = '';
  if (options?.showSign) {
    if (amount > 0.0001) prefix = '+ ';
    else if (amount < -0.0001) prefix = '- ';
  } else if (amount < -0.0001) {
    prefix = '- ';
  }

  return `${prefix}${meta.symbol} ${numStr}`;
}

export function formatRate(rate: number): string {
  if (!Number.isFinite(rate) || rate <= 0) return '1,0000';
  if (rate >= 100) return rate.toFixed(2).replace('.', ',');
  if (rate >= 1) return rate.toFixed(4).replace('.', ',');
  return rate.toFixed(6).replace('.', ',');
}

export function parseDecimalInput(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return todayIso();
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + deltaDays);
  return toIsoDate(d);
}

export function formatDateHeader(isoDate: string): string {
  const today = todayIso();
  const yesterday = shiftIsoDate(today, -1);
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return isoDate;
  }
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayNum = String(d.getDate()).padStart(2, '0');
  const mon = MONTHS_SHORT[d.getMonth()] ?? '';

  if (isoDate === today) return `HOY · ${dayNum} ${mon}`;
  if (isoDate === yesterday) return `AYER · ${dayNum} ${mon}`;

  const wd = WEEKDAYS_SHORT[d.getDay()] ?? '';
  const currentYear = new Date().getFullYear();
  return d.getFullYear() === currentYear
    ? `${wd} · ${dayNum} ${mon}`
    : `${wd} · ${dayNum} ${mon} ${d.getFullYear()}`;
}

export function formatShortDate(isoDate: string): string {
  const today = todayIso();
  if (isoDate === today) return 'Hoy';
  if (isoDate === shiftIsoDate(today, -1)) return 'Ayer';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
  const mon = MONTHS_SHORT[parts[1] - 1] ?? '';
  return `${String(parts[2]).padStart(2, '0')} ${mon}`;
}

export function currentMonthKey(): string {
  return todayIso().slice(0, 7);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function formatRelativeSync(iso: string | null): string {
  if (!iso) return 'Tasas locales de referencia (sin sincronizar)';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Fecha desconocida';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Actualizado el ${day}/${month} a las ${hh}:${mm}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
