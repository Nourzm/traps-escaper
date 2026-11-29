import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyState, ErrorResponse, MoveResponse } from '../shared/api';
import {
  applyMove,
  buildRoom,
  houseTraps,
  newRun,
  placeTrap,
  toView,
  HOUSE_TRAPS,
  COMMUNITY_TRAPS,
  type MoveEvent,
  type Run,
  type RunView,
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

const practiceRun = (): Run => {
  const seed = Math.floor(Math.random() * 2 ** 31);
  const count = HOUSE_TRAPS + COMMUNITY_TRAPS - 1;
  return newRun(buildRoom(houseTraps(seed, count), []));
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
      .catch((err: unknown) => live && setError(err instanceof Error ? err.message : String(err)));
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
    startPractice: () => {
      setEvent(null);
      setPractice(practiceRun());
    },
    leavePractice: () => {
      setEvent(null);
      setPractice(null);
    },
  };
}
