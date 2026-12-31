// Everything on the page except the canvas: setup screen, player panel, messages.

import { RANDOM, SHAPE_NAMES, makeShape, countCells, adviseOnSize } from './shapes.js';
import { isMuted, setMuted } from './audio.js';
import { state, MAX_PLAYERS, AI_LEVELS, PLAYER_COLORS } from './state.js';

const setupScreen = document.getElementById('setup-screen');
const gameScreen = document.getElementById('game-screen');
const playerSetupContainer = document.getElementById('player-setup-container');
export const startGameButton = document.getElementById('start-game-button');
const playersInfoDiv = document.getElementById('players-info');
const messageArea = document.getElementById('message-area');
export const playAgainButton = document.getElementById('play-again-button');
export const changeSetupButton = document.getElementById('change-setup-button');
export const restartButton = document.getElementById('restart-button');
const notice = document.getElementById('notice');
const soundButton = document.getElementById('sound-button');
const winnerOverlay = document.getElementById('winner-overlay');
const winnerText = document.getElementById('winner-text');
const roundCounterArea = document.getElementById('round-counter-area');
const gridWidthSlider = document.getElementById('grid-width-slider');
const gridWidthValue = document.getElementById('grid-width-value');
const gridHeightSlider = document.getElementById('grid-height-slider');
const gridHeightValue = document.getElementById('grid-height-value');
const shapePicker = document.getElementById('shape-picker');
const sizeAdvice = document.getElementById('size-advice');
const enableHolesToggle = document.getElementById('enable-holes-toggle');
const enableSoundToggle = document.getElementById('enable-sound-toggle');
const enableFastAnimToggle = document.getElementById('enable-fast-anim-toggle');

const SETUP_KEY = 'chain-reaction-setup';

// What the setup screen shows. It is kept between games, and between visits.
let setupPlayers = [];
let chosenShape = 'Rectangle';
loadSetup();

gridWidthSlider.addEventListener('input', () => {
    gridWidthValue.textContent = gridWidthSlider.value;
    showBoardChoice();
});
gridHeightSlider.addEventListener('input', () => {
    gridHeightValue.textContent = gridHeightSlider.value;
    showBoardChoice();
});

function loadSetup() {
    const saved = JSON.parse(localStorage.getItem(SETUP_KEY)) ?? {
        players: [{ type: 'HUMAN', level: 'Novice', color: 'Red' }, { type: 'AI', level: 'Adept', color: 'Blue' }]
    };
    for (let id = 0; id < MAX_PLAYERS; id++) {
        const { type = 'OFF', level = 'Novice', color } = saved.players[id] ?? {};
        setupPlayers.push({ id, type, level, color: PLAYER_COLORS.find(c => c.name === color) ?? null });
    }
    if (!saved.shape) return;
    chosenShape = saved.shape;
    gridWidthSlider.value = gridWidthValue.textContent = saved.width;
    gridHeightSlider.value = gridHeightValue.textContent = saved.height;
    enableHolesToggle.checked = saved.holes;
    enableFastAnimToggle.checked = saved.fast;
}

function saveSetup() {
    localStorage.setItem(SETUP_KEY, JSON.stringify({
        players: setupPlayers.map(({ type, level, color }) => ({ type, level, color: color?.name })),
        shape: chosenShape,
        width: gridWidthSlider.value,
        height: gridHeightSlider.value,
        holes: enableHolesToggle.checked,
        fast: enableFastAnimToggle.checked
    }));
}

