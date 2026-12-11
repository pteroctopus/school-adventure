// All game art as inline SVG, drawn in code.
// Scenes use a 1600 x 900 viewBox; small pieces have their own.

const INK = '#4a2c12';

function svg(viewBox, body, extra = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" ${extra}>${body}</svg>`;
}

const scene = body => svg('0 0 1600 900', body, 'preserveAspectRatio="xMidYMid slice"');

function cloud(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".92">
    <ellipse cx="0" cy="0" rx="70" ry="34"/><ellipse cx="55" cy="-20" rx="55" ry="42"/>
    <ellipse cx="112" cy="0" rx="62" ry="32"/><ellipse cx="50" cy="16" rx="86" ry="24"/></g>`;
}

function gull(x, y, s = 1) {
  return `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 q15 -14 30 0 q15 -14 30 0"
    fill="none" stroke="#3d4a55" stroke-width="4" stroke-linecap="round"/>`;
}

function waves(y, color, opacity, step = 120, amp = 14, offset = 0) {
  let d = `M${offset - step} ${y}`;
  for (let x = offset - step; x < 1750; x += step) d += ` q${step / 4} ${-amp} ${step / 2} 0 t${step / 2} 0`;
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity="${opacity}"/>`;
}

function palm(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 C10 -60 30 -120 20 -190" stroke="#8a5a2b" stroke-width="18" fill="none" stroke-linecap="round"/>
    <g fill="#2f9e44" stroke="#1d6b2d" stroke-width="3">
      <path d="M20 -190 C-30 -230 -90 -210 -120 -160 C-70 -190 -30 -190 20 -186 Z"/>
      <path d="M20 -190 C70 -235 130 -215 160 -165 C110 -195 70 -195 20 -186 Z"/>
      <path d="M20 -192 C0 -260 50 -290 90 -280 C50 -260 35 -230 24 -190 Z"/>
      <path d="M20 -192 C-10 -250 -60 -270 -95 -250 C-55 -245 -25 -225 16 -188 Z"/>
    </g>
    <circle cx="12" cy="-178" r="9" fill="#7a4a1d"/><circle cx="29" cy="-176" r="9" fill="#7a4a1d"/>
  </g>`;
}

function skullFlag(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 0 h90 l-10 28 l10 28 h-90 Z" fill="#1f1f24"/>
    <circle cx="38" cy="24" r="12" fill="#fff"/><rect x="31" y="30" width="14" height="10" rx="3" fill="#fff"/>
    <circle cx="33" cy="23" r="3.5" fill="#1f1f24"/><circle cx="43" cy="23" r="3.5" fill="#1f1f24"/>
    <path d="M22 44 L56 52 M22 52 L56 44" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  </g>`;
}

// Sail colours the player can buy in the shop.
export const SAILS = {
  bijela: { main: '#fdf6e3', second: '#f4ead0', edge: '#bfae84' },
  crvena: { main: '#e0553f', second: '#c9452f', edge: '#8b2a1c' },
  plava: { main: '#4f8fe0', second: '#3d79c8', edge: '#1f4f8a' },
  zlatna: { main: '#f6d04d', second: '#e8b92c', edge: '#a87e12' },
};

