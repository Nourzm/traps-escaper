import { useState } from 'react';
import type { Death } from '../shared/api';
import {
  kindOf,
  tileCount,
  type Hero as HeroType,
  type MoveEvent,
  type RunView,
} from '../shared/game';
import { Coin, Crack, Door, Grave, Hero, Pool, Skull, Wall } from './art';

type Props = {
  run: RunView;
  hero: HeroType;
  avatars: Record<string, string>;
  /** Today's death map; only sent once the player is out of the room. */
  deaths: Death[];
  /** The last move, for its splash or sparkle. */
  event: MoveEvent | null;
  onTile: (tile: number) => void;
};

/** Which way the hero hops in: only a step to a neighbour hops. */
function hopFrom(from: number, to: number, width: number): string {
  const dx = (from % width) - (to % width);
  const dy = Math.floor(from / width) - Math.floor(to / width);
  if (Math.abs(dx) + Math.abs(dy) !== 1) return '';
  return dx > 0
    ? 'from-right'
    : dx < 0
      ? 'from-left'
      : dy > 0
        ? 'from-below'
        : 'from-above';
}

export const Board = ({ run, hero, avatars, deaths, event, onTile }: Props) => {
  // Where the hero stood before this move, so a step can hop from there.
  // Worked out once per move (React's "adjust state while rendering"), so
  // later re-renders don't cut the hop short.
  const { width, pos, moves } = run;
  const [track, setTrack] = useState({ pos, moves, hop: '' });
  let hop = track.hop;
  if (track.moves !== moves) {
    hop = hopFrom(track.pos, pos, width);
    setTrack({ pos, moves, hop });
  }
  // A splash where a pool was touched, a sparkle where gold was picked up.
  const splashAt =
    event?.kind === 'hit' || event?.kind === 'wade' ? event.trap.tile : null;
  const sparkleAt =
    (event?.kind === 'step' ||
      event?.kind === 'wade' ||
      event?.kind === 'escape') &&
    event.coin
      ? run.pos
      : null;
  const died = new Map(deaths.map((d) => [d.tile, d]));
  const seen = new Map(run.seen.map((s) => [s.tile, s.draft]));
  const graves = new Map(run.graves.map((g) => [g.tile, g]));
  const waded = new Map(run.waded.map((t) => [t.tile, t]));
  const traps = new Map(run.traps?.map((t) => [t.tile, t]));
  const label = (tile: number) =>
    `row ${Math.floor(tile / run.width) + 1}, column ${(tile % run.width) + 1}`;
  const dark = run.twist === 'dark' && run.phase === 'walk';
  const lit = new Set([run.pos, ...run.options]);

  return (
    <div className={`board cols-${run.width} ${dark ? 'dark' : ''}`}>
      {[...Array(tileCount(run)).keys()].map((tile) => {
        const grave = graves.get(tile);
        const trap = traps.get(tile) ?? waded.get(tile) ?? grave;
        const wall = run.walls.includes(tile);
        const broken = run.collapsed.includes(tile);
        const door = run.doors.includes(tile);
        const coin = run.coins.includes(tile);
        const reachable = run.options.includes(tile);
        const free = run.phase === 'place' && !run.blocked.includes(tile);
        const yours = run.placed === tile;
        const draft = seen.get(tile);
        const here = tile === run.pos && run.phase === 'walk';
        const classes = ['tile'];
        if (seen.has(tile)) classes.push('seen');
        if (draft) classes.push('draft');
        if (reachable) classes.push('reachable');
        if (free) classes.push('free');
        if (grave) classes.push('grave');
        if (yours) classes.push('yours');
        if (wall) classes.push('wall');
        if (broken) classes.push('broken');
        if (trap) classes.push(`pool-${kindOf(trap)}`);
        if (dark && !lit.has(tile)) classes.push('unlit');

        const death = died.get(tile);
        if (death) classes.push('deadly');
        // A trap wears the face of who set it; a death spot, of who fell there.
        const face = trap?.owner ?? death?.names[0];
        let art = null;
        let what = 'unexplored';
        if (wall) {
          art = <Wall />;
          what = 'wall';
        } else if (yours) {
          art = <Pool kind={run.pour ?? 'tar'} />;
          what = `your ${run.pour ?? 'tar'} pool`;
        } else if (here) {
          art = (
            <>
              {trap && (
                <span className="under">
                  <Pool kind={kindOf(trap)} />
                </span>
              )}
              <span key={run.moves} className={hop ? `hop ${hop}` : 'hop'}>
                <Hero hero={hero} />
              </span>
            </>
          );
          what = trap ? `you, wading through ${kindOf(trap)}` : 'you';
        } else if (grave) {
          art = <Grave />;
          what = `where you fell, ${kindOf(grave)}`;
        } else if (trap) {
          art = door ? (
            <>
              <Door />
              <span className="snare">
                <Pool kind={kindOf(trap)} />
              </span>
            </>
          ) : (
            <Pool kind={kindOf(trap)} />
          );
          what = door ? 'fake door, poisoned' : `${kindOf(trap)} pool`;
        } else if (door) {
          art = <Door />;
          what = 'exit door';
        } else if (broken) {
          art = <Crack />;
          what = 'broken floor';
        } else if (coin) {
          art = <Coin />;
          what = 'gold coin';
        } else if (seen.has(tile)) {
          what =
            draft === null
              ? 'explored, too dark to tell'
              : draft
                ? 'explored, pool nearby'
                : 'explored, safe';
        }

        return (
          <button
            key={tile}
            className={classes.join(' ')}
            disabled={!reachable && !free}
            onClick={() => onTile(tile)}
            aria-label={`${label(tile)}: ${what}${
              death ? `, ${death.count} died here` : ''
            }`}
          >
            {art}
            {tile === splashAt && event && (
              <span
                key={`splash-${run.moves}`}
                className={
                  event.kind === 'hit' ? 'fx-splash hurt' : 'fx-splash'
                }
              />
            )}
            {tile === sparkleAt && (
              <span key={`gold-${run.moves}`} className="fx-sparkle" />
            )}
            {death && (
              <span
                className="deaths"
                title={death.names.map((n) => `u/${n}`).join(', ')}
              >
                <Skull />
                {death.count}
              </span>
            )}
            {face && avatars[face] && (
              <img className="owner" src={avatars[face]} alt={`u/${face}`} />
            )}
          </button>
        );
      })}
    </div>
  );
};
