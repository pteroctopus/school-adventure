// Adaptive skill ladder: which skill to practise next and when to unlock one.

import { SKILLS } from './subjects/subtraction.js';

export const UNLOCK_STREAK = 3;
// Side skills tracked on their own: set-up of word problems, finding Kokica's
// mistakes, checking by addition. They do not unlock ladder skills.
export const EXTRAS = ['setup', 'papiga', 'provjera'];
const NEWEST_SHARE = 0.55;

export function newProgress() {
  return { level: 0, skills: Object.fromEntries(SKILLS.map(s => [s.id, emptyStats()])),
    setup: emptyStats(), papiga: emptyStats(), provjera: emptyStats() };
}

function emptyStats() {
  return { seen: 0, first: 0, streak: 0 };
}

// Repair a loaded save, e.g. after a skill was added in a newer version.
export function normalizeProgress(prog) {
  if (!prog || typeof prog !== 'object') return newProgress();
  prog.skills ??= {};
  for (const s of SKILLS) prog.skills[s.id] ??= emptyStats();
  for (const key of EXTRAS) prog[key] ??= emptyStats();
  prog.level = Math.min(Math.max(0, prog.level | 0), SKILLS.length - 1);
  return prog;
}

export function pickSkill(prog) {
  const newest = SKILLS[prog.level];
  if (prog.level === 0 || Math.random() < NEWEST_SHARE) return newest.id;
  // Older skills: the more mistakes, the more often they come back.
  const older = SKILLS.slice(0, prog.level);
  const weights = older.map(s => {
    const st = prog.skills[s.id];
    const accuracy = st.seen ? st.first / st.seen : 0.5;
    return 0.25 + (1 - accuracy);
  });
  let r = Math.random() * weights.reduce((x, y) => x + y, 0);
  for (let i = 0; i < older.length; i++) {
    r -= weights[i];
    if (r <= 0) return older[i].id;
  }
  return older[older.length - 1].id;
}

// Returns the newly unlocked skill, or null.
export function recordResult(prog, skillId, firstTry) {
  const st = prog.skills[skillId];
  st.seen++;
  if (firstTry) {
    st.first++;
    st.streak++;
  } else {
    st.streak = 0;
  }
  const newest = SKILLS[prog.level];
  if (skillId === newest.id && st.streak >= UNLOCK_STREAK && prog.level < SKILLS.length - 1) {
    prog.level++;
    return SKILLS[prog.level];
  }
  return null;
}

export function recordExtra(prog, key, firstTry) {
  prog[key].seen++;
  if (firstTry) prog[key].first++;
}

// Borrowing must be written down until the skill is mastered (a newer one unlocked).
export function borrowRequired(prog, skillId) {
  return SKILLS.findIndex(s => s.id === skillId) >= prog.level;
}
