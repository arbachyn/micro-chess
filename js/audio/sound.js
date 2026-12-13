/* SOUND — one soft "tick" used for taps, moves and game end. Moved as-is from the
 * original single file; mute state is the only thing that changed place. */
import { store, KEYS } from '../storage.js';

let audioContext = null;

function unlockAudio() {
  if (!audioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try { audioContext = new AudioContextClass(); } catch (e) { return; }
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}

export function initAudio() {
  document.addEventListener('pointerdown', unlockAudio, { passive: true });
  document.addEventListener('keydown', unlockAudio, { once: true });
}

export const isMuted = () => store.get(KEYS.muted) === '1';
export const toggleMute = () => store.set(KEYS.muted, isMuted() ? '0' : '1');

export function sound() {
  if (isMuted()) return;
  unlockAudio();
  const ctx = audioContext;
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime, filter = ctx.createBiquadFilter(), master = ctx.createGain();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2500, now);
  filter.frequency.exponentialRampToValueAtTime(1200, now + 0.03);
  filter.Q.setValueAtTime(0.55, now);
  master.gain.setValueAtTime(0.54, now);
  filter.connect(master);
  master.connect(ctx.destination);

  // Noise burst
  const duration = 0.026;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const fade = 1 - i / samples.length;
    samples[i] = (Math.random() * 2 - 1) * fade * fade;
  }
  const noise = ctx.createBufferSource(), noiseGain = ctx.createGain();
  noise.buffer = buffer;
  noiseGain.gain.setValueAtTime(0.0001, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.12, now + 0.002);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  noise.connect(noiseGain);
  noiseGain.connect(filter);
  noise.start(now);
  noise.stop(now + duration);

  // Sine tick
  const tick = ctx.createOscillator(), tickGain = ctx.createGain();
  tick.type = 'sine';
  tick.frequency.setValueAtTime(520, now);
  tick.frequency.exponentialRampToValueAtTime(430, now + 0.028);
  tickGain.gain.setValueAtTime(0.0001, now);
  tickGain.gain.exponentialRampToValueAtTime(0.035, now + 0.002);
  tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
  tick.connect(tickGain);
  tickGain.connect(filter);
  tick.start(now);
  tick.stop(now + 0.031);
}
