// Game sounds, synthesised with Web Audio: no sound files to download.
// Phones only allow audio after a tap, and every sound here follows one.
// Music: "The Old Tower Inn" by RandomMind, CC0
// (opengameart.org/content/medieval-the-old-tower-inn).
import track from './art/music-old-tower-inn.mp3';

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
      // A soft knock on old wood.
      noise(a, t, { length: 0.05, cutoff: 1100, to: 400, volume: 0.22 });
      tone(a, t, {
        freq: 190,
        to: 140,
        length: 0.07,
        type: 'triangle',
        volume: 0.14,
      });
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
const MUSIC_VOLUME = 0.35;

export function musicOn(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== 'off';
  } catch {
    return true;
  }
}

/**
 * Two backgrounds: the music on menus and pop-ups, and inside a room, no
 * music, only wind and a low, tense hum with a slow, distant heartbeat.
 */
export type Scene = 'music' | 'room';

let scene: Scene = 'music';
let started = false;
let player: HTMLAudioElement | null = null;
let room: {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  timer: number;
} | null = null;

function startRoom() {
  if (room) return;
  const a = engine();
  if (!a) return;
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, a.currentTime);
  gain.gain.exponentialRampToValueAtTime(1, a.currentTime + 2.5);
  gain.connect(a.destination);
  const sources: AudioScheduledSourceNode[] = [];

  // Wind: noise through a slowly moving band.
  const buffer = a.createBuffer(1, a.sampleRate * 4, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = a.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 420;
  band.Q.value = 0.8;
  const gust = a.createOscillator();
  const depth = a.createGain();
  gust.frequency.value = 0.07;
  depth.gain.value = 260;
  gust.connect(depth).connect(band.frequency);
  const windLevel = a.createGain();
  windLevel.gain.value = 0.05;
  noise.connect(band).connect(windLevel).connect(gain);
  sources.push(noise, gust);

  // The hum: two low tones a little out of tune, slowly swelling.
  const swell = a.createOscillator();
  const swellDepth = a.createGain();
  swell.frequency.value = 0.05;
  swellDepth.gain.value = 0.012;
  const humLevel = a.createGain();
  humLevel.gain.value = 0.02;
  swell.connect(swellDepth).connect(humLevel.gain);
  for (const freq of [55, 58.3]) {
    const osc = a.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(humLevel);
    sources.push(osc);
  }
  humLevel.connect(gain);
  sources.push(swell);
  sources.forEach((s) => s.start());

  // A slow, distant heartbeat every few seconds.
  const timer = window.setInterval(() => {
    if (Math.random() < 0.6) {
      const t = a.currentTime + 0.05;
      tone(a, t, { freq: 62, to: 45, length: 0.22, volume: 0.09 });
      tone(a, t + 0.28, { freq: 58, to: 42, length: 0.2, volume: 0.06 });
    }
  }, 3200);
  room = { gain, sources, timer };
}

function stopRoom() {
  if (!room || !ctx) return;
  const { gain, sources, timer } = room;
  window.clearInterval(timer);
  gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4);
  window.setTimeout(() => {
    sources.forEach((s) => s.stop());
    gain.disconnect();
  }, 2000);
  room = null;
}

/** Fades the music in or out over about a second. */
function fadeMusic(to: number) {
  if (!player) return;
  const target = player;
  if (to > 0 && target.paused) {
    target.volume = 0;
    void target.play().catch(() => undefined);
  }
  const from = target.volume;
  const begun = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - begun) / 1000);
    target.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(step);
    else if (to === 0) target.pause();
  };
  requestAnimationFrame(step);
}

function apply() {
  if (!started || !musicOn()) {
    fadeMusic(0);
    stopRoom();
    return;
  }
  if (scene === 'music') {
    stopRoom();
    fadeMusic(MUSIC_VOLUME);
  } else {
    fadeMusic(0);
    startRoom();
  }
}

/** Switches between menu music and the sound of the room. */
export function setScene(next: Scene) {
  if (next === scene) return;
  scene = next;
  apply();
}

/** Starts the background (on the first tap: phones allow audio only after one). */
export function startMusic() {
  if (started) return;
  started = true;
  if (!player) {
    player = new Audio(track);
    player.loop = true;
    player.volume = 0;
  }
  apply();
}

export function setMusicOn(on: boolean) {
  try {
    localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
  apply();
}
