// Picks a story for a task: by operation, and short and simple for small
// exercises (children just learning to read). No template repeats until all
// of its kind were used.

import { fmt, plural, shuffle, NBSP } from '../util.js';

export const n = (x, forms) => `<b class="num">${fmt(x)}</b>${NBSP}${plural(x, forms)}`;
export const num = x => `<b class="num">${fmt(x)}</b>`;

export function makeTeller(stories) {
  const order = {};
  return (task, young) => {
    const key = young ? (task.op === '+' ? 'youngAdd' : 'youngSub') : (task.op === '+' ? 'add' : 'sub');
    if (!order[key]?.length) order[key] = shuffle([...stories[key]]);
    const text = order[key].pop()(task.a, task.b);
    return !young && task.mode === 'mental' ? `<b>Brzi račun napamet!</b> ${text}` : text;
  };
}
