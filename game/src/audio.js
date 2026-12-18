// audio.js — tiny WebAudio harbour sounds, synthesized, no files, no network.
let ctx = null;
function ensureCtx() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type = "sine", gain = 0.08) {
  const c = ensureCtx(); if (!c) return;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  osc.connect(g).connect(c.destination);
  osc.start(c.currentTime + at); osc.stop(c.currentTime + at + dur + 0.02);
}
export const sfx = {
  deal() { tone(520, 0, 0.09, "triangle"); tone(660, 0.07, 0.09, "triangle"); tone(780, 0.14, 0.12, "triangle"); },
  play() { tone(340, 0, 0.08, "triangle", 0.1); tone(210, 0.03, 0.1, "sine", 0.07); },
  trump() { tone(880, 0, 0.16, "square", 0.045); tone(1174, 0.09, 0.2, "square", 0.04); },
  trickWin() { tone(659, 0, 0.14); tone(988, 0.1, 0.22); },
  trickLose() { tone(392, 0, 0.16); tone(262, 0.11, 0.24); },
  exact() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle", 0.09)); },
  miss() { tone(220, 0, 0.3, "sawtooth", 0.035); tone(174, 0.16, 0.4, "sawtooth", 0.03); },
  fanfare() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.14, 0.42, "triangle", 0.1)); },
};
