# Chain Reaction

A browser game for 2 to 6 people or computer players on a grid of square cells. Read `PROJECT_STATE.md` for what is done, what is broken and what comes next, and update it at the end of each piece of work.

## Rules from Steph
- No Tailwind, ever. As close to zero dependencies as possible: plain HTML, CSS and JavaScript, no build step, no web fonts, nothing loaded from other sites.
- Agree the approach before writing code. Do one step of the plan at a time, so it can be tried before the next.
- Do not change code that the task does not need.

## Running it
The JavaScript files are modules, so double-clicking `index.html` does not work. From this folder:

    deno run --allow-net --allow-read jsr:@std/http/file-server --host localhost

Then open http://localhost:8000. Stop it with Ctrl+C.

## Testing
`deno test` runs everything in `tests/`. Run it after any change to `js/rules.js` or `js/ai.js`. The rules are the one thing Steph wants kept exactly as they are; everything else is open to change.

## Files
- `index.html`: the page. Loads `css/styles.css` and `js/game.js`.
- `js/state.js`: what the browser is showing (`state`), player colours and AI level names. `state.game` is the game being played.
- `js/rules.js`: all the rules: the board, explosions, winning, knock-outs, rounds. No screen, sound or shared state in here, so it can be tested alone and reused by an online server.
- `js/shapes.js`: the board shapes, as rules that stretch to any width and height, and the size advice.
- `js/ai.js`: the five AI levels. Entry point is `chooseMove(game)`.
- `js/ai-worker.js`: runs `ai.js` in the background, so the page stays smooth.
- `js/render.js`: canvas drawing and explosion animation.
- `js/audio.js`: plays the game's sounds, and remembers if they are muted.
- `lab.html`, `css/lab.css`, `js/lab.js`: the test page for sounds and speeds. Not part of the game.
- `js/sounds.js`: all the sound effects, made with Web Audio. There are no sound files. `EFFECTS` in `state.js` says which ones the game uses, how loud, and how fast chains run.
- `js/ui.js`: setup screen, player panel, messages, winner screen.
- `js/game.js`: runs a game in the browser: clicks, AI turns and the timing of explosions.

## How the game works
- A cell explodes when its atoms reach its number of neighbours. It sends one atom to each and takes those cells over.
- All full cells explode together, as one wave. Waves repeat until nothing is full or somebody has won.
- Nobody can win or be knocked out until everyone has had a turn.
- Holes are never on the edge, and never cut the board in two or leave a cell with fewer than two neighbours. Without that, a chain could run for ever.
- `game.grid[y][x]` is `{ owner, atoms }`, or `null` for a hole. `owner` is an index into `game.players`, or `null`.
- Starting or leaving a game replaces `state.game`. Anything that waits (timers, animation) must check its game is still `state.game` before acting.
- The layout changes at 640, 768 and 1024px. From 1024px the player panel is a sidebar.
