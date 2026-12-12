// Small numbers in the head: adding and subtracting up to 10, 20 and 100,
// for children who are just starting. Hints follow the usual school
// strategies: count on/back, fill up to 10, tens first and then ones.

import { randInt } from '../util.js';

export const MENTAL_SKILLS = [
  { id: 'z10a', name: 'Zbrajanje do 5', op: '+', example: '2 + 3' },
  { id: 'z10b', name: 'Zbrajanje do 10', op: '+', example: '6 + 3' },
  { id: 'o10a', name: 'Oduzimanje do 5', op: '−', example: '5 − 2' },
  { id: 'o10b', name: 'Oduzimanje do 10', op: '−', example: '9 − 4' },
  { id: 'z20a', name: 'Zbrajanje do 20 bez prijelaza', op: '+', example: '13 + 4' },
  { id: 'z20b', name: 'Zbrajanje do 20 s prijelazom', op: '+', example: '8 + 5' },
  { id: 'o20a', name: 'Oduzimanje do 20 bez prijelaza', op: '−', example: '17 − 5' },
  { id: 'o20b', name: 'Oduzimanje do 20 s prijelazom', op: '−', example: '13 − 5' },
  { id: 'z100a', name: 'Zbrajanje desetica', op: '+', example: '30 + 40' },
  { id: 'z100b', name: 'Zbrajanje do 100 bez prijelaza', op: '+', example: '34 + 25' },
  { id: 'z100c', name: 'Zbrajanje do 100 s prijelazom', op: '+', example: '38 + 25' },
  { id: 'o100a', name: 'Oduzimanje desetica', op: '−', example: '70 − 30' },
  { id: 'o100b', name: 'Oduzimanje do 100 bez prijelaza', op: '−', example: '68 − 25' },
  { id: 'o100c', name: 'Oduzimanje do 100 s prijelazom', op: '−', example: '62 − 27' },
].map(s => ({ ...s, mode: 'mental' }));

const swap = (a, b) => (Math.random() < 0.3 ? { a: b, b: a } : { a, b });

const GENERATORS = {
  z10a() { const s = randInt(2, 5); const a = randInt(1, s - 1); return { a, b: s - a }; },
  z10b() { const s = randInt(6, 10); const a = randInt(1, s - 1); return { a, b: s - a }; },
  o10a() { const a = randInt(2, 5); return { a, b: randInt(1, a) }; },
  o10b() { const a = randInt(6, 10); return { a, b: randInt(1, a - 1) }; },
  z20a() { const x = randInt(0, 8); return swap(10 + x, randInt(1, 9 - x)); },
  z20b() { const a = randInt(2, 9); return { a, b: randInt(11 - a, 9) }; },
  o20a() { const a = randInt(11, 19); return { a, b: randInt(1, a - 10) }; },
  o20b() { const a = randInt(11, 18); return { a, b: randInt(a - 9, 9) }; },
  z100a() { const am = randInt(1, 8); return { a: am * 10, b: randInt(1, 9 - am) * 10 }; },
  z100b() {
    const ta = randInt(1, 7);
    const oa = randInt(0, 8);
    return swap(ta * 10 + oa, randInt(1, 8 - ta) * 10 + randInt(1, 9 - oa));
  },
  z100c() {
    const ta = randInt(1, 6);
    const oa = randInt(2, 9);
    return swap(ta * 10 + oa, randInt(1, 7 - ta) * 10 + randInt(11 - oa, 9));
  },
  o100a() { const am = randInt(2, 9); return { a: am * 10, b: randInt(1, am - 1) * 10 }; },
  o100b() {
    const ta = randInt(2, 9);
    const oa = randInt(1, 9);
    return { a: ta * 10 + oa, b: randInt(1, ta - 1) * 10 + randInt(0, oa) };
  },
  o100c() {
    const ta = randInt(2, 9);
    const oa = randInt(0, 8);
    return { a: ta * 10 + oa, b: randInt(1, ta - 1) * 10 + randInt(oa + 1, 9) };
  },
};

export function makeMentalTask(skillId) {
  const skill = MENTAL_SKILLS.find(s => s.id === skillId);
  const { a, b } = GENERATORS[skillId]();
  return { skill, op: skill.op, mode: 'mental', small: true, a, b, answer: skill.op === '+' ? a + b : a - b };
}

