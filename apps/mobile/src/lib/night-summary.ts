import {
  type CountriesResponse,
  type DayGameResponse,
  type DayResponse,
  isShown,
  type PlayerRow,
  type PlayerSummary,
} from '@our-players/shared';
import type { StoredPrefs } from '../state/prefs';
import { countryLabel } from './countries';

// The sentence under Today's "Your players": `lead` is the count the eye looks for ("1 of 7"), `rest` the words.
export type NightSummary = { lead: string; rest: string };

const OVER = new Set<DayGameResponse['status']>(['FINAL', 'POSTPONED', 'CANCELLED']);
// No-break spaces keep a phrase on one line, so a wrap never strands "Plus 1" or "games.".
const NB = '\u00a0';
const plural = (n: number, word: string) => `${n}${NB}${word}${n === 1 ? '' : 's'}`;

// "Latvia", "Latvia and Sweden", "3 countries".
function countriesText(codes: readonly StoredPrefs['countries'][number][]): string {
  const names = codes.map(countryLabel);
  return names.length === 1
    ? (names[0] ?? '')
    : names.length === 2
      ? `${names[0]} and ${names[1]}`
      : `${names.length} countries`;
}

// The line while a day fetched for the previous prefs stands in for the new one: its rows aren't these
// prefs', so it names whose players are coming and counts none.
export function loadingSummary(prefs: StoredPrefs): NightSummary | null {
  if (prefs.countries.length > 0)
    return { lead: '', rest: `Loading players from ${countriesText(prefs.countries)}…` };
  return prefs.favorites.length > 0 ? { lead: '', rest: 'Loading your favorites…' } : null;
}

// Whether the day on screen is a placeholder fetched for other prefs than `current` (`shown`: the prefs
// of the last day that arrived, null before one has). A date step keeps the prefs, so it isn't.
export function otherPrefs(
  placeholder: boolean,
  shown: StoredPrefs | null,
  current: StoredPrefs,
): boolean {
  if (!placeholder || shown === null) return false;
  const keys = ['leagues', 'countries', 'favorites', 'hidden'] as const;
  return keys.some((k) => String(shown[k]) !== String(current[k]));
}

// Whose night it is: how many of the followed countries' players played (or play), out of how many there
// are in the leagues on, plus the favorites from elsewhere. A row waiting for stats counts (the game is
// played, the box score not in yet); a DNP, a scratch or a postponed game's row doesn't. Hidden players
// leave N as well, so hiding the one who played reads "None of the 6", not "None of the 7". `countries`
// or, with someone hidden, `hiddenPlayers` undefined (not loaded, or failed) drops "of N". `today` is the
// game day the tense counts from (lib/tonight tenseDay), not the device's date.
export function nightSummary(
  day: Pick<DayResponse, 'gameDate' | 'games'>,
  countries: CountriesResponse['countries'] | undefined,
  prefs: StoredPrefs,
  today: string,
  hiddenPlayers?: readonly Pick<PlayerSummary, 'id' | 'league' | 'nationality' | 'active'>[],
): NightSummary | null {
  const shownBy = {
    leagues: new Set(prefs.leagues),
    countries: new Set(prefs.countries),
    favorites: new Set(prefs.favorites),
    hidden: new Set(prefs.hidden),
  };
  const followed = shownBy.countries;
  if (followed.size === 0 && shownBy.favorites.size === 0) return null;
  // A day of postponements only isn't played: on it or later, one final game has to be among them.
  const past =
    day.gameDate < today ||
    (day.games.every((g) => OVER.has(g.status)) && day.games.some((g) => g.status === 'FINAL'));
  // A later day names no date: the title has it, and its starts can fall on the next local day.
  const later = !past && day.gameDate !== today;
  const when = past || later ? '' : ' tonight';
  const verb = (n: number) => (past ? 'played' : later ? 'will play' : n === 1 ? 'plays' : 'play');
  const rows: PlayerRow[] = day.games.flatMap((g) =>
    g.status === 'POSTPONED' || g.status === 'CANCELLED'
      ? []
      : g.rows.filter(
          // The server already applies the rule; this covers a placeholder day shown while it reloads.
          (r) =>
            (r.type === 'line' || r.type === 'upcoming') &&
            isShown(
              { publicId: r.player.id, league: g.league, nationality: r.player.nationality },
              shownBy,
            ),
        ),
  );
  // A league on with nothing that day, so "1 of 7" over an NBA-only night doesn't read as the NHL ones sitting out.
  const missing =
    day.games.length === 0
      ? ''
      : prefs.leagues
          .filter((l) => !day.games.some((g) => g.league === l))
          .map((l) => ` No${NB}${l}${NB}games.`)
          .join('');

  if (followed.size === 0) {
    const m = rows.length;
    return m === 0
      ? { lead: 'None', rest: ` of your favorites ${verb(2)}${when}.${missing}` }
      : { lead: `${m}`, rest: ` of your favorites ${verb(m)}${when}.${missing}` };
  }

  const home = (r: PlayerRow) =>
    r.player.nationality !== null && followed.has(r.player.nationality);
  const m = rows.filter(home).length;
  // A shown row not from a followed country is a favorite.
  const f = rows.length - m;
  const from = countriesText(prefs.countries);
  // The counts are of active players, so only a hidden active one the country rule would show comes off
  // (the shared rule with no favorites and nothing hidden); the ID check skips a list still showing someone
  // just unhidden.
  const byCountry = {
    ...shownBy,
    favorites: new Set<PlayerSummary['id']>(),
    hidden: new Set<PlayerSummary['id']>(),
  };
  const gone =
    prefs.hidden.length === 0
      ? 0
      : hiddenPlayers?.filter(
          (p) =>
            p.active &&
            shownBy.hidden.has(p.id) &&
            isShown({ publicId: p.id, league: p.league, nationality: p.nationality }, byCountry),
        ).length;
  const total =
    gone === undefined
      ? undefined
      : countries
          ?.filter((c) => followed.has(c.code))
          .reduce(
            (sum, c) => sum + prefs.leagues.reduce((s, l) => s + (c.counts[l] ?? 0), 0),
            -gone,
          );
  // One player, or counts behind what's on screen: "1 of 1" and "2 of 1" say nothing true.
  const n = total !== undefined && total >= 2 && total >= m ? total : null;
  const main: NightSummary =
    m === 0
      ? {
          lead: 'None',
          rest: ` of ${n === null ? 'your players' : `the ${n} players`} from ${from} ${verb(2)}${when}.`,
        }
      : n === m
        ? { lead: `All${NB}${n}`, rest: ` players from ${from} ${verb(2)}${when}.` }
        : n !== null
          ? { lead: `${m}${NB}of${NB}${n}`, rest: ` players from ${from} ${verb(m)}${when}.` }
          : {
              lead: `${m}`,
              rest: ` ${m === 1 ? 'player' : 'players'} from ${from} ${verb(m)}${when}.`,
            };
  const extra =
    f === 0
      ? ''
      : m === 0
        ? ` ${plural(f, 'favorite')} ${past ? 'did' : later ? 'will' : f === 1 ? 'does' : 'do'}.`
        : ` Plus${NB}${plural(f, 'favorite')}.`;
  return { lead: main.lead, rest: `${main.rest}${extra}${missing}` };
}
