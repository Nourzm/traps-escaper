import './index.css';

import { exitExpandedMode, navigateTo, showToast } from '@devvit/web/client';
import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react';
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
  Logo,
  Pool,
  Skull,
  Torch,
} from './art';
import {
  musicOn,
  play,
  setMusicOn,
  setScene,
  silence,
  setSoundOn,
  soundOn,
  startMusic,
  type Sound,
} from './sound';

/** A soft whoosh whenever the screen changes: a pop-up opens, a new room starts. */
const Transition = ({ id }: { id: string }) => {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    play('swoosh');
  }, [id]);
  return null;
};

const SpeakerIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
    {on ? (
      <path
        d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    ) : (
      <path
        d="M16 9l6 6M22 9l-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

const MusicIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M9 17V5l10-2v12"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinejoin="round"
    />
    <circle cx="6.5" cy="17.5" r="2.8" fill="currentColor" />
    <circle cx="16.5" cy="15.5" r="2.8" fill="currentColor" />
    {!on && (
      <path
        d="M3 3l18 18"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

/** Two small switches: sound effects and music, each remembered on the device. */
const AudioToggles = ({ children }: { children?: ReactNode }) => {
  const [sound, setSound] = useState(soundOn);
  const [music, setMusic] = useState(musicOn);
  return (
    <span className="audio-toggles">
      <button
        className={sound ? 'audio' : 'audio off'}
        aria-pressed={sound}
        aria-label={sound ? 'Sound effects on' : 'Sound effects off'}
        onClick={() => {
          setSoundOn(!sound);
          setSound(!sound);
        }}
      >
        <SpeakerIcon on={sound} />
      </button>
      <button
        className={music ? 'audio' : 'audio off'}
        aria-pressed={music}
        aria-label={music ? 'Music on' : 'Music off'}
        onClick={() => {
          setMusicOn(!music);
          setMusic(!music);
        }}
      >
        <MusicIcon on={music} />
      </button>
      {children}
    </span>
  );
};
import enter from './art/button.webp';
import { CrowdLine, TodayTablet } from './tablet';
import { useRoom } from './useRoom';

const HOWTO_KEY = 'lat-howto';
const sawHowTo = () => {
  try {
    return localStorage.getItem(HOWTO_KEY) === 'seen';
  } catch {
    return false;
  }
};

/** The rules in three cards, shown the first time someone enters a room. */
const HowTo = ({
  hero,
  onClose,
  opened = false,
}: {
  hero: Hero;
  onClose: () => void;
  /** Opened from a button, not the first time in a room: no Skip, no Enter. */
  opened?: boolean;
}) => {
  const [page, setPage] = useState(0);
  const safe = SAFE[hero.element];
  const cards = [
    {
      art: <Door />,
      title: 'Find the door',
      text: 'Tap a tile next to you to step. Reach a door to escape. A pool sends you back to the start and costs a heart; lose them all and the room wins.',
    },
    {
      art: <Pool kind={safe} />,
      title: 'Read the glow',
      text: `An orange glow means a pool is right beside that tile, but not which one. Poison and tar catch everyone. ${capital(safe)} can't hurt you: wade right through it.`,
    },
    {
      art: <Pool kind="tar" />,
      title: 'Leave a trap',
      text: 'Get out and you hide a pool for the next players. Carry out 3 gold to unlock lava and water. Come back tomorrow to see who it caught.',
    },
  ];
  const card = cards[page]!;
  const last = page === cards.length - 1;
  const close = () => {
    try {
      localStorage.setItem(HOWTO_KEY, 'seen');
    } catch {
      // Private mode: they may see it again next time.
    }
    onClose();
  };
  return (
    <div className="sheet-backdrop">
      <div
        className="sheet howto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="howto-title"
      >
        <div className="howto-art">{card.art}</div>
        <h2 id="howto-title">{card.title}</h2>
        <p>{card.text}</p>
        <div
          className="dots"
          aria-label={`Card ${page + 1} of ${cards.length}`}
        >
          {cards.map((c, i) => (
            <span key={c.title} className={i === page ? 'on' : ''} />
          ))}
        </div>
        <button
          className="primary"
          onClick={() => (last ? close() : setPage(page + 1))}
        >
          {last ? (opened ? 'Got it' : 'Enter the room') : 'Next'}
        </button>
        {!last && (
          <button className="link" onClick={close}>
            {opened ? 'Close' : 'Skip'}
          </button>
        )}
      </div>
    </div>
  );
};

/** Exit: closes the full-screen game and shows the post again. */
const backToReddit = (e: MouseEvent) => {
  silence();
  try {
    exitExpandedMode(e);
  } catch (error) {
    // Already in the feed (or a local preview): nothing to close.
    console.warn(error);
  }
};

/** Out of the room, back to the game's main page. */
const HomeButton = ({ onClick }: { onClick: () => void }) => (
  <button
    className="audio leave"
    aria-label="Main page"
    title="Main page"
    onClick={onClick}
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M10 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4M14 8l4 4-4 4M18 12H9"
        stroke="currentColor"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </button>
);

/**
 * The game's own front page, where it opens: the music plays here, and the
 * room, practice and the rules are one tap away.
 */
const Home = ({
  daily,
  run,
  onPlay,
  onPractice,
  onHowTo,
  onChangeHero,
  children,
}: {
  daily: DailyState;
  run: RunView | null;
  onPlay: () => void;
  onPractice: () => void;
  onHowTo: () => void;
  onChangeHero: () => void;
  children?: ReactNode;
}) => {
  const started = run && run.phase !== 'done' && run.moves > 0;
  return (
    <main className="splash home" data-twist={daily.twist}>
      <div className="audio-corner">
        <AudioToggles />
      </div>
      <h1>
        <Logo />
      </h1>
      <p className="tagline">Escape, then leave a trap for the next player.</p>
      <TodayTablet daily={daily} />
      {run?.phase === 'done' ? (
        <button className="primary" onClick={onPlay}>
          See how it went
        </button>
      ) : started ? (
        <button className="primary" onClick={onPlay}>
          Keep going
        </button>
      ) : (
        <button className="plaque" onClick={onPlay}>
          <img src={enter} alt="Enter the room" draggable={false} />
        </button>
      )}
      <nav className="menu">
        <button onClick={onPractice}>Practice</button>
        <button onClick={onHowTo}>How to play</button>
        <button onClick={onChangeHero}>Change hero</button>
        <button onClick={(e) => backToReddit(e.nativeEvent)}>Exit</button>
      </nav>
      {daily.streak > 1 && (
        <p className="tally">{daily.streak} day streak. Keep it going.</p>
      )}
      <div className="crest">
        <HeroArt hero={{ element: 'pyr', look: 'girl' }} />
        <HeroArt hero={{ element: 'hydor', look: 'boy' }} />
        <CrowdLine daily={daily} />
      </div>
      {children}
    </main>
  );
};
const HelpIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M9 9.2a3 3 0 1 1 4.4 2.7c-.9.5-1.4 1.1-1.4 2.1v.5"
      stroke="currentColor"
      strokeWidth="2.2"
      fill="none"
      strokeLinecap="round"
    />
    <circle cx="12" cy="18" r="1.4" fill="currentColor" />
  </svg>
);

/** What each move sounds like. */
function soundFor(event: MoveEvent): Sound[] {
  switch (event.kind) {
    case 'step':
      return [
        event.coin ? 'coin' : 'step',
        ...(event.draft ? (['glow'] as const) : []),
      ];
    case 'wade':
      return ['wade', ...(event.coin ? (['coin'] as const) : [])];
    case 'hit':
      return [event.dead ? 'death' : 'hit'];
    case 'fall':
      return [event.dead ? 'death' : 'fall'];
    case 'escape':
      return ['escape'];
    default:
      return [];
  }
}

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
      ? `${HIT[kind]} ${event.trap.owner}'s ${kind}. Back to the start.`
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

/**
 * Escaping: first the celebration, then, in the same pop-up, the pool you
 * leave behind for the next players.
 */
const PourSheet = ({
  run,
  hero,
  onPick,
}: {
  run: RunView;
  hero: Hero;
  onPick: (kind: TrapKind) => void;
}) => (
  <div className="sheet-backdrop">
    <div
      className="sheet"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pour-title"
    >
      <HeroPose hero={hero} mood="happy" />
      <h2 id="pour-title">You escaped!</h2>
      <p>
        {run.carried > 0 ? `You carried out ${run.carried} gold. ` : ''}
        Now hide a pool for the next player:
      </p>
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
  onShare: () => Promise<void>;
  onSeeMap: () => void;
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

/** Reddit's own toast; the local preview has none, so it falls back silently. */
const toast = (text: string) => {
  try {
    showToast(text);
  } catch {
    // Not on Reddit.
  }
};

/** One of today's best lists: a ranked top three, your own name in gold. */
const Leaderboard = ({
  title,
  icon,
  rows,
  you,
}: {
  title: string;
  icon: ReactNode;
  rows: { name: string; value: number }[];
  you: string | null;
}) => (
  <section className="board-list">
    <h3>
      {icon}
      {title}
    </h3>
    <ol>
      {rows.map((r) => (
        <li key={r.name} className={r.name === you ? 'you' : ''}>
          <span className="who">{r.name}</span>
          <b>{r.value}</b>
        </li>
      ))}
    </ol>
  </section>
);

/** The end of the day, as a card on top of the map. */
const Results = ({ daily, run, hero, onShare, onSeeMap }: ResultsProps) => {
  const [posting, setPosting] = useState(false);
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

  const brag = async () => {
    setPosting(true);
    await onShare();
    setPosting(false);
    toast('Your result is in the comments.');
  };

  return (
    <div className="sheet-backdrop">
      <div
        className="sheet results"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <HeroPose hero={hero} mood={run.escaped ? 'happy' : 'sad'} />
        <h2 id="result-title">
          {!run.escaped
            ? 'The room got you'
            : run.placed !== null
              ? 'Your trap is set'
              : 'You escaped'}
        </h2>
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
            {explain && 'Skulls on the map mark where people died today. '}
            Deadliest tile: row {Math.floor(worst.tile / run.width) + 1}, column{' '}
            {(worst.tile % run.width) + 1} (
            {worst.count === 1 ? '1 death' : `${worst.count} deaths`}).
          </p>
        )}
        {daily.shareText && !daily.shared && (
          <button
            className="primary"
            disabled={posting}
            onClick={() => void brag()}
          >
            {posting ? 'Posting…' : 'Brag in the comments'}
          </button>
        )}
        {daily.shared && <p className="posted">Posted in the comments.</p>}
        <button onClick={onSeeMap}>See the map</button>
        {(trappers.length > 0 || richest.length > 0) &&
          (boards ? (
            <div className="boards">
              {trappers.length > 0 && (
                <Leaderboard
                  title="Top trappers"
                  icon={<Skull />}
                  rows={trappers
                    .slice(0, 3)
                    .map((t) => ({ name: t.name, value: t.caught }))}
                  you={daily.username}
                />
              )}
              {richest.length > 0 && (
                <Leaderboard
                  title="Richest"
                  icon={<Coin />}
                  rows={richest
                    .slice(0, 3)
                    .map((r) => ({ name: r.name, value: r.gold }))}
                  you={daily.username}
                />
              )}
            </div>
          ) : (
            <button className="link" onClick={() => setBoards(true)}>
              Today's best
            </button>
          ))}
      </div>
    </div>
  );
};
/** Practice: pick any weekday's room, in a pop-up over the map. */
/** Opens another day's post (the archive), the Reddit way. */
const goTo = (url: string) => {
  try {
    navigateTo(url);
  } catch {
    // Outside Reddit there is nowhere to go.
  }
};

const Picker = ({
  onPick,
  onClose,
  past,
}: {
  onPick: (twist: Twist) => void;
  onClose: () => void;
  /** Past days' rooms that are still open, with their posts. */
  past: DailyState['archive'];
}) => (
  <div className="sheet-backdrop">
    <div
      className="sheet picker"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-title"
    >
      {past.length > 0 && (
        <>
          <h2 id="practice-title">Past rooms</h2>
          <p>
            The last few days' real rooms, with their players' traps. Just for
            fun.
          </p>
          <div className="past">
            {past.map((p) => (
              <button key={p.room} onClick={() => p.url && goTo(p.url)}>
                #{p.room} <small>{TWISTS[p.twist].day.slice(0, 3)}</small>
              </button>
            ))}
          </div>
        </>
      )}
      <h2 id={past.length > 0 ? undefined : 'practice-title'}>Practice room</h2>
      <p>Try any day's room. It doesn't count.</p>
      <div className="days">
        {[...WEEK.slice(1), WEEK[0]].map((twist) => (
          <button key={twist} onClick={() => onPick(twist)}>
            <small>{TWISTS[twist].day}</small>
            {TWISTS[twist].name}
          </button>
        ))}
      </div>
      <button className="link" onClick={onClose}>
        Close
      </button>
    </div>
  </div>
);

const Game = () => {
  const room = useRoom();
  const { daily, run, event, error, isPractice, hero } = room;
  const [picking, setPicking] = useState(false);
  const [pour, setPour] = useState<TrapKind>('tar');
  const [chosenAt, setChosenAt] = useState<string | null>(null);
  const [seeingMap, setSeeingMap] = useState(false);
  // The game opens on its main page; the room is one tap away.
  const [home, setHome] = useState(true);
  const [changingHero, setChangingHero] = useState(false);
  // The rules, once, the first time someone stands in a room.
  // 'auto' waits until they're walking a room; 'open' is the ? button.
  const [howToState, setHowToState] = useState<'auto' | 'open' | null>(() =>
    sawHowTo() ? null : 'auto'
  );
  const howTo =
    howToState === 'open' ||
    (howToState === 'auto' && !home && run?.phase === 'walk');
  const setHowTo = (open: boolean) => setHowToState(open ? 'open' : null);
  // Each move plays its sound; buttons give a soft pluck. The first tap
  // anywhere starts the music (phones only allow audio after a tap).
  useEffect(() => {
    if (!event) return;
    soundFor(event).forEach(play);
    // A buzz when a pool or the floor gets you (Android phones; iPhones ignore it).
    if ((event.kind === 'hit' || event.kind === 'fall') && soundOn()) {
      try {
        navigator.vibrate?.(event.dead ? [90, 60, 180] : 120);
      } catch {
        // No vibration here.
      }
    }
  }, [event]);
  // Walking a room: wind and suspense. Menus and pop-ups: the music.
  const inRoom = !home && !!hero && run?.phase === 'walk' && !picking;
  useEffect(() => setScene(inRoom ? 'room' : 'music'), [inRoom]);
  // Try the music as the main page opens; some phones wait for the first tap.
  useEffect(() => startMusic(), []);
  useEffect(() => {
    const click = (e: MouseEvent) => {
      startMusic();
      if (
        e.target instanceof Element &&
        e.target.closest('button:not(.tile):not(.audio)')
      )
        play('tap');
    };
    document.addEventListener('click', click, true);
    return () => document.removeEventListener('click', click, true);
  }, []);

  if (!daily) {
    return (
      <main>
        <p>{error ?? 'Opening the room…'}</p>
        {error && <button onClick={() => void room.retry()}>Try again</button>}
      </main>
    );
  }

  const twist = run?.twist ?? daily.twist;
  const { todayUrl } = daily;
  // Out of today's room: the results sit in a card on top of the map.
  const done = !isPractice && run?.phase === 'done';
  // The pool pop-up shows once per escape, until a pool is picked.
  const placeKey = run
    ? `${isPractice ? 'practice' : 'daily'}-${run.moves}`
    : '';
  const poured: TrapKind = run?.pourable.includes(pour) ? pour : 'tar';
  const info = TWISTS[twist];
  const pick = (t: Twist) => {
    setPicking(false);
    setHome(false);
    room.startPractice(t);
  };

  const picker = picking && (
    <Picker
      onPick={pick}
      onClose={() => setPicking(false)}
      past={daily.archive.filter((p) => p.url && p.room !== daily.room)}
    />
  );

  if (home && changingHero) {
    const midRun = !isPractice && run && run.moves > 0 && run.phase === 'walk';
    return (
      <main data-twist={twist}>
        <div className="audio-corner">
          <AudioToggles />
        </div>
        <HeroPicker
          current={hero}
          onPick={(next) => {
            room.pickHero(next);
            setChangingHero(false);
          }}
        />
        {midRun && (
          <p className="hint">
            You're mid-room: the new hero walks from your next room.
          </p>
        )}
        <button onClick={() => setChangingHero(false)}>Back</button>
      </main>
    );
  }

  if (home) {
    return (
      <Home
        daily={daily}
        run={isPractice ? null : run}
        onPlay={() => {
          if (isPractice) room.leavePractice();
          setHome(false);
        }}
        onPractice={() => setPicking(true)}
        onHowTo={() => setHowTo(true)}
        onChangeHero={() => setChangingHero(true)}
      >
        {picker}
        {howTo && (
          <HowTo
            hero={hero ?? { element: 'pyr', look: 'girl' }}
            onClose={() => setHowTo(false)}
            opened
          />
        )}
      </Home>
    );
  }

  // The element is picked once, the very first time; it is remembered after that.
  if (!hero) {
    return (
      <main data-twist={twist}>
        <div className="audio-corner">
          <AudioToggles>
            <HomeButton onClick={() => setHome(true)} />
          </AudioToggles>
        </div>
        <HeroPicker current={hero} onPick={room.pickHero} />
      </main>
    );
  }

  return (
    <main data-twist={twist} className={run && run.width > 5 ? 'wide' : ''}>
      {/* Gold top left, the room in the middle, hearts top right. */}
      <header>
        <div className="hud-left">
          {run && (
            <span
              className="carried"
              aria-label={`${run.carried} gold carried`}
            >
              <Coin /> {run.carried}
            </span>
          )}
          <AudioToggles>
            <button
              className="audio"
              aria-label="How to play"
              onClick={() => setHowTo(true)}
            >
              <HelpIcon />
            </button>
          </AudioToggles>
        </div>
        <Transition
          id={
            howTo
              ? 'howto'
              : picking
                ? 'practice-picker'
                : run?.phase === 'place' && chosenAt !== placeKey
                  ? 'escaped'
                  : done && !seeingMap
                    ? 'results'
                    : `${isPractice ? 'practice' : 'room'}-${twist}`
          }
        />
        <div className="title">
          <h1>{isPractice ? 'Practice' : `Room #${daily.room}`}</h1>
          <span className="twist">
            {isPractice ? '' : `${info.day} · `}
            {info.name}
          </span>
        </div>
        <div className="hud-right">
          <span
            className="hearts"
            aria-label={run ? `${run.lives} lives left` : undefined}
          >
            {run &&
              [...Array(run.maxLives).keys()].map((i) => (
                <Heart key={i} full={i < run.lives} />
              ))}
          </span>
          <HomeButton onClick={() => setHome(true)} />
        </div>
      </header>
      {!isPractice && daily.room !== daily.today && (
        <p className="notice archive" role="status">
          Past room, open a few more days. No streak here.{' '}
          {todayUrl && (
            <button className="link inline" onClick={() => goTo(todayUrl)}>
              Today's room
            </button>
          )}
        </p>
      )}
      {!isPractice && daily.caughtSince > 0 && (
        <p className="notice" role="status">
          While you were away, your traps caught {daily.caughtSince}{' '}
          {daily.caughtSince === 1 ? 'explorer' : 'explorers'}.
        </p>
      )}
      {!done && <p className="rule">{info.rule}</p>}

      {done && run && !seeingMap && (
        <Results
          daily={daily}
          run={run}
          hero={hero}
          onShare={room.share}
          onSeeMap={() => setSeeingMap(true)}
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
          {howTo && (
            <HowTo
              hero={hero}
              onClose={() => setHowTo(false)}
              opened={howToState === 'open'}
            />
          )}
          {run.phase === 'place' && chosenAt !== placeKey && (
            <PourSheet
              run={run}
              hero={hero}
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
            event={event}
            onTile={(tile) => {
              if (run.phase === 'place') play('pour');
              room.tap(tile, poured);
            }}
          />
        </>
      ) : (
        <p className="message">
          Log in to Reddit to play today's room. You can still practise.
        </p>
      )}

      {picking ? (
        <Picker
          onPick={pick}
          onClose={() => setPicking(false)}
          past={daily.archive.filter((p) => p.url && p.room !== daily.room)}
        />
      ) : (
        <footer>
          {isPractice ? (
            <>
              <button onClick={() => setPicking(true)}>Another one</button>
              <button onClick={room.leavePractice}>Back to today</button>
            </>
          ) : (
            (!run || run.phase === 'done') && (
              <>
                {done && seeingMap && (
                  <button onClick={() => setSeeingMap(false)}>
                    Show results
                  </button>
                )}
                <button onClick={() => setPicking(true)}>Practice room</button>
              </>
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