const range = task => task.skill.id.replace(/^[zo]/, '').replace(/[a-c]$/, '');

export function smallHint(task, level) {
  const { a, b, op, answer } = task;
  const r = range(task);
  if (level >= 2) return `${smallSteps(task)}`;
  if (r === '10') {
    return op === '+'
      ? `Kreni od ${Math.max(a, b)} i broji dalje još ${Math.min(a, b)}.`
      : `Kreni od ${a} i broji unatrag ${b}.`;
  }
  if (r === '20') {
    if (op === '+') {
      const big = Math.max(a, b);
      return answer > 10 && big < 10 ? `Prvo dopuni do 10: ${big} + ${10 - big} = 10. Koliko još ostaje?`
        : 'Deseticu ostavi, zbroji jedinice.';
    }
    return b > a - 10 ? `Prvo oduzmi do 10: ${a} − ${a - 10} = 10. Koliko još trebaš oduzeti?`
      : 'Deseticu ostavi, oduzmi od jedinica.';
  }
  return op === '+' ? 'Prvo zbroji desetice, pa jedinice.' : 'Prvo oduzmi desetice, pa jedinice.';
}

// The worked steps for a small task, ending in the answer.
export function smallSteps(task) {
  const { a, b, op, answer } = task;
  const r = range(task);
  const end = `${a} ${op} ${b} = <b>${answer}</b>`;
  if (r === '10') return end;
  if (r === '20') {
    if (op === '+') {
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      if (answer > 10 && big < 10) {
        return `${big} + ${10 - big} = 10, ostaje još ${small - (10 - big)}: 10 + ${small - (10 - big)} = <b>${answer}</b>`;
      }
      return `${big % 10} + ${small} = ${big % 10 + small}, pa je ${end}`;
    }
    if (b > a - 10) return `${a} − ${a - 10} = 10, ostaje još ${b - (a - 10)}: 10 − ${b - (a - 10)} = <b>${answer}</b>`;
    return `${a - 10} − ${b} = ${a - 10 - b}, pa je ${end}`;
  }
  const tb = Math.floor(b / 10) * 10;
  const ob = b % 10;
  if (op === '+') {
    const ta = Math.floor(a / 10) * 10;
    const oa = a % 10;
    return `${ta} + ${tb} = ${ta + tb}, ${oa} + ${ob} = ${oa + ob}, zajedno ${ta + tb} + ${oa + ob} = <b>${answer}</b>`;
  }
  if (!ob) return `${a} − ${tb} = <b>${answer}</b>`;
  return `${a} − ${tb} = ${a - tb}, pa ${a - tb} − ${ob} = <b>${answer}</b>`;
}

// Kokica's claims on small tasks: off by one, or off by ten (forgot the crossing).
export function smallClaim(task) {
  if (Math.random() < 0.3) return { claim: task.answer, right: true };
  const crossing = /[bc]$/.test(task.skill.id) && task.answer >= 10 && Math.random() < 0.4;
  let claim = crossing ? task.answer + (task.op === '+' ? -10 : 10) : task.answer + (Math.random() < 0.5 ? 1 : -1);
  if (claim < 0 || claim === task.answer) claim = task.answer + 1;
  return { claim, right: false };
}

// Hidden number in a small task, solved in the head.
export function smallMissing(task) {
  const first = Math.random() < 0.5;
  return { unknown: first ? 'prvi' : 'drugi', answer: first ? task.a : task.b };
}

export function smallMissingHint(task, m, level) {
  const { a, b, op, answer } = task;
  if (level >= 2) {
    return op === '+'
      ? (m.unknown === 'prvi' ? `${answer} − ${b} = <b>${a}</b>` : `${answer} − ${a} = <b>${b}</b>`)
      : (m.unknown === 'prvi' ? `${answer} + ${b} = <b>${a}</b>` : `${a} − ${answer} = <b>${b}</b>`);
  }
  if (op === '+') {
    const known = m.unknown === 'prvi' ? b : a;
    return `Koliko treba dodati broju ${known} da dobiješ ${answer}? Broji od ${known} do ${answer}.`;
  }
  return m.unknown === 'prvi'
    ? `Od kojeg broja oduzmeš ${b} pa ostane ${answer}? Zbroji ${answer} + ${b}.`
    : `Koliko trebaš oduzeti od ${a} da ostane ${answer}? Broji od ${answer} do ${a}.`;
}
