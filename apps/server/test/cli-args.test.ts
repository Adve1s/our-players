import { describe, expect, it } from 'vitest';
import { parseJobArgs, parseRecapArgs } from '../src/cli-args';

describe('parseJobArgs', () => {
  it('defaults the league to NHL', () => {
    expect(parseJobArgs(['results'])).toEqual({
      name: 'results',
      args: { league: 'NHL', catchUp: true },
    });
  });

  it('takes --league and --date', () => {
    expect(parseJobArgs(['results', '--league', 'nhl', '--date', '2026-01-17'])).toEqual({
      name: 'results',
      args: { league: 'NHL', date: '2026-01-17', catchUp: true },
    });
  });

  it('takes --league nba', () => {
    expect(parseJobArgs(['schedule', '--league', 'nba']).args.league).toBe('NBA');
  });

  it('takes the standings job', () => {
    expect(parseJobArgs(['standings', '--league', 'nba'])).toEqual({
      name: 'standings',
      args: { league: 'NBA' },
    });
  });

  // Only the scheduler's 10-minute ticks need the 24 h bound; a manual run is rare and deliberate.
  it('a manual results run catches up corrections of any age', () => {
    expect(parseJobArgs(['results']).args.catchUp).toBe(true);
  });

  it.each(['schedule', 'roster'])('accepts --date for %s', (name) => {
    expect(parseJobArgs([name, '--date', '2026-01-17'])).toEqual({
      name,
      args: { league: 'NHL', date: '2026-01-17' },
    });
  });

  it('takes --from and --to for backfill', () => {
    expect(parseJobArgs(['backfill', '--from', '2026-03-23', '--to', '2026-03-24'])).toEqual({
      name: 'backfill',
      args: { league: 'NHL', from: '2026-03-23', to: '2026-03-24' },
    });
  });

  it.each([
    [[], 'unknown job'],
    [['nope'], 'unknown job'],
    [['results', '--league', 'nfl'], 'unknown league "nfl"; valid: nhl, nba'],
    [['results', '--date', '2026-02-30'], 'invalid date'],
    [['backfill', '--from', '2026-03-24', '--to', '2026-03-23'], '--from is after --to'],
    [['backfill', '--from', '2026-03-23'], 'backfill needs --from and --to'],
    [['results', '--from', '2026-03-23'], 'only backfill takes --from/--to'],
    [['standings', '--date', '2026-01-17'], 'standings --league nhl takes no --date'],
    [['season-stats', '--date', '2026-01-17'], 'season-stats --league nhl takes no --date'],
    [['roster', '--league', 'nba', '--date', '2026-01-17'], 'roster --league nba takes no --date'],
  ])('rejects %j with "%s"', (argv, message) => {
    expect(() => parseJobArgs(argv)).toThrow(message);
  });
});

describe('parseRecapArgs', () => {
  it('defaults the countries to LVA', () => {
    expect(parseRecapArgs(['--date', '2026-01-17'])).toEqual({
      date: '2026-01-17',
      countries: ['LVA'],
    });
  });

  it('takes a comma-separated --countries list', () => {
    expect(parseRecapArgs(['--date', '2026-01-17', '--countries', 'LVA,EST'])).toEqual({
      date: '2026-01-17',
      countries: ['LVA', 'EST'],
    });
  });

  it('needs a date', () => {
    expect(() => parseRecapArgs([])).toThrow('missing --date YYYY-MM-DD');
  });

  it('rejects an unknown country code', () => {
    expect(() => parseRecapArgs(['--date', '2026-01-17', '--countries', 'LAV'])).toThrow(
      'unknown country code LAV',
    );
  });
});
