// Adaptive skill ladder per exercise (track): which skill to practise next
// and when to unlock one. Side skills (round numbers in the head) are mixed
// in from the second step on and never block progress.

export const UNLOCK_STREAK = 3;
// The first step of every ladder opens sooner.
const FIRST_STEP_STREAK = 2;
const NEWEST_SHARE = 0.55;
const SIDE_SHARE = 0.15;
// Side skills tracked on their own: set-up of word problems, finding Kokica's
// mistakes, checking by the inverse operation, hidden numbers. They do not
// unlock ladder skills.
export const EXTRAS = ['setup', 'papiga', 'provjera', 'nepoznati'];
// Subtraction saves before ladder 2 counted the level over this order.
const OLD_ORDER = ['bez', 'okrugli', 'posudba', 'vise', 'nule', 'milijun'];

function emptyStats() {
  return { seen: 0, first: 0, streak: 0 };
}

export function unlockStreak(track, skillId) {
  return track.ladder.indexOf(skillId) === 0 ? FIRST_STEP_STREAK : UNLOCK_STREAK;
}

export function newProgress(track) {
  return normalizeProgress({ level: 0, ladder: 2, skills: {} }, track);
}

// Repair a loaded progress object, e.g. after a skill was added.
export function normalizeProgress(prog, track) {
  if (!prog || typeof prog !== 'object') prog = { level: 0, ladder: 2, skills: {} };
  prog.skills ??= {};
  for (const id of [...track.ladder, ...track.side]) prog.skills[id] ??= emptyStats();
  for (const key of EXTRAS) prog[key] ??= emptyStats();
  if (prog.ladder !== 2) {
    const id = OLD_ORDER[prog.level | 0] ?? 'bez';
    prog.level = id === 'okrugli' ? 1 : Math.max(0, track.ladder.indexOf(id));
    prog.ladder = 2;
  }
  prog.level = Math.min(Math.max(0, prog.level | 0), track.ladder.length - 1);
  return prog;
}

function weightedPick(ids, prog) {
  const weights = ids.map(id => {
    const st = prog.skills[id];
    const accuracy = st.seen ? st.first / st.seen : 0.5;
    return 0.25 + (1 - accuracy);
  });
  let r = Math.random() * weights.reduce((x, y) => x + y, 0);
  for (let i = 0; i < ids.length; i++) {
    r -= weights[i];
    if (r <= 0) return ids[i];
  }
  return ids[ids.length - 1];
}

export function pickSkill(prog, track) {
  if (prog.level >= 1 && track.side.length && Math.random() < SIDE_SHARE) {
    return track.side[Math.floor(Math.random() * track.side.length)];
  }
  const newest = track.ladder[prog.level];
  if (prog.level === 0 || Math.random() < NEWEST_SHARE) return newest;
  // Older skills: the more mistakes, the more often they come back.
  return weightedPick(track.ladder.slice(0, prog.level), prog);
}

// Returns the id of the newly unlocked skill, or null.
export function recordResult(prog, track, skillId, firstTry) {
  const st = prog.skills[skillId] ??= emptyStats();
  st.seen++;
  if (firstTry) {
    st.first++;
    st.streak++;
  } else {
    st.streak = 0;
  }
  const newest = track.ladder[prog.level];
  if (skillId === newest && st.streak >= unlockStreak(track, skillId) && prog.level < track.ladder.length - 1) {
    prog.level++;
    return track.ladder[prog.level];
  }
  return null;
}

export function recordExtra(prog, key, firstTry) {
  prog[key].seen++;
  if (firstTry) prog[key].first++;
}

// Borrowing must be written down until the skill is mastered (a newer one unlocked).
export function borrowRequired(prog, track, skillId) {
  const i = track.ladder.indexOf(skillId);
  return i >= 0 && i >= prog.level;
}
