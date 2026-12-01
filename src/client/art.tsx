import type { Element, Hero as HeroType, TrapKind } from '../shared/game';

// Original dungeon art, drawn inline as SVG so nothing has to load.
// Gradient ids are fixed per icon (and per colour variant): repeated copies share them.

/** The way out: a plank door in a stone arch, light spilling under it. */
export const Door = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="dr-wood" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#6b4220" />
        <stop offset="0.5" stopColor="#8f5d2e" />
        <stop offset="1" stopColor="#5c3818" />
      </linearGradient>
      <linearGradient id="dr-stone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8d8479" />
        <stop offset="1" stopColor="#5a524a" />
      </linearGradient>
    </defs>
    <path d="M6 45V20a18 18 0 0 1 36 0v25z" fill="url(#dr-stone)" />
    <path d="M6 20a18 18 0 0 1 36 0M10 13l4 3M24 2v5M38 13l-4 3M6 28h5M37 28h5" stroke="#3d3731" strokeWidth="1.4" fill="none" />
    <path d="M11 45V21a13 13 0 0 1 26 0v24z" fill="url(#dr-wood)" />
    <path d="M17.5 45V11.5M24 45V8M30.5 45V11.5" stroke="#3f2611" strokeWidth="1.3" />
    <path d="M11 21h26M11 36h26" stroke="#2b2622" strokeWidth="2.6" />
    <circle cx="14" cy="21" r="1" fill="#8a8178" />
    <circle cx="34" cy="21" r="1" fill="#8a8178" />
    <circle cx="14" cy="36" r="1" fill="#8a8178" />
    <circle cx="34" cy="36" r="1" fill="#8a8178" />
    <circle cx="31" cy="29" r="2.8" fill="none" stroke="#e0b04a" strokeWidth="1.6" />
    <rect x="11" y="43.5" width="26" height="1.8" fill="#ffc25a" />
  </svg>
);

/** Where someone fell: a cracked headstone in fresh earth. */
export const Grave = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <linearGradient id="gv-stone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#c9c3ba" />
        <stop offset="1" stopColor="#7d776f" />
      </linearGradient>
    </defs>
    <ellipse cx="24" cy="42" rx="18" ry="4.5" fill="#3b2a1f" />
    <path d="M13 41V19a11 11 0 0 1 22 0v22z" fill="url(#gv-stone)" />
    <path d="M13 41V19a11 11 0 0 1 22 0" stroke="#4e4943" strokeWidth="1.4" fill="none" />
    <path d="M24 15v13M19 19.5h10" stroke="#4e4943" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M30 10l-3 6 2.5 3-2 5" stroke="#4e4943" strokeWidth="1.2" fill="none" />
    <path d="M13 37c3-2 5 0 7-1.5M28 38c2-1.5 4.5-1 7-2" stroke="#6f8f3d" strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M10 41c1-3 2-4 3-4M38 41c-1-3-2-4-3-4M21 41v-3M27 41l1-3" stroke="#6f8f3d" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Dungeon gold: an old coin stamped with a skull. */
export const Coin = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="cn-face" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#fff1b8" />
        <stop offset="0.45" stopColor="#ffd166" />
        <stop offset="1" stopColor="#c98a1e" />
      </radialGradient>
    </defs>
    <circle cx="24" cy="26" r="15" fill="#8a5a12" />
    <circle cx="24" cy="24" r="15" fill="url(#cn-face)" />
    <circle cx="24" cy="24" r="11.5" fill="none" stroke="#b07818" strokeWidth="1.4" strokeDasharray="1.6 1.4" />
    <path d="M24 15.5c-4.4 0-7.5 3-7.5 7 0 2.4 1.1 4 2.8 5v3h9.4v-3c1.7-1 2.8-2.6 2.8-5 0-4-3.1-7-7.5-7z" fill="#a86f14" />
    <circle cx="21" cy="22.5" r="2" fill="#ffe08a" />
    <circle cx="27" cy="22.5" r="2" fill="#ffe08a" />
    <path d="M22 30.5v-2M24 30.5v-2M26 30.5v-2" stroke="#ffe08a" strokeWidth="1" />
    <path d="M36 9l1 2.6L39.6 12.6 37 13.6 36 16.2 35 13.6 32.4 12.6 35 11.6z" fill="#fff7d6" />
  </svg>
);

