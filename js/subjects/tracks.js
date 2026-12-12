// Exercises a captain can choose ("vježbe"): an operation and a number range.
// Each track has a ladder of skills (unlocked in order) and optional side
// skills mixed in from the second step on. Small tracks are done in the head
// with small coins; big tracks are written in columns with real treasure maths.

import { SKILLS as SUB_SKILLS, LADDER as SUB_LADDER, makeTask as makeSubTask } from './subtraction.js';
import { ADD_SKILLS, ADD_LADDER, makeAddTask } from './addition.js';
import { MENTAL_SKILLS, makeMentalTask } from './mental.js';

const interleave = (x, y) => x.flatMap((id, i) => (y[i] ? [id, y[i]] : [id])).concat(y.slice(x.length));

export const OPS = [
  { key: 'zbr', name: 'Zbrajanje', ops: ['+'] },
  { key: 'odu', name: 'Oduzimanje', ops: ['−'] },
  { key: 'mix', name: 'Zbrajanje i oduzimanje', ops: ['+', '−'] },
];
export const RANGES = [
  { key: '10', name: 'do 10', scale: 'small', add: ['z10a', 'z10b'], sub: ['o10a', 'o10b'] },
  { key: '20', name: 'do 20', scale: 'small', add: ['z20a', 'z20b'], sub: ['o20a', 'o20b'] },
  { key: '100', name: 'do 100', scale: 'small', add: ['z100a', 'z100b', 'z100c'], sub: ['o100a', 'o100b', 'o100c'] },
  { key: '1m', name: 'do milijun', scale: 'big', add: ADD_LADDER, sub: SUB_LADDER, addSide: ['zokrugli'], subSide: ['okrugli'] },
];

export const TRACKS = RANGES.flatMap(r => OPS.map(o => {
  const ladder = o.key === 'zbr' ? r.add : o.key === 'odu' ? r.sub : interleave(r.add, r.sub);
  const side = [...(o.ops.includes('+') ? r.addSide ?? [] : []), ...(o.ops.includes('−') ? r.subSide ?? [] : [])];
  const name = `${o.name} ${r.name}`;
  return { id: `${o.key}${r.key}`, name, ops: o.ops, range: r.key, scale: r.scale, ladder, side };
}));

export const DEFAULT_TRACK = 'odu1m';

export function trackById(id) {
  return TRACKS.find(t => t.id === id) ?? TRACKS.find(t => t.id === DEFAULT_TRACK);
}

const ALL_SKILLS = [...SUB_SKILLS.map(s => ({ ...s, op: '−' })), ...ADD_SKILLS, ...MENTAL_SKILLS];

export function skillInfo(id) {
  return ALL_SKILLS.find(s => s.id === id);
}

export function makeTrackTask(skillId) {
  if (MENTAL_SKILLS.some(s => s.id === skillId)) return makeMentalTask(skillId);
  if (ADD_SKILLS.some(s => s.id === skillId)) return makeAddTask(skillId);
  return makeSubTask(skillId);
}
