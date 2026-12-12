// Location "Špilja kostura": stories, and Kosta's riddles with a hidden number.

import { makeTeller, n, num } from './teller.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const STUBA = ['stubu', 'stube', 'stuba'];
const SISMIS = ['šišmiša', 'šišmiša', 'šišmiša'];
const KRISTAL = ['kristal', 'kristala', 'kristala'];

const STORIES = {
  sub: [
    (a, b) => `Do dna špilje treba sići ${n(a, STUBA)}. Već smo sišli ${n(b, STUBA)}. Koliko stuba je još ostalo?`,
    (a, b) => `Već smo sišli ${n(b, STUBA)}, a do dna špilje treba sići ${n(a, STUBA)}. Koliko stuba još moramo sići?`,
    (a, b) => `Kostur Kosta je u špilji izbrojio ${n(a, SISMIS)}. Odletjelo ih je ${num(b)}. Koliko ih je ostalo u špilji?`,
    (a, b) => `Zidovi špilje imaju ${n(a, KRISTAL)}. Ponijeli smo ${n(b, KRISTAL)} za Lolu. Koliko je kristala ostalo na zidovima?`,
    (a, b) => `U Kostinoj škrinji bilo je ${n(a, ZLATNIK)}. Mi smo uzeli ${n(b, ZLATNIK)}. Koliko je zlatnika ostalo u škrinji?`,
    (a, b) => `Kosta kaže da je uzeo ${n(b, ZLATNIK)} iz škrinje u kojoj je bilo ${num(a)}. Koliko je zlatnika ostalo?`,
  ],
  add: [
    (a, b) => `Sišli smo ${n(a, STUBA)}, a do dna špilje treba sići još ${n(b, STUBA)}. Koliko je stuba ukupno?`,
    (a, b) => `Kosta je izbrojio ${n(a, SISMIS)}, a onda je doletjelo još ${num(b)}. Koliko je sad šišmiša u špilji?`,
    (a, b) => `U Kostinoj škrinji bilo je ${n(a, ZLATNIK)}. Kosta je dodao još ${n(b, ZLATNIK)}. Koliko je sad zlatnika?`,
    (a, b) => `Lola je našla ${n(a, KRISTAL)}, a Kosta još ${n(b, KRISTAL)}. Koliko kristala imaju zajedno?`,
  ],
  youngAdd: [
    (a, b) => `Kosta vidi ${n(a, SISMIS)}. Doleti još ${num(b)}. Koliko šišmiša vidi?`,
    (a, b) => `Lola ima ${n(a, KRISTAL)}. Nađe još ${num(b)}. Koliko kristala ima?`,
  ],
  youngSub: [
    (a, b) => `Kosta vidi ${n(a, SISMIS)}. Odleti ${num(b)}. Koliko ih ostane?`,
    (a, b) => `Lola ima ${n(a, KRISTAL)}. Izgubi ${num(b)}. Koliko joj ostane?`,
  ],
};

export const CAVE = {
  id: 'spilja',
  name: 'Špilja kostura',
  intro: 'Brrr, Špilja kostura! Velika kamena vrata imaju 8 brava. Svaki točan račun otvara jednu bravu. '
    + 'Kostur Kosta voli zagonetke sa skrivenim brojem!',
  youngIntro: 'Ovo je Špilja kostura. Svaki točan račun otvara jednu bravu na vratima!',
};

export const makeCaveTeller = () => makeTeller(STORIES);

// Kosta's riddle for a hidden number (minuend/subtrahend or an addend).
export function kostaRiddle(task, m) {
  if (task.op === '+') {
    return m.unknown === 'prvi'
      ? `Kostur Kosta kaže: „Mislio sam na jedan broj. Kad mu dodam ${num(task.b)}, dobijem ${num(task.answer)}. Koji je to broj?"`
      : `Kostur Kosta kaže: „Imao sam ${n(task.a, ZLATNIK)}. Dobio sam još nešto i sad imam ${num(task.answer)}. Koliko sam dobio?"`;
  }
  if (m.unknown === 'umanjenik') {
    return `Kostur Kosta kaže: „Mislio sam na jedan broj. Kad od njega oduzmem ${num(task.b)}, dobijem ${num(task.answer)}. `
      + 'Koji je to broj?"';
  }
  return `Kostur Kosta kaže: „Imao sam ${n(task.a, ZLATNIK)}. Nešto sam potrošio i ostalo mi je ${num(task.answer)}. `
    + 'Koliko sam potrošio?"';
}
