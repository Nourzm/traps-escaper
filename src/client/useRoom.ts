import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyState, ErrorResponse, MoveResponse } from '../shared/api';
import {
  applyMove,
  buildRoom,
  makeRoom,
  newRun,
  placeTrap,
  toView,
  type MoveEvent,
  type Run,
  type RunView,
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

/** A practice room: house traps stand in for the players' ones. */
const practiceRun = (twist: Twist): Run => {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const { layout } = makeRoom(seed, twist);
  const extra = Math.max(0, layout.community - 1);
  const house = makeRoom(seed, twist, extra).house.filter(
    (t) => !layout.coins.includes(t.tile)
  );
  return newRun(layout, buildRoom(layout, house, []));
};

/** The daily room (server) or a throwaway practice room (local). */
export function useRoom() {
  const [daily, setDaily] = useState<DailyState | null>(null);
  const [practice, setPractice] = useState<Run | null>(null);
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

  const run: RunView | null = practice ? toView(practice) : (daily?.run ?? null);

  const tap = (tile: number) => {
    if (!run) return;
    if (practice) {
      if (practice.phase === 'place') {
        setPractice(placeTrap(practice, tile));
      } else {
        const result = applyMove(practice, tile);
        setPractice(result.run);
        setEvent(result.event);
      }
      return;
    }
    void guard(async () => {
      if (run.phase === 'place') {
        setDaily(await call<DailyState>('/api/place', { tile }));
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
    event,
    error,
    isPractice: practice !== null,
    tap,
    retry: load,
    share: () =>
      guard(async () => setDaily(await call<DailyState>('/api/share', {}))),
    startPractice: (twist: Twist) => {
      setEvent(null);
      setPractice(practiceRun(twist));
    },
    leavePractice: () => {
      setEvent(null);
      setPractice(null);
    },
  };
}
