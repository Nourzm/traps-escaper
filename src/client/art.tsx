// Original dungeon art, drawn inline as SVG so nothing has to load.
// Gradient ids are fixed per icon (and per colour variant): repeated copies share them.

/** The player: a hooded wanderer holding a lantern. */
export const Explorer = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <defs>
      <radialGradient id="ex-glow" cx="0.5" cy="0.5" r="0.5">
        <stop offset="0" stopColor="#ffc25a" stopOpacity="0.85" />
        <stop offset="1" stopColor="#ff9f1c" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ex-cloak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6f55c4" />
        <stop offset="1" stopColor="#3b2a78" />
      </linearGradient>
    </defs>
    <circle cx="36" cy="33" r="11" fill="url(#ex-glow)" />
    <path d="M24 4c-7 0-11 6-11 13v4c-3 5-5 13-5 23h32c0-10-2-18-5-23v-4c0-7-4-13-11-13z" fill="url(#ex-cloak)" />
    <path d="M24 8c-5 0-8 4.5-8 10 0 4 3.5 7 8 7s8-3 8-7c0-5.5-3-10-8-10z" fill="#140f1f" />
    <circle cx="21" cy="18" r="1.6" fill="#ffd166" />
    <circle cx="27" cy="18" r="1.6" fill="#ffd166" />
    <path d="M17 30c2 2 4.5 3 7 3s5-1 7-3" stroke="#2a1d57" strokeWidth="1.6" fill="none" />
    <path d="M33 31v-3" stroke="#3a3027" strokeWidth="1.5" />
    <rect x="31" y="28" width="6" height="2" rx="1" fill="#3a3027" />
    <path d="M31.5 30h5l-.6 7h-3.8z" fill="#ffcf6b" stroke="#3a3027" strokeWidth="1.2" />
    <path d="M34 32.2c1 1 1 2.3 0 3.2-1-.9-1-2.2 0-3.2z" fill="#ff7a1a" />
  </svg>
);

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

const TRAP_STEEL = {
  plain: { id: 'tr-steel', hi: '#e6e1d8', lo: '#8f8a82' },
  mine: { id: 'tr-mine', hi: '#e2ccff', lo: '#8a5fd6' },
};

/** A sprung bear trap. `mine` tints it violet for the player's own trap. */
export const Spikes = ({ mine = false }: { mine?: boolean }) => {
  const steel = mine ? TRAP_STEEL.mine : TRAP_STEEL.plain;
  const fill = `url(#${steel.id})`;
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={steel.id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={steel.hi} />
          <stop offset="1" stopColor={steel.lo} />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="39" rx="19" ry="5" fill="#120e0b" opacity="0.6" />
      <path d="M42 38c3 1 4 3 3 5" stroke="#5e5850" strokeWidth="1.6" fill="none" strokeDasharray="2.5 1.5" />
      <ellipse cx="24" cy="37" rx="17" ry="4.5" fill="#3a3530" stroke="#1c1916" strokeWidth="1" />
      <ellipse cx="24" cy="36" rx="5.5" ry="1.8" fill="#6d665e" />
      <path d="M7 37C5 27 9 17 20 12" stroke={fill} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M41 37c2-10-2-20-13-25" stroke={fill} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M8.5 33l4.5-1-3.6-3 4.6-.6-2.8-3.6 4.6.2-1.8-3.9 4.4 1-.8-4.1 4 1.6" fill="none" stroke={fill} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M39.5 33l-4.5-1 3.6-3-4.6-.6 2.8-3.6-4.6.2 1.8-3.9-4.4 1 .8-4.1-4 1.6" fill="none" stroke={fill} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="7" cy="37" r="2" fill="#2b2622" />
      <circle cx="41" cy="37" r="2" fill="#2b2622" />
    </svg>
  );
};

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
