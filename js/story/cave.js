// Location "Špilja kostura": stories, and Kosta's riddles with a hidden number.

import { fmt, plural, shuffle, NBSP } from '../util.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const STUBA = ['stubu', 'stube', 'stuba'];
const SISMIS = ['šišmiša', 'šišmiša', 'šišmiša'];
const KRISTAL = ['kristal', 'kristala', 'kristala'];

const n = (x, forms) => `<b class="num">${fmt(x)}</b>${NBSP}${plural(x, forms)}`;
const num = x => `<b class="num">${fmt(x)}</b>`;

const TEMPLATES = [
  (a, b) => `Do dna špilje treba sići ${n(a, STUBA)}. Već smo sišli ${n(b, STUBA)}. Koliko stuba je još ostalo?`,
  (a, b) => `Već smo sišli ${n(b, STUBA)}, a do dna špilje treba sići ${n(a, STUBA)}. Koliko stuba još moramo sići?`,
  (a, b) => `Kostur Kosta je u špilji izbrojio ${n(a, SISMIS)}. Odletjelo ih je ${num(b)}. Koliko ih je ostalo u špilji?`,
  (a, b) => `Zidovi špilje imaju ${n(a, KRISTAL)}. Ponijeli smo ${n(b, KRISTAL)} za Lolu. Koliko je kristala ostalo na zidovima?`,
  (a, b) => `U Kostinoj škrinji bilo je ${n(a, ZLATNIK)}. Mi smo uzeli ${n(b, ZLATNIK)}. Koliko je zlatnika ostalo u škrinji?`,
  (a, b) => `Kosta kaže da je uzeo ${n(b, ZLATNIK)} iz škrinje u kojoj je bilo ${num(a)}. Koliko je zlatnika ostalo?`,
];

export const CAVE = {
  id: 'spilja',
  name: 'Špilja kostura',
  intro: 'Brrr, Špilja kostura! Velika kamena vrata imaju 8 brava. Svaki točan račun otvara jednu bravu. '
    + 'Kostur Kosta voli zagonetke sa skrivenim brojem!',
};

export function makeCaveTeller() {
  let order = [];
  return task => {
    if (!order.length) order = shuffle([...TEMPLATES]);
    const text = order.pop()(task.a, task.b);
    return task.mode === 'mental' ? `<b>Brzi račun napamet!</b> ${text}` : text;
  };
}

// Kosta's riddle for a hidden minuend or subtrahend.
export function kostaRiddle(task, m) {
  if (m.unknown === 'umanjenik') {
    return `Kostur Kosta kaže: „Mislio sam na jedan broj. Kad od njega oduzmem ${num(task.b)}, dobijem ${num(task.answer)}. `
      + 'Koji je to broj?"';
  }
  return `Kostur Kosta kaže: „Imao sam ${n(task.a, ZLATNIK)}. Nešto sam potrošio i ostalo mi je ${num(task.answer)}. `
    + 'Koliko sam potrošio?"';
}
