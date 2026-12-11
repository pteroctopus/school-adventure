# 005 - Špilja kostura, Otok blaga and the ending

Date: 2026-12-11
Status: Accepted

## Problem

"Finish the game": two islands were still locked placeholders and the story
had no ending.

## Decision

- **Island chain** luka -> papige -> spilja -> blago (`art.CHAIN`, one SVG
  route per leg). A trip between distant islands sails every leg; Krivonos
  can only appear halfway along the first leg.
- **Unlocks:** each island opens after one finished voyage on the previous
  one. Otok blaga also needs **Brkova karta** from the shop (200 000), a goal
  for the treasure.
- **Špilja kostura:** a stone door with 8 locks, one per solved task.
  New task kind *hidden number* (`missingNumber`): `? − b = d` or
  `a − ? = d`. The pupil first chooses the operation (add or subtract, keys
  + and −); a wrong choice explains why and costs no attempt, but the side
  stat `nepoznati` only counts a first try when the choice was right too.
  Mix: 45 % hidden number, 15 % Kokica, 40 % ordinary.
- **Otok blaga:** dig at the X, deeper with every task; every kind of task
  mixed (final exam).
- **Ending:** the first finished voyage on Otok blaga sets `save.won`,
  shows a victory panel with confetti and opens a **certificate** ("Povelja":
  name, date, tasks solved, first-try %, voyages) that prints on one
  landscape page (`@media print`). Afterwards the map shows the chest on the
  island and everything stays playable; the certificate is also reachable
  from the parents' overview.

## Consequences

- The story is complete; further work is new subjects or more task types.
