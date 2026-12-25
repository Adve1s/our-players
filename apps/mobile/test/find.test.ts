import { describe, expect, it } from 'vitest';
import { matchDay, matchPages, matchTeams } from '../src/lib/find';

describe('matchTeams', () => {
  it('finds by any word of the name, by code, without accents', () => {
    expect(matchTeams('blue', ['NHL', 'NBA']).map((t) => t.abbrev)).toEqual(['CBJ', 'STL']);
    expect(matchTeams('gs', ['NHL', 'NBA']).map((t) => t.abbrev)).toEqual(['GS']);
    expect(matchTeams('montreal', ['NHL']).map((t) => t.abbrev)).toEqual(['MTL']);
  });
  it('stays in the leagues that are on and needs two letters', () => {
    expect(matchTeams('dal', ['NBA']).map((t) => t.name)).toEqual(['Dallas Mavericks']);
    expect(matchTeams('d', ['NBA'])).toEqual([]);
  });
});

describe('matchDay', () => {
  const today = '2026-03-24';
  it.each([
    ['yesterday', '2026-03-23'],
    ['16 march', '2026-03-16'],
    ['Mar 16', '2026-03-16'],
    ['16.3.', '2026-03-16'],
    ['2026-01-17', '2026-01-17'],
    // Not had yet this year: last year's.
    ['5 november', '2025-11-05'],
  ])('%s is %s', (term, day) => {
    expect(matchDay(term, today)).toBe(day);
  });
  it.each(['30 february', 'merzlikins', '16', 'gir 28'])('%s is no day', (term) => {
    expect(matchDay(term, today)).toBeNull();
  });
});

it('finds a page by what it is about', () => {
  expect(matchPages('standings').map((p) => p.label)).toEqual(['NHL table', 'NBA table']);
  expect(matchPages('countr').map((p) => p.to)).toEqual(['/settings']);
});
