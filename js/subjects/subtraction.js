// Subject: oduzimanje do milijun (subtraction up to one million).
// Generates tasks per skill, analyses them column by column and writes hints.

import { fmt, plural, randInt, pick } from '../util.js';

// Ladder skills in order, then the mental side skill (mixed in, never a gate).
export const SKILLS = [
  { id: 'bez', name: 'Bez posuđivanja', mode: 'column', example: '58 742 − 23 521' },
  { id: 'posudba', name: 'S posuđivanjem', mode: 'column', example: '52 418 − 27 305' },
  { id: 'vise', name: 'Više posuđivanja', mode: 'column', example: '634 152 − 287 469' },
  { id: 'nule', name: 'Posuđivanje preko nula', mode: 'column', example: '400 000 − 123 456' },
  { id: 'milijun', name: 'Do milijun', mode: 'column', example: '1 000 000 − 456 789' },
  { id: 'okrugli', name: 'Okrugli brojevi napamet', mode: 'mental', example: '73 000 − 28 000' },
];
export const LADDER = ['bez', 'posudba', 'vise', 'nule', 'milijun'];

const PLACE_GEN = ['jedinica', 'desetica', 'stotica', 'tisućica',
  'desetica tisućica', 'stotica tisućica', 'milijuna'];
const PLACE_NOM = ['Jedinice', 'Desetice', 'Stotice', 'Tisućice',
  'Desetice tisućica', 'Stotice tisućica', 'Milijuni'];

// Column-by-column analysis of a − b (a >= b). Columns are indexed from the
// right: p = 0 is the units column.
export function analyze(a, b) {
  const top = String(a).split('').reverse().map(Number);
  const bot = String(b).split('').reverse().map(Number);
  const cols = [];
  let borrow = 0;
  for (let p = 0; p < top.length; p++) {
    const t = top[p];
    const s = bot[p] ?? 0;
    const borrowIn = borrow;
    let digit = t - s - borrowIn;
    let borrowOut = 0;
    if (digit < 0) { digit += 10; borrowOut = 1; }
    cols.push({ p, top: t, bottom: s, hasBottom: p < bot.length, borrowIn, borrowOut, digit });
    borrow = borrowOut;
  }
  return {
    cols,
    borrows: cols.reduce((n, c) => n + c.borrowOut, 0),
    // Borrowing has to pass through a 0 in the minuend (e.g. 400 000 − 1).
    crossesZero: cols.some(c => c.top === 0 && c.borrowIn === 1),
  };
}

function toNum(digits) {
  return Number(digits.join(''));
}

function randDigits(len, zeroChance = 0) {
  const ds = [randInt(1, 9)];
  for (let i = 1; i < len; i++) ds.push(Math.random() < zeroChance ? 0 : randInt(0, 9));
  return ds;
}

function randPair(len) {
  const a = randInt(10 ** (len - 1), 10 ** len - 1);
  const b = randInt(Math.max(1000, Math.floor(a * 0.1)), a - 1000);
  return { a, b };
}

// Both the subtrahend and the result should be "big" numbers: at most one
// digit shorter than the minuend (no 114 103 − 112 100 = 2 003).
function wellSized({ a, b }) {
  const len = String(a).length;
  return String(b).length >= len - 1 && String(a - b).length >= len - 1;
}

// Draw candidates until one has the wanted borrowing pattern.
function search(make, ok) {
  let last = null;
  for (let i = 0; i < 5000; i++) {
    const pair = make();
    if (pair.b <= 0 || pair.b >= pair.a) continue;
    last = pair;
    if (ok(analyze(pair.a, pair.b), pair)) return pair;
  }
  return last;
}

