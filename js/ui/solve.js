// One place that knows, for any task, which widget to show and how to hint
// and explain it: mental (small or round numbers), column addition, column
// subtraction.

import { ColumnInput, AdditionInput, MentalInput } from './inputs.js';
import { columnHint, borrowHint, fullSolution, roundHint, roundSolution } from '../subjects/subtraction.js';
import { addHint, addSolution } from '../subjects/addition.js';
import { smallHint, smallSteps } from '../subjects/mental.js';
import { fmt } from '../util.js';

export function makeWidget(root, task, { requireBorrow = false, prefill = null } = {}) {
  if (task.mode === 'mental') return new MentalInput(root, task, { prefill });
  if (task.op === '+') return new AdditionInput(root, task.a, task.b, { prefill });
  return new ColumnInput(root, task, { requireBorrow, prefill });
}

export function hintFor(task, result, level) {
  if (task.mode === 'mental') return task.small ? smallHint(task, level) : roundHint(task, level);
  if (task.op === '+') return addHint(task.a, task.b, result.focus.p, level);
  return result.focus.kind === 'mark'
    ? borrowHint(task, result.focus.p, level)
    : columnHint(task, result.focus.p, level);
}

export function solutionFor(task) {
  if (task.mode === 'mental') return task.small ? smallSteps(task) : roundSolution(task);
  if (task.op === '+') return addSolution(task.a, task.b);
  return fullSolution(task);
}

export function sumText(task) {
  return `${fmt(task.a)} ${task.op} ${fmt(task.b)} = <b>${fmt(task.answer)}</b>`;
}

export function helpText(task, prefill = null) {
  if (task.mode === 'mental') {
    return prefill === null ? 'Upiši rezultat i pritisni Enter.'
      : 'Ako Kokica nije u pravu, upiši točan broj. Ako jest, samo pritisni Enter.';
  }
  if (prefill !== null) return 'Klikni krivu znamenku i upiši točnu. Enter = provjeri.';
  if (task.op === '+') return 'Zbrajaj zdesna nalijevo. Prijenos možeš zapisati u kućicu iznad (strelica ↑). Enter = provjeri.';
  return 'Upisuj znamenke zdesna nalijevo. Posuđivanje: klikni kućicu iznad znamenke (ili strelica ↑) i upiši novu znamenku. Enter = provjeri.';
}
