import type { DayResponse } from '@our-players/shared';
import { spokenStart } from './format';
import { bySide, sideHeader } from './side';
import { teamName } from './team-names';

type Side = 'away' | 'home';

export type TonightRow = {
  gameId: string;
  side: Side;
  team: string;
  names: string[];
  line: string;
  status: string;
  league: DayResponse['games'][number]['league'];
  label: string;
};

// The morning page's second answer, who plays tonight: only on the latest game day once the device's
// date has moved past it, one row per side with your players in games still to start or under way,
// by start time and away first.
export function tonightRows(
  day: DayResponse | undefined,
  today: string,
  latest: string | null,
  selected: string,
  locale?: string,
  timeZone?: string,
): TonightRow[] {
  if (!day || latest === null || selected !== latest || today <= latest) return [];
  return day.games
    .filter((g) => (g.status === 'SCHEDULED' || g.status === 'LIVE') && g.rows.length > 0)
    .sort((a, b) => a.startTimeUtc.localeCompare(b.startTimeUtc))
    .flatMap((g) =>
      bySide(g.rows).map(({ side, rows }) => {
        const header = sideHeader(g, side, locale, timeZone);
        const names = rows.map((r) => `${r.player.firstName} ${r.player.lastName}`);
        const other = g[side === 'away' ? 'home' : 'away'].abbrev;
        const when =
          g.status === 'LIVE' ? header.status : spokenStart(g.startTimeUtc, locale, timeZone);
        return {
          gameId: g.id,
          side,
          team: header.team,
          names,
          line: header.line,
          status: header.status,
          league: g.league,
          label: `Tonight: ${names.join(', ')}. ${teamName(g.league, header.team)} versus ${teamName(g.league, other)}, ${when}, ${g.league}, open game`,
        };
      }),
    );
}

const CAP = 5;

// Up to five rows whole; past that four, and the games left over counted once each.
export function tonightCap<R extends { gameId: string }>(
  rows: readonly R[],
): { shown: R[]; more: number } {
  if (rows.length <= CAP) return { shown: [...rows], more: 0 };
  const shown = rows.slice(0, CAP - 1);
  return { shown, more: new Set(rows.slice(CAP - 1).map((r) => r.gameId)).size };
}
