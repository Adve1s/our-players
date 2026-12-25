import { type DayGameResponse, finalLabel } from '@our-players/shared';
import { statusLabel } from './format';
import { type LogResult, logResultLabel, settled, sideResult } from './player-page';
import { spokenSeries } from './playoffs';
import { spokenRecords } from './standings';
import { teamName, withTeamNames } from './team-names';

type Side = 'away' | 'home';

// Your players grouped by the team they played for, away first: one group gives the card a band written
// from that side, two give it a label per side; a side without your players has no group.
export function bySide<R extends { side: Side }>(rows: readonly R[]): { side: Side; rows: R[] }[] {
  return (['away', 'home'] as const)
    .map((side) => ({ side, rows: rows.filter((r) => r.side === side) }))
    .filter((g) => g.rows.length > 0);
}

// A game none of your players took part in: he sat out or wasn't in the lineup. Today keeps those to one small
// box. A game still to start (or called off) isn't one: his row there says what's coming.
export const satOut = (rows: readonly { type: string }[]): boolean =>
  rows.length > 0 && rows.every((r) => r.type === 'dnp' || r.type === 'not-in-lineup');

export type SideHeader = {
  mark: LogResult['mark'];
  team: string;
  status: string;
  label: string;
};

type Game = Pick<
  DayGameResponse,
  | 'league'
  | 'seasonType'
  | 'status'
  | 'endedIn'
  | 'startTimeUtc'
  | 'gameDate'
  | 'away'
  | 'home'
  | 'playoff'
>;

// What stands in the middle of a Today card's band: the score alone, your side's first, over its status
// ("Final/OT"). `mark`: whether your side won, null until the final. A game without scores has its status alone.
export function cardBand(
  game: Game,
  side: Side,
  { status }: Pick<SideHeader, 'status'>,
): { score: [own: number, opp: number] | null; mark: LogResult['mark']; status: string } {
  const own = game[side].score;
  const opp = game[side === 'away' ? 'home' : 'away'].score;
  return {
    score: own === null || opp === null ? null : [own, opp],
    mark: sideResult({ game, side }).mark,
    status: settled(game) ? finalLabel(game.endedIn) : status,
  };
}

// A game from your side: its result, team and status, and the whole of it in words, which end with the teams'
// records, or a playoff game's series. `now`: shown under a "Tonight" eyebrow, where a start within the day drops its weekday; the label
// keeps it.
export function sideHeader(
  game: Game,
  side: Side,
  locale?: string,
  timeZone?: string,
  now?: number,
): SideHeader {
  const { mark } = sideResult({ game, side });
  const team = game[side].abbrev;
  const said = (at?: number) =>
    settled(game) ? finalLabel(null) : statusLabel(game, locale, timeZone, at);
  const status = said();
  const extra = spokenSeries(game) ?? spokenRecords(game, side);
  return {
    mark,
    team,
    status: said(now),
    // Spoken in words ("Win, Pittsburgh Penguins 7–2 at Colorado Avalanche"): read aloud, a code is spelt out letter by letter.
    label: `${logResultLabel({ mark, text: `${teamName(game.league, team)} ${sideResult({ game: withTeamNames(game), side }).text}` })}, ${status}, ${game.league}${extra ? `, ${extra}` : ''}`,
  };
}

// A Today card with your players on both sides: the game once, away first, as Other games writes it. No result:
// each side's label inside the card carries its own W or L.
export function gameHeader(
  game: Game,
  locale?: string,
  timeZone?: string,
  now?: number,
): SideHeader {
  const away = sideHeader(game, 'away', locale, timeZone, now);
  return { ...away, mark: null, label: away.label.replace(/^(Win|Loss), /, '') };
}
