# HEFT — Quarry-Pit Curling: Heavy Clears Guards Early, Light Draws Soft Last · 3 Weights · 8 Ends · 3 Quarry Pits

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/fariddesu/heft-quarry-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/fariddesu/heft-quarry-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

An original offline desktop browser curling game built for [make.fun — Make the best curling game ($100)](https://make.fun/bounty/best-curling-game-20261228-2125) (`best-curling-game-20261228-2125`).

## Core Systemic Trade-Off
Each team racks **8 stones per end across 3 distinct weights** on wooden quarry pallets beside the sheet:
- **2 Heavy Blocks** — huge diameter and mass (`2.8×`); plough straight through rival guards with minimal curl.
- **3 Mid Cobbles** — balanced mass (`1.0×`) and curl for versatile draws and hits.
- **3 Light Pebbles** — compact mass (`0.38×`) with deep, graceful curl (`1.55×`) to sneak around guards.

Spend your Heavy Blocks early to blast rival guards apart, and you will be left drawing a Light Pebble for the last-stone hammer.

## Verified Scope
- **3 Stone Weights**: Block, Cobble, Pebble — exaggerated diameter, iron-rimmed granite finish, and 1–3 chisel notches readable at a glance.
- **8 Ends** (plus extra ends on ties), 8 stones per team per end, full hog-line and hammer transfer rules.
- **3 Quarry Pits**: Ochre Pit (sunlit sandstone), Slate Pit (cool slate, slower curlier ice), Marble Pit (fast bright marble).
- **2 Modes**: vs simulating Cobalt AI skip or 2-player local hotseat.
- **100% Offline Static HTML5 Canvas + Procedural WebAudio**: zero network requests, deterministic `?shot=blast|draw|slate|final` showcase scenes.

## Controls
- **Mouse Move / `W` `S` / `Up` `Down`**: Aim the skip's broom
- **`1` `2` `3` / Mouse Wheel / Click Pallet Stone**: Pick stone weight from your remaining rack
- **Right-Click / `A` `D` / `Left` `Right`**: Flip curl direction
- **Hold Left-Click or `Space`, Release**: Charge delivery weight and throw
- **Hold Left-Click or `Space` while sliding**: Sweep to extend carry and straighten curl
- **`F`**: Fast-forward slide · **`H`**: Toggle hint · **`M`**: Mute procedural audio · **`R`**: Restart

## Run Locally
```bash
node serve.ts
# Open http://127.0.0.1:8080
```

## Build Dossier Output
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License
MIT (see `LICENSE`).
