// Tiny synthesized sound board: no audio files, just WebAudio oscillators.
// Sounds are created lazily on the first user gesture so the page never
// autoplays, and the whole board can be muted from the controls.

export function createSoundBoard() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (context) return context;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
    return context;
  }

  function tone(frequency, seconds, delay, type, volume) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    const startAt = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + seconds + 0.02);
  }

  return {
    // A soft paw-step tick while walking.
    step() {
      tone(520, 0.05, 0, "sine", 0.03);
    },
    // A dull thud for walking into a wall, so a dead end is felt at once.
    bump() {
      tone(140, 0.12, 0, "triangle", 0.08);
    },
    // A bright two-note chime when a collectible is picked up.
    collect() {
      tone(880, 0.12, 0, "sine", 0.07);
      tone(1318, 0.18, 0.09, "sine", 0.07);
    },
    // A little sparkle when the golden hint route appears.
    hint() {
      tone(1046, 0.1, 0, "sine", 0.05);
      tone(1568, 0.16, 0.08, "sine", 0.05);
    },
    // A short fanfare arpeggio on reaching the exit.
    win() {
      [523, 659, 784, 1046].forEach((note, i) => tone(note, 0.22, i * 0.11, "triangle", 0.08));
    },
    toggleMuted() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
