// Runs the AI in the background, so the page stays smooth while it thinks.
// game.js sends a game and gets back a move.

import { chooseMove } from './ai.js';

self.onmessage = event => self.postMessage(chooseMove(event.data));
