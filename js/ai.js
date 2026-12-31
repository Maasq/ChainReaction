// The computer players. chooseMove() is the only way in.

import { canPlay, getNeighbors, getNeighborCount, deepCloneGrid } from './rules.js';

export async function chooseMove(game) {
    switch (game.players[game.currentPlayerIndex].level) {
        case "Adept": return findAdeptMove(game);
        case "Veteran": return findVeteranMove(game);
        case "Elite": return await findEliteMove(game);
        case "Master": return await findMasterMove(game);
        default: return findNoviceMove(game);
    }
}

function getScoredMoves(game, scoringLogic) {
    const { grid, currentPlayerIndex } = game;
    let possibleMoves = [];
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[0].length; x++) {
            if (canPlay(grid, x, y, currentPlayerIndex)) {
                const score = scoringLogic(grid, x, y, currentPlayerIndex);
                possibleMoves.push({ gridX: x, gridY: y, score: score });
            }
        }
    }
    if (possibleMoves.length === 0) return null;

    const maxScore = Math.max(...possibleMoves.map(m => m.score));
    const bestMoves = possibleMoves.filter(m => m.score === maxScore);
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

function scoreNovice(board, x, y, playerIndex) {
    const cell = board[y][x];
    const neighborCount = getNeighborCount(x, y, board);
    if (cell.owner === null) {
        if (neighborCount === 2) return 100;
        if (neighborCount === 3) return 30;
        if (neighborCount === 4) return 20;
    } else if (cell.owner === playerIndex) {
        const diff = neighborCount - cell.atoms;
        if (diff === 2) return 95;
        if (diff === 3) return 25;
    }
    return 1;
}

function scoreAdept(board, x, y, playerIndex) {
    const cell = board[y][x];
    const neighborCount = getNeighborCount(x, y, board);
    let score = 0;
    if (cell.owner === null) {
        if (neighborCount === 2) score = 100;
        if (neighborCount === 3) score = 30;
        if (neighborCount === 4) score = 20;
        const neighbors = getNeighbors(x, y, board);
        for(const n of neighbors) {
            const nc = board[n.y][n.x];
            if (nc !== null && nc.owner !== null && nc.owner !== playerIndex) {
                const nThreshold = getNeighborCount(n.x, n.y, board);
                if(nc.atoms === nThreshold - 1) score -= 40;
            }
        }
    } else if (cell.owner === playerIndex) {
        const diff = neighborCount - cell.atoms;
        if (diff === 1) score = 110;
        if (diff === 2) score = 95;
        if (diff === 3) score = 25;
    }
    return score > 0 ? score : 1;
}

function scoreVeteran(board, x, y, playerIndex) {
    const cell = board[y][x];
    const neighborCount = getNeighborCount(x, y, board);
    let score = 0;
    if (cell.owner === null) {
        if (neighborCount === 2) score = 100;
        if (neighborCount === 3) score = 40;
        if (neighborCount === 4) score = 20;
        const neighbors = getNeighbors(x, y, board);
        let isRisky = false;
        for(const n of neighbors) {
            const nc = board[n.y][n.x];
            if (nc !== null && nc.owner !== null && nc.owner !== playerIndex && (nc.atoms >= getNeighborCount(n.x, n.y, board) - 1)) {
                isRisky = true;
                break;
            }
        }
        if (isRisky) score *= 0.1;
    } else if (cell.owner === playerIndex) {
        const diff = neighborCount - cell.atoms;
        if (diff === 1) score = 120;
        if (diff === 2) score = 90;
        if (diff === 3) score = 30;
    }
    return score > 0 ? score : 1;
}

function findNoviceMove(game) { return getScoredMoves(game, scoreNovice); }
function findAdeptMove(game) { return getScoredMoves(game, scoreAdept); }
function findVeteranMove(game) { return getScoredMoves(game, scoreVeteran); }

function evaluateBoardState(board, forPlayerIndex) {
    let score = 0;
    let myAtoms = 0, myCells = 0, myCriticals = 0;
    let enemyAtoms = 0, enemyCells = 0, enemyCriticals = 0;
    for (let y = 0; y < board.length; y++) {
        for (let x = 0; x < board[0].length; x++) {
            const cell = board[y][x];
            if (cell === null || cell.owner === null) continue;
            const threshold = getNeighborCount(x,y, board);
            const isCritical = cell.atoms === threshold - 1;
            if (cell.owner === forPlayerIndex) {
                myAtoms += cell.atoms; myCells++; if (isCritical) myCriticals++;
            } else {
                enemyAtoms += cell.atoms; enemyCells++; if (isCritical) enemyCriticals++;
            }
        }
    }
    if(enemyCells === 0 && myCells > 0) return Infinity;
    score = (myAtoms - enemyAtoms) + (myCells - enemyCells) * 5 + (myCriticals - enemyCriticals) * 10;
    return score;
}

