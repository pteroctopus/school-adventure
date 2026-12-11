// Location "Otok papiga": jungle stories and Kokica's claims.

import { fmt, plural, shuffle, NBSP } from '../util.js';

const BANANA = ['banana', 'banane', 'banana'];
const KORAK = ['korak', 'koraka', 'koraka'];
const PERO = ['pero', 'pera', 'pera'];
const KOKOS = ['kokos', 'kokosa', 'kokosa'];

const n = (x, forms) => `<b class="num">${fmt(x)}</b>${NBSP}${plural(x, forms)}`;
const num = x => `<b class="num">${fmt(x)}</b>`;

const TEMPLATES = [
  (a, b) => `Na otoku raste ${n(a, BANANA)}. Majmuni su pojeli ${n(b, BANANA)}. Koliko je banana ostalo?`,
  (a, b) => `Majmuni su pojeli ${n(b, BANANA)}, a na otoku ih je raslo ${num(a)}. Koliko je banana ostalo?`,
  (a, b) => `Put do vrha vulkana dug je ${n(a, KORAK)}. Već smo prešli ${n(b, KORAK)}. Koliko koraka je još ostalo?`,
  (a, b) => `Prešli smo ${n(b, KORAK)}, a cijeli put do vodopada ima ${n(a, KORAK)}. Koliko koraka još moramo hodati?`,
  (a, b) => `Papige su skupile ${n(a, PERO)} za svoja gnijezda. Vjetar je odnio ${n(b, PERO)}. Koliko im je pera ostalo?`,
  (a, b) => `Na plaži je bilo ${n(a, KOKOS)}. Mornari su ukrcali ${n(b, KOKOS)} na brod. Koliko je kokosa ostalo na plaži?`,
];

export const JUNGLE = {
  id: 'papige',
  name: 'Otok papiga',
  intro: 'Dobro došao na Otok papiga! Preko klanca moramo izgraditi most. Za svaki točan račun dobivamo jednu dasku. '
    + 'Pazi na papigu Kokicu: voli računati, ali često pogriješi!',
};

export function makeJungleTeller() {
  let order = [];
  return task => {
    if (!order.length) order = shuffle([...TEMPLATES]);
    const text = order.pop()(task.a, task.b);
    return task.mode === 'mental' ? `<b>Brzi račun napamet!</b> ${text}` : text;
  };
}

export function kokicaSays(task, claim) {
  return `Papiga Kokica je izračunala: <b>${fmt(task.a)} − ${fmt(task.b)} = ${fmt(claim)}</b>. Je li u pravu? `
    + 'Ako nije, popravi krive znamenke. Ako jest, samo pritisni Provjeri.';
}
