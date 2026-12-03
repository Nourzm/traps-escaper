import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState, type MouseEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { DailyState } from '../shared/api';
import { TWISTS } from '../shared/game';
import { Hero, Logo } from './art';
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
  const open = (e: MouseEvent<HTMLButtonElement>) =>
    requestExpandedMode(e.nativeEvent, 'game');

  return (
    <main className="splash" data-twist={daily?.twist}>
      <h1>
        <Logo />
      </h1>
      <p className="tagline">Escape, then leave a trap for the next player.</p>
      {daily && (
        <p className="today">
          <b>
            {TWISTS[daily.twist].day} · {TWISTS[daily.twist].name}
          </b>
          <span>{TWISTS[daily.twist].rule}</span>
          {/* One faint line: the archive note, and the crowd once anyone has played. */}
          {(daily.room !== daily.today || daily.stats.players > 0) && (
            <small className="crowd">
              {daily.room !== daily.today ? 'From the archive, just for fun' : ''}
              {daily.room !== daily.today && daily.stats.players > 0 ? ' · ' : ''}
              {daily.stats.players > 0 &&
                `${daily.stats.players} ${daily.stats.players === 1 ? 'explorer' : 'explorers'}${
                  daily.room === daily.today ? ' today' : ''
                } · ${daily.stats.escaped} got out`}
            </small>
          )}
        </p>
      )}
      {played ? (
        <button className="primary" onClick={open}>
          See how it went
        </button>
      ) : (
        <button className="plaque" onClick={open}>
          <img src={enter} alt="Enter the room" draggable={false} />
        </button>
      )}
      {/* Last, so they fill only the space left under the button. The door and the
          poison pool are painted into the background, between the two. */}
      <div className="crest">
        <Hero hero={{ element: 'pyr', look: 'girl' }} />
        <Hero hero={{ element: 'hydor', look: 'boy' }} />
      </div>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
