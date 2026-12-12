# 006 - Captains and exercises (tracks)

Date: 2026-12-12
Status: Accepted

## Problem

A younger brother (just learning to read, adds up to 10) wants to play too.
Later he may move on to 100. The start screen should offer a choice of
exercises: addition and subtraction up to 10, 20, 100 and one million, and
their combinations. Two children share one device.

## Decision

- **Captains (profiles).** Storage `potraga-za-blagom-v2` holds several
  captains; the old single save (v1) is migrated into the first captain and
  left in place as a backup. Each captain has their own world (islands,
  coins, shop items, victory) and a progress object per exercise. The
  current exercise's progress is `profile.math` (a non-enumerable getter, so
  it is not saved twice).
- **Exercises (`js/subjects/tracks.js`).** 4 ranges x 3 operations =
  12 tracks: Zbrajanje / Oduzimanje / Zbrajanje i oduzimanje, do 10 / 20 /
  100 / milijun. Each has a skill ladder; combinations interleave the
  addition and subtraction ladders. Round numbers in the head stay a side
  skill of the million tracks.
  - do 10: up to 5, then up to 10. do 20: without and with crossing ten.
    do 100: tens, without crossing, with crossing. All in the head
    (`js/subjects/mental.js`), with school strategies as hints (count on,
    fill up to 10, tens then ones).
  - do milijun addition (`js/subjects/addition.js`): no carry, 1-2 carries,
    3+ carries, sums up to exactly 1 000 000; column widget with optional
    carry marks.
- **Same adventure for every exercise.** Task kinds are op-aware: Kokica's
  plausible mistakes (forgotten carry for addition, off by one or ten for
  small numbers), checking by the inverse operation (addition checked by
  subtraction), hidden numbers (on small numbers typed straight into the
  equation, on written ones after choosing + or -), word-problem set-up
  (order does not matter for addition).
- **Economy per scale.** Small exercises earn 1-3 coins per task, prices
  10-60. The treasure is subtracted from by hand only on big exercises that
  include subtraction; elsewhere paying Krivonos or buying in the shop costs
  one task of the exercise. Duels use mental tasks of the exercise.
- **For a child learning to read** (small exercises): short stories and
  bigger text. Read-aloud with the browser's Croatian voice (when one
  exists) is **opt-in**: a "Čitanje" toggle in the top bar, off by default
  and saved per captain; when on, Lola reads every bubble and Krivonos's
  lines. A "Slušaj" button by the bubble reads one sentence on demand.
  No pictures for counting (decided: numbers only).

## Consequences

- If a captain switches between small and big exercises, coin amounts and
  prices change scale but the treasure is shared.
- Speech depends on a Croatian voice being installed (macOS and Android
  usually have one); without it the game is silent and fully usable.
