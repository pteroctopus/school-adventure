import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SKILLS, analyze, makeTask, columnHint, borrowHint, borrowPlan, columnStep, fullSolution, mentalHint, parrotClaim, taskFromNumbers, missingNumber,
} from '../js/subjects/subtraction.js';
import { analyzeAdd, addStep, addHint } from '../js/subjects/addition.js';
import {
  newProgress, normalizeProgress, recordResult, pickSkill, borrowRequired, UNLOCK_STREAK,
} from '../js/progress.js';
import { fmt, plural } from '../js/util.js';

const RUNS = 400;

test('every skill produces valid tasks within one million', () => {
  for (const s of SKILLS) {
    for (let i = 0; i < RUNS; i++) {
      const t = makeTask(s.id);
      assert.ok(t.a <= 1000000 && t.b > 0 && t.b < t.a, `${s.id}: ${t.a} - ${t.b}`);
      assert.equal(t.answer, t.a - t.b);
      const digits = t.analysis.cols.slice().reverse().map(c => c.digit).join('');
      assert.equal(Number(digits), t.answer, `${s.id}: column digits`);
    }
  }
});

test('written tasks have a big subtrahend and result', () => {
  for (const id of ['bez', 'posudba', 'vise']) {
    for (let i = 0; i < RUNS; i++) {
      const t = makeTask(id);
      const len = String(t.a).length;
      assert.ok(String(t.b).length >= len - 1 && String(t.answer).length >= len - 1, `${id}: ${t.a} - ${t.b}`);
    }
  }
});

test('skills have the borrowing pattern they promise', () => {
  for (let i = 0; i < RUNS; i++) {
    assert.equal(makeTask('bez').analysis.borrows, 0);
    const p = makeTask('posudba').analysis;
    assert.ok(p.borrows >= 1 && p.borrows <= 2 && !p.crossesZero);
    const v = makeTask('vise').analysis;
    assert.ok(v.borrows >= 3 && !v.crossesZero);
    assert.ok(makeTask('nule').analysis.crossesZero);
    const m = makeTask('okrugli');
    assert.equal(m.a % m.unit, 0);
    assert.equal(m.b % m.unit, 0);
  }
});

test('analyze handles borrowing across zeros', () => {
  const x = analyze(1000000, 1);
  assert.equal(x.borrows, 6);
  assert.ok(x.crossesZero);
  assert.deepEqual(x.cols.map(c => c.digit), [9, 9, 9, 9, 9, 9, 0]);
});

test('hints and solutions render for every column', () => {
  const t = makeTask('milijun');
  for (let p = 0; p < t.analysis.cols.length; p++) {
    assert.ok(columnHint(t, p, 1).length > 10);
    assert.ok(columnHint(t, p, 2).length > 10);
    if (p > 0) assert.ok(borrowHint(t, p, 2).length > 10);
  }
  assert.ok(fullSolution(t).includes(fmt(t.answer)));
  const m = makeTask('okrugli');
  assert.ok(mentalHint(m, 2).includes(String(m.a / m.unit - m.b / m.unit)));
  assert.ok(fullSolution(m).includes(fmt(m.answer)));
});

test('ladder: bez opens after 2, then borrowing; round numbers never gate', () => {
  const prog = newProgress();
  assert.equal(recordResult(prog, 'bez', true), null);
  assert.equal(recordResult(prog, 'bez', true).id, 'posudba');
  assert.equal(prog.level, 1);
  for (let i = 0; i < UNLOCK_STREAK - 1; i++) assert.equal(recordResult(prog, 'posudba', true), null);
  recordResult(prog, 'posudba', false);
  assert.equal(prog.skills.posudba.streak, 0);
  for (let i = 0; i < 5; i++) assert.equal(recordResult(prog, 'okrugli', true), null);
  assert.equal(prog.level, 1);
  for (let i = 0; i < 200; i++) assert.ok(['bez', 'posudba', 'okrugli'].includes(pickSkill(prog)));
  assert.ok(borrowRequired(prog, 'posudba'));
  assert.ok(!borrowRequired(prog, 'bez'));
  assert.ok(!borrowRequired(prog, 'okrugli'));
});

