import type { DailyState } from '../shared/api';
import { TWISTS } from '../shared/game';

/** Today's room on its stone tablet: the day, the rule, and one faint line of news. */
export const TodayTablet = ({ daily }: { daily: DailyState }) => {
  const past = daily.room !== daily.today;
  const { players, escaped } = daily.stats;
  return (
    <p className="today">
      <b>
        {TWISTS[daily.twist].day} · {TWISTS[daily.twist].name}
      </b>
      <span>{TWISTS[daily.twist].rule}</span>
      {(past || players > 0) && (
        <small className="crowd">
          {past ? 'From the archive, just for fun' : ''}
          {past && players > 0 ? ' · ' : ''}
          {players > 0 &&
            `${players} ${players === 1 ? 'explorer' : 'explorers'}${
              past ? '' : ' today'
            } · ${escaped} got out`}
        </small>
      )}
    </p>
  );
};
