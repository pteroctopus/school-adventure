# 003 - Sailing, pirates, Otok papiga and livelier scenes

Date: 2026-12-11
Status: Accepted

## Problem

After playtest round 2: the map was only a menu and a voyage was only a list
of tasks. Wanted: a second island, events on the map (pirates who demand
coins, so he has to calculate), and more happening in the scenes.

## Decision

- **Economy in thousands.** Rewards 10 000 / 5 000 / 2 000 (+ up to 1 950)
  per task, chests 10 000-25 000, treasure capped at 999 999. Old saves are
  migrated once (x1000, `economy: 2`). The treasure is now a real number to
  subtract from.
- **Sailing.** The ship sits at a location (`save.at`) and sails along an SVG
  route path to the next one. Otok papiga unlocks after the first finished
  port voyage.
- **Kapetan Krivonos** may stop the ship halfway (40 %, always on the very
  first trip; only when the treasure is at least 10 000). Tribute is 10-20 %
  of the treasure, rounded to 50.
  - *Pay:* written subtraction of the tribute from his real treasure.
  - *Fight:* cannon duel, 3 lives each; every round is a mental round-number
    subtraction with no time limit (a 20 s timer was tried and dropped after
    playtest: too stressful). A right answer hits Krivonos, a wrong one lets
    him hit back; after a miss the worked answer stays until "Dalje". Winning
    gives loot (15 000-40 000); losing means paying the tribute after all.
- **Otok papiga.** Building a rope bridge, one plank per task (visible in the
  scene). Task mix: 45 % "Je li Kokica u pravu?" (a finished result, right
  about 30 % of the time, otherwise a typical mistake: forgotten borrow,
  smaller-from-bigger digit, slip), 25 % solve then check by column addition
  (bonus 3 000), 30 % ordinary (with set-up).
- **Livelier voyages.** Cargo/plank flies from the board to its slot; rising
  "+coins" text; Lola hops or shakes her head; a streak of 3 first-try answers
  gives x1.5; one golden task per voyage gives x2.
- **Code split** into `js/screens/` (title, map, voyage, encounter, parents)
  and `js/state.js` (save, keys, Lola, coins).

## Consequences

- Side skills tracked for parents: set-up, Kokica's mistakes, checking by
  addition.
- Over many voyages the treasure reaches the cap; a shop at the port is the
  natural coin sink (future).
