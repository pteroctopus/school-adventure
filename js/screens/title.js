// Title screen: name entry or "welcome back".

import * as art from '../art.js';
import { sound } from '../sound.js';
import { game, stage, setKeys, persist, newSave } from '../state.js';
import { escapeHtml } from '../util.js';
import { VERSION } from '../version.js';
import { showMap } from './map.js';

// Phones and tablets: full screen hides the browser bars and gives the game room.
function canFullscreen() {
  return document.body.classList.contains('touch') && !!document.documentElement.requestFullscreen
    && !document.fullscreenElement;
}

async function enterFullscreen(button) {
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    button.remove();
    await screen.orientation?.lock?.('landscape');
  } catch {
    // Not allowed here (e.g. iPhone Safari) or no orientation lock: keep going as is.
  }
}

export function showTitle() {
  setKeys(null);
  stage.innerHTML = `
    <div class="screen title-screen">
      <div class="bg">${art.titleScene(game.save?.sails)}</div>
      <div class="title-box panel">
        <h1>Potraga za blagom</h1>
        <p class="subtitle">Gusarska škola matematike</p>
        <div id="title-actions"></div>
      </div>
      <div class="version">Verzija: ${escapeHtml(VERSION)}</div>
      ${canFullscreen() ? '<button class="btn small fullscreen-btn" id="fullscreen">Cijeli zaslon</button>' : ''}
    </div>`;
  const full = document.getElementById('fullscreen');
  if (full) full.onclick = () => enterFullscreen(full);
  const box = document.getElementById('title-actions');

  const nameForm = isRestart => {
    setKeys(null);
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
      game.save = newSave(input.value.trim() || 'Gusar');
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
      <p class="welcome">Dobro došao natrag!<br><b>Kapetan ${escapeHtml(game.save.name)}</b></p>
      <div class="row-btns">
        <button class="btn" id="continue">Nastavi</button>
        <button class="btn secondary" id="new">Nova igra</button>
      </div>`;
    const go = () => { sound.play('click'); showMap(); };
    document.getElementById('continue').onclick = go;
    document.getElementById('new').onclick = () => nameForm(true);
    setKeys(e => { if (e.key === 'Enter') go(); });
  };

  if (game.save) welcomeBack();
  else nameForm(false);
}
