// The end of the adventure: Brko's treasure and a printable certificate.

import * as art from '../art.js';
import { game, stage, setKeys, currentTrack, ZLATNIK } from '../state.js';
import { escapeHtml, fmt, nWord } from '../util.js';
import { showMap } from './map.js';

function totals() {
  const prog = game.save.math;
  let seen = 0;
  let first = 0;
  for (const st of Object.values(prog.skills)) {
    seen += st.seen;
    first += st.first;
  }
  return { seen, pct: seen ? Math.round((100 * first) / seen) : 0 };
}

// "Zbrajanje i oduzimanje do 10" -> "zbrajanja i oduzimanja do 10" (Majstor + genitive).
function masterOf() {
  return currentTrack().name.replace(/zbrajanje/i, 'zbrajanja').replace(/oduzimanje/i, 'oduzimanja');
}

function today() {
  const d = new Date();
  return `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;
}

function confetti(n) {
  return Array.from({ length: n }, (_, i) => {
    const style = `left:${Math.random() * 100}%;--h:${(i * 47) % 360};`
      + `animation-duration:${2 + Math.random() * 2}s;animation-delay:${-Math.random() * 4}s`;
    return `<i style="${style}"></i>`;
  }).join('');
}

// Victory panel after the first voyage on Otok blaga.
export function showVictory({ firstTry, tasks, earned, chest }) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay victory';
  overlay.innerHTML = `
    <div class="panel end-panel victory-panel">
      <div class="confetti">${confetti(28)}</div>
      <div class="chest big">${art.chest()}</div>
      <h2>Pronašao si Brkovo blago!</h2>
      <p>Lopata je udarila u škrinju starog gusara Brka. Lola pleše od sreće!</p>
      <p>U zadnjoj plovidbi iz prve točno: <b>${firstTry} od ${tasks}</b>. Zarađeno <b>${nWord(earned, ZLATNIK)}</b>,
        a u Brkovoj škrinji još <b>${fmt(chest)}</b>.</p>
      <p class="unlock">Postao si <b>Majstor ${masterOf()}</b>!</p>
      <div class="row-btns">
        <button class="btn" id="cert">Moja povelja</button>
        <button class="btn secondary" id="map">Na kartu</button>
      </div>
    </div>`;
  stage.querySelector('.screen').appendChild(overlay);
  overlay.querySelector('#cert').onclick = showCertificate;
  overlay.querySelector('#map').onclick = () => showMap();
  setKeys(e => { if (e.key === 'Enter') showCertificate(); });
}

// The certificate; "Ispiši" prints only the certificate (see @media print).
export function showCertificate() {
  const prevKeys = game.keyHandler;
  const s = game.save;
  const { seen, pct } = totals();
  const overlay = document.createElement('div');
  overlay.className = 'overlay cert-overlay';
  overlay.innerHTML = `
    <div class="certificate">
      <div class="cert-inner">
        <p class="cert-top">Gusarska škola matematike</p>
        <h1>Povelja</h1>
        <p>Ova povelja pripada kapetanu</p>
        <h2>${escapeHtml(s.name)}</h2>
        <p>koji je preplovio sva mora, nadmudrio kapetana Krivonosa i pronašao Brkovo blago.</p>
        <h3>Majstor ${masterOf()}</h3>
        <p class="cert-stats">Riješeno zadataka: <b>${seen}</b> · Točno iz prve: <b>${pct} %</b> ·
          Plovidbi: <b>${s.voyages}</b></p>
        <div class="cert-foot">
          <div><span class="cert-date">${today()}</span><br>datum</div>
          <div class="cert-seal">${art.chest()}</div>
          <div><span class="cert-sign">Papiga Lola</span><br>potpis</div>
        </div>
      </div>
      <div class="row-btns no-print">
        <button class="btn" id="print">Ispiši</button>
        <button class="btn secondary" id="close">Zatvori</button>
      </div>
    </div>`;
  stage.appendChild(overlay);
  const close = () => {
    overlay.remove();
    setKeys(prevKeys);
  };
  overlay.querySelector('#print').onclick = () => window.print();
  overlay.querySelector('#close').onclick = close;
  setKeys(e => { if (e.key === 'Escape') close(); });
}
