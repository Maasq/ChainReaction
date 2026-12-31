// Runs the game in the browser: clicks, AI turns, and the timing of explosions.
// The rules themselves are in rules.js. index.html loads this file.

import { state, EFFECTS } from './state.js';
import { createGrid, createGame, canPlay, placeAtom, findExploding, explodeWave, endTurn } from './rules.js';
import { makeShape, pickShape } from './shapes.js';
import { chooseMove } from './ai.js';
import { play, startAudio } from './audio.js';
import { canvas, resizeCanvas, drawGame, drawExplosion, waveLength, getCellFromCoordinates } from './render.js';
import {
    startGameButton, restartButton, playAgainButton, changeSetupButton, readSetup, updateUI, showNotice,
    showSetupScreen, showGameScreen, showWinnerOverlay
} from './ui.js';

const AI_PAUSE = 750; // milliseconds, so you can follow what the AI does

let lastInputTime = 0;
let aiWorker = null;
let speed = 1; // 2 is twice as fast
let waveCount = 0; // waves so far in this turn's chain

// Dropping state.game is what stops a game. Anything still waiting on a timer
// or an animation checks that its own game is still the current one.
function openSetup() {
    aiWorker?.terminate();
    aiWorker = null;
    state.game = null;
    state.explosion = null;
    showSetupScreen();
}

function startGame() {
    const setup = readSetup();
    startAudio();
    speed = setup.speed;

    const grid = createGrid(makeShape(pickShape(setup.shape), setup.gridWidth, setup.gridHeight), setup.withHoles);
    const game = createGame(grid, setup.players, Math.floor(Math.random() * setup.players.length));
    state.game = game;
    state.explosion = null;

    showGameScreen();
    startTurn(game);
    resizeCanvas();
    requestAnimationFrame(() => runFrame(game));
}

function runFrame(game) {
    if (state.game !== game) return;
    drawGame();
    if (state.explosion && drawExplosion()) finishWave(game);
    if (!game.winner) requestAnimationFrame(() => runFrame(game));
}

// --- A turn ---

function startTurn(game) {
    const isAI = game.players[game.currentPlayerIndex].type === 'AI';
    state.acceptingClicks = !isAI;
    updateUI();
    if (isAI) playAITurn(game);
}

async function playAITurn(game) {
    const pause = new Promise(resolve => setTimeout(resolve, AI_PAUSE));
    const [move] = await Promise.all([askAI(game), pause]);
    if (state.game === game) playMove(game, move.x, move.y);
}

function askAI(game) {
    aiWorker ??= new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
    return new Promise(resolve => {
        aiWorker.onmessage = event => resolve(event.data);
        // If the background worker fails, think here instead. The screen may stick.
        aiWorker.onerror = () => resolve(chooseMove(game));
        aiWorker.postMessage(game);
    });
}

function handlePlayerClick(event) {
    event.preventDefault();
    const now = Date.now();
    if (now - lastInputTime < 300) return; // one tap can arrive as two events
    lastInputTime = now;

    const { game } = state;
    if (!game || !state.acceptingClicks) return;

    const { gridX, gridY } = getCellFromCoordinates(event);
    if (canPlay(game.grid, gridX, gridY, game.currentPlayerIndex)) {
        playMove(game, gridX, gridY);
    } else if (game.grid[gridY]?.[gridX]) {
        updateUI("You can't play in an opponent's cell!");
    }
}

function playMove(game, x, y) {
    state.acceptingClicks = false;
    placeAtom(game, x, y);
    play('place');
    waveCount = 0;
    continueTurn(game);
}

// Starts the next wave of explosions, or ends the turn if nothing is full.
function continueTurn(game) {
    const cells = findExploding(game.grid);
    if (cells.length > 0) {
        play('explosion');
        state.explosion = { cells, startTime: performance.now(), length: waveLength(waveCount++, EFFECTS) / speed };
        return; // runFrame calls finishWave when the animation is over
    }

    const knockedOut = endTurn(game);
    if (knockedOut.length > 0) {
        play('knockout');
        showNotice(`${knockedOut.map(p => p.name).join(' and ')} knocked out!`);
    }
    startTurn(game);
}

function finishWave(game) {
    explodeWave(game, state.explosion.cells);
    state.explosion = null;
    if (game.winner) {
        play('win');
        showWinnerOverlay(game.winner);
        updateUI(`Congratulations ${game.winner.name} Player!`);
        drawGame();
    } else {
        continueTurn(game);
    }
}

canvas.addEventListener('click', handlePlayerClick);
canvas.addEventListener('touchstart', handlePlayerClick, { passive: false });
startGameButton.addEventListener('click', startGame);
playAgainButton.addEventListener('click', startGame);
restartButton.addEventListener('click', openSetup);
changeSetupButton.addEventListener('click', openSetup);
window.addEventListener('resize', resizeCanvas);

openSetup();
