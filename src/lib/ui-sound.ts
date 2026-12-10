/**
 * Interface sounds
 * ==========================================================================
 * Two tiny sounds, synthesised with the Web Audio API (no audio files):
 *   click  a soft, muted "tap" (like a key on a quiet keyboard)
 *   hover  an almost inaudible tick when the pointer moves onto one
 *
 * Browsers only allow audio after the first click or key press, so hover
 * ticks start after the learner's first interaction. Learners can turn
 * sounds off with the speaker button in the top bar (saved per browser).
 */
const KEY = "pa:sound";
let ctx: AudioContext | null = null;

export function soundEnabled() {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}

export function setSoundEnabled(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage blocked */ }
  window.dispatchEvent(new Event("pa-sound"));
}

function audio(create: boolean) {
  if (!ctx && create) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx?.state === "suspended" && create) void ctx.resume();
  return ctx;
}

/** A short pitched blip with a fast attack and exponential fade. */
function blip(a: AudioContext, from: number, to: number, dur: number, peak: number, type: OscillatorType) {
  const t = a.currentTime;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Call on the first click or key press anywhere, so hover ticks can play. */
export function unlockAudio() {
  if (soundEnabled()) audio(true);
}

let noise: AudioBuffer | null = null;
/** A short burst of white noise, made once and reused. */
function noiseBuffer(a: AudioContext) {
  if (!noise || noise.sampleRate !== a.sampleRate) {
    noise = a.createBuffer(1, Math.floor(a.sampleRate * 0.03), a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  }
  return noise;
}

export function playClick() {
  if (!soundEnabled()) return;
  const a = audio(true);
  if (!a) return;
  const t = a.currentTime;
  // the "tap": filtered noise, very short
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const band = a.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = 3200;
  band.Q.value = 0.9;
  const g = a.createGain();
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
  src.connect(band).connect(g).connect(a.destination);
  src.start(t);
  // a little low "body" under it so it doesn't sound thin
  blip(a, 340, 180, 0.045, 0.03, "sine");
}

export function playHover() {
  if (!soundEnabled()) return;
  const a = audio(false); // never start audio from a hover
  if (a?.state === "running") blip(a, 2300, 2100, 0.022, 0.01, "sine");
}
