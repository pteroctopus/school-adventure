// A voyage: 8 tasks at one location. Each solved task loads cargo (port) or
// lays a bridge plank (Otok papiga); a chest waits at the end.

import * as art from '../art.js';
import { sound } from '../sound.js';
import {
  makeTask, columnHint, borrowHint, mentalHint, fullSolution, parrotClaim,
} from '../subjects/subtraction.js';
import { addHint } from '../subjects/addition.js';
import { pickSkill, recordResult, recordExtra, borrowRequired } from '../progress.js';
import { ColumnInput, MentalInput, SetupInput, AdditionInput } from '../ui/inputs.js';
import { PORT, makeStoryTeller } from '../story/port.js';
import { JUNGLE, makeJungleTeller, kokicaSays } from '../story/jungle.js';
import {
  game, stage, setKeys, persist, say, lola, parrotHtml, coinsHtml, muteHtml, bindMute, addCoins, floatText, ZLATNIK,
} from '../state.js';
import { fmt, nWord, pick, randInt, roundTo } from '../util.js';
import { showMap } from './map.js';

const TASKS = 8;
const BASE_REWARDS = [10000, 5000, 2000];
const MAX_ATTEMPTS = BASE_REWARDS.length;
const SETUP_SHARE = 0.5;
const VERIFY_BONUS = 3000;
const STREAK_FOR_BONUS = 3;
const PRAISE = ['Bravo!', 'Odlično, kapetane!', 'Tako je!', 'Svaka čast!', 'Arrr, točno!', 'Sjajno računaš!'];

const PLACES = {
  luka: {
    ...PORT,
    scene: art.portScene,
    teller: makeStoryTeller,
    slot: i => art.cargoIcon(i),
    layer: null,
    kind: () => 'normal',
    endTitle: 'Brod je opremljen!',
    endText: 'Brod je pun tereta i spreman za plovidbu.',
  },
  papige: {
    ...JUNGLE,
    scene: art.jungleScene,
    teller: makeJungleTeller,
    slot: () => art.plankIcon(),
    layer: (done, fresh) => art.bridge(done, fresh),
    // Kokica's claims, checks by addition, and ordinary tasks.
    kind: () => {
      const r = Math.random();
      if (r < 0.45) return 'check';
      return r < 0.7 ? 'verify' : 'normal';
    },
    endTitle: 'Most je gotov!',
    endText: 'Lola je prešla most i na drugoj strani pronašla škrinju!',
  },
};

let v = null;
let widget = null;
const $ = id => document.getElementById(id);