// The player's ship; { enemy: true } gives Krivonos' ship with dark sails.
export function ship(x, y, s = 1, { enemy = false, flip = false, sails = 'bijela' } = {}) {
  const own = SAILS[sails] ?? SAILS.bijela;
  const sail = enemy ? '#3b3b46' : own.main;
  const sail2 = enemy ? '#2e2e38' : own.second;
  const sailEdge = enemy ? '#15151a' : own.edge;
  const hull = enemy ? '#4a2a2a' : '#8b5a2b';
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <rect x="-8" y="-430" width="16" height="420" fill="#5b3a1d"/>
    <rect x="164" y="-350" width="13" height="340" fill="#5b3a1d"/>
    <path d="M300 -50 L410 -115" stroke="#5b3a1d" stroke-width="10" stroke-linecap="round"/>
    <path d="M176 -340 L402 -112 L190 -125 Z" fill="${sail2}" stroke="${sailEdge}" stroke-width="4"/>
    <path d="M96 -300 Q170 -280 246 -300 L256 -150 Q170 -128 86 -150 Z" fill="${sail2}" stroke="${sailEdge}" stroke-width="5"/>
    <path d="M-125 -335 Q0 -305 125 -335 L135 -150 Q0 -118 -135 -150 Z" fill="${sail}" stroke="${sailEdge}" stroke-width="5"/>
    <path d="M-92 -415 Q0 -395 92 -415 L100 -348 Q0 -328 -100 -348 Z" fill="${sail}" stroke="${sailEdge}" stroke-width="5"/>
    ${enemy ? '<path d="M-60 -280 l120 90 M60 -280 l-120 90" stroke="#c0392b" stroke-width="14" stroke-linecap="round"/>' : ''}
    <rect x="-34" y="-455" width="68" height="22" rx="4" fill="#7a4a24" stroke="${INK}" stroke-width="4"/>
    <path d="M0 -455 V-505" stroke="#5b3a1d" stroke-width="6"/>
    ${skullFlag(0, -505, 0.9)}
    <path d="M-280 -80 L-170 -80 L-170 -20 L-280 -20 Z" fill="#7a4a24" stroke="${INK}" stroke-width="6"/>
    <path d="M-285 -20 L250 -20 Q300 -38 330 -72 L305 30 Q265 102 180 112 L-200 112 Q-255 80 -285 20 Z"
      fill="${hull}" stroke="${INK}" stroke-width="7"/>
    <path d="M-270 14 L318 -6" stroke="#e0b04a" stroke-width="10"/>
    ${[-160, -70, 20, 110, 200].map(cx => `<circle cx="${cx}" cy="50" r="15" fill="#2e1c0c" stroke="#e0b04a" stroke-width="5"/>`).join('')}
    <path d="M-285 -20 h540" stroke="${INK}" stroke-width="5"/>
  </g>`;
}

// ---------- Title screen: sunset sea with the ship ----------
export function titleScene(sails) {
  return scene(`
    <defs>
      <linearGradient id="t-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ff9a5a"/><stop offset=".55" stop-color="#ffcf8f"/><stop offset="1" stop-color="#fff0cf"/>
      </linearGradient>
      <linearGradient id="t-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a8fbd"/><stop offset="1" stop-color="#0f4c6e"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#t-sky)"/>
    <circle cx="1420" cy="470" r="110" fill="#fff3b0" opacity=".95"/>
    ${cloud(180, 150, 1.1)}${cloud(1250, 120, 0.9)}${cloud(760, 220, 0.7)}
    ${gull(1180, 200)}${gull(1260, 240, 0.7)}${gull(1100, 260, 0.6)}
    <path d="M1330 560 Q1480 470 1660 560 Z" fill="#e6c27a"/>
    ${palm(1480, 530, 0.8)}${palm(1560, 545, 0.6)}
    <rect y="550" width="1600" height="350" fill="url(#t-sea)"/>
    <rect y="550" width="1600" height="10" fill="#fff" opacity=".25"/>
    ${waves(600, '#fff', 0.35, 140, 10)}
    ${ship(1060, 700, 0.85, { sails })}
    ${waves(735, '#fff', 0.55, 120, 14, 40)}
    ${waves(810, '#fff', 0.4, 160, 16)}
    ${waves(870, '#fff', 0.3, 120, 12, 70)}
  `);
}

// ---------- Port scene: background for the tasks ----------
export function portScene() {
  const planks = Array.from({ length: 14 }, (_, i) => {
    const x = i * 120;
    return `<path d="M${x} 720 L${x - 60 + i * 8} 900" stroke="#6b4423" stroke-width="4" opacity=".6"/>`;
  }).join('');
  return scene(`
    <defs>
      <linearGradient id="p-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#6ec6f5"/><stop offset="1" stop-color="#d9f2ff"/>
      </linearGradient>
      <linearGradient id="p-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#3ba3cf"/><stop offset="1" stop-color="#1c6f96"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#p-sky)"/>
    <circle cx="1440" cy="120" r="70" fill="#fff6b8"/>
    ${cloud(620, 110)}${cloud(1080, 170, 0.8)}${cloud(250, 70, 0.6)}
    ${gull(820, 230)}${gull(900, 200, 0.7)}
    <path d="M520 560 Q700 470 900 540 Q1050 480 1250 560 Z" fill="#7fb77e"/>
    <path d="M1380 560 L1420 480 L1500 470 L1540 560 Z" fill="#9a8f7f"/>
    <rect x="1445" y="330" width="40" height="150" fill="#f4f1ea" stroke="#5a5a5a" stroke-width="4"/>
    <rect x="1445" y="370" width="40" height="22" fill="#d6453a"/><rect x="1445" y="420" width="40" height="22" fill="#d6453a"/>
    <path d="M1435 330 L1465 295 L1495 330 Z" fill="#d6453a"/>
    <circle cx="1465" cy="315" r="8" fill="#ffe37a"/>
    <rect y="555" width="1600" height="200" fill="url(#p-sea)"/>
    ${waves(600, '#fff', 0.35, 130, 10)}${waves(660, '#fff', 0.3, 150, 12, 50)}
    ${ship(1380, 720, 0.62)}
    <rect y="705" width="1600" height="195" fill="#a8743f"/>
    <rect y="705" width="1600" height="16" fill="#7a5028"/>
    ${planks}
    ${[150, 560, 980, 1400].map(x => `<rect x="${x}" y="680" width="34" height="60" rx="6" fill="#6b4423" stroke="${INK}" stroke-width="4"/>`).join('')}
    <g>
      <rect x="40" y="330" width="440" height="380" fill="#efcf96" stroke="${INK}" stroke-width="6"/>
      <path d="M10 340 L260 200 L510 340 Z" fill="#b8432f" stroke="${INK}" stroke-width="6"/>
      <rect x="200" y="520" width="110" height="190" rx="8" fill="#7a4a24" stroke="${INK}" stroke-width="5"/>
      <circle cx="290" cy="620" r="6" fill="#e0b04a"/>
      <rect x="80" y="430" width="90" height="80" fill="#9fd6f2" stroke="${INK}" stroke-width="5"/>
      <path d="M125 430 V510 M80 470 H170" stroke="${INK}" stroke-width="4"/>
      <rect x="350" y="430" width="90" height="80" fill="#9fd6f2" stroke="${INK}" stroke-width="5"/>
      <path d="M395 430 V510 M350 470 H440" stroke="${INK}" stroke-width="4"/>
      <rect x="110" y="355" width="300" height="56" rx="8" fill="#7a4a24" stroke="${INK}" stroke-width="4"/>
      <text x="260" y="395" text-anchor="middle" font-family="Georgia, serif" font-size="36" font-weight="bold" fill="#f6dc8a">TRGOVINA</text>
    </g>
    ${barrel(520, 640)}${barrel(585, 650)}${crate(640, 610)}
  `);
}

function barrel(x, y) {
  return `<g transform="translate(${x} ${y})">
    <path d="M0 0 Q-8 35 0 70 H56 Q64 35 56 0 Z" fill="#9b6330" stroke="${INK}" stroke-width="4"/>
    <path d="M-4 18 H60 M-4 52 H60" stroke="#3d3d3d" stroke-width="5"/></g>`;
}

function crate(x, y) {
  return `<g transform="translate(${x} ${y})">
    <rect width="100" height="100" fill="#c99556" stroke="${INK}" stroke-width="5"/>
    <path d="M0 0 L100 100 M100 0 L0 100" stroke="${INK}" stroke-width="4"/></g>`;
}

// ---------- Treasure map ----------
function padlock(x, y) {
  return `<g transform="translate(${x} ${y})">
    <path d="M-14 0 V-12 a14 14 0 0 1 28 0 V0" fill="none" stroke="${INK}" stroke-width="6"/>
    <rect x="-22" y="0" width="44" height="34" rx="6" fill="#c9a050" stroke="${INK}" stroke-width="4"/>
    <circle cx="0" cy="15" r="5" fill="${INK}"/></g>`;
}

function mapLabel(x, y, text, locked) {
  return `<text x="${x}" y="${y}" text-anchor="middle" class="map-label">${text}</text>
    ${locked ? padlock(x, y + 30) : ''}`;
}

const LOC_ART = {
  luka: () => `
    <path d="M60 900 L60 560 Q150 500 260 540 Q380 520 450 600 Q480 700 420 760 Q330 800 300 900 Z"
      fill="#d9b56c" stroke="${INK}" stroke-width="5"/>
    <path d="M90 900 L90 590 Q160 550 250 575 Q350 565 410 620 Q430 700 380 740 Q300 780 280 900 Z" fill="#8fbf6a"/>
    ${[[150, 640], [215, 615], [280, 650]].map(([x, y]) => `
      <rect x="${x}" y="${y}" width="44" height="36" fill="#efcf96" stroke="${INK}" stroke-width="3"/>
      <path d="M${x - 6} ${y} L${x + 22} ${y - 24} L${x + 50} ${y} Z" fill="#b8432f" stroke="${INK}" stroke-width="3"/>`).join('')}
    <path d="M410 690 H500 M430 680 V700 M470 680 V700" stroke="${INK}" stroke-width="6"/>`,
  papige: () => `
    <ellipse cx="720" cy="390" rx="170" ry="75" fill="#d9b56c" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="720" cy="380" rx="125" ry="48" fill="#8fbf6a"/>
    ${palm(670, 390, 0.45)}${palm(760, 385, 0.55)}
    <circle cx="800" cy="300" r="11" fill="#e63b2e"/><path d="M790 306 l-14 18" stroke="#2f7bd6" stroke-width="6"/>`,
  spilja: () => `<g transform="translate(-130 0)">
    <path d="M970 690 L1010 580 L1080 540 L1170 555 L1250 610 L1270 690 Z" fill="#a09888" stroke="${INK}" stroke-width="5"/>
    <path d="M1080 690 Q1080 610 1120 610 Q1160 610 1160 690 Z" fill="#2b2520"/>
    <circle cx="1120" cy="580" r="16" fill="#f4efe2" stroke="${INK}" stroke-width="3"/>
    <circle cx="1114" cy="578" r="4" fill="${INK}"/><circle cx="1126" cy="578" r="4" fill="${INK}"/></g>`,
  blago: l => `
    <ellipse cx="1330" cy="300" rx="150" ry="70" fill="#d9b56c" stroke="${INK}" stroke-width="5"/>
    <ellipse cx="1330" cy="292" rx="110" ry="42" fill="#8fbf6a"/>
    ${palm(1270, 300, 0.4)}
    ${l.found
    ? `<g transform="translate(1322 248) scale(.26)">${chestBody()}</g>`
    : '<path d="M1340 270 l50 50 M1390 270 l-50 50" stroke="#c0392b" stroke-width="12" stroke-linecap="round"/>'}`,
};

// Where the ship waits at each location, and the sailing routes between them.
// Islands lie on one chain; a long trip sails every leg in between.
export const CHAIN = ['luka', 'papige', 'spilja', 'blago'];
export const DOCKS = { luka: [525, 668], papige: [578, 468], spilja: [845, 700], blago: [1190, 388] };
export const ROUTES = {
  'luka-papige': 'M525 668 C610 620 560 530 578 468',
  'papige-spilja': 'M578 468 C610 570 740 640 845 700',
  'spilja-blago': 'M845 700 C1010 770 1170 600 1190 388',
};

export function mapScene(locations, at, sails) {
  const [sx, sy] = DOCKS[at] ?? DOCKS.luka;
  const route = Object.values(ROUTES).join(' ');
  const locs = locations.map(l => `
    <g class="loc ${l.open ? 'open' : 'locked'}" data-loc="${l.id}">
      <circle cx="${l.x}" cy="${l.y}" r="190" fill="transparent"/>
      ${LOC_ART[l.id](l)}
      ${mapLabel(l.labelX, l.labelY, l.name, !l.open)}
    </g>`).join('');
  return scene(`
    <defs>
      <radialGradient id="m-edge" cx=".5" cy=".5" r=".75">
        <stop offset=".6" stop-color="#f3e2b8" stop-opacity="0"/><stop offset="1" stop-color="#a8793e" stop-opacity=".75"/>
      </radialGradient>
    </defs>
    <rect width="1600" height="900" fill="#f1ddb0"/>
    <rect width="1600" height="900" fill="#9cc9d6" opacity=".25"/>
    ${[[220, 260], [520, 180], [1000, 300], [880, 760], [1180, 800], [620, 640], [1450, 560]]
      .map(([x, y]) => `<path d="M${x} ${y} q15 -10 30 0 t30 0 t30 0" fill="none" stroke="#6b8f9a" stroke-width="4" opacity=".6"/>`).join('')}
    <path d="${route}" fill="none" stroke="#b03a2e" stroke-width="7" stroke-dasharray="4 20" stroke-linecap="round"/>
    <g transform="translate(150 300) scale(.8)" opacity=".85">
      <circle r="70" fill="none" stroke="${INK}" stroke-width="4"/>
      <path d="M0 -90 L14 -14 L90 0 L14 14 L0 90 L-14 14 L-90 0 L-14 -14 Z" fill="#e8d3a3" stroke="${INK}" stroke-width="4"/>
      <path d="M0 -90 L14 -14 L0 0 Z M90 0 L14 14 L0 0 Z M0 90 L-14 14 L0 0 Z M-90 0 L-14 -14 L0 0 Z" fill="${INK}"/>
      <text y="-100" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="bold" fill="${INK}">S</text>
    </g>
    ${locs}
    ${Object.entries(ROUTES).map(([k, d]) => `<path id="route-${k}" d="${d}" fill="none" stroke="none"/>`).join('')}
    <g id="map-ship" transform="translate(${sx} ${sy})" pointer-events="none"><g class="map-ship-inner">${ship(0, 0, 0.13, { sails })}</g></g>
    <g id="map-pirate" transform="translate(-400 -400)" pointer-events="none">${ship(0, 0, 0.13, { enemy: true, flip: true })}</g>
    <rect width="1600" height="900" fill="url(#m-edge)" pointer-events="none"/>
  `);
}

// ---------- Parrots: Lola (default) and Kokica (blue, no hat) ----------
const LOLA = { body: '#e63b2e', belly: '#f26b4f', wing: '#2f9e44', stripe: '#2f7bd6', hat: true };
export const KOKICA = { body: '#2f7bd6', belly: '#6fb3f2', wing: '#f2c230', stripe: '#2f9e44', hat: false };

export function parrot(c = LOLA) {
  return svg('0 0 220 280', `
    <rect x="10" y="236" width="200" height="16" rx="8" fill="#8a5a2b" stroke="${INK}" stroke-width="4"/>
    <path d="M92 200 L70 275 L95 268 L110 205 Z" fill="#2f7bd6" stroke="${INK}" stroke-width="3"/>
    <path d="M110 205 L105 280 L128 270 L128 205 Z" fill="#f2c230" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="112" cy="160" rx="56" ry="78" fill="${c.body}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="126" cy="175" rx="30" ry="52" fill="${c.belly}"/>
    <path class="wing" d="M70 130 Q40 190 80 235 Q105 215 108 160 Q100 125 70 130 Z" fill="${c.wing}" stroke="${INK}" stroke-width="4"/>
    <path d="M78 180 Q85 210 92 222 M74 160 Q84 190 98 205" stroke="${c.stripe}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="118" cy="78" r="48" fill="${c.body}" stroke="${INK}" stroke-width="4"/>
    <ellipse cx="136" cy="72" rx="20" ry="18" fill="#fff" stroke="${INK}" stroke-width="3"/>
    <circle cx="140" cy="72" r="8" fill="#1f1f24"/><circle cx="143" cy="69" r="3" fill="#fff"/>
    <path d="M152 82 Q190 78 186 112 Q178 100 158 104 Z" fill="#f2deb0" stroke="${INK}" stroke-width="4"/>
    <path d="M156 104 Q170 112 160 120 Q150 116 152 104 Z" fill="#3a3a3a"/>
    ${c.hat ? `<path d="M70 44 Q118 4 166 44 Q150 34 118 36 Q86 34 70 44 Z" fill="#1f1f24" stroke="${INK}" stroke-width="3"/>
    <path d="M78 46 Q118 20 158 46 Q118 56 78 46 Z" fill="#1f1f24"/>
    <circle cx="118" cy="33" r="7" fill="#fff"/>` : `<path d="M100 32 q8 -26 22 -4 q10 -24 20 2" fill="${c.wing}" stroke="${INK}" stroke-width="3"/>`}
    <path d="M96 232 v12 M106 232 v12 M124 232 v12 M134 232 v12" stroke="#f08a24" stroke-width="7" stroke-linecap="round"/>
  `, 'class="parrot-svg"');
}

// ---------- Treasure chest ----------
export function chest() {
  return svg('0 0 300 250', chestBody(), 'class="chest-svg"');
}

function chestBody() {
  return `
    <ellipse cx="150" cy="120" rx="140" ry="90" fill="#fff3b0" opacity=".7"/>
    <path d="M40 60 Q150 -20 260 60 L250 110 L50 110 Z" fill="#8b5a2b" stroke="${INK}" stroke-width="6"/>
    <path d="M60 70 Q150 10 240 70" fill="none" stroke="#e0b04a" stroke-width="8"/>
    ${[[95, 120], [130, 108], [165, 112], [200, 122], [115, 132], [150, 128], [185, 134]]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="14" fill="#f2c230" stroke="#b8860b" stroke-width="4"/>`).join('')}
    <circle cx="150" cy="104" r="10" fill="#e63b2e" stroke="#8b1a10" stroke-width="3"/>
    <rect x="40" y="130" width="220" height="100" rx="8" fill="#9b6330" stroke="${INK}" stroke-width="6"/>
    <path d="M40 160 H260 M40 200 H260" stroke="#e0b04a" stroke-width="8"/>
    <rect x="132" y="150" width="36" height="46" rx="5" fill="#e0b04a" stroke="${INK}" stroke-width="4"/>
    <circle cx="150" cy="168" r="6" fill="${INK}"/>
  `;
}

export function coin() {
  return svg('0 0 40 40', `<circle cx="20" cy="20" r="17" fill="#f2c230" stroke="#b8860b" stroke-width="4"/>
    <circle cx="20" cy="20" r="10" fill="none" stroke="#b8860b" stroke-width="3"/>`, 'class="coin-svg"');
}

// ---------- Cargo icons (one per task in a voyage) ----------
const CARGO = [
  `<path d="M16 8 Q10 32 16 56 H48 Q54 32 48 8 Z" fill="#9b6330" stroke="${INK}" stroke-width="3"/><path d="M12 22 H52 M12 42 H52" stroke="#3d3d3d" stroke-width="4"/>`,
  `<path d="M30 6 V58" stroke="#5b3a1d" stroke-width="4"/><path d="M33 10 Q56 30 33 50 Z" fill="#fdf6e3" stroke="#bfae84" stroke-width="3"/><path d="M14 58 H50" stroke="#5b3a1d" stroke-width="5"/>`,
  `<circle cx="32" cy="32" r="24" fill="#d9b56c" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="32" r="15" fill="none" stroke="#a8793e" stroke-width="4"/><circle cx="32" cy="32" r="6" fill="#a8793e"/>`,
  `<circle cx="32" cy="32" r="24" fill="#e0b04a" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="32" r="18" fill="#fdf6e3"/><path d="M32 16 L37 32 L32 48 L27 32 Z" fill="#c0392b"/><path d="M32 32 L37 32 L32 48 L27 32 Z" fill="#555"/>`,
  `<g transform="rotate(-30 32 32)"><rect x="6" y="26" width="18" height="14" fill="#7a4a24" stroke="${INK}" stroke-width="3"/><rect x="24" y="24" width="18" height="18" fill="#e0b04a" stroke="${INK}" stroke-width="3"/><rect x="42" y="22" width="16" height="22" fill="#7a4a24" stroke="${INK}" stroke-width="3"/></g>`,
  `<rect x="10" y="12" width="44" height="40" rx="4" fill="#f1ddb0" stroke="${INK}" stroke-width="3"/><path d="M18 22 q8 6 16 0 t12 4" stroke="#b03a2e" stroke-width="3" fill="none" stroke-dasharray="3 4"/><path d="M38 34 l10 10 M48 34 l-10 10" stroke="#c0392b" stroke-width="4"/>`,
  `<circle cx="32" cy="12" r="6" fill="none" stroke="#555" stroke-width="4"/><path d="M32 18 V54 M20 28 H44 M12 40 Q14 54 32 54 Q50 54 52 40" fill="none" stroke="#555" stroke-width="5" stroke-linecap="round"/>`,
  `<path d="M14 6 V58" stroke="#5b3a1d" stroke-width="4"/><path d="M16 10 H52 L46 22 L52 34 H16 Z" fill="#1f1f24"/><circle cx="32" cy="21" r="5" fill="#fff"/>`,
];

export const CARGO_COUNT = CARGO.length;

export function cargoIcon(i) {
  return svg('0 0 64 64', CARGO[i % CARGO.length]);
}

// ---------- Otok papiga: jungle with a ravine ----------
export function jungleScene() {
  const leaf = (x, y, r, s, c = '#2f8f3e') => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})"
    d="M0 0 C60 -40 160 -40 220 0 C160 40 60 40 0 0 Z M10 0 H210" fill="${c}" stroke="#1d5f2a" stroke-width="5"/>`;
  return scene(`
    <defs>
      <linearGradient id="j-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8fd8f5"/><stop offset="1" stop-color="#e6f7d9"/>
      </linearGradient>
      <linearGradient id="j-gap" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2d4a35"/><stop offset="1" stop-color="#0e1a12"/>
      </linearGradient>
    </defs>
    <rect width="1600" height="900" fill="url(#j-sky)"/>
    <path d="M700 330 L980 90 L1030 110 L1300 330 Z" fill="#6f8f6a"/>
    <path d="M960 100 q20 -40 50 -20 q30 -30 50 0" fill="none" stroke="#c9c9c9" stroke-width="14" stroke-linecap="round" opacity=".8"/>
    ${cloud(300, 120, 0.7)}${cloud(1250, 160, 0.6)}
    <path d="M0 330 Q200 250 420 320 Q640 240 900 320 Q1200 250 1600 320 V900 H0 Z" fill="#3f8f4a"/>
    ${palm(860, 330, 0.7)}${palm(1180, 320, 0.8)}${palm(1450, 330, 0.6)}
    <rect x="190" y="300" width="380" height="600" fill="url(#j-gap)"/>
    <path d="M0 300 H200 L215 380 L190 470 L210 600 L185 900 H0 Z" fill="#9a6b3f" stroke="#5b3a1d" stroke-width="6"/>
    <path d="M560 300 H760 V900 H570 L590 720 L555 560 L580 420 Z" fill="#9a6b3f" stroke="#5b3a1d" stroke-width="6"/>
    <path d="M0 300 H200 M560 300 H760" stroke="#5fae4f" stroke-width="16"/>
    <path d="M60 300 q30 160 0 600" stroke="#bfe6ff" stroke-width="40" opacity=".8"/>
    <path d="M60 300 q30 160 0 600" stroke="#fff" stroke-width="10" opacity=".7" stroke-dasharray="20 30"/>
    <rect x="186" y="230" width="14" height="80" fill="#5b3a1d"/><rect x="560" y="230" width="14" height="80" fill="#5b3a1d"/>
    <circle cx="1080" cy="230" r="13" fill="#e63b2e"/><circle cx="1320" cy="215" r="12" fill="#2f7bd6"/><circle cx="1500" cy="240" r="11" fill="#f2c230"/>
    ${leaf(-40, 860, -30, 1.3)}${leaf(1500, 880, -150, 1.2, '#3a9f48')}${leaf(1380, 900, -110, 1, '#2f8f3e')}
  `);
}

// Rope bridge over the ravine with `done` planks laid; `fresh` drops in.
export const BRIDGE_PLANKS = 8;
export function bridge(done, fresh = -1) {
  const x0 = 200;
  const x1 = 560;
  const y = 290;
  const sag = 40;
  const at = t => [x0 + (x1 - x0) * t, y + 4 * sag * t * (1 - t)];
  let planks = '';
  for (let i = 0; i < BRIDGE_PLANKS; i++) {
    const [px, py] = at((i + 0.5) / BRIDGE_PLANKS);
    const laid = i < done;
    planks += `<rect class="plank${laid ? '' : ' empty'}${i === fresh ? ' fresh' : ''}" x="${px - 18}" y="${py - 6}" width="36" height="18" rx="3"
      fill="${laid ? '#b07a42' : 'none'}" stroke="${laid ? '#5b3a1d' : 'rgba(255,255,255,.45)'}" stroke-width="4"
      ${laid ? '' : 'stroke-dasharray="6 6"'}/>`;
  }
  const rope = dy => `<path d="M${x0} ${y + dy} Q${(x0 + x1) / 2} ${y + 2 * sag + dy} ${x1} ${y + dy}" fill="none" stroke="#d8b27a" stroke-width="5"/>`;
  return scene(`${rope(-40)}${rope(0)}${planks}`);
}

export function plankIcon() {
  return svg('0 0 64 64', `<rect x="6" y="22" width="52" height="20" rx="4" fill="#b07a42" stroke="${INK}" stroke-width="3"/>
    <path d="M14 30 H50 M20 36 H44" stroke="#7a4a24" stroke-width="2"/>`);
}

// ---------- Kapetan Krivonos ----------
export function captain() {
  return svg('0 0 200 220', `
    <path d="M40 220 Q40 150 100 150 Q160 150 160 220 Z" fill="#7a1f1f" stroke="${INK}" stroke-width="4"/>
    <circle cx="100" cy="100" r="58" fill="#e8b48a" stroke="${INK}" stroke-width="4"/>
    <path d="M50 120 Q100 210 150 120 Q140 160 100 165 Q60 160 50 120 Z" fill="#3a2a1a"/>
    <path d="M38 80 Q100 20 162 80 L158 92 Q100 60 42 92 Z" fill="#c0392b" stroke="${INK}" stroke-width="4"/>
    <circle cx="150" cy="92" r="9" fill="#c0392b" stroke="${INK}" stroke-width="3"/>
    <path d="M60 92 L140 116" stroke="#1f1f24" stroke-width="5"/>
    <ellipse cx="78" cy="104" rx="14" ry="12" fill="#1f1f24"/>
    <circle cx="122" cy="104" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="124" cy="104" r="4" fill="#1f1f24"/>
    <path d="M100 108 Q122 122 104 134 Q96 128 102 120" fill="#d99a70" stroke="${INK}" stroke-width="3"/>
    <path d="M78 142 Q100 132 122 142" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <rect x="96" y="140" width="9" height="9" fill="#f2c230"/>
  `, 'class="captain-svg"');
}

// Sea battle: player ship left, Krivonos right; ids are animated by the encounter screen.
export function battleScene(sails) {
  return svg('0 0 1000 222', `
    <defs><linearGradient id="b-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3ba3cf"/><stop offset="1" stop-color="#1c6f96"/></linearGradient></defs>
    <rect width="1000" height="222" fill="#bfe8ff"/>
    ${cloud(120, 45, 0.5)}${cloud(470, 30, 0.4)}
    <rect y="160" width="1000" height="62" fill="url(#b-sea)"/>
    ${waves(175, '#fff', 0.4, 110, 7)}
    <g id="b-player">${ship(230, 195, 0.28, { sails })}</g>
    <g id="b-pirate">${ship(780, 195, 0.28, { enemy: true, flip: true })}</g>
    <circle id="b-ball" cx="-50" cy="-50" r="9" fill="#1f1f24"/>
    <text id="b-boom" x="-200" y="-200" font-family="Georgia, serif" font-size="44" font-weight="bold" fill="#e0561b"
      stroke="#fff3b0" stroke-width="6" paint-order="stroke" text-anchor="middle">BUM!</text>
    ${waves(212, '#fff', 0.35, 140, 7, 40)}
  `, 'class="battle-svg" preserveAspectRatio="xMidYMid slice"');
}


// ---------- Shop item icons ----------
const SHOP_ICONS = {
  oklop: `<path d="M32 6 L54 14 V30 C54 44 44 54 32 58 C20 54 10 44 10 30 V14 Z" fill="#9aa7b4" stroke="${INK}" stroke-width="3"/>
    <path d="M32 12 L48 18 V30 C48 40 41 48 32 51 Z" fill="#c8d2dc"/>
    ${[[18, 20], [46, 20], [18, 36], [46, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${INK}"/>`).join('')}`,
  topovi: `<rect x="8" y="24" width="40" height="16" rx="7" fill="#3a3a44" stroke="${INK}" stroke-width="3" transform="rotate(-15 28 32)"/>
    <circle cx="50" cy="25" r="5" fill="#1f1f24"/><circle cx="22" cy="46" r="10" fill="#8b5a2b" stroke="${INK}" stroke-width="3"/>
    <circle cx="22" cy="46" r="3" fill="${INK}"/>`,
  talisman: `<path d="M32 4 V16" stroke="#b8860b" stroke-width="3"/><path d="M20 6 Q32 20 44 6" fill="none" stroke="#b8860b" stroke-width="3"/>
    <circle cx="32" cy="38" r="18" fill="#f2c230" stroke="#8a6212" stroke-width="3"/>
    <path d="M32 26 L36 34 L45 35 L38 41 L40 50 L32 45 L24 50 L26 41 L19 35 L28 34 Z" fill="#2f9e44" stroke="#1d6b2d" stroke-width="2"/>`,
};

export function shopIcon(id) {
  if (id === 'karta') return cargoIcon(5);
  if (SHOP_ICONS[id]) return svg('0 0 64 64', SHOP_ICONS[id]);
  const c = SAILS[id] ?? SAILS.bijela;
  return svg('0 0 64 64', `<path d="M24 6 V58" stroke="#5b3a1d" stroke-width="4"/>
    <path d="M27 10 Q52 26 27 46 Z" fill="${c.main}" stroke="${c.edge}" stroke-width="3"/>
    <path d="M21 10 Q6 26 21 40 Z" fill="${c.second}" stroke="${c.edge}" stroke-width="3"/>
    <path d="M10 58 H44" stroke="#5b3a1d" stroke-width="5"/>`);
}

// ---------- Špilja kostura: stone door with 8 locks ----------
export function caveScene() {
  const drip = (x, h) => `<path d="M${x - 22} 80 L${x} ${80 + h} L${x + 22} 80 Z" fill="#4a3d4c"/>`;
  const crystal = (x, y, c, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})"
    d="M0 0 L14 -46 L28 0 Z M20 0 L34 -30 L46 0 Z" fill="${c}" stroke="#1f1830" stroke-width="3" opacity=".9"/>`;
  return scene(`
    <defs><radialGradient id="c-glow" cx=".3" cy=".4" r=".7">
      <stop offset="0" stop-color="#5b4a5e"/><stop offset="1" stop-color="#1c1620"/></radialGradient></defs>
    <rect width="1600" height="900" fill="url(#c-glow)"/>
    <path d="M0 0 H1600 V90 Q1300 130 1000 95 Q700 140 400 100 Q200 130 0 95 Z" fill="#2b2230"/>
    ${[90, 260, 420, 640, 880, 1100, 1320, 1500].map((x, i) => drip(x, 60 + (i % 3) * 40)).join('')}
    <path d="M0 640 Q400 600 800 640 T1600 630 V900 H0 Z" fill="#3a2f2c"/>
    ${crystal(40, 640, '#7fd6e8', 1.3)}${crystal(640, 650, '#b48be8', 1.1)}${crystal(1450, 640, '#7fd6e8', 1.4)}
    <g transform="translate(60 610)"><circle r="22" fill="#e8e2d0"/><circle cx="-8" cy="-2" r="5" fill="#2b2230"/>
      <circle cx="8" cy="-2" r="5" fill="#2b2230"/><rect x="-10" y="14" width="20" height="10" rx="3" fill="#e8e2d0"/></g>
  `);
}

const LOCKS = Array.from({ length: 8 }, (_, i) => [235 + (i % 4) * 90, i < 4 ? 215 : 305]);

export function caveDoor(done, fresh = -1) {
  const torch = x => `<rect x="${x - 6}" y="200" width="12" height="60" fill="#5b3a1d"/>
    <path class="flame" d="M${x} 160 Q${x + 18} 185 ${x} 205 Q${x - 18} 185 ${x} 160 Z" fill="#f6a623"/>
    <circle cx="${x}" cy="190" r="40" fill="#f6a623" opacity=".18"/>`;
  const open = done >= LOCKS.length;
  const locks = LOCKS.map(([x, y], i) => {
    const on = i < done;
    return `<g class="lock${i === fresh ? ' fresh' : ''}">
      <circle cx="${x}" cy="${y}" r="28" fill="${on ? '#f2c230' : '#6e6670'}" stroke="#1f1830" stroke-width="4"/>
      ${on ? `<circle cx="${x}" cy="${y}" r="38" fill="#f2c230" opacity=".25"/>
        <path d="M${x - 11} ${y} l8 9 l15 -18" fill="none" stroke="#1d7a3a" stroke-width="6" stroke-linecap="round"/>`
    : `<circle cx="${x}" cy="${y - 5}" r="6" fill="#1f1830"/><rect x="${x - 3}" y="${y - 2}" width="6" height="14" fill="#1f1830"/>`}
    </g>`;
  }).join('');
  return scene(`
    ${torch(150)}${torch(630)}
    <path d="M180 430 V170 Q390 60 600 170 V430 Z" fill="${open ? '#0d0a10' : '#7d7480'}" stroke="#1f1830" stroke-width="8"/>
    ${open ? '<path d="M390 430 L250 190 M390 430 L390 140 M390 430 L530 190" stroke="#f6d77a" stroke-width="10" opacity=".5"/>'
    : `<path d="M390 115 V430" stroke="#5e5660" stroke-width="6"/>${locks}`}
  `);
}

// ---------- Otok blaga: digging at the X ----------
export function treasureScene() {
  return scene(`
    <defs><linearGradient id="t2-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7ccaf2"/><stop offset="1" stop-color="#e2f5ff"/></linearGradient></defs>
    <rect width="1600" height="900" fill="url(#t2-sky)"/>
    ${cloud(980, 120, 0.7)}${cloud(260, 90, 0.5)}
    <rect y="190" width="1600" height="60" fill="#3ba3cf"/>
    ${waves(215, '#fff', 0.4, 120, 8)}
    <path d="M0 240 Q400 220 800 245 T1600 235 V900 H0 Z" fill="#ecd08f"/>
    ${palm(120, 420, 0.9)}${palm(1450, 400, 1)}${palm(1250, 380, 0.7)}
    ${[[700, 520], [980, 700], [300, 760]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="30" ry="8" fill="#d6b46e"/>`).join('')}
  `);
}

export function dig(done, total = 8) {
  const k = Math.min(1, done / total);
  return scene(`
    <ellipse cx="380" cy="360" rx="170" ry="48" fill="#d6b46e"/>
    ${done === 0 ? '<path d="M330 330 l100 60 M430 330 l-100 60" stroke="#c0392b" stroke-width="16" stroke-linecap="round"/>' : `
      <ellipse cx="380" cy="362" rx="${50 + 105 * k}" ry="${14 + 30 * k}" fill="#8a6430"/>
      <ellipse cx="380" cy="${362 + 6 * k}" rx="${30 + 80 * k}" ry="${8 + 20 * k}" fill="#5e4220"/>`}
    ${done >= total ? `<g transform="translate(322 300) scale(.4)">${chestBody()}</g>` : ''}
    <ellipse cx="610" cy="${380 - 20 * k}" rx="${20 + 70 * k}" ry="${8 + 34 * k}" fill="#e3c07a" stroke="#b8925a" stroke-width="3"/>
    <g transform="translate(${620 + 30 * k} ${330 - 40 * k}) rotate(25)">
      <rect x="-5" y="-90" width="10" height="90" fill="#8b5a2b"/><path d="M-22 0 H22 L16 40 Q0 52 -16 40 Z" fill="#9aa7b4" stroke="${INK}" stroke-width="3"/>
    </g>
  `);
}

export function keyIcon() {
  return svg('0 0 64 64', `<circle cx="20" cy="32" r="12" fill="none" stroke="#e0b04a" stroke-width="6"/>
    <path d="M32 32 H58 M48 32 V42 M56 32 V40" stroke="#e0b04a" stroke-width="6" stroke-linecap="round"/>`);
}

export function shovelIcon() {
  return svg('0 0 64 64', `<g transform="rotate(35 32 32)"><rect x="29" y="4" width="6" height="34" fill="#8b5a2b"/>
    <rect x="23" y="2" width="18" height="6" rx="3" fill="#8b5a2b"/>
    <path d="M20 38 H44 L40 58 Q32 64 24 58 Z" fill="#9aa7b4" stroke="${INK}" stroke-width="3"/></g>`);
}
