// Shared game state: captains (profiles) and their saves, the chosen
// exercise, economy, keyboard routing, Lola's bubble and coins.

import * as art from './art.js';
import { sound } from './sound.js';
import { normalizeProgress } from './progress.js';
import { trackById, DEFAULT_TRACK } from './subjects/tracks.js';
import { canSpeak, speak, stopSpeaking } from './speech.js';
import { fmt, randInt } from './util.js';

const STORE_KEY = 'potraga-za-blagom-v2';
const OLD_SAVE_KEY = 'potraga-za-blagom-v1';
export const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];

// Small exercises (up to 100) earn and spend small coins; big ones thousands.
export const ECON = {
  big: {
    max: 999999, rewards: [10000, 5000, 2000], jitter: () => randInt(0, 39) * 50, round: 50,
    chest: () => randInt(10, 25) * 1000 + randInt(0, 19) * 50, verifyBonus: 3000,
    loot: () => randInt(15, 40) * 1000 + randInt(0, 19) * 50, minForPirates: 10000, tributeRound: 50, minTribute: 1000,
  },
  small: {
    max: 999, rewards: [3, 2, 1], jitter: () => 0, round: 1,
    chest: () => randInt(4, 8), verifyBonus: 1,
    loot: () => randInt(5, 10), minForPirates: 10, tributeRound: 1, minTribute: 2,
  },
};

export const stage = document.getElementById('stage');
export const game = { store: loadStore(), save: null, keyHandler: null };
game.save = game.store.profiles.find(p => p.id === game.store.current) ?? null;
sound.setMuted(!!game.store.muted);

document.addEventListener('keydown', e => {
  if (game.keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey) game.keyHandler(e);
});

export function setKeys(fn) {
  game.keyHandler = fn;
}

// ---------- Captains ----------
function newProfile(name, trackId) {
  return {
    id: `k${Date.now().toString(36)}${randInt(0, 999)}`, name, track: trackId,
    coins: 0, voyages: 0, done: {}, at: 'luka', trips: 0, owned: {}, sails: 'bijela', won: false,
    introSeen: false, progress: {},
  };
}

// The current exercise's progress is reachable as profile.math (not saved twice).
function attach(p) {
  p.coins = Number(p.coins) || 0;
  p.voyages = Number(p.voyages) || 0;
  p.done ??= {};
  p.at ??= 'luka';
  p.trips ??= 0;
  p.owned ??= {};
  p.sails ??= 'bijela';
  p.progress ??= {};
  p.track = trackById(p.track).id;
  const t = trackById(p.track);
  p.progress[t.id] = normalizeProgress(p.progress[t.id], t);
  Object.defineProperty(p, 'math', {
    get() { return this.progress[this.track]; }, configurable: true, enumerable: false,
  });
  return p;
}

// Version 1 kept one captain under another key; it becomes the first captain.
function migrateV1() {
  try {
    const s = JSON.parse(localStorage.getItem(OLD_SAVE_KEY));
    if (!s || s.version !== 1 || typeof s.name !== 'string') return null;
    if (s.economy !== 2) s.coins = Math.min(ECON.big.max, (Number(s.coins) || 0) * 1000);
    const p = newProfile(s.name, DEFAULT_TRACK);
    Object.assign(p, {
      coins: s.coins, voyages: s.voyages, done: s.done ?? { luka: s.voyages }, at: s.at, trips: s.trips,
      owned: s.owned, sails: s.sails, won: !!s.won, introSeen: !!s.introSeen, progress: { [DEFAULT_TRACK]: s.math },
    });
    return { profile: p, muted: !!s.muted };
  } catch {
    return null;
  }
}

function loadStore() {
  let store = null;
  try {
    store = JSON.parse(localStorage.getItem(STORE_KEY));
  } catch {
    store = null;
  }
  if (!store || store.version !== 2 || !Array.isArray(store.profiles)) {
    store = { version: 2, current: null, muted: false, profiles: [] };
    const old = migrateV1();
    if (old) {
      store.profiles.push(old.profile);
      store.current = old.profile.id;
      store.muted = old.muted;
    }
  }
  store.profiles = store.profiles.filter(p => p && typeof p.name === 'string').map(attach);
  return store;
}

export function persist() {
  try {
    game.store.current = game.save?.id ?? null;
    game.store.muted = sound.muted;
    localStorage.setItem(STORE_KEY, JSON.stringify(game.store));
  } catch {
    // Storage blocked (private mode): the game still works for this session.
  }
}

export function profiles() {
  return game.store.profiles;
}

export function createProfile(name, trackId) {
  const p = attach(newProfile(name, trackId));
  game.store.profiles.push(p);
  game.save = p;
  persist();
  return p;
}

export function selectProfile(id) {
  game.save = game.store.profiles.find(p => p.id === id) ?? null;
  persist();
}

