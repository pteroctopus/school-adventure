// Adaptive skill ladder: which skill to practise next and when to unlock one.
// The ladder is LADDER (written skills); round numbers in the head are mixed
// in from level 1 on and never block progress.

import { SKILLS, LADDER, MENTAL_SKILL } from './subjects/subtraction.js';

export const UNLOCK_STREAK = 3;
// He already knows written subtraction: the easiest step opens sooner.
const UNLOCK_OVERRIDE = { bez: 2 };
const NEWEST_SHARE = 0.55;
const MENTAL_SHARE = 0.15;
// Side skills tracked on their own: set-up of word problems, finding Kokica's
// mistakes, checking by addition, hidden minuend/subtrahend. They do not
// unlock ladder skills.
export const EXTRAS = ['setup', 'papiga', 'provjera', 'nepoznati'];
// Saves before ladder 2 counted the level over this order.
const OLD_ORDER = ['bez', 'okrugli', 'posudba', 'vise', 'nule', 'milijun'];

export function unlockStreak(skillId) {
  return UNLOCK_OVERRIDE[skillId] ?? UNLOCK_STREAK;
}

export function newProgress() {
  const prog = { level: 0, ladder: 2, skills: Object.fromEntries(SKILLS.map(s => [s.id, emptyStats()])) };
  for (const key of EXTRAS) prog[key] = emptyStats();
  return prog;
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
  if (prog.ladder !== 2) {
    const id = OLD_ORDER[prog.level | 0] ?? 'bez';
    prog.level = id === MENTAL_SKILL ? 1 : Math.max(0, LADDER.indexOf(id));
    prog.ladder = 2;
  }
  prog.level = Math.min(Math.max(0, prog.level | 0), LADDER.length - 1);
  return prog;
}

export function pickSkill(prog) {
  if (prog.level >= 1 && Math.random() < MENTAL_SHARE) return MENTAL_SKILL;
  const newest = LADDER[prog.level];
  if (prog.level === 0 || Math.random() < NEWEST_SHARE) return newest;
  // Older skills: the more mistakes, the more often they come back.
  const older = LADDER.slice(0, prog.level);
  const weights = older.map(id => {
    const st = prog.skills[id];
    const accuracy = st.seen ? st.first / st.seen : 0.5;
    return 0.25 + (1 - accuracy);
  });
  let r = Math.random() * weights.reduce((x, y) => x + y, 0);
  for (let i = 0; i < older.length; i++) {
    r -= weights[i];
    if (r <= 0) return older[i];
  }
  return older[older.length - 1];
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
  const newest = LADDER[prog.level];
  if (skillId === newest && st.streak >= unlockStreak(skillId) && prog.level < LADDER.length - 1) {
    prog.level++;
    return SKILLS.find(s => s.id === LADDER[prog.level]);
  }
  return null;
}

export function recordExtra(prog, key, firstTry) {
  prog[key].seen++;
  if (firstTry) prog[key].first++;
}

// Borrowing must be written down until the skill is mastered (a newer one unlocked).
export function borrowRequired(prog, skillId) {
  const i = LADDER.indexOf(skillId);
  return i >= 0 && i >= prog.level;
}
