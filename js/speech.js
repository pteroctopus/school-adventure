// Lola reads aloud for children who are just learning to read. Uses the
// browser's speech synthesis with a Croatian voice; without one it stays silent.

let voice = null;

function findVoice() {
  if (!('speechSynthesis' in window)) return;
  voice = speechSynthesis.getVoices().find(v => /^hr(-|_|$)/i.test(v.lang)) ?? null;
}

if ('speechSynthesis' in window) {
  findVoice();
  speechSynthesis.addEventListener?.('voiceschanged', findVoice);
}

export function canSpeak() {
  return !!voice;
}

// Turn bubble HTML into words a speech engine reads well.
function toSpeech(html) {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent
    .replace(/(\d)[\s  ](?=\d{3}\b)/g, '$1')
    .replace(/\s−\s/g, ' minus ')
    .replace(/\s\+\s/g, ' plus ')
    .replace(/\s=\s/g, ' jednako ')
    .replace(/\?(?=\s*[−+=])/g, ' koliko ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speak(html) {
  if (!voice) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(toSpeech(html));
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
