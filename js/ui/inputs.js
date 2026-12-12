// Answer widgets. All share one interface:
//   handleKey(event) -> true if the key was used
//   check()          -> { status: 'ok' | 'wrong' | 'incomplete' | ..., ... }
//   markWrong(result), reveal(), lock()

import { fmt } from '../util.js';
import { borrowPlan } from '../subjects/subtraction.js';
import { analyzeAdd } from '../subjects/addition.js';

const isDigit = key => /^[0-9]$/.test(key);

// Buttons inside the widgets must never take keyboard focus: Enter would press them.
function noFocus(elements) {
  elements.forEach(el => el.addEventListener('mousedown', e => e.preventDefault()));
}

// Written subtraction in columns. The result is typed right to left. Above
// the minuend the pupil writes the new value of every digit he borrows from
// (decomposition method); that digit is then crossed out and its right
// neighbour gets a small 1 in front.
export class ColumnInput {
  constructor(root, task, { requireBorrow = false, prefill = null } = {}) {
    this.root = root;
    this.task = task;
    this.W = String(task.a).length;
    this.L = String(task.answer).length;
    this.topDigits = String(task.a).split('').reverse().map(Number);
    this.plan = borrowPlan(task);
    this.requireBorrow = requireBorrow && Object.keys(this.plan).length > 0;
    this.vals = Array(this.W).fill('');
    if (prefill !== null) {
      const str = String(prefill);
      this.vals = this.vals.map((_, p) => str[str.length - 1 - p] ?? '');
    }
    this.marks = Array(this.W).fill('');
    this.wrong = new Set();
    this.wrongMarks = new Set();
    this.askMarks = new Set();
    this.cursor = { row: 'result', p: 0 };
    this.origin = 0;
    this.locked = false;
    this.revealed = false;
    this.build();
  }

  // Cell markup for columns p = W-1 .. 0 (left to right).
  row(cls, cell) {
    let html = `<div class="row ${cls}"><span class="cell sign">${cls === 'bottom' ? '−' : ''}</span>`;
    for (let p = this.W - 1; p >= 0; p--) html += cell(p, p % 3 === 0 && p > 0 ? ' g' : '');
    return html + '</div>';
  }

  build() {
    const b = String(this.task.b);
    const bottomAt = p => b[b.length - 1 - p] ?? '';
    this.root.innerHTML = `
      <div class="columns">
        ${this.row('borrow', (p, g) => (p === 0
          ? `<span class="cell${g}"></span>`
          : `<button class="cell mark${g}" data-p="${p}" tabindex="-1" title="Posuđujem od ove znamenke"></button>`))}
        ${this.row('top', (p, g) => `<span class="cell digit${g}" data-p="${p}"><span class="pre"></span><span class="d">${this.topDigits[p]}</span></span>`)}
        ${this.row('bottom', (p, g) => `<span class="cell digit${g}">${bottomAt(p)}</span>`)}
        <div class="rule"></div>
        ${this.row('result', (p, g) => `<button class="cell answer${g}" data-p="${p}" tabindex="-1"></button>`)}
      </div>`;
    this.answerCells = [...this.root.querySelectorAll('.answer')];
    this.markCells = [...this.root.querySelectorAll('.mark')];
    this.topCells = [...this.root.querySelectorAll('.row.top .digit')];
    noFocus([...this.answerCells, ...this.markCells]);
    this.answerCells.forEach(el => el.addEventListener('click', () => {
      if (this.locked) return;
      this.cursor = { row: 'result', p: Number(el.dataset.p) };
      this.update();
    }));
    this.markCells.forEach(el => el.addEventListener('click', () => {
      if (this.locked) return;
      const p = Number(el.dataset.p);
      this.cursor = { row: 'borrow', p };
      this.origin = p - 1;
      this.update();
    }));
    this.update();
  }

