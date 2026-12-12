// Location "Otok blaga": the final dig for Brko's treasure.

import { fmt } from '../util.js';
import { makeTeller, n, num } from './teller.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const KANTA = ['kantu', 'kante', 'kanti'];
const KORAK = ['korak', 'koraka', 'koraka'];

const STORIES = {
  sub: [
    (a, b) => `Do blaga treba iskopati ${n(a, KANTA)} pijeska. Već smo iskopali ${n(b, KANTA)}. Koliko kanti još moramo iskopati?`,
    (a, b) => `Već smo iskopali ${n(b, KANTA)} pijeska, a do blaga ih treba iskopati ${fmt(a)}. Koliko kanti je još ostalo?`,
    (a, b) => `Od velike palme do križića ima ${n(a, KORAK)}. Prešli smo ${n(b, KORAK)}. Koliko koraka je još ostalo?`,
    (a, b) => `U Brkovom dnevniku piše da je u škrinji ${n(a, ZLATNIK)}. Krivonos je jednom ukrao ${n(b, ZLATNIK)}. Koliko je zlatnika ostalo?`,
    (a, b) => `Krivonos je ukrao ${n(b, ZLATNIK)} iz Brkove škrinje u kojoj je bilo ${n(a, ZLATNIK)}. Koliko je ostalo u škrinji?`,
    (a, b) => `Lola je s neba izbrojila ${n(a, KORAK)} do blaga. Mi smo već prešli ${n(b, KORAK)}. Koliko još trebamo hodati?`,
  ],
  add: [
    (a, b) => `Brko je zakopao ${n(a, ZLATNIK)}, a kasnije još ${n(b, ZLATNIK)}. Koliko je zlatnika ukupno zakopao?`,
    (a, b) => `Iskopali smo ${n(a, KANTA)} pijeska, a onda još ${n(b, KANTA)}. Koliko smo kanti iskopali?`,
    (a, b) => `Od palme do stijene ima ${n(a, KORAK)}, a od stijene do križića još ${n(b, KORAK)}. Koliko koraka je do blaga?`,
  ],
  youngAdd: [
    (a, b) => `Lola iskopa ${n(a, ZLATNIK)}. Pa iskopa još ${num(b)}. Koliko ih je iskopala?`,
    (a, b) => `Lola napravi ${n(a, KORAK)}. Pa još ${num(b)}. Koliko koraka je napravila?`,
  ],
  youngSub: [
    (a, b) => `Lola ima ${n(a, ZLATNIK)}. Krivonos uzme ${num(b)}. Koliko joj ostane?`,
    (a, b) => `Do blaga ima ${n(a, KORAK)}. Prešli smo ${num(b)}. Koliko je ostalo?`,
  ],
};

export const TREASURE = {
  id: 'blago',
  name: 'Otok blaga',
  intro: 'Stigli smo na Otok blaga! Ovdje je stari gusar Brko zakopao svoje blago. '
    + 'Svaki točan račun je jedan zamah lopatom. Ovdje dolaze svi zadaci koje znaš!',
  youngIntro: 'Ovo je Otok blaga! Svaki točan račun je jedan zamah lopatom. Kopamo do Brkovog blaga!',
};

export const makeTreasureTeller = () => makeTeller(STORIES);

// Brko's diary hides a number too.
export function brkoRiddle(task, m) {
  if (task.op === '+') {
    return m.unknown === 'prvi'
      ? `U Brkovom dnevniku piše: „Imao sam nešto zlatnika. Dobio sam još ${num(task.b)} i sad imam ${num(task.answer)}." Koliko je Brko imao na početku?`
      : `U Brkovom dnevniku piše: „Imao sam ${num(task.a)} zlatnika, a sad imam ${num(task.answer)}." Koliko je Brko dobio?`;
  }
  if (m.unknown === 'umanjenik') {
    return `U Brkovom dnevniku piše: „Od svog blaga dao sam ${num(task.b)} zlatnika i ostalo mi je ${num(task.answer)}." `
      + 'Koliko je Brko imao na početku?';
  }
  return `U Brkovom dnevniku piše: „Imao sam ${num(task.a)} zlatnika, a sad imam ${num(task.answer)}." `
    + 'Koliko je zlatnika Brko potrošio?';
}
