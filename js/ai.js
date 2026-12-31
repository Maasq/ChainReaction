// The computer players. chooseMove() is the only way in. It never changes the
// game it is given, and it always returns a move, { x, y }.
//
// Novice judges a cell by how it looks. Adept, Veteran and Elite play moves out
// and judge the board each one leaves, but Adept and Veteran overlook some of
// them. Master also looks at the replies.

import { cloneGame, getMoves, getNeighborCount, playTurn } from './rules.js';

const WIN = 1000000;
// The share of its moves each level notices. Raise a number to make it tougher.
const SIGHT = { Adept: 0.15, Veteran: 0.5, Elite: 1 };

const MASTER_THINKING_TIME = 1000; // milliseconds
const MASTER_MAX_DEPTH = 6;        // turns ahead, counting its own

export function chooseMove(game, thinkingTime = MASTER_THINKING_TIME) {
    const { level } = game.players[game.currentPlayerIndex];
    if (level === 'Master') return findMasterMove(game, thinkingTime);
    if (level in SIGHT) return findWinningMove(game) || findBestSeenMove(game, SIGHT[level]);
    return pickBest(getMoves(game), move => scoreNovice(game, move));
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

function findBestSeenMove(game, sight) {
    const moves = getMoves(game);
    const seen = moves.filter(() => Math.random() < sight);
    return pickBest(seen.length > 0 ? seen : moves, move => evaluate(tryMove(game, move), game.currentPlayerIndex));
}

// Likes corners, then edges. Never sets off an explosion if it can help it.
function scoreNovice({ grid }, { x, y }) {
    const size = getNeighborCount(x, y, grid);
    if (grid[y][x].owner === null) return { 2: 100, 3: 30, 4: 20 }[size];
    return { 2: 95, 3: 25 }[size - grid[y][x].atoms] ?? 1;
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
