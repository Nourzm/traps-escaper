import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { MoveEvent, RunView } from '../shared/game';
import { LIVES } from '../shared/game';
import type { DailyState } from '../shared/api';
import { Board } from './Board';
import { Heart } from './art';
import { useRoom } from './useRoom';

function message(run: RunView, event: MoveEvent | null): string {
  if (run.phase === 'place') {
    return 'You made it out. Now hide your own trap: tap any dashed tile.';
  }
  if (run.phase === 'done') {
    if (!run.escaped) return 'The room got you.';
    return run.placed === null
      ? 'You escaped.'
      : 'Your trap is set. Others will walk into this room now.';
  }
  if (event?.kind === 'hit') {
    return event.trap.owner
      ? `SNAP! u/${event.trap.owner}'s trap. Back to the start.`
      : 'SNAP! Back to the start.';
  }
  if (event?.kind === 'step') {
    return event.draft
      ? 'You feel a draft. A trap is right beside you.'
      : 'Solid ground. Nothing beside you.';
  }
  return run.graves.length
    ? 'Graves mark where others fell. Reach the door.'
    : 'Reach the door. An orange glow means a trap is beside that tile.';
}

type ResultsProps = {
  daily: DailyState;
  onShare: () => void;
};

const Results = ({ daily, onShare }: ResultsProps) => {
  const [confirming, setConfirming] = useState(false);
  const { stats, trappers } = daily;
  return (
    <div className="results">
      <div className="stats">
        <span>
          <b>{stats.escaped}</b> escaped
        </span>
        <span>
          <b>{stats.died}</b> died
        </span>
        <span>
          <b>{daily.streak}</b> day streak
        </span>
        <span>
          <b>{daily.totalCaught}</b> you caught
        </span>
      </div>
      {trappers.length > 0 && (
        <p className="trappers">
          Deadliest today:{' '}
          {trappers
            .slice(0, 3)
            .map((t) => `u/${t.name} (${t.caught})`)
            .join(' · ')}
        </p>
      )}
      {daily.shareText &&
        !daily.shared &&
        (confirming ? (
          <div className="confirm">
            <p>This comment will be posted:</p>
            <blockquote>{daily.shareText}</blockquote>
            <button className="primary" onClick={onShare}>
              Post comment
            </button>
            <button onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        ) : (
          <button className="primary" onClick={() => setConfirming(true)}>
            Brag in the comments
          </button>
        ))}
      {daily.shared && <p>Posted. See you in the comments.</p>}
      <p className="hint">A new room opens at 00:00 UTC.</p>
    </div>
  );
};

const Game = () => {
  const room = useRoom();
  const { daily, run, event, error, isPractice } = room;

  if (!daily) {
    return (
      <main>
        <p>{error ?? 'Opening the room…'}</p>
        {error && <button onClick={() => void room.retry()}>Try again</button>}
      </main>
    );
  }

  return (
    <main>
      <header>
        <h1>{isPractice ? 'Practice room' : `Room #${daily.room}`}</h1>
        {run && (
          <div className="hearts" aria-label={`${run.lives} lives left`}>
            {[...Array(LIVES).keys()].map((i) => (
              <Heart key={i} full={i < run.lives} />
            ))}
          </div>
        )}
      </header>

      {run ? (
        <>
          <p
            key={`${run.moves}-${run.phase}`}
            className={`message ${event?.kind === 'hit' ? 'ouch' : ''}`}
            role="status"
          >
            {error ?? message(run, event)}
          </p>
          <Board
            run={run}
            avatars={daily.avatars}
            fallen={isPractice ? {} : daily.fallen}
            username={daily.username}
            onTile={room.tap}
          />
        </>
      ) : (
        <p className="message">
          Log in to Reddit to play today's room. You can still practise.
        </p>
      )}

      {!isPractice && run?.phase === 'done' && (
        <Results daily={daily} onShare={() => void room.share()} />
      )}

      <footer>
        {isPractice ? (
          <>
            <button onClick={room.startPractice}>Another one</button>
            <button onClick={room.leavePractice}>Back to today</button>
          </>
        ) : (
          (!run || run.phase === 'done') && (
            <button onClick={room.startPractice}>Practice room</button>
          )
        )}
      </footer>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);
