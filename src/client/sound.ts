// Game sounds, synthesised with Web Audio: no sound files to download.
// Phones only allow audio after a tap, and every sound here follows one.

export type Sound =
  | 'tap'
  | 'step'
  | 'coin'
  | 'wade'
  | 'glow'
  | 'hit'
  | 'fall'
  | 'death'
  | 'escape'
  | 'pour';

const KEY = 'lat-sound';
let ctx: AudioContext | null = null;

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
}

function audio(): AudioContext | null {
  if (!soundOn()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One note: a wave that fades out, optionally sliding to another pitch. */
function tone(
  a: AudioContext,
  at: number,
  {
    freq,
    to,
    length,
    type = 'sine',
    volume = 0.2,
  }: {
    freq: number;
    to?: number;
    length: number;
    type?: OscillatorType;
    volume?: number;
  }
) {
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(a.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** A burst of filtered noise: footsteps on stone, a splash, a crumble. */
function noise(
  a: AudioContext,
  at: number,
  {
    length,
    cutoff,
    volume = 0.25,
    to,
  }: { length: number; cutoff: number; volume?: number; to?: number }
) {
  const buffer = a.createBuffer(
    1,
    Math.ceil(a.sampleRate * length),
    a.sampleRate
  );
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, at);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = a.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(at);
}

/** Notes of an old Greek-sounding scale (D, E, G, A); each tap picks one. */
const LYRE = [293.66, 329.63, 392, 440];
const strings = new Map<number, AudioBuffer>();

/**
 * A plucked string (Karplus-Strong): a burst of noise fed round a short delay
 * loop that softens each pass, like a string settling after it is plucked.
 */
function pluck(a: AudioContext, at: number, freq: number, volume: number) {
  let buffer = strings.get(freq);
  if (!buffer) {
    const length = Math.ceil(a.sampleRate * 0.9);
    buffer = a.createBuffer(1, length, a.sampleRate);
    const out = buffer.getChannelData(0);
    const period = Math.round(a.sampleRate / freq);
    for (let i = 0; i < period; i++) out[i] = Math.random() * 2 - 1;
    for (let i = period; i < length; i++) {
      out[i] =
        0.996 *
        0.5 *
        (out[i - period]! + out[i - period - 1 >= 0 ? i - period - 1 : 0]!);
    }
    strings.set(freq, buffer);
  }
  const src = a.createBufferSource();
  src.buffer = buffer;
  // Take off the scratchy top, like gut strings.
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 2600;
  const gain = a.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
  src.connect(filter).connect(gain).connect(a.destination);
  src.start(at);
}

export function play(sound: Sound) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  switch (sound) {
    case 'tap':
      // A plucked lyre string over a soft tap on stone.
      pluck(a, t, LYRE[Math.floor(Math.random() * LYRE.length)]!, 0.22);
      noise(a, t, { length: 0.04, cutoff: 500, volume: 0.12 });
      break;
    case 'step':
      noise(a, t, { length: 0.09, cutoff: 700, volume: 0.35 });
      tone(a, t, { freq: 110, to: 70, length: 0.08, volume: 0.15 });
      break;
    case 'coin':
      tone(a, t, { freq: 988, length: 0.09, type: 'square', volume: 0.08 });
      tone(a, t + 0.08, {
        freq: 1319,
        length: 0.22,
        type: 'square',
        volume: 0.08,
      });
      break;
    case 'wade':
      noise(a, t, { length: 0.3, cutoff: 1400, to: 300, volume: 0.25 });
      tone(a, t + 0.05, { freq: 300, to: 520, length: 0.12, volume: 0.1 });
      break;
    case 'glow':
      tone(a, t, {
        freq: 220,
        to: 233,
        length: 0.35,
        type: 'triangle',
        volume: 0.07,
      });
      break;
    case 'hit':
      noise(a, t, { length: 0.25, cutoff: 2000, to: 200, volume: 0.3 });
      tone(a, t, {
        freq: 330,
        to: 110,
        length: 0.35,
        type: 'sawtooth',
        volume: 0.12,
      });
      break;
    case 'fall':
      noise(a, t, { length: 0.6, cutoff: 1800, to: 120, volume: 0.35 });
      tone(a, t, {
        freq: 400,
        to: 60,
        length: 0.6,
        type: 'triangle',
        volume: 0.15,
      });
      break;
    case 'death':
      [392, 349, 311, 233].forEach((f, i) =>
        tone(a, t + i * 0.22, {
          freq: f,
          length: 0.4,
          type: 'triangle',
          volume: 0.16,
        })
      );
      break;
    case 'escape':
      [523, 659, 784, 1047].forEach((f, i) =>
        tone(a, t + i * 0.11, {
          freq: f,
          length: i === 3 ? 0.5 : 0.16,
          type: 'square',
          volume: 0.08,
        })
      );
      break;
    case 'pour':
      for (let i = 0; i < 4; i++) {
        tone(a, t + i * 0.07, {
          freq: 260 + i * 90,
          to: 420 + i * 90,
          length: 0.08,
          volume: 0.1,
        });
      }
      noise(a, t, { length: 0.35, cutoff: 900, volume: 0.15 });
      break;
  }
}
