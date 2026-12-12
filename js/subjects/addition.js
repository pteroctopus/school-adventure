// Subject: zbrajanje (addition). Written addition up to one million with
// carrying, round numbers in the head, and the column helpers also used to
// check a subtraction (difference + subtrahend = minuend).

import { fmt, randInt, pick } from '../util.js';

const PLACE_GEN = ['jedinica', 'desetica', 'stotica', 'tisućica',
  'desetica tisućica', 'stotica tisućica', 'milijuna'];
const PLACE_NOM = ['Jedinice', 'Desetice', 'Stotice', 'Tisućice',
  'Desetice tisućica', 'Stotice tisućica', 'Milijuni'];

export const ADD_SKILLS = [
  { id: 'zbez', name: 'Zbrajanje bez prijenosa', op: '+', mode: 'column', example: '42 315 + 31 462' },
  { id: 'zprijenos', name: 'Zbrajanje s prijenosom', op: '+', mode: 'column', example: '47 386 + 25 241' },
  { id: 'zvise', name: 'Zbrajanje, više prijenosa', op: '+', mode: 'column', example: '368 457 + 275 896' },
  { id: 'zmilijun', name: 'Zbrajanje do milijun', op: '+', mode: 'column', example: '637 248 + 362 752' },
  { id: 'zokrugli', name: 'Zbrajanje okruglih brojeva', op: '+', mode: 'mental', example: '45 000 + 28 000' },
];
export const ADD_LADDER = ['zbez', 'zprijenos', 'zvise', 'zmilijun'];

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

const carries = (a, b) => analyzeAdd(a, b).reduce((n, c) => n + c.carryOut, 0);

// Both addends at most one digit shorter than the longer one.
function wellSized(a, b) {
  const len = Math.max(String(a).length, String(b).length);
  return String(a).length >= len - 1 && String(b).length >= len - 1;
}

function search(make, ok) {
  let last = null;
  for (let i = 0; i < 5000; i++) {
    const pair = make();
    last = pair;
    if (pair.a + pair.b <= 1000000 && wellSized(pair.a, pair.b) && ok(carries(pair.a, pair.b))) return pair;
  }
  return last;
}

const randLen = len => randInt(10 ** (len - 1), 10 ** len - 1);

const GENERATORS = {
  zbez() {
    const len = pick([5, 6, 6]);
    const ad = [];
    const bd = [];
    for (let i = 0; i < len; i++) {
      const s = i === 0 ? randInt(2, 9) : randInt(0, 9);
      const x = i === 0 ? randInt(1, s - 1) : randInt(0, s);
      ad.push(x);
      bd.push(s - x);
    }
    return { a: Number(ad.join('')), b: Number(bd.join('')) };
  },
  zprijenos() {
    return search(() => ({ a: randLen(pick([5, 6])), b: randLen(pick([5, 6])) }), c => c >= 1 && c <= 2);
  },
  zvise() {
    return search(() => ({ a: randLen(6), b: randInt(100000, 999999) }), c => c >= 3);
  },
  zmilijun() {
    if (Math.random() < 0.5) {
      const a = randInt(100001, 899999);
      return { a, b: 1000000 - a };
    }
    return search(() => ({ a: randLen(6), b: randLen(6) }), c => c >= 4);
  },
  zokrugli() {
    const unit = pick([1000, 10000, 100000]);
    if (unit === 100000) {
      const am = randInt(1, 8);
      return { a: am * unit, b: randInt(1, 9 - am) * unit, unit };
    }
    const am = randInt(11, 70);
    return { a: am * unit, b: randInt(11, 99 - am) * unit, unit };
  },
};

export function makeAddTask(skillId) {
  const skill = ADD_SKILLS.find(s => s.id === skillId);
  const { a, b, unit } = GENERATORS[skillId]();
  return { skill, op: '+', mode: skill.mode, a, b, unit, answer: a + b };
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

export function addSolution(a, b) {
  const steps = analyzeAdd(a, b)
    .map(c => `<li><b>${PLACE_NOM[c.p] ?? 'Milijuni'}:</b> ${addStep(c)}</li>`)
    .join('');
  return `<ol class="steps">${steps}</ol>Rezultat: <b>${fmt(a + b)}</b>`;
}

// Kokica's addition claims: forgets a carry, or slips by one; right ~30 %.
export function additionClaim(task) {
  if (Math.random() < 0.3) return { claim: task.answer, right: true };
  const cols = analyzeAdd(task.a, task.b);
  const d = cols.map(c => c.digit);
  const carried = cols.filter(c => c.carryIn);
  if (carried.length && Math.random() < 0.7) {
    const c = pick(carried);
    d[c.p] = (c.digit + 9) % 10;
  } else {
    const p = randInt(0, d.length - 1);
    d[p] = (d[p] + pick([1, 9])) % 10;
  }
  let str = d.slice().reverse().join('');
  if (str[0] === '0' || Number(str) === task.answer) {
    str = String(task.answer).slice(0, -1) + ((cols[0].digit + 1) % 10);
  }
  return { claim: Number(str), right: false };
}

// Hidden addend: ? + b = s or a + ? = s; both are found by subtracting.
export function addMissing(task) {
  if (Math.random() < 0.5) {
    return { unknown: 'prvi', op: '−', answer: task.a, x: task.answer, y: task.b };
  }
  return { unknown: 'drugi', op: '−', answer: task.b, x: task.answer, y: task.a };
}
