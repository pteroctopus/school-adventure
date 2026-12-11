# 002 - Written borrowing and word-problem set-up

Date: 2026-12-11
Status: Accepted (supersedes the "method-neutral hints" point of Record 001)

## Problem

After the first playtest:
1. The school teaches borrowing by decomposition: the borrowed 1 is taken
   from the top number. Hints should speak that language.
2. The pupil only computed; the numbers were always pre-filled. He also needs
   to practise reading a word problem and deciding what is subtracted from what.
3. How is borrowing shown, and does he write it down himself?

## Options considered (borrowing notation)

1. Pupil writes the new digit himself, mandatory and checked (chosen).
2. Pupil writes it, optional, only the result is checked.
3. Pupil clicks the digit, the game writes the new value.

## Decision

- **Notation as on paper.** Above each top digit he borrows from, the pupil
  types its new value (5 -> 4; a 0 in a chain -> 9). The game then crosses the
  digit out and puts a small 1 in front of its right neighbour. Click a box
  above a digit, or press the up arrow from the result row; after the digit
  the cursor returns to the result.
- **Checked.** The expected marks come from `borrowPlan()` in
  `js/subjects/subtraction.js`. A wrong mark is shown red and gets its own
  hint. A missing mark is required while the task's skill is not yet mastered
  (`borrowRequired()`): a correct result without marks is not wrong, the game
  highlights the boxes and asks for them. Once a newer skill is unlocked,
  marks become optional (still checked if written). The leading digit that
  drops to 0 (1 000 000 − ...) may stay empty.
- **Hints by decomposition**, e.g. "5 je sada 4 jer smo od njega posudili;
  4 je manje od 7, pa posudi 1 od susjeda lijevo; 14 − 7 = 7".
- **Word-problem set-up.** For about half of the written tasks the board
  starts empty: the pupil types the minuend on top and the subtrahend below,
  then solves. Half of the story templates name the smaller number first.
  Swapped numbers and mistyped numbers get separate messages; after three
  misses the set-up is shown and he solves anyway. Set-up is tracked as its
  own statistic in the parents' overview and does not unlock skills.

## Consequences

- A first-try answer now means the result and the borrow marks were right.
- Keyboard flow per borrowing column: up arrow, new digit, result digit.
