/**
 * Evaluador matemático seguro (algoritmo Shunting-Yard) para la calculadora integrada.
 * Soporta +, -, × (*), ÷ (/) y decimales sin evaluación dinámica de código.
 */

const OPERATORS = new Set(['+', '-', '*', '/']);

function normalizeExpr(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
}

export function isOperatorChar(ch: string): boolean {
  return ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '×' || ch === '÷';
}

export function hasPendingOperator(expr: string): boolean {
  const norm = normalizeExpr(expr);
  // Check after index 0 so a leading minus isn't treated as binary operator
  for (let i = 1; i < norm.length; i += 1) {
    if (OPERATORS.has(norm[i])) return true;
  }
  return false;
}

export function evaluateExpression(raw: string): number | null {
  let expr = normalizeExpr(raw);
  if (!expr) return null;

  // Strip trailing operator for live preview (e.g., "120+" -> 120)
  while (expr.length > 0 && OPERATORS.has(expr[expr.length - 1])) {
    expr = expr.slice(0, -1);
  }
  if (!expr) return null;

  const tokens: Array<number | string> = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    // Unary minus at start or right after another operator
    const isUnaryMinus =
      ch === '-' && (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string');

    if (isUnaryMinus || (ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      if (isUnaryMinus) {
        numStr += '-';
        i += 1;
      }
      let dotCount = 0;
      while (i < expr.length) {
        const c = expr[i];
        if (c >= '0' && c <= '9') {
          numStr += c;
          i += 1;
        } else if (c === '.') {
          dotCount += 1;
          if (dotCount > 1) return null;
          numStr += '.';
          i += 1;
        } else {
          break;
        }
      }
      if (numStr === '-' || numStr === '.' || numStr === '-.') return null;
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push(val);
      continue;
    }

    if (OPERATORS.has(ch)) {
      tokens.push(ch);
      i += 1;
      continue;
    }

    return null;
  }

  if (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string') {
    return null;
  }

  // Pass 1: * and /
  const pass1: Array<number | string> = [];
  let idx = 0;
  while (idx < tokens.length) {
    const tok = tokens[idx];
    if (tok === '*' || tok === '/') {
      const left = pass1.pop();
      const right = tokens[idx + 1];
      if (typeof left !== 'number' || typeof right !== 'number') return null;
      if (tok === '/' && right === 0) return null;
      const res = tok === '*' ? left * right : left / right;
      if (!Number.isFinite(res)) return null;
      pass1.push(res);
      idx += 2;
    } else {
      pass1.push(tok);
      idx += 1;
    }
  }

  // Pass 2: + and -
  let result = pass1[0];
  if (typeof result !== 'number') return null;
  for (let k = 1; k < pass1.length; k += 2) {
    const op = pass1[k];
    const right = pass1[k + 1];
    if (typeof right !== 'number') return null;
    if (op === '+') result += right;
    else if (op === '-') result -= right;
    else return null;
  }

  if (!Number.isFinite(result)) return null;
  return Math.round(result * 100) / 100;
}

export function formatExpressionDisplay(expr: string): string {
  return expr.replace(/\*/g, '×').replace(/\//g, '÷').replace(/\./g, ',');
}
