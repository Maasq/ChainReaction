// Draws the board, atoms and explosions on the canvas.

import { state } from './state.js';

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

    canvas.width = state.cellSize * width;
    canvas.height = state.cellSize * height;

    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;

    drawGame();
}

export function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    drawAtoms();
}

function drawGrid() {
    const midGrey = '#9CA3AF';
    const lightGrey = '#D1D5DB';
    const darkGrey = '#374151';
    const borderWidth = 2;

    const { grid } = state.game;
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
            if (grid[y][x] === null) continue;

            const cellX = x * state.cellSize;
            const cellY = y * state.cellSize;

            ctx.fillStyle = midGrey;
            ctx.fillRect(cellX, cellY, state.cellSize, state.cellSize);

            ctx.strokeStyle = darkGrey;
            ctx.lineWidth = borderWidth;
            ctx.beginPath();
            ctx.moveTo(cellX + borderWidth/2, cellY + borderWidth/2);
            ctx.lineTo(cellX + borderWidth/2, cellY + state.cellSize - borderWidth/2);
            ctx.lineTo(cellX + state.cellSize - borderWidth/2, cellY + state.cellSize - borderWidth/2);
            ctx.stroke();

            ctx.strokeStyle = lightGrey;
            ctx.lineWidth = borderWidth;
            ctx.beginPath();
            ctx.moveTo(cellX + borderWidth/2, cellY + borderWidth/2);
            ctx.lineTo(cellX + state.cellSize - borderWidth/2, cellY + borderWidth/2);
            ctx.lineTo(cellX + state.cellSize - borderWidth/2, cellY + state.cellSize - borderWidth/2);
            ctx.stroke();
        }
    }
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
                drawAtomInCell(x, y, cell.atoms, player);
            }
        }
    }
}

export function getAtomPositions(x, y, atomCount) {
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

function drawAtomInCell(x, y, atomCount, player) {
    if (atomCount === 0) return;
    const { color } = player;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, state.cellSize * 0.04);
    const positions = getAtomPositions(x, y, atomCount);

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

export function drawSphere(x, y, radius, color, lightColor, darkColor) {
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

// Draws the wave of explosions in progress. Returns true once it has finished.
export function drawExplosion() {
    const { cells, startTime } = state.explosion;
    const totalDuration = 370 * state.animationSpeedMultiplier;
    const progress = Math.min((performance.now() - startTime) / totalDuration, 1);
    cells.forEach(({ x, y }) => drawExplodingCell(x, y, progress));
    return progress >= 1;
}

// The atoms pull together, grow into one ball, then flash.
function drawExplodingCell(x, y, progress) {
    const cell = state.game.grid[y][x];
    const { color, lightColor, darkColor } = state.game.players[cell.owner];
    const centerX = x * state.cellSize + state.cellSize / 2;
    const centerY = y * state.cellSize + state.cellSize / 2;
    const baseRadius = state.cellSize * 0.15;
    const maxRadius = state.cellSize * 0.3;
    const p1End = 170 / 370;
    const p2End = 270 / 370;

    if (progress < p1End) {
        const converge = progress / p1End;
        getAtomPositions(x, y, cell.atoms).forEach(pos => {
            drawSphere(pos.x + (centerX - pos.x) * converge, pos.y + (centerY - pos.y) * converge,
                baseRadius, color, lightColor, darkColor);
        });
    } else if (progress < p2End) {
        const grow = (progress - p1End) / (p2End - p1End);
        drawSphere(centerX, centerY, baseRadius + (maxRadius - baseRadius) * grow, color, lightColor, darkColor);
    } else {
        const isFlashOn = Math.floor((progress - p2End) / (1 - p2End) * 8) % 2 === 0;
        drawSphere(centerX, centerY, maxRadius,
            isFlashOn ? lightColor : color, isFlashOn ? '#FFFFFF' : lightColor, darkColor);
    }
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
