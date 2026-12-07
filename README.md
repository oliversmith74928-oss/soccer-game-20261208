# Ember Foxes vs Tide Sharks — 2D Soccer

A complete, original 2D canvas soccer game built for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on make.fun.

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/oliversmith74928-oss/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/oliversmith74928-oss/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

## The game

5-a-side soccer on a full pitch with two goals, two original teams — the Ember Foxes (red) vs the Tide Sharks (blue) — a ball with real physics, a scoreboard and a 3-minute match clock. Score more than your opponent before full time.

- **Move:** WASD / arrow keys; **Shift** to sprint (drains stamina, shown under your player)
- **Pass / shoot:** Space, or click to aim a pass or shot; click empty grass to run there
- **Tackle:** get close to the ball carrier to win it back automatically
- **AI:** teammates make supporting runs, opponents press the ball carrier, goalkeepers patrol the line and rush out to save
- **Flow:** goals trigger a 2.4 s celebration (confetti, crowd cheer, screen shake), then the conceding team restarts; at 0:00 the full-time panel shows the result — press R to play again

All art is drawn in code, all sounds are synthesized with WebAudio (whistle, kicks, crowd). No network requests, no external assets.

## Play it

Open `game/index.html` in desktop Chrome, or serve the `game/` folder with any static server:

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

## Layout

- `game/index.html` — page entry
- `game/src/pitch.js` — pitch rendering (stripes, lines, centre circle, boxes, goal nets)
- `game/src/ball.js` — ball physics (friction, wall bounces, goal detection)
- `game/src/teams.js` — the two teams and their AI
- `game/src/input.js` — keyboard + mouse
- `game/src/scoreboard.js` — scoreboard and match clock
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/render.js` — players, ball, particles, title / goal / full-time screens
- `game/src/main.js` — game loop and state machine
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json`)
- `screenshots/` — 4 real in-browser renders of the game

## License

MIT — see [LICENSE](LICENSE).
