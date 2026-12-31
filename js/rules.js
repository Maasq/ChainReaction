// The rules of the game. Nothing here may touch the screen or the sound, so it
// can be tested on its own and reused by an online server.
//
// A turn goes: placeAtom, then explodeWave for as long as findExploding returns
// cells and nobody has won, then endTurn. playTurn does all of that in one go.

const HOLE_CHANCE = 0.15;

// --- The board ---

// `shape` is rows of true and false (see shapes.js).
//
// Holes are never put on the edge, and never where they would cut the board in
// two or leave a cell with fewer than two neighbours. A chain that can't reach
// the whole board could go on for ever without anyone winning.
export function createGrid(shape, withHoles = false, random = Math.random) {
    const grid = shape.map(row => row.map(isCell => isCell ? { owner: null, atoms: 0 } : null));
    if (!withHoles) return grid;

    const inside = allCells(grid).filter(({ x, y }) => getNeighborCount(x, y, grid) === 4);
    for (const { x, y } of inside) {
        if (random() >= HOLE_CHANCE) continue;
        const cell = grid[y][x];
        grid[y][x] = null;
        if (!isPlayableBoard(grid)) grid[y][x] = cell;
    }
    return grid;
}

// Can every cell be reached from every other, and has each at least two neighbours?
export function isPlayableBoard(grid) {
    const cells = allCells(grid);
    if (cells.length === 0) return false;
    if (cells.some(({ x, y }) => getNeighborCount(x, y, grid) < 2)) return false;

    const key = ({ x, y }) => `${x},${y}`;
    const reached = new Set([key(cells[0])]);
    const toVisit = [cells[0]];
    while (toVisit.length > 0) {
        const { x, y } = toVisit.pop();
        for (const n of getNeighbors(x, y, grid)) {
            if (reached.has(key(n))) continue;
            reached.add(key(n));
            toVisit.push(n);
        }
    }
    return reached.size === cells.length;
}

function allCells(grid) {
    const cells = [];
    grid.forEach((row, y) => row.forEach((cell, x) => {
        if (cell !== null) cells.push({ x, y });
    }));
    return cells;
}

export function getNeighbors(x, y, grid) {
    return [
        { x: x - 1, y },
        { x: x + 1, y },
        { x, y: y - 1 },
        { x, y: y + 1 }
    ].filter(n => grid[n.y]?.[n.x]); // skips holes and anything off the board
}

export function getNeighborCount(x, y, grid) {
    return getNeighbors(x, y, grid).length;
}

export function deepCloneGrid(grid) {
    return grid.map(row => row.map(cell => cell && { ...cell }));
}

// --- A game ---

// Each player can carry any other details, such as a colour. They are kept.
export function createGame(grid, players, firstPlayerIndex = 0) {
    return {
        grid,
        players: players.map((player, id) => ({ ...player, id, isAlive: true, cellCount: 0, atomCount: 0 })),
        firstPlayerIndex,
        currentPlayerIndex: firstPlayerIndex,
        turnCount: 0, // finished turns
        round: 1,
        winner: null
    };
}

// A separate copy, so moves can be tried out without touching the real game.
export function cloneGame(game) {
    const players = game.players.map(player => ({ ...player }));
    return { ...game, grid: deepCloneGrid(game.grid), players, winner: game.winner && players[game.winner.id] };
}

export function getMoves(game) {
    return allCells(game.grid).filter(({ x, y }) => canPlay(game.grid, x, y, game.currentPlayerIndex));
}

export function canPlay(grid, x, y, playerIndex) {
    const cell = grid[y]?.[x];
    return Boolean(cell) && (cell.owner === null || cell.owner === playerIndex);
}

export function placeAtom(game, x, y) {
    const cell = game.grid[y][x];
    cell.owner = game.currentPlayerIndex;
    cell.atoms++;
}

// Every cell that is full now. They all explode together, as one wave.
export function findExploding(grid) {
    return allCells(grid).filter(({ x, y }) => grid[y][x].atoms >= getNeighborCount(x, y, grid));
}

// Each cell sends one atom to every neighbour, and the current player takes
// those neighbours over. Sets game.winner if that leaves nobody else.
export function explodeWave(game, cells) {
    const { grid, currentPlayerIndex } = game;
    for (const { x, y } of cells) {
        const cell = grid[y][x];
        const neighbors = getNeighbors(x, y, grid);
        cell.atoms -= neighbors.length;
        if (cell.atoms === 0) cell.owner = null;
        for (const n of neighbors) {
            grid[n.y][n.x].owner = currentPlayerIndex;
            grid[n.y][n.x].atoms++;
        }
    }
    updateCounts(game);

    // Nobody can win before everyone has had a turn.
    const everyoneHasPlayed = game.turnCount >= game.players.length;
    const owners = game.players.filter(p => p.cellCount > 0);
    if (everyoneHasPlayed && owners.length === 1) {
        game.winner = owners[0];
        knockOutPlayers(game);
    }
}

// Knocks out anyone with no cells left and moves on to the next player.
// Returns the players who were knocked out.
export function endTurn(game) {
    game.turnCount++;
    updateCounts(game);
    const knockedOut = game.turnCount >= game.players.length ? knockOutPlayers(game) : [];

    // A new round starts each time play passes the seat that went first,
    // even if that player has been knocked out.
    do {
        game.currentPlayerIndex = (game.currentPlayerIndex + 1) % game.players.length;
        if (game.currentPlayerIndex === game.firstPlayerIndex) game.round++;
    } while (!game.players[game.currentPlayerIndex].isAlive);

    return knockedOut;
}

// A whole turn with no animation, for tests and simulations.
export function playTurn(game, x, y) {
    placeAtom(game, x, y);
    let cells;
    while (!game.winner && (cells = findExploding(game.grid)).length > 0) {
        explodeWave(game, cells);
    }
    return game.winner ? [] : endTurn(game);
}

function knockOutPlayers(game) {
    const losers = game.players.filter(p => p.isAlive && p.cellCount === 0);
    losers.forEach(p => { p.isAlive = false; });
    return losers;
}

function updateCounts(game) {
    game.players.forEach(p => { p.cellCount = 0; p.atomCount = 0; });
    for (const { x, y } of allCells(game.grid)) {
        const cell = game.grid[y][x];
        if (cell.owner === null) continue;
        game.players[cell.owner].cellCount++;
        game.players[cell.owner].atomCount += cell.atoms;
    }
}