export function startVoyage(locId) {
  const place = PLACES[locId];
  v = {
    place, index: 0, earned: 0, firstTry: 0, streak: 0, golden: randInt(2, TASKS - 2),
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
      ${parrotHtml(place.intro)}
      <section class="board panel" id="board">
        <div class="board-head">
          <span id="task-no"></span><span id="streak" class="streak"></span><span class="skill-tag" id="skill-tag"></span>
        </div>
        <div class="kokica" id="kokica" hidden>${art.parrot(art.KOKICA)}</div>
        <div id="work" class="work"></div>
        <div id="feedback" class="feedback"></div>
        <div class="row-btns"><button class="btn" id="check">Provjeri</button></div>
        <p class="keys-help" id="keys-help"></p>
      </section>
    </div>`;
  $('to-map').onclick = () => showMap();
  $('check').onclick = e => { e.currentTarget.blur(); onCheck(); };
  bindMute();
  setKeys(onKey);
  nextTask();
}

function nextTask() {
  if (v.index >= TASKS) {
    endVoyage();
    return;
  }
  const task = makeTask(pickSkill(game.save.math));
  Object.assign(v, { task, attempts: 0, setupAttempts: 0, verifyAttempts: 0 });
  v.kind = task.mode === 'column' ? v.place.kind() : 'normal';
  const golden = v.index === v.golden;
  $('board').classList.toggle('golden', golden);
  $('task-no').textContent = `Zadatak ${v.index + 1} od ${TASKS}`;
  $('skill-tag').textContent = v.kind === 'check' ? 'Je li Kokica u pravu?' : task.skill.name;
  $('kokica').hidden = v.kind !== 'check';
  setFeedback('');
  const goldNote = golden ? '<span class="gold-note">Zlatni zadatak: dvostruka nagrada!</span><br>' : '';

  if (v.kind === 'check') {
    const { claim, right } = parrotClaim(task);
    v.claimRight = right;
    v.storyText = kokicaSays(task, claim);
    showSolver(task, claim);
    say(goldNote + v.storyText);
    return;
  }
  v.storyText = v.story(task);
  if (task.mode === 'column' && Math.random() < SETUP_SHARE) {
    v.phase = 'setup';
    widget = new SetupInput($('work'), task);
    setHelp('Postavi zadatak: gore upiši broj od kojeg oduzimaš, dolje broj koji oduzimaš. Enter = dalje.');
    $('check').textContent = 'Postavi';
    say(`${goldNote}${v.storyText}<br><span class="hint">Postavi zadatak: upiši brojeve iz priče na ploču.</span>`);
    return;
  }
  showSolver(task);
  say(goldNote + v.storyText);
}

function showSolver(task, prefill = null) {
  v.phase = 'input';
  const work = $('work');
  if (task.mode === 'mental') {
    widget = new MentalInput(work, task);
    setHelp('Upiši rezultat i pritisni Enter.');
  } else {
    const requireBorrow = prefill === null && borrowRequired(game.save.math, task.skill.id);
    widget = new ColumnInput(work, task, { requireBorrow, prefill });
    setHelp(prefill === null
      ? 'Upisuj znamenke zdesna nalijevo. Posuđivanje: klikni kućicu iznad znamenke (ili strelica ↑) i upiši novu znamenku. Enter = provjeri.'
      : 'Klikni krivu znamenku i upiši točnu. Posuđivanje možeš zapisati iznad brojeva. Enter = provjeri.');
  }
  $('check').textContent = 'Provjeri';
}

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
  if (e.key === 'Enter') {
    e.preventDefault();
    if (v.phase === 'setup' && widget.wantsEnter()) widget.handleKey(e);
    else onCheck();
    return;
  }
  if (v.phase !== 'done' && widget.handleKey(e)) e.preventDefault();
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
  const task = v.task;
  const r = widget.check();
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
    recordResult(game.save.math, task.skill.id, false);
    if (v.kind === 'check') recordExtra(game.save.math, 'papiga', false);
    persist();
    widget.reveal();
    setFeedback('Evo točnog rješenja. Sljedeći put ide bolje!', 'bad');
    say(`<span class="small">Pogledajmo zajedno:</span>${fullSolution(task)}`);
    deliver(0);
    finishTask();
    return;
  }
  widget.markWrong(r);
  let hint;
  if (task.mode === 'mental') hint = mentalHint(task, v.attempts);
  else if (r.focus.kind === 'mark') hint = borrowHint(task, r.focus.p, v.attempts);
  else hint = columnHint(task, r.focus.p, v.attempts);
  const first = v.kind === 'check' && v.attempts === 1 && !v.claimRight
    ? 'Kokica je ipak pogriješila! Popravi crvene kućice.'
    : 'Nije točno. Crvene kućice treba popraviti.';
  setFeedback(v.attempts === 1 ? first : 'Još nije točno. Pogledaj Lolin savjet.', 'bad');
  say(hint);
}

function reward(attempts) {
  const base = BASE_REWARDS[attempts] ?? 0;
  if (!base) return 0;
  let r = base + randInt(0, 39) * 50;
  if (v.streak >= STREAK_FOR_BONUS) r *= 1.5;
  if (v.index === v.golden) r *= 2;
  return roundTo(r, 50);
}

function solved() {
  const task = v.task;
  const first = v.attempts === 0;
  const unlocked = recordResult(game.save.math, task.skill.id, first);
  if (v.kind === 'check') recordExtra(game.save.math, 'papiga', first);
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

  const sum = `${fmt(task.a)} − ${fmt(task.b)} = <b>${fmt(task.answer)}</b>.`;
  let msg;
  if (v.kind === 'check') {
    msg = v.claimRight ? `Tako je, Kokica je ovaj put bila u pravu! ${sum}` : `Bravo, uhvatio si Kokičinu grešku! ${sum}`;
  } else {
    msg = `${pick(PRAISE)} ${sum}`;
  }
  if (unlocked) msg += `<br><span class="unlock">Nova vještina: <b>${unlocked.name}</b>!</span>`;

  if (v.kind === 'verify') {
    v.phase = 'verify';
    widget = new AdditionInput($('work'), task.answer, task.b);
    setHelp('Zbrajaj zdesna nalijevo. Prijenos možeš zapisati u kućicu iznad (strelica ↑). Enter = provjeri.');
    say(`${msg}<br><span class="hint">Sad provjeri zbrajanjem: razlika + umanjitelj mora dati umanjenik (${fmt(task.a)}).
      Za točnu provjeru dobivaš još ${fmt(VERIFY_BONUS)}!</span>`);
    return;
  }
  say(msg);
  finishTask();
}

function onVerifyCheck() {
  const task = v.task;
  const r = widget.check();
  if (r.status === 'incomplete') {
    setFeedback('Upiši cijeli zbroj.', 'info');
    return;
  }
  const done = text => {
    say(text);
    finishTask();
  };
  if (r.status === 'ok') {
    const first = v.verifyAttempts === 0;
    recordExtra(game.save.math, 'provjera', first);
    persist();
    widget.lock();
    lola('happy');
    sound.play('correct');
    if (first) {
      addCoins(VERIFY_BONUS);
      floatText($('feedback'), `+${fmt(VERIFY_BONUS)}`);
    }
    setFeedback(first ? `Provjera je točna! +${nWord(VERIFY_BONUS, ZLATNIK)}` : 'Provjera je točna!', 'ok');
    done(`${fmt(task.answer)} + ${fmt(task.b)} = <b>${fmt(task.a)}</b>. To je umanjenik, znači da je oduzimanje točno!`);
    return;
  }
  v.verifyAttempts++;
  sound.play('wrong');
  lola('sad');
  if (v.verifyAttempts >= MAX_ATTEMPTS) {
    recordExtra(game.save.math, 'provjera', false);
    persist();
    widget.reveal();
    setFeedback('Evo točnog zbroja.', 'bad');
    done(`${fmt(task.answer)} + ${fmt(task.b)} = <b>${fmt(task.a)}</b>, a to je umanjenik.`);
    return;
  }
  widget.markWrong(r);
  setFeedback('Zbroj nije točan. Crvene kućice treba popraviti.', 'bad');
  say(addHint(task.answer, task.b, r.focus.p, v.verifyAttempts));
}

function onSetupCheck() {
  const task = v.task;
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
    say(`${v.storyText}<br><span class="hint">Od ${fmt(task.a)} oduzimamo ${fmt(task.b)}: gore je ono što je bilo na početku ili ukupno, dolje ono što se oduzima.</span>`);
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

function endVoyage() {
  const s = game.save;
  const id = v.place.id;
  s.done[id] = (s.done[id] ?? 0) + 1;
  s.voyages++;
  const chest = addCoins(randInt(10, 25) * 1000 + randInt(0, 19) * 50);
  persist();
  sound.play('win');
  const unlockedIsland = id === 'luka' && s.done.luka === 1;
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel end-panel">
      <div class="chest">${art.chest()}</div>
      <h2>${v.place.endTitle}</h2>
      <p>${v.place.endText}</p>
      <p>Iz prve si točno riješio <b>${v.firstTry} od ${TASKS}</b> zadataka.
        Zarađeno: <b>${nWord(v.earned, ZLATNIK)}</b>, a u škrinji još <b>${fmt(chest)}</b>!</p>
      ${unlockedIsland ? '<p class="unlock">Otključan je <b>Otok papiga</b>! Na karti klikni na otok i zaplovi.</p>' : ''}
      <div class="row-btns">
        <button class="btn${unlockedIsland ? ' secondary' : ''}" id="again">Još jedna plovidba</button>
        <button class="btn${unlockedIsland ? '' : ' secondary'}" id="map">Na kartu</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const again = () => startVoyage(id);
  $('again').onclick = again;
  $('map').onclick = () => showMap();
  setKeys(e => {
    if (e.key === 'Enter') {
      if (unlockedIsland) showMap();
      else again();
    }
  });
}
