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
  | 'pour'
  | 'swoosh';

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

/** The shared audio engine, created on the first tap. */
function engine(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function audio(): AudioContext | null {
  return soundOn() ? engine() : null;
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
function pluck(
  a: AudioContext,
  at: number,
  freq: number,
  volume: number,
  out: AudioNode = a.destination
) {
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
  src.connect(filter).connect(gain).connect(out);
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
    case 'swoosh':
      noise(a, t, { length: 0.45, cutoff: 3000, to: 400, volume: 0.12 });
      pluck(a, t + 0.12, LYRE[3]!, 0.12);
      pluck(a, t + 0.2, LYRE[2]! * 2, 0.08);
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

/* ---------- Music and wind ---------- */

const MUSIC_KEY = 'lat-music';

export function musicOn(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** D Dorian, the old Greek-sounding mode, across two octaves. */
const MODE = [
  146.83, 164.81, 174.61, 196, 220, 246.94, 261.63, 293.66, 329.63, 349.23, 392,
];

let music: {
  gain: GainNode;
  timer: number;
  sources: AudioScheduledSourceNode[];
} | null = null;

/**
 * Starts the background loop: a lyre wandering slowly through the mode, a
 * low drone, and wind. It runs quietly under the game until switched off.
 */
export function startMusic() {
  if (music || !musicOn()) return;
  const a = engine();
  if (!a) return;
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(1, a.currentTime + 3);
  gain.connect(a.destination);
  const sources: AudioScheduledSourceNode[] = [];

  // The drone: D and A, very low and soft.
  for (const freq of [73.42, 110]) {
    const osc = a.createOscillator();
    const level = a.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    level.gain.value = 0.025;
    osc.connect(level).connect(gain);
    osc.start();
    sources.push(osc);
  }

  // Wind: noise through a slowly moving band, rising and falling.
  const seconds = 4;
  const buffer = a.createBuffer(1, a.sampleRate * seconds, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const wind = a.createBufferSource();
  wind.buffer = buffer;
  wind.loop = true;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 500;
  band.Q.value = 0.7;
  const gust = a.createOscillator();
  const gustDepth = a.createGain();
  gust.frequency.value = 0.07;
  gustDepth.gain.value = 300;
  gust.connect(gustDepth).connect(band.frequency);
  const windLevel = a.createGain();
  windLevel.gain.value = 0.035;
  wind.connect(band).connect(windLevel).connect(gain);
  wind.start();
  gust.start();
  sources.push(wind, gust);

  // The lyre: one note every beat or two, stepping around the mode.
  let at = a.currentTime + 1;
  let step = 4;
  const beat = 0.62;
  const timer = window.setInterval(() => {
    while (at < a.currentTime + 2) {
      if (Math.random() < 0.78) {
        step = Math.max(
          0,
          Math.min(
            MODE.length - 1,
            step + [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]!
          )
        );
        pluck(a, at, MODE[step]!, 0.09, gain);
        // Now and then a fifth below, like a second string.
        if (Math.random() < 0.25 && step >= 4)
          pluck(a, at, MODE[step - 4]!, 0.05, gain);
      }
      at += beat * (Math.random() < 0.3 ? 2 : 1);
    }
  }, 500);
  music = { gain, timer, sources };
}

export function setMusicOn(on: boolean) {
  try {
    localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
  if (on) {
    startMusic();
    return;
  }
  if (!music || !ctx) return;
  const { gain, timer, sources } = music;
  window.clearInterval(timer);
  gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3);
  window.setTimeout(() => {
    sources.forEach((s) => s.stop());
    gain.disconnect();
  }, 1500);
  music = null;
}
