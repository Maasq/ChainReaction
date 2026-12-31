// Plays the game's sounds. The sounds themselves are in sounds.js, and which
// ones the game uses is set by EFFECTS in state.js.

import { EFFECTS } from './state.js';
import { SOUNDS, playSound } from './sounds.js';

const MUTED_KEY = 'chain-reaction-muted';

let audio = null;
let muted = localStorage.getItem(MUTED_KEY) === 'yes';

// Browsers only allow sound after a click, so this is called from one.
export function startAudio() {
    audio ??= new AudioContext();
    audio.resume();
}

export function play(kind) {
    if (audio && !muted) playSound(audio, SOUNDS[kind][EFFECTS[kind]], { volume: EFFECTS.volume / 100 });
}

export function isMuted() {
    return muted;
}

// Remembered for next time.
export function setMuted(value) {
    muted = value;
    localStorage.setItem(MUTED_KEY, muted ? 'yes' : 'no');
}
