// Tiny synthesized soundscape: no audio files, everything is WebAudio.
// A soft room tone of ticking, clicks with weight, and a chime when a lock
// gives way. Sound starts on the first interaction (browser autoplay rules)
// and can be muted from the header.

let context = null;
let muted = false;
let tickTimer = null;

export function setMuted(value) {
  muted = value;
  if (muted && tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (muted) return null;
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    startTicking();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(frequency, seconds, type = 'sine', gainValue = 0.08, when = 0) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

function startTicking() {
  if (tickTimer || muted) return;
  let high = false;
  tickTimer = setInterval(() => {
    if (muted || !context) return;
    high = !high;
    tone(high ? 1900 : 1500, 0.03, 'square', 0.012);
  }, 1000);
}

export function playClick() {
  tone(620, 0.07, 'triangle', 0.06);
}

export function playThunk() {
  tone(120, 0.18, 'sine', 0.16);
  tone(70, 0.24, 'sine', 0.12, 0.02);
}

export function playBuzz() {
  tone(140, 0.22, 'sawtooth', 0.05);
  tone(118, 0.22, 'sawtooth', 0.05, 0.02);
}

export function playChime() {
  tone(784, 0.35, 'sine', 0.09);
  tone(1175, 0.45, 'sine', 0.08, 0.12);
  tone(1568, 0.6, 'sine', 0.06, 0.24);
}

export function playPower() {
  tone(196, 0.5, 'triangle', 0.1);
  tone(392, 0.5, 'triangle', 0.08, 0.1);
  tone(587, 0.7, 'sine', 0.08, 0.2);
}

export function playEscape() {
  [523, 659, 784, 1047].forEach((note, index) => tone(note, 0.7, 'triangle', 0.09, index * 0.16));
}
