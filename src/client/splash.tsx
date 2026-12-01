import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { DailyState } from '../shared/api';
import { TWISTS } from '../shared/game';
import { Door, Hero, Logo, Pool } from './art';
import enter from './art/button.webp';

const Splash = () => {
  const [daily, setDaily] = useState<DailyState | null>(null);

  useEffect(() => {
    fetch('/api/state?peek=1')
      .then((res) => (res.ok ? (res.json() as Promise<DailyState>) : null))
      .then(setDaily)
      .catch((err: unknown) => console.error(err));
  }, []);

  const played = daily?.run?.phase === 'done';
  const open = (e: MouseEvent<HTMLButtonElement>) => requestExpandedMode(e.nativeEvent, 'game');

  return (
    <main className="splash" data-twist={daily?.twist}>
      <h1>
        <Logo />
      </h1>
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
      <p className="tagline">Escape today's room, then pour a trap for the next player.</p>
      {daily && (
        <p className="today">
          <b>
            {TWISTS[daily.twist].day} · {TWISTS[daily.twist].name}
          </b>
          <span>{TWISTS[daily.twist].rule}</span>
        </p>
      )}
      <p className="tally">
        {daily && daily.stats.players > 0
          ? `Room #${daily.room} · ${daily.stats.escaped} escaped · ${daily.stats.died} died`
          : daily
            ? `Room #${daily.room} is waiting for its first explorer`
            : ' '}
      </p>
      {played ? (
        <button className="primary" onClick={open}>
          See how it went
        </button>
      ) : (
        <button className="plaque" onClick={open}>
          <img src={enter} alt="Enter the room" draggable={false} />
        </button>
      )}
      {daily && daily.streak > 0 && <p className="hint">Your streak: {daily.streak}</p>}
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
