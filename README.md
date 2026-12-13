# THE NINTH BELL OF VESKAR — 5 missions, 6 classes, 5 terrains, 12 abilities, 1 tolling bell

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/muhamadyusufseptian6-lab/makefun-best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/muhamadyusufseptian6-lab/makefun-best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics campaign that plays offline in a desktop browser
from its own static files — keyboard and mouse, no network request, no build step.

**Bounty:** https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600
(referral `515temp1`)

## The game

Nine bells hang over Veskar. Eight are silent. The ninth rang itself at dawn,
and the hollow host came with the sound. Lead six named souls — Sera the
Warden, Tomas the Lancer, Ilya the Arcanist, Wren the Ranger, Mother Ansel the
Mender, Pell the Shade — through five battlefields: a rout in the ashes, a
fort seized across black water, hexers on the rooftops, the Abbot of Ash in
the deep, and the Bellwether who keeps the ninth bell.

**The named mechanism — the Toll.** Every third round the bell tolls at the
start of your phase: every unit standing beside an ally mends 3 HP
(*harmony*), every unit standing alone takes 2 (*discord*) — on both sides.
Formation is a weapon; isolation is a wound. The countdown is always on screen.

- **6 classes**, each with a signature ability (Bulwark, Piercing Thrust,
  Ember Nova, Pinning Shot, Renewal, Vanish) and a passive (Aegis Bond,
  Momentum, Kindled, High Ground, Gentle Hands, Backstab) — 12 abilities.
- **5 terrains** that change the math: cinderwood, bell hills, sunken marsh,
  bell forts, ashen plains (plus ruined walls and black water that block).
- **Honest forecasts**: damage, hit, crit, counter and follow-up are shown
  before you commit. SPD gap 4+ strikes twice; the Shade backstabs; the
  Lancer gains damage per tile charged; press **T** for the full enemy
  threat wash.
- **5 missions** with different objectives (rout, seize, fell the boss),
  reinforcements, mission grades (S/A/B/C), an MVP, and a campaign tally.
- Seeded dice, synthesised bell-and-battle audio, damage numbers, HP bars,
  status pips, a battle log — all art drawn in code, no image files.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Click a unit, click a blue tile to move, then Attack / ★ Ability / Wait.
Tab cycles ready units, arrows/WASD move the cursor, Enter confirms,
E ends the turn, T toggles enemy threat, H is help, M mutes, R retries.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts`. Source is split one job per file under `game/src/`:
`config` (classes/terrain), `maps` (the five battlefields), `rules` (pure
battle math), `ai` (both brains), `art` (code-drawn figures), `render`
(board + panel), `input`, `audio`, `shots`, `main`.

MIT licensed — see `LICENSE`.
