// Krivonos stops the ship: pay a tribute or fight a cannon duel (no time
// limit). On big exercises with subtraction the tribute is subtracted from
// the real treasure by hand; otherwise paying means solving one task of the
// chosen exercise. Duel rounds are mental tasks of the exercise.

import * as art from '../art.js';
import { sound } from '../sound.js';
import { taskFromNumbers } from '../subjects/subtraction.js';
import { makeTrackTask } from '../subjects/tracks.js';
import { pickSkill } from '../progress.js';
import { makeWidget, hintFor, solutionFor } from '../ui/solve.js';
import {
  game, stage, setKeys, addCoins, owns, econ, moneyMath, currentTrack, readsAloud, ZLATNIK,
} from '../state.js';
import { speak } from '../speech.js';
import { fmt, nWord, pick } from '../util.js';
import { keypadHtml } from '../ui/keypad.js';

const LIVES = 3;
const MAX_ATTEMPTS = 3;

// Cannon muzzles and hull centres in the battle scene (viewBox 1000 x 360).
const SHIPS = {
  player: { gun: [300, 185], hull: [230, 175] },
  pirate: { gun: [710, 185], hull: [780, 175] },
};

export function startEncounter(onDone) {
  const s = game.save;
  const e = econ();
  const tribute = Math.max(e.minTribute, Math.round((s.coins * (0.1 + Math.random() * 0.1)) / e.tributeRound) * e.tributeRound);
  const track = currentTrack();
  // One task of the chosen exercise: written for paying, in the head for the duel.
  const exerciseTask = () => makeTrackTask(pickSkill(game.save.math, track));
  const duelTask = () => (track.scale === 'big' ? makeTrackTask(pick(track.side)) : exerciseTask());
  const overlay = document.createElement('div');
  overlay.className = 'overlay encounter';
  overlay.innerHTML = `
    <div class="panel enc-panel">
      <div class="enc-scene">${art.battleScene(s.sails)}</div>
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

  // With read-aloud switched on, children who are just learning to read hear Krivonos too.
  const talk = html => {
    if (readsAloud()) speak(html);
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
    talk(body.querySelector('.enc-speech p').innerHTML);
    $('#pay').onclick = () => payPhase(false);
    $('#fight').onclick = fightPhase;
  }

  function payPhase(lost) {
    const treasureMaths = moneyMath();
    const task = treasureMaths ? taskFromNumbers(s.coins, tribute, 'Danak') : exerciseTask();
    let attempts = 0;
    let done = false;
    const lostNote = lost ? 'Krivonos je ovaj put jači, moraš platiti. ' : '';
    body.innerHTML = `
      <p class="enc-q">${treasureMaths
    ? `${lostNote}Imaš <b>${nWord(s.coins, ZLATNIK)}</b>, a Krivonos uzima <b>${fmt(tribute)}</b>. Koliko ti zlatnika ostaje?`
    : `${lostNote}Krivonos uzima <b>${nWord(tribute, ZLATNIK)}</b>. Riješi njegov zadatak i plati danak.`}</p>
      <div class="enc-work" id="enc-work"></div>
      <p class="enc-hint" id="enc-hint"></p>
      <div class="enc-foot"><span class="feedback" id="enc-fb"></span><button class="btn" id="enc-check">Provjeri</button></div>
      ${keypadHtml()}`;
    const widget = makeWidget($('#enc-work'), task);
    talk(body.querySelector('.enc-q').innerHTML);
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
        paid(`Krivonos je uzeo danak i otplovio. Ostalo ti je <b>${nWord(Math.max(0, s.coins - tribute), ZLATNIK)}</b>.`);
        return;
      }
      attempts++;
      sound.play('wrong');
      if (attempts >= MAX_ATTEMPTS) {
        widget.reveal();
        foot('Evo točnog rješenja.', 'bad');
        paid(solutionFor(task));
        return;
      }
      widget.markWrong(r);
      foot(task.mode === 'mental' ? 'Nije točno. Pokušaj još jednom.' : 'Nije točno. Crvene kućice treba popraviti.', 'bad');
      hint(hintFor(task, r, attempts));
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

  // Cannon duel without a clock: think as long as needed. A right answer hits
  // Krivonos, a wrong one lets him hit back; after a miss the worked answer
  // stays on screen until "Dalje".
  function fightPhase() {
    // Shop items: armour gives an extra life, stronger cannons take one from
    // Krivonos, the talisman forgives the first miss.
    const myMax = LIVES + (owns('oklop') ? 1 : 0);
    const hisMax = LIVES - (owns('topovi') ? 1 : 0);
    let me = myMax;
    let him = hisMax;
    let charm = owns('talisman');
    let widget = null;
    let task = null;
    let state = 'wait';
    body.innerHTML = `
      <div class="hp-row">
        <span>Tvoj brod <span id="hp-me" class="hp"></span></span>
        <span>Krivonos <span id="hp-him" class="hp"></span></span>
      </div>
      <p class="enc-q" id="enc-q">Nema žurbe, računaj u miru. Točan račun pogađa Krivonosa, a kad pogriješiš, on puca na tebe.</p>
      <div class="enc-work" id="enc-work"></div>
      <p class="enc-hint" id="enc-hint"></p>
      <div class="enc-foot"><span class="feedback" id="enc-fb"></span><button class="btn" id="enc-check">Pucaj!</button></div>
      ${keypadHtml()}`;
    const btn = $('#enc-check');
    const hearts = () => {
      $('#hp-me').textContent = '♥'.repeat(me) + '♡'.repeat(myMax - me);
      $('#hp-him').textContent = '♥'.repeat(him) + '♡'.repeat(hisMax - him);
    };
    hearts();

    const won = () => {
      const loot = e.loot();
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
    };

    function round() {
      if (him === 0) {
        won();
        return;
      }
      if (me === 0) {
        payPhase(true);
        return;
      }
      task = duelTask();
      widget = makeWidget($('#enc-work'), task);
      $('#enc-hint').textContent = '';
      foot('');
      btn.textContent = 'Pucaj!';
      state = 'aim';
    }

    const shoot = () => {
      if (state === 'read') {
        round();
        return;
      }
      if (state !== 'aim') return;
      const r = widget.check();
      if (r.status === 'incomplete') {
        foot('Upiši rezultat.', 'info');
        return;
      }
      state = 'firing';
      widget.lock();
      if (r.status === 'ok') {
        foot('Pogodak!', 'ok');
        fire('player', () => {
          him--;
          hearts();
          setTimeout(round, 500);
        });
        return;
      }
      widget.reveal();
      const saved = charm;
      charm = false;
      foot(saved ? 'Promašaj! Ali Lolin talisman te štiti.' : 'Promašaj!', saved ? 'info' : 'bad');
      $('#enc-hint').innerHTML = solutionFor(task).replaceAll(' − ', '\u00A0−\u00A0');
      fire('pirate', () => {
        if (!saved) me--;
        hearts();
        state = 'read';
        btn.textContent = 'Dalje';
      });
    };
    btn.onclick = e => { e.currentTarget.blur(); shoot(); };
    setKeys(e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        shoot();
      } else if (state === 'aim' && widget.handleKey(e)) {
        e.preventDefault();
      }
    });
    setTimeout(round, 600);
  }

  intro();
}
