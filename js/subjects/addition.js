// Addition, used to check a subtraction: difference + subtrahend = minuend.

const PLACE_GEN = ['jedinica', 'desetica', 'stotica', 'tisućica',
  'desetica tisućica', 'stotica tisućica', 'milijuna'];

export function analyzeAdd(a, b) {
  const x = String(a).split('').reverse().map(Number);
  const y = String(b).split('').reverse().map(Number);
  const n = String(a + b).length;
  const cols = [];
  let carry = 0;
  for (let p = 0; p < n; p++) {
    const top = x[p] ?? 0;
    const bottom = y[p] ?? 0;
    const sum = top + bottom + carry;
    cols.push({ p, top, bottom, carryIn: carry, carryOut: sum >= 10 ? 1 : 0, digit: sum % 10 });
    carry = sum >= 10 ? 1 : 0;
  }
  return cols;
}

export function addStep(col) {
  const parts = [col.top, col.bottom];
  if (col.carryIn) parts.push(1);
  const sum = col.top + col.bottom + col.carryIn;
  let s = `${parts.join(' + ')} = ${sum}`;
  if (col.carryIn) s += ' <span class="muted">(1 je prenesena)</span>';
  if (col.carryOut) s += `, pišemo ${col.digit}, a 1 prenosimo dalje`;
  return s;
}

export function addHint(a, b, p, level) {
  const col = analyzeAdd(a, b)[p];
  const place = PLACE_GEN[p] ?? 'milijuna';
  if (level <= 1) {
    if (col.carryIn) return `Pogledaj stupac ${place}. Ne zaboravi 1 koji si prenio iz prethodnog stupca!`;
    if (col.carryOut) return `Pogledaj stupac ${place}. Zbroj je veći od 9: piši jedinice, a 1 prenesi dalje.`;
    return `Pogledaj stupac ${place}. Koliko je ${col.top} + ${col.bottom}?`;
  }
  return `Stupac ${place}: ${addStep(col)}.`;
}
