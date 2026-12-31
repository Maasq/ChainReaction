// What the browser is showing now, and the lists the setup screen offers.
// Other files import `state` and read or change its fields.

export const MAX_PLAYERS = 6;

export const AI_LEVELS = [
    { name: "Novice", level: 1 },
    { name: "Adept", level: 2 },
    { name: "Veteran", level: 3 },
    { name: "Elite", level: 4 },
    { name: "Master", level: 5 }
];

export const PLAYER_COLORS = [
    { name: 'Green', light: '#A7F3D0', main: '#4ADE80', dark: '#16A34A' },
    { name: 'Red', light: '#FCA5A5', main: '#EF4444', dark: '#7F1D1D' },
    { name: 'Blue', light: '#93C5FD', main: '#3B82F6', dark: '#1E3A8A' },
    { name: 'Yellow', light: '#FDE08A', main: '#F59E0B', dark: '#78350F' },
    { name: 'Pink', light: '#FBCFE8', main: '#EC4899', dark: '#831843' },
    { name: 'Purple', light: '#DDD6FE', main: '#8B5CF6', dark: '#4C1D95' },
    { name: 'Teal', light: '#5EEAD4', main: '#0D9488', dark: '#115E59' },
    { name: 'White', light: '#FFFFFF', main: '#E5E7EB', dark: '#9CA3AF' },
    { name: 'Black', light: '#9CA3AF', main: '#1F2937', dark: '#000000' }
];

export const state = {
    game: null,      // the game being played (see createGame in rules.js), or null on the setup screen
    explosion: null, // the wave being animated: { cells, startTime }
    acceptingClicks: false,
    animationSpeedMultiplier: 1.0,
    cellSize: 0
};
