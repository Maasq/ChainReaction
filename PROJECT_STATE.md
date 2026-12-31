# Project state

Version 0.5. Last updated: 31 December 2026

## Plan
1. **Done:** split into files, remove Tailwind, Google Fonts and the background photo, write these notes.
2. **Done:** rules rebuilt in `rules.js` with tests. Fixed: the freeze, restarting during an AI turn, bad hole boards, winner stats, the knock-out message, the round number, and the board blanking when resized on the winner screen.
3. **Done:** AI rebuilt in `ai.js` with tests. It uses the real rules, takes winning moves, and runs in the background.
4. **In progress:** animation, sound and mute. `lab.html` is a test page where Steph picks sounds, speeds and an explosion style. Next: build Steph's choices into the game, with mute buttons.
5. Board shapes and size advice.
6. Online play.
7. Music and final polish.

The new rules were played against the original ones, with only the freeze repaired: 1,500 random games gave the same board after every move.

AI levels, two players. On a 6x7 board: Adept beat Novice 100 of 100, Veteran beat Adept 117 of 150, Elite beat Veteran 111 of 150, Master beat Elite 16 of 16. On 7x11, Elite beat Veteran 46 of 60. Steph found the first Veteran far too easy and Elite a challenge, so Adept and Veteran now work like Elite but overlook some moves. `SIGHT` in `ai.js` sets how many.

## Known bugs
- With 6 players on a phone, the player strip does not scroll to whoever's turn it is.
- Start stays grey until colours are picked, with no hint why.
- The board may look soft on phone screens.

## Ideas agreed or suggested
- Separate mute buttons for music and effects, usable during play. Music as MP3, rock, with the licence checked for each track.
- Big boards: warn, don't block. First guess to playtest: about 70 cells for 2 players, 90 for 3, 110 for 4, 140 for 5 or 6.
- Board shapes: square cells only for now, drawn as text maps. Every cell must be reachable and have at least two neighbours. Hexagons and triangles are a possible future.
- Online: Cloudflare was suggested for hosting and game rooms, with friends joining by link. Not decided.

## To discuss before step 6
- Steph wants strangers to be able to match up at some point, which probably needs usernames. Leave room for it, but don't build it yet.