  update() {
    const at = (row, p) => !this.locked && this.cursor.row === row && this.cursor.p === p;
    for (const el of this.answerCells) {
      const p = Number(el.dataset.p);
      el.textContent = this.vals[p];
      el.classList.toggle('active', at('result', p));
      el.classList.toggle('wrong', this.wrong.has(p));
      el.classList.toggle('revealed', this.revealed);
    }
    for (const el of this.markCells) {
      const p = Number(el.dataset.p);
      el.textContent = this.marks[p];
      el.classList.toggle('filled', this.marks[p] !== '');
      el.classList.toggle('active', at('borrow', p));
      el.classList.toggle('wrong', this.wrongMarks.has(p));
      el.classList.toggle('ask', this.askMarks.has(p));
      el.classList.toggle('revealed', this.revealed && this.marks[p] !== '');
    }
    for (const el of this.topCells) {
      const p = Number(el.dataset.p);
      const lends = this.marks[p] !== '';
      // A 0 that lent shows 9 above it, so it needs no small 1 of its own.
      const getsOne = p + 1 < this.W && this.marks[p + 1] !== '' && !(this.topDigits[p] === 0 && lends);
      el.classList.toggle('struck', lends);
      el.querySelector('.pre').textContent = getsOne ? '1' : '';
    }
  }

  handleKey(e) {
    if (this.locked) return false;
    const { row, p } = this.cursor;
    const W = this.W;
    if (isDigit(e.key)) {
      if (row === 'borrow') {
        this.marks[p] = e.key;
        this.wrongMarks.delete(p);
        this.askMarks.delete(p);
        this.cursor = { row: 'result', p: Math.max(0, this.origin) };
      } else {
        this.vals[p] = e.key;
        this.wrong.delete(p);
        if (p < W - 1) this.cursor = { row, p: p + 1 };
      }
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      if (row === 'borrow') {
        this.marks[p] = '';
        this.wrongMarks.delete(p);
      } else {
        let q = p;
        if (e.key === 'Backspace' && this.vals[q] === '' && q > 0) q--;
        this.vals[q] = '';
        this.wrong.delete(q);
        this.cursor = { row, p: q };
      }
    } else if (e.key === 'ArrowUp') {
      if (row === 'result' && p + 1 < W) {
        this.origin = p;
        this.cursor = { row: 'borrow', p: p + 1 };
      }
    } else if (e.key === 'ArrowDown') {
      if (row === 'borrow') this.cursor = { row: 'result', p: Math.max(0, this.origin) };
    } else if (e.key === 'ArrowLeft') {
      this.cursor = { row, p: Math.min(W - 1, p + 1) };
    } else if (e.key === 'ArrowRight') {
      this.cursor = { row, p: Math.max(row === 'borrow' ? 1 : 0, p - 1) };
    } else {
      return false;
    }
    this.update();
    return true;
  }

  check() {
    const ans = String(this.task.answer);
    const L = this.L;
    const filled = this.vals.map(v => v !== '');
    if (!filled.some(Boolean)) return { status: 'incomplete', reason: 'empty' };
    const leftmost = filled.lastIndexOf(true);
    for (let p = 0; p < leftmost; p++) {
      if (!filled[p]) return { status: 'incomplete', reason: 'gap' };
    }
    const wrong = [];
    for (let p = 0; p < this.W; p++) {
      const v = this.vals[p];
      if (p < L ? v !== ans[L - 1 - p] : v !== '' && v !== '0') wrong.push(p);
    }
    const wrongMarks = [];
    const missing = [];
    for (let p = 1; p < this.W; p++) {
      const v = this.marks[p];
      const expected = this.plan[p];
      // Leading digit that drops to 0 (1 000 000 − ...): writing nothing is fine too.
      const optional = expected === 0 && p >= L;
      if (expected === undefined) {
        if (v !== '') wrongMarks.push(p);
      } else if (v === '') {
        if (this.requireBorrow && !optional) missing.push(p);
      } else if (v !== String(expected)) {
        wrongMarks.push(p);
      }
    }
    if (!wrong.length && !wrongMarks.length) {
      return missing.length ? { status: 'missingBorrow', missing } : { status: 'ok' };
    }
    // Hint at the right-most problem; a wrong borrow belongs to the column it lent to.
    const candidates = [
      ...wrongMarks.map(p => ({ kind: 'mark', p, key: p - 1 })),
      ...wrong.map(p => ({ kind: 'result', p, key: p })),
    ].sort((x, y) => x.key - y.key || (x.kind === 'mark' ? -1 : 1));
    return { status: 'wrong', wrong, wrongMarks, focus: candidates[0] };
  }

