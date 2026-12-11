// Parents' overview: progress per skill and side skill, reset.

import { SKILLS, LADDER, MENTAL_SKILL } from '../subjects/subtraction.js';
import { UNLOCK_STREAK } from '../progress.js';
import { game, stage, setKeys, persist, ZLATNIK } from '../state.js';
import { escapeHtml, nWord } from '../util.js';
import { showTitle } from './title.js';
import { showCertificate } from './certificate.js';

const EXTRA_ROWS = [
  ['setup', 'Postavljanje zadatka iz priče', 'što se od čega oduzima'],
  ['papiga', 'Pronalaženje greške (Kokica)', 'je li račun točan'],
  ['provjera', 'Provjera zbrajanjem', 'razlika + umanjitelj'],
  ['nepoznati', 'Skriveni umanjenik ili umanjitelj', '? − 234 567 = 123 456'],
];

const pct = st => (st.seen ? `${Math.round((100 * st.first) / st.seen)} %` : '–');

export function showParents() {
  const prevKeys = game.keyHandler;
  const s = game.save;
  const prog = s.math;
  const rows = SKILLS.map(sk => {
    const st = prog.skills[sk.id];
    const i = LADDER.indexOf(sk.id);
    let status;
    let locked;
    if (sk.id === MENTAL_SKILL) {
      locked = prog.level < 1;
      status = locked ? 'zaključano' : 'povremeno, uz put';
    } else {
      locked = i > prog.level;
      status = i < prog.level ? 'otključano' : i === prog.level ? 'vježba sada' : 'zaključano';
    }
    return `<tr class="${locked ? 'dim' : ''}"><td>${sk.name}</td><td class="ex">${sk.example}</td>
      <td>${st.seen}</td><td>${pct(st)}</td><td>${status}</td></tr>`;
  }).join('');
  const extras = EXTRA_ROWS.map(([key, name, ex]) => {
    const st = prog[key];
    return `<tr class="extra"><td>${name}</td><td class="ex">${ex}</td><td>${st.seen}</td><td>${pct(st)}</td><td></td></tr>`;
  }).join('');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel parents-panel">
      <h2>Za roditelje</h2>
      <p>Kapetan <b>${escapeHtml(s.name)}</b>: ${nWord(s.voyages, ['plovidba', 'plovidbe', 'plovidbi'])}, blago ${nWord(s.coins, ZLATNIK)}.
        ${s.won ? '<b>Brkovo blago je pronađeno!</b>' : ''}</p>
      <table>
        <thead><tr><th>Vještina</th><th>Primjer</th><th>Zadataka</th><th>Točno iz prve</th><th>Status</th></tr></thead>
        <tbody>${rows}${extras}</tbody>
      </table>
      <p class="small">Nova vještina se otključa kad dijete ${UNLOCK_STREAK} puta zaredom (za prvu vještinu 2 puta) iz prve točno riješi
        zadatak najnovije vještine. Okrugli brojevi napamet dolaze povremeno i ne zaustavljaju napredak. Starije vještine se i dalje ponavljaju, češće one s više pogrešaka.
        Dok vještina nije savladana, posuđivanje se mora zapisati iznad brojeva i provjerava se.
        Napredak je spremljen samo u ovom pregledniku.</p>
      <div class="row-btns">
        <button class="btn" id="close">Zatvori</button>
        ${s.won ? '<button class="btn secondary" id="cert">Povelja</button>' : ''}
        <button class="btn danger" id="reset">Obriši napredak</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  const close = () => {
    overlay.remove();
    setKeys(prevKeys);
  };
  document.getElementById('close').onclick = close;
  if (s.won) document.getElementById('cert').onclick = showCertificate;
  const reset = document.getElementById('reset');
  reset.onclick = () => {
    if (reset.dataset.armed) {
      game.save = null;
      persist();
      showTitle();
    } else {
      reset.dataset.armed = '1';
      reset.textContent = 'Sigurno? Klikni još jednom';
    }
  };
  setKeys(e => { if (e.key === 'Escape') close(); });
}