// Redraws the shape buttons at the chosen size, and the advice below them.
function showBoardChoice() {
    const width = Number(gridWidthSlider.value);
    const height = Number(gridHeightSlider.value);

    shapePicker.replaceChildren(...[...SHAPE_NAMES, RANDOM].map(name => {
        const button = document.createElement('button');
        const label = document.createElement('span');
        label.textContent = name;
        button.className = 'shape-button';
        button.classList.toggle('selected', name === chosenShape);
        button.setAttribute('aria-pressed', name === chosenShape);
        button.append(name === RANDOM ? drawQuestionMark() : drawShape(makeShape(name, width, height)), label);
        button.addEventListener('click', () => {
            chosenShape = name;
            showBoardChoice();
        });
        return button;
    }));

    const playerCount = setupPlayers.filter(p => p.type !== 'OFF').length;
    const advice = adviseOnSize(countCells(chosenShape, width, height), playerCount, chosenShape === RANDOM);
    sizeAdvice.textContent = advice.text;
    sizeAdvice.classList.toggle('warning', advice.isWarning);
}

function drawShape(shape) {
    const CELL = 4; // pixels
    const picture = document.createElement('canvas');
    picture.width = shape[0].length * CELL;
    picture.height = shape.length * CELL;
    const pen = picture.getContext('2d');
    pen.fillStyle = 'white';
    shape.forEach((row, y) => row.forEach((isCell, x) => {
        if (isCell) pen.fillRect(x * CELL, y * CELL, CELL - 1, CELL - 1);
    }));
    return picture;
}

function drawQuestionMark() {
    const mark = document.createElement('span');
    mark.className = 'question-mark';
    mark.textContent = '?';
    return mark;
}

// The switch on the setup screen and the button in the game do the same thing.
function setSound(on) {
    setMuted(!on);
    showSound();
}

function showSound() {
    enableSoundToggle.checked = !isMuted();
    soundButton.textContent = isMuted() ? 'Sound: off' : 'Sound: on';
    soundButton.setAttribute('aria-pressed', !isMuted());
}

enableSoundToggle.addEventListener('change', () => setSound(enableSoundToggle.checked));
soundButton.addEventListener('click', () => setSound(isMuted()));
showSound();

export function showSetupScreen() {
    setupScreen.hidden = false;
    gameScreen.hidden = true;
    winnerOverlay.hidden = true;
    playerSetupContainer.innerHTML = '';

    setupPlayers.forEach((player, i) => createPlayerSetupCard(i));
    updateSetupUI();
}

export function showGameScreen() {
    setupScreen.hidden = true;
    gameScreen.hidden = false;
    winnerOverlay.hidden = true;
    notice.hidden = true;
}

// A short message over the board, which doesn't get in the way of play.
let noticeTimer;
export function showNotice(text) {
    clearTimeout(noticeTimer);
    notice.textContent = text;
    notice.hidden = false;
    noticeTimer = setTimeout(() => { notice.hidden = true; }, 2500);
}

export function showWinnerOverlay(player) {
    notice.hidden = true;
    winnerText.textContent = `${player.name} Player Wins!`;
    winnerText.style.color = player.color;
    winnerOverlay.hidden = false;
}

// The choices made on the setup screen, ready to start a game with.
export function readSetup() {
    saveSetup();
    return {
        gridWidth: parseInt(gridWidthSlider.value, 10),
        gridHeight: parseInt(gridHeightSlider.value, 10),
        shape: chosenShape,
        withHoles: enableHolesToggle.checked,
        speed: enableFastAnimToggle.checked ? 1.5 : 1,
        players: setupPlayers.filter(p => p.type !== 'OFF').map(p => ({
            color: p.color.main,
            lightColor: p.color.light,
            darkColor: p.color.dark,
            name: p.color.name,
            type: p.type,
            level: p.level
        }))
    };
}

function createPlayerSetupCard(index) {
    const card = document.createElement('div');
    card.className = 'setup-card';
    card.id = `setup-card-${index}`;

    const header = document.createElement('div');
    header.className = 'setup-card-header';
    const name = document.createElement('span');
    name.className = 'setup-card-name';
    name.textContent = `Player ${index + 1}`;
    const typeToggle = document.createElement('button');
    typeToggle.className = 'type-toggle';
    typeToggle.onclick = () => togglePlayerType(index);
    header.appendChild(name);
    header.appendChild(typeToggle);
    
    const colorDisplay = document.createElement('div');
    colorDisplay.id = `color-display-${index}`;
    colorDisplay.className = 'color-display';
    
    const swatchContainer = document.createElement('div');
    swatchContainer.id = `swatch-container-${index}`;
    swatchContainer.className = 'swatches';
    
    const aiLevelContainer = document.createElement('div');
    aiLevelContainer.id = `ai-level-container-${index}`;
    aiLevelContainer.className = 'ai-levels';


    card.appendChild(header);
    card.appendChild(colorDisplay);
    card.appendChild(swatchContainer);
    card.appendChild(aiLevelContainer);
    playerSetupContainer.appendChild(card);
}

