import { type DayGameResponse, finalLabel } from '@our-players/shared';
import { statusLabel } from './format';
import { extraTime, type LogResult, logResultLabel, settled, sideResult } from './player-page';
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

export type SideHeader = {
  mark: LogResult['mark'];
  team: string;
  line: string;
  status: string;
  label: string;
};

type Game = Pick<
  DayGameResponse,
  'league' | 'status' | 'endedIn' | 'startTimeUtc' | 'gameDate' | 'away' | 'home'
>;

// What a Today card's band writes between and after the teams' codes: the score alone, your side's first; where
// it was played; and beside the league the period a tagged final ran to (the W or L already says it is over),
// else the whole status.
export function cardBand(
  game: Game,
  side: Side,
  { mark, status }: Pick<SideHeader, 'mark' | 'status'>,
): { score: string | null; where: '@' | 'vs'; status: string | null } {
  const own = game[side].score;
  const opp = game[side === 'away' ? 'home' : 'away'].score;
  return {
    score: own === null || opp === null ? null : `${own}–${opp}`,
    where: side === 'away' ? '@' : 'vs',
    status: mark ? extraTime(game.endedIn) : settled(game) ? finalLabel(game.endedIn) : status,
  };
}

// A matchup line that may break only before the opponent ("GS 137–131 OT" and "@ DAL" each stay whole).
export const matchupBreaks = (line: string): string =>
  line.replace(/ /g, '\u00A0').replace(/\u00A0(?=(@|vs)\u00A0)/, ' ');

// A game written from your side: "W PIT 7–2 @ COL", status and league after it (Tonight's line; a card's band
// draws its own, cardBand). A final's line already names OT or SO, so its status is just "Final". `now`: shown under a "Tonight" eyebrow,
// where a start within the day drops its weekday; the label keeps it, and ends with the teams' records.
export function sideHeader(
  game: Game,
  side: Side,
  locale?: string,
  timeZone?: string,
  now?: number,
): SideHeader {
  const { mark, text } = sideResult({ game, side });
  const team = game[side].abbrev;
  const said = (at?: number) =>
    settled(game) ? finalLabel(null) : statusLabel(game, locale, timeZone, at);
  const status = said();
  const records = spokenRecords(game, side);
  return {
    mark,
    team,
    line: text,
    status: said(now),
    // Spoken in words ("Win, Pittsburgh Penguins 7–2 at Colorado Avalanche"): read aloud, a code is spelt out letter by letter.
    label: `${logResultLabel({ mark, text: `${teamName(game.league, team)} ${sideResult({ game: withTeamNames(game), side }).text}` })}, ${status}, ${game.league}${records ? `, ${records}` : ''}`,
  };
}

// A Today card with your players on both sides: the game once, away first ("CBJ 4–3 SO @ PIT"), as
// Other games writes it. No result: each side's label inside the card carries its own W or L.
export function gameHeader(
  game: Game,
  locale?: string,
  timeZone?: string,
  now?: number,
): SideHeader {
  const away = sideHeader(game, 'away', locale, timeZone, now);
  return { ...away, mark: null, label: away.label.replace(/^(Win|Loss), /, '') };
}
