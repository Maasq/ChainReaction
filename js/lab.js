// The test page: try out sounds, speeds and explosion styles before they go
// into the game. The chains use the real rules.

import { state, PLAYER_COLORS } from './state.js';
import { createGrid, createGame, cloneGame, placeAtom, findExploding, explodeWave, getNeighbors } from './rules.js';
import { canvas, resizeCanvas, drawGame, drawExplosion, drawSphere, getAtomPositions } from './render.js';
import { SOUNDS, playSound } from './sounds.js';

const SHORTEST_WAVE = 60; // milliseconds, however long the chain
const STYLES = ['Current', 'Flying atoms', 'Flying atoms with flash'];
const SOUND_TITLES = { place: 'Placing an atom', explosion: 'Explosion', knockout: 'Player knocked out', win: 'Winning' };
const DEFAULTS = {
    style: 'Flying atoms', wave: 250, speedup: 6, volume: 70, rising: true,
    place: 'Soft pop', explosion: 'Deep boom', knockout: 'Power down', win: 'Power chords'
};

const $ = id => document.getElementById(id);
const ctx = canvas.getContext('2d');
let choices = { ...DEFAULTS, ...JSON.parse(localStorage.getItem('chain-reaction-lab') || '{}') };
let audio = null;

// --- Sound ---

function play(kind, pitch = 1) {
    audio ??= new AudioContext();
    audio.resume();
    playSound(audio, SOUNDS[kind][choices[kind]], { volume: choices.volume / 100, pitch });
}

// --- Chains to watch ---

// How full the board starts, and how many waves the chain should run for.
const CHAINS = {
    small: { size: 7, fill: 0.2, waves: [2, 4] },
    medium: { size: 7, fill: 0.5, waves: [7, 12] },
    huge: { size: 10, fill: 0.6, waves: [20, 40] }
};

// Keeps making boards until one gives a chain of about the right length.
function setUpBoard(name) {
    const { waves: [fewest, most] } = CHAINS[name];
    let game;
    for (let tries = 0; tries < 300; tries++) {
        game = makeBoard(CHAINS[name]);
        const waves = countWaves(game);
        if (waves >= fewest && waves <= most) break;
    }
    return game;
}

// A board where the first player is about to set off a chain from the middle.
function makeBoard({ size, fill }) {
    const colors = [PLAYER_COLORS[1], PLAYER_COLORS[2]];
    const game = createGame(createGrid(size, size), colors.map(c => ({ color: c.main, lightColor: c.light, darkColor: c.dark })));
    const middle = middleOf(game);
    game.turnCount = 2;
    game.grid.forEach((row, y) => row.forEach((cell, x) => {
        const isMiddle = x === middle && y === middle;
        cell.atoms = isMiddle || Math.random() < fill ? getNeighbors(x, y, game.grid).length - 1 : 1;
        cell.owner = isMiddle || Math.random() < 0.3 ? 0 : 1;
    }));
    return game;
}

function middleOf(game) {
    return Math.floor(game.grid.length / 2);
}

function countWaves(game) {
    const copy = cloneGame(game);
    placeAtom(copy, middleOf(copy), middleOf(copy));
    let waves = 0;
    let cells;
    while (!copy.winner && (cells = findExploding(copy.grid)).length > 0) {
        explodeWave(copy, cells);
        waves++;
    }
    return waves;
}

function waveLength(wave) {
    return Math.max(SHORTEST_WAVE, choices.wave * (1 - choices.speedup / 100) ** wave);
}

async function runChain(size) {
    const game = setUpBoard(size);
    state.game = game; // stops any chain still running
    state.explosion = null;
    resizeCanvas();
    await animate(game, 400, () => {});

    placeAtom(game, middleOf(game), middleOf(game));
    play('place');
    await animate(game, 200, () => {});

    const start = performance.now();
    let wave = 0;
    let cells;
    while (state.game === game && !game.winner && (cells = findExploding(game.grid)).length > 0) {
        const length = waveLength(wave);
        play('explosion', choices.rising ? 2 ** (Math.min(wave, 18) / 12) : 1);
        state.explosion = { cells, startTime: performance.now() };
        state.animationSpeedMultiplier = length / 370;
        await animate(game, length, progress => drawWave(cells, progress));
        if (state.game !== game) return;
        state.explosion = null;
        explodeWave(game, cells);
        wave++;
    }
    if (state.game !== game) return;
    drawGame();
    if (game.winner) play('win');
    const seconds = ((performance.now() - start) / 1000).toFixed(1);
    $('chain-info').textContent = `${wave} ${wave === 1 ? 'wave' : 'waves'} in ${seconds} seconds.`;
}

