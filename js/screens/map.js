// Treasure map: pick a destination, sail there leg by leg along the island
// chain, maybe meet Krivonos on the way.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { PORT } from '../story/port.js';
import { JUNGLE } from '../story/jungle.js';
import { CAVE } from '../story/cave.js';
import { TREASURE } from '../story/treasure.js';
import {
  game, stage, setKeys, persist, say, parrotHtml, coinsHtml, muteHtml, bindMute, isUnlocked, owns, econ, currentTrack, isYoung,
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
  { id: 'spilja', name: CAVE.name, x: 990, y: 620, labelX: 990, labelY: 740 },
  { id: 'blago', name: TREASURE.name, x: 1330, y: 300, labelX: 1330, labelY: 410 },
];

// Krivonos only bothers sailors who have something to take (econ().minForPirates).
const PIRATE_CHANCE = 0.4;
const LEG_MS = 2200;

let sailing = false;

const nameOf = id => LOCATIONS.find(l => l.id === id).name;
const done = id => (game.save.done[id] ?? 0) >= 1;

function defaultText() {
  const s = game.save;
  if (!s.introSeen) {
    s.introSeen = true;
    persist();
    if (isYoung()) return 'Ahoj! Ja sam papiga Lola. Tražimo blago! Prvo idemo u <b>luku</b>. Klikni na luku.';
    return 'Ahoj, kapetane! Ja sam papiga Lola. Stari gusar Brko sakrio je blago negdje na ovim otocima. '
      + 'Prvo moramo opremiti brod u <b>Luci Sidrište</b>. Trgovci su lukavi, zato dobro računaj! Klikni na luku.';
  }
  if (s.won) return 'Pronašao si Brkovo blago! Možeš i dalje ploviti, vježbati i skupljati zlatnike za trgovinu.';
  if (isUnlocked('blago')) return 'Imamo Brkovu kartu! Plovimo na <b>Otok blaga</b> po Brkovo blago!';
  if (done('spilja')) return 'Vrata špilje su otvorena! Za <b>Otok blaga</b> trebamo Brkovu kartu iz trgovine u luci.';
  if (isUnlocked('spilja') && !done('spilja')) return 'Most je gotov! Sad možemo u <b>Špilju kostura</b>. Klikni na špilju.';
  if (isUnlocked('papige') && !done('papige')) {
    return 'Brod je spreman! Sad možemo ploviti na <b>Otok papiga</b>. Pazi, na moru ima gusara! Klikni na otok.';
  }
  return `Brod je usidren: <b>${nameOf(s.at)}</b>. Kamo plovimo, kapetane?`;
}

function lockedText(id) {
  if (id === 'papige') return 'Prvo moramo opremiti brod u <b>Luci Sidrište</b>. Onda plovimo na Otok papiga!';
  if (id === 'spilja') return 'Špilja kostura se otvara kad izgradimo most na <b>Otoku papiga</b>.';
  if (!done('spilja')) return 'Prvo moramo otvoriti kamena vrata u <b>Špilji kostura</b>.';
  return 'Za Otok blaga trebamo <b>Brkovu kartu</b>. Kupi je u trgovini u luci!';
}

export function showMap(message) {
  setKeys(null);
  sailing = false;
  document.body.classList.toggle('young', isYoung());
  const s = game.save;
  const locs = LOCATIONS.map(l => ({ ...l, open: isUnlocked(l.id), found: l.id === 'blago' && !!s.won }));
  stage.innerHTML = `
    <div class="screen map-screen">
      <div class="bg">${art.mapScene(locs, s.at, s.sails)}</div>
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="home">Izbornik</button>
          <span class="captain">Kapetan ${escapeHtml(s.name)}</span>
          <span class="track-tag">${currentTrack().name}</span>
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
      say(lockedText(loc.id));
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

// The legs between two islands on the chain, each with its direction.
function legs(from, to) {
  const i = art.CHAIN.indexOf(from);
  const j = art.CHAIN.indexOf(to);
  const step = j > i ? 1 : -1;
  const out = [];
  for (let k = i; k !== j; k += step) {
    const [lo, hi] = step > 0 ? [k, k + 1] : [k - 1, k];
    out.push({ path: document.getElementById(`route-${art.CHAIN[lo]}-${art.CHAIN[hi]}`), forward: step > 0 });
  }
  return out;
}

function sail(from, to) {
  sailing = true;
  const s = game.save;
  const shipEl = document.getElementById('map-ship');
  const inner = shipEl.querySelector('.map-ship-inner');
  const route = legs(from, to).map(l => ({ ...l, len: l.path.getTotalLength() }));
  const at = (leg, t) => leg.path.getPointAtLength(leg.len * (leg.forward ? t : 1 - t));
  const place = (leg, t) => {
    const pt = at(leg, t);
    shipEl.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  };
  const face = leg => {
    const left = at(leg, 1).x < at(leg, 0).x;
    inner.setAttribute('transform', left ? 'scale(-1 1)' : '');
  };
  const meet = s.coins >= econ().minForPirates && (s.trips === 0 || Math.random() < PIRATE_CHANCE);
  s.trips++;
  persist();
  say(`Dižemo sidro! Plovimo prema: <b>${nameOf(to)}</b>.`);

  const arrive = () => {
    s.at = to;
    persist();
    sailing = false;
    startVoyage(to);
  };
  const sailFrom = (n, t0) => {
    if (n >= route.length) {
      arrive();
      return;
    }
    const leg = route[n];
    face(leg);
    animate(LEG_MS * (1 - t0), k => place(leg, t0 + (1 - t0) * k), () => sailFrom(n + 1, 0));
  };
  if (!meet) {
    sailFrom(0, 0);
    return;
  }
  // Krivonos waits halfway along the first leg.
  const first = route[0];
  face(first);
  animate(LEG_MS / 2, k => place(first, k * 0.5), () => {
    const mid = at(first, 0.5);
    const pirate = document.getElementById('map-pirate');
    say('Gusari na vidiku! Crna jedra... to je kapetan <b>Krivonos</b>!');
    sound.play('alarm');
    animate(1200, k => {
      pirate.setAttribute('transform', `translate(${mid.x + 420 - 330 * k} ${mid.y - 10})`);
    }, () => setTimeout(() => startEncounter(() => {
      say('Krivonos je otišao. Plovimo dalje!');
      animate(900, k => pirate.setAttribute('transform', `translate(${mid.x + 90 + 500 * k} ${mid.y - 10})`), () => {});
      sailFrom(0, 0.5);
    }), 400));
  });
}