function togglePlayerType(index) {
    const player = setupPlayers[index];
    if (player.type === 'HUMAN') player.type = 'AI';
    else if (player.type === 'AI') player.type = 'OFF';
    else player.type = 'HUMAN';

    if (player.type === 'OFF') {
        player.color = null;
    } else if (!player.color) {
        giveFreeColor(player);
    }
    updateSetupUI();
}

function setAILevel(index, levelName) {
    setupPlayers[index].level = levelName;
    updateSetupUI();
}

function giveFreeColor(player) {
    player.color = PLAYER_COLORS.find(color => !setupPlayers.some(p => p.color === color));
}

function selectColorForPlayer(color, playerIndex) {
    const player = setupPlayers[playerIndex];
    if (player.type !== 'HUMAN') return;

    const isTakenByHuman = setupPlayers.some(p => p.id !== playerIndex && p.type === 'HUMAN' && p.color?.name === color.name);
    if (isTakenByHuman) return;
    
    const aiWithColor = setupPlayers.find(p => p.id !== playerIndex && p.type === 'AI' && p.color?.name === color.name);
    player.color = color;
    if(aiWithColor) {
        giveFreeColor(aiWithColor);
    }
    updateSetupUI();
}

function updateSetupUI() {
    setupPlayers.forEach((player, i) => {
        const card = document.getElementById(`setup-card-${i}`);
        const typeToggle = card.querySelector('button');
        const colorDisplay = document.getElementById(`color-display-${i}`);
        const swatchContainer = document.getElementById(`swatch-container-${i}`);
        const aiLevelContainer = document.getElementById(`ai-level-container-${i}`);

        card.style.opacity = player.type !== 'OFF' ? '1' : '0.5';
        card.style.backgroundColor = player.color ? player.color.dark : '#4A5568';
        card.style.borderColor = player.color ? player.color.main : '#374151';
        
        typeToggle.textContent = player.type;
        typeToggle.style.backgroundColor = player.type === 'HUMAN' ? '#3B82F6' : player.type === 'AI' ? '#8B5CF6' : '#4B5563';

        if (player.color) {
            colorDisplay.style.backgroundColor = player.color.main;
            colorDisplay.style.color = ['White', 'Yellow', 'Green'].includes(player.color.name) ? '#1F2937' : 'white';
            colorDisplay.textContent = player.color.name;
        } else {
            colorDisplay.style.backgroundColor = '#374151';
            colorDisplay.style.color = 'white';
            colorDisplay.textContent = 'Off';
        }

        swatchContainer.innerHTML = '';
        aiLevelContainer.innerHTML = '';

        if (player.type === 'HUMAN') {
            PLAYER_COLORS.forEach(color => {
                const isColorTakenByOtherHuman = setupPlayers.some(p => p.id !== i && p.type === 'HUMAN' && p.color?.name === color.name);
                if(isColorTakenByOtherHuman) return;

                const swatch = document.createElement('div');
                swatch.className = 'mini-swatch';
                swatch.style.backgroundColor = color.main;
                if (player.color?.name === color.name) {
                    swatch.classList.add('selected');
                }
                swatch.onclick = () => selectColorForPlayer(color, i);
                swatchContainer.appendChild(swatch);
            });
        } else if (player.type === 'AI') {
            AI_LEVELS.forEach(level => {
                const levelButton = document.createElement('button');
                levelButton.textContent = level.name;
                levelButton.className = 'ai-level-button';
                if(player.level === level.name) {
                    levelButton.classList.add('selected');
                }
                levelButton.onclick = () => setAILevel(i, level.name);
                aiLevelContainer.appendChild(levelButton);
            });
        }
    });

    const canStart = setupPlayers.filter(p => p.type !== 'OFF').length >= 2;
    startGameButton.disabled = !canStart;
    startGameButton.textContent = canStart ? 'Start Game' : 'Turn on two players';
    showBoardChoice();
}

