import { addDays, type League } from '@our-players/shared';
import { TEAM_NAMES } from './team-names';

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

// Teams a term names: by code, or by the start of any word of the name.
export function matchTeams(
  term: string,
  leagues: readonly League[],
): { league: League; abbrev: string; name: string }[] {
  const t = plain(term);
  if (t.length < 2) return [];
  return leagues.flatMap((league) =>
    Object.entries(TEAM_NAMES[league])
      .filter(([abbrev, name]) => plain(abbrev) === t || ` ${plain(name)}`.includes(` ${t}`))
      .map(([abbrev, name]) => ({ league, abbrev, name })),
  );
}

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

// A day typed as people type one: "yesterday", "16 march", "mar 16", "16.3.", "2026-03-16". Without a year it is the
// last one there was, up to a week ahead of today.
export function matchDay(term: string, today: string): string | null {
  const t = plain(term).replace(/,/g, ' ').replace(/\s+/g, ' ');
  if (t === 'today' || t === 'tonight') return today;
  if (t === 'yesterday' || t === 'last night') return addDays(today, -1);
  if (t === 'tomorrow') return addDays(today, 1);
  const real = (y: number, m: number, d: number) => {
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCMonth() === m - 1 && date.getUTCDate() === d
      ? date.toISOString().slice(0, 10)
      : null;
  };
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
  if (iso) return real(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dots = /^(\d{1,2})\.\s?(\d{1,2})\.?$/.exec(t);
  const words = /^(?:(\d{1,2})\.? ([a-z]{3,})|([a-z]{3,}) (\d{1,2}))$/.exec(t);
  const typed = words?.[2] ?? words?.[3];
  const month = dots
    ? Number(dots[2])
    : typed
      ? MONTHS.findIndex((m) => m.startsWith(typed)) + 1
      : 0;
  const day = Number(dots?.[1] ?? words?.[1] ?? words?.[4] ?? 0);
  if (month < 1 || month > 12 || day < 1) return null;
  const year = Number(today.slice(0, 4));
  const near = addDays(today, 7);
  const own = real(year, month, day);
  return own !== null && own <= near ? own : real(year - 1, month, day);
}

const PAGES = [
  { label: 'Countries and leagues', to: '/settings', words: 'settings countries leagues options' },
  {
    label: 'NHL table',
    to: '/standings?league=NHL',
    words: 'nhl table standings bracket playoffs',
  },
  {
    label: 'NBA table',
    to: '/standings?league=NBA',
    words: 'nba table standings bracket playoffs',
  },
] as const;
export const matchPages = (term: string) => {
  const t = plain(term);
  return t.length < 2 ? [] : PAGES.filter((p) => ` ${p.words}`.includes(` ${t}`));
};
