# Project state

Version 0.5. Last updated: 31 December 2026

## Plan
1. **Done:** split into files, remove Tailwind, Google Fonts and the background photo, write these notes.
2. **Done:** rules rebuilt in `rules.js` with tests. Fixed: the freeze, restarting during an AI turn, bad hole boards, winner stats, the knock-out message, the round number, and the board blanking when resized on the winner screen.
3. **Done:** AI rebuilt in `ai.js` with tests. It uses the real rules, takes winning moves, and runs in the background.
4. **Next:** animation, sound and mute.
5. Board shapes and size advice.
6. Online play.
7. Music and final polish.

The new rules were played against the original ones, with only the freeze repaired: 1,500 random games gave the same board after every move.

AI levels played against each other on a 6x7 board, two players: Adept beat Novice 100 of 100, Veteran beat Adept 65 of 100, Elite beat Veteran 60 of 60, Master beat Elite 16 of 16. The jump from Veteran to Elite is steep, so a level in between may be worth adding.

## Known bugs
- With 6 players on a phone, the player strip does not scroll to whoever's turn it is.
- Start stays grey until colours are picked, with no hint why.
- The board may look soft on phone screens.

## Ideas agreed or suggested
- Animation: shorter waves, long chains that speed up, atoms that fly to their neighbours. Build a test page with several sounds and a speed slider, and let Steph pick.
- Separate mute buttons for music and effects, usable during play. Music as MP3, rock, with the licence checked for each track.
- Big boards: warn, don't block. First guess to playtest: about 70 cells for 2 players, 90 for 3, 110 for 4, 140 for 5 or 6.
- Board shapes: square cells only for now, drawn as text maps. Every cell must be reachable and have at least two neighbours. Hexagons and triangles are a possible future.
- Online: Cloudflare was suggested for hosting and game rooms, with friends joining by link. Not decided.

## To discuss before step 6
- Steph wants strangers to be able to match up at some point, which probably needs usernames. Leave room for it, but don't build it yet.
