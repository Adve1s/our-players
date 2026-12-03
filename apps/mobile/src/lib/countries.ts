import {
  type CountriesResponse,
  type CountryCode,
  countryName,
  type League,
} from '@our-players/shared';

// Display only: shared's name is iso-codes' formal "Russian Federation", where the app uses everyday names.
const LABELS: Partial<Record<CountryCode, string>> = { RUS: 'Russia' };

export const countryLabel = (code: CountryCode): string => LABELS[code] ?? countryName(code);

export type CountryRow = {
  code: CountryCode;
  name: string;
  counts: Partial<Record<League, number>>;
  selected: boolean;
};

// "Côte" → "cote": search ignores case and diacritics.
const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const total = (r: CountryRow) => Object.values(r.counts).reduce((sum, n) => sum + n, 0);

export function countryRows(
  countries: CountriesResponse['countries'],
  selected: readonly CountryCode[],
  query: string,
  leagues: readonly League[],
): CountryRow[] {
  const listed = new Set(countries.map((c) => c.code));
  // A selected country with no players still gets a row, so it can be unticked.
  const all: CountriesResponse['countries'] = [
    ...countries,
    ...selected.filter((code) => !listed.has(code)).map((code) => ({ code, counts: {} })),
  ];
  const q = fold(query);
  // Selected first, then by name, as country pickers usually are (owner's S17 choice, restored after S18);
  // a country with no players in the leagues on sinks to the end (none of them would show on Today).
  return all
    .map((c) => ({
      code: c.code,
      name: countryLabel(c.code),
      counts: Object.fromEntries(
        leagues.flatMap((l): [League, number][] => {
          const n = c.counts[l];
          return n ? [[l, n]] : [];
        }),
      ),
      selected: selected.includes(c.code),
    }))
    .filter((r) => fold(r.code).includes(q) || fold(r.name).includes(q))
    .sort(
      (a, b) =>
        Number(b.selected) - Number(a.selected) ||
        Number(total(b) > 0) - Number(total(a) > 0) ||
        a.name.localeCompare(b.name),
    );
}

// Settings' short list: the selected countries and the n others with the most players, in list order.
export function countryPreview(rows: CountryRow[], n: number): CountryRow[] {
  const top = new Set(
    rows
      .filter((r) => !r.selected)
      .map((r, i) => ({ r, i }))
      .sort((a, b) => total(b.r) - total(a.r) || a.i - b.i)
      .slice(0, n)
      .map(({ r }) => r),
  );
  return rows.filter((r) => r.selected || top.has(r));
}

export type Pin = { key: string; rows: CountryRow[] };

// The rows as laid out when `key` last changed (opening Settings, Show all/fewer, a new query), with
// today's ticks: a tick never moves a row or drops it from the short list, so nothing slides under the
// finger. A new key lays the rows out again by the frozen order (`laidOut`).
export function pinnedRows(
  pin: Pin | undefined,
  key: string,
  laidOut: CountryRow[],
  rows: readonly CountryRow[],
): Pin {
  if (pin?.key !== key) return { key, rows: laidOut };
  const byCode = new Map(rows.map((r) => [r.code, r]));
  // No fresh row: an unticked country with no players (it had a row only while selected).
  return { key, rows: pin.rows.map((p) => byCode.get(p.code) ?? { ...p, selected: false }) };
}
