const STORAGE_KEY = 'app-sound-muted';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let ambientGain: GainNode | null = null;
let droneOsc1: OscillatorNode | null = null;
let droneOsc2: OscillatorNode | null = null;
let ambientTimer: number | null = null;
let ambientStep = 0;

let mutedState = readInitialMuted();
let ambientWanted = false;

function readInitialMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function getInitialSoundMuted(): boolean {
  return mutedState;
}

function ensureContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = mutedState ? 0 : 0.85;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended' && !mutedState) {
    ctx.resume().catch(() => {
      // Autoplay policies may keep context suspended until next user gesture
    });
  }
  return ctx;
}

export function unlockAudio(): void {
  if (mutedState) return;
  const c = ensureContext();
  if (c && c.state === 'suspended') {
    c.resume()
      .then(() => {
        if (ambientWanted && !mutedState) {
          ensureAmbientNodes();
        }
      })
      .catch(() => {
        // Ignore resume errors
      });
  } else if (c && ambientWanted && !mutedState) {
    ensureAmbientNodes();
  }
}

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 783.99, 1046.5];

function triggerAmbientNote(): void {
  if (mutedState || !ambientWanted) return;
  const c = ensureContext();
  if (!c || c.state !== 'running' || !ambientGain) return;
  // Slightly duck chime while speech synthesis is actively speaking
  const speaking = typeof window !== 'undefined' && window.speechSynthesis?.speaking;
  const peak = speaking ? 0.01 : 0.028;

  const freq = PENTATONIC_HZ[ambientStep % PENTATONIC_HZ.length];
  ambientStep += 1;

  const now = c.currentTime;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(peak, now + 0.08);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

  osc.connect(env);
  env.connect(ambientGain);
  osc.start(now);
  osc.stop(now + 2.5);
}

function ensureAmbientNodes(): void {
  if (mutedState || !ambientWanted) return;
  const c = ensureContext();
  if (!c || !masterGain || c.state !== 'running') return;

  const now = c.currentTime;
  if (!ambientGain) {
    ambientGain = c.createGain();
    ambientGain.gain.setValueAtTime(0.0001, now);

    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1350, now);

    ambientGain.connect(filter);
    filter.connect(masterGain);
  }

  ambientGain.gain.cancelScheduledValues(now);
  ambientGain.gain.setTargetAtTime(1, now, 0.45);

  if (!droneOsc1) {
    const droneGain = c.createGain();
    droneGain.gain.setValueAtTime(0.011, now);
    droneGain.connect(ambientGain);

    droneOsc1 = c.createOscillator();
    droneOsc1.type = 'sine';
    droneOsc1.frequency.setValueAtTime(261.63, now); // C4 warm pad
    droneOsc1.connect(droneGain);
    droneOsc1.start(now);

    droneOsc2 = c.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.setValueAtTime(392.0, now); // G4 fifth pad
    const drone2Gain = c.createGain();
    drone2Gain.gain.setValueAtTime(0.0045, now);
    droneOsc2.connect(drone2Gain);
    drone2Gain.connect(ambientGain);
    droneOsc2.start(now);
  }

  if (ambientTimer === null) {
    triggerAmbientNote();
    ambientTimer = window.setInterval(triggerAmbientNote, 2600);
  }
}

function teardownAmbientNodes(): void {
  if (ambientTimer !== null) {
    window.clearInterval(ambientTimer);
    ambientTimer = null;
  }
  if (ctx && ambientGain) {
    const now = ctx.currentTime;
    ambientGain.gain.cancelScheduledValues(now);
    ambientGain.gain.setTargetAtTime(0, now, 0.08);
  }
  const o1 = droneOsc1;
  const o2 = droneOsc2;
  droneOsc1 = null;
  droneOsc2 = null;
  if (o1 || o2) {
    window.setTimeout(() => {
      try {
        o1?.stop();
        o1?.disconnect();
      } catch {
        // Ignore already stopped
      }
      try {
        o2?.stop();
        o2?.disconnect();
      } catch {
        // Ignore already stopped
      }
    }, 260);
  }
}

export function setSoundMuted(muted: boolean): void {
  mutedState = muted;
  try {
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage access errors
  }

  if (typeof window !== 'undefined' && muted && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }

  if (ctx && masterGain) {
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.85, now, 0.04);
  }

  if (muted) {
    teardownAmbientNodes();
  } else {
    unlockAudio();
    if (ambientWanted) {
      ensureAmbientNodes();
    }
  }
}

export function startAmbientMusic(): void {
  ambientWanted = true;
  if (!mutedState) {
    unlockAudio();
    ensureAmbientNodes();
  }
}

export function stopAmbientMusic(): void {
  ambientWanted = false;
  teardownAmbientNodes();
}

function playTone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delay = 0
): void {
  if (mutedState) return;
  const c = ensureContext();
  if (!c || !masterGain) return;
  if (c.state === 'suspended') {
    c.resume().catch(() => {});
  }

  const start = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, start);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playClick(): void {
  playTone(540, 690, 0.045, 'triangle', 0.045);
}

export function playGrab(): void {
  playTone(210, 310, 0.065, 'sine', 0.05);
}

export function playPoke(): void {
  playTone(420, 620, 0.08, 'sine', 0.055);
}

export function playBounce(intensity = 0.4): void {
  const base = 180 + Math.min(1, Math.max(0, intensity)) * 120;
  playTone(base, base * 1.65, 0.14, 'sine', 0.06);
}

export function playDiscover(): void {
  playTone(523.25, 523.25, 0.11, 'sine', 0.055, 0);
  playTone(783.99, 783.99, 0.18, 'sine', 0.055, 0.075);
}

export function playQuizResult(correct: boolean): void {
  if (correct) {
    playTone(523.25, 523.25, 0.12, 'triangle', 0.06, 0);
    playTone(659.25, 659.25, 0.12, 'triangle', 0.06, 0.08);
    playTone(783.99, 783.99, 0.22, 'triangle', 0.065, 0.16);
  } else {
    playTone(311.13, 246.94, 0.18, 'triangle', 0.055, 0);
  }
}

export function playCelebrate(): void {
  playTone(523.25, 523.25, 0.12, 'sine', 0.06, 0);
  playTone(659.25, 659.25, 0.12, 'sine', 0.06, 0.08);
  playTone(783.99, 783.99, 0.12, 'sine', 0.06, 0.16);
  playTone(1046.5, 1046.5, 0.28, 'sine', 0.07, 0.24);
}
