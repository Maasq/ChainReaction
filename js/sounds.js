// The sound effects. The game uses the ones named in EFFECTS (state.js), and the
// test page (lab.html) offers them all. Each is a function of a "desk", which has two instruments: tone and noise.

export const SOUNDS = {
    place: {
        'Original': d => d.tone({ from: 750, to: 600, length: 0.1, volume: 0.3 }),
        'Soft pop': d => d.tone({ from: 280, to: 620, length: 0.07, volume: 0.4 }),
        'Wood tap': d => {
            d.tone({ shape: 'triangle', from: 900, to: 500, length: 0.05, volume: 0.5 });
            d.noise({ from: 2500, to: 900, length: 0.03, volume: 0.25 });
        },
        'Glass ping': d => {
            d.tone({ from: 1568, length: 0.35, volume: 0.18 });
            d.tone({ from: 3951, length: 0.18, volume: 0.07 });
        },
        'Bubble': d => {
            d.tone({ from: 350, to: 900, length: 0.08, volume: 0.3 });
            d.tone({ from: 500, to: 1300, length: 0.07, volume: 0.2, delay: 0.07 });
        },
        'Arcade blip': d => d.tone({ shape: 'square', from: 520, to: 780, length: 0.07, volume: 0.12 })
    },
    explosion: {
        'Original': d => {
            d.tone({ shape: 'triangle', from: 150, to: 40, length: 0.3, volume: 0.5 });
            d.noise({ from: 800, to: 100, length: 0.3, volume: 0.3 });
        },
        'Deep boom': d => {
            d.tone({ from: 130, to: 32, length: 0.5, volume: 0.8 });
            d.noise({ from: 500, to: 60, length: 0.4, volume: 0.5 });
        },
        'Crunch': d => {
            d.tone({ shape: 'square', from: 110, to: 45, length: 0.14, volume: 0.25 });
            d.noise({ from: 4500, to: 300, length: 0.16, volume: 0.45 });
        },
        'Zap': d => {
            d.tone({ shape: 'sawtooth', from: 1400, to: 90, length: 0.18, volume: 0.22 });
            d.noise({ from: 6000, to: 1500, length: 0.06, volume: 0.15 });
        },
        'Firework': d => {
            d.tone({ from: 180, to: 50, length: 0.18, volume: 0.6 });
            for (let i = 0; i < 6; i++) {
                d.noise({ from: 7000, to: 3000, length: 0.04, volume: 0.22, delay: 0.06 + i * 0.045 });
            }
        },
        'Bouncy pop': d => {
            d.tone({ from: 220, to: 520, length: 0.09, volume: 0.45 });
            d.noise({ from: 1800, to: 600, length: 0.05, volume: 0.2 });
        }
    },
    knockout: {
        'Falling notes': d => [523, 392, 311, 262].forEach((note, i) =>
            d.tone({ from: note, length: 0.15, volume: 0.2, delay: i * 0.15 })),
        'Power down': d => d.tone({ shape: 'sawtooth', from: 440, to: 40, length: 0.8, volume: 0.22 }),
        'Gong': d => [110, 164, 233, 311].forEach((note, i) =>
            d.tone({ from: note, length: 1.4 - i * 0.2, volume: 0.25 - i * 0.04 })),
        'Wah wah': d => [311, 294, 277, 247].forEach((note, i) =>
            d.tone({ shape: 'sawtooth', from: note, to: note * 0.94, length: i === 3 ? 0.7 : 0.25, volume: 0.15, delay: i * 0.28 }))
    },
    win: {
        'Rising notes': d => [523, 659, 784, 1047].forEach((note, i) =>
            d.tone({ from: note, length: 0.4, volume: 0.2, delay: i * 0.1 })),
        'Fanfare': d => [[392, 0, 0.14], [392, 0.15, 0.14], [392, 0.3, 0.14], [523, 0.45, 0.4], [466, 0.85, 0.2], [523, 1.05, 0.9]]
            .forEach(([note, delay, length]) => [1, 1.26, 1.5].forEach(step =>
                d.tone({ shape: 'sawtooth', from: note * step, length, volume: 0.09, delay }))),
        'Power chords': d => [[165, 0, 0.3], [196, 0.3, 0.3], [220, 0.6, 0.45], [165, 1.1, 1.2]]
            .forEach(([note, delay, length]) => [1, 1.5, 2].forEach(step =>
                d.tone({ shape: 'sawtooth', from: note * step, length, volume: 0.22, delay, fuzz: true }))),
        'Arcade': d => [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((note, i) =>
            d.tone({ shape: 'square', from: note, length: 0.12, volume: 0.1, delay: i * 0.08 }))
    }
};

// `pitch` shifts every tone up or down: 1 is normal, 2 is an octave up.
export function playSound(audio, sound, { volume = 1, pitch = 1 } = {}) {
    const output = audio.createGain();
    output.gain.value = volume;
    output.connect(getLimiter(audio));

    // Fades out over its length, then stops.
    const shape = (source, volume, length, delay, ...effects) => {
        const start = audio.currentTime + delay;
        const fade = audio.createGain();
        fade.gain.setValueAtTime(volume, start);
        fade.gain.exponentialRampToValueAtTime(0.001, start + length);
        [source, ...effects, fade, output].reduce((from, to) => from.connect(to));
        source.start(start);
        source.stop(start + length);
    };
    const slide = (setting, from, to, length, delay) => {
        const start = audio.currentTime + delay;
        setting.setValueAtTime(from, start);
        setting.exponentialRampToValueAtTime(to, start + length);
    };

    sound({
        tone({ shape: type = 'sine', from, to = from, length, volume, delay = 0, fuzz = false }) {
            const source = audio.createOscillator();
            source.type = type;
            slide(source.frequency, from * pitch, to * pitch, length, delay);
            shape(source, volume, length, delay, ...(fuzz ? [makeFuzz(audio)] : []));
        },
        // Hiss through a filter: `from` and `to` are how bright it starts and ends.
        noise({ from, to, length, volume, delay = 0 }) {
            const source = audio.createBufferSource();
            const filter = audio.createBiquadFilter();
            source.buffer = makeHiss(audio);
            slide(filter.frequency, from, to, length, delay);
            shape(source, volume, length, delay, filter);
        }
    });
}

// All sounds share this. It stops a pile of them from crackling.
const limiters = new WeakMap();
function getLimiter(audio) {
    if (!limiters.has(audio)) {
        const limiter = audio.createDynamicsCompressor();
        limiter.threshold.value = -6;
        limiter.knee.value = 6;
        limiter.ratio.value = 20;
        limiter.connect(audio.destination);
        limiters.set(audio, limiter);
    }
    return limiters.get(audio);
}

let hiss;
function makeHiss(audio) {
    if (hiss?.sampleRate !== audio.sampleRate) {
        hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return hiss;
}

function makeFuzz(audio) {
    const fuzz = audio.createWaveShaper();
    fuzz.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i - 128) / 128 * 6) * 0.35);
    return fuzz;
}
