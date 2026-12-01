// Original line art, drawn inline so nothing has to load.

export const Explorer = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 5 12 23h24z" fill="#7d5fd6" />
    <rect x="9" y="21" width="30" height="5" rx="2.5" fill="#5c43ab" />
    <circle cx="24" cy="31" r="8" fill="#f2c9a0" />
    <circle cx="21" cy="30" r="1.4" fill="#2a1d14" />
    <circle cx="27" cy="30" r="1.4" fill="#2a1d14" />
    <path d="M14 46c1-7 6-9 10-9s9 2 10 9z" fill="#7d5fd6" />
  </svg>
);

export const Door = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M11 44V20a13 13 0 0 1 26 0v24z" fill="#8a5a2b" />
    <path d="M17 44V20M24 44V9M31 44V20" stroke="#5d3a19" strokeWidth="2" />
    <circle cx="31" cy="29" r="2.6" fill="#ffd166" />
  </svg>
);

export const Grave = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M13 42V21a11 11 0 0 1 22 0v21z" fill="#b9b4ad" />
    <path d="M24 18v14M18 23h12" stroke="#57524c" strokeWidth="3" />
    <rect x="8" y="40" width="32" height="4" rx="2" fill="#4f6b3a" />
  </svg>
);

export const Spikes = ({ color = '#e9e4da' }: { color?: string }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M6 38 12 14l6 24 6-28 6 28 6-24 6 24z" fill={color} />
    <rect x="5" y="37" width="38" height="5" rx="2" fill="#2b2622" />
  </svg>
);

export const Coin = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="25" r="14" fill="#b7791f" />
    <circle cx="24" cy="23" r="14" fill="#ffd166" />
    <circle cx="24" cy="23" r="9.5" fill="none" stroke="#d69e2e" strokeWidth="2" />
    <path d="M24 16v14M20 19.5h6a2.5 2.5 0 0 1 0 5h-4a2.5 2.5 0 0 0 0 5h6" stroke="#9c6b16" strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </svg>
);

export const Wall = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="2" y="2" width="44" height="44" rx="5" fill="#2a2420" />
    <path d="M2 16h44M2 30h44M18 2v14M34 16v14M14 30v16M32 30v16" stroke="#120f0d" strokeWidth="2.5" />
  </svg>
);

export const Crack = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 10 18 20l-4 9 9 6 3 9M18 20l12-8 6 8M23 35l12-2 5 7" stroke="#0e0b09" strokeWidth="3" fill="none" strokeLinejoin="round" />
  </svg>
);

export const Heart =({ full }: { full: boolean }) => (
  <svg viewBox="0 0 24 24" className="heart" aria-hidden="true">
    <path
      d="M12 21S3 15 3 8.8C3 6 5.2 4 7.8 4c1.8 0 3.3 1 4.2 2.5C12.9 5 14.4 4 16.2 4 18.8 4 21 6 21 8.8 21 15 12 21 12 21z"
      fill={full ? '#e5484d' : 'none'}
      stroke={full ? '#e5484d' : '#6b625a'}
      strokeWidth="2"
    />
  </svg>
);
