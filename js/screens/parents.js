// Parents' overview for the current captain and exercise: progress per skill
// and side skill; deleting this captain.

import { skillInfo } from '../subjects/tracks.js';
import { UNLOCK_STREAK } from '../progress.js';
import { game, stage, setKeys, currentTrack, deleteCurrentProfile, ZLATNIK } from '../state.js';
import { escapeHtml, nWord } from '../util.js';
import { showTitle } from './title.js';
import { showCertificate } from './certificate.js';

const EXTRA_ROWS = [
  ['setup', 'Postavljanje zadatka iz priče', 'brojevi iz priče na ploču'],
  ['papiga', 'Pronalaženje greške (Kokica)', 'je li račun točan'],
  ['provjera', 'Provjera suprotnom računskom radnjom', 'razlika + umanjitelj'],
  ['nepoznati', 'Skriveni broj', '? + 4 = 7'],
];

const pct = st => (st.seen ? `${Math.round((100 * st.first) / st.seen)} %` : '–');

export function showParents() {
  const prevKeys = game.keyHandler;
  const s = game.save;
  const track = currentTrack();
  const prog = s.math;
  const row = (id, status, dim) => {
    const sk = skillInfo(id);
    const st = prog.skills[id];
    return `<tr class="${dim ? 'dim' : ''}"><td>${sk.name}</td><td class="ex">${sk.example}</td>
      <td>${st.seen}</td><td>${pct(st)}</td><td>${status}</td></tr>`;
  };
  const rows = track.ladder.map((id, i) => row(id,
    i < prog.level ? 'otključano' : i === prog.level ? 'vježba sada' : 'zaključano', i > prog.level)).join('')
    + track.side.map(id => row(id, prog.level < 1 ? 'zaključano' : 'povremeno, uz put', prog.level < 1)).join('');
  const extras = EXTRA_ROWS.filter(([key]) => prog[key].seen).map(([key, name, ex]) => {
    const st = prog[key];
    return `<tr class="extra"><td>${name}</td><td class="ex">${ex}</td><td>${st.seen}</td><td>${pct(st)}</td><td></td></tr>`;
  }).join('');
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <div class="panel parents-panel">
      <h2>Za roditelje</h2>
      <p>Kapetan <b>${escapeHtml(s.name)}</b>, vježba <b>${track.name}</b>:
        ${nWord(s.voyages, ['plovidba', 'plovidbe', 'plovidbi'])}, blago ${nWord(s.coins, ZLATNIK)}.
        ${s.won ? '<b>Brkovo blago je pronađeno!</b>' : ''}</p>
      <table>
        <thead><tr><th>Vještina</th><th>Primjer</th><th>Zadataka</th><th>Točno iz prve</th><th>Status</th></tr></thead>
        <tbody>${rows}${extras}</tbody>
      </table>
      <p class="small">Nova vještina se otključa kad dijete ${UNLOCK_STREAK} puta zaredom (za prvu vještinu 2 puta) iz prve
        točno riješi zadatak najnovije vještine. Starije vještine se i dalje ponavljaju, češće one s više pogrešaka.
        Svaka vježba ima svoj napredak; otoci i blago su zajednički za kapetana. Spremljeno samo u ovom pregledniku.</p>
      <div class="row-btns">
        <button class="btn" id="close">Zatvori</button>
        ${s.won ? '<button class="btn secondary" id="cert">Povelja</button>' : ''}
        <button class="btn danger" id="reset">Obriši ovog kapetana</button>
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
      deleteCurrentProfile();
      showTitle();
    } else {
      reset.dataset.armed = '1';
      reset.textContent = `Sigurno obrisati kapetana ${s.name}? Klikni još jednom`;
    }
  };
  setKeys(e => { if (e.key === 'Escape') close(); });
}
