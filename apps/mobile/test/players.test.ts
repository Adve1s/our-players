import type { PlayerSummary } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  fallbackTerm,
  listIds,
  listRows,
  listView,
  playerMeta,
  positionName,
  searchOrder,
  searchTerm,
} from '../src/lib/players';

const porzingis: PlayerSummary = {
  id: 'nba-3102531',
  league: 'NBA',
  firstName: 'Kristaps',
  lastName: 'Porziņģis',
  position: 'C',
  team: { abbrev: 'BOS', name: 'Boston Celtics' },
  nationality: 'LVA',
  active: true,
};

const player = (
  id: string,
  league: PlayerSummary['league'],
  firstName: string,
  lastName: string,
): PlayerSummary => ({ ...porzingis, id, league, firstName, lastName });

describe('fallbackTerm', () => {
  // A misspelt name ("merzlikens") matches nothing as a substring; its first letters usually still do.
  it.each([
    ['a long term: its first four letters', 'merzlikens', 'merz'],
    ['five letters: the first four', 'merzl', 'merz'],
    ['letters, not UTF-16 units', 'Porziņģis', 'Porz'],
    ['no trailing space in the shorter term', 'abc defg', 'abc'],
    ['four letters: none, it already was that short', 'merz', null],
    ['no term: none', null, null],
  ] as const)('%s', (_, term, fallback) => {
    expect(fallbackTerm(term)).toBe(fallback);
  });

  it('none when the cut leaves fewer letters than a search needs', () => {
    expect(fallbackTerm('a    bc')).toBeNull();
  });
});

describe('searchTerm', () => {
  it.each([
    ['an empty string', ''],
    ['a single space', ' '],
    ['one letter', 'p'],
    ['one letter padded with spaces', ' p '],
  ])('gives null for %s', (_label, raw) => {
    expect(searchTerm(raw)).toBeNull();
  });

  it('keeps a two-letter term', () => {
    expect(searchTerm('po')).toBe('po');
  });

  it('trims the term', () => {
    expect(searchTerm('  porz  ')).toBe('porz');
  });

  it('cuts a long term to its first 50 characters', () => {
    const long = 'abcdefghij'.repeat(6);
    expect(searchTerm(long)).toBe(long.slice(0, 50));
  });
});

describe('playerMeta', () => {
  // The flag chip carries the nationality and the result list mixes leagues, so neither is repeated.
  // The team in words, as the API names it ("Celtics"); a code means little to a fan following a player.
  it('shows team and spelled-out position', () => {
    expect(playerMeta(porzingis)).toBe('Boston Celtics, Center');
  });

  // Without a team the league still says where he plays, so the row doesn't read as a failed lookup.
  it('shows the league in place of a missing team', () => {
    expect(playerMeta({ ...porzingis, team: null })).toBe('NBA, Center');
  });

  it('shows only the league for a player without team or position', () => {
    expect(playerMeta({ ...porzingis, team: null, position: null })).toBe('NBA');
  });

  // A search row that loaded his last game knows the side he played for; his current team still wins.
  // The last game gives only a code, so it is named in words like a current team.
  it('shows the last game’s team in place of a missing team', () => {
    expect(playerMeta({ ...porzingis, team: null }, 'DAL')).toBe('Dallas Mavericks, Center');
    expect(playerMeta(porzingis, 'DAL')).toBe('Boston Celtics, Center');
  });

  it('leaves the position out for a player without one (ESPN "NA")', () => {
    expect(playerMeta({ ...porzingis, position: null })).toBe('Boston Celtics');
  });
});

describe('searchOrder', () => {
  const ids = (ps: PlayerSummary[]) => ps.map((p) => p.id);
  const of = (id: string, nationality: PlayerSummary['nationality']): PlayerSummary => ({
    ...player(id, 'NHL', 'A', id),
    nationality,
  });

  it('puts players from followed countries first, then other nationalities, then the unknown', () => {
    const stub = of('nhl-1', null);
    const swe = of('nhl-2', 'SWE');
    const lva = of('nhl-3', 'LVA');
    expect(ids(searchOrder([stub, swe, lva], ['LVA']))).toEqual(['nhl-3', 'nhl-2', 'nhl-1']);
  });

  it('keeps the server order within each group', () => {
    const list = [of('nhl-1', 'SWE'), of('nhl-2', 'LVA'), of('nhl-3', 'FIN'), of('nhl-4', 'LVA')];
    expect(ids(searchOrder(list, ['LVA']))).toEqual(['nhl-2', 'nhl-4', 'nhl-1', 'nhl-3']);
  });

  it('leaves the input untouched', () => {
    const list = [of('nhl-1', null), of('nhl-2', 'LVA')];
    searchOrder(list, ['LVA']);
    expect(ids(list)).toEqual(['nhl-1', 'nhl-2']);
  });
});

