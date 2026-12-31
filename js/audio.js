// Sound effects, made in the browser with Web Audio. There are no sound files.

class SoundManager {
    constructor() {
        this.audioCtx = null;
        this.isMuted = false;
    }

    init() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume();
        }
    }
    
    setMuted(muted) {
        this.isMuted = muted;
    }

    playPop(isHuman, atomCount, threshold) {
        if (!this.audioCtx || this.isMuted) return;
        
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        osc.type = 'sine';
        
        // Pitch Logic based on "closeness to capacity":
        const gap = threshold - atomCount;
        const baseMaxFreq = isHuman ? 850 : 600;
        let targetFreq = baseMaxFreq - (gap * 50);
        if(targetFreq < 100) targetFreq = 100;
        
        osc.frequency.setValueAtTime(targetFreq, this.audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(targetFreq * 0.8, this.audioCtx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.3, this.audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx.currentTime + 0.1);

        osc.start();
        osc.stop(this.audioCtx.currentTime + 0.1);
    }

    playExplosion() {
        if (!this.audioCtx || this.isMuted) return;
        const t = this.audioCtx.currentTime;

        // 1. Low Frequency Impact (Thud)
        const osc = this.audioCtx.createOscillator();
        const oscGain = this.audioCtx.createGain();
        osc.connect(oscGain);
        oscGain.connect(this.audioCtx.destination);

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.3);
        
        oscGain.gain.setValueAtTime(0.5, t);
        oscGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
        
        osc.start(t);
        osc.stop(t + 0.3);

        // 2. Noise Burst (Rumble)
        const bufferSize = this.audioCtx.sampleRate * 0.4; 
        const buffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.audioCtx.createBufferSource();
        noise.buffer = buffer;
        
        const noiseFilter = this.audioCtx.createBiquadFilter();
        noiseFilter.type = 'lowpass';
        noiseFilter.frequency.setValueAtTime(800, t);
        noiseFilter.frequency.exponentialRampToValueAtTime(100, t + 0.3);
        
        const noiseGain = this.audioCtx.createGain();
        noiseGain.gain.setValueAtTime(0.3, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);

        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        noiseGain.connect(this.audioCtx.destination);
        
        noise.start(t);
    }

    playElimination(isHuman) {
        if (!this.audioCtx || this.isMuted) return;
        const t = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);

        if (isHuman) {
            const notes = [523.25, 392.00, 311.13, 261.63];
            const duration = 0.15;
            notes.forEach((freq, i) => {
                const noteOsc = this.audioCtx.createOscillator();
                const noteGain = this.audioCtx.createGain();
                noteOsc.connect(noteGain);
                noteGain.connect(this.audioCtx.destination);
                noteOsc.type = 'sine';
                noteOsc.frequency.value = freq;
                noteGain.gain.setValueAtTime(0.2, t + i * duration);
                noteGain.gain.exponentialRampToValueAtTime(0.01, t + i * duration + duration);
                noteOsc.start(t + i * duration);
                noteOsc.stop(t + i * duration + duration);
            });
        } else {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, t);
            osc.frequency.exponentialRampToValueAtTime(50, t + 0.4);
            gain.gain.setValueAtTime(0.15, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
            osc.start(t);
            osc.stop(t + 0.4);
        }
    }

    playWin() {
        if (!this.audioCtx || this.isMuted) return;
        const notes = [523.25, 659.25, 783.99, 1046.50]; 
        let time = this.audioCtx.currentTime;
        notes.forEach((note, i) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.type = 'sine';
            osc.frequency.value = note;
            gain.gain.setValueAtTime(0.2, time + i * 0.1);
            gain.gain.exponentialRampToValueAtTime(0.01, time + i * 0.1 + 0.4);
            osc.start(time + i * 0.1);
            osc.stop(time + i * 0.1 + 0.4);
        });
    }
}

export const soundManager = new SoundManager();