// Redraws the round, the message and the player cards. With no message it says
// whose turn it is.
export function updateUI(message) {
    const { players, currentPlayerIndex, round, winner } = state.game;
    const current = players[currentPlayerIndex];
    const turnMessage = current.type === 'AI' ? `${current.name} is thinking...` : `${current.name} Player's Turn`;
    messageArea.textContent = message || turnMessage;
    messageArea.style.color = message ? '' : current.color;
    roundCounterArea.textContent = `Round: ${round}`;

    playersInfoDiv.innerHTML = '';

    const alivePlayers = players.filter(p => p.isAlive);
    const stats = { maxCells: 0, minCells: Infinity, maxAtoms: 0, minAtoms: Infinity };

    if(alivePlayers.length > 1) {
        alivePlayers.forEach(p => {
            if (p.cellCount > stats.maxCells) stats.maxCells = p.cellCount;
            if (p.atomCount > stats.maxAtoms) stats.maxAtoms = p.atomCount;
            if (p.cellCount > 0 && p.cellCount < stats.minCells) stats.minCells = p.cellCount;
            if (p.atomCount > 0 && p.atomCount < stats.minAtoms) stats.minAtoms = p.atomCount;
        });
    }

    players.forEach(player => {
        const playerCard = document.createElement('div');
        const titleText = player.type === 'AI' ? `${player.name} (AI)` : `${player.name}`;
        playerCard.className = 'player-card';
        playerCard.style.setProperty('--player-color', player.color);
        playerCard.style.setProperty('--player-color-light', player.lightColor);

        if (player === current && !winner) {
            playerCard.classList.add('active');
            playerCard.style.borderColor = player.color;
        } else {
            playerCard.style.borderColor = 'transparent';
        }

        if (!player.isAlive) {
             playerCard.classList.add('eliminated');
        }

        const playerName = document.createElement('span');
        playerName.className = 'player-name';
        playerName.textContent = titleText;
        playerName.style.color = player.color;

        const statsDiv = document.createElement('div');
        statsDiv.className = 'player-stats';

        const cellCountSpan = document.createElement('div');
        cellCountSpan.textContent = `Cells: ${player.cellCount}`;
         if(player.isAlive && player.cellCount === stats.maxCells && stats.minCells < stats.maxCells) cellCountSpan.classList.add('highlight-green');
         if(player.isAlive && player.cellCount === stats.minCells && stats.minCells < stats.maxCells) cellCountSpan.classList.add('highlight-red');

        const atomCountSpan = document.createElement('div');
        atomCountSpan.textContent = `Atoms: ${player.atomCount}`;
        if(player.isAlive && player.atomCount === stats.maxAtoms && stats.minAtoms < stats.maxAtoms) atomCountSpan.classList.add('highlight-green');
        if(player.isAlive && player.atomCount === stats.minAtoms && stats.minAtoms < stats.maxAtoms) atomCountSpan.classList.add('highlight-red');

        statsDiv.appendChild(cellCountSpan);
        statsDiv.appendChild(atomCountSpan);
        playerCard.appendChild(playerName);
        playerCard.appendChild(statsDiv);
        playersInfoDiv.appendChild(playerCard);
        if (player === current) {
            // Keep them in view when the strip is too long for the screen.
            playersInfoDiv.scrollLeft = playerCard.offsetLeft - (playersInfoDiv.clientWidth - playerCard.offsetWidth) / 2;
        }
    });
}
