// Runs the game in the browser: clicks, AI turns, and the timing of explosions.
// The rules themselves are in rules.js. index.html loads this file.

import { state } from './state.js';
import { createGrid, createGame, canPlay, placeAtom, findExploding, explodeWave, endTurn, getNeighborCount } from './rules.js';
import { chooseMove } from './ai.js';
import { soundManager } from './audio.js';
import { canvas, resizeCanvas, drawGame, drawExplosion, getCellFromCoordinates } from './render.js';
import {
    startGameButton, restartButton, readSetup, updateUI, showNotice,
    showSetupScreen, showGameScreen, showWinnerOverlay
} from './ui.js';

const AI_PAUSE = 750; // milliseconds, so you can follow what the AI does

let lastInputTime = 0;
let aiWorker = null;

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
    soundManager.init();
    soundManager.setMuted(!setup.soundOn);
    state.animationSpeedMultiplier = setup.animationSpeedMultiplier;

    const grid = createGrid(setup.gridWidth, setup.gridHeight, setup.withHoles);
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
    const isHuman = game.players[game.currentPlayerIndex].type === 'HUMAN';
    placeAtom(game, x, y);
    soundManager.playPop(isHuman, game.grid[y][x].atoms, getNeighborCount(x, y, game.grid));
    continueTurn(game);
}

// Starts the next wave of explosions, or ends the turn if nothing is full.
function continueTurn(game) {
    const cells = findExploding(game.grid);
    if (cells.length > 0) {
        soundManager.playExplosion();
        state.explosion = { cells, startTime: performance.now() };
        return; // runFrame calls finishWave when the animation is over
    }

    const knockedOut = endTurn(game);
    if (knockedOut.length > 0) {
        soundManager.playElimination(knockedOut.some(p => p.type === 'HUMAN'));
        showNotice(`${knockedOut.map(p => p.name).join(' and ')} knocked out!`);
    }
    startTurn(game);
}

function finishWave(game) {
    explodeWave(game, state.explosion.cells);
    state.explosion = null;
    if (game.winner) {
        soundManager.playWin();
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
restartButton.addEventListener('click', openSetup);
window.addEventListener('resize', resizeCanvas);

openSetup();
