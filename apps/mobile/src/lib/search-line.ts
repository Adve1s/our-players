import {
  type GameLogEntry,
  type PlayerResponse,
  type PublicId,
  type SeasonStatsEntry,
  savePct,
} from '@our-players/shared';
import { dayEyebrow, dayLabel, monthDay } from './format';
import { sideResult } from './player-page';

// A search row's last-game column: the headline value (`muted` for a DNP or a game over a week old), the
// result tag of his side, "SV · Jan 17" under it, its spoken form, and the side he played for, which the
// row's meta uses when the player has no current team. A `season` figure (no logged game) isn't a game: the
// row shows it as one caption line ("15 PTS this season"), not in the game's big number.
export type SearchLine = {
  kind: 'game' | 'dnp' | 'season';
  mark: 'W' | 'L' | null;
  value: string;
  caption: string;
  muted: boolean;
  label: string;
  team: string | null;
};

// Each row asks for the player's page, so a short term ("ins") stays a few requests; past this the rows
// stay as they were, under the API's 120 a minute.
export const LAST_GAMES_MAX = 8;

export const lastGameIds = (players: readonly { id: PublicId }[]): PublicId[] =>
  players.length > LAST_GAMES_MAX ? [] : players.map((p) => p.id);

const RESULT_WORDS = { W: 'win', L: 'loss' } as const;
const said = (n: number | string, one: string, many: string) =>
  `${n} ${Number(n) === 1 ? one : many}`;

// One number per kind, the one a fan asks first: a scorer's points, a goalie's saves.
function headline(entry: Extract<GameLogEntry, { type: 'line' }>): {
  value: number;
  stat: string;
  spoken: string;
} {
  const { line } = entry;
  if (line.kind === 'hockey_goalie') {
    const n = line.stats.saves;
    return { value: n, stat: 'SV', spoken: said(n, 'save', 'saves') };
  }
  const n = line.stats.points;
  return { value: n, stat: 'PTS', spoken: said(n, 'point', 'points') };
}

function seasonFigure(
  entry: SeasonStatsEntry,
): { value: string; stat: string; spoken: string } | null {
  switch (entry.kind) {
    case 'basketball_player': {
      const s = entry.stats;
      // D-043: ESPN's season rows are totals; per game is what ESPN's own avg* fields show.
      const avg = (entry.basis === 'totals' ? s.points / s.gamesPlayed : s.points).toFixed(1);
      return { value: avg, stat: 'PPG', spoken: `${avg} points per game` };
    }
    case 'hockey_skater': {
      const n = entry.stats.points;
      return { value: String(n), stat: 'PTS', spoken: said(n, 'point', 'points') };
    }
    case 'hockey_goalie': {
      // His season saves total says little; the save percentage is a goalie's season figure.
      const pct = entry.stats.savePct;
      if (pct === undefined) return null;
      return { value: savePct(pct), stat: 'SV%', spoken: `save percentage ${savePct(pct)}` };
    }
  }
}

const DAY_MS = 86_400_000;
const days = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

// "2025-26", the API's season form, for a date: both leagues start in the autumn and end by June.
export function seasonOf(date: string): string {
  const year = Number(date.slice(0, 4));
  const start = Number(date.slice(5, 7)) >= 7 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

// How a last game reads against today: within a week it is news; older, its value is muted; from an
// earlier season or over half a year back, its date also says the year.
export type LineAge = 'recent' | 'older' | 'dated';
export function lineAge(gameDate: string, today: string): LineAge {
  const ago = days(gameDate, today);
  if (ago > 180 || seasonOf(gameDate) !== seasonOf(today)) return 'dated';
  return ago > 7 ? 'older' : 'recent';
}

// The player page's "Sat, Jan 17", with the year when the game is `dated`, as Search's column says it.
export const logDay = (gameDate: string, today: string): string =>
  `${dayLabel(gameDate)}${lineAge(gameDate, today) === 'dated' ? `, ${gameDate.slice(0, 4)}` : ''}`;

// The Recent games title's season suffix ("2024–25"): its rows say "Jan 17" without the year, so once any
// is `dated` the title names the seasons they cover, newest first as the rows run.
export function logSeasons(gameDates: readonly string[], today: string): string | undefined {
  if (!gameDates.some((d) => lineAge(d, today) === 'dated')) return undefined;
  return [...new Set(gameDates.map(seasonOf))].map((s) => s.replace('-', '–')).join(', ');
}

// today is the device's local date, as Today's eyebrow reads it.
export function searchLine(p: PlayerResponse, today: string): SearchLine | null {
  const last = p.gameLog[0];
  if (last) {
    const date = last.game.gameDate;
    const age = lineAge(date, today);
    const when =
      dayEyebrow(date, today) === 'Last night'
        ? 'Last night'
        : `${monthDay(date)}${age === 'dated' ? `, ${date.slice(0, 4)}` : ''}`;
    const team = last.game[last.side].abbrev;
    const spokenWhen = when === 'Last night' ? 'last night' : when;
    if (last.type === 'dnp') {
      return {
        kind: 'dnp',
        mark: null,
        value: 'DNP',
        caption: when,
        muted: true,
        label: `last game: did not play, ${spokenWhen}`,
        team,
      };
    }
    const { mark } = sideResult(last);
    const h = headline(last);
    return {
      kind: 'game',
      mark,
      value: String(h.value),
      caption: `${h.stat} · ${when}`,
      muted: age !== 'recent',
      label: `last game: ${mark ? `${RESULT_WORDS[mark]}, ` : ''}${h.spoken}, ${spokenWhen}`,
      team,
    };
  }
  // The regular season first, as the player page lists it; a season without games says nothing.
  const played = p.seasonStats.filter((s) => s.stats.gamesPlayed > 0);
  const season = played.find((s) => s.seasonType === 'REG') ?? played[0];
  const figure = season && seasonFigure(season);
  if (!season || !figure) return null;
  const range = season.season.replace('-', '–');
  return {
    kind: 'season',
    mark: null,
    value: figure.value,
    caption: `${figure.stat} ${season.season === seasonOf(today) ? 'this season' : `in ${range}`}`,
    muted: true,
    label: `${range} season: ${figure.spoken}`,
    team: null,
  };
}

export type LastGame = SearchLine | 'loading' | null;

// What a row's column shows from its query: the line once loaded, a placeholder while it loads, and
// nothing when it fails, is offline (paused) or isn't asked for: the row stays as it was.
export function lastGameState(
  q: { data?: PlayerResponse | undefined; fetchStatus: 'fetching' | 'paused' | 'idle' },
  today: string,
): LastGame {
  if (q.data) return searchLine(q.data, today);
  return q.fetchStatus === 'fetching' ? 'loading' : null;
}
