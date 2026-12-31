// Run from the project folder with: deno test

import assert from 'node:assert/strict';
import {
    createGrid, isPlayableBoard, getNeighborCount, createGame, canPlay,
    findExploding, explodeWave, placeAtom, playTurn
} from '../js/rules.js';
import { makeShape, SHAPE_NAMES } from '../js/shapes.js';

// Builds a board from text. "." is empty, "#" is a hole, "a2" is two atoms of
// player 0, "b1" is one atom of player 1, and so on.
function board(...rows) {
    return rows.map(row => row.trim().split(/\s+/).map(text => {
        if (text === '#') return null;
        if (text === '.') return { owner: null, atoms: 0 };
        return { owner: text.charCodeAt(0) - 97, atoms: Number(text.slice(1)) };
    }));
}

function show(grid) {
    return grid.map(row => row.map(cell => {
        if (cell === null) return '#';
        return cell.owner === null ? '.' : String.fromCharCode(97 + cell.owner) + cell.atoms;
    }).join(' '));
}

// A game that is already under way, so knock-outs and wins count.
function gameOn(grid, playerCount = 2, current = 0) {
    const game = createGame(grid, Array(playerCount).fill({}), current);
    game.turnCount = playerCount;
    return game;
}

function randomNumbers(seed) {
    return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

Deno.test('a cell holds one atom fewer than its number of neighbours', () => {
    const grid = createGrid(makeShape('Rectangle', 3, 3));
    assert.deepEqual([getNeighborCount(0, 0, grid), getNeighborCount(1, 0, grid), getNeighborCount(1, 1, grid)], [2, 3, 4]);
    grid[0][0] = { owner: 0, atoms: 1 };
    assert.deepEqual(findExploding(grid), []);
    grid[0][0].atoms = 2;
    assert.deepEqual(findExploding(grid), [{ x: 0, y: 0 }]);
});

Deno.test('you can play in an empty cell or your own, but nowhere else', () => {
    const grid = board('a1 b1 .', '. # .', '. . .');
    assert.equal(canPlay(grid, 0, 0, 0), true);
    assert.equal(canPlay(grid, 2, 0, 0), true);
    assert.equal(canPlay(grid, 1, 0, 0), false, "opponent's cell");
    assert.equal(canPlay(grid, 1, 1, 0), false, 'hole');
    assert.equal(canPlay(grid, -1, 0, 0), false, 'off the board');
    assert.equal(canPlay(grid, 0, 3, 0), false, 'off the board');
});

Deno.test('an explosion empties the cell and takes over its neighbours', () => {
    const game = gameOn(board('a1 b1 .', '. . .', '. . b1'));
    playTurn(game, 0, 0);
    assert.deepEqual(show(game.grid), ['. a2 .', 'a1 . .', '. . b1']);
});

Deno.test('cells that are full together explode together (this froze the old game)', () => {
    const game = gameOn(board('a1 a2 a1', '. . .', '. . b1'));
    placeAtom(game, 1, 0);
    explodeWave(game, findExploding(game.grid));
    const second = findExploding(game.grid);
    assert.deepEqual(second, [{ x: 0, y: 0 }, { x: 2, y: 0 }]);
    explodeWave(game, second);
    assert.deepEqual(show(game.grid), ['. a2 .', 'a1 a1 a1', '. . b1']);
});

Deno.test('a chain stops as soon as it wins', () => {
    const game = gameOn(board('a1 b1', 'a1 a1'));
    playTurn(game, 0, 0);
    assert.equal(game.winner, game.players[0]);
    assert.equal(game.players[1].isAlive, false);
    assert.equal(game.players[1].cellCount, 0);
});

Deno.test('nobody can win before everyone has had a turn', () => {
    const game = createGame(createGrid(makeShape('Rectangle', 5, 6)), [{}, {}]);
    playTurn(game, 0, 0);
    assert.equal(game.winner, null);
    assert.equal(game.players[1].isAlive, true);
});

Deno.test('a player with no cells left is knocked out and skipped', () => {
    const game = gameOn(board('a1 b1 .', '. . .', '. . c1'), 3);
    const knockedOut = playTurn(game, 0, 0);
    assert.deepEqual(knockedOut.map(p => p.id), [1]);
    assert.equal(game.currentPlayerIndex, 2);
});

Deno.test('the round goes up once per lap, even after the first player is out', () => {
    const game = createGame(createGrid(makeShape('Rectangle', 5, 6)), [{}, {}, {}], 1);
    const seen = [];
    for (const [x, y] of [[0, 0], [2, 2], [4, 4], [0, 2]]) {
        seen.push([game.currentPlayerIndex, game.round]);
        playTurn(game, x, y);
    }
    assert.deepEqual(seen, [[1, 1], [2, 1], [0, 1], [1, 2]]);

    const later = gameOn(board('a1 b1 .', '. . .', '. . c1'), 3, 0);
    later.firstPlayerIndex = 1;
    playTurn(later, 0, 0); // knocks out player 1, who went first
    assert.equal(later.currentPlayerIndex, 2);
    assert.equal(later.round, 2);
});

Deno.test('boards that are cut in two or have dead ends are not playable', () => {
    assert.equal(isPlayableBoard(board('. . .', '. # .', '. . .')), true);
    assert.equal(isPlayableBoard(board('. . # . .', '. . # . .')), false, 'cut in two');
    assert.equal(isPlayableBoard(board('. . .', '. . #')), false, 'dead end');
});

Deno.test('boards with holes are always playable', () => {
    let holes = 0;
    for (let seed = 1; seed <= 300; seed++) {
        const random = randomNumbers(seed);
        const shape = makeShape(SHAPE_NAMES[seed % SHAPE_NAMES.length], 5 + seed % 6, 6 + seed % 10);
        const grid = createGrid(shape, true, random);
        assert.ok(isPlayableBoard(grid), show(grid).join('\n'));
        holes += shape.flat().filter(Boolean).length - grid.flat().filter(Boolean).length;
    }
    assert.ok(holes > 300, `only ${holes} holes in 300 boards`);
});

Deno.test('random games always end with one winner, and no atom is ever lost', () => {
    for (let seed = 1; seed <= 200; seed++) {
        const random = randomNumbers(seed);
        const shape = makeShape(SHAPE_NAMES[seed % SHAPE_NAMES.length], 5 + seed % 3, 6 + seed % 3);
        const grid = createGrid(shape, seed % 3 === 0, random);
        const game = createGame(grid, Array(2 + seed % 5).fill({}));
        let turns = 0;
        while (!game.winner) {
            assert.ok(++turns < 2000, 'the game never ended');
            const moves = [];
            grid.forEach((row, y) => row.forEach((_, x) => {
                if (canPlay(grid, x, y, game.currentPlayerIndex)) moves.push([x, y]);
            }));
            assert.ok(moves.length > 0, 'a living player had no move');
            playTurn(game, ...moves[Math.floor(random() * moves.length)]);
            assert.equal(grid.flat().reduce((sum, cell) => sum + (cell?.atoms ?? 0), 0), turns);
        }
        assert.equal(game.players.filter(p => p.isAlive).length, 1);
    }
});
