import './index.css';

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { MoveEvent, RunView, Twist } from '../shared/game';
import { TWISTS, WEEK } from '../shared/game';
import type { DailyState } from '../shared/api';
import { Board } from './Board';
import { Coin, Door, Heart, Skull, Torch } from './art';
import { useRoom } from './useRoom';

function message(run: RunView, event: MoveEvent | null): string {
  if (run.phase === 'place') {
    return 'You made it out. Now hide your own trap: tap any dashed tile.';
  }
  if (run.phase === 'done') {
    if (!run.escaped) return 'The room got you. Your gold stays on the floor.';
    return run.placed === null
      ? 'You escaped.'
      : 'Your trap is set. Others will walk into this room now.';
  }
  if (event?.kind === 'hit') {
    return event.trap.owner
      ? `SNAP! u/${event.trap.owner}'s trap. Back to the start.`
      : 'SNAP! Back to the start.';
  }
  if (event?.kind === 'fall') {
    return 'The floor gives way under you! Back to the start.';
  }
  if (event?.kind === 'step') {
    const coin = event.coin
      ? `Gold! You carry ${run.carried}. It only counts if you get out. `
      : '';
    if (run.twist === 'dark') {
      return `${coin}${event.draft ? 'You feel a draft right here.' : 'Still air. Nothing beside you.'}`;
    }
    return `${coin}${event.draft ? 'You feel a draft. A trap is right beside you.' : 'Solid ground. Nothing beside you.'}`;
  }
  return run.graves.length
    ? 'Graves mark where others fell. Reach the door.'
    : 'Reach the door. An orange glow means a trap is beside that tile.';
}

type ResultsProps = {
  daily: DailyState;
  run: RunView;
  onShare: () => void;
};

const Results = ({ daily, run, onShare }: ResultsProps) => {
  const [confirming, setConfirming] = useState(false);
  const { stats, trappers, richest } = daily;
  return (
    <div className="results">
      <h2>{run.escaped ? 'You escaped' : 'The room got you'}</h2>
      <div className="stats">
        <span>
          <Door />
          <b>{stats.escaped}</b> escaped
        </span>
        <span>
          <Skull />
          <b>{stats.died}</b> died
        </span>
        <span>
          <Coin />
          <b>{run.escaped ? run.carried : 0}</b> your gold
        </span>
        <span>
          <Torch />
          <b>{daily.streak}</b> day streak
        </span>
      </div>
      <p>Your traps have caught {daily.totalCaught} explorers so far.</p>
      {trappers.length > 0 && (
        <p className="trappers">
          Deadliest today:{' '}
          {trappers
            .slice(0, 3)
            .map((t) => `u/${t.name} (${t.caught})`)
            .join(' · ')}
        </p>
      )}
      {richest.length > 0 && (
        <p className="trappers">
          Richest today:{' '}
          {richest.map((r) => `u/${r.name} (${r.gold})`).join(' · ')}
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
      <p className="hint">
        Tomorrow: {TWISTS[WEEK[(WEEK.indexOf(daily.twist) + 1) % 7]!].name}. A
        new room opens at 00:00 UTC.
      </p>
    </div>
  );
};

const Picker = ({ onPick }: { onPick: (twist: Twist) => void }) => (
  <div className="picker">
    <p className="hint">Practise any day's room:</p>
    <div>
      {[...WEEK.slice(1), WEEK[0]].map((twist) => (
        <button key={twist} onClick={() => onPick(twist)}>
          {TWISTS[twist].day.slice(0, 3)} · {TWISTS[twist].name}
        </button>
      ))}
    </div>
  </div>
);

const Game = () => {
  const room = useRoom();
  const { daily, run, event, error, isPractice } = room;
  const [picking, setPicking] = useState(false);

  if (!daily) {
    return (
      <main>
        <p>{error ?? 'Opening the room…'}</p>
        {error && <button onClick={() => void room.retry()}>Try again</button>}
      </main>
    );
  }

  const twist = run?.twist ?? daily.twist;
  const info = TWISTS[twist];
  const pick = (t: Twist) => {
    setPicking(false);
    room.startPractice(t);
  };

  return (
    <main className={run && run.width > 5 ? 'wide' : ''}>
      <header>
        <div className="title">
          <h1>{isPractice ? 'Practice' : `Room #${daily.room}`}</h1>
          <span className="twist">
            {isPractice ? '' : `${info.day} · `}
            {info.name}
          </span>
        </div>
        {run && (
          <div className="status">
            <span className="carried" aria-label={`${run.carried} gold carried`}>
              <Coin /> {run.carried}
            </span>
            <span className="hearts" aria-label={`${run.lives} lives left`}>
              {[...Array(run.maxLives).keys()].map((i) => (
                <Heart key={i} full={i < run.lives} />
              ))}
            </span>
          </div>
        )}
      </header>
      <p className="rule">{info.rule}</p>

      {run ? (
        <>
          <p
            key={`${run.moves}-${run.phase}`}
            className={`message ${event?.kind === 'hit' || event?.kind === 'fall' ? 'ouch' : ''}`}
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
        <Results daily={daily} run={run} onShare={() => void room.share()} />
      )}

      {picking ? (
        <Picker onPick={pick} />
      ) : (
        <footer>
          {isPractice ? (
            <>
              <button onClick={() => setPicking(true)}>Another one</button>
              <button onClick={room.leavePractice}>Back to today</button>
            </>
          ) : (
            (!run || run.phase === 'done') && (
              <button onClick={() => setPicking(true)}>Practice room</button>
            )
          )}
        </footer>
      )}
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Game />
  </StrictMode>
);
