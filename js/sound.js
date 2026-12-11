// Tiny synthesized sound effects (Web Audio), no audio files needed.

const SOUNDS = {
  click: [[660, 0.06, 'triangle']],
  correct: [[660, 0.12], [880, 0.2]],
  wrong: [[240, 0.16, 'triangle'], [180, 0.24, 'triangle']],
  unlock: [[784, 0.1], [988, 0.1], [1175, 0.28]],
  win: [[523, 0.15], [659, 0.15], [784, 0.15], [1047, 0.4]],
  alarm: [[880, 0.12, 'square'], [660, 0.12, 'square'], [880, 0.12, 'square'], [660, 0.2, 'square']],
  boom: [[110, 0.08, 'sawtooth'], [70, 0.3, 'sawtooth']],
};

let ctx = null;
let muted = false;

export const sound = {
  get muted() { return muted; },
  setMuted(m) { muted = m; },
  play(name) {
    if (muted) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return;
    }
    let t = ctx.currentTime;
    for (const [freq, dur, type = 'sine'] of SOUNDS[name] ?? []) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.15, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur * 0.9;
    }
  },
};
