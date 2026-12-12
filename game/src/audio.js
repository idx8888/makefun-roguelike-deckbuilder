// Tiny synthesized sound effects for Glimmerdeep: no audio files, just the Web Audio
// oscillator, so the game loads nothing over the network. Silent until the first
// click or keypress, when the browser allows audio to start.
let context = null;

export function ensureAudio() {
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
  } catch {
    context = null;
  }
}

function blip(freq, dur, type, gain) {
  if (!context) return;
  try {
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, context.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, context.currentTime + dur);
    osc.connect(amp);
    amp.connect(context.destination);
    osc.start();
    osc.stop(context.currentTime + dur);
  } catch {
    // Sound is garnish; a failed blip never breaks the game.
  }
}

export const sfx = {
  play: () => blip(520, 0.09, 'triangle', 0.12),
  hit: () => blip(180, 0.12, 'sawtooth', 0.1),
  block: () => blip(300, 0.08, 'sine', 0.1),
  draw: () => blip(700, 0.05, 'sine', 0.07),
  turn: () => blip(440, 0.1, 'triangle', 0.1),
  win: () => { blip(523, 0.15, 'triangle', 0.12); setTimeout(() => blip(784, 0.2, 'triangle', 0.12), 120); },
  lose: () => blip(140, 0.4, 'sawtooth', 0.1),
  click: () => blip(600, 0.04, 'sine', 0.06),
};
