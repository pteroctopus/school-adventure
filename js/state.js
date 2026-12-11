// Shared game state: the save, keyboard routing, Lola's bubble, coins.

import * as art from './art.js';
import { sound } from './sound.js';
import { newProgress, normalizeProgress } from './progress.js';
import { fmt } from './util.js';

const SAVE_KEY = 'potraga-za-blagom-v1';
export const MAX_COINS = 999999;
export const ZLATNIK = ['zlatnik', 'zlatnika', 'zlatnika'];

export const stage = document.getElementById('stage');
export const game = { save: loadSave(), keyHandler: null };

document.addEventListener('keydown', e => {
  if (game.keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey) game.keyHandler(e);
});

export function setKeys(fn) {
  game.keyHandler = fn;
}

function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s && s.version === 1 && typeof s.name === 'string') {
      s.math = normalizeProgress(s.math);
      s.coins = Number(s.coins) || 0;
      s.voyages = Number(s.voyages) || 0;
      // Economy 2: rewards in thousands, so the treasure grows towards a million.
      if (s.economy !== 2) {
        s.coins = Math.min(MAX_COINS, s.coins * 1000);
        s.economy = 2;
      }
      s.at ??= 'luka';
      s.done ??= { luka: s.voyages };
      s.trips ??= 0;
      s.owned ??= {};
      s.sails ??= 'bijela';
      sound.setMuted(!!s.muted);
      return s;
    }
  } catch {
    // Unreadable save: start fresh.
  }
  return null;
}

export function persist() {
  try {
    if (game.save) localStorage.setItem(SAVE_KEY, JSON.stringify(game.save));
    else localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage blocked (private mode): the game still works for this session.
  }
}

export function newSave(name) {
  return {
    version: 1, economy: 2, name, coins: 0, voyages: 0, done: {}, at: 'luka', trips: 0, owned: {}, sails: 'bijela',
    muted: sound.muted, introSeen: false, math: newProgress(),
  };
}

// Change the treasure, clamped to 0..MAX_COINS. Returns the real change.
export function addCoins(delta) {
  const s = game.save;
  const before = s.coins;
  s.coins = Math.max(0, Math.min(MAX_COINS, s.coins + delta));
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
  return `<div class="parrot-area">
    <div class="bubble"><div class="bubble-text" id="bubble">${text}</div></div>
    <div class="parrot" id="lola">${art.parrot()}</div>
  </div>`;
}

export function say(html) {
  const bubble = document.getElementById('bubble');
  if (!bubble) return;
  // Keep "12 − 5" together on one line.
  bubble.innerHTML = html.replaceAll(' − ', ' − ');
  bubble.scrollTop = 0;
  restartAnimation(bubble, 'pop');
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

export function muteHtml() {
  return `<button class="btn small secondary" id="mute">${sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen'}</button>`;
}

export function bindMute() {
  const btn = document.getElementById('mute');
  btn.onclick = () => {
    sound.setMuted(!sound.muted);
    game.save.muted = sound.muted;
    persist();
    btn.textContent = sound.muted ? 'Zvuk: isključen' : 'Zvuk: uključen';
    btn.blur();
  };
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
