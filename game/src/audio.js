// Gentle WebAudio feedback sounds. No audio files: every sound is a short
// oscillator envelope created on the first user gesture.

let audioContext = null;

function ensureContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, startOffset, duration, type = "sine", volume = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** A bright two-note chime when a difference is found. */
export function playFoundChime() {
  tone(880, 0, 0.22);
  tone(1318, 0.09, 0.3);
}

/** A soft low thud for a wrong click. */
export function playWrongThud() {
  tone(164, 0, 0.22, "triangle", 0.14);
  tone(123, 0.05, 0.26, "triangle", 0.1);
}

/** A little arpeggio for clearing a level. */
export function playLevelFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.12, 0.4, "sine", 0.13));
}

/** A sparkle when a hint is spent. */
export function playHintSparkle() {
  tone(1568, 0, 0.18, "sine", 0.08);
  tone(2093, 0.07, 0.22, "sine", 0.07);
}
