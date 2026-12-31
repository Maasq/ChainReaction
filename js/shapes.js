// Board shapes. Each one stretches to fit any width and height, so there is no
// need to draw a map for every size.

import { getNeighborCount, isPlayableBoard } from './rules.js';

// Is this spot part of the board? Across and down both run from -1 to 1, with
// 0 in the middle.
const SHAPES = {
    'Rectangle': () => true,
    'Plus': (across, down) => Math.abs(across) < 0.42 || Math.abs(down) < 0.42,
    'Ring': (across, down) => Math.abs(across) > 0.35 || Math.abs(down) > 0.35,
    'Hourglass': (across, down) => Math.abs(across) < Math.max(0.42, Math.abs(down) + 0.17),
    'Diamond': (across, down) => Math.abs(across) + Math.abs(down) < 1.12,
    'H': (across, down) => Math.abs(across) > 0.35 || Math.abs(down) < 0.35,
    'Eight': (across, down) => Math.abs(across) > 0.35 || Math.abs(Math.abs(down) - 0.5) > 0.2,
    'Slope': (across, down) => Math.abs(across - down) < 0.85
};

export const RANDOM = 'Random';
export const SHAPE_NAMES = Object.keys(SHAPES);

// How many cells work well, by number of players. A first guess, to playtest.
const MOST_CELLS = { 2: 70, 3: 90, 4: 110, 5: 140, 6: 140 };
const FEWEST_CELLS_EACH = 5;

export function pickShape(name) {
    return name === RANDOM ? SHAPE_NAMES[Math.floor(Math.random() * SHAPE_NAMES.length)] : name;
}

// Rows of true (part of the board) and false (not).
export function makeShape(name, width, height) {
    const isInside = SHAPES[name];
    let grid = Array.from({ length: height }, (_, y) =>
        Array.from({ length: width }, (_, x) =>
            isInside((2 * x + 1) / width - 1, (2 * y + 1) / height - 1) ? {} : null));

    // Take off any cell with fewer than two neighbours, until none are left.
    let hasDeadEnds = true;
    while (hasDeadEnds) {
        const trimmed = grid.map((row, y) => row.map((cell, x) => cell && getNeighborCount(x, y, grid) >= 2 ? cell : null));
        hasDeadEnds = trimmed.flat().filter(Boolean).length < grid.flat().filter(Boolean).length;
        grid = trimmed;
    }
    if (!isPlayableBoard(grid)) throw new Error(`${name} does not work at ${width} by ${height}`);

    // Cut off rows and columns that are now empty.
    const columns = grid[0].map((_, x) => grid.some(row => row[x]));
    return grid.filter(row => row.some(Boolean))
        .map(row => row.filter((_, x) => columns[x]).map(Boolean));
}

export function countCells(name, width, height) {
    const count = shape => makeShape(shape, width, height).flat().filter(Boolean).length;
    if (name !== RANDOM) return count(name);
    return Math.round(SHAPE_NAMES.reduce((sum, shape) => sum + count(shape), 0) / SHAPE_NAMES.length);
}

// Advice only. Nothing stops anyone playing on any board.
export function adviseOnSize(cells, playerCount, isAverage = false) {
    const size = `${isAverage ? 'About ' : ''}${cells} cells`;
    if (playerCount < 2) return { text: size, isWarning: false };
    if (cells > MOST_CELLS[playerCount]) {
        return { text: `${size} is a lot for ${playerCount} players, so it may be slow to get going. Up to ${MOST_CELLS[playerCount]} works best.`, isWarning: true };
    }
    if (cells < playerCount * FEWEST_CELLS_EACH) {
        return { text: `${size} is a squeeze for ${playerCount} players. It could be over quickly.`, isWarning: true };
    }
    return { text: `${size}: a good size for ${playerCount} players.`, isWarning: false };
}
