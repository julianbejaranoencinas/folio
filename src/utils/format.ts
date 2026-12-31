import { getCurrencyMeta } from '../constants/currencies';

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

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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
