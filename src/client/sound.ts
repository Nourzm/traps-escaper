// Game sounds and music. Phones only allow audio after a tap, and every sound
// here follows one.
//
// Recordings, all CC0 (see README, Credits):
// - "The Old Tower Inn" by RandomMind: the menu music.
// - "Loopable Dungeon Ambience" by JaggedStone: the sound inside a room.
// - Kenney's "50 RPG sound effects": steps, coins, book, page and creak.
// - Kenney's "85 Short music jingles" (pizzicato): winning, losing a heart, losing.
// The glow, wading and pouring have no recording and are made in code.
// All recordings are MP3, which every phone plays (older iPhones don't play OGG).
import track from './art/music-old-tower-inn.mp3';
import coin1 from './sfx/coin-1.mp3';
import coin2 from './sfx/coin-2.mp3';
import creak from './sfx/creak.mp3';
import hurt from './sfx/hurt.mp3';
import lose from './sfx/lose.mp3';
import page1 from './sfx/page-1.mp3';
import page2 from './sfx/page-2.mp3';
import ambience from './sfx/room-ambience.mp3';
import step1 from './sfx/step-1.mp3';
import step2 from './sfx/step-2.mp3';
import step3 from './sfx/step-3.mp3';
import step4 from './sfx/step-4.mp3';
import step5 from './sfx/step-5.mp3';
import tap from './sfx/tap.mp3';
import win from './sfx/win.mp3';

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
    loadSamples(ctx);
    return ctx;
  } catch {
    return null;
  }
}

function audio(): AudioContext | null {
  return soundOn() ? engine() : null;
}

/* ---------- Recorded sounds ---------- */

/** Each sound and its recordings; one is picked at random each time. */
const FILES: Partial<Record<Sound, { urls: string[]; volume: number }>> = {
  tap: { urls: [tap], volume: 0.7 },
  step: { urls: [step1, step2, step3, step4, step5], volume: 0.6 },
  coin: { urls: [coin1, coin2], volume: 0.8 },
  hit: { urls: [hurt], volume: 0.7 },
  death: { urls: [lose], volume: 0.8 },
  escape: { urls: [win], volume: 0.8 },
  swoosh: { urls: [page1, page2], volume: 0.6 },
};

const decoded = new Map<string, AudioBuffer>();
let loading = false;

/** Fetches and decodes every recording once, in the background. */
function loadSamples(a: AudioContext) {
  if (loading) return;
  loading = true;
  const urls = new Set([...Object.values(FILES).flatMap((f) => f.urls), creak]);
  for (const url of urls) {
    void fetch(url)
      .then((res) => res.arrayBuffer())
      .then((data) => a.decodeAudioData(data))
      .then((buffer) => decoded.set(url, buffer))
      .catch(() => undefined); // A missing sound just stays silent.
  }
}

function sample(a: AudioContext, url: string, at: number, volume: number) {
  const buffer = decoded.get(url);
  if (!buffer) return false;
  const src = a.createBufferSource();
  src.buffer = buffer;
  const gain = a.createGain();
  gain.gain.value = volume;
  src.connect(gain).connect(a.destination);
  src.start(at);
  return true;
}

/* ---------- Sounds made in code ---------- */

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

/** A burst of filtered noise: a splash, a crumble. */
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

export function play(sound: Sound) {
  if (away) return;
  const a = audio();
  if (!a) return;
  if (a.state !== 'running') {
    // Still waking up: play once it's awake, instead of into a sleeping engine.
    void a.resume().then(() => {
      if (a.state === 'running') playNow(a, sound);
    });
    return;
  }
  playNow(a, sound);
}

function playNow(a: AudioContext, sound: Sound) {
  const t = a.currentTime + 0.01;
  const file = FILES[sound];
  if (file) {
    const url = file.urls[Math.floor(Math.random() * file.urls.length)]!;
    if (sample(a, url, t, file.volume)) return;
  }
  switch (sound) {
    case 'tap':
      // The recording isn't ready yet (the very first taps): a short click instead.
      tone(a, t, { freq: 900, to: 500, length: 0.06, type: 'triangle', volume: 0.12 });
      break;
    case 'fall':
      // The floor gives way: a creak, then the short losing jingle.
      sample(a, creak, t, 0.8);
      sample(a, hurt, t + 0.35, 0.7);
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
    default:
      // A recording that hasn't loaded yet: stay quiet rather than guess.
      break;
  }
}

/* ---------- Music and the sound of the room ---------- */

const MUSIC_KEY = 'lat-music';
const MUSIC_VOLUME = 0.35;
const ROOM_VOLUME = 0.3;

export function musicOn(): boolean {
  try {
    return localStorage.getItem(MUSIC_KEY) !== 'off';
  } catch {
    return true;
  }
}

/**
 * The music plays the whole time; inside a room the dungeon's low wind and
 * dripping water join it, quietly.
 */
export type Scene = 'music' | 'room';

let scene: Scene = 'music';
let started = false;
let music: HTMLAudioElement | null = null;
let room: HTMLAudioElement | null = null;

const looping = (url: string) => {
  const el = new Audio(url);
  el.loop = true;
  el.volume = 0;
  return el;
};

/** Fades a background in or out over about a second. */
function fade(el: HTMLAudioElement | null, to: number) {
  if (!el) return;
  if (to > 0 && el.paused) void el.play().catch(() => undefined);
  const from = el.volume;
  const begun = performance.now();
  const step = () => {
    const k = Math.min(1, (performance.now() - begun) / 1000);
    el.volume = from + (to - from) * k;
    if (k < 1) requestAnimationFrame(step);
    else if (to === 0) el.pause();
  };
  requestAnimationFrame(step);
}

/** True while the game is out of sight: another app, a locked phone, or after Exit. */
let away = false;

/**
 * Stops every sound at once. No fade: phones freeze animation frames in the
 * background, so a fade would never finish and the music would play on.
 */
export function silence() {
  away = true;
  music?.pause();
  room?.pause();
  if (ctx?.state === 'running') void ctx.suspend();
}

/**
 * Called the moment a finger touches the game: wakes the sound up if the
 * phone kept it asleep (opened again after Exit, or the engine was made
 * before any tap and the phone held it suspended).
 */
export function wake() {
  if (away) comeBack();
  if (soundOn()) engine();
}

function comeBack() {
  if (!away) return;
  away = false;
  if (ctx?.state === 'suspended') void ctx.resume();
  apply();
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () =>
    document.hidden ? silence() : comeBack()
  );
  window.addEventListener('pagehide', silence);
  // Back from Exit while the page stayed alive.
  window.addEventListener('focus', () => {
    if (!document.hidden) comeBack();
  });
}

function apply() {
  const on = started && musicOn() && !away;
  fade(music, on ? MUSIC_VOLUME : 0);
  fade(room, on && scene === 'room' ? ROOM_VOLUME : 0);
}

/** Adds or removes the room's wind under the music. */
export function setScene(next: Scene) {
  if (next === scene) return;
  scene = next;
  apply();
}

/** Starts the background (on the first tap: phones allow audio only after one). */
export function startMusic() {
  if (started) {
    // The page tried on opening and the phone said no: this tap is the retry.
    if (musicOn() && music?.paused) apply();
    return;
  }
  started = true;
  music ??= looping(track);
  room ??= looping(ambience);
  engine(); // Start decoding the short sounds too.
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
