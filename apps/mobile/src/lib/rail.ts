import {
  type DayGameResponse,
  type DayResponse,
  dnpText,
  type GameSummary,
  type LineStats,
  type PlayerRow,
  type PublicId,
  savePct,
  toi,
} from '@our-players/shared';
import { count, plusMinus } from './format';
import { extraTime, settled } from './player-page';
import { teamName } from './team-names';

// One of your players on the rail or the bench: his row, and the game and night it is from.
export type Hung = { game: DayGameResponse; row: PlayerRow; date: string };

// What he did, in words a fan would say first, and the rest of the line under it.
export function feat(line: LineStats): { big: string; rest: string } {
  switch (line.kind) {
    case 'hockey_skater': {
      const s = line.stats;
      const tail = [
        `${plusMinus(s.plusMinus)}`,
        count(s.shots, 'shot'),
        `${toi(s.toiSeconds)} on ice`,
      ];
      if (s.goals > 0)
        return {
          big: count(s.goals, 'goal'),
          rest: [s.assists > 0 ? count(s.assists, 'assist') : null, ...tail]
            .filter(Boolean)
            .join(', '),
        };
      return {
        big: s.assists > 0 ? count(s.assists, 'assist') : 'No points',
        rest: tail.join(', '),
      };
    }
    case 'hockey_goalie': {
      const s = line.stats;
      return {
        big: count(s.saves, 'save'),
        rest: [
          s.savePct === null ? null : savePct(s.savePct),
          `${s.goalsAgainst} let in`,
          s.decision === null ? 'no decision' : null,
        ]
          .filter(Boolean)
          .join(', '),
      };
    }
    case 'basketball_player': {
      const s = line.stats;
      return {
        big: count(s.points, 'point'),
        rest: `${s.rebounds} reb, ${s.assists} ast, ${s.minutes} min`,
      };
    }
  }
}

// How big his night was, roughly on one scale for all three kinds: about 1 is a good one. Only ever orders the
// rail, so it is never shown as a number.
export function shine(line: LineStats): number {
  switch (line.kind) {
    case 'hockey_skater':
      return line.stats.goals + 0.7 * line.stats.assists + 0.03 * line.stats.shots;
    case 'hockey_goalie': {
      const { savePct: pct, saves, decision } = line.stats;
      if (pct === null) return 0;
      return Math.max(0, (pct - 0.88) * 12) + saves * 0.01 + (decision === 'W' ? 0.5 : 0);
    }
    case 'basketball_player': {
      const { points, rebounds, assists } = line.stats;
      return (points + 1.2 * rebounds + 1.5 * assists) / 25;
    }
  }
}

const all = (day: Pick<DayResponse, 'gameDate' | 'games'>): Hung[] =>
  day.games.flatMap((game) => game.rows.map((row) => ({ game, row, date: day.gameDate })));

// The night's shirts: favorites first, then the biggest night. A game still to be played or without its box score
// keeps its players on the rail, after those with a line, by start time.
export function hung(
  day: Pick<DayResponse, 'gameDate' | 'games'>,
  favorites: readonly PublicId[],
): Hung[] {
  const rank = ({ row }: Hung) => (row.type === 'line' ? shine(row.line) : -1);
  const fav = ({ row }: Hung) => Number(favorites.includes(row.player.id));
  return all(day)
    .filter(({ row }) => row.type === 'line' || row.type === 'upcoming')
    .sort(
      (a, b) =>
        fav(b) - fav(a) ||
        rank(b) - rank(a) ||
        a.game.startTimeUtc.localeCompare(b.game.startTimeUtc),
    );
}

// Dressed or not, they did not play: folded on the bench under the rail.
export const satOut = (day: Pick<DayResponse, 'gameDate' | 'games'>): Hung[] =>
  all(day).filter(({ row }) => row.type === 'dnp' || row.type === 'not-in-lineup');

// The rest of the squad: everyone of yours seen in the nights before this one, each with his newest game he played.
// `nights`: any order; ones still loading are left out by the caller.
export function restOfSquad(
  day: Pick<DayResponse, 'gameDate' | 'games'>,
  nights: readonly Pick<DayResponse, 'gameDate' | 'games'>[],
): Hung[] {
  const here = new Set(all(day).map(({ row }) => row.player.id));
  const found = new Map<PublicId, Hung>();
  for (const night of [...nights].sort((a, b) => b.gameDate.localeCompare(a.gameDate))) {
    if (night.gameDate >= day.gameDate) continue;
    for (const h of all(night)) {
      const { id } = h.row.player;
      if (h.row.type === 'line' && !here.has(id) && !found.has(id)) found.set(id, h);
    }
  }
  return [...found.values()];
}

type Side = 'away' | 'home';

// "Won 137–131 in OT" from his side; null while there is no final score.
export function resultWords(
  game: Pick<GameSummary, 'status' | 'endedIn' | 'away' | 'home'>,
  side: Side,
): string | null {
  const own = game[side].score;
  const opp = game[side === 'away' ? 'home' : 'away'].score;
  if (own === null || opp === null) return null;
  const score = `${own}–${opp}`;
  if (!settled(game)) return score;
  const extra = extraTime(game.endedIn);
  const verb = own > opp ? 'Won' : own < opp ? 'Lost' : 'Drew';
  return `${verb} ${score}${extra === 'SO' ? ' in a shootout' : extra ? ' in OT' : ''}`;
}

// "at DAL" or "vs DAL"; spoken and roomy places get the full name.
export function opponent(
  game: Pick<GameSummary, 'league' | 'away' | 'home'>,
  side: Side,
  full = false,
): string {
  const { abbrev } = game[side === 'away' ? 'home' : 'away'];
  return `${side === 'away' ? 'at' : 'vs'} ${full ? teamName(game.league, abbrev) : abbrev}`;
}

export function whyNot(row: PlayerRow): string {
  if (row.type === 'dnp') {
    const text = dnpText(row.reason).replace(/^DNP( — )?/, '');
    return text === '' ? 'Dressed, did not play' : `Did not play: ${lower(text)}`;
  }
  return 'Not in the lineup';
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
