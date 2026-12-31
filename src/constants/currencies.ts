import { CurrencyMeta } from '../types/finance';

export const CURRENCIES: CurrencyMeta[] = [
  // Latinoamérica (BOB primero por conveniencia)
  { code: 'BOB', name: 'Boliviano', symbol: 'Bs', region: 'LATAM', decimals: 2, fallbackPerUsd: 6.91 },
  { code: 'ARS', name: 'Peso argentino', symbol: 'ARS', region: 'LATAM', decimals: 2, fallbackPerUsd: 1050 },
  { code: 'BRL', name: 'Real brasileño', symbol: 'R$', region: 'LATAM', decimals: 2, fallbackPerUsd: 5.8 },
  { code: 'CLP', name: 'Peso chileno', symbol: 'CLP', region: 'LATAM', decimals: 0, fallbackPerUsd: 960 },
  { code: 'COP', name: 'Peso colombiano', symbol: 'COP', region: 'LATAM', decimals: 0, fallbackPerUsd: 4200 },
  { code: 'CRC', name: 'Colón costarricense', symbol: '₡', region: 'LATAM', decimals: 2, fallbackPerUsd: 510 },
  { code: 'DOP', name: 'Peso dominicano', symbol: 'RD$', region: 'LATAM', decimals: 2, fallbackPerUsd: 60 },
  { code: 'GTQ', name: 'Quetzal guatemalteco', symbol: 'Q', region: 'LATAM', decimals: 2, fallbackPerUsd: 7.75 },
  { code: 'MXN', name: 'Peso mexicano', symbol: 'MX$', region: 'LATAM', decimals: 2, fallbackPerUsd: 20.1 },
  { code: 'PEN', name: 'Sol peruano', symbol: 'S/', region: 'LATAM', decimals: 2, fallbackPerUsd: 3.75 },
  { code: 'PYG', name: 'Guaraní paraguayo', symbol: '₲', region: 'LATAM', decimals: 0, fallbackPerUsd: 7800 },
  { code: 'UYU', name: 'Peso uruguayo', symbol: '$U', region: 'LATAM', decimals: 2, fallbackPerUsd: 42 },

  // Globales
  { code: 'USD', name: 'Dólar estadounidense', symbol: '$', region: 'Global', decimals: 2, fallbackPerUsd: 1 },
  { code: 'EUR', name: 'Euro', symbol: '€', region: 'Global', decimals: 2, fallbackPerUsd: 0.92 },
  { code: 'GBP', name: 'Libra esterlina', symbol: '£', region: 'Global', decimals: 2, fallbackPerUsd: 0.79 },
  { code: 'CAD', name: 'Dólar canadiense', symbol: 'CA$', region: 'Global', decimals: 2, fallbackPerUsd: 1.4 },
  { code: 'CHF', name: 'Franco suizo', symbol: 'CHF', region: 'Global', decimals: 2, fallbackPerUsd: 0.88 },
  { code: 'JPY', name: 'Yen japonés', symbol: '¥', region: 'Global', decimals: 0, fallbackPerUsd: 152 },
  { code: 'CNY', name: 'Yuan chino', symbol: 'CN¥', region: 'Global', decimals: 2, fallbackPerUsd: 7.2 },
];

const CURRENCY_MAP = new Map<string, CurrencyMeta>(
  CURRENCIES.map((c) => [c.code, c])
);

export function getCurrencyMeta(code: string): CurrencyMeta {
  const upper = code.toUpperCase();
  return (
    CURRENCY_MAP.get(upper) ?? {
      code: upper,
      name: upper,
      symbol: upper,
      region: 'Global',
      decimals: 2,
      fallbackPerUsd: 1,
    }
  );
}

/**
 * Computes offline fallback rate: units of `targetCode` per 1 unit of `baseCode`.
 */
export function getFallbackRate(baseCode: string, targetCode: string): number {
  const base = getCurrencyMeta(baseCode).fallbackPerUsd;
  const target = getCurrencyMeta(targetCode).fallbackPerUsd;
  if (base <= 0 || target <= 0) return 1;
  return target / base;
}