/** A wall block: rough-cut stones. */
export const Wall = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true" preserveAspectRatio="none">
    <defs>
      <linearGradient id="wl-stone" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5a5149" />
        <stop offset="1" stopColor="#38312b" />
      </linearGradient>
    </defs>
    <rect width="48" height="48" rx="6" fill="#16120f" />
    <g fill="url(#wl-stone)" stroke="#0d0a08" strokeWidth="1">
      <rect x="2" y="2" width="20" height="13" rx="2.5" />
      <rect x="24" y="2" width="22" height="13" rx="2.5" />
      <rect x="2" y="17" width="11" height="13" rx="2.5" />
      <rect x="15" y="17" width="19" height="13" rx="2.5" />
      <rect x="36" y="17" width="10" height="13" rx="2.5" />
      <rect x="2" y="32" width="22" height="14" rx="2.5" />
      <rect x="26" y="32" width="20" height="14" rx="2.5" />
    </g>
    <path d="M4 3.5h16M26 3.5h18M17 18.5h15M4 33.5h18M28 33.5h16" stroke="#7a7067" strokeWidth="1" opacity="0.7" />
    <path d="M30 6l-2 4 3 3M8 36l3 3-1 4" stroke="#0d0a08" strokeWidth="1" fill="none" />
  </svg>
);

/** Floor that gave way: a hole into the dark. */
export const Crack = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="ck-void" cx="0.5" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#000" />
        <stop offset="0.75" stopColor="#0b0806" />
        <stop offset="1" stopColor="#241c16" />
      </radialGradient>
    </defs>
    <path d="M9 14l6-5 7 3 6-4 8 4 4 8-2 7 3 7-6 7-8-2-6 4-7-4-6-1-2-8 3-6z" fill="url(#ck-void)" stroke="#5a4c40" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M9 14l-5-3M41 20l5-2M38 41l4 4M14 39l-6 5" stroke="#0e0b09" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M20 22l3 2-2 2zM29 28l2 1-1 2z" fill="#4a3e34" />
  </svg>
);

/** A life: a ruby heart, or the empty socket it left. */
export const Heart = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 24 24" className="heart" aria-hidden="true">
    <defs>
      <linearGradient id="ht-ruby" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ff7a7e" />
        <stop offset="0.5" stopColor="#d7263d" />
        <stop offset="1" stopColor="#7a0f1f" />
      </linearGradient>
    </defs>
    <path
      d="M12 21.5S2.5 15.3 2.5 8.7C2.5 5.8 4.8 3.5 7.7 3.5c1.8 0 3.4.9 4.3 2.4.9-1.5 2.5-2.4 4.3-2.4 2.9 0 5.2 2.3 5.2 5.2 0 6.6-9.5 12.8-9.5 12.8z"
      fill={full ? 'url(#ht-ruby)' : '#1a1512'}
      stroke={full ? '#4a0a14' : '#5e554c'}
      strokeWidth="1.3"
    />
    {full ? (
      <>
        <path d="M12 6v14M5 9l7 3 7-3" stroke="#ff9ea1" strokeWidth="0.7" opacity="0.55" fill="none" />
        <path d="M6.5 6.5c-1 .6-1.6 1.5-1.7 2.6" stroke="#ffe3e4" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </>
    ) : (
      <path d="M12 7l-1.5 4 2 2-1 4" stroke="#5e554c" strokeWidth="1" fill="none" />
    )}
  </svg>
);

/** Deaths: a skull. */
export const Skull = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 6C14.6 6 8 12.6 8 21c0 5.2 2.6 9 6 11.2V39a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6.8c3.4-2.2 6-6 6-11.2C40 12.6 33.4 6 24 6z" fill="#e9e1d2" />
    <path d="M24 6C14.6 6 8 12.6 8 21c0 5.2 2.6 9 6 11.2V39a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6.8c3.4-2.2 6-6 6-11.2" fill="none" stroke="#8a7f70" strokeWidth="1.4" />
    <ellipse cx="17.5" cy="23" rx="4.5" ry="5" fill="#231a14" />
    <ellipse cx="30.5" cy="23" rx="4.5" ry="5" fill="#231a14" />
    <path d="M24 28l-2.6 5h5.2z" fill="#231a14" />
    <path d="M19 42v-5M24 42v-5M29 42v-5" stroke="#8a7f70" strokeWidth="1.4" />
    <circle cx="18.5" cy="22" r="1.2" fill="#ff9f1c" />
    <circle cx="31.5" cy="22" r="1.2" fill="#ff9f1c" />
  </svg>
);

