// Small helpers shared by all modules.

export const NBSP = ' ';

// 362450 -> "362 450" (Croatian school style: space as thousands separator).
export function fmt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

// Croatian noun form after a number: forms = [1, 2-4, 5+], e.g.
// ['zlatnik', 'zlatnika', 'zlatnika'] or ['metar', 'metra', 'metara'].
export function plural(n, forms) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return forms[1];
  return forms[2];
}

export function nWord(n, forms) {
  return `${fmt(n)}${NBSP}${plural(n, forms)}`;
}

export function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export function roundTo(n, step) {
  return Math.round(n / step) * step;
}
