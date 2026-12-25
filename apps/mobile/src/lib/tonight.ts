import type { DayResponse } from '@our-players/shared';
import { scoreText, shortName, spokenStart } from './format';
import { seriesBrief, spokenSeries } from './playoffs';
import { bySide, cardBand, sideHeader } from './side';
import { recordText, spokenRecords } from './standings';
import { teamName } from './team-names';

type Side = 'away' | 'home';

export type TonightRow = {
  gameId: string;
  side: Side;
  team: string;
  // Favorites first; the first `starred` of them carry the cards' ★.
  names: string[];
  starred: number;
  // The first name as the box writes it, for a line too narrow for it whole.
  short: string;
  // "PIT 35-19-16 · COL 46-13-10", your team first; a live game's score instead, "PIT 3–2 COL"; a playoff
  // game's series, "PIT @ PHI · Game 4 · PHI leads 3–1".
  line: string;
  status: string;
  league: DayResponse['games'][number]['league'];
  label: string;
};

// The morning page's second answer, who plays tonight: only on the latest game day once the device's
// date has moved past it, one row per side with your players in games still to start or under way,
// by start time and away first. Favorites lead their side, so a cut line still shows them.
export function tonightRows(
  day: DayResponse | undefined,
  today: string,
  latest: string | null,
  selected: string,
  locale?: string,
  timeZone?: string,
  now?: number,
  favorites: readonly string[] = [],
): TonightRow[] {
  const fav = (r: { player: { id: string } }) => (favorites.includes(r.player.id) ? 0 : 1);
  if (!day || latest === null || selected !== latest || today <= latest) return [];
  return day.games
    .filter((g) => (g.status === 'SCHEDULED' || g.status === 'LIVE') && g.rows.length > 0)
    .sort((a, b) => a.startTimeUtc.localeCompare(b.startTimeUtc))
    .flatMap((g) =>
      bySide(g.rows).map(({ side, rows: all }) => {
        const header = sideHeader(g, side, locale, timeZone, now);
        // Array sort is stable: the rest keep the day's order.
        const rows = [...all].sort((a, b) => fav(a) - fav(b));
        const starred = rows.filter((r) => fav(r) === 0).length;
        const names = rows.map((r) => `${r.player.firstName} ${r.player.lastName}`);
        const spoken = names.map((n, i) => (i < starred ? `${n}, favorite` : n));
        const other = g[side === 'away' ? 'home' : 'away'];
        // A live game's line is its score; the records would crowd it.
        const live = g.status === 'LIVE';
        const records = live ? null : spokenRecords(g, side);
        const series = seriesBrief(g);
        const extra = spokenSeries(g) ?? records;
        const code = ({ abbrev, standing }: typeof other) =>
          records && standing ? `${abbrev} ${recordText(standing)}` : abbrev;
        const { score } = cardBand(g, side, header);
        const when = live ? header.status : spokenStart(g.startTimeUtc, locale, timeZone);
        return {
          gameId: g.id,
          side,
          team: header.team,
          names,
          starred,
          short: shortName(rows[0]?.player.firstName ?? '', rows[0]?.player.lastName ?? ''),
          line: [
            score
              ? `${code(g[side])} ${score.join('–')} ${code(other)}`
              : series
                ? scoreText(g)
                : `${code(g[side])} · ${code(other)}`,
            series,
          ]
            .filter((part) => part !== null)
            .join(' · '),
          status: header.status,
          league: g.league,
          label: `Tonight: ${spoken.join(', ')}. ${teamName(g.league, header.team)} ${side === 'away' ? 'at' : 'versus'} ${teamName(g.league, other.abbrev)}, ${when}, ${g.league}${extra ? `, ${extra}` : ''}, open game`,
        };
      }),
    );
}

type GameStatus = Pick<DayResponse['games'][number], 'status'>;
// Meta's latest is a day once its first game starts, so its night can still be in play.
const inPlay = (games: readonly GameStatus[]) =>
  games.some((g) => g.status === 'SCHEDULED' || g.status === 'LIVE');