  markWrong(result) {
    this.wrong = new Set(result.wrong);
    this.wrongMarks = new Set(result.wrongMarks);
    const f = result.focus;
    if (f.kind === 'mark') {
      this.cursor = { row: 'borrow', p: f.p };
      this.origin = f.p - 1;
    } else {
      this.cursor = { row: 'result', p: f.p };
    }
    this.update();
  }

  askForBorrow(missing) {
    this.askMarks = new Set(missing);
    const p = Math.min(...missing);
    this.cursor = { row: 'borrow', p };
    this.origin = p - 1;
    this.update();
  }

  reveal() {
    const ans = String(this.task.answer);
    this.vals = this.vals.map((_, p) => ans[ans.length - 1 - p] ?? '');
    this.marks = this.marks.map((_, p) => (p in this.plan ? String(this.plan[p]) : ''));
    this.wrong.clear();
    this.wrongMarks.clear();
    this.askMarks.clear();
    this.revealed = true;
    this.lock();
  }

  lock() {
    this.locked = true;
    this.update();
  }
}

// Column addition (checking a subtraction). Carry boxes above are a free
// scratch aid: typed like borrow marks but not checked.
export class AdditionInput {
  constructor(root, a, b, { prefill = null } = {}) {
    this.a = a;
    this.b = b;
    this.sum = a + b;
    this.W = String(this.sum).length;
    this.cols = analyzeAdd(a, b);
    this.vals = Array(this.W).fill('');
    if (prefill !== null) {
      const str = String(prefill);
      this.vals = this.vals.map((_, p) => str[str.length - 1 - p] ?? '');
    }
    this.carry = Array(this.W).fill('');
    this.wrong = new Set();
    this.cursor = { row: 'result', p: 0 };
    this.origin = 0;
    this.locked = false;
    this.revealed = false;
    const digitAt = (n, p) => { const s = String(n); return s[s.length - 1 - p] ?? ''; };
    const row = (cls, cell) => {
      let html = `<div class="row ${cls}"><span class="cell sign">${cls === 'bottom' ? '+' : ''}</span>`;
      for (let p = this.W - 1; p >= 0; p--) html += cell(p, p % 3 === 0 && p > 0 ? ' g' : '');
      return html + '</div>';
    };
    root.innerHTML = `
      <div class="columns addition">
        ${row('borrow', (p, g) => (p === 0 ? `<span class="cell${g}"></span>`
          : `<button class="cell mark carry${g}" data-p="${p}" tabindex="-1" title="Prijenos"></button>`))}
        ${row('top', (p, g) => `<span class="cell digit${g}">${digitAt(a, p)}</span>`)}
        ${row('bottom', (p, g) => `<span class="cell digit${g}">${digitAt(b, p)}</span>`)}
        <div class="rule"></div>
        ${row('result', (p, g) => `<button class="cell answer${g}" data-p="${p}" tabindex="-1"></button>`)}
      </div>`;
    this.answerCells = [...root.querySelectorAll('.answer')];
    this.markCells = [...root.querySelectorAll('.mark')];
    noFocus([...this.answerCells, ...this.markCells]);
    this.answerCells.forEach(el => el.addEventListener('click', () => {
      if (this.locked) return;
      this.cursor = { row: 'result', p: Number(el.dataset.p) };
      this.update();
    }));
    this.markCells.forEach(el => el.addEventListener('click', () => {
      if (this.locked) return;
      const p = Number(el.dataset.p);
      this.cursor = { row: 'borrow', p };
      this.origin = p - 1;
      this.update();
    }));
    this.update();
  }

  update() {
    const at = (r, p) => !this.locked && this.cursor.row === r && this.cursor.p === p;
    for (const el of this.answerCells) {
      const p = Number(el.dataset.p);
      el.textContent = this.vals[p];
      el.classList.toggle('active', at('result', p));
      el.classList.toggle('wrong', this.wrong.has(p));
      el.classList.toggle('revealed', this.revealed);
    }
    for (const el of this.markCells) {
      const p = Number(el.dataset.p);
      el.textContent = this.carry[p];
      el.classList.toggle('filled', this.carry[p] !== '');
      el.classList.toggle('active', at('borrow', p));
    }
  }