export function deleteCurrentProfile() {
  game.store.profiles = game.store.profiles.filter(p => p !== game.save);
  game.save = null;
  persist();
}

export function setTrack(trackId) {
  const t = trackById(trackId);
  game.save.track = t.id;
  game.save.progress[t.id] = normalizeProgress(game.save.progress[t.id], t);
  persist();
}

export function currentTrack() {
  return trackById(game.save?.track);
}

export function econ() {
  return ECON[currentTrack().scale];
}

// Treasure maths (subtracting tribute and prices from the real treasure)
// only where the exercise is big and includes subtraction.
export function moneyMath() {
  const t = currentTrack();
  return t.scale === 'big' && t.ops.includes('−');
}

// Children on small exercises are just learning to read.
export function isYoung() {
  return currentTrack().scale === 'small';
}

// Lola reads aloud on her own only when this captain switched it on.
export function readsAloud() {
  return isYoung() && canSpeak() && !!game.save?.readAloud && !sound.muted;
}

// Change the treasure, clamped to 0..max. Returns the real change.
export function addCoins(delta) {
  const s = game.save;
  const before = s.coins;
  s.coins = Math.max(0, Math.min(econ().max, s.coins + delta));
  persist();
  const el = document.getElementById('coin-count');
  if (el) {
    el.textContent = fmt(s.coins);
    el.parentElement.classList.remove('bump');
    void el.offsetWidth;
    el.parentElement.classList.add('bump');
  }
  return s.coins - before;
}

// Does the captain own this shop item?
export function owns(itemId) {
  return !!game.save?.owned?.[itemId];
}

// Each island opens after one finished voyage on the previous one; the
// treasure island also needs Brko's map from the shop.
export function isUnlocked(locId) {
  const done = id => (game.save.done[id] ?? 0) >= 1;
  if (locId === 'luka') return true;
  if (locId === 'papige') return done('luka');
  if (locId === 'spilja') return done('papige');
  if (locId === 'blago') return done('spilja') && owns('karta');
  return false;
}

// ---------- Lola ----------
export function parrotHtml(text) {
  const listen = isYoung() && canSpeak() ? '<button class="btn small listen" id="listen" tabindex="-1">Slušaj</button>' : '';
  return `<div class="parrot-area">
    <div class="bubble"><div class="bubble-text" id="bubble">${text}</div>${listen}</div>
    <div class="parrot" id="lola">${art.parrot()}</div>
  </div>`;
}

let lastSaid = '';

export function say(html) {
  const bubble = document.getElementById('bubble');
  if (!bubble) return;
  lastSaid = html;
  // Keep "12 − 5" together on one line.
  bubble.innerHTML = html.replaceAll(' − ', ' − ');
  bubble.scrollTop = 0;
  restartAnimation(bubble, 'pop');
  const listen = document.getElementById('listen');
  if (listen) listen.onclick = () => speak(lastSaid);
  if (readsAloud()) speak(html);
}

// Lola reacts: 'happy' hops, 'sad' shakes her head.
export function lola(mood) {
  const el = document.getElementById('lola');
  if (el) restartAnimation(el, mood, ['happy', 'sad']);
}

export function restartAnimation(el, cls, clear = [cls]) {
  el.classList.remove(...clear);
  void el.offsetWidth;
  el.classList.add(cls);
}

// ---------- HUD pieces ----------
export function coinsHtml() {
  return `<div class="coins" title="Blago">${art.coin()}<span id="coin-count">${fmt(game.save.coins)}</span></div>`;
}

const readLabel = () => (game.save?.readAloud ? 'Čitanje: uključeno' : 'Čitanje: isključeno');

export function muteHtml() {
  const read = isYoung() && canSpeak() ? `<button class="btn small secondary" id="read-aloud">${readLabel()}</button>` : '';
  return `${read}<button class="btn small secondary" id="mute">${sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen'}</button>`;
}

export function bindMute() {
  const btn = document.getElementById('mute');
  btn.onclick = () => {
    sound.setMuted(!sound.muted);
    if (sound.muted) stopSpeaking();
    persist();
    btn.textContent = sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen';
    btn.blur();
  };
  const read = document.getElementById('read-aloud');
  if (read) {
    read.onclick = () => {
      game.save.readAloud = !game.save.readAloud;
      persist();
      read.textContent = readLabel();
      read.blur();
      if (game.save.readAloud) speak(lastSaid);
      else stopSpeaking();
    };
  }
}

// Floating text (e.g. "+12 350") rising from an element.
export function floatText(fromEl, text, kind = 'gain') {
  const box = fromEl.getBoundingClientRect();
  const st = stage.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-text ${kind}`;
  el.textContent = text;
  el.style.left = `${box.left - st.left + box.width / 2}px`;
  el.style.top = `${box.top - st.top - box.height * 1.2}px`;
  stage.appendChild(el);
  el.addEventListener('animationend', () => el.remove());
}