// Which US game day is "tonight": the shown latest day's next one, once the device's date is past the
// latest (a local date only gates it; rule 8) and none of the latest day's games (`latestGames`) is still
// to start or under way. A next day after the device's date is a break, not tonight.
export const tonightDate = (
  selected: string,
  latest: string | null,
  localToday: string,
  next: string | null,
  latestGames: readonly GameStatus[] = [],
): string | null =>
  latest !== null &&
  selected === latest &&
  localToday > latest &&
  next !== null &&
  next <= localToday &&
  !inPlay(latestGames)
    ? next
    : null;

// The game day Today's words count from ("Tonight", "Last night", "played"): the latest while its night is
// still in play past the device's midnight, else Tonight's day once the device's date is past the latest
// (after midnight in Riga the US night ahead is still tonight; rule 8), else the device's date.
export function tenseDay(
  latest: string | null,
  localToday: string,
  next: string | null,
  latestGames: readonly GameStatus[] = [],
): string {
  if (latest === null) return localToday;
  if (localToday > latest && inPlay(latestGames)) return latest;
  return tonightDate(latest, latest, localToday, next) ?? localToday;
}

type Night = { gameDate: string; nextGameDate: string | null; games: readonly GameStatus[] };
// The latest day's night for tenseDay: the first of `days` that is the latest day. Of the prefs only the
// leagues touch its statuses and next day, so the shown day or the last one known answers for a moment
// while its own query refetches under new prefs, rather than the tense falling back to the device's date.
export const latestNight = <D extends Night>(
  latest: string | null,
  ...days: (D | undefined)[]
): D | undefined => days.find((d) => d !== undefined && d.gameDate === latest);

const CAP = 5;

// Up to five rows whole; past that four, and the games left over counted once each (a game with a side
// already shown isn't left over).
export function tonightCap<R extends { gameId: string }>(
  rows: readonly R[],
): { shown: R[]; more: number } {
  if (rows.length <= CAP) return { shown: [...rows], more: 0 };
  const shown = rows.slice(0, CAP - 1);
  const onScreen = new Set(shown.map((r) => r.gameId));
  const rest = rows.slice(CAP - 1).filter((r) => !onScreen.has(r.gameId));
  return { shown, more: new Set(rest.map((r) => r.gameId)).size };
}

// Web's onLayout reports whole px (offsetWidth; the room and each text off by under 1), so names that fill
// a row's room exactly can overflow it by a fraction, and the browser's ellipsis then takes their last
// letters ("Sandis Vilman… +1"); a row trusts its laid-out room less 2 px. Native's fractions lose 2 dp.
export const trustedRoom = (laidOut: number | undefined): number | null =>
  laidOut === undefined ? null : laidOut - 2;

// How many of a row's names its one line shows: the most whole names, at least one, that fit the room
// with the "+N" for the rest after a gap. lead(k): the first k joined; tail(n): "+n". Every name (on one
// ellipsized line) until all of it is measured.
export function namesShown(
  count: number,
  room: number | null,
  lead: (k: number) => number | undefined,
  tail: (n: number) => number | undefined,
  gap: number,
): number {
  if (room === null) return count;
  for (let k = count; k > 1; k--) {
    const names = lead(k);
    const more = k < count ? tail(count - k) : 0;
    if (names === undefined || more === undefined) return count;
    if (names + (k < count ? gap + more : 0) <= room) return k;
  }
  return 1;
}

// Whether the first name alone (with the "+N" for the rest) fits its line; until measured, it does.
export function leadFits(
  count: number,
  room: number | null,
  one: number | undefined,
  tail: (n: number) => number | undefined,
  gap: number,
): boolean {
  const more = count > 1 ? tail(count - 1) : 0;
  if (room === null || one === undefined || more === undefined) return true;
  return one + (count > 1 ? gap + more : 0) <= room;
}
