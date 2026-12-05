import type { CountriesResponse, League } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import { countryLabel, countryPreview, countryRows, pinnedRows } from '../src/lib/countries';

const countries: CountriesResponse['countries'] = [
  { code: 'CAN', counts: { NHL: 300 } },
  { code: 'LVA', counts: { NHL: 6, NBA: 1 } },
  { code: 'SWE', counts: { NHL: 80 } },
  { code: 'CHE', counts: { NHL: 80 } },
  { code: 'CIV', counts: { NBA: 1 } },
];
const BOTH: League[] = ['NHL', 'NBA'];

describe('countryRows', () => {
  it('lists selected countries first, then the rest by display name', () => {
    // By name, not code or player count: Côte d'Ivoire (CIV) before Switzerland (CHE).
    const codes = countryRows(countries, ['SWE', 'LVA'], '', BOTH).map((r) => r.code);
    expect(codes).toEqual(['LVA', 'SWE', 'CAN', 'CIV', 'CHE']);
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
    expect(rows.map((r) => r.code)).toEqual(['LVA', 'CAN', 'SWE', 'CHE', 'CIV']);
    expect(rows[0]?.counts).toEqual({ NHL: 6 });
    expect(rows[4]?.counts).toEqual({});
  });

  it('keeps a selected country first even with none of its players in the leagues on', () => {
    const rows = countryRows(countries, ['CIV'], '', ['NHL']);
    expect(rows.map((r) => r.code)).toEqual(['CIV', 'CAN', 'LVA', 'SWE', 'CHE']);
  });

  it.each([
    ['sw', ['SWE', 'CHE']],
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

  // In list order, so Show all only adds rows after them and none moves (owner, 2026-12-05: A–Z,
  // not the biggest; United States has the most players but waits for Show all).
  it('keeps the selected countries, then the first n others in list order', () => {
    expect(countryPreview(rows, 3).map((r) => r.code)).toEqual(['LVA', 'CAN', 'CIV', 'SWE']);
  });

  it('shows everything when there are no more than n others', () => {
    expect(countryPreview(rows, 5)).toEqual(rows);
  });

  it('follows the list order (display name), not the code', () => {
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
    // By code it would be CHE, FIN.
    expect(countryPreview(tied, 2).map((r) => r.code)).toEqual(['FIN', 'SWE']);
  });
});

describe('pinnedRows', () => {
  const laidOut = (selected: CountriesResponse['countries'][number]['code'][]) =>
    countryRows(countries, selected, '', BOTH);

  it('lays the rows out by the frozen order when there is no pin yet', () => {
    const rows = laidOut(['LVA']);
    expect(pinnedRows(undefined, 'a', rows, rows)).toEqual({ key: 'a', rows });
  });

  // A tick only flips the check: the tapped row stays under the finger.
  it('keeps the laid-out order through a tick, with the new check', () => {
    const pin = pinnedRows(undefined, 'a', laidOut(['LVA']), laidOut(['LVA']));
    const after = laidOut(['LVA', 'SWE']);
    const next = pinnedRows(pin, 'a', after, after);
    expect(next.rows.map((r) => r.code)).toEqual(['LVA', 'CAN', 'CIV', 'SWE', 'CHE']);
    expect(next.rows.find((r) => r.code === 'SWE')?.selected).toBe(true);
    expect(next.key).toBe('a');
  });

  it('keeps an unticked row in the short list it was laid out in', () => {
    const rows = laidOut(['LVA', 'CIV']);
    const pin = pinnedRows(undefined, 'a', countryPreview(rows, 1), rows);
    expect(pin.rows.map((r) => r.code)).toEqual(['CIV', 'LVA', 'CAN']);
    const after = laidOut(['LVA']);
    // The fresh short list would drop Côte d'Ivoire (one player): it stays, unticked.
    const next = pinnedRows(pin, 'a', countryPreview(after, 1), after);
    expect(next.rows.map((r) => [r.code, r.selected])).toEqual([
      ['CIV', false],
      ['LVA', true],
      ['CAN', false],
    ]);
  });

  it('keeps an unticked country with no players, which has no fresh row', () => {
    const rows = countryRows(countries, ['LVA', 'NOR'], '', BOTH);
    const pin = pinnedRows(undefined, 'a', rows, rows);
    const after = laidOut(['LVA']);
    const next = pinnedRows(pin, 'a', after, after);
    expect(next.rows.map((r) => [r.code, r.selected])).toEqual([
      ['LVA', true],
      ['NOR', false],
      ['CAN', false],
      ['CIV', false],
      ['SWE', false],
      ['CHE', false],
    ]);
  });

  // Opening Settings, Show all/fewer or a new query: the ticked countries lead again.
  it('re-sorts by the frozen order when the key changes', () => {
    const pin = pinnedRows(undefined, 'a', laidOut(['LVA']), laidOut(['LVA']));
    const after = laidOut(['LVA', 'SWE']);
    const next = pinnedRows(pin, 'b', after, after);
    expect(next).toEqual({ key: 'b', rows: after });
    expect(next.rows.map((r) => r.code)).toEqual(['LVA', 'SWE', 'CAN', 'CIV', 'CHE']);
  });
});
