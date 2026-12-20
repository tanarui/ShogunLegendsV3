// Lightweight Web Audio API Synthesizer for crisp arcade/anime battle & cozy village SFX!
// Zero external audio files required — fails silently if muted or blocked by browser autoplay policy.

let audioCtx = null;
let muted = false;

export const isSoundMuted = () => muted;
export const toggleSoundMuted = () => {
  muted = !muted;
  return muted;
};

const getCtx = () => {
  if (muted || typeof window === 'undefined') return null;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  } catch {
    return null;
  }
};

const playTone = (ctx, freq, startOffset, duration, type = 'triangle', gainPeak = 0.12, endFreq = null) => {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
};

export const playSoundFx = (soundType) => {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    switch (soundType) {
      case 'attack':
        // Quick katana whoosh + crisp impact
        playTone(ctx, 540, 0, 0.09, 'sawtooth', 0.09, 140);
        playTone(ctx, 220, 0.05, 0.11, 'square', 0.08, 90);
        break;
      case 'crit':
        // Heavy anime crit slash + bright chime
        playTone(ctx, 780, 0, 0.12, 'sawtooth', 0.13, 120);
        playTone(ctx, 1046, 0.06, 0.18, 'triangle', 0.14, 1568);
        break;
      case 'skill':
        // Magical surge
        playTone(ctx, 330, 0, 0.12, 'triangle', 0.11, 660);
        playTone(ctx, 523, 0.08, 0.16, 'sine', 0.12, 987);
        break;
      case 'heal':
        // Sparkling ascending chime
        playTone(ctx, 523, 0, 0.12, 'sine', 0.1);
        playTone(ctx, 659, 0.08, 0.12, 'sine', 0.1);
        playTone(ctx, 784, 0.16, 0.22, 'sine', 0.11);
        break;
      case 'guard':
        // Shield clank
        playTone(ctx, 320, 0, 0.1, 'square', 0.08, 260);
        playTone(ctx, 480, 0.03, 0.14, 'triangle', 0.09, 440);
        break;
      case 'chancestep':
        // Hype bonus-turn double fanfare!
        playTone(ctx, 587, 0, 0.11, 'triangle', 0.13);
        playTone(ctx, 880, 0.09, 0.14, 'triangle', 0.14);
        playTone(ctx, 1175, 0.18, 0.24, 'sine', 0.15);
        break;
      case 'linkup':
        // Heroic buddy combo chord!
        playTone(ctx, 440, 0, 0.12, 'triangle', 0.11);
        playTone(ctx, 554, 0.07, 0.14, 'triangle', 0.12);
        playTone(ctx, 659, 0.14, 0.22, 'triangle', 0.13);
        break;
      case 'victory':
        // Celebratory victory fanfare!
        playTone(ctx, 523, 0, 0.12, 'triangle', 0.13);
        playTone(ctx, 659, 0.11, 0.12, 'triangle', 0.13);
        playTone(ctx, 784, 0.22, 0.14, 'triangle', 0.14);
        playTone(ctx, 1046, 0.35, 0.38, 'triangle', 0.16);
        break;
      case 'defeat':
        playTone(ctx, 330, 0, 0.2, 'sawtooth', 0.08, 260);
        playTone(ctx, 247, 0.2, 0.32, 'sawtooth', 0.08, 185);
        break;
      case 'cozy':
        // Warm koto / bell chime for village harvest, tea & peaceful invite
        playTone(ctx, 587, 0, 0.14, 'sine', 0.09);
        playTone(ctx, 880, 0.09, 0.22, 'sine', 0.09);
        break;
      case 'click':
      default:
        playTone(ctx, 620, 0, 0.05, 'sine', 0.06, 760);
        break;
    }
  } catch {
    // Ignore audio errors
  }
};
