// Location "Luka Sidrište": story text wrapped around a subtraction task.
// Some templates name the smaller number first, so that setting up the task
// ("what is subtracted from what") takes real thought.

import { fmt, plural, pick, shuffle, NBSP } from '../util.js';

const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];
const KILOGRAM = ['kilogram', 'kilograma', 'kilograma'];
const METAR = ['metar', 'metra', 'metara'];

const ITEMS = ['Novo jedro', 'Bačva svježe vode', 'Kolut debelog užeta', 'Mjedeni dalekozor',
  'Brodski kompas', 'Sanduk dvopeka', 'Novo sidro', 'Velika gusarska zastava'];

const n = (x, forms) => `<b class="num">${fmt(x)}</b>${NBSP}${plural(x, forms)}`;

const TEMPLATES = [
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
];

export const PORT = {
  id: 'luka',
  name: 'Luka Sidrište',
  intro: 'Dobro došao u Luku Sidrište! Ovdje opremamo brod. Za svaki točan račun ukrcamo jednu stvar na brod.',
};

// Returns a function task -> story HTML that does not repeat a template until all were used.
export function makeStoryTeller() {
  let order = [];
  return task => {
    if (!order.length) order = shuffle([...TEMPLATES]);
    const text = order.pop()(task.a, task.b);
    return task.mode === 'mental' ? `<b>Brzi račun napamet!</b> ${text}` : text;
  };
}