  handleKey(e) {
    if (this.locked) return false;
    const { row, p } = this.cursor;
    if (isDigit(e.key)) {
      if (row === 'borrow') {
        this.carry[p] = e.key;
        this.cursor = { row: 'result', p: Math.max(0, this.origin) };
      } else {
        this.vals[p] = e.key;
        this.wrong.delete(p);
        if (p < this.W - 1) this.cursor = { row, p: p + 1 };
      }
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      if (row === 'borrow') {
        this.carry[p] = '';
      } else {
        let q = p;
        if (e.key === 'Backspace' && this.vals[q] === '' && q > 0) q--;
        this.vals[q] = '';
        this.wrong.delete(q);
        this.cursor = { row, p: q };
      }
    } else if (e.key === 'ArrowUp') {
      if (row === 'result' && p + 1 < this.W) {
        this.origin = p;
        this.cursor = { row: 'borrow', p: p + 1 };
      }
    } else if (e.key === 'ArrowDown') {
      if (row === 'borrow') this.cursor = { row: 'result', p: Math.max(0, this.origin) };
    } else if (e.key === 'ArrowLeft') {
      this.cursor = { row, p: Math.min(this.W - 1, p + 1) };
    } else if (e.key === 'ArrowRight') {
      this.cursor = { row, p: Math.max(row === 'borrow' ? 1 : 0, p - 1) };
    } else {
      return false;
    }
    this.update();
    return true;
  }

  check() {
    const ans = String(this.sum);
    const typed = this.vals.slice().reverse().join('');
    // Subtracted instead of added (the step before was a subtraction).
    if (/^\d+$/.test(typed) && this.a !== this.b && Number(typed) === Math.abs(this.a - this.b)) {
      return { status: 'subtracted' };
    }
    const filled = this.vals.map(v => v !== '');
    if (!filled.some(Boolean)) return { status: 'incomplete', reason: 'empty' };
    const leftmost = filled.lastIndexOf(true);
    for (let p = 0; p < leftmost; p++) if (!filled[p]) return { status: 'incomplete', reason: 'gap' };
    const wrong = [];
    for (let p = 0; p < this.W; p++) if (this.vals[p] !== (ans[ans.length - 1 - p] ?? '')) wrong.push(p);
    return wrong.length ? { status: 'wrong', wrong, focus: { kind: 'result', p: Math.min(...wrong) } } : { status: 'ok' };
  }

  markWrong(result) {
    this.wrong = new Set(result.wrong);
    this.cursor = { row: 'result', p: result.focus.p };
    this.update();
  }

  reveal() {
    const ans = String(this.sum);
    this.vals = this.vals.map((_, p) => ans[ans.length - 1 - p]);
    this.carry = this.carry.map((_, p) => (p > 0 && this.cols[p].carryIn ? '1' : ''));
    this.wrong.clear();
    this.revealed = true;
    this.lock();
  }

  lock() {
    this.locked = true;
    this.update();
  }
}

// Word problem set-up: the pupil types the two numbers from the story, the
// minuend on top and the subtrahend below, before solving in columns.
export class SetupInput {
  constructor(root, task) {
    this.task = task;
    this.vals = { top: '', bottom: '' };
    this.field = 'top';
    this.wrong = new Set();
    this.locked = false;
    root.innerHTML = `
      <div class="setup">
        <div class="setup-row"><span class="sign"></span><button class="setup-box" data-f="top" tabindex="-1"></button></div>
        <div class="setup-row"><span class="sign">${task.op ?? '−'}</span><button class="setup-box" data-f="bottom" tabindex="-1"></button></div>
        <div class="rule"></div>
        <div class="setup-row"><span class="sign"></span><span class="setup-box ghost">?</span></div>
      </div>`;
    this.boxes = [...root.querySelectorAll('.setup-box[data-f]')];
    noFocus(this.boxes);
    this.boxes.forEach(el => el.addEventListener('click', () => {
      if (this.locked) return;
      this.field = el.dataset.f;
      this.update();
    }));
    this.update();
  }

