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
import { TRACKS, trackById, makeTrackTask, skillInfo } from '../js/subjects/tracks.js';

const ODU = trackById('odu1m');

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
  const prog = newProgress(ODU);
  assert.equal(recordResult(prog, ODU, 'bez', true), null);
  assert.equal(recordResult(prog, ODU, 'bez', true), 'posudba');
  assert.equal(prog.level, 1);
  for (let i = 0; i < UNLOCK_STREAK - 1; i++) assert.equal(recordResult(prog, ODU, 'posudba', true), null);
  recordResult(prog, ODU, 'posudba', false);
  assert.equal(prog.skills.posudba.streak, 0);
  for (let i = 0; i < 5; i++) assert.equal(recordResult(prog, ODU, 'okrugli', true), null);
  assert.equal(prog.level, 1);
  for (let i = 0; i < 200; i++) assert.ok(['bez', 'posudba', 'okrugli'].includes(pickSkill(prog, ODU)));
  assert.ok(borrowRequired(prog, ODU, 'posudba'));
  assert.ok(!borrowRequired(prog, ODU, 'bez'));
  assert.ok(!borrowRequired(prog, ODU, 'okrugli'));
});

test('old saves are mapped onto the new ladder', () => {
  const old = (level) => normalizeProgress({ level, skills: {} }, ODU);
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

test('every track can make tasks for all its skills, with correct answers', () => {
  assert.equal(TRACKS.length, 12);
  for (const t of TRACKS) {
    for (const id of [...t.ladder, ...t.side]) {
      assert.ok(skillInfo(id), `${t.id}: ${id}`);
      for (let i = 0; i < 200; i++) {
        const task = makeTrackTask(id);
        assert.ok(t.ops.includes(task.op), `${id} op`);
        assert.equal(task.answer, task.op === '+' ? task.a + task.b : task.a - task.b);
        assert.ok(task.answer >= 0, `${id}: ${task.a} ${task.op} ${task.b}`);
      }
    }
  }
});

test('small ranges stay in range and respect crossing', () => {
  for (let i = 0; i < RUNS; i++) {
    const z5 = makeTrackTask('z10a'); assert.ok(z5.answer <= 5);
    const z10 = makeTrackTask('z10b'); assert.ok(z10.answer >= 6 && z10.answer <= 10);
    const o10 = makeTrackTask('o10b'); assert.ok(o10.a <= 10);
    const zb = makeTrackTask('z20a'); assert.ok(zb.answer <= 19 && (zb.a % 10) + (zb.b % 10) <= 9);
    const zc = makeTrackTask('z20b'); assert.ok(zc.answer > 10 && zc.a < 10 && zc.b < 10);
    const ob = makeTrackTask('o20a'); assert.ok(ob.answer >= 10);
    const oc = makeTrackTask('o20b'); assert.ok(oc.answer < 10 && oc.a > 10);
    const z100b = makeTrackTask('z100b'); assert.ok((z100b.a % 10) + (z100b.b % 10) <= 9 && z100b.answer < 100);
    const z100c = makeTrackTask('z100c'); assert.ok((z100c.a % 10) + (z100c.b % 10) >= 10 && z100c.answer < 100);
    const o100c = makeTrackTask('o100c'); assert.ok(o100c.a % 10 < o100c.b % 10);
  }
});

test('written addition skills have the promised carries and stay within a million', () => {
  const carries = t => analyzeAdd(t.a, t.b).reduce((n, c) => n + c.carryOut, 0);
  for (let i = 0; i < RUNS; i++) {
    assert.equal(carries(makeTrackTask('zbez')), 0);
    const p = carries(makeTrackTask('zprijenos')); assert.ok(p >= 1 && p <= 2);
    assert.ok(carries(makeTrackTask('zvise')) >= 3);
    const m = makeTrackTask('zmilijun'); assert.ok(m.answer <= 1000000 && carries(m) >= 4);
  }
});

test('mix tracks interleave addition and subtraction', () => {
  const mix = trackById('mix10');
  assert.deepEqual(mix.ladder, ['z10a', 'o10a', 'z10b', 'o10b']);
  assert.deepEqual(trackById('mix1m').side, ['zokrugli', 'okrugli']);
});

test('small-number hints, claims and hidden numbers', async () => {
  const { smallHint, smallSteps, smallClaim, smallMissing, smallMissingHint } = await import('../js/subjects/mental.js');
  for (const id of ['z10a', 'z10b', 'o10a', 'o10b', 'z20a', 'z20b', 'o20a', 'o20b', 'z100a', 'z100b', 'z100c', 'o100a', 'o100b', 'o100c']) {
    for (let i = 0; i < 100; i++) {
      const t = makeTrackTask(id);
      assert.ok(smallHint(t, 1).length > 5);
      assert.ok(smallSteps(t).includes(`<b>${t.answer}</b>`), `${id}: ${smallSteps(t)}`);
      const { claim, right } = smallClaim(t);
      assert.ok(claim >= 0 && (right ? claim === t.answer : claim !== t.answer));
      const m = smallMissing(t);
      assert.equal(m.answer, m.unknown === 'prvi' ? t.a : t.b);
      assert.ok(smallMissingHint(t, m, 2).includes(`<b>${m.answer}</b>`));
    }
  }
});

test('addition claims and hidden addends', async () => {
  const { additionClaim, addMissing } = await import('../js/subjects/addition.js');
  for (const id of ['zbez', 'zprijenos', 'zvise', 'zmilijun']) {
    for (let i = 0; i < RUNS; i++) {
      const t = makeTrackTask(id);
      const { claim, right } = additionClaim(t);
      if (right) assert.equal(claim, t.answer);
      else {
        assert.notEqual(claim, t.answer);
        assert.equal(String(claim).length, String(t.answer).length);
      }
      const m = addMissing(t);
      assert.equal(m.x - m.y, m.answer);
    }
  }
});
