// A voyage: 8 tasks at one location. Each solved task loads cargo (port),
// lays a bridge plank (Otok papiga), opens a lock (Špilja kostura) or digs
// deeper (Otok blaga); a chest waits at the end. Works for every exercise:
// small numbers in the head, written addition and written subtraction.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { taskFromNumbers, parrotClaim, missingNumber } from '../subjects/subtraction.js';
import { additionClaim, addMissing } from '../subjects/addition.js';
import { smallClaim, smallMissing, smallMissingHint } from '../subjects/mental.js';
import { makeTrackTask, skillInfo } from '../subjects/tracks.js';
import { pickSkill, recordResult, recordExtra, borrowRequired } from '../progress.js';
import { MentalInput, SetupInput } from '../ui/inputs.js';
import { makeWidget, hintFor, solutionFor, sumText, helpText } from '../ui/solve.js';
import { PORT, makeStoryTeller } from '../story/port.js';
import { JUNGLE, makeJungleTeller, kokicaSays } from '../story/jungle.js';
import { CAVE, makeCaveTeller, kostaRiddle } from '../story/cave.js';
import { TREASURE, makeTreasureTeller, brkoRiddle } from '../story/treasure.js';
import {
  game, stage, setKeys, persist, say, lola, parrotHtml, coinsHtml, muteHtml, bindMute, addCoins, floatText, owns,
  currentTrack, econ, isYoung, ZLATNIK,
} from '../state.js';
import { fmt, nWord, pick } from '../util.js';
import { showMap } from './map.js';
import { showVictory } from './certificate.js';
import { keypadHtml } from '../ui/keypad.js';

const TASKS = 8;
const MAX_ATTEMPTS = 3;
const SETUP_SHARE = 0.5;
const STREAK_FOR_BONUS = 3;
const PRAISE = ['Bravo!', 'Odlično, kapetane!', 'Tako je!', 'Svaka čast!', 'Arrr, točno!', 'Sjajno računaš!'];
const YOUNG_PRAISE = ['Bravo!', 'Tako je!', 'Super!', 'Točno!'];

const roll = () => Math.random();

// Per location: visuals, stories and the mix of task kinds, for written
// (column) and for small mental exercises.
const PLACES = {
  luka: {
    ...PORT,
    scene: art.portScene,
    teller: makeStoryTeller,
    slot: i => art.cargoIcon(i),
    layer: null,
    kinds: { column: () => 'normal', mental: () => 'normal' },
    endTitle: 'Brod je opremljen!',
    endText: 'Brod je pun tereta i spreman za plovidbu.',
  },
  papige: {
    ...JUNGLE,
    scene: art.jungleScene,
    teller: makeJungleTeller,
    slot: () => art.plankIcon(),
    layer: (done, fresh) => art.bridge(done, fresh),
    kinds: {
      column: () => { const r = roll(); return r < 0.45 ? 'check' : r < 0.7 ? 'verify' : 'normal'; },
      mental: () => (roll() < 0.4 ? 'check' : 'normal'),
    },
    endTitle: 'Most je gotov!',
    endText: 'Lola je prešla most i na drugoj strani pronašla škrinju!',
  },
  spilja: {
    ...CAVE,
    scene: art.caveScene,
    teller: makeCaveTeller,
    riddle: kostaRiddle,
    slot: () => art.keyIcon(),
    layer: (done, fresh) => art.caveDoor(done, fresh),
    kinds: {
      column: () => { const r = roll(); return r < 0.45 ? 'missing' : r < 0.6 ? 'check' : 'normal'; },
      mental: () => { const r = roll(); return r < 0.45 ? 'missing' : r < 0.6 ? 'check' : 'normal'; },
    },
    endTitle: 'Vrata su otvorena!',
    endText: 'Iza kamenih vrata čekala je Kostina škrinja!',
  },
  blago: {
    ...TREASURE,
    scene: art.treasureScene,
    teller: makeTreasureTeller,
    riddle: brkoRiddle,
    slot: () => art.shovelIcon(),
    layer: done => art.dig(done),
    // The final exam: every kind of task.
    kinds: {
      column: () => pick(['normal', 'check', 'missing', 'missing', 'verify', 'normal']),
      mental: () => pick(['normal', 'check', 'missing', 'normal']),
    },
    endTitle: 'Pronašao si Brkovo blago!',
    endText: 'Lopata je udarila u nešto tvrdo... škrinja starog gusara Brka!',
  },
};