const GENERATORS = {
  bez() {
    for (;;) {
      const ad = randDigits(pick([5, 6, 6]));
      const bd = ad.map(d => randInt(0, d));
      const a = toNum(ad);
      const b = toNum(bd);
      if (b > 0 && wellSized({ a, b })) return { a, b };
    }
  },
  okrugli() {
    const unit = pick([1000, 10000, 100000]);
    let am;
    let bm;
    if (unit === 100000) {
      am = randInt(3, 10);
      bm = randInt(1, am - 1);
    } else {
      am = randInt(21, 99);
      bm = randInt(11, am - 5);
    }
    return { a: am * unit, b: bm * unit, unit };
  },
  posudba() {
    return search(() => randPair(pick([5, 6, 6])),
      (x, pair) => x.borrows >= 1 && x.borrows <= 2 && !x.crossesZero && wellSized(pair));
  },
  vise() {
    return search(() => randPair(6), (x, pair) => x.borrows >= 3 && !x.crossesZero && wellSized(pair));
  },
  nule() {
    return search(() => {
      if (Math.random() < 0.3) {
        const a = randInt(2, 9) * 10 ** pick([4, 5]);
        return { a, b: randInt(Math.floor(a / 10), a - 1) };
      }
      const a = toNum(randDigits(6, 0.45));
      return { a, b: randInt(10000, a - 1) };
    }, x => x.crossesZero);
  },
  milijun() {
    if (Math.random() < 0.5) return { a: 1000000, b: randInt(10000, 999999) };
    return search(() => randPair(6), x => x.borrows >= 4);
  },
};

// A task from given numbers (pirate tribute, shop). Not part of the skill ladder.
export function taskFromNumbers(a, b, name = 'Račun') {
  return {
    skill: { id: 'custom', name, mode: 'column' }, op: '−', mode: 'column', a, b, answer: a - b, analysis: analyze(a, b),
  };
}

// What Kokica the parrot claims the result is. About 30 % of the time she is
// right; otherwise she makes a typical pupil mistake: forgets the borrowed 1,
// subtracts the smaller digit from the bigger one, or slips by one.
export function parrotClaim(task) {
  const L = String(task.answer).length;
  if (Math.random() < 0.3) return { claim: task.answer, right: true };
  const cols = task.analysis.cols.filter(c => c.p < L);
  const d = cols.map(c => c.digit);
  const lent = cols.filter(c => c.borrowIn);
  const borrowed = cols.filter(c => c.borrowOut);
  const r = Math.random();
  if (lent.length && r < 0.45) {
    const c = pick(lent);
    d[c.p] = (c.digit + 1) % 10;
  } else if (borrowed.length && r < 0.85) {
    const c = pick(borrowed);
    d[c.p] = Math.abs(c.top - c.bottom);
    if (c.p + 1 < L) d[c.p + 1] = (d[c.p + 1] + 1) % 10;
  } else {
    const p = randInt(0, L - 1);
    d[p] = (d[p] + pick([1, 9])) % 10;
  }
  let str = d.slice().reverse().join('');
  if (str[0] === '0' || Number(str) === task.answer) {
    const units = (task.analysis.cols[0].digit + 1) % 10;
    str = String(task.answer).slice(0, -1) + units;
  }
  return { claim: Number(str), right: false };
}

// "Nepoznati broj": hide the minuend or the subtrahend of a task. The pupil
// first picks the operation, then calculates the hidden number:
//   □ − b = d  ->  □ = d + b      a − □ = d  ->  □ = a − d
export function missingNumber(task) {
  if (Math.random() < 0.5) {
    return { unknown: 'umanjenik', op: '+', answer: task.a, x: task.answer, y: task.b };
  }
  return { unknown: 'umanjitelj', op: '−', answer: task.b, x: task.a, y: task.answer };
}

export function makeTask(skillId) {
  const skill = SKILLS.find(s => s.id === skillId);
  const { a, b, unit } = GENERATORS[skillId]();
  return { skill, op: '−', mode: skill.mode, a, b, unit, answer: a - b, analysis: analyze(a, b) };
}

// Borrowing is taught by decomposition: the borrowed 1 is taken from the top
// number. The pupil crosses out the top digit he borrows from and writes its
// new value above it; a 0 in a chain first borrows itself and becomes 9.
// Returns { p: digit written above column p } for every column that lends.
export function borrowPlan(task) {
  const plan = {};
  for (const c of task.analysis.cols) {
    if (c.borrowIn) plan[c.p] = c.top >= 1 ? c.top - 1 : 9;
  }
  return plan;
}

// Top digit of a column after lending to the right (decomposition).
function topNow(col) {
  if (!col.borrowIn) return col.top;
  return col.top >= 1 ? col.top - 1 : 9;
}