test('old saves are mapped onto the new ladder', () => {
  const old = (level) => normalizeProgress({ level, skills: {} });
  assert.equal(old(0).level, 0);
  assert.equal(old(1).level, 1);
  assert.equal(old(2).level, 1);
  assert.equal(old(3).level, 2);
  assert.equal(old(5).level, 4);
});

test('Croatian plural forms', () => {
  const z = ['zlatnik', 'zlatnika', 'zlatnika'];
  const m = ['metar', 'metra', 'metara'];
  assert.equal(plural(1, z), 'zlatnik');
  assert.equal(plural(21, m), 'metar');
  assert.equal(plural(11, m), 'metara');
  assert.equal(plural(3, m), 'metra');
  assert.equal(plural(13, m), 'metara');
  assert.equal(plural(124, m), 'metra');
  assert.equal(plural(500, m), 'metara');
  assert.equal(fmt(1000000), '1 000 000');
});

const taskOf = (a, b) => ({ a, b, answer: a - b, mode: 'column', analysis: analyze(a, b) });

test('borrow plan follows decomposition: lender minus 1, zeros in a chain become 9', () => {
  assert.deepEqual(borrowPlan(taskOf(52, 27)), { 1: 4 });
  assert.deepEqual(borrowPlan(taskOf(400000, 123456)), { 1: 9, 2: 9, 3: 9, 4: 9, 5: 3 });
  assert.deepEqual(borrowPlan(taskOf(1000000, 1)), { 1: 9, 2: 9, 3: 9, 4: 9, 5: 9, 6: 0 });
  assert.deepEqual(borrowPlan(taskOf(58742, 23521)), {});
});

test('column steps use the decomposed top digit', () => {
  const cols = analyze(312, 49).cols;
  assert.equal(columnStep(cols[0]), '2 je manje od 9, pa posudi 1 od susjeda lijevo; 12 − 9 = 3');
  assert.equal(columnStep(cols[1]),
    '1 je sada 0 jer smo od njega posudili; 0 je manje od 4, pa posudi 1 od susjeda lijevo; 10 − 4 = 6');
  assert.equal(columnStep(cols[2]), '3 je sada 2 jer smo od njega posudili; ostaje 2');
  const zero = analyze(400, 123).cols[1];
  assert.ok(columnStep(zero).endsWith('9 − 2 = 7'));
});

test('Kokica: a wrong claim differs from the answer and keeps its length', () => {
  for (const id of ['posudba', 'vise', 'nule', 'milijun', 'bez']) {
    for (let i = 0; i < RUNS; i++) {
      const t = makeTask(id);
      const { claim, right } = parrotClaim(t);
      if (right) assert.equal(claim, t.answer);
      else {
        assert.notEqual(claim, t.answer, `${id}: ${t.a} - ${t.b}`);
        assert.equal(String(claim).length, String(t.answer).length, `${id}: ${t.a} - ${t.b} claim ${claim}`);
      }
    }
  }
});

test('addition used for checking: columns and carries', () => {
  const cols = analyzeAdd(177238, 116983);
  assert.equal(Number(cols.slice().reverse().map(c => c.digit).join('')), 294221);
  assert.deepEqual(cols.map(c => c.carryOut), [1, 1, 1, 1, 0, 0]);
  assert.ok(addStep(cols[1]).includes('3 + 8 + 1 = 12'));
  assert.ok(addHint(177238, 116983, 0, 2).includes('8 + 3 = 11'));
});

test('taskFromNumbers builds a tribute task', () => {
  const t = taskFromNumbers(494500, 74800, 'Danak');
  assert.equal(t.answer, 419700);
  assert.equal(t.skill.name, 'Danak');
});

test('hidden number: the chosen operation gives the hidden number', () => {
  for (let i = 0; i < RUNS; i++) {
    const t = makeTask('vise');
    const m = missingNumber(t);
    const value = m.op === '+' ? m.x + m.y : m.x - m.y;
    assert.equal(value, m.answer);
    assert.equal(m.unknown === 'umanjenik' ? t.a : t.b, m.answer);
  }
});
