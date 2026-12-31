// The computer players. chooseMove() is the only way in. It never changes the
// game it is given, and it always returns a move, { x, y }.
//
// Novice, Adept and Veteran judge a cell by how it looks. Elite plays each move
// out and judges the board it leaves. Master also looks at the replies.

import { cloneGame, getMoves, getNeighbors, getNeighborCount, playTurn } from './rules.js';

const WIN = 1000000;
const MASTER_THINKING_TIME = 1000; // milliseconds
const MASTER_MAX_DEPTH = 6;        // turns ahead, counting its own

export function chooseMove(game, thinkingTime = MASTER_THINKING_TIME) {
    switch (game.players[game.currentPlayerIndex].level) {
        case 'Adept': return pickBest(getMoves(game), move => scoreAdept(game, move));
        case 'Veteran': return findWinningMove(game) || pickBest(getMoves(game), move => scoreVeteran(game, move));
        case 'Elite': return pickBest(getMoves(game), move => evaluate(tryMove(game, move), game.currentPlayerIndex));
        case 'Master': return findMasterMove(game, thinkingTime);
        default: return pickBest(getMoves(game), move => scoreNovice(game, move));
    }
}

// The highest-scoring move, chosen at random if several tie.
function pickBest(moves, score) {
    let best = [];
    let bestScore = -Infinity;
    for (const move of moves) {
        const s = score(move);
        if (s > bestScore) {
            best = [];
            bestScore = s;
        }
        if (s === bestScore) best.push(move);
    }
    return best[Math.floor(Math.random() * best.length)];
}

function tryMove(game, { x, y }) {
    const copy = cloneGame(game);
    playTurn(copy, x, y);
    return copy;
}

function findWinningMove(game) {
    return getMoves(game).find(move => tryMove(game, move).winner);
}

// --- Judging a cell by how it looks ---

// Likes corners, then edges. Never sets off an explosion if it can help it.
function scoreNovice({ grid }, { x, y }) {
    const size = getNeighborCount(x, y, grid);
    if (grid[y][x].owner === null) return { 2: 100, 3: 30, 4: 20 }[size];
    return { 2: 95, 3: 25 }[size - grid[y][x].atoms] ?? 1;
}

// As Novice, but sets off explosions and is wary of an opponent's full cells.
function scoreAdept(game, { x, y }) {
    const { grid } = game;
    const size = getNeighborCount(x, y, grid);
    if (grid[y][x].owner !== null) return { 1: 110, 2: 95, 3: 25 }[size - grid[y][x].atoms] ?? 1;
    return Math.max(1, { 2: 100, 3: 30, 4: 20 }[size] - 40 * countThreats(game, x, y));
}

// As Adept, but keener to explode, and avoids any cell an opponent can take.
function scoreVeteran(game, { x, y }) {
    const { grid } = game;
    const size = getNeighborCount(x, y, grid);
    if (grid[y][x].owner !== null) return { 1: 120, 2: 90, 3: 30 }[size - grid[y][x].atoms] ?? 1;
    return { 2: 100, 3: 40, 4: 20 }[size] * (countThreats(game, x, y) > 0 ? 0.1 : 1);
}

// How many neighbours belong to an opponent and are one atom from exploding?
function countThreats({ grid, currentPlayerIndex }, x, y) {
    return getNeighbors(x, y, grid).filter(n => {
        const { owner, atoms } = grid[n.y][n.x];
        return owner !== null && owner !== currentPlayerIndex && atoms === getNeighborCount(n.x, n.y, grid) - 1;
    }).length;
}

// --- Judging a whole board ---

// How good is this game for one player? Higher is better.
function evaluate(game, playerIndex) {
    if (game.winner) return game.winner.id === playerIndex ? WIN : -WIN;
    if (!game.players[playerIndex].isAlive) return -WIN;

    let score = 0;
    game.grid.forEach((row, y) => row.forEach((cell, x) => {
        if (cell === null || cell.owner === null) return;
        const isNearlyFull = cell.atoms === getNeighborCount(x, y, game.grid) - 1;
        const value = cell.atoms + 5 + (isNearlyFull ? 10 : 0);
        score += cell.owner === playerIndex ? value : -value;
    }));
    return score;
}

// --- Looking ahead ---

// Looks one turn ahead, then two, and so on until time runs out, and keeps the
// answer from the deepest look it finished.
function findMasterMove(game, thinkingTime) {
    const search = { me: game.currentPlayerIndex, deadline: Date.now() + thinkingTime };
    let options = listOptions(game, search.me);
    if (options[0].score === WIN) return options[0].move;

    for (let depth = 2; depth <= MASTER_MAX_DEPTH; depth++) {
        let best = -Infinity;
        for (const option of options) {
            const score = lookAhead(option.result, depth - 1, best, Infinity, search);
            if (score === null) return options[0].move; // out of time
            option.score = score;
            best = Math.max(best, score);
        }
        // Best first, so the next, deeper look can skip more of the bad ones.
        options.sort((a, b) => b.score - a.score);
    }
    return options[0].move;
}

// Alpha-beta search. It assumes every opponent plays to hurt this player most.
// Returns null if time ran out.
function lookAhead(game, depth, alpha, beta, search) {
    if (depth === 0 || game.winner || !game.players[search.me].isAlive) {
        // Sooner wins and later losses are better.
        const score = evaluate(game, search.me);
        return Math.abs(score) === WIN ? score + Math.sign(score) * depth : score;
    }
    if (Date.now() > search.deadline) return null;

    const isMyTurn = game.currentPlayerIndex === search.me;
    let best = isMyTurn ? -Infinity : Infinity;
    for (const { result } of listOptions(game, search.me)) {
        const score = lookAhead(result, depth - 1, alpha, beta, search);
        if (score === null) return null;
        if (isMyTurn) {
            best = Math.max(best, score);
            alpha = Math.max(alpha, best);
        } else {
            best = Math.min(best, score);
            beta = Math.min(beta, best);
        }
        if (alpha >= beta) break;
    }
    return best;
}

// Every move with the game it leads to, most promising first for whoever is moving.
function listOptions(game, me) {
    const direction = game.currentPlayerIndex === me ? -1 : 1;
    return getMoves(game)
        .map(move => ({ move, tieBreak: Math.random(), result: tryMove(game, move) }))
        .map(option => ({ ...option, score: evaluate(option.result, me) }))
        .sort((a, b) => direction * (a.score - b.score) || a.tieBreak - b.tieBreak);
}
