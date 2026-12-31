// Run from the project folder with: deno test

import assert from 'node:assert/strict';
import { createGrid, createGame, canPlay, playTurn } from '../js/rules.js';
import { makeShape, SHAPE_NAMES } from '../js/shapes.js';
import { chooseMove } from '../js/ai.js';

const LEVELS = ['Novice', 'Adept', 'Veteran', 'Elite', 'Master'];
const QUICK = 50; // milliseconds for Master to think, to keep the tests short

// Player 0 wins by playing the top left corner. The chain never settles by
// itself: the old AI scored it as the worst move on the board.
function oneMoveFromWinning(level) {
    const game = createGame(createGrid(makeShape('Rectangle', 5, 6)), [{ level }, { level }]);
    game.grid.flat().forEach((cell, i) => {
        if (i < 28) Object.assign(cell, { owner: 0, atoms: 2 });
    });
    game.grid[0][0].atoms = 1;
    game.grid[0][4].atoms = 1;
    game.grid[5][4] = { owner: 1, atoms: 1 };
    game.turnCount = 60;
    return game;
}

for (const level of ['Adept', 'Veteran', 'Elite', 'Master']) {
    Deno.test(`${level} always takes a winning move`, () => {
        for (let i = 0; i < 20; i++) {
            const game = oneMoveFromWinning(level);
            const { x, y } = chooseMove(game, QUICK);
            playTurn(game, x, y);
            assert.equal(game.winner?.id, 0, `played ${x},${y}`);
        }
    });
}

for (const level of LEVELS) {
    Deno.test(`${level} plays only legal moves, without touching the game`, () => {
        for (let i = 0; i < 4; i++) {
            const game = createGame(createGrid(makeShape(SHAPE_NAMES[i * 2], 6, 7), true), Array(2 + i).fill({ level }));
            while (!game.winner) {
                const before = JSON.stringify(game);
                const { x, y } = chooseMove(game, 5);
                assert.equal(JSON.stringify(game), before);
                assert.ok(canPlay(game.grid, x, y, game.currentPlayerIndex));
                playTurn(game, x, y);
            }
        }
    });
}

// Elite only beats Veteran about 73% of the time, so it takes a lot of games to be
// sure. Master is slow, but wins nearly every game, so a few will do.
for (const [stronger, weaker, games] of [
    ['Adept', 'Novice', 200], ['Veteran', 'Adept', 200], ['Elite', 'Veteran', 200], ['Master', 'Elite', 10]
]) {
    Deno.test(`${stronger} beats ${weaker} most of the time`, () => {
        let wins = 0;
        for (let i = 0; i < games; i++) {
            const levels = i % 2 ? [stronger, weaker] : [weaker, stronger];
            const game = createGame(createGrid(makeShape('Rectangle', 5, 6)), levels.map(level => ({ level })));
            while (!game.winner) {
                const { x, y } = chooseMove(game, QUICK);
                playTurn(game, x, y);
            }
            if (game.winner.level === stronger) wins++;
        }
        assert.ok(wins >= games * 0.6, `won ${wins} of ${games}`);
    });
}