/** Streaks and the splash crest: a wall torch. */
export const Torch = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="tc-halo" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffb347" stopOpacity="0.7" />
        <stop offset="1" stopColor="#ff9f1c" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="tc-flame" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#ff5b14" />
        <stop offset="0.6" stopColor="#ffb02e" />
        <stop offset="1" stopColor="#fff2b0" />
      </linearGradient>
    </defs>
    <circle cx="24" cy="15" r="14" fill="url(#tc-halo)" />
    <path className="flame" d="M24 3c3 5 8 8 8 14a8 8 0 0 1-16 0c0-4 2.4-5.8 3.5-9 1.4 2 2.2 3.4 2.2 5.4C23.5 10 23 7 24 3z" fill="url(#tc-flame)" />
    <path d="M17 23h14l-3 5h-8z" fill="#6b4a2b" stroke="#2b1e12" strokeWidth="1.2" />
    <path d="M21 28h6l-1.4 17h-3.2z" fill="#7a5230" stroke="#2b1e12" strokeWidth="1.2" />
    <rect x="18" y="31" width="12" height="3" rx="1" fill="#3a3530" />
  </svg>
);

const ELEMENT_ART: Record<
  Element,
  { aura: string; robe: [string, string]; trim: string; hair: [string, string]; orb: [string, string] }
> = {
  pyr: {
    aura: '#ff8a1c',
    robe: ['#f0702a', '#9a2f0e'],
    trim: '#ffd166',
    hair: ['#e0542a', '#8c1d0b'],
    orb: ['#fff1b0', '#ff6a1a'],
  },
  hydor: {
    aura: '#3fb6ff',
    robe: ['#3aa8e8', '#173f9a'],
    trim: '#d9e6f2',
    hair: ['#2c5aa8', '#0f2148'],
    orb: ['#e6fbff', '#2b8fe6'],
  },
};

/**
 * The four playable acolytes: Pyra, Pyros, Hydora and Hydoros. Temple kids in
 * Greek chitons, each holding an orb of their element.
 */