// Draws every frame until the time is up, or until another chain starts.
function animate(game, length, draw) {
    const start = performance.now();
    return new Promise(resolve => {
        requestAnimationFrame(function frame() {
            if (state.game !== game) return resolve();
            const progress = Math.min((performance.now() - start) / length, 1);
            drawGame();
            draw(progress);
            if (progress < 1) requestAnimationFrame(frame);
            else resolve();
        });
    });
}

function drawWave(cells, progress) {
    if (choices.style === 'Current') drawExplosion();
    else cells.forEach(cell => drawFlyingAtoms(cell, progress, choices.style === STYLES[2]));
}

// The atoms pull together for a moment, then one flies to each neighbour.
function drawFlyingAtoms({ x, y }, progress, withFlash) {
    const PULL = 0.25;
    const size = state.cellSize;
    const { grid, players } = state.game;
    const { color, lightColor, darkColor } = players[grid[y][x].owner];
    const centre = { x: (x + 0.5) * size, y: (y + 0.5) * size };
    const ball = (px, py, radius) => drawSphere(px, py, radius * size, color, lightColor, darkColor);

    if (progress < PULL) {
        const pull = progress / PULL;
        getAtomPositions(x, y, grid[y][x].atoms).forEach(p =>
            ball(p.x + (centre.x - p.x) * pull, p.y + (centre.y - p.y) * pull, 0.15 + 0.03 * pull));
        return;
    }

    const flight = (progress - PULL) / (1 - PULL);
    const distance = 1 - (1 - flight) ** 2; // fast at first, then slowing
    if (withFlash) {
        ctx.globalAlpha = (1 - flight) * 0.8;
        ctx.fillStyle = lightColor;
        ctx.beginPath();
        ctx.arc(centre.x, centre.y, size * (0.2 + 0.5 * distance), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    getNeighbors(x, y, grid).forEach(n =>
        ball(centre.x + (n.x - x) * size * distance, centre.y + (n.y - y) * size * distance, 0.15));
}

// --- Choices ---

function choose(change) {
    choices = { ...choices, ...change };
    localStorage.setItem('chain-reaction-lab', JSON.stringify(choices));
    showChoices();
}

function addButtons(container, kind, names, onPick = () => {}) {
    names.forEach(name => {
        const button = document.createElement('button');
        button.textContent = name;
        button.dataset.kind = kind;
        button.addEventListener('click', () => {
            choose({ [kind]: name });
            onPick();
        });
        container.append(button);
    });
}

function showChoices() {
    document.querySelectorAll('[data-kind]').forEach(button => {
        const isPicked = choices[button.dataset.kind] === button.textContent;
        button.classList.toggle('selected', isPicked);
        button.setAttribute('aria-pressed', isPicked);
    });
    ['wave', 'speedup', 'volume'].forEach(id => { $(id).value = choices[id]; });
    $('rising').checked = choices.rising;
    $('wave-value').textContent = `${choices.wave} ms`;
    $('speedup-value').textContent = `${choices.speedup}% a wave`;
    $('volume-value').textContent = `${choices.volume}%`;
    $('summary').value = [
        `Explosion style: ${choices.style}`,
        `Wave time: ${choices.wave} ms, speeding up ${choices.speedup}% a wave`,
        `Volume: ${choices.volume}%, rising pitch: ${choices.rising ? 'yes' : 'no'}`,
        ...Object.keys(SOUNDS).map(kind => `${SOUND_TITLES[kind]}: ${choices[kind]}`)
    ].join('\n');
}

addButtons($('styles'), 'style', STYLES, () => runChain('medium'));
Object.keys(SOUNDS).forEach(kind => {
    const title = document.createElement('h3');
    const buttons = document.createElement('div');
    title.textContent = SOUND_TITLES[kind];
    buttons.className = 'buttons';
    addButtons(buttons, kind, Object.keys(SOUNDS[kind]), () => play(kind));
    $('sounds').append(title, buttons);
});
['wave', 'speedup', 'volume'].forEach(id =>
    $(id).addEventListener('input', () => choose({ [id]: Number($(id).value) })));
$('rising').addEventListener('change', () => choose({ rising: $('rising').checked }));
document.querySelectorAll('[data-chain]').forEach(button =>
    button.addEventListener('click', () => runChain(button.dataset.chain)));
$('reset').addEventListener('click', () => choose(DEFAULTS));
$('copy').addEventListener('click', async () => {
    $('summary').select();
    await navigator.clipboard.writeText($('summary').value);
    $('copy').textContent = 'Copied';
    setTimeout(() => { $('copy').textContent = 'Copy my choices'; }, 1500);
});
window.addEventListener('resize', resizeCanvas);

showChoices();
state.game = setUpBoard('medium');
resizeCanvas();
