// Krivonos stops the ship: pay a tribute (written subtraction with the real
// treasure) or fight a cannon duel (quick mental subtraction against a timer).

import * as art from '../art.js';
import { sound } from '../sound.js';
import { makeTask, taskFromNumbers, columnHint, borrowHint, fullSolution } from '../subjects/subtraction.js';
import { ColumnInput, MentalInput } from '../ui/inputs.js';
import { game, stage, setKeys, addCoins, ZLATNIK } from '../state.js';
import { fmt, nWord, randInt, roundTo } from '../util.js';

const ROUND_SECONDS = 20;
const LIVES = 3;
const MAX_ATTEMPTS = 3;

// Cannon muzzles and hull centres in the battle scene (viewBox 1000 x 360).
const SHIPS = {
  player: { gun: [300, 185], hull: [230, 175] },
  pirate: { gun: [710, 185], hull: [780, 175] },
};

export function startEncounter(onDone) {
  const s = game.save;
  const tribute = Math.max(1000, roundTo(s.coins * (0.1 + Math.random() * 0.1), 50));
  const overlay = document.createElement('div');
  overlay.className = 'overlay encounter';
  overlay.innerHTML = `
    <div class="panel enc-panel">
      <div class="enc-scene">${art.battleScene()}</div>
      <div class="enc-body" id="enc-body"></div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const body = overlay.querySelector('#enc-body');
  const $ = sel => body.querySelector(sel);
  let frame = 0;

  const finish = () => {
    cancelAnimationFrame(frame);
    setKeys(null);
    overlay.remove();
    onDone();
  };

  const sailAway = () => {
    setKeys(null);
    overlay.querySelector('#b-pirate').classList.add('flee');
    setTimeout(finish, 1000);
  };

  const foot = (fb, kind = '') => {
    const el = $('#enc-fb');
    el.textContent = fb;
    el.className = `feedback ${kind}`;
  };

  // Cannonball from one ship to the other, then a BUM on the target.
  const fire = (from, done) => {
    const to = from === 'player' ? 'pirate' : 'player';
    const ball = overlay.querySelector('#b-ball');
    const boom = overlay.querySelector('#b-boom');
    const [x0, y0] = SHIPS[from].gun;
    const [x1, y1] = SHIPS[to].hull;
    sound.play('boom');
    const start = performance.now();
    const step = now => {
      const k = Math.min(1, (now - start) / 650);
      ball.setAttribute('cx', x0 + (x1 - x0) * k);
      ball.setAttribute('cy', y0 + (y1 - y0) * k - 4 * 110 * k * (1 - k));
      if (k < 1) {
        frame = requestAnimationFrame(step);
        return;
      }
      ball.setAttribute('cx', -50);
      boom.setAttribute('x', x1);
      boom.setAttribute('y', y1 - 60);
      const target = overlay.querySelector(`#b-${to}`);
      target.classList.remove('hit');
      void target.getBoundingClientRect();
      target.classList.add('hit');
      setTimeout(() => boom.setAttribute('x', -200), 600);
      setTimeout(done, 700);
    };
    frame = requestAnimationFrame(step);
  };

  function intro() {
    setKeys(null);
    body.innerHTML = `
      <div class="enc-talk">
        <div class="enc-captain">${art.captain()}</div>
        <div class="enc-speech">
          <p>Stoj, mornaru! Ja sam kapetan <b>Krivonos</b>. Daj mi <b>${nWord(tribute, ZLATNIK)}</b>
            ili ćemo se tući topovima!</p>
          <div class="row-btns">
            <button class="btn secondary" id="pay">Platit ću</button>
            <button class="btn" id="fight">Borit ću se!</button>
          </div>
        </div>
      </div>`;
    $('#pay').onclick = () => payPhase(false);
    $('#fight').onclick = fightPhase;
  }

  function payPhase(lost) {
    const task = taskFromNumbers(s.coins, tribute, 'Danak');
    let attempts = 0;
    let done = false;
    body.innerHTML = `
      <p class="enc-q">${lost ? 'Krivonos je ovaj put jači, moraš platiti. ' : ''}Imaš <b>${nWord(s.coins, ZLATNIK)}</b>,
        a Krivonos uzima <b>${fmt(tribute)}</b>. Koliko ti zlatnika ostaje?</p>
      <div class="enc-work" id="enc-work"></div>
      <p class="enc-hint" id="enc-hint"></p>
      <div class="enc-foot"><span class="feedback" id="enc-fb"></span><button class="btn" id="enc-check">Provjeri</button></div>`;
    const widget = new ColumnInput($('#enc-work'), task);
    const btn = $('#enc-check');
    const hint = html => { $('#enc-hint').innerHTML = html.replaceAll(' − ', ' − '); };
    const paid = text => {
      addCoins(-tribute);
      done = true;
      btn.textContent = 'Ploviti dalje';
      hint(text);
    };
    const check = () => {
      if (done) {
        sailAway();
        return;
      }
      const r = widget.check();
      if (r.status === 'incomplete') {
        foot('Upiši cijeli rezultat.', 'info');
        return;
      }
      if (r.status === 'ok') {
        widget.lock();
        sound.play('correct');
        foot('Točno!', 'ok');
        paid(`Krivonos je uzeo danak i otplovio. Ostalo ti je <b>${nWord(task.answer, ZLATNIK)}</b>.`);
        return;
      }
      attempts++;
      sound.play('wrong');
      if (attempts >= MAX_ATTEMPTS) {
        widget.reveal();
        foot('Evo točnog rješenja.', 'bad');
        paid(fullSolution(task));
        return;
      }
      widget.markWrong(r);
      foot('Nije točno. Crvene kućice treba popraviti.', 'bad');
      hint(r.focus.kind === 'mark' ? borrowHint(task, r.focus.p, attempts) : columnHint(task, r.focus.p, attempts));
    };
    btn.onclick = e => { e.currentTarget.blur(); check(); };
    setKeys(e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        check();
      } else if (!done && widget.handleKey(e)) {
        e.preventDefault();
      }
    });
  }

  function fightPhase() {
    let me = LIVES;
    let him = LIVES;
    let widget = null;
    let task = null;
    let busy = true;
    body.innerHTML = `
      <div class="hp-row">
        <span>Tvoj brod <span id="hp-me" class="hp"></span></span>
        <span>Krivonos <span id="hp-him" class="hp"></span></span>
      </div>
      <div class="timer"><div class="timer-bar" id="timer-bar"></div></div>
      <p class="enc-q" id="enc-q">Pali topove! Svaki točan račun je pogodak.</p>
      <div class="enc-work" id="enc-work"></div>
      <div class="enc-foot"><span class="feedback" id="enc-fb"></span><button class="btn" id="enc-check">Pucaj!</button></div>`;
    const hearts = () => {
      $('#hp-me').textContent = '♥'.repeat(me) + '♡'.repeat(LIVES - me);
      $('#hp-him').textContent = '♥'.repeat(him) + '♡'.repeat(LIVES - him);
    };
    hearts();

    const next = () => {
      hearts();
      if (him === 0) {
        const loot = randInt(15, 40) * 1000 + randInt(0, 19) * 50;
        const got = addCoins(loot);
        sound.play('win');
        overlay.querySelector('#b-pirate').classList.add('flee');
        body.innerHTML = `
          <div class="enc-talk">
            <div class="enc-captain">${art.captain()}</div>
            <div class="enc-speech">
              <p><b>Pobijedio si!</b> Krivonos bježi i za sobom ostavlja škrinju s <b>${nWord(got, ZLATNIK)}</b>.</p>
              <div class="row-btns"><button class="btn" id="go">Ploviti dalje</button></div>
            </div>
          </div>`;
        $('#go').onclick = finish;
        setKeys(e => { if (e.key === 'Enter') finish(); });
        return;
      }
      if (me === 0) {
        setTimeout(() => payPhase(true), 600);
        return;
      }
      setTimeout(round, 700);
    };

    const resolve = hit => {
      busy = true;
      cancelAnimationFrame(frame);
      widget.lock();
      if (hit) {
        foot('Pogodak!', 'ok');
        fire('player', () => { him--; next(); });
      } else {
        widget.reveal();
        foot(`Promašaj! Točno je ${fmt(task.answer)}.`, 'bad');
        fire('pirate', () => { me--; next(); });
      }
    };

    function round() {
      task = makeTask('okrugli');
      widget = new MentalInput($('#enc-work'), task);
      $('#enc-q').textContent = 'Brzo izračunaj i pucaj!';
      foot('');
      busy = false;
      const bar = $('#timer-bar');
      const start = performance.now();
      const tick = now => {
        const left = 1 - (now - start) / (ROUND_SECONDS * 1000);
        bar.style.width = `${Math.max(0, left) * 100}%`;
        bar.classList.toggle('low', left < 0.3);
        if (left <= 0) {
          resolve(false);
          return;
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }

    const shoot = () => {
      if (busy) return;
      const r = widget.check();
      if (r.status === 'incomplete') return;
      resolve(r.status === 'ok');
    };
    $('#enc-check').onclick = e => { e.currentTarget.blur(); shoot(); };
    setKeys(e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        shoot();
      } else if (!busy && widget.handleKey(e)) {
        e.preventDefault();
      }
    });
    setTimeout(round, 900);
  }

  intro();
}
