// Treasure map: pick a destination, sail there, maybe meet Krivonos on the way.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { PORT } from '../story/port.js';
import { JUNGLE } from '../story/jungle.js';
import {
  game, stage, setKeys, persist, say, parrotHtml, coinsHtml, muteHtml, bindMute, isUnlocked,
} from '../state.js';
import { escapeHtml } from '../util.js';
import { showTitle } from './title.js';
import { showParents } from './parents.js';
import { startVoyage } from './voyage.js';
import { startEncounter } from './encounter.js';
import { showShop } from './shop.js';

const LOCATIONS = [
  { id: 'luka', name: PORT.name, x: 270, y: 680, labelX: 270, labelY: 515 },
  { id: 'papige', name: JUNGLE.name, x: 720, y: 390, labelX: 720, labelY: 505 },
  { id: 'spilja', name: 'Špilja kostura', x: 990, y: 620, labelX: 990, labelY: 740 },
  { id: 'blago', name: 'Otok blaga', x: 1330, y: 300, labelX: 1330, labelY: 410 },
];

// Krivonos only bothers sailors who have something to take.
const MIN_COINS_FOR_PIRATES = 10000;
const PIRATE_CHANCE = 0.4;

let sailing = false;

const nameOf = id => LOCATIONS.find(l => l.id === id).name;

function defaultText() {
  const s = game.save;
  if (!s.introSeen) {
    s.introSeen = true;
    persist();
    return 'Ahoj, kapetane! Ja sam papiga Lola. Stari gusar Brko sakrio je blago negdje na ovim otocima. '
      + 'Prvo moramo opremiti brod u <b>Luci Sidrište</b>. Trgovci su lukavi, zato dobro računaj! Klikni na luku.';
  }
  if (isUnlocked('papige') && !s.done.papige) {
    return 'Brod je spreman! Sad možemo ploviti na <b>Otok papiga</b>. Pazi, na moru ima gusara! Klikni na otok.';
  }
  return `Brod je usidren: <b>${nameOf(s.at)}</b>. Kamo plovimo, kapetane?`;
}

export function showMap(message) {
  setKeys(null);
  sailing = false;
  const s = game.save;
  const locs = LOCATIONS.map(l => ({ ...l, open: isUnlocked(l.id) }));
  stage.innerHTML = `
    <div class="screen map-screen">
      <div class="bg">${art.mapScene(locs, s.at, s.sails)}</div>
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="home">Izbornik</button>
          <span class="captain">Kapetan ${escapeHtml(s.name)}</span>
        </div>
        <div class="hud-group">${coinsHtml()}
          <button class="btn small" id="shop">Trgovina</button>${muteHtml()}
          <button class="btn small secondary" id="parents">Za roditelje</button>
        </div>
      </header>
      ${parrotHtml(message ?? defaultText())}
    </div>`;
  document.getElementById('home').onclick = () => { if (!sailing) showTitle(); };
  document.getElementById('parents').onclick = () => { if (!sailing) showParents(); };
  document.getElementById('shop').onclick = () => {
    if (sailing) return;
    if (s.at === 'luka') showShop();
    else say('Trgovina je u <b>Luci Sidrište</b>. Doplovi u luku pa možeš kupovati.');
  };
  bindMute();
  stage.querySelectorAll('.loc').forEach(g => g.addEventListener('click', () => {
    if (sailing) return;
    const loc = locs.find(l => l.id === g.dataset.loc);
    if (!loc.open) {
      say(loc.id === 'papige'
        ? 'Prvo moramo opremiti brod u <b>Luci Sidrište</b>. Onda plovimo na Otok papiga!'
        : `<b>${loc.name}</b> još nije ucrtan na kartu. Uskoro plovimo i tamo!`);
      return;
    }
    sound.play('click');
    if (loc.id === s.at) startVoyage(loc.id);
    else sail(s.at, loc.id);
  }));
}

// Run fn(k) for k from 0 to 1 over ms milliseconds, then done().
function animate(ms, fn, done) {
  const start = performance.now();
  const step = now => {
    const k = Math.min(1, (now - start) / ms);
    fn(k);
    if (k < 1) requestAnimationFrame(step);
    else done();
  };
  requestAnimationFrame(step);
}

function sail(from, to) {
  sailing = true;
  const s = game.save;
  const forward = from === 'luka';
  const path = document.getElementById('route-luka-papige');
  const len = path.getTotalLength();
  const shipEl = document.getElementById('map-ship');
  shipEl.querySelector('.map-ship-inner').setAttribute('transform', forward ? '' : 'scale(-1 1)');
  const at = t => path.getPointAtLength(len * (forward ? t : 1 - t));
  const place = t => {
    const pt = at(t);
    shipEl.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  };
  const meet = s.coins >= MIN_COINS_FOR_PIRATES && (s.trips === 0 || Math.random() < PIRATE_CHANCE);
  s.trips++;
  persist();
  say(`Dižemo sidro! Plovimo prema: <b>${nameOf(to)}</b>.`);

  const arrive = () => {
    s.at = to;
    persist();
    sailing = false;
    startVoyage(to);
  };
  if (!meet) {
    animate(2600, k => place(k), arrive);
    return;
  }
  animate(1300, k => place(k * 0.5), () => {
    const mid = at(0.5);
    const pirate = document.getElementById('map-pirate');
    say('Gusari na vidiku! Crna jedra... to je kapetan <b>Krivonos</b>!');
    sound.play('alarm');
    animate(1200, k => {
      pirate.setAttribute('transform', `translate(${mid.x + 420 - 330 * k} ${mid.y - 10})`);
    }, () => setTimeout(() => startEncounter(() => {
      say('Krivonos je otišao. Plovimo dalje!');
      animate(900, k => pirate.setAttribute('transform', `translate(${mid.x + 90 + 500 * k} ${mid.y - 10})`), () => {});
      animate(1300, k => place(0.5 + k * 0.5), arrive);
    }), 400));
  });
}
