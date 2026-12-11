// Location "Otok blaga": the final dig for Brko's treasure.

import { fmt, plural, shuffle, NBSP } from '../util.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const KANTA = ['kantu', 'kante', 'kanti'];
const KORAK = ['korak', 'koraka', 'koraka'];

const n = (x, forms) => `<b class="num">${fmt(x)}</b>${NBSP}${plural(x, forms)}`;

const TEMPLATES = [
  (a, b) => `Do blaga treba iskopati ${n(a, KANTA)} pijeska. Već smo iskopali ${n(b, KANTA)}. Koliko kanti još moramo iskopati?`,
  (a, b) => `Već smo iskopali ${n(b, KANTA)} pijeska, a do blaga ih treba iskopati ${fmt(a)}. Koliko kanti je još ostalo?`,
  (a, b) => `Od velike palme do križića ima ${n(a, KORAK)}. Prešli smo ${n(b, KORAK)}. Koliko koraka je još ostalo?`,
  (a, b) => `U Brkovom dnevniku piše da je u škrinji ${n(a, ZLATNIK)}. Krivonos je jednom ukrao ${n(b, ZLATNIK)}. Koliko je zlatnika ostalo?`,
  (a, b) => `Krivonos je ukrao ${n(b, ZLATNIK)} iz Brkove škrinje u kojoj je bilo ${n(a, ZLATNIK)}. Koliko je ostalo u škrinji?`,
  (a, b) => `Lola je s neba izbrojila ${n(a, KORAK)} do blaga. Mi smo već prešli ${n(b, KORAK)}. Koliko još trebamo hodati?`,
];

export const TREASURE = {
  id: 'blago',
  name: 'Otok blaga',
  intro: 'Stigli smo na Otok blaga! Ovdje je stari gusar Brko zakopao svoje blago. '
    + 'Svaki točan račun je jedan zamah lopatom. Ovdje dolaze svi zadaci koje znaš!',
};

export function makeTreasureTeller() {
  let order = [];
  return task => {
    if (!order.length) order = shuffle([...TEMPLATES]);
    const text = order.pop()(task.a, task.b);
    return task.mode === 'mental' ? `<b>Brzi račun napamet!</b> ${text}` : text;
  };
}

// Brko's diary hides a number too.
export function brkoRiddle(task, m) {
  const num = x => `<b class="num">${fmt(x)}</b>`;
  if (m.unknown === 'umanjenik') {
    return `U Brkovom dnevniku piše: „Od svog blaga dao sam ${num(task.b)} zlatnika i ostalo mi je ${num(task.answer)}." `
      + 'Koliko je Brko imao na početku?';
  }
  return `U Brkovom dnevniku piše: „Imao sam ${num(task.a)} zlatnika, a sad imam ${num(task.answer)}." `
    + 'Koliko je zlatnika Brko potrošio?';
}