export const Hero = ({ hero }: { hero: HeroType }) => {
  const { element, look } = hero;
  const a = ELEMENT_ART[element];
  const id = (part: string) => `hr-${element}-${part}`;
  const url = (part: string) => `url(#${id(part)})`;
  const skin = '#f3cfa8';
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id={id('aura')} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={a.aura} stopOpacity="0.55" />
          <stop offset="1" stopColor={a.aura} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('robe')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a.robe[0]} />
          <stop offset="1" stopColor={a.robe[1]} />
        </linearGradient>
        <linearGradient id={id('hair')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a.hair[0]} />
          <stop offset="1" stopColor={a.hair[1]} />
        </linearGradient>
        <radialGradient id={id('orb')} cx="0.4" cy="0.35" r="0.65">
          <stop offset="0" stopColor={a.orb[0]} />
          <stop offset="1" stopColor={a.orb[1]} />
        </radialGradient>
      </defs>
      <circle cx="24" cy="26" r="22" fill={url('aura')} />
      {look === 'girl' && (
        <path d="M14.6 20C13 6 35 6 33.4 20l1.8 12.5c-3 .2-5.6-1.6-6.6-5H19.4c-1 3.4-3.6 5.2-6.6 5z" fill={url('hair')} />
      )}
      {look === 'boy' && (
        <>
          <rect x="18.6" y="39" width="3.6" height="6" rx="1.4" fill={skin} />
          <rect x="25.8" y="39" width="3.6" height="6" rx="1.4" fill={skin} />
          <path d="M17.8 45h5.2M25 45h5.2" stroke="#6b4423" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 42.5l3 1.4M26.2 42.5l3 1.4" stroke="#6b4423" strokeWidth="0.9" />
        </>
      )}
      {look === 'girl' ? (
        <>
          <path d="M13.5 31c3-2.6 7-3.6 10.5-3.6s7.5 1 10.5 3.6L39 45.5H9z" fill={url('robe')} />
          <path d="M19 31l-3.5 14.5M24 29v16.5M29 31l3.5 14.5" stroke="#000" strokeOpacity="0.18" strokeWidth="1" />
          <path d="M9.2 44.6h29.6" stroke={a.trim} strokeWidth="1.6" />
          <path d="M17.5 30.6L30 36.5" stroke={a.trim} strokeWidth="1.4" opacity="0.8" />
        </>
      ) : (
        <>
          <path d="M14 31c3-2.6 6.6-3.6 10-3.6s7 1 10 3.6l1.6 10.6H12.4z" fill={url('robe')} />
          <path d="M19.5 31l-1.5 10.6M24 29v12.6M28.5 31l1.5 10.6" stroke="#000" strokeOpacity="0.18" strokeWidth="1" />
          <path d="M12.6 40.8h22.8" stroke={a.trim} strokeWidth="1.6" />
        </>
      )}
      <rect x="15" y="35" width="18" height="2" rx="1" fill={a.trim} />
      <circle cx="17.5" cy="30.6" r="1.4" fill={a.trim} />
      <circle cx="30.5" cy="30.6" r="1.4" fill={a.trim} />
      <path d="M14.6 32c-2.6 3.4-3 6.4-2.2 9.2" stroke={skin} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <path d="M33.4 32c2.2 2.2 3 4 3 6" stroke={skin} strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <rect x="21.8" y="25" width="4.4" height="4" rx="1.5" fill="#e2b78f" />
      {look === 'girl' && (
        <path d="M15.6 18c-2.2 6-2.6 11.2-1.2 16.4l3.4-.9c-1-4.8-.8-9.6.4-14.6zM32.4 18c2.2 6 2.6 11.2 1.2 16.4l-3.4-.9c1-4.8.8-9.6-.4-14.6z" fill={url('hair')} />
      )}
      <circle cx="24" cy="19" r="8.5" fill={skin} />
      <ellipse cx="20.8" cy="20" rx="1.4" ry="1.8" fill="#2a1a14" />
      <ellipse cx="27.2" cy="20" rx="1.4" ry="1.8" fill="#2a1a14" />
      <circle cx="21.3" cy="19.3" r="0.5" fill="#fff" />
      <circle cx="27.7" cy="19.3" r="0.5" fill="#fff" />
      <ellipse cx="18.6" cy="22.8" rx="1.5" ry="0.9" fill="#f29a8a" opacity="0.6" />
      <ellipse cx="29.4" cy="22.8" rx="1.5" ry="0.9" fill="#f29a8a" opacity="0.6" />
      <path d="M22.4 23.6c1 .8 2.2.8 3.2 0" stroke="#8a4a3a" strokeWidth="0.9" strokeLinecap="round" fill="none" />
      {look === 'girl' ? (
        <path d="M14.8 21C13 6 35 6 33.2 21c-.8-2.6-1.6-4.4-2.6-5.4-1.8.4-4.2-.4-6.6-1.6-2.4 1.2-4.8 2-6.6 1.6-1 1-1.8 2.8-2.6 5.4z" fill={url('hair')} />
      ) : (
        <path d="M15.2 19.5c-.9-9.4 18.5-9.4 17.6 0-1.4-1.6-2.2-3.4-3-4.2-1.6 1.2-3.4 1.4-5.8.4-2.4 1-4.6.9-6.4-.4-.8.9-1.4 2.6-2.4 4.2zM17 13.5l-1-5 3.6 2.6.8-4.6 3.6 3.8 3.4-4 .9 4.8 3.6-2.4-1.2 5z" fill={url('hair')} />
      )}
      <path d="M15.8 15.6Q24 11.8 32.2 15.6" stroke={a.trim} strokeWidth="1.5" fill="none" />
      {element === 'pyr' ? (
        <path d="M24 8.6c1.6 1.9 2.3 3.1 2.3 4.3a2.3 2.3 0 0 1-4.6 0c0-1.2.7-2.4 2.3-4.3z" fill="#ff7a1a" stroke="#ffd166" strokeWidth="0.8" />
      ) : (
        <path d="M24 8.6c1.7 2.3 2.5 3.5 2.5 4.5a2.5 2.5 0 0 1-5 0c0-1 .8-2.2 2.5-4.5z" fill="#57c1ff" stroke="#e8f4ff" strokeWidth="0.8" />
      )}
      <circle cx="37" cy="37" r="4.4" fill={url('orb')} />
      <circle cx="35.6" cy="35.6" r="1.2" fill="#fff" opacity="0.8" />
    </svg>
  );
};

