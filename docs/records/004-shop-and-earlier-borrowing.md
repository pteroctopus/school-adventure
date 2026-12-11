# 004 - Port shop and borrowing earlier in the ladder

Date: 2026-12-11
Status: Accepted (changes the ladder of Record 001)

## Problem

1. Playtest: no borrowing task appeared on the first island. The ladder was
   bez -> okrugli -> posudba with 3 first-try answers in a row per step, so
   borrowing came after at least six straight correct answers, often only in
   the second or third voyage. He already knows written subtraction.
2. The treasure grows towards the 999 999 cap with nothing to spend it on.

## Decision

- **Ladder:** bez -> posudba -> vise -> nule -> milijun. "Bez posuđivanja"
  opens after 2 first-try answers in a row (others stay at 3). Round numbers
  in the head (`okrugli`) left the ladder: about 15 % of tasks from level 1
  on, plus the cannon duels; never a gate. Old saves are mapped
  (`prog.ladder = 2`, see `normalizeProgress`).
- **Shop in the port** (map button "Trgovina", only when the ship is in Luka
  Sidrište). Every purchase is a subtraction with the real treasure: with
  enough coins "how much is left", otherwise "how much is still missing"
  (no purchase). Three tries, then the worked solution.
  - Oklop za brod 120 000: 4 lives in the duel instead of 3.
  - Jači topovi 150 000: Krivonos has 2 lives.
  - Lolin talisman 90 000: the first miss of each duel costs no life.
  - Crvena / plava jedra 40 000, zlatna 250 000: sail colour on the map,
    title and battle; can be switched back and forth once owned.

## Consequences

- Item effects live in `screens/encounter.js` (`owns()` from `state.js`).
- Next coin sink candidate: a map piece that unlocks Špilja kostura.
