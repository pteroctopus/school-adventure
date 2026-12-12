// Šime's shop in the port. On big exercises with subtraction every purchase
// is a subtraction with the real treasure: how much is left, or, when it is
// not enough, how much is missing. On other exercises a purchase costs one
// task of the exercise, and prices are small.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { taskFromNumbers } from '../subjects/subtraction.js';
import { makeTrackTask } from '../subjects/tracks.js';
import { pickSkill } from '../progress.js';
import { makeWidget, hintFor, solutionFor, helpText } from '../ui/solve.js';
import {
  game, stage, setKeys, persist, say, lola, parrotHtml, coinsHtml, muteHtml, bindMute, addCoins, moneyMath,
  currentTrack, ZLATNIK,
} from '../state.js';
import { fmt, nWord } from '../util.js';
import { showMap } from './map.js';
import { keypadHtml } from '../ui/keypad.js';

export const ITEMS = [
  // costs: sentence start with the verb in the right number; acc: "vrati se po ...".
  { id: 'oklop', name: 'Oklop za brod', costs: 'Oklop za brod košta', acc: 'oklop', price: 120000, small: 30,
    desc: 'U borbi s gusarima tvoj brod ima 4 srca umjesto 3.' },
  { id: 'topovi', name: 'Jači topovi', costs: 'Jači topovi koštaju', acc: 'jače topove', price: 150000, small: 40,
    desc: 'Krivonos u borbi ima samo 2 srca.' },
  { id: 'talisman', name: 'Lolin talisman', costs: 'Lolin talisman košta', acc: 'Lolin talisman', price: 90000, small: 20,
    desc: 'Prvi promašaj u svakoj borbi ne košta srce.' },
  { id: 'crvena', name: 'Crvena jedra', costs: 'Crvena jedra koštaju', acc: 'crvena jedra', price: 40000, small: 10, sails: true,
    desc: 'Brod dobiva crvena jedra.' },
  { id: 'plava', name: 'Plava jedra', costs: 'Plava jedra koštaju', acc: 'plava jedra', price: 40000, small: 10, sails: true,
    desc: 'Brod dobiva plava jedra.' },
  { id: 'zlatna', name: 'Zlatna jedra', costs: 'Zlatna jedra koštaju', acc: 'zlatna jedra', price: 250000, small: 60, sails: true,
    desc: 'Najljepša jedra na svim morima.' },
  { id: 'karta', name: 'Brkova karta', costs: 'Brkova karta košta', acc: 'Brkovu kartu', price: 200000, small: 50,
    desc: 'Pokazuje put do Otoka blaga. Treba ti nakon Špilje kostura.' },
];

const MAX_ATTEMPTS = 3;
const WELCOME = 'Ovo je trgovina trgovca Šime. Ovdje kupuješ opremu za brod. '
  + 'Kad nešto kupuješ, sam izračunaj koliko ti zlatnika ostaje!';
const WELCOME_TASK = 'Ovo je trgovina trgovca Šime. Za svaku kupnju riješi jedan Šimin zadatak!';

const priceOf = item => (currentTrack().scale === 'big' ? item.price : item.small);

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
      ${parrotHtml(moneyMath() ? WELCOME : WELCOME_TASK)}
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
        <div class="card-foot"><span class="card-price">${art.coin()}${fmt(priceOf(item))}</span>${action}</div>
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
  const price = priceOf(item);
  const enough = s.coins >= price;
  const treasureMaths = moneyMath();
  if (!enough && !treasureMaths) {
    sound.play('wrong');
    say(`Za ${item.acc} trebaš <b>${nWord(price, ZLATNIK)}</b>, a imaš <b>${fmt(s.coins)}</b>. Skupi još <b>${fmt(price - s.coins)}</b> pa se vrati!`);
    return;
  }
  let task;
  if (!treasureMaths) task = makeTrackTask(pickSkill(game.save.math, currentTrack()));
  else task = enough ? taskFromNumbers(s.coins, price, item.name) : taskFromNumbers(price, s.coins, item.name);
  let attempts = 0;
  let done = false;
  let question;
  if (!treasureMaths) question = `${item.costs} <b>${nWord(price, ZLATNIK)}</b>. Riješi Šimin zadatak i kupi!`;
  else if (enough) question = `Imaš <b>${nWord(s.coins, ZLATNIK)}</b>. ${item.costs} <b>${fmt(price)}</b>. Koliko će ti zlatnika ostati?`;
  else question = `${item.costs} <b>${fmt(price)}</b>, a ti imaš samo <b>${fmt(s.coins)}</b>. Koliko ti zlatnika još nedostaje?`;
  $('board').innerHTML = `
    <div class="board-head"><span>${item.name}</span><span class="card-price">${art.coin()}${fmt(price)}</span></div>
    <p class="shop-q">${question}</p>
    <div id="work" class="work"></div>
    <div id="feedback" class="feedback"></div>
    <div class="row-btns">
      <button class="btn" id="check">Provjeri</button>
      <button class="btn secondary" id="cancel">Odustani</button>
    </div>
    <p class="keys-help">${helpText(task)}</p>
    ${keypadHtml()}`;
  if (!treasureMaths) say('Šime ti daje zadatak. Kad ga riješiš, oprema je tvoja!');
  else say(enough ? 'Prije kupnje izračunaj koliko će ti zlatnika ostati.'
    : 'Nemaš dovoljno zlatnika. Izračunaj koliko ti još nedostaje, pa znaš koliko trebaš skupiti.');
  const widget = makeWidget($('work'), task);
  const feedback = (text, kind = '') => {
    $('feedback').textContent = text;
    $('feedback').className = `feedback ${kind}`;
  };
  const back = () => showItems();

  const complete = msg => {
    done = true;
    if (enough) {
      addCoins(-price);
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
      if (!treasureMaths) complete(`Kupljeno: <b>${item.name}</b>! ${item.desc}`);
      else {
        complete(enough
          ? `Kupljeno: <b>${item.name}</b>! Ostalo ti je <b>${nWord(task.answer, ZLATNIK)}</b>. ${item.desc}`
          : `Točno! Skupi još <b>${nWord(task.answer, ZLATNIK)}</b> pa se vrati po ${item.acc}.`);
      }
      return;
    }
    attempts++;
    sound.play('wrong');
    lola('sad');
    if (attempts >= MAX_ATTEMPTS) {
      widget.reveal();
      feedback('Evo točnog rješenja.', 'bad');
      complete(`<span class="small">Pogledajmo zajedno:</span> ${solutionFor(task)}${enough ? `<br>Kupljeno: <b>${item.name}</b>!` : ''}`);
      return;
    }
    widget.markWrong(r);
    feedback(task.mode === 'mental' ? 'Nije točno. Pokušaj još jednom.' : 'Nije točno. Crvene kućice treba popraviti.', 'bad');
    say(hintFor(task, r, attempts));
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