const POOL_ART: Record<TrapKind, { light: string; mid: string; dark: string; rim: string }> = {
  poison: { light: '#c6ff7a', mid: '#4cc23a', dark: '#145c1c', rim: '#0b3310' },
  tar: { light: '#6a5f78', mid: '#211c26', dark: '#050406', rim: '#000' },
  lava: { light: '#fff0a0', mid: '#ff6a1a', dark: '#8f1a0a', rim: '#3a0a04' },
  water: { light: '#c8f4ff', mid: '#2e8fe0', dark: '#123c8a', rim: '#0a2252' },
};

const BLOB = 'M7 27C5 16.5 15 9.5 24.5 10c10.5.3 18 6.5 16.5 16.5C40 36 32.5 40.5 23.5 39.8 13.5 40.4 8.4 35 7 27z';

/** A pool on the floor. The house pours poison, players pour tar, lava or water. */
export const Pool = ({ kind }: { kind: TrapKind }) => {
  const c = POOL_ART[kind];
  const id = `pl-${kind}`;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="0.42" cy="0.4" r="0.65">
          <stop offset="0" stopColor={c.light} />
          <stop offset="0.45" stopColor={c.mid} />
          <stop offset="1" stopColor={c.dark} />
        </radialGradient>
      </defs>
      <path d={BLOB} transform="translate(0 2)" fill="#000" opacity="0.45" />
      <path d={BLOB} fill={`url(#${id})`} stroke={c.rim} strokeWidth="1.6" />
      {kind === 'poison' && (
        <>
          <circle cx="18" cy="22" r="3" fill="none" stroke={c.light} strokeWidth="1.3" />
          <circle cx="29" cy="28" r="2.2" fill="none" stroke={c.light} strokeWidth="1.2" />
          <circle cx="31" cy="19" r="1.4" fill={c.light} />
          <path d="M20 9c-2-3 1-4 0-7M28 9c2-2.5-1-4 1-6.5" stroke={c.mid} strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.7" />
        </>
      )}
      {kind === 'tar' && (
        <>
          <ellipse cx="18" cy="19" rx="6" ry="2.6" fill="#fff" opacity="0.18" transform="rotate(-18 18 19)" />
          <path d="M12 37c0 3 2 4 2 6M33 38c0 2.4 1.4 3.4 1.4 5" stroke={c.mid} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="29" cy="27" r="2" fill={c.light} opacity="0.35" />
        </>
      )}
      {kind === 'lava' && (
        <>
          <path d="M13 24l5-2 3 4 6-1 2 5M27 15l4 4 6-1" stroke={c.dark} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="20" cy="31" r="1.6" fill={c.light} />
          <circle cx="33" cy="26" r="1.2" fill={c.light} />
          <path d="M24 8c-1-2.5 1-3.5.4-6" stroke="#ffb347" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.7" />
        </>
      )}
      {kind === 'water' && (
        <>
          <ellipse cx="24" cy="25" rx="9" ry="5" fill="none" stroke={c.light} strokeWidth="1.2" opacity="0.8" />
          <ellipse cx="24" cy="25" rx="4" ry="2.2" fill="none" stroke={c.light} strokeWidth="1.1" opacity="0.9" />
          <ellipse cx="16" cy="17" rx="4.5" ry="1.8" fill="#fff" opacity="0.4" transform="rotate(-20 16 17)" />
        </>
      )}
    </svg>
  );
};