const KIND_TAG = { check: 'Je li Kokica u pravu?', missing: 'Skriveni broj' };

let v = null;
let widget = null;
const $ = id => document.getElementById(id);

export function startVoyage(locId) {
  const place = PLACES[locId];
  const young = isYoung();
  document.body.classList.toggle('young', young);
  v = {
    place, young, index: 0, earned: 0, firstTry: 0, streak: 0, golden: Math.floor(2 + roll() * (TASKS - 3)),
    phase: 'input', kind: 'normal', task: null, story: place.teller(),
  };
  stage.innerHTML = `
    <div class="screen task-screen at-${locId}">
      <div class="bg">${place.scene()}</div>
      ${place.layer ? `<div class="bg layer" id="layer">${place.layer(0)}</div>` : ''}
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="to-map">Karta</button>
          <span class="loc-name">${place.name}</span>
        </div>
        <div class="cargo" title="Napredak">
          ${Array.from({ length: TASKS }, (_, i) => `<span class="slot" data-i="${i}"></span>`).join('')}
        </div>
        <div class="hud-group">${coinsHtml()}${muteHtml()}</div>
      </header>
      ${parrotHtml(young ? place.youngIntro : place.intro)}
      <section class="board panel" id="board">
        <div class="board-head">
          <span id="task-no"></span><span id="streak" class="streak"></span><span class="skill-tag" id="skill-tag"></span>
        </div>
        <div class="kokica" id="kokica" hidden>${art.parrot(art.KOKICA)}</div>
        <div id="work" class="work"></div>
        <div id="feedback" class="feedback"></div>
        <div class="row-btns"><button class="btn" id="check">Provjeri</button></div>
        <p class="keys-help" id="keys-help"></p>
        ${keypadHtml()}
      </section>
    </div>`;
  $('to-map').onclick = () => showMap();
  $('check').onclick = e => { e.currentTarget.blur(); onCheck(); };
  bindMute();
  setKeys(onKey);
  nextTask();
}

function chooseKind(task) {
  if (task.mode === 'column') return v.place.kinds.column();
  // Round numbers on big exercises stay plain; small exercises get the full mix.
  return task.small ? v.place.kinds.mental() : 'normal';
}

function claimFor(task) {
  if (task.mode === 'mental') return smallClaim(task);
  return task.op === '+' ? additionClaim(task) : parrotClaim(task);
}

function nextTask() {
  if (v.index >= TASKS) {
    endVoyage();
    return;
  }
  const task = makeTrackTask(pickSkill(game.save.math, currentTrack()));
  Object.assign(v, { task, attempts: 0, setupAttempts: 0, verifyAttempts: 0, chooseMistakes: 0, missing: null });
  v.kind = chooseKind(task);
  const golden = v.index === v.golden;
  $('board').classList.toggle('golden', golden);
  $('board').classList.remove('adding', 'checking');
  $('task-no').textContent = `Zadatak ${v.index + 1} od ${TASKS}`;
  $('skill-tag').textContent = KIND_TAG[v.kind] ?? task.skill.name;
  $('check').hidden = false;
  $('check').textContent = 'Provjeri';
  $('kokica').hidden = v.kind !== 'check';
  setFeedback('');
  const goldNote = golden ? '<span class="gold-note">Zlatni zadatak: dvostruka nagrada!</span><br>' : '';

  if (v.kind === 'check') {
    const { claim, right } = claimFor(task);
    v.claimRight = right;
    v.storyText = kokicaSays(task, claim, v.young);
    showSolver(task, claim);
    say(goldNote + v.storyText);
    return;
  }
  if (v.kind === 'missing') {
    if (task.mode === 'mental') showMentalMissing(task, goldNote);
    else showChoice(task, goldNote);
    return;
  }
  v.storyText = v.story(task, v.young);
  if (task.mode === 'column' && roll() < SETUP_SHARE) {
    v.phase = 'setup';
    widget = new SetupInput($('work'), task);
    setHelp(task.op === '+'
      ? 'Postavi zadatak: upiši oba broja iz priče, jedan ispod drugog. Enter = dalje.'
      : 'Postavi zadatak: gore upiši broj od kojeg oduzimaš, dolje broj koji oduzimaš. Enter = dalje.');
    $('check').textContent = 'Postavi';
    say(`${goldNote}${v.storyText}<br><span class="hint">Postavi zadatak: upiši brojeve iz priče na ploču.</span>`);
    return;
  }
  showSolver(task);
  say(goldNote + v.storyText);
}

