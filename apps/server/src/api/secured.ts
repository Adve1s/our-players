import type { BracketStanding, Conference, League } from '@our-players/shared';

export type Racer = {
  season: string;
  conference: Conference;
  division: string | null;
  conferenceRank: number;
  divisionRank: number | null;
  gamesPlayed: number;
  wins: number;
  points: number | null;
};

// The NHL went from 82 games to 84 in 2026-27.
const gamesLeft = (league: League, r: Racer): number =>
  Math.max(0, (league === 'NHL' && r.season >= '2026-27' ? 84 : 82) - r.gamesPlayed);

// What no result can take from a team any more: its seed, or its playoff spot. By our own table, one way for both
// leagues. A tie counts as open until the teams are done, so against the leagues' own marks, which know the
// tie-breakers, it may come some days late but never early (checked on the NHL's last month of 2025-26).
export function secured<T extends Racer>(
  league: League,
  rows: readonly T[],
  row: T,
): BracketStanding['secured'] {
  const has = (r: Racer) => r.points ?? r.wins;
  const most = (r: Racer) => has(r) + gamesLeft(league, r) * (league === 'NHL' ? 2 : 1);
  const others = rows.filter((r) => r !== row && r.conference === row.conference);
  const done = (list: readonly Racer[]) => list.every((r) => gamesLeft(league, r) === 0);
  // The source's order settles a tie of two finished teams. Not yet in the NBA while anyone plays on: a third team
  // that joins the tie changes its order there.
  const above = (a: Racer, b: Racer) =>
    has(a) > most(b) ||
    (done(league === 'NBA' ? [row, ...others] : [a, b]) && a.conferenceRank < b.conferenceRank);

  // A division's top three are ranked in it, everyone else in the conference.
  const rivals =
    row.divisionRank !== null && row.divisionRank <= 3
      ? others.filter((r) => r.division === row.division)
      : others;
  const threats = others.filter((r) => !above(row, r));
  const own = threats.filter((r) => r.division === row.division).length;
  const wildcards = (inDivision: number) => Math.max(0, inDivision - 3);
  const safe =
    league === 'NBA'
      ? threats.length < 6
      : own < 3 || wildcards(own) + wildcards(threats.length - own) < 2;
  const placed = rivals.every((r) => above(row, r) || above(r, row));
  // The NBA's 7th to 10th have a seed in the play-in, not a playoff spot.
  if (placed && (safe || (league === 'NBA' && row.conferenceRank <= 10))) return 'seed';
  return safe ? 'spot' : null;
}
