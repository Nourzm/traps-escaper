import './index.css';

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type {
  Element,
  Hero,
  MoveEvent,
  RunView,
  TrapKind,
  Twist,
} from '../shared/game';
import {
  ELEMENTS,
  HEROES,
  heroName,
  kindOf,
  POOL_COST,
  TWISTS,
  WEEK,
} from '../shared/game';
import type { DailyState } from '../shared/api';
import { Board } from './Board';
import {
  Coin,
  Door,
  Heart,
  Hero as HeroArt,
  HeroPose,
  Pool,
  Skull,
  Torch,
} from './art';
import { useRoom } from './useRoom';

const HIT: Record<TrapKind, string> = {
  poison: 'Poison!',
  tar: 'Stuck in tar!',
  lava: 'Lava!',
  water: 'Swept under!',
};

/** The pool that can't hurt this element. */
const SAFE: Record<Element, TrapKind> = { pyr: 'lava', hydor: 'water' };

function message(
  run: RunView,
  event: MoveEvent | null,
  hero: Hero,
  pour: TrapKind
): string {
  const { word } = HEROES[hero.element];
  if (run.phase === 'place') {
    return `Tap any dashed tile to hide your ${pour} there.`;
  }
  if (run.phase === 'done') {
    if (!run.escaped) return 'The room got you. Your gold stays on the floor.';
    return run.placed === null
      ? 'You escaped.'
      : 'Your pool is poured. Others will walk into it now.';
  }
  if (event?.kind === 'hit') {
    const kind = kindOf(event.trap);
    return event.trap.owner
      ? `${HIT[kind]} u/${event.trap.owner}'s ${kind}. Back to the start.`
      : `${HIT[kind]} Back to the start.`;
  }
  if (event?.kind === 'fall') {
    return 'The floor gives way under you! Back to the start.';
  }
  if (event?.kind === 'step' || event?.kind === 'wade') {
    const wade =
      event.kind === 'wade'
        ? `You wade through ${kindOf(event.trap)}. It can't hurt one of ${word}. `
        : '';
    const coin = event.coin
      ? `Gold! You carry ${run.carried}. It only counts if you get out. `
      : '';
    const near = event.draft
      ? run.twist === 'dark'
        ? 'You sense a pool right here.'
        : 'You sense a pool right beside you.'
      : wade
        ? 'Nothing else beside you.'
        : 'Dry stone. Nothing beside you.';
    return `${wade}${coin}${near}`;
  }
  const safe = SAFE[run.element];
  return run.moves > 0
    ? `${capital(safe)} can't hurt you. Reach the door.`
    : `You are ${heroName(hero)} of ${word}: ${safe} can't hurt you, every other pool can. An orange glow means a pool is beside that tile.`;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const HeroPicker = ({
  current,
  onPick,
}: {
  current: Hero | null;
  onPick: (hero: Hero) => void;
}) => (
  <div className="heroes">
    <h2>Choose your element</h2>
    <p className="hint">
      Lava can't hurt Pyr. Water can't hurt Hydor. Poison and tar catch
      everyone.
    </p>
    <div className="sides">
      {ELEMENTS.map((element) => (
        <div key={element} className={`side ${element}`}>
          <h3>
            {HEROES[element].word} <small>({HEROES[element].meaning})</small>
          </h3>
          <div>
            {(['girl', 'boy'] as const).map((look) => {
              const hero = { element, look };
              const picked =
                current?.element === element && current.look === look;
              return (
                <button
                  key={look}
                  className={picked ? 'hero picked' : 'hero'}
                  onClick={() => onPick(hero)}
                >
                  <HeroArt hero={hero} />
                  {heroName(hero)}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  </div>
);

const POUR_NOTE: Record<TrapKind, string> = {
  poison: '',
  tar: 'catches anyone',
  lava: 'catches Hydor',
  water: 'catches Pyr',
};

/** After escaping: a pop-up over the map to pick the pool you'll leave behind. */
const PourSheet = ({
  run,
  onPick,
}: {
  run: RunView;
  onPick: (kind: TrapKind) => void;
}) => (
  <div className="sheet-backdrop">
    <div
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pour-title"
    >
      <h2 id="pour-title">You made it out!</h2>
      <p>Pick a pool to hide for the next players.</p>
      <div className="pours">
        {(['tar', 'lava', 'water'] as const).map((kind) => {
          const open = run.pourable.includes(kind);
          return (
            <button
              key={kind}
              className="pour"
              disabled={!open}
              onClick={() => onPick(kind)}
            >
              <Pool kind={kind} />
              <b>{capital(kind)}</b>
              <span>{POUR_NOTE[kind]}</span>
              {kind !== 'tar' && (
                <em>{open ? 'unlocked' : `needs ${POOL_COST} gold`}</em>
              )}
            </button>
          );
        })}
      </div>
    </div>
  </div>
);
type ResultsProps = {
  daily: DailyState;
  run: RunView;
  hero: Hero;
  onShare: () => void;
};

/** Explain the skulls on the death map only for a player's first few results. */
const SKULL_HINTS = 3;
const readSkullHints = () => {
  try {
    return Number(localStorage.getItem('lat-skull-hints') ?? 0);
  } catch {
    return 0;
  }
};

const Results = ({ daily, run, hero, onShare }: ResultsProps) => {
  const [confirming, setConfirming] = useState(false);
  const [boards, setBoards] = useState(false);
  const [explain] = useState(() => readSkullHints() < SKULL_HINTS);
  const { stats, trappers, richest, deaths } = daily;
  const worst = deaths[0];

  useEffect(() => {
    if (!explain || !worst) return;
    try {
      localStorage.setItem('lat-skull-hints', String(readSkullHints() + 1));
    } catch {
      // Private mode: the hint just keeps showing.
    }
  }, [explain, worst]);

  return (
    <div className="results">
      <div className="verdict">
        <HeroPose hero={hero} mood={run.escaped ? 'happy' : 'sad'} />
        <h2>{run.escaped ? 'You escaped' : 'The room got you'}</h2>
      </div>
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
      {worst && (
        <p className="hint">
          {explain && 'Skulls mark where people died today. '}
          Deadliest tile: row {Math.floor(worst.tile / run.width) + 1}, column{' '}
          {(worst.tile % run.width) + 1} (
          {worst.count === 1 ? '1 death' : `${worst.count} deaths`}).
        </p>
      )}
      {daily.shareText &&
        !daily.shared &&
        (confirming ? (
          <div className="confirm">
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
      {(trappers.length > 0 || richest.length > 0) &&
        (boards ? (
          <div className="boards">
            {trappers.length > 0 && (
              <p className="trappers">
                Deadliest trappers:{' '}
                {trappers
                  .slice(0, 3)
                  .map((t) => `u/${t.name} (${t.caught})`)
                  .join(' · ')}
              </p>
            )}
            {richest.length > 0 && (
              <p className="trappers">
                Richest:{' '}
                {richest.map((r) => `u/${r.name} (${r.gold})`).join(' · ')}
              </p>
            )}
          </div>
        ) : (
          <button className="link" onClick={() => setBoards(true)}>
            Today's best
          </button>
        ))}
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
  const { daily, run, event, error, isPractice, hero } = room;
  const [picking, setPicking] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [pour, setPour] = useState<TrapKind>('tar');
  const [chosenAt, setChosenAt] = useState<string | null>(null);

  if (!daily) {
    return (
      <main>
        <p>{error ?? 'Opening the room…'}</p>
        {error && <button onClick={() => void room.retry()}>Try again</button>}
      </main>
    );
  }

  const twist = run?.twist ?? daily.twist;
  // Out of today's room: the results go above the board, so nothing needs scrolling.
  const done = !isPractice && run?.phase === 'done';
  // The pool pop-up shows once per escape, until a pool is picked.
  const placeKey = run
    ? `${isPractice ? 'practice' : 'daily'}-${run.moves}`
    : '';
  const poured: TrapKind = run?.pourable.includes(pour) ? pour : 'tar';
  const info = TWISTS[twist];
  const pick = (t: Twist) => {
    setPicking(false);
    room.startPractice(t);
  };

  if (!hero || choosing) {
    return (
      <main data-twist={twist}>
        <HeroPicker
          current={hero}
          onPick={(next) => {
            setChoosing(false);
            room.pickHero(next);
          }}
        />
        {hero && run && run.moves > 0 && run.phase === 'walk' && (
          <p className="hint">
            Your new character starts with tomorrow's room.
          </p>
        )}
      </main>
    );
  }

  return (
    <main
      data-twist={twist}
      className={[run && run.width > 5 ? 'wide' : '', done ? 'done' : ''].join(
        ' '
      )}
    >
      {/* Gold top left, the room in the middle, hearts top right. */}
      <header>
        <div className="hud-left">
          <button
            className="me"
            onClick={() => setChoosing(true)}
            aria-label={`Playing as ${heroName(hero)}. Change character`}
          >
            <HeroArt hero={hero} />
          </button>
          {run && (
            <span
              className="carried"
              aria-label={`${run.carried} gold carried`}
            >
              <Coin /> {run.carried}
            </span>
          )}
        </div>
        <div className="title">
          <h1>{isPractice ? 'Practice' : `Room #${daily.room}`}</h1>
          <span className="twist">
            {isPractice ? '' : `${info.day} · `}
            {info.name}
          </span>
        </div>
        <span
          className="hearts"
          aria-label={run ? `${run.lives} lives left` : undefined}
        >
          {run &&
            [...Array(run.maxLives).keys()].map((i) => (
              <Heart key={i} full={i < run.lives} />
            ))}
        </span>
      </header>
      {!isPractice && daily.caughtSince > 0 && (
        <p className="notice" role="status">
          While you were away, your traps caught {daily.caughtSince}{' '}
          {daily.caughtSince === 1 ? 'explorer' : 'explorers'}.
        </p>
      )}
      {!done && <p className="rule">{info.rule}</p>}

      {done && run && (
        <Results
          daily={daily}
          run={run}
          hero={hero}
          onShare={() => void room.share()}
        />
      )}

      {run ? (
        <>
          {!done && (
            <p
              key={`${run.moves}-${run.phase}`}
              className={`message ${event?.kind === 'hit' || event?.kind === 'fall' ? 'ouch' : ''}`}
              role="status"
            >
              {error ?? message(run, event, hero, poured)}{' '}
              {run.phase === 'place' && (
                <button
                  className="link inline"
                  onClick={() => setChosenAt(null)}
                >
                  Change pool
                </button>
              )}
            </p>
          )}
          {run.phase === 'place' && chosenAt !== placeKey && (
            <PourSheet
              run={run}
              onPick={(kind) => {
                setPour(kind);
                setChosenAt(placeKey);
              }}
            />
          )}
          <Board
            run={run}
            hero={hero}
            avatars={daily.avatars}
            deaths={isPractice ? [] : daily.deaths}
            onTile={(tile) => room.tap(tile, poured)}
          />
        </>
      ) : (
        <p className="message">
          Log in to Reddit to play today's room. You can still practise.
        </p>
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