function showSolver(task, prefill = null) {
  v.phase = 'input';
  const requireBorrow = prefill === null && task.op === '−' && task.mode === 'column'
    && borrowRequired(game.save.math, currentTrack(), task.skill.id);
  widget = makeWidget($('work'), task, { requireBorrow, prefill });
  $('board').classList.toggle('adding', task.op === '+' && task.mode === 'column');
  setHelp(helpText(task, prefill));
  $('check').textContent = 'Provjeri';
}

// ---------- Hidden number ----------
const SQUARE = '<span class="unknown">?</span>';

// "? − b = d", "a − ? = d", "? + b = s" or "a + ? = s", optionally with the
// hidden number filled in.
function equation(task, m, value = null, slot = SQUARE) {
  const hidden = value === null ? slot : `<b class="found">${fmt(value)}</b>`;
  const a = m.unknown === 'umanjenik' || m.unknown === 'prvi' ? hidden : fmt(task.a);
  const b = m.unknown === 'umanjitelj' || m.unknown === 'drugi' ? hidden : fmt(task.b);
  return `${a} ${task.op} ${b} = ${fmt(task.answer)}`;
}

// Small exercises: the hidden number is typed straight into the equation.
function showMentalMissing(task, goldNote) {
  const m = smallMissing(task);
  v.missing = m;
  v.phase = 'missing';
  widget = new MentalInput($('work'), task, { template: equation(task, m, null, '%BOX%'), answer: m.answer });
  v.storyText = v.young ? 'Koji broj nedostaje?' : 'Koji broj nedostaje? Upiši ga u kućicu.';
  setHelp('Upiši broj koji nedostaje i pritisni Enter.');
  say(goldNote + v.storyText);
}

// Written exercises: first choose the operation, then calculate.
function showChoice(task, goldNote) {
  const m = task.op === '+' ? addMissing(task) : missingNumber(task);
  v.missing = m;
  v.phase = 'choose';
  v.storyText = v.place.riddle(task, m);
  $('work').innerHTML = `
    <div class="missing">
      <div class="equation">${equation(task, m)}</div>
      <p class="choose-q">Kako ćeš pronaći skriveni broj?</p>
      <div class="row-btns">
        <button class="btn" id="op-plus">Zbrojit ću (+)</button>
        <button class="btn" id="op-minus">Oduzet ću (−)</button>
      </div>
    </div>`;
  $('op-plus').onclick = () => choose('+');
  $('op-minus').onclick = () => choose('−');
  $('check').hidden = true;
  setHelp('Klikni gumb ili pritisni + ili − na tipkovnici.');
  say(goldNote + v.storyText);
}

function choose(op) {
  if (v.phase !== 'choose') return;
  const task = v.task;
  const m = v.missing;
  if (op !== m.op) {
    v.chooseMistakes++;
    sound.play('wrong');
    lola('sad');
    setFeedback('Razmisli još jednom.', 'bad');
    if (task.op === '+') {
      say('Skriven je jedan od brojeva koje smo zbrajali. Dobijemo ga <b>oduzimanjem</b>: od zbroja oduzmemo drugi broj.');
    } else {
      say(m.unknown === 'umanjenik'
        ? 'Skriven je broj od kojeg smo oduzimali. On je veći od rezultata, pa ga dobijemo <b>zbrajanjem</b>: rezultat + broj koji smo oduzeli.'
        : 'Skriven je broj koji smo oduzeli. Dobijemo ga <b>oduzimanjem</b>: od početnog broja oduzmemo rezultat.');
    }
    return;
  }
  sound.play('click');
  v.phase = 'missing';
  $('check').hidden = false;
  $('check').textContent = 'Provjeri';
  setFeedback('');
  $('work').innerHTML = `<div class="missing"><div class="equation small">${equation(task, m)}</div><div id="calc"></div></div>`;
  v.calc = m.op === '+'
    ? { op: '+', mode: 'column', a: m.x, b: m.y, answer: m.answer }
    : taskFromNumbers(m.x, m.y);
  widget = makeWidget($('calc'), v.calc);
  $('board').classList.toggle('adding', m.op === '+');
  setHelp(helpText(v.calc));
  say(`Tako je! Skriveni broj dobijemo ${m.op === '+' ? 'zbrajanjem' : 'oduzimanjem'}: <b>${fmt(m.x)} ${m.op} ${fmt(m.y)}</b>.`);
}

