import { getFallbackRate } from '../constants/currencies';
import { bulkUpsertAutoRates } from '../db/repository';
import { ExchangeRate } from '../types/finance';

const FETCH_TIMEOUT_MS = 8000;

export interface RateSyncResult {
  ok: boolean;
  source: string;
  updated: number;
  skippedManual: number;
  error?: string;
}

async function fetchJsonWithTimeout(url: string): Promise<unknown> {
  if (!url.startsWith('https://')) {
    throw new Error('Solo se permiten conexiones HTTPS para tasas de cambio.');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeRates(raw: Record<string, unknown>): Record<string, number> {
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const code = k.toUpperCase();
    if (/^[A-Z]{3}$/.test(code) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      clean[code] = v;
    }
  }
  return clean;
}

/**
 * Fetches latest exchange rates for `baseCurrency` from public HTTPS APIs (no API key,
 * zero user data sent) and caches them in SQLite without overwriting manual overrides.
 */
export async function syncExchangeRates(baseCurrency: string): Promise<RateSyncResult> {
  const base = baseCurrency.toUpperCase();

  // Provider 1: open.er-api.com (supports BOB and LATAM currencies)
  try {
    const payload = (await fetchJsonWithTimeout(
      `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`
    )) as { result?: string; rates?: Record<string, unknown> };

    if (payload && payload.result === 'success' && payload.rates) {
      const clean = sanitizeRates(payload.rates);
      const { updated, skippedManual } = await bulkUpsertAutoRates(clean, base);
      return { ok: true, source: 'open.er-api.com', updated, skippedManual };
    }
  } catch {
    // Fallback to provider 2
  }

  // Provider 2: jsDelivr currency-api mirror
  try {
    const lower = base.toLowerCase();
    const payload = (await fetchJsonWithTimeout(
      `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${encodeURIComponent(lower)}.json`
    )) as Record<string, Record<string, unknown>>;

    const rawRates = payload?.[lower];
    if (rawRates && typeof rawRates === 'object') {
      const clean = sanitizeRates(rawRates);
      const { updated, skippedManual } = await bulkUpsertAutoRates(clean, base);
      return { ok: true, source: 'currency-api', updated, skippedManual };
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sin conexión';
    return {
      ok: false,
      source: 'offline',
      updated: 0,
      skippedManual: 0,
      error: `Sin conexión o API no disponible (${message}). Usando tasas guardadas.`,
    };
  }

  return {
    ok: false,
    source: 'offline',
    updated: 0,
    skippedManual: 0,
    error: 'No se pudieron actualizar las tasas. Usando valores locales.',
  };
}

/**
 * Converts an amount from `fromCurrency` to `toCurrency` using SQLite-cached
 * rates anchored to `baseCurrency`.
 */
export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: ExchangeRate[],
  baseCurrency: string
): number {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  const base = baseCurrency.toUpperCase();

  if (!Number.isFinite(amount) || from === to) return amount;

  const rateMap = new Map(rates.map((r) => [r.code.toUpperCase(), r.rateFromBase]));
  const getRateFromBase = (code: string): number => {
    if (code === base) return 1;
    const stored = rateMap.get(code);
    if (stored && Number.isFinite(stored) && stored > 0) return stored;
    return getFallbackRate(base, code);
  };

  const fromRate = getRateFromBase(from);
  const toRate = getRateFromBase(to);
  const inBase = amount / fromRate;
  return inBase * toRate;
}
