// Šime's shop in the port. Every purchase is a subtraction with the real
// treasure: how much is left, or, when it is not enough, how much is missing.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { taskFromNumbers, columnHint, borrowHint, fullSolution } from '../subjects/subtraction.js';
import { ColumnInput } from '../ui/inputs.js';
import {
  game, stage, setKeys, persist, say, lola, parrotHtml, coinsHtml, muteHtml, bindMute, addCoins, ZLATNIK,
} from '../state.js';
import { fmt, nWord } from '../util.js';
import { showMap } from './map.js';
import { keypadHtml } from '../ui/keypad.js';

export const ITEMS = [
  // costs: sentence start with the verb in the right number; acc: "vrati se po ...".
  { id: 'oklop', name: 'Oklop za brod', costs: 'Oklop za brod košta', acc: 'oklop', price: 120000,
    desc: 'U borbi s gusarima tvoj brod ima 4 srca umjesto 3.' },
  { id: 'topovi', name: 'Jači topovi', costs: 'Jači topovi koštaju', acc: 'jače topove', price: 150000,
    desc: 'Krivonos u borbi ima samo 2 srca.' },
  { id: 'talisman', name: 'Lolin talisman', costs: 'Lolin talisman košta', acc: 'Lolin talisman', price: 90000,
    desc: 'Prvi promašaj u svakoj borbi ne košta srce.' },
  { id: 'crvena', name: 'Crvena jedra', costs: 'Crvena jedra koštaju', acc: 'crvena jedra', price: 40000, sails: true,
    desc: 'Brod dobiva crvena jedra.' },
  { id: 'plava', name: 'Plava jedra', costs: 'Plava jedra koštaju', acc: 'plava jedra', price: 40000, sails: true,
    desc: 'Brod dobiva plava jedra.' },
  { id: 'zlatna', name: 'Zlatna jedra', costs: 'Zlatna jedra koštaju', acc: 'zlatna jedra', price: 250000, sails: true,
    desc: 'Najljepša jedra na svim morima.' },
  { id: 'karta', name: 'Brkova karta', costs: 'Brkova karta košta', acc: 'Brkovu kartu', price: 200000,
    desc: 'Pokazuje put do Otoka blaga. Treba ti nakon Špilje kostura.' },
];

const MAX_ATTEMPTS = 3;
const WELCOME = 'Ovo je trgovina trgovca Šime. Ovdje kupuješ opremu za brod. '
  + 'Kad nešto kupuješ, sam izračunaj koliko ti zlatnika ostaje!';

const $ = id => document.getElementById(id);

export function showShop() {
  stage.innerHTML = `
    <div class="screen task-screen shop-screen">
      <div class="bg">${art.portScene()}</div>
      <header class="hud">
        <div class="hud-group">
          <button class="btn small secondary" id="to-map">Karta</button>
          <span class="loc-name">Trgovina</span>
        </div>
        <div class="hud-group">${coinsHtml()}${muteHtml()}</div>
      </header>
      ${parrotHtml(WELCOME)}
      <section class="board panel" id="board"></section>
    </div>`;
  $('to-map').onclick = () => showMap();
  bindMute();
  showItems();
}

function owned(item) {
  return !!game.save.owned[item.id];
}

function showItems() {
  const s = game.save;
  const card = item => {
    let action;
    if (!owned(item)) action = `<button class="btn small" data-buy="${item.id}">Kupi</button>`;
    else if (!item.sails) action = '<span class="owned-tag">Kupljeno ✓</span>';
    else if (s.sails === item.id) action = '<span class="owned-tag">Na brodu ✓</span>';
    else action = `<button class="btn small secondary" data-wear="${item.id}">Postavi</button>`;
    return `
      <div class="card${owned(item) ? ' owned' : ''}">
        <div class="card-icon">${art.shopIcon(item.id)}</div>
        <div class="card-name">${item.name}</div>
        <div class="card-desc">${item.desc}</div>
        <div class="card-foot"><span class="card-price">${art.coin()}${fmt(item.price)}</span>${action}</div>
      </div>`;
  };
  $('board').innerHTML = `
    <div class="board-head"><span>Oprema za brod</span>
      ${s.sails !== 'bijela' ? '<button class="btn small secondary" id="white">Vrati bijela jedra</button>' : ''}</div>
    <div class="shop-grid">${ITEMS.map(card).join('')}</div>`;
  $('board').querySelectorAll('[data-buy]').forEach(b => {
    b.onclick = () => buy(ITEMS.find(i => i.id === b.dataset.buy));
  });
  $('board').querySelectorAll('[data-wear]').forEach(b => {
    b.onclick = () => wearSails(b.dataset.wear);
  });
  const white = $('white');
  if (white) white.onclick = () => wearSails('bijela');
  setKeys(e => { if (e.key === 'Escape') showMap(); });
}

