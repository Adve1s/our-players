import type { CountriesResponse } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { countryPreview, countryRows } from '../src/lib/countries';

const countries: CountriesResponse['countries'] = [
  { code: 'CAN', counts: { NHL: 300 } },
  { code: 'LVA', counts: { NHL: 6, NBA: 1 } },
  { code: 'SWE', counts: { NHL: 80 } },
  { code: 'CHE', counts: { NHL: 80 } },
  { code: 'CIV', counts: { NBA: 1 } },
];

describe('countryRows', () => {
  it('lists selected countries first, then the rest by code', () => {
    // By the code each row leads with, not the name or player count: CHE (Switzerland) before CIV.
    const codes = countryRows(countries, ['SWE', 'LVA'], '').map((r) => r.code);
    expect(codes).toEqual(['LVA', 'SWE', 'CAN', 'CHE', 'CIV']);
  });

  it('builds a row with code, display name, counts and the selected flag', () => {
    const lva = countryRows(countries, ['LVA'], '').find((r) => r.code === 'LVA');
    expect(lva).toEqual({
      code: 'LVA',
      name: 'Latvia',
      counts: { NHL: 6, NBA: 1 },
      selected: true,
    });
  });

  it('still lists a selected country missing from the response, with no counts', () => {
    const rows = countryRows(countries, ['LVA', 'NOR'], '');
    expect(rows[1]).toEqual({ code: 'NOR', name: 'Norway', counts: {}, selected: true });
  });

  it.each([
    ['sw', ['CHE', 'SWE']],
    ['  LAT ', ['LVA']],
    ['can', ['CAN']],
    ['cote', ['CIV']],
    ['zzz', []],
  ])('search "%s" finds %j (code or name, case and diacritics ignored)', (query, codes) => {
    expect(countryRows(countries, [], query).map((r) => r.code)).toEqual(codes);
  });
});

describe('countryPreview', () => {
  const rows = countryRows(
    [
      { code: 'CAN', counts: { NHL: 300 } },
      { code: 'CHE', counts: { NHL: 40 } },
      { code: 'CIV', counts: { NBA: 1 } },
      { code: 'LVA', counts: { NHL: 6, NBA: 1 } },
      { code: 'SWE', counts: { NHL: 80 } },
      { code: 'USA', counts: { NHL: 200, NBA: 300 } },
    ],
    ['LVA'],
    '',
  );

  // In list order, so Show all only adds rows between them and none moves.
  it('keeps the selected countries, then the n with the most players, in list order', () => {
    expect(countryPreview(rows, 3).map((r) => r.code)).toEqual(['LVA', 'CAN', 'SWE', 'USA']);
  });

  it('shows everything when there are no more than n others', () => {
    expect(countryPreview(rows, 5)).toEqual(rows);
  });

  it('breaks a tie in player count by the list order (code)', () => {
    const tied = countryRows(
      [
        { code: 'SWE', counts: { NHL: 5 } },
        { code: 'FIN', counts: { NHL: 5 } },
        { code: 'CHE', counts: { NHL: 5 } },
      ],
      [],
      '',
    );
    // By name it would be Finland, Sweden.
    expect(countryPreview(tied, 2).map((r) => r.code)).toEqual(['CHE', 'FIN']);
  });
});