// One column worked out, e.g. "5 je sada 4; 4 je manje od 7, pa posudi 1 ...; 14 − 7 = 7".
export function columnStep(col) {
  const { top: t, bottom: s, borrowIn: bi, borrowOut: bo, digit: d, hasBottom } = col;
  const now = topNow(col);
  const parts = [];
  if (bi) parts.push(t >= 1 ? `${t} je sada ${now} jer smo od njega posudili` : 'nula je posudila od susjeda i dala 1 dalje, pa je sada 9');
  const borrowsHere = bo && !(bi && t === 0);
  if (borrowsHere) parts.push(`${now} je manje od ${s}, pa posudi 1 od susjeda lijevo`);
  const x = borrowsHere ? now + 10 : now;
  parts.push(hasBottom ? `${x} − ${s} = ${d}` : `ostaje ${d}`);
  return parts.join('; ');
}

// Hint for a wrong result digit in column p. level 1 = where to look and why,
// level 2 = the exact step.
export function columnHint(task, p, level) {
  const col = task.analysis.cols[p];
  const place = PLACE_GEN[p];
  if (p >= String(task.answer).length) {
    return `Pogledaj stupac ${place}: ${columnStep(col)}. Nulu na početku broja ne pišemo.`;
  }
  if (level <= 1) {
    const { top: t, bottom: s, borrowIn: bi, borrowOut: bo } = col;
    if (bi && t === 0) {
      return `Pogledaj stupac ${place}. Tu je nula: ona prvo posudi od susjeda lijevo, a onda da 1 desno. Koliko joj ostane?`;
    }
    if (bi && bo) return `Pogledaj stupac ${place}. Od ${t} smo već posudili. Pazi, možda ćeš morati posuditi još jednom!`;
    if (bi) return `Pogledaj stupac ${place}. Od ${t} smo posudili 1, pa to više nije ${t}. Koliko je sada?`;
    if (bo) return `Pogledaj stupac ${place}. Od ${t} ne možeš oduzeti ${s}, pa posudi 1 od susjeda lijevo.`;
    return `Pogledaj stupac ${place}. Koliko je ${t} − ${s}? Provjeri još jednom.`;
  }
  return `Stupac ${place}: ${columnStep(col)}.`;
}

// Hint for a wrong number written above the top digit of column p.
export function borrowHint(task, p, level) {
  const plan = borrowPlan(task);
  const t = task.analysis.cols[p].top;
  const where = `znamenke ${t} (stupac ${PLACE_GEN[p]})`;
  if (!(p in plan)) return `Od ${where} ne trebaš posuđivati. Obriši broj iznad nje.`;
  if (level <= 1) {
    return t === 0
      ? `Pogledaj broj iznad ${where}. Nula prvo posudi od susjeda i postane 10. Koliko ostane kad da 1 dalje?`
      : `Pogledaj broj iznad ${where}. Koliko ostane kad od ${t} posudiš 1?`;
  }
  return t === 0
    ? `Iznad ${where} napiši 9: nula posudi i postane 10, pa da 1 dalje i ostane 9.`
    : `Iznad ${where} napiši ${plan[p]}, jer je ${t} − 1 = ${plan[p]}.`;
}

function mentalParts(task) {
  const zeros = String(task.unit).length - 1;
  const am = task.a / task.unit;
  const bm = task.b / task.unit;
  return { am, bm, zeros, rm: task.op === '+' ? am + bm : am - bm };
}

// Round numbers in the head, for both operations.
export function roundHint(task, level) {
  const { am, bm, zeros, rm } = mentalParts(task);
  if (level <= 1) return `Makni nule i zamisli da su to samo ${am} i ${bm}. Koliko je ${am} ${task.op} ${bm}?`;
  return `${am} ${task.op} ${bm} = ${rm}. Sad dopiši ${zeros} ${plural(zeros, ['nulu', 'nule', 'nula'])}.`;
}

export function roundSolution(task) {
  const { am, bm, zeros, rm } = mentalParts(task);
  return `${am} ${task.op} ${bm} = ${rm}, dopišemo ${zeros} ${plural(zeros, ['nulu', 'nule', 'nula'])}: `
    + `<b>${fmt(task.a)} ${task.op} ${fmt(task.b)} = ${fmt(task.answer)}</b>`;
}

export function mentalHint(task, level) {
  return roundHint(task, level);
}

export function fullSolution(task) {
  if (task.mode === 'mental') return roundSolution(task);
  const len = String(task.answer).length;
  const steps = task.analysis.cols
    .filter(c => c.p < len)
    .map(c => `<li><b>${PLACE_NOM[c.p]}:</b> ${columnStep(c)}</li>`)
    .join('');
  return `<ol class="steps">${steps}</ol>Rezultat: <b>${fmt(task.answer)}</b>`;
}
