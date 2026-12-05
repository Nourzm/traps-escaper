import type { DailyState } from '../shared/api';
import { TWISTS } from '../shared/game';

/** Today's room on its stone tablet: the day and its rule. */
export const TodayTablet = ({ daily }: { daily: DailyState }) => (
  <p className="today">
    <b>
      {TWISTS[daily.twist].day} · {TWISTS[daily.twist].name}
    </b>
    <span>{TWISTS[daily.twist].rule}</span>
  </p>
);

/**
 * The day's news on the floor between the two heroes: whether this is a past
 * room, and how many have played. Nothing at all while it would say nothing.
 */
export const CrowdLine = ({ daily }: { daily: DailyState }) => {
  const past = daily.room !== daily.today;
  const { players, escaped } = daily.stats;
  if (!past && players === 0) return null;
  return (
    <p className="crowd-line">
      {past && <span>From the archive, just for fun</span>}
      {players > 0 && (
        <>
          <span>
            {players} {players === 1 ? 'explorer' : 'explorers'}
            {past ? '' : ' today'}
          </span>
          <span>{escaped} got out</span>
        </>
      )}
    </p>
  );
};
