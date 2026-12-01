import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { DailyState } from '../shared/api';
import { TWISTS } from '../shared/game';
import { Door, Hero, Logo, Pool } from './art';

const Splash = () => {
  const [daily, setDaily] = useState<DailyState | null>(null);

  useEffect(() => {
    fetch('/api/state?peek=1')
      .then((res) => (res.ok ? (res.json() as Promise<DailyState>) : null))
      .then(setDaily)
      .catch((err: unknown) => console.error(err));
  }, []);

  return (
    <main className="splash" data-twist={daily?.twist}>
      <div className="crest">
        <Hero hero={{ element: 'pyr', look: 'girl' }} />
        <span className="crest-door">
          <Door />
          <span className="crest-trap">
            <Pool kind="poison" />
          </span>
        </span>
        <Hero hero={{ element: 'hydor', look: 'boy' }} />
      </div>
      <h1>
        <Logo />
      </h1>
      <p className="tagline">
        Pyr or Hydor: escape today's room, then pour a trap for everyone else.
      </p>
      {daily && (
        <p className="today">
          <b>
            {TWISTS[daily.twist].day}: {TWISTS[daily.twist].name}
          </b>
          <br />
          {TWISTS[daily.twist].rule}
        </p>
      )}
      <p className="tally">
        {daily && daily.stats.players > 0
          ? `Room #${daily.room}: ${daily.stats.escaped} escaped, ${daily.stats.died} died`
          : daily
            ? `Room #${daily.room} is waiting for its first explorer`
            : ' '}
      </p>
      <button
        className="primary"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        {daily?.run?.phase === 'done' ? 'See how it went' : 'Enter the room'}
      </button>
      {daily && daily.streak > 0 && (
        <p className="hint">Your streak: {daily.streak}</p>
      )}
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