  update() {
    for (const el of this.boxes) {
      const f = el.dataset.f;
      el.textContent = this.vals[f] ? fmt(this.vals[f]) : '';
      el.classList.toggle('active', !this.locked && this.field === f);
      el.classList.toggle('wrong', this.wrong.has(f));
      el.classList.toggle('revealed', this.locked);
    }
  }

  // Enter on the top number moves down instead of checking.
  wantsEnter() {
    return !this.locked && this.field === 'top' && this.vals.bottom === '';
  }

  handleKey(e) {
    if (this.locked) return false;
    const f = this.field;
    if (isDigit(e.key)) {
      if (this.vals[f].length >= 7 || (this.vals[f] === '' && e.key === '0')) return true;
      this.vals[f] += e.key;
      this.wrong.delete(f);
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      this.vals[f] = this.vals[f].slice(0, -1);
      this.wrong.delete(f);
    } else if (e.key === 'ArrowDown' || e.key === 'Tab' || e.key === 'Enter') {
      this.field = 'bottom';
    } else if (e.key === 'ArrowUp') {
      this.field = 'top';
    } else {
      return false;
    }
    this.update();
    return true;
  }

  check() {
    const { top, bottom } = this.vals;
    if (!top || !bottom) return { status: 'incomplete', reason: 'setup' };
    const a = Number(top);
    const b = Number(bottom);
    if (a === this.task.a && b === this.task.b) return { status: 'ok' };
    if (a === this.task.b && b === this.task.a) return this.task.op === '+' ? { status: 'ok' } : { status: 'swapped' };
    const wrong = [];
    if (a !== this.task.a) wrong.push('top');
    if (b !== this.task.b) wrong.push('bottom');
    return { status: 'wrong', wrong };
  }

  markWrong(result) {
    this.wrong = new Set(result.status === 'swapped' ? ['top', 'bottom'] : result.wrong);
    this.field = this.wrong.has('top') ? 'top' : 'bottom';
    this.update();
  }

  reveal() {
    this.vals = { top: String(this.task.a), bottom: String(this.task.b) };
    this.wrong.clear();
    this.lock();
  }

  lock() {
    this.locked = true;
    this.update();
  }
}

// A single number typed from memory. By default the task is shown as
// "a op b = [box]"; `template` (with %BOX%) shows other layouts, e.g. a hidden
// number "3 + [box] = 7", and `answer` then says what the box must hold.
export class MentalInput {
  constructor(root, task, { prefill = null, template = null, answer = null } = {}) {
    this.task = task;
    this.answer = answer ?? task.answer;
    this.value = prefill === null ? '' : String(prefill);
    // Kokica's number is replaced by the first digit typed, not appended to.
    this.replaceNext = prefill !== null;
    this.locked = false;
    const tpl = template ?? `${fmt(task.a)} ${task.op ?? '−'} ${fmt(task.b)} = %BOX%`;
    root.innerHTML = `<div class="mental">${tpl.replace('%BOX%', '<span class="mental-box active"></span>')}</div>`;
    this.box = root.querySelector('.mental-box');
    this.update();
  }

  update() {
    this.box.textContent = this.value ? fmt(this.value) : '';
    this.box.classList.toggle('active', !this.locked);
  }

  handleKey(e) {
    if (this.locked) return false;
    if (isDigit(e.key)) {
      if (this.value.length >= 7) return true;
      // A lone 0 is a valid answer (5 − 5); typing on replaces it.
      this.value = this.replaceNext || this.value === '0' ? e.key : this.value + e.key;
    } else if (e.key === 'Backspace' || e.key === 'Delete') {
      this.value = this.replaceNext ? '' : this.value.slice(0, -1);
    } else {
      return false;
    }
    this.replaceNext = false;
    this.box.classList.remove('wrong');
    this.update();
    return true;
  }

  check() {
    if (!this.value) return { status: 'incomplete', reason: 'empty' };
    return Number(this.value) === this.answer ? { status: 'ok' } : { status: 'wrong' };
  }

  markWrong() {
    this.box.classList.add('wrong');
  }

  reveal() {
    this.value = String(this.answer);
    this.box.classList.remove('wrong');
    this.box.classList.add('revealed');
    this.lock();
  }

  lock() {
    this.locked = true;
    this.update();
  }
}
