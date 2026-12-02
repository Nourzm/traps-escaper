import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyState, ErrorResponse, MoveResponse } from '../shared/api';
import {
  applyMove,
  buildRoom,
  ELEMENTS,
  makeRoom,
  newRun,
  placeTrap,
  toView,
  type Element,
  type Hero,
  type MoveEvent,
  type Run,
  type RunView,
  type Trap,
  type TrapKind,
  type Twist,
} from '../shared/game';

async function call<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(
    path,
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : undefined
  );
  if (!res.ok) {
    const error = (await res.json().catch(() => null)) as ErrorResponse | null;
    throw new Error(error?.message ?? 'The room did not answer. Try again.');
  }
  return (await res.json()) as T;
}

/**
 * A practice room: house poison plus stand-ins for the players' pools,
 * one of them lava and one water so both elements get to wade.
 */
const practiceRun = (twist: Twist, element: Element): Run => {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const { layout, house } = makeRoom(seed, twist);
  const extra = Math.max(0, layout.community - 1);
  const taken = new Set(house.map((t) => t.tile));
  const kinds: TrapKind[] = ['lava', 'water', 'tar'];
  const players: Trap[] = makeRoom(seed, twist, extra)
    .house.filter((t) => !taken.has(t.tile) && !layout.coins.includes(t.tile))
    .map((t, i) => ({
      tile: t.tile,
      owner: null,
      kind: kinds[i % kinds.length] ?? 'tar',
    }));
  return newRun(layout, buildRoom(layout, house, players), [], element);
};

const GUEST_KEY = 'lat-hero';

/** A logged-out visitor's character, if they picked one before on this device. */
const readGuest = (): Hero | null => {
  try {
    const [element, look] = (localStorage.getItem(GUEST_KEY) ?? '').split(':');
    const el = ELEMENTS.find((e) => e === element);
    const lk = look === 'girl' || look === 'boy' ? look : undefined;
    return el && lk ? { element: el, look: lk } : null;
  } catch {
    return null;
  }
};

/** The daily room (server) or a throwaway practice room (local). */
export function useRoom() {
  const [daily, setDaily] = useState<DailyState | null>(null);
  const [practice, setPractice] = useState<Run | null>(null);
  // Logged-out visitors pick a character for practice; remembered on this device.
  const [guest, setGuest] = useState<Hero | null>(readGuest);
  const [event, setEvent] = useState<MoveEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  // One request at a time, so a double tap can't move twice.
  const guard = useCallback(async (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      busy.current = false;
    }
  }, []);

  const load = useCallback(
    () => guard(async () => setDaily(await call<DailyState>('/api/state'))),
    [guard]
  );

  useEffect(() => {
    let live = true;
    call<DailyState>('/api/state')
      .then((state) => live && setDaily(state))
      .catch(
        (err: unknown) =>
          live && setError(err instanceof Error ? err.message : String(err))
      );
    return () => {
      live = false;
    };
  }, []);

  const hero = daily?.hero ?? guest;
  const run: RunView | null = practice
    ? toView(practice)
    : (daily?.run ?? null);

  const tap = (tile: number, kind: TrapKind) => {
    if (!run) return;
    if (practice) {
      if (practice.phase === 'place') {
        setPractice(placeTrap(practice, tile, kind));
      } else {
        const result = applyMove(practice, tile);
        setPractice(result.run);
        setEvent(result.event);
      }
      return;
    }
    void guard(async () => {
      if (run.phase === 'place') {
        setDaily(await call<DailyState>('/api/place', { tile, kind }));
      } else {
        const res = await call<MoveResponse>('/api/move', { tile });
        setDaily(res.state);
        setEvent(res.event);
      }
    });
  };

  return {
    daily,
    run,
    hero,
    event,
    error,
    isPractice: practice !== null,
    tap,
    retry: load,
    pickHero: (next: Hero) => {
      setGuest(next);
      try {
        localStorage.setItem(GUEST_KEY, `${next.element}:${next.look}`);
      } catch {
        // Private mode: they'll be asked again next time.
      }
      if (!daily?.loggedIn) return;
      void guard(async () =>
        setDaily(await call<DailyState>('/api/hero', next))
      );
    },
    share: () =>
      guard(async () => setDaily(await call<DailyState>('/api/share', {}))),
    startPractice: (twist: Twist) => {
      setEvent(null);
      setPractice(practiceRun(twist, hero?.element ?? 'pyr'));
    },
    leavePractice: () => {
      setEvent(null);
      setPractice(null);
    },
  };
}
