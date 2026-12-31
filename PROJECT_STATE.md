# Project state

Version 0.5. Last updated: 31 December 2026

## Plan
1. **Done:** split into files, remove Tailwind, Google Fonts and the background photo, write these notes.
2. **Done:** rules rebuilt in `rules.js` with tests. Fixed: the freeze, restarting during an AI turn, bad hole boards, winner stats, the knock-out message, the round number, and the board blanking when resized on the winner screen.
3. **Done:** AI rebuilt in `ai.js` with tests. It uses the real rules, takes winning moves, and runs in the background.
4. **Done:** flying atoms, quicker waves, new sounds and a sound button, using the choices Steph made on the test page (`lab.html`).
5. **Done:** eight board shapes that stretch to any size, a Random choice, and advice when a board is big or small for the number of players. The starting board is now 7x9 (63 cells), as 7x11 was over the suggested size for two.
6. **Next:** online play.
7. Music and final polish.

The new rules were played against the original ones, with only the freeze repaired: 1,500 random games gave the same board after every move.

AI levels, two players. On a 6x7 board: Adept beat Novice 100 of 100, Veteran beat Adept 117 of 150, Elite beat Veteran 111 of 150, Master beat Elite 16 of 16. On 7x11, Elite beat Veteran 46 of 60. Steph found the first Veteran far too easy and Elite a challenge, so Adept and Veteran now work like Elite but overlook some moves. `SIGHT` in `ai.js` sets how many.

## Known bugs
- With 6 players on a phone, the player strip does not scroll to whoever's turn it is.
- Start stays grey until colours are picked, with no hint why.
- The board may look soft on phone screens.

## Ideas agreed or suggested
- Music needs its own mute button, separate from the sound button. Music as MP3, rock, with the licence checked for each track.
- The size limits in `shapes.js` (`MOST_CELLS`) are a first guess: 70 cells for 2 players, 90 for 3, 110 for 4, 140 for 5 or 6. Adjust them after some real games.
- Random picks one of the eight shapes. It could make up new ones instead. Hexagons and triangles are a possible future.
- Online: Cloudflare was suggested for hosting and game rooms, with friends joining by link. Not decided.

## To discuss before step 6
- Steph wants strangers to be able to match up at some point, which probably needs usernames. Leave room for it, but don't build it yet.
