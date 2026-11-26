import {
  type GameLogEntry,
  type PlayerResponse,
  type PublicId,
  type SeasonStatsEntry,
  savePct,
} from '@our-players/shared';
import { dayEyebrow, monthDay } from './format';
import { sideResult } from './player-page';

// A search row's last-game column: the headline value (`muted` for a DNP or a season figure), the result
// tag of his side, "SV · Jan 17" under it, its spoken form, and the side he played for, which the row's meta
// uses when the player has no current team.
export type SearchLine = {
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
      return { value: avg, stat: 'PTS', spoken: `${avg} points per game` };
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

// today is the device's local date, as Today's eyebrow reads it.
export function searchLine(p: PlayerResponse, today: string): SearchLine | null {
  const last = p.gameLog[0];
  if (last) {
    const when =
      dayEyebrow(last.game.gameDate, today) === 'Last night'
        ? 'Last night'
        : monthDay(last.game.gameDate);
    const team = last.game[last.side].abbrev;
    const spokenWhen = when === 'Last night' ? 'last night' : when;
    if (last.type === 'dnp') {
      return {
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
      mark,
      value: String(h.value),
      caption: `${h.stat} · ${when}`,
      muted: false,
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
    mark: null,
    value: figure.value,
    caption: `${figure.stat} · ${range}`,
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
