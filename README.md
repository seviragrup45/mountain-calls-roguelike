[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/seviragrup45/mountain-calls-roguelike/rank.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/seviragrup45/mountain-calls-roguelike/reward.svg)](https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls: The ASCII Roguelike

Entry for the make.fun bounty [When the Mountain Calls: The ASCII Roguelike](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890): an original desktop browser roguelike drawn in pure ASCII. One adventurer `@` crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets one quest — recover a relic, break a curse, or drive out a beast — with a true clue pointing the way, gear that opens the way past danger, and a pass that changes behind you on the way back. Death ends the run, and the run reports its outcome.

## How it plays

- Move with arrow keys, WASD, or vi-keys (HJKL). `.` waits, `R` rests (+4 HP).
- Ordinary encounters are a real choice, not a button mash: `[1]` attack, `[2]` fall back to a choke point (next strike +2), `[3]` throw a stone to distract the foe for 2 turns, `[4]` flare the Torch to drive it back.
- Foes behave differently: Raiders chase, Snipers shoot from afar (and need a turn to aim again), Guards hold their post.
- Gear gates danger: the Rope crosses the chasm (`=`), Crampons walk the ice (`%`) unhurt, the Torch burns bramble (`x`) and scares foes.
- Finish the quest, then walk back down to `>` — but the pass has changed: a landslide closed the old trail and a new gap opened.

ASCII only, no audio, no images, no network. Original game by seviragrup45.

## The entry

- `game/` — the game as static files: `game/index.html` opens in desktop Chrome and plays offline.
- `screenshots/` — 4 real renders of the game's own code in headless Chrome: title, an ordinary encounter with its tactical menu, the changed pass on the way back, and the run's end (VICTORY with run statistics).
- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## How to run

```bash
node serve.ts            # serves game/ on http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

## License

MIT — see [LICENSE](LICENSE).
