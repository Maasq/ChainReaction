// Draws the board, atoms and explosions on the canvas.

import { state } from './state.js';
import { getNeighbors, getNeighborCount } from './rules.js';

const CELL_COLOR = '#263449';
const CELL_EDGE = '#3d4f6b';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const SHORTEST_WAVE = 60; // milliseconds, however long the chain

export const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

function boardSize() {
    const { grid } = state.game;
    return { width: grid[0].length, height: grid.length };
}

export function resizeCanvas() {
    if (!state.game) return;
    const { width, height } = boardSize();
    const container = document.getElementById('canvas-container');
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    if (containerWidth <= 0 || containerHeight <= 0) return;

    const cellW = Math.floor(containerWidth / width);
    const cellH = Math.floor(containerHeight / height);
    state.cellSize = Math.min(cellW, cellH);

    // Sharp screens have more than one real pixel to each CSS pixel.
    const sharpness = window.devicePixelRatio || 1;
    canvas.width = Math.round(state.cellSize * width * sharpness);
    canvas.height = Math.round(state.cellSize * height * sharpness);
    canvas.style.width = `${state.cellSize * width}px`;
    canvas.style.height = `${state.cellSize * height}px`;
    ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0);

    drawGame();
}

export function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawAtoms();
}

// Each cell is a rounded tile, tinted with its owner's colour.
function drawGrid() {
    const { grid, players } = state.game;
    const size = state.cellSize;
    const gap = Math.max(1, size * 0.03);
    grid.forEach((row, y) => row.forEach((cell, x) => {
        if (cell === null) return;
        ctx.beginPath();
        ctx.roundRect(x * size + gap, y * size + gap, size - gap * 2, size - gap * 2, size * 0.12);
        ctx.fillStyle = CELL_COLOR;
        ctx.fill();
        if (cell.owner !== null) {
            ctx.globalAlpha = 0.2;
            ctx.fillStyle = players[cell.owner].color;
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = CELL_EDGE;
        ctx.lineWidth = 1;
        ctx.stroke();
    }));
}

function drawAtoms() {
    const { grid } = state.game;
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (state.explosion?.cells.some(c => c.x === x && c.y === y)) {
                continue;
            }
            const cell = grid[y][x];
            if (cell !== null && cell.owner !== null) {
                const player = state.game.players[cell.owner];
                const isNearlyFull = cell.atoms === getNeighborCount(x, y, grid) - 1;
                drawAtomInCell(x, y, cell.atoms, player, isNearlyFull);
            }
        }
    }
}

function getAtomPositions(x, y, atomCount) {
    const centerX = x * state.cellSize + state.cellSize / 2;
    const centerY = y * state.cellSize + state.cellSize / 2;
    const offset = state.cellSize * 0.18;
    const positions = [];
    switch (atomCount) {
        case 1: positions.push({ x: centerX, y: centerY }); break;
        case 2:
            positions.push({ x: centerX - offset, y: centerY });
            positions.push({ x: centerX + offset, y: centerY });
            break;
        case 3:
            positions.push({ x: centerX, y: centerY - offset });
            positions.push({ x: centerX - offset, y: centerY + offset * 0.7 });
            positions.push({ x: centerX + offset, y: centerY + offset * 0.7 });
            break;
        case 4:
            positions.push({ x: centerX - offset, y: centerY - offset });
            positions.push({ x: centerX + offset, y: centerY - offset });
            positions.push({ x: centerX + offset, y: centerY + offset });
            positions.push({ x: centerX - offset, y: centerY + offset });
            break;
        default:
            positions.push({ x: centerX - offset, y: centerY - offset });
            positions.push({ x: centerX + offset, y: centerY - offset });
            positions.push({ x: centerX, y: centerY });
            positions.push({ x: centerX - offset, y: centerY + offset });
            positions.push({ x: centerX + offset, y: centerY + offset });
            break;
    }
    return positions;
}

// Atoms in a cell that is one short of exploding tremble.
function drawAtomInCell(x, y, atomCount, player, isNearlyFull) {
    if (atomCount === 0) return;
    const { color } = player;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, state.cellSize * 0.04);
    const positions = getAtomPositions(x, y, atomCount);
    if (isNearlyFull && !reducedMotion.matches) {
        const time = performance.now() / 70;
        positions.forEach((pos, i) => {
            pos.x += Math.sin(time + i * 2 + x) * state.cellSize * 0.018;
            pos.y += Math.cos(time * 1.3 + i * 2 + y) * state.cellSize * 0.018;
        });
    }

    if(positions.length > 1) {
        for(let i = 0; i < positions.length; i++) {
            for(let j = i + 1; j < positions.length; j++) {
                 if(atomCount <= 3) drawLine(positions[i], positions[j]);
                 else if (atomCount === 4) {
                    if((i+j) !== 3) drawLine(positions[i], positions[j]);
                 }
            }
        }
         if(atomCount > 4) {
            drawLine(positions[0], positions[1]);
            drawLine(positions[1], positions[4]);
            drawLine(positions[4], positions[3]);
            drawLine(positions[3], positions[0]);
         }
    }

    const radius = state.cellSize * 0.15;
    positions.forEach(pos => drawSphere(pos.x, pos.y, radius, player.color, player.lightColor, player.darkColor));
}

function drawSphere(x, y, radius, color, lightColor, darkColor) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = state.cellSize * 0.04;
    ctx.shadowOffsetY = state.cellSize * 0.04;
    const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.4, radius * 0.05, x, y, radius);
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.7, color);
    grad.addColorStop(1, darkColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
}

function drawLine(pos1, pos2) {
    ctx.beginPath();
    ctx.moveTo(pos1.x, pos1.y);
    ctx.lineTo(pos2.x, pos2.y);
    ctx.stroke();
}

// How long a wave should take, in milliseconds. Waves get quicker as a chain grows.
export function waveLength(wave, { wave: first, speedup }) {
    return Math.max(SHORTEST_WAVE, first * (1 - speedup / 100) ** wave);
}

// Draws the wave of explosions in progress. Returns true once it has finished.
export function drawExplosion() {
    const { cells, startTime, length } = state.explosion;
    const progress = Math.min((performance.now() - startTime) / length, 1);
    cells.forEach(cell => drawExplodingCell(cell, progress));
    return progress >= 1;
}

// The atoms pull together for a moment, then one flies to each neighbour.
function drawExplodingCell({ x, y }, progress) {
    const PULL = 0.25; // the share of the time spent pulling together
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
    getNeighbors(x, y, grid).forEach(n =>
        ball(centre.x + (n.x - x) * size * distance, centre.y + (n.y - y) * size * distance, 0.15));
}

export function getCellFromCoordinates(event) {
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    if (event.changedTouches && event.changedTouches.length > 0) {
        clientX = event.changedTouches[0].clientX;
        clientY = event.changedTouches[0].clientY;
    } else if (event.touches && event.touches.length > 0) {
        clientX = event.touches[0].clientX;
        clientY = event.touches[0].clientY;
    } else {
        clientX = event.clientX;
        clientY = event.clientY;
    }

    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const gridX = Math.floor(x / state.cellSize);
    const gridY = Math.floor(y / state.cellSize);
    return { gridX, gridY };
}
