# 001 - Game design: Potraga za blagom

Date: 2026-12-11
Status: Accepted

## Problem

A browser game in which a 4th-grade pupil practises maths, starting with
written subtraction up to one million ("oduzimanje do milijun"). He already
knows the written method; he needs many repetitions, not an introduction.
Language is Croatian. Played on a computer (keyboard and mouse). Other subjects
will be added later. It must run as a static site (GitHub Pages).

## Options considered

1. **Classic point-and-click adventure.** Strong story, but few tasks per
   minute and a new hand-drawn scene for every puzzle. Too little practice for
   the effort.
2. **Pure drill (quiz).** Many repetitions, but nothing pulls a child back.
3. **Adventure frame + task loop (chosen).** A pirate treasure map with a few
   locations. Each location is a short "voyage" of 8 tasks wrapped in a story
   (buying supplies, cargo, distance at sea). Solving tasks loads the ship;
   finishing a voyage opens a chest. Point-and-click only for moving between
   locations.

## Decision

- **Theme:** pirates and treasure. Guide character: Lola the parrot, who tells
  the story and gives hints. Original setting and characters.
- **Core interaction:** column subtraction typed right to left, one digit per
  cell, with optional borrow markers above the digits. Wrong digits are marked
  per column; hints escalate: 1st miss = where to look, 2nd miss = the exact
  step for that column, 3rd miss = full worked solution.
- **Hints are method-neutral.** A step is written as `12 − 5 − 1 = 6`, which
  matches both the decomposition and the equal-additions way of borrowing.
- **Skill ladder** (adaptive): no borrowing → round numbers mentally →
  borrowing → several borrows → borrowing across zeros → up to 1 000 000.
  The next skill unlocks after 3 first-try correct answers in a row on the
  newest skill. Older skills keep coming back, weighted towards the ones with
  more mistakes.
- **Subjects are separate from story.** A subject module generates tasks,
  checks answers and writes hints; a location module only writes the story
  text around a task. A new subject is a new module plugged into a location.
- **Art:** SVG drawn in code, so the game is playable at once and stays
  consistent. Optional later: AI-generated backgrounds from fixed prompts, or
  the child's own drawing as a character.
- **Tech:** plain HTML/CSS/JS with ES modules, no build step, progress in
  `localStorage`. Layout is a 16:9 stage that scales with container units.

## Consequences

- ES modules need an HTTP server locally (`python3 -m http.server`); GitHub
  Pages serves them as is.
- Progress lives in one browser on one computer; no accounts.
- Only "Luka Sidrište" is playable in v1; the other islands are shown as
  locked ("uskoro").
