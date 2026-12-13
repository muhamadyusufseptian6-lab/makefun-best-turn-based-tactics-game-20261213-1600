// Synthesised sound: no audio files. A bell with real harmonics, soft hits,
// a healing chime. Starts on the first user gesture, M mutes.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  step: () => tone(180, 0.05, 'triangle', 0.03),
  hit: () => { tone(140, 0.16, 'square', 0.09, 70); tone(900, 0.06, 'sawtooth', 0.04, 300); },
  crit: () => { tone(1200, 0.2, 'sawtooth', 0.08, 2400); tone(160, 0.25, 'square', 0.1, 60); },
  miss: () => tone(700, 0.14, 'sine', 0.05, 1100),
  heal: () => { tone(880, 0.25, 'sine', 0.07); tone(1320, 0.35, 'sine', 0.06, null, 0.09); },
  nova: () => { tone(90, 0.5, 'sawtooth', 0.12, 40); tone(1500, 0.3, 'square', 0.05, 200); },
  death: () => tone(320, 0.5, 'triangle', 0.09, 60),
  toll: () => { // the ninth bell: fundamental + inharmonic partials
    for (const [f, g, d] of [[196, 0.16, 2.4], [392, 0.1, 1.8], [587, 0.07, 1.3], [823, 0.05, 0.9], [1175, 0.03, 0.6]])
      tone(f, d, 'sine', g);
  },
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.09, null, i * 0.17)),
};
