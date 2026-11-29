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

export const Heart = ({ full }: { full: boolean }) => (
  <svg viewBox="0 0 24 24" className="heart" aria-hidden="true">
    <path
      d="M12 21S3 15 3 8.8C3 6 5.2 4 7.8 4c1.8 0 3.3 1 4.2 2.5C12.9 5 14.4 4 16.2 4 18.8 4 21 6 21 8.8 21 15 12 21 12 21z"
      fill={full ? '#e5484d' : 'none'}
      stroke={full ? '#e5484d' : '#6b625a'}
      strokeWidth="2"
    />
  </svg>
);
