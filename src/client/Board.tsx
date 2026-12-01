import type { Death } from '../shared/api';
import { kindOf, tileCount, type Hero as HeroType, type RunView } from '../shared/game';
import { Coin, Crack, Door, Grave, Hero, Pool, Skull, Wall } from './art';

type Props = {
  run: RunView;
  hero: HeroType;
  avatars: Record<string, string>;
  /** Today's death map; only sent once the player is out of the room. */
  deaths: Death[];
  onTile: (tile: number) => void;
};

export const Board = ({ run, hero, avatars, deaths, onTile }: Props) => {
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
              <Hero hero={hero} />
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
            {death && (
              <span className="deaths" title={death.names.map((n) => `u/${n}`).join(', ')}>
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
