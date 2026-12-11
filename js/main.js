// Potraga za blagom - screens, game flow and saving.

import * as art from './art.js';
import { sound } from './sound.js';
import { SKILLS, makeTask, columnHint, borrowHint, mentalHint, fullSolution } from './subjects/subtraction.js';
import {
  newProgress, normalizeProgress, pickSkill, recordResult, recordSetup, borrowRequired, UNLOCK_STREAK,
} from './progress.js';
import { ColumnInput, MentalInput, SetupInput } from './ui/inputs.js';
import { PORT, makeStoryTeller } from './story/port.js';
import { escapeHtml, fmt, nWord, pick } from './util.js';

const SAVE_KEY = 'potraga-za-blagom-v1';
const TASKS_PER_VOYAGE = art.CARGO_COUNT;
const REWARDS = [10, 5, 2];
// Share of written tasks where the pupil first sets up the numbers from the story.
const SETUP_SHARE = 0.5;
const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];

const LOCATIONS = [
  { id: 'luka', name: PORT.name, open: true, x: 270, y: 680, labelX: 270, labelY: 515 },
  { id: 'papige', name: 'Otok papiga', open: false, x: 720, y: 390, labelX: 720, labelY: 505 },
  { id: 'spilja', name: 'Špilja kostura', open: false, x: 990, y: 620, labelX: 990, labelY: 740 },
  { id: 'blago', name: 'Otok blaga', open: false, x: 1330, y: 300, labelX: 1330, labelY: 410 },
];

const PRAISE = ['Bravo!', 'Odlično, kapetane!', 'Tako je!', 'Svaka čast!', 'Arrr, točno!', 'Sjajno računaš!'];

const stage = document.getElementById('stage');
let save = loadSave();
let keyHandler = null;
let voyage = null;
let widget = null;

document.addEventListener('keydown', e => {
  if (keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey) keyHandler(e);
});

// ---------- Saving ----------
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.version === 1 && typeof s.name === 'string') {
      s.math = normalizeProgress(s.math);
      s.coins = Number(s.coins) || 0;
      s.voyages = Number(s.voyages) || 0;
      sound.setMuted(!!s.muted);
      return s;
    }
  } catch {
    // Unreadable save: start fresh.
  }
  return null;
}

function persist() {
  try {
    if (save) localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage blocked (private mode): the game still works for this session.
  }
}

function newSave(name) {
  return { version: 1, name, coins: 0, voyages: 0, muted: sound.muted, introSeen: false, math: newProgress() };
}

// ---------- Shared pieces ----------
function parrotHtml(text) {
  return `<div class="parrot-area">
    <div class="bubble"><div class="bubble-text" id="bubble">${text}</div></div>
    <div class="parrot">${art.parrot()}</div>
  </div>`;
}

function say(html) {
  const bubble = document.getElementById('bubble');
  if (!bubble) return;
  // Keep "12 − 5" together on one line.
  bubble.innerHTML = html.replaceAll(' − ', '\u00A0−\u00A0');
  bubble.scrollTop = 0;
  bubble.classList.remove('pop');
  void bubble.offsetWidth;
  bubble.classList.add('pop');
}

function coinsHtml() {
  return `<div class="coins" title="Zlatnici">${art.coin()}<span id="coin-count">${fmt(save.coins)}</span></div>`;
}

function muteHtml() {
  return `<button class="btn small secondary" id="mute">${sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen'}</button>`;
}

function bindMute() {
  const btn = document.getElementById('mute');
  btn.onclick = () => {
    sound.setMuted(!sound.muted);
    save.muted = sound.muted;
    persist();
    btn.textContent = sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen';
    btn.blur();
  };
}

// ---------- Title ----------
function showTitle() {
  keyHandler = null;
  stage.innerHTML = `
    <div class="screen title-screen">
      <div class="bg">${art.titleScene()}</div>
      <div class="title-box panel">
        <h1>Potraga za blagom</h1>
        <p class="subtitle">Gusarska škola matematike</p>
        <div id="title-actions"></div>
      </div>
    </div>`;
  const box = document.getElementById('title-actions');

  const nameForm = isRestart => {
    keyHandler = null;
    box.innerHTML = `
      <label class="name-label" for="name">Kako se zoveš, kapetane?</label>
      <input id="name" class="name-input" maxlength="16" autocomplete="off" spellcheck="false">
      ${isRestart ? '<p class="warn">Nova igra briše dosadašnji napredak.</p>' : ''}
      <div class="row-btns">
        <button class="btn" id="start">Kreni!</button>
        ${isRestart ? '<button class="btn secondary" id="back">Odustani</button>' : ''}
      </div>`;
    const input = document.getElementById('name');
    input.focus();
    const start = () => {
      save = newSave(input.value.trim() || 'Gusar');
      persist();
      sound.play('click');
      showMap();
    };
    document.getElementById('start').onclick = start;
    input.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
    if (isRestart) document.getElementById('back').onclick = welcomeBack;
  };

  const welcomeBack = () => {
    box.innerHTML = `
      <p class="welcome">Dobro došao natrag!<br><b>Kapetan ${escapeHtml(save.name)}</b></p>
      <div class="row-btns">
        <button class="btn" id="continue">Nastavi</button>
        <button class="btn secondary" id="new">Nova igra</button>
      </div>`;
    document.getElementById('continue').onclick = () => { sound.play('click'); showMap(); };
    document.getElementById('new').onclick = () => nameForm(true);
    keyHandler = e => { if (e.key === 'Enter') { sound.play('click'); showMap(); } };
  };

  if (save) welcomeBack();
  else nameForm(false);
}

