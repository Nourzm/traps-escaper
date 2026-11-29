import { DOOR, TILES, WIDTH, neighbors, type RunView } from '../shared/game';
import { Door, Explorer, Grave, Spikes } from './art';

type Props = {
  run: RunView;
  avatars: Record<string, string>;
  fallen: Record<number, string>;
  username: string | null;
  onTile: (tile: number) => void;
};

const label = (tile: number) =>
  `row ${Math.floor(tile / WIDTH) + 1}, column ${(tile % WIDTH) + 1}`;

export const Board = ({ run, avatars, fallen, username, onTile }: Props) => {
  const seen = new Map(run.seen.map((s) => [s.tile, s.draft]));
  const graves = new Map(run.graves.map((g) => [g.tile, g]));
  const traps = new Map(run.traps?.map((t) => [t.tile, t]));
  const avatar = username ? avatars[username] : undefined;

  return (
    <div className="board">
      {[...Array(TILES).keys()].map((tile) => {
        const grave = graves.get(tile);
        const trap = traps.get(tile);
        const reachable =
          run.phase === 'walk' && neighbors(run.pos).includes(tile) && !grave;
        const free = run.phase === 'place' && !run.blocked.includes(tile);
        const yours = run.placed === tile;
        const classes = ['tile'];
        if (seen.has(tile)) classes.push('seen');
        if (seen.get(tile)) classes.push('draft');
        if (reachable) classes.push('reachable');
        if (free) classes.push('free');
        if (grave) classes.push('grave');
        if (yours) classes.push('yours');

        // A grave wears the face of who fell; a bare trap, of who set it.
        const face = grave ? fallen[tile] : trap?.owner;
        let art = null;
        let what = 'unexplored';
        if (yours) {
          art = <Spikes color="#c9a2ff" />;
          what = 'your trap';
        } else if (tile === run.pos && run.phase === 'walk') {
          art = avatar ? <img src={avatar} alt="" /> : <Explorer />;
          what = 'you';
        } else if (grave) {
          art = <Grave />;
          what = 'a grave, trapped';
        } else if (trap) {
          art = <Spikes />;
          what = 'trap';
        } else if (tile === DOOR) {
          art = <Door />;
          what = 'exit door';
        } else if (seen.has(tile)) {
          what = seen.get(tile) ? 'explored, trap nearby' : 'explored, safe';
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
