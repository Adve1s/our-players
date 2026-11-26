import type { CountriesResponse, League } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { countryLabel, countryPreview, countryRows } from '../src/lib/countries';

const countries: CountriesResponse['countries'] = [
  { code: 'CAN', counts: { NHL: 300 } },
  { code: 'LVA', counts: { NHL: 6, NBA: 1 } },
  { code: 'SWE', counts: { NHL: 80 } },
  { code: 'CHE', counts: { NHL: 80 } },
  { code: 'CIV', counts: { NBA: 1 } },
];
const BOTH: League[] = ['NHL', 'NBA'];

describe('countryRows', () => {
  it('lists selected countries first, then the rest by code', () => {
    // By the code each row leads with, not the name or player count: CHE (Switzerland) before CIV.
    const codes = countryRows(countries, ['SWE', 'LVA'], '', BOTH).map((r) => r.code);
    expect(codes).toEqual(['LVA', 'SWE', 'CAN', 'CHE', 'CIV']);
  });

  it('builds a row with code, display name, counts and the selected flag', () => {
    const lva = countryRows(countries, ['LVA'], '', BOTH).find((r) => r.code === 'LVA');
    expect(lva).toEqual({
      code: 'LVA',
      name: 'Latvia',
      counts: { NHL: 6, NBA: 1 },
      selected: true,
    });
  });

  it('still lists a selected country missing from the response, with no counts', () => {
    const rows = countryRows(countries, ['LVA', 'NOR'], '', BOTH);
    expect(rows[1]).toEqual({ code: 'NOR', name: 'Norway', counts: {}, selected: true });
  });

  // With NBA off, "NBA 1" would count players Today never shows.
  it('counts only the leagues that are on, and sinks countries with none of their players', () => {
    const rows = countryRows(countries, ['LVA'], '', ['NHL']);
    expect(rows.map((r) => r.code)).toEqual(['LVA', 'CAN', 'CHE', 'SWE', 'CIV']);
    expect(rows[0]?.counts).toEqual({ NHL: 6 });
    expect(rows[4]?.counts).toEqual({});
  });

  it('keeps a selected country first even with none of its players in the leagues on', () => {
    const rows = countryRows(countries, ['CIV'], '', ['NHL']);
    expect(rows.map((r) => r.code)).toEqual(['CIV', 'CAN', 'CHE', 'LVA', 'SWE']);
  });

  it.each([
    ['sw', ['CHE', 'SWE']],
    ['  LAT ', ['LVA']],
    ['can', ['CAN']],
    ['cote', ['CIV']],
    ['zzz', []],
  ])('search "%s" finds %j (code or name, case and diacritics ignored)', (query, codes) => {
    expect(countryRows(countries, [], query, BOTH).map((r) => r.code)).toEqual(codes);
  });
});

describe('countryLabel', () => {
  // shared's countryName gives iso-codes' formal "Russian Federation"; the app says what people say.
  it('says Russia for RUS and passes every other code through to the shared name', () => {
    expect(countryLabel('RUS')).toBe('Russia');
    expect(countryLabel('LVA')).toBe('Latvia');
    expect(countryLabel('COD')).toBe('DR Congo');
  });

  it('names Settings rows and their search with it', () => {
    const rows = countryRows([{ code: 'RUS', counts: { NHL: 40 } }], [], 'russia', BOTH);
    expect(rows.map((r) => r.name)).toEqual(['Russia']);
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
    BOTH,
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
      BOTH,
    );
    // By name it would be Finland, Sweden.
    expect(countryPreview(tied, 2).map((r) => r.code)).toEqual(['CHE', 'FIN']);
  });
});
