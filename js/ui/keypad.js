// On-screen number pad for phones and tablets. The widgets listen to keydown
// on the document, so each pad button just sends the key a physical keyboard
// would. Shown only on touch devices (body.touch); "?touch" forces it for testing.

// Two rows of seven, so the buttons are big enough for a child's finger.
const KEYS = [
  ...'12345'.split('').map(d => [d, d]), ['ArrowLeft', '←'], ['ArrowRight', '→'],
  ...'67890'.split('').map(d => [d, d]), ['ArrowUp', '↑'], ['Backspace', '⌫'],
];

export function keypadHtml() {
  return `<div class="keypad">${KEYS.map(([key, label]) => `<button type="button" data-key="${key}"
    tabindex="-1" aria-label="${key}">${label}</button>`).join('')}</div>`;
}

export function initTouch() {
  const touch = window.matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch');
  document.body.classList.toggle('touch', touch);
  // Keep focus where it is and avoid double-tap zoom.
  document.addEventListener('pointerdown', e => {
    if (e.target.closest('.keypad button')) e.preventDefault();
  });
  document.addEventListener('click', e => {
    const btn = e.target.closest('.keypad [data-key]');
    if (!btn) return;
    e.preventDefault();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: btn.dataset.key, bubbles: true }));
  });
}
