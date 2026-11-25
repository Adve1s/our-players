import {
  type CountriesResponse,
  type CountryCode,
  countryName,
  type League,
} from '@our-players/shared';

export type CountryRow = {
  code: CountryCode;
  name: string;
  counts: Partial<Record<League, number>>;
  selected: boolean;
};

// "Côte" → "cote": search ignores case and diacritics.
const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export function countryRows(
  countries: CountriesResponse['countries'],
  selected: readonly CountryCode[],
  query: string,
): CountryRow[] {
  const listed = new Set(countries.map((c) => c.code));
  // A selected country with no players still gets a row, so it can be unticked.
  const all = [
    ...countries,
    ...selected.filter((code) => !listed.has(code)).map((code) => ({ code, counts: {} })),
  ];
  const q = fold(query);
  // Selected first, then by the code each row leads with, so the column the eye scans is in order.
  return all
    .map((c) => ({
      code: c.code,
      name: countryName(c.code),
      counts: c.counts,
      selected: selected.includes(c.code),
    }))
    .filter((r) => fold(r.code).includes(q) || fold(r.name).includes(q))
    .sort((a, b) => Number(b.selected) - Number(a.selected) || a.code.localeCompare(b.code));
}

const total = (r: CountryRow) => Object.values(r.counts).reduce((sum, n) => sum + n, 0);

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