// ---------- Map ----------
function showMap() {
  keyHandler = null;
  let text;
  if (!save.introSeen) {
    text = 'Ahoj, kapetane! Ja sam papiga Lola. Stari gusar Brko sakrio je blago negdje na ovim otocima. '
      + 'Prvo moramo opremiti brod u <b>Luci Sidrište</b>. Trgovci su lukavi, zato dobro računaj! Klikni na luku.';
    save.introSeen = true;
    persist();
  } else {
    text = save.voyages
      ? `Brod smo već opremili ${nWord(save.voyages, ['put', 'puta', 'puta'])}! Klikni na <b>Luku Sidrište</b> za novu plovidbu.`
      : 'Kamo plovimo, kapetane? Klikni na <b>Luku Sidrište</b>.';
  }
  stage.innerHTML = `
    <div class="screen map-screen">
      <div class="bg">${art.mapScene(LOCATIONS)}</div>
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="home">Izbornik</button>
          <span class="captain">Kapetan ${escapeHtml(save.name)}</span>
        </div>
        <div class="hud-group">${coinsHtml()}${muteHtml()}
          <button class="btn small secondary" id="parents">Za roditelje</button>
        </div>
      </header>
      ${parrotHtml(text)}
    </div>`;
  document.getElementById('home').onclick = showTitle;
  document.getElementById('parents').onclick = showParents;
  bindMute();
  stage.querySelectorAll('.loc').forEach(g => g.addEventListener('click', () => {
    const loc = LOCATIONS.find(l => l.id === g.dataset.loc);
    if (loc.open) {
      sound.play('click');
      startVoyage(loc);
    } else {
      say(`<b>${loc.name}</b> još nije ucrtan na kartu. Uskoro plovimo i tamo!`);
    }
  }));
}

// ---------- Voyage (8 tasks at one location) ----------
function startVoyage(loc) {
  voyage = { loc, index: 0, earned: 0, firstTry: 0, attempts: 0, phase: 'input', task: null, story: makeStoryTeller() };
  stage.innerHTML = `
    <div class="screen task-screen">
      <div class="bg">${art.portScene()}</div>
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="to-map">Karta</button>
          <span class="loc-name">${loc.name}</span>
        </div>
        <div class="cargo" title="Teret na brodu">
          ${Array.from({ length: TASKS_PER_VOYAGE }, (_, i) => `<span class="slot" data-i="${i}"></span>`).join('')}
        </div>
        <div class="hud-group">${coinsHtml()}${muteHtml()}</div>
      </header>
      ${parrotHtml(PORT.intro)}
      <section class="board panel">
        <div class="board-head"><span id="task-no"></span><span class="skill-tag" id="skill-tag"></span></div>
        <div id="work" class="work"></div>
        <div id="feedback" class="feedback"></div>
        <div class="row-btns"><button class="btn" id="check">Provjeri</button></div>
        <p class="keys-help" id="keys-help"></p>
      </section>
    </div>`;
  document.getElementById('to-map').onclick = showMap;
  document.getElementById('check').onclick = e => { e.currentTarget.blur(); onCheck(); };
  bindMute();
  keyHandler = onTaskKey;
  nextTask();
}

function nextTask() {
  if (voyage.index >= TASKS_PER_VOYAGE) {
    showVoyageEnd();
    return;
  }
  const task = makeTask(pickSkill(save.math));
  voyage.task = task;
  voyage.attempts = 0;
  voyage.setupAttempts = 0;
  voyage.storyText = voyage.story(task);
  document.getElementById('task-no').textContent = `Zadatak ${voyage.index + 1} od ${TASKS_PER_VOYAGE}`;
  document.getElementById('skill-tag').textContent = task.skill.name;
  setFeedback('');
  if (task.mode === 'column' && Math.random() < SETUP_SHARE) {
    voyage.phase = 'setup';
    widget = new SetupInput(document.getElementById('work'), task);
    setHelp('Postavi zadatak: gore upiši broj od kojeg oduzimaš, dolje broj koji oduzimaš. Enter = dalje.');
    document.getElementById('check').textContent = 'Postavi';
    say(`${voyage.storyText}<br><span class="hint">Postavi zadatak: upiši brojeve iz priče na ploču.</span>`);
  } else {
    showSolver(task);
    say(voyage.storyText);
  }
}