function onMissingCheck() {
  const task = v.task;
  const m = v.missing;
  const mental = task.mode === 'mental';
  const r = widget.check();
  if (r.status === 'subtracted') {
    warnSubtracted();
    return;
  }
  if (r.status === 'incomplete') {
    setFeedback('Upiši cijeli rezultat.', 'info');
    return;
  }
  if (r.status === 'ok') {
    solved();
    return;
  }
  v.attempts++;
  v.streak = 0;
  updateStreak();
  sound.play('wrong');
  lola('sad');
  if (v.attempts >= MAX_ATTEMPTS) {
    recordResult(game.save.math, currentTrack(), task.skill.id, false);
    recordExtra(game.save.math, 'nepoznati', false);
    persist();
    widget.reveal();
    setFeedback('Evo točnog rješenja.', 'bad');
    say(mental ? smallMissingHint(task, m, 2) : `<span class="small">Pogledajmo zajedno:</span>${solutionFor(v.calc)}`);
    deliver(0);
    finishTask();
    return;
  }
  widget.markWrong(r);
  setFeedback(mental ? 'Nije točno. Pokušaj još jednom.' : 'Nije točno. Crvene kućice treba popraviti.', 'bad');
  say(mental ? smallMissingHint(task, m, v.attempts) : hintFor(v.calc, r, v.attempts));
}

// ---------- Common ----------
function setHelp(text) {
  $('keys-help').textContent = text;
}

