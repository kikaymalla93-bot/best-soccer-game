// Tiny WebAudio sound kit for Kampung Cup Soccer: kicks, the post,
// the referee whistle and a little goal cheer, all synthesised so the
// game ships with no audio files and never touches the network.
let context = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!context) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    context = new AudioCtor();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

function tone(freq, seconds, type, gain, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function soundKick(power) {
  tone(90 + power * 0.08, 0.12, "sine", 0.25, 45);
}

export function soundPost() {
  tone(1180, 0.35, "triangle", 0.16, 940);
}

export function soundWhistle(long) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const seconds = long ? 0.9 : 0.28;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  osc.type = "square";
  osc.frequency.value = 2350;
  lfo.frequency.value = 38;
  lfoGain.gain.value = 420;
  lfo.connect(lfoGain).connect(osc.frequency);
  amp.gain.setValueAtTime(0.07, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  lfo.start();
  osc.stop(ctx.currentTime + seconds);
  lfo.stop(ctx.currentTime + seconds);
}

export function soundGoal() {
  // A rising three-note cheer with a noisy crowd swell under it.
  [523, 659, 784, 1047].forEach((freq, i) => {
    setTimeout(() => tone(freq, 0.32, "triangle", 0.2), i * 110);
  });
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.5;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.18);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
  noise.connect(filter).connect(amp).connect(ctx.destination);
  noise.start();
}