function showSolver(task) {
  voyage.phase = 'input';
  const work = document.getElementById('work');
  widget = task.mode === 'mental'
    ? new MentalInput(work, task)
    : new ColumnInput(work, task, { requireBorrow: borrowRequired(save.math, task.skill.id) });
  setHelp(task.mode === 'mental'
    ? 'Upiši rezultat i pritisni Enter.'
    : 'Upisuj znamenke zdesna nalijevo. Posuđivanje: klikni kućicu iznad znamenke (ili strelica ↑) i upiši novu znamenku. Enter = provjeri.');
  document.getElementById('check').textContent = 'Provjeri';
}

function setHelp(text) {
  document.getElementById('keys-help').textContent = text;
}

function onTaskKey(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    if (voyage.phase === 'setup' && widget.wantsEnter()) widget.handleKey(e);
    else onCheck();
    return;
  }
  if (voyage.phase !== 'done' && widget.handleKey(e)) e.preventDefault();
}

function setFeedback(text, kind = '') {
  const el = document.getElementById('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

function fillSlot(i) {
  const slot = stage.querySelector(`.slot[data-i="${i}"]`);
  slot.innerHTML = art.cargoIcon(i);
  slot.classList.add('filled', 'pop');
}

function onCheck() {
  if (voyage.phase === 'done') {
    voyage.index++;
    nextTask();
    return;
  }
  if (voyage.phase === 'setup') {
    onSetupCheck();
    return;
  }
  const task = voyage.task;
  const result = widget.check();
  if (result.status === 'missingBorrow') {
    widget.askForBorrow(result.missing);
    setFeedback('Rezultat je točan! Još zapiši posuđivanje.', 'info');
    say('Zapiši posuđivanje kao u bilježnici: klikni na žute kućice iznad znamenki od kojih si posuđivao i upiši nove znamenke.');
    return;
  }
  if (result.status === 'incomplete') {
    setFeedback(result.reason === 'gap' ? 'Jedna kućica je ostala prazna.' : 'Prvo upiši rezultat.', 'info');
    return;
  }
  if (result.status === 'ok') {
    const firstTry = voyage.attempts === 0;
    const reward = REWARDS[voyage.attempts] ?? 0;
    save.coins += reward;
    voyage.earned += reward;
    if (firstTry) voyage.firstTry++;
    const unlocked = recordResult(save.math, task.skill.id, firstTry);
    persist();
    widget.lock();
    fillSlot(voyage.index);
    document.getElementById('coin-count').textContent = fmt(save.coins);
    setFeedback(`Točno! +${nWord(reward, ZLATNIK)}`, 'ok');
    let msg = `${pick(PRAISE)} ${fmt(task.a)} − ${fmt(task.b)} = <b>${fmt(task.answer)}</b>.`;
    if (unlocked) {
      msg += `<br><span class="unlock">Nova vještina: <b>${unlocked.name}</b>!</span>`;
      sound.play('unlock');
    } else {
      sound.play('correct');
    }
    say(msg);
    finishTask();
    return;
  }
  voyage.attempts++;
  sound.play('wrong');
  if (voyage.attempts >= REWARDS.length) {
    recordResult(save.math, task.skill.id, false);
    persist();
    widget.reveal();
    fillSlot(voyage.index);
    setFeedback('Evo točnog rješenja. Sljedeći put ide bolje!', 'bad');
    say(`<span class="small">Pogledajmo zajedno:</span>${fullSolution(task)}`);
    finishTask();
    return;
  }
  widget.markWrong(result);
  let hint;
  if (task.mode === 'mental') hint = mentalHint(task, voyage.attempts);
  else if (result.focus.kind === 'mark') hint = borrowHint(task, result.focus.p, voyage.attempts);
  else hint = columnHint(task, result.focus.p, voyage.attempts);
  setFeedback(voyage.attempts === 1 ? 'Nije točno. Crvene kućice treba popraviti.' : 'Još nije točno. Pogledaj Lolin savjet.', 'bad');
  say(hint);
}

function onSetupCheck() {
  const task = voyage.task;
  const result = widget.check();
  if (result.status === 'incomplete') {
    setFeedback('Upiši oba broja iz priče.', 'info');
    return;
  }
  if (result.status === 'ok') {
    recordSetup(save.math, voyage.setupAttempts === 0);
    persist();
    sound.play('click');
    showSolver(task);
    setFeedback('Dobro postavljeno! Sad izračunaj.', 'ok');
    say(voyage.storyText);
    return;
  }
  voyage.setupAttempts++;
  sound.play('wrong');
  if (voyage.setupAttempts >= REWARDS.length) {
    recordSetup(save.math, false);
    persist();
    showSolver(task);
    setFeedback('Evo kako se postavlja. Sad izračunaj.', 'info');
    say(`${voyage.storyText}<br><span class="hint">Od ${fmt(task.a)} oduzimamo ${fmt(task.b)}: gore je ono što je bilo na početku ili ukupno, dolje ono što se oduzima.</span>`);
    return;
  }
  widget.markWrong(result);
  if (result.status === 'swapped') {
    setFeedback('Brojevi su zamijenjeni.', 'bad');
    say(`${voyage.storyText}<br><span class="hint">Gore ide ono što je bilo na početku ili ukupno, dolje ono što se oduzima. Od manjeg broja ne možemo oduzeti veći.</span>`);
  } else {
    setFeedback('Taj broj nije iz priče. Provjeri ga.', 'bad');
    say(`${voyage.storyText}<br><span class="hint">Pažljivo prepiši brojeve iz priče.</span>`);
  }
}

function finishTask() {
  voyage.phase = 'done';
  document.getElementById('check').textContent = voyage.index + 1 >= TASKS_PER_VOYAGE ? 'Završi' : 'Dalje';
}

function showVoyageEnd() {
  save.voyages++;
  persist();
  sound.play('win');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel end-panel">
      <div class="chest">${art.chest()}</div>
      <h2>Brod je opremljen!</h2>
      <p>Iz prve si točno riješio <b>${voyage.firstTry} od ${TASKS_PER_VOYAGE}</b> zadataka.</p>
      <p>Zarađeno u ovoj plovidbi: <b>${nWord(voyage.earned, ZLATNIK)}</b></p>
      <div class="row-btns">
        <button class="btn" id="again">Još jedna plovidba</button>
        <button class="btn secondary" id="map">Na kartu</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const again = () => startVoyage(voyage.loc);
  document.getElementById('again').onclick = again;
  document.getElementById('map').onclick = showMap;
  keyHandler = e => { if (e.key === 'Enter') again(); };
}

// ---------- Parents' overview ----------
function showParents() {
  const prevHandler = keyHandler;
  const prog = save.math;
  const rows = SKILLS.map((s, i) => {
    const st = prog.skills[s.id];
    const pct = st.seen ? `${Math.round((100 * st.first) / st.seen)} %` : '–';
    const status = i < prog.level ? 'otključano' : i === prog.level ? 'vježba sada' : 'zaključano';
    return `<tr class="${i > prog.level ? 'dim' : ''}"><td>${s.name}</td><td class="ex">${s.example}</td>
      <td>${st.seen}</td><td>${pct}</td><td>${status}</td></tr>`;
  }).join('') + (() => {
    const st = prog.setup;
    const pct = st.seen ? `${Math.round((100 * st.first) / st.seen)} %` : '–';
    return `<tr class="setup-row-stats"><td>Postavljanje zadatka iz priče</td><td class="ex">što se od čega oduzima</td>
      <td>${st.seen}</td><td>${pct}</td><td>uvijek</td></tr>`;
  })();
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel parents-panel">
      <h2>Za roditelje</h2>
      <p>Kapetan <b>${escapeHtml(save.name)}</b>: ${nWord(save.voyages, ['plovidba', 'plovidbe', 'plovidbi'])}, ${nWord(save.coins, ZLATNIK)}.</p>
      <table>
        <thead><tr><th>Vještina</th><th>Primjer</th><th>Zadataka</th><th>Točno iz prve</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="small">Nova vještina se otključa kad dijete ${UNLOCK_STREAK} puta zaredom iz prve točno riješi zadatak
        najnovije vještine. Starije vještine se i dalje ponavljaju, češće one s više pogrešaka.
        Dok vještina nije savladana, posuđivanje se mora zapisati iznad brojeva i provjerava se.
        Napredak je spremljen samo u ovom pregledniku.</p>
      <div class="row-btns">
        <button class="btn" id="close">Zatvori</button>
        <button class="btn danger" id="reset">Obriši napredak</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const close = () => { overlay.remove(); keyHandler = prevHandler; };
  document.getElementById('close').onclick = close;
  const reset = document.getElementById('reset');
  reset.onclick = () => {
    if (reset.dataset.armed) {
      save = null;
      persist();
      showTitle();
    } else {
      reset.dataset.armed = '1';
      reset.textContent = 'Sigurno? Klikni još jednom';
    }
  };
  keyHandler = e => { if (e.key === 'Escape') close(); };
}

showTitle();