function wearSails(id) {
  game.save.sails = id;
  persist();
  sound.play('click');
  say(id === 'bijela' ? 'Vratili smo stara bijela jedra.' : 'Nova jedra su na brodu. Vidjet ćeš ih na karti i u borbi!');
  showItems();
}

function buy(item) {
  const s = game.save;
  const enough = s.coins >= item.price;
  const task = enough ? taskFromNumbers(s.coins, item.price, item.name) : taskFromNumbers(item.price, s.coins, item.name);
  let attempts = 0;
  let done = false;
  $('board').innerHTML = `
    <div class="board-head"><span>${item.name}</span><span class="card-price">${art.coin()}${fmt(item.price)}</span></div>
    <p class="shop-q">${enough
      ? `Imaš <b>${nWord(s.coins, ZLATNIK)}</b>. ${item.costs} <b>${fmt(item.price)}</b>. Koliko će ti zlatnika ostati?`
      : `${item.costs} <b>${fmt(item.price)}</b>, a ti imaš samo <b>${fmt(s.coins)}</b>. Koliko ti zlatnika još nedostaje?`}</p>
    <div id="work" class="work"></div>
    <div id="feedback" class="feedback"></div>
    <div class="row-btns">
      <button class="btn" id="check">Provjeri</button>
      <button class="btn secondary" id="cancel">Odustani</button>
    </div>
    <p class="keys-help">Upisuj znamenke zdesna nalijevo. Posuđivanje možeš zapisati iznad brojeva (strelica ↑). Enter = provjeri.</p>
    ${keypadHtml()}`;
  say(enough ? 'Prije kupnje izračunaj koliko će ti zlatnika ostati.'
    : 'Nemaš dovoljno zlatnika. Izračunaj koliko ti još nedostaje, pa znaš koliko trebaš skupiti.');
  const widget = new ColumnInput($('work'), task);
  const feedback = (text, kind = '') => {
    $('feedback').textContent = text;
    $('feedback').className = `feedback ${kind}`;
  };
  const back = () => showItems();

  const complete = msg => {
    done = true;
    if (enough) {
      addCoins(-item.price);
      s.owned[item.id] = true;
      if (item.sails) s.sails = item.id;
      persist();
      sound.play('unlock');
    }
    lola('happy');
    say(msg);
    $('check').textContent = 'Natrag u trgovinu';
    $('cancel').hidden = true;
  };

  const check = () => {
    if (done) {
      back();
      return;
    }
    const r = widget.check();
    if (r.status === 'incomplete') {
      feedback('Upiši cijeli rezultat.', 'info');
      return;
    }
    if (r.status === 'ok') {
      widget.lock();
      feedback('Točno!', 'ok');
      complete(enough
        ? `Kupljeno: <b>${item.name}</b>! Ostalo ti je <b>${nWord(task.answer, ZLATNIK)}</b>. ${item.desc}`
        : `Točno! Skupi još <b>${nWord(task.answer, ZLATNIK)}</b> pa se vrati po ${item.acc}.`);
      return;
    }
    attempts++;
    sound.play('wrong');
    lola('sad');
    if (attempts >= MAX_ATTEMPTS) {
      widget.reveal();
      feedback('Evo točnog rješenja.', 'bad');
      complete(`<span class="small">Pogledajmo zajedno:</span>${fullSolution(task)}${enough ? `<br>Kupljeno: <b>${item.name}</b>!` : ''}`);
      return;
    }
    widget.markWrong(r);
    feedback('Nije točno. Crvene kućice treba popraviti.', 'bad');
    say(r.focus.kind === 'mark' ? borrowHint(task, r.focus.p, attempts) : columnHint(task, r.focus.p, attempts));
  };

  $('check').onclick = e => { e.currentTarget.blur(); check(); };
  $('cancel').onclick = back;
  setKeys(e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      check();
    } else if (e.key === 'Escape') {
      back();
    } else if (!done && widget.handleKey(e)) {
      e.preventDefault();
    }
  });
}
