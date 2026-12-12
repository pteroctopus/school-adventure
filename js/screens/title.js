// Title screen: pick a captain (each child has their own), make a new one,
// and choose the exercise ("vježba") in a table of ranges x operations.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { OPS, RANGES, TRACKS, trackById } from '../subjects/tracks.js';
import { game, stage, setKeys, profiles, createProfile, selectProfile, setTrack } from '../state.js';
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
  document.body.classList.remove('young');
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
  if (profiles().length) showCaptains();
  else showNameForm();
}

const box = () => document.getElementById('title-actions');

function showCaptains() {
  setKeys(null);
  box().innerHTML = `
    <p class="welcome">Koji kapetan plovi?</p>
    <div class="captains">
      ${profiles().map(p => `
        <div class="captain-row">
          <button class="captain-btn" data-id="${p.id}">
            <b>${escapeHtml(p.name)}</b><span>${trackById(p.track).name}</span>
          </button>
          <button class="btn small secondary" data-track="${p.id}">Vježba</button>
        </div>`).join('')}
    </div>
    <div class="row-btns"><button class="btn secondary" id="new">Novi kapetan</button></div>`;
  box().querySelectorAll('[data-id]').forEach(b => {
    b.onclick = () => {
      selectProfile(b.dataset.id);
      sound.play('click');
      showMap();
    };
  });
  box().querySelectorAll('[data-track]').forEach(b => {
    b.onclick = () => {
      selectProfile(b.dataset.track);
      showTrackPicker(game.save.track, id => {
        setTrack(id);
        showTitle();
      }, showTitle);
    };
  });
  document.getElementById('new').onclick = showNameForm;
}

function showNameForm() {
  setKeys(null);
  const canCancel = profiles().length > 0;
  box().innerHTML = `
    <label class="name-label" for="name">Kako se zoveš, kapetane?</label>
    <input id="name" class="name-input" maxlength="16" autocomplete="off" spellcheck="false">
    <div class="row-btns">
      <button class="btn" id="start">Dalje</button>
      ${canCancel ? '<button class="btn secondary" id="back">Odustani</button>' : ''}
    </div>`;
  const input = document.getElementById('name');
  input.focus();
  const next = () => {
    const name = input.value.trim() || 'Gusar';
    sound.play('click');
    showTrackPicker(null, id => {
      createProfile(name, id);
      showMap();
    }, showTitle);
  };
  document.getElementById('start').onclick = next;
  input.addEventListener('keydown', e => { if (e.key === 'Enter') next(); });
  if (canCancel) document.getElementById('back').onclick = showCaptains;
}

// Table of exercises: rows are number ranges, columns the operations.
export function showTrackPicker(currentId, onPick, onCancel) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  const cell = (r, o) => {
    const t = TRACKS.find(x => x.id === `${o.key}${r.key}`);
    return `<button class="btn track-btn${t.id === currentId ? ' current' : ''}" data-pick="${t.id}">${o.name}</button>`;
  };
  overlay.innerHTML = `
    <div class="panel picker-panel">
      <h2>Što vježbamo?</h2>
      <div class="picker-grid">
        ${RANGES.map(r => `<div class="picker-range">${r.name}</div>${OPS.map(o => cell(r, o)).join('')}`).join('')}
      </div>
      <p class="small">Do 10, 20 i 100 računa se napamet, s kratkim tekstovima koje Lola može i pročitati.
        Do milijun računa se pisano, u stupcima.</p>
      <div class="row-btns"><button class="btn secondary" id="cancel">Odustani</button></div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  overlay.querySelectorAll('[data-pick]').forEach(b => {
    b.onclick = () => {
      overlay.remove();
      sound.play('click');
      onPick(b.dataset.pick);
    };
  });
  overlay.querySelector('#cancel').onclick = () => {
    overlay.remove();
    onCancel();
  };
  setKeys(e => {
    if (e.key === 'Escape') {
      overlay.remove();
      onCancel();
    }
  });
}