describe('positionName', () => {
  it.each<[PlayerSummary['league'], string, string]>([
    ['NHL', 'C', 'Center'],
    ['NHL', 'L', 'Left wing'],
    ['NHL', 'R', 'Right wing'],
    ['NHL', 'D', 'Defense'],
    ['NHL', 'G', 'Goalie'],
    ['NBA', 'PG', 'Point guard'],
    ['NBA', 'SG', 'Shooting guard'],
    ['NBA', 'SF', 'Small forward'],
    ['NBA', 'PF', 'Power forward'],
    ['NBA', 'G', 'Guard'],
    ['NBA', 'F', 'Forward'],
    ['NBA', 'C', 'Center'],
  ])('%s %s is %s', (league, code, name) => {
    expect(positionName(league, code)).toBe(name);
  });

  it('keeps a code it does not know as it is', () => {
    expect(positionName('NBA', 'G-F')).toBe('G-F');
  });
});

describe('listRows', () => {
  const ozolins = player('nhl-3', 'NHL', 'Oskars', 'Ozolins');
  const zemgus = player('nhl-2', 'NHL', 'Zemgus', 'Berzins');
  const andris = player('nhl-1', 'NHL', 'Andris', 'Berzins');
  const nbaPlayer = player('nba-4', 'NBA', 'Davis', 'Bertans');
  const all = ['nhl-1', 'nhl-2', 'nhl-3'];

  it('drops players whose IDs were not asked for (an older placeholder result)', () => {
    const rows = listRows([ozolins, zemgus, andris], ['nhl-2'], ['NHL'], new Set());
    expect(rows.map((r) => r.player.id)).toEqual(['nhl-2']);
  });

  it('gives no rows when no IDs were asked for', () => {
    expect(listRows([ozolins], [], ['NHL'], new Set())).toEqual([]);
  });

  it('drops players of leagues that are not selected', () => {
    const rows = listRows([nbaPlayer, andris], ['nba-4', 'nhl-1'], ['NHL'], new Set());
    expect(rows.map((r) => r.player.id)).toEqual(['nhl-1']);
  });

  it('sorts by last name, then first name', () => {
    const rows = listRows([ozolins, zemgus, andris], all, ['NBA', 'NHL'], new Set());
    expect(rows.map((r) => r.player.id)).toEqual(['nhl-1', 'nhl-2', 'nhl-3']);
  });

  it('marks removed exactly for the IDs in the set', () => {
    const rows = listRows([ozolins, zemgus, andris], all, ['NHL'], new Set(['nhl-2']));
    expect(rows.map((r) => [r.player.id, r.removed])).toEqual([
      ['nhl-1', false],
      ['nhl-2', true],
      ['nhl-3', false],
    ]);
  });

  it('gives no rows for no players', () => {
    expect(listRows([], [], ['NBA', 'NHL'], new Set())).toEqual([]);
  });
});

describe('listIds', () => {
  it('adds the IDs removed from this list, sorted and unique', () => {
    const removed = new Map([
      ['nhl-1', 'favorite'],
      ['nhl-9', 'hidden'],
    ] as const);
    expect(listIds(['nhl-3', 'nhl-2'], removed, 'favorite')).toEqual(['nhl-1', 'nhl-2', 'nhl-3']);
    expect(listIds(['nhl-9'], removed, 'hidden')).toEqual(['nhl-9']);
  });

  it('gives no IDs for an empty list with nothing removed', () => {
    expect(listIds([], new Map(), 'favorite')).toEqual([]);
  });
});

describe('listView', () => {
  const idle = {
    data: undefined,
    isPending: true,
    isError: false,
    fetchStatus: 'idle',
    isPlaceholderData: false,
  } as const;
  const loaded = { ...idle, data: { players: [] as PlayerSummary[] }, isPending: false };
  const row = { player: porzingis, removed: false };

  it('empty with no IDs', () => {
    expect(listView([], idle, [])).toBe('empty');
  });

  it('loading while the first result is on its way', () => {
    expect(listView(['nba-3102531'], { ...idle, fetchStatus: 'fetching' }, [])).toBe('loading');
  });

  it('offline while paused without a result', () => {
    expect(listView(['nba-3102531'], { ...idle, fetchStatus: 'paused' }, [])).toBe('offline');
  });

  it('error when the fetch failed and nothing is loaded', () => {
    expect(listView(['nba-3102531'], { ...idle, isPending: false, isError: true }, [])).toBe(
      'error',
    );
  });

  it('keeps the rows when a background refetch fails', () => {
    expect(listView(['nba-3102531'], { ...loaded, isError: true }, [row])).toBe('rows');
  });

  it('loading, not "none shown", while an older placeholder has no requested row', () => {
    expect(listView(['nba-3102531'], { ...loaded, isPlaceholderData: true }, [])).toBe('loading');
  });

  it('none shown when the list has IDs but no row (a deselected league)', () => {
    expect(listView(['nba-3102531'], loaded, [])).toBe('none-shown');
  });

  it('rows when there are rows', () => {
    expect(listView(['nba-3102531'], loaded, [row])).toBe('rows');
  });
});
