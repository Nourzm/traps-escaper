import { tileCount, type RunView } from '../shared/game';
import { Coin, Crack, Door, Explorer, Grave, Spikes, Wall } from './art';

type Props = {
  run: RunView;
  avatars: Record<string, string>;
  fallen: Record<number, string>;
  username: string | null;
  onTile: (tile: number) => void;
};

export const Board = ({ run, avatars, fallen, username, onTile }: Props) => {
  const seen = new Map(run.seen.map((s) => [s.tile, s.draft]));
  const graves = new Map(run.graves.map((g) => [g.tile, g]));
  const traps = new Map(run.traps?.map((t) => [t.tile, t]));
  const avatar = username ? avatars[username] : undefined;
  const label = (tile: number) =>
    `row ${Math.floor(tile / run.width) + 1}, column ${(tile % run.width) + 1}`;
  const dark = run.twist === 'dark' && run.phase === 'walk';
  const lit = new Set([run.pos, ...run.options]);

  return (
    <div className={`board cols-${run.width} ${dark ? 'dark' : ''}`}>
      {[...Array(tileCount(run)).keys()].map((tile) => {
        const grave = graves.get(tile);
        const trap = traps.get(tile);
        const wall = run.walls.includes(tile);
        const broken = run.collapsed.includes(tile);
        const door = run.doors.includes(tile);
        const coin = run.coins.includes(tile);
        const reachable = run.options.includes(tile);
        const free = run.phase === 'place' && !run.blocked.includes(tile);
        const yours = run.placed === tile;
        const draft = seen.get(tile);
        const classes = ['tile'];
        if (seen.has(tile)) classes.push('seen');
        if (draft) classes.push('draft');
        if (reachable) classes.push('reachable');
        if (free) classes.push('free');
        if (grave) classes.push('grave');
        if (yours) classes.push('yours');
        if (wall) classes.push('wall');
        if (broken) classes.push('broken');
        if (dark && !lit.has(tile)) classes.push('unlit');

        // A grave wears the face of who fell; a bare trap, of who set it.
        const face = grave ? fallen[tile] : trap?.owner;
        let art = null;
        let what = 'unexplored';
        if (wall) {
          art = <Wall />;
          what = 'wall';
        } else if (yours) {
          art = <Spikes color="#c9a2ff" />;
          what = 'your trap';
        } else if (tile === run.pos && run.phase === 'walk') {
          art = avatar ? <img src={avatar} alt="" /> : <Explorer />;
          what = 'you';
        } else if (grave) {
          art = <Grave />;
          what = 'a grave, trapped';
        } else if (trap) {
          art = door ? (
            <>
              <Door />
              <span className="snare">
                <Spikes />
              </span>
            </>
          ) : (
            <Spikes />
          );
          what = door ? 'fake door, trapped' : 'trap';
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
                ? 'explored, trap nearby'
                : 'explored, safe';
        }

        return (
          <button
            key={tile}
            className={classes.join(' ')}
            disabled={!reachable && !free}
            onClick={() => onTile(tile)}
            aria-label={`${label(tile)}: ${what}`}
          >
            {art}
            {face && avatars[face] && (
              <img className="owner" src={avatars[face]} alt={`u/${face}`} />
            )}
          </button>
        );
      })}
    </div>
  );
};