function simulateMove(tempGrid, x, y, playerIndex) {
    const cell = tempGrid[y][x];
    if(cell.owner === null) cell.owner = playerIndex;
    cell.atoms++;
    let chain = [];
    const threshold = getNeighborCount(x, y, tempGrid);
    if(cell.owner === playerIndex && cell.atoms >= threshold) {
        chain.push({x, y});
    }
    let iterations = 0;
    while(chain.length > 0) {
        iterations++;
        if (iterations > 5000) return -Infinity; // Safeguard against infinite loops

        const current = chain.shift();
        const currentCell = tempGrid[current.y][current.x];
        if (currentCell === null) continue;
        const currentThreshold = getNeighborCount(current.x, current.y, tempGrid);
        if (currentCell.atoms < currentThreshold) continue;
        currentCell.atoms -= currentThreshold;
        if(currentCell.atoms === 0) currentCell.owner = null;
        const neighbors = getNeighbors(current.x, current.y, tempGrid);
        for(const n of neighbors) {
            const neighborCell = tempGrid[n.y][n.x];
            neighborCell.owner = playerIndex;
            neighborCell.atoms++;
            const neighborThreshold = getNeighborCount(n.x, n.y, tempGrid);
            if(neighborCell.atoms >= neighborThreshold) {
                chain.push({x: n.x, y: n.y});
            }
        }
    }
    return evaluateBoardState(tempGrid, playerIndex);
}

async function findEliteMove(game) {
    return getScoredMoves(game, (board, x, y, playerIndex) => {
        const tempGrid = deepCloneGrid(board);
        return simulateMove(tempGrid, x, y, playerIndex);
    });
}

async function findMasterMove(game) {
    const { grid, players, currentPlayerIndex } = game;
    const startTime = Date.now();
    const timeLimit = 2000;

    let bestMove = null;
    let maxScore = -Infinity;

    let myCandidateMoves = [];
    for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[0].length; x++) {
            if (canPlay(grid, x, y, currentPlayerIndex)) {
                const score = scoreVeteran(grid, x, y, currentPlayerIndex);
                myCandidateMoves.push({ gridX: x, gridY: y, score: score });
            }
        }
    }
    myCandidateMoves.sort((a, b) => b.score - a.score);
    const topMyMoves = myCandidateMoves.slice(0, 10);
    if (topMyMoves.length === 0) return await findEliteMove(game);

    for (const move of topMyMoves) {
        if (Date.now() - startTime > timeLimit) {
            console.log("Master AI: Time limit exceeded.");
            break;
        }

        const tempGridAfterMyMove = deepCloneGrid(grid);
        simulateMove(tempGridAfterMyMove, move.gridX, move.gridY, currentPlayerIndex);

        let mainOpponentIndex = -1;
        let maxOpponentAtoms = -1;
        for(let i = 0; i < players.length; i++) {
            if(i !== currentPlayerIndex && players[i].isAlive) {
                if(players[i].atomCount > maxOpponentAtoms) {
                    maxOpponentAtoms = players[i].atomCount;
                    mainOpponentIndex = i;
                }
            }
        }

        if (mainOpponentIndex === -1) {
            const myScore = evaluateBoardState(tempGridAfterMyMove, currentPlayerIndex);
             if (myScore > maxScore) {
                maxScore = myScore;
                bestMove = move;
            }
            continue;
        }


        let opponentCandidateMoves = [];
         for (let oy = 0; oy < grid.length; oy++) {
            for (let ox = 0; ox < grid[0].length; ox++) {
                if (canPlay(tempGridAfterMyMove, ox, oy, mainOpponentIndex)) {
                   const score = scoreVeteran(tempGridAfterMyMove, ox, oy, mainOpponentIndex);
                   opponentCandidateMoves.push({ gridX: ox, gridY: oy, score });
                }
            }
        }

        opponentCandidateMoves.sort((a, b) => b.score - a.score);
        const topOpponentMoves = opponentCandidateMoves.slice(0, 5);

        let opponentBestReplyScore = -Infinity;

        if (topOpponentMoves.length > 0) {
             for (const oppMove of topOpponentMoves) {
                const tempGridAfterOpponentMove = deepCloneGrid(tempGridAfterMyMove);
                const score = simulateMove(tempGridAfterOpponentMove, oppMove.gridX, oppMove.gridY, mainOpponentIndex);
                if(score > opponentBestReplyScore) opponentBestReplyScore = score;
            }
        } else {
            opponentBestReplyScore = evaluateBoardState(tempGridAfterMyMove, mainOpponentIndex);
        }

        const finalScore = -opponentBestReplyScore;
        if (finalScore > maxScore) {
            maxScore = finalScore;
            bestMove = move;
        }
    }
    return bestMove || await findEliteMove(game);
}
