// Location "Luka Sidrište": story text wrapped around a task. Some templates
// name the smaller number first, so setting up the task takes real thought.

import { pick } from '../util.js';
import { makeTeller, n, num } from './teller.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const KILOGRAM = ['kilogram', 'kilograma', 'kilograma'];
const METAR = ['metar', 'metra', 'metara'];
const BACVU = ['bačvu', 'bačve', 'bačvi'];

const ITEMS = ['Novo jedro', 'Bačva svježe vode', 'Kolut debelog užeta', 'Mjedeni dalekozor',
  'Brodski kompas', 'Sanduk dvopeka', 'Novo sidro', 'Velika gusarska zastava'];

const STORIES = {
  sub: [
    (a, b) => `Imaš ${n(a, ZLATNIK)}. ${pick(ITEMS)} košta ${n(b, ZLATNIK)}. Koliko ti zlatnika ostaje nakon kupnje?`,
    (a, b) => `${pick(ITEMS)} košta ${n(b, ZLATNIK)}. U škrinji imaš ${n(a, ZLATNIK)}. Koliko ti zlatnika ostaje nakon kupnje?`,
    (a, b) => `Brod može ponijeti ${n(a, KILOGRAM)} tereta. Već smo ukrcali ${n(b, KILOGRAM)}. Koliko još kilograma stane u brod?`,
    (a, b) => `Mornari su već ukrcali ${n(b, KILOGRAM)} tereta, a brod može ponijeti ${n(a, KILOGRAM)}. Koliko još kilograma stane u brod?`,
    (a, b) => `Do Otoka papiga ima ${n(a, METAR)} plovidbe. Već smo preplovili ${n(b, METAR)}. Koliko metara je još ostalo?`,
    (a, b) => `Preplovili smo ${n(b, METAR)}, a cijeli put do Otoka papiga dug je ${n(a, METAR)}. Koliko metara još moramo ploviti?`,
    (a, b) => `Stari gusar Brko zakopao je ${n(a, ZLATNIK)}. Mi smo već iskopali ${n(b, ZLATNIK)}. Koliko je zlatnika još pod zemljom?`,
    (a, b) => `Trgovac Šime traži ${n(a, ZLATNIK)} za mali čamac. Ti imaš samo ${n(b, ZLATNIK)}. Koliko zlatnika ti nedostaje?`,
    (a, b) => `Ti imaš ${n(b, ZLATNIK)}, a novi brodski top košta ${n(a, ZLATNIK)}. Koliko zlatnika ti još nedostaje?`,
    (a, b) => `U skladištu luke bilo je ${n(a, KILOGRAM)} brašna. Kuhari su odnijeli ${n(b, KILOGRAM)}. Koliko je kilograma brašna ostalo?`,
  ],
  add: [
    (a, b) => `Imaš ${n(a, ZLATNIK)}. Trgovac Šime ti plati ${n(b, ZLATNIK)} za prijevoz tereta. Koliko sad imaš?`,
    (a, b) => `Na brod smo ukrcali ${n(a, KILOGRAM)} tereta, a zatim još ${n(b, KILOGRAM)}. Koliko je kilograma tereta na brodu?`,
    (a, b) => `Do svjetionika smo preplovili ${n(a, METAR)}, a od svjetionika do Otoka papiga ima još ${n(b, METAR)}. Koliko je dug cijeli put?`,
    (a, b) => `U skladištu je bilo ${n(a, KILOGRAM)} brašna. Stigao je brod s još ${n(b, KILOGRAM)}. Koliko je sad brašna?`,
    (a, b) => `Novo jedro košta ${n(a, ZLATNIK)}, a novo sidro ${n(b, ZLATNIK)}. Koliko zlatnika trebaš za oboje?`,
  ],
  youngAdd: [
    (a, b) => `Lola ima ${n(a, ZLATNIK)}. Dobije još ${n(b, ZLATNIK)}. Koliko ih sad ima?`,
    (a, b) => `Lola vidi ${n(a, BACVU)}. Mornari donesu još ${num(b)}. Koliko bačvi sad vidi?`,
  ],
  youngSub: [
    (a, b) => `Lola ima ${n(a, ZLATNIK)}. Potroši ${num(b)}. Koliko joj ostane?`,
    (a, b) => `Lola vidi ${n(a, BACVU)}. Mornari odnesu ${num(b)}. Koliko bačvi ostane?`,
  ],
};

export const PORT = {
  id: 'luka',
  name: 'Luka Sidrište',
  intro: 'Dobro došao u Luku Sidrište! Ovdje opremamo brod. Za svaki točan račun ukrcamo jednu stvar na brod.',
  youngIntro: 'Ovo je luka. Za svaki točan račun ukrcamo jednu stvar na brod!',
};

export const makeStoryTeller = () => makeTeller(STORIES);
