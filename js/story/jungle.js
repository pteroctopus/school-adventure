// Location "Otok papiga": jungle stories and Kokica's claims.

import { fmt } from '../util.js';
import { makeTeller, n, num } from './teller.js';

const BANANA = ['banana', 'banane', 'banana'];
const BANANU = ['bananu', 'banane', 'banana'];
const KORAK = ['korak', 'koraka', 'koraka'];
const PERO = ['pero', 'pera', 'pera'];
const KOKOS = ['kokos', 'kokosa', 'kokosa'];
const PAPIGU = ['papigu', 'papige', 'papiga'];

const STORIES = {
  sub: [
    (a, b) => `Na otoku raste ${n(a, BANANA)}. Majmuni su pojeli ${n(b, BANANA)}. Koliko je banana ostalo?`,
    (a, b) => `Majmuni su pojeli ${n(b, BANANA)}, a na otoku ih je raslo ${num(a)}. Koliko je banana ostalo?`,
    (a, b) => `Put do vrha vulkana dug je ${n(a, KORAK)}. Već smo prešli ${n(b, KORAK)}. Koliko koraka je još ostalo?`,
    (a, b) => `Prešli smo ${n(b, KORAK)}, a cijeli put do vodopada ima ${n(a, KORAK)}. Koliko koraka još moramo hodati?`,
    (a, b) => `Papige su skupile ${n(a, PERO)} za svoja gnijezda. Vjetar je odnio ${n(b, PERO)}. Koliko im je pera ostalo?`,
    (a, b) => `Na plaži je bilo ${n(a, KOKOS)}. Mornari su ukrcali ${n(b, KOKOS)} na brod. Koliko je kokosa ostalo na plaži?`,
  ],
  add: [
    (a, b) => `Majmuni su ubrali ${n(a, BANANU)}, a zatim još ${n(b, BANANU)}. Koliko banana imaju?`,
    (a, b) => `Do vodopada smo prešli ${n(a, KORAK)}, a od vodopada do vrha vulkana ima još ${n(b, KORAK)}. Koliko je koraka cijeli put?`,
    (a, b) => `Papige su skupile ${n(a, PERO)}, a sutradan još ${n(b, PERO)}. Koliko pera imaju za gnijezda?`,
    (a, b) => `Mornari su ukrcali ${n(a, KOKOS)}, a onda još ${n(b, KOKOS)}. Koliko je kokosa na brodu?`,
  ],
  youngAdd: [
    (a, b) => `Majmun ima ${n(a, BANANU)}. Nađe još ${num(b)}. Koliko banana sad ima?`,
    (a, b) => `Lola vidi ${n(a, PAPIGU)}. Doleti još ${num(b)}. Koliko papiga vidi?`,
  ],
  youngSub: [
    (a, b) => `Majmun ima ${n(a, BANANU)}. Pojede ${num(b)}. Koliko mu ostane?`,
    (a, b) => `Lola vidi ${n(a, PAPIGU)}. Odleti ${num(b)}. Koliko papiga ostane?`,
  ],
};

export const JUNGLE = {
  id: 'papige',
  name: 'Otok papiga',
  intro: 'Dobro došao na Otok papiga! Preko klanca moramo izgraditi most. Za svaki točan račun dobivamo jednu dasku. '
    + 'Pazi na papigu Kokicu: voli računati, ali često pogriješi!',
  youngIntro: 'Ovo je Otok papiga. Gradimo most! Pazi na papigu Kokicu, ona često pogriješi.',
};

export const makeJungleTeller = () => makeTeller(STORIES);

export function kokicaSays(task, claim, young) {
  const sum = `<b>${fmt(task.a)} ${task.op} ${fmt(task.b)} = ${fmt(claim)}</b>`;
  if (young) return `Kokica kaže: ${sum}. Je li u pravu? Ako nije, popravi.`;
  return `Papiga Kokica je izračunala: ${sum}. Je li u pravu? `
    + 'Ako nije, popravi krive znamenke. Ako jest, samo pritisni Provjeri.';
}
