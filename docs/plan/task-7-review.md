# Task 7: Review and polish

**Goal:** look at the finished app with fresh eyes, as a family member and as a careful developer, and fix what you find.

## Steps

1. **Correctness.** Compare `src/engine/data.ts` with spec section 3, number by number. Generate 1,000 boards over all presets and check them with a small independent script that does not use `evaluateBoard`. Look at 10 boards yourself.
2. **At the table.** Play through this on a 1180 × 820 screen: five players, Seafarers, several islands, stricter rules, three new maps, swap two tiles, build it step by step. Note every moment of doubt and fix it.
3. **Look.** Screenshots of start, rules open, broken rule, swap mode, and all build steps at 1440 × 900, 1180 × 820 and 390 × 844, in German and English. Compare with spec section 7. Check overlapping or cut-off text, uneven spacing, controls that move when values change, and weak contrast. Take one unnecessary element away.
4. **Accessibility.** Keyboard only, reduced motion, 200 % zoom, greyscale.
5. **Speed.** A new map must feel instant with the processor slowed down four times; the animation must not stutter on `new56`.
6. **Code.** Remove dead code, leftover stubs, the fixture if nothing uses it, and unused packages. No `any`.
7. **Report to the design catalogue**, following the user's global instructions (`~/.claude/CLAUDE.md`, steps 6 and 7). Skip this if the catalogue folder does not exist.
   - `record_use.py` with `--path` set to this project, title "Settlers of Startan: Kartengenerator", a 2 to 4 sentence summary, a screenshot of the finished app, and only those references from spec section 7 that really shaped the result.
   - `project.py` with fonts (Kreon as Heading, Figtree as Body), core colours (`#F2BE3A` Primary, `#1F6F8B` Background, `#12303B` Text), one to three screenshots and the app icon.
   - Change nothing else in the catalogue.

## Done when

All checks pass again after your fixes. The final report lists what you fixed, what you left and why, and the references used with title, ID, creator and `source_url`.