function setFeedback(text, kind = '') {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

function updateStreak() {
  $('streak').textContent = v.streak >= STREAK_FOR_BONUS ? `Niz: ${v.streak}! Nagrada ×1,5` : '';
}

function onKey(e) {
  if (v.phase === 'choose') {
    if (e.key === '+') choose('+');
    else if (e.key === '-' || e.key === '−') choose('−');
    return;
  }
  if (e.key === 'Enter') {
    e.preventDefault();
    if (v.phase === 'setup' && widget.wantsEnter()) widget.handleKey(e);
    else onCheck();
    return;
  }
  if (v.phase !== 'done' && widget.handleKey(e)) e.preventDefault();
}

// He subtracted where the step asks for addition: point it out, no attempt lost.
function warnSubtracted() {
  sound.play('wrong');
  lola('sad');
  setFeedback('Pazi, ovdje zbrajamo, a ti si oduzeo!', 'info');
  say('Pogledaj znak: ovdje je <b>+</b>. Zbroji brojeve, ne oduzimaj ih. Ispravi kućice pa opet provjeri.');
}

function onCheck() {
  if (v.phase === 'done') {
    v.index++;
    nextTask();
    return;
  }
  if (v.phase === 'setup') {
    onSetupCheck();
    return;
  }
  if (v.phase === 'verify') {
    onVerifyCheck();
    return;
  }
  if (v.phase === 'missing') {
    onMissingCheck();
    return;
  }
  if (v.phase === 'choose') return;
  const task = v.task;
  const r = widget.check();
  if (r.status === 'subtracted') {
    warnSubtracted();
    return;
  }
  if (r.status === 'missingBorrow') {
    widget.askForBorrow(r.missing);
    setFeedback('Rezultat je točan! Još zapiši posuđivanje.', 'info');
    say('Zapiši posuđivanje kao u bilježnici: klikni na žute kućice iznad znamenki od kojih si posuđivao i upiši nove znamenke.');
    return;
  }
  if (r.status === 'incomplete') {
    setFeedback(r.reason === 'gap' ? 'Jedna kućica je ostala prazna.' : 'Prvo upiši rezultat.', 'info');
    return;
  }
  if (r.status === 'ok') {
    solved();
    return;
  }
  v.attempts++;
  v.streak = 0;
  updateStreak();
  sound.play('wrong');
  lola('sad');
  if (v.attempts >= MAX_ATTEMPTS) {
    recordResult(game.save.math, currentTrack(), task.skill.id, false);
    if (v.kind === 'check') recordExtra(game.save.math, 'papiga', false);
    persist();
    widget.reveal();
    setFeedback('Evo točnog rješenja. Sljedeći put ide bolje!', 'bad');
    say(`<span class="small">Pogledajmo zajedno:</span> ${solutionFor(task)}`);
    deliver(0);
    finishTask();
    return;
  }
  widget.markWrong(r);
  const mental = task.mode === 'mental';
  let first = mental ? 'Nije točno. Pokušaj još jednom.' : 'Nije točno. Crvene kućice treba popraviti.';
  if (v.kind === 'check' && v.attempts === 1 && !v.claimRight) {
    first = mental ? 'Kokica je ipak pogriješila! Popravi njen broj.' : 'Kokica je ipak pogriješila! Popravi crvene kućice.';
  }
  setFeedback(v.attempts === 1 ? first : 'Još nije točno. Pogledaj Lolin savjet.', 'bad');
  say(hintFor(task, r, v.attempts));
}

function reward(attempts) {
  const e = econ();
  const base = e.rewards[attempts] ?? 0;
  if (!base) return 0;
  let r = base + e.jitter();
  if (v.streak >= STREAK_FOR_BONUS) r *= 1.5;
  if (v.index === v.golden) r *= 2;
  return Math.round(r / e.round) * e.round;
}

function solved() {
  const task = v.task;
  const track = currentTrack();
  const first = v.attempts === 0;
  const unlocked = recordResult(game.save.math, track, task.skill.id, first);
  if (v.kind === 'check') recordExtra(game.save.math, 'papiga', first);
  if (v.kind === 'missing') recordExtra(game.save.math, 'nepoznati', first && v.chooseMistakes === 0);
  if (first) {
    v.firstTry++;
    v.streak++;
  } else {
    v.streak = 0;
  }
  updateStreak();
  persist();
  widget.lock();
  const coins = reward(v.attempts);
  deliver(coins);
  lola('happy');
  sound.play(unlocked ? 'unlock' : 'correct');
  setFeedback(`Točno! +${nWord(coins, ZLATNIK)}`, 'ok');

  const praise = pick(v.young ? YOUNG_PRAISE : PRAISE);
  let msg;
  if (v.kind === 'check') {
    msg = v.claimRight ? `Tako je, Kokica je ovaj put bila u pravu! ${sumText(task)}.` : `Bravo, uhvatio si Kokičinu grešku! ${sumText(task)}.`;
  } else if (v.kind === 'missing') {
    msg = `${praise} Skriveni broj je <b>${fmt(v.missing.answer)}</b>: ${equation(task, v.missing, v.missing.answer)}.`;
  } else {
    msg = `${praise} ${sumText(task)}.`;
  }
  if (unlocked) msg += `<br><span class="unlock">Nova vještina: <b>${skillInfo(unlocked).name}</b>!</span>`;

  if (v.kind === 'verify') {
    startVerify(task, msg);
    return;
  }
  say(msg);
  finishTask();
}

// ---------- Check by the inverse operation ----------
function startVerify(task, msg) {
  v.phase = 'verify';
  const bonus = fmt(econ().verifyBonus);
  // Subtraction is checked by adding, addition by subtracting.
  v.verifyTask = task.op === '−'
    ? { op: '+', mode: 'column', a: task.answer, b: task.b, answer: task.a }
    : taskFromNumbers(task.answer, task.b);
  const adding = v.verifyTask.op === '+';
  $('board').classList.toggle('adding', adding);
  $('board').classList.toggle('checking', !adding);
  $('skill-tag').textContent = adding ? 'Provjera zbrajanjem' : 'Provjera oduzimanjem';
  $('work').innerHTML = `<div class="missing">
    <div class="phase-banner">${adding ? 'Sad <b>zbrajamo</b>: razlika + umanjitelj = ?' : 'Sad <b>oduzimamo</b>: zbroj − drugi broj = ?'}</div>
    <div id="calc"></div></div>`;
  widget = makeWidget($('calc'), v.verifyTask);
  setHelp(adding ? `Ovdje ZBRAJAŠ. ${helpText(v.verifyTask)}` : `Ovdje ODUZIMAŠ. ${helpText(v.verifyTask)}`);
  say(adding
    ? `${msg}<br><span class="hint">Sad provjeri zbrajanjem: zbroji razliku i umanjitelj. Ako dobiješ umanjenik,
      oduzimanje je točno! Za točnu provjeru dobivaš još ${bonus}.</span>`
    : `${msg}<br><span class="hint">Sad provjeri oduzimanjem: od zbroja oduzmi drugi broj. Ako dobiješ prvi broj,
      zbrajanje je točno! Za točnu provjeru dobivaš još ${bonus}.</span>`);
}

function onVerifyCheck() {
  const vt = v.verifyTask;
  const r = widget.check();
  if (r.status === 'subtracted') {
    warnSubtracted();
    return;
  }
  if (r.status === 'incomplete') {
    setFeedback('Upiši cijeli rezultat.', 'info');
    return;
  }
  const back = vt.op === '+' ? 'umanjenik, znači da je oduzimanje točno' : 'prvi broj, znači da je zbrajanje točno';
  const done = text => {
    say(text);
    finishTask();
  };
  if (r.status === 'ok') {
    const first = v.verifyAttempts === 0;
    const bonus = econ().verifyBonus;
    recordExtra(game.save.math, 'provjera', first);
    persist();
    widget.lock();
    lola('happy');
    sound.play('correct');
    if (first) {
      addCoins(bonus);
      floatText($('feedback'), `+${fmt(bonus)}`);
    }
    setFeedback(first ? `Provjera je točna! +${nWord(bonus, ZLATNIK)}` : 'Provjera je točna!', 'ok');
    done(`${sumText(vt)}. To je ${back}!`);
    return;
  }
  v.verifyAttempts++;
  sound.play('wrong');
  lola('sad');
  if (v.verifyAttempts >= MAX_ATTEMPTS) {
    recordExtra(game.save.math, 'provjera', false);
    persist();
    widget.reveal();
    setFeedback('Evo točnog rješenja.', 'bad');
    done(`${sumText(vt)}, a to je ${back.split(',')[0]}.`);
    return;
  }
  widget.markWrong(r);
  setFeedback('Nije točno. Crvene kućice treba popraviti.', 'bad');
  say(hintFor(vt, r, v.verifyAttempts));
}

// ---------- Word-problem set-up ----------
function onSetupCheck() {
  const task = v.task;
  // Only the top number typed (e.g. "Postavi" tapped on a phone): go to the bottom one.
  if (widget.wantsEnter()) {
    widget.handleKey({ key: 'Enter' });
    return;
  }
  const r = widget.check();
  if (r.status === 'incomplete') {
    setFeedback('Upiši oba broja iz priče.', 'info');
    return;
  }
  if (r.status === 'ok') {
    recordExtra(game.save.math, 'setup', v.setupAttempts === 0);
    persist();
    sound.play('click');
    showSolver(task);
    setFeedback('Dobro postavljeno! Sad izračunaj.', 'ok');
    say(v.storyText);
    return;
  }
  v.setupAttempts++;
  sound.play('wrong');
  lola('sad');
  if (v.setupAttempts >= MAX_ATTEMPTS) {
    recordExtra(game.save.math, 'setup', false);
    persist();
    showSolver(task);
    setFeedback('Evo kako se postavlja. Sad izračunaj.', 'info');
    say(task.op === '+'
      ? `${v.storyText}<br><span class="hint">Zbrajamo ${fmt(task.a)} i ${fmt(task.b)}.</span>`
      : `${v.storyText}<br><span class="hint">Od ${fmt(task.a)} oduzimamo ${fmt(task.b)}: gore je ono što je bilo na početku ili ukupno, dolje ono što se oduzima.</span>`);
    return;
  }
  widget.markWrong(r);
  if (r.status === 'swapped') {
    setFeedback('Brojevi su zamijenjeni.', 'bad');
    say(`${v.storyText}<br><span class="hint">Gore ide ono što je bilo na početku ili ukupno, dolje ono što se oduzima. Od manjeg broja ne možemo oduzeti veći.</span>`);
  } else {
    setFeedback('Taj broj nije iz priče. Provjeri ga.', 'bad');
    say(`${v.storyText}<br><span class="hint">Pažljivo prepiši brojeve iz priče.</span>`);
  }
}

// Coins to the treasure and the cargo item (or plank) flying to its slot.
function deliver(coins) {
  const i = v.index;
  if (coins) {
    v.earned += coins;
    addCoins(coins);
    floatText($('feedback'), `+${fmt(coins)}`);
  }
  const slot = stage.querySelector(`.slot[data-i="${i}"]`);
  const from = $('work').getBoundingClientRect();
  const to = slot.getBoundingClientRect();
  const st = stage.getBoundingClientRect();
  const flyer = document.createElement('div');
  flyer.className = 'flyer';
  flyer.innerHTML = v.place.slot(i);
  Object.assign(flyer.style, {
    width: `${to.width}px`, height: `${to.height}px`, left: `${to.left - st.left}px`, top: `${to.top - st.top}px`,
  });
  stage.appendChild(flyer);
  const dx = from.left + from.width / 2 - to.left - to.width / 2;
  const dy = from.top + from.height / 2 - to.top - to.height / 2;
  const land = () => {
    flyer.remove();
    slot.innerHTML = v.place.slot(i);
    slot.classList.add('filled', 'pop');
    const layer = $('layer');
    if (layer && v.place.layer) layer.innerHTML = v.place.layer(i + 1, i);
  };
  flyer.animate([
    { transform: `translate(${dx}px, ${dy}px) scale(2.4)`, opacity: 0.3 },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 60}px) scale(1.9)`, opacity: 1, offset: 0.45 },
    { transform: 'translate(0, 0) scale(1)', opacity: 1 },
  ], { duration: 850, easing: 'ease-in-out' }).onfinish = land;
}

function finishTask() {
  v.phase = 'done';
  $('check').textContent = v.index + 1 >= TASKS ? 'Završi' : 'Dalje';
}

// What the first finished voyage at a location opens up next.
function unlockNote(id, s) {
  if (s.done[id] !== 1) return '';
  if (id === 'luka') return 'Otključan je <b>Otok papiga</b>! Na karti klikni na otok i zaplovi.';
  if (id === 'papige') return 'Otključana je <b>Špilja kostura</b>! Na karti klikni na špilju i zaplovi.';
  if (id === 'spilja') {
    return owns('karta') ? 'Otključan je <b>Otok blaga</b>! Plovimo po Brkovo blago!'
      : 'Za <b>Otok blaga</b> trebamo Brkovu kartu. Kupi je u trgovini u luci!';
  }
  return '';
}

function endVoyage() {
  const s = game.save;
  const id = v.place.id;
  s.done[id] = (s.done[id] ?? 0) + 1;
  s.voyages++;
  const chest = addCoins(econ().chest());
  sound.play('win');
  if (id === 'blago' && !s.won) {
    s.won = true;
    persist();
    showVictory({ firstTry: v.firstTry, tasks: TASKS, earned: v.earned, chest });
    return;
  }
  persist();
  const note = unlockNote(id, s);
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel end-panel">
      <div class="chest">${art.chest()}</div>
      <h2>${v.place.endTitle}</h2>
      <p>${v.place.endText}</p>
      <p>Iz prve si točno riješio <b>${v.firstTry} od ${TASKS}</b> zadataka.
        Zarađeno: <b>${nWord(v.earned, ZLATNIK)}</b>, a u škrinji još <b>${fmt(chest)}</b>!</p>
      ${note ? `<p class="unlock">${note}</p>` : ''}
      <div class="row-btns">
        <button class="btn${note ? ' secondary' : ''}" id="again">Još jedna plovidba</button>
        <button class="btn${note ? '' : ' secondary'}" id="map">Na kartu</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const again = () => startVoyage(id);
  $('again').onclick = again;
  $('map').onclick = () => showMap();
  setKeys(e => {
    if (e.key === 'Enter') {
      if (note) showMap();
      else again();
    }
  });
}
