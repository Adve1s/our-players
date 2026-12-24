import type { CountryCode, HockeyGoalieStats, HockeySkaterStats, Prefs } from '@our-players/shared';
import { describe, expect, it } from 'vitest';
import {
  boxScoreRows,
  type DayGame,
  type DayLine,
  type DayPlayer,
  type DayTeam,
  gameDayRows,
} from '../src/game-day-rows';

const CBJ: DayTeam = { id: 1, abbrev: 'CBJ' };
const PIT: DayTeam = { id: 2, abbrev: 'PIT' };
const TBL: DayTeam = { id: 3, abbrev: 'TBL' };
const BOS: DayTeam = { id: 4, abbrev: 'BOS' };

const prefs = (over: Partial<Prefs> = {}): Prefs => ({
  leagues: new Set(['NHL', 'NBA']),
  countries: new Set(['LVA']),
  favorites: new Set(),
  hidden: new Set(),
  ...over,
});

function game(
  publicId: string,
  away: DayTeam,
  home: DayTeam,
  over: Partial<DayGame> = {},
): DayGame {
  return {
    publicId,
    league: 'NHL',
    status: 'FINAL',
    seasonType: 'REG',
    gameDate: '2026-01-17',
    startTimeUtc: '2026-01-18T00:00:00.000Z',
    away,
    home,
    awayScore: 4,
    homeScore: 3,
    endedIn: 'REG',
    periodScores: null,
    boxScoreStored: true,
    ...over,
  };
}

function player(
  publicId: string,
  currentTeamId: number | null,
  nationality: CountryCode = 'LVA',
): DayPlayer {
  return {
    publicId,
    league: 'NHL',
    nationality,
    firstName: 'First',
    lastName: publicId,
    positionGroup: 'forward',
    currentTeamId,
  };
}

const skater = (points: number): HockeySkaterStats => ({
  goals: points,
  assists: 0,
  points,
  plusMinus: 0,
  shots: 1,
  toiSeconds: 900,
});
const goalie: HockeyGoalieStats = {
  saves: 30,
  shotsAgainst: 33,
  goalsAgainst: 3,
  savePct: 0.909091,
  toiSeconds: 3900,
  decision: 'W',
};

function skaterLine(gamePublicId: string, p: DayPlayer, team: DayTeam, points: number): DayLine {
  return {
    gamePublicId,
    playerPublicId: p.publicId,
    teamExternalId: String(team.id),
    teamId: team.id,
    dnpReason: null,
    starter: null,
    kind: 'hockey_skater',
    played: true,
    stats: skater(points),
  };
}
function goalieLine(gamePublicId: string, p: DayPlayer, team: DayTeam): DayLine {
  return {
    gamePublicId,
    playerPublicId: p.publicId,
    teamExternalId: String(team.id),
    teamId: team.id,
    dnpReason: null,
    starter: true,
    kind: 'hockey_goalie',
    played: true,
    stats: goalie,
  };
}
function dnpLine(
  gamePublicId: string,
  p: DayPlayer,
  team: DayTeam,
  reason: string | null,
): DayLine {
  return {
    gamePublicId,
    playerPublicId: p.publicId,
    teamExternalId: String(team.id),
    teamId: team.id,
    dnpReason: reason,
    starter: false,
    kind: 'hockey_skater',
    played: false,
    stats: null,
  };
}

const G1 = 'nhl-1';
const G2 = 'nhl-2';
const one = game(G1, CBJ, PIT);

// One game's rows as `kind:publicId`, for compact assertions.
function rowsOf(day: Parameters<typeof gameDayRows>[0], p: Prefs = prefs()) {
  return gameDayRows(day, p).map((g) => ({
    game: g.game.publicId,
    rows: g.rows.map((r) => `${r.kind}:${r.player.publicId}`),
  }));
}

describe('gameDayRows', () => {
  it('a shown player with a played line gets a line row', () => {
    const p = player('nhl-10', CBJ.id);
    const [group] = gameDayRows(
      { games: [one], lines: [skaterLine(G1, p, CBJ, 2)], players: [p] },
      prefs(),
    );
    const [row] = group?.rows ?? [];
    expect(row?.kind).toBe('line');
    expect(row?.team).toEqual(CBJ);
    expect(row?.kind === 'line' && row.line.stats).toEqual(skater(2));
  });

  it('a non-LVA player gets no row', () => {
    const p = player('nhl-10', CBJ.id, 'SWE');
    expect(rowsOf({ games: [one], lines: [skaterLine(G1, p, CBJ, 2)], players: [p] })).toEqual([]);
  });

  it('a hidden LVA player gets no row', () => {
    const p = player('nhl-10', CBJ.id);
    const day = { games: [one], lines: [skaterLine(G1, p, CBJ, 2)], players: [p] };
    expect(rowsOf(day, prefs({ hidden: new Set(['nhl-10']) }))).toEqual([]);
  });

  it('a favorite non-LVA player gets a row', () => {
    const p = player('nhl-10', CBJ.id, 'SWE');
    const day = { games: [one], lines: [skaterLine(G1, p, CBJ, 2)], players: [p] };
    expect(rowsOf(day, prefs({ favorites: new Set(['nhl-10']) }))).toEqual([
      { game: G1, rows: ['line:nhl-10'] },
    ]);
  });

  it('a played: false line is a dnp row with its reason', () => {
    const p = player('nhl-10', CBJ.id);
    const [group] = gameDayRows(
      { games: [one], lines: [dnpLine(G1, p, CBJ, "COACH'S DECISION")], players: [p] },
      prefs(),
    );
    const [row] = group?.rows ?? [];
    expect(row?.kind).toBe('dnp');
    expect(row?.kind === 'dnp' && row.reason).toBe("COACH'S DECISION");
  });

  it('a shown player whose current team played a FINAL game without him is not in lineup', () => {
    const p = player('nhl-10', PIT.id);
    const [group] = gameDayRows({ games: [one], lines: [], players: [p] }, prefs());
    const [row] = group?.rows ?? [];
    expect(row?.kind).toBe('not-in-lineup');
    expect(row?.team).toEqual(PIT);
  });

  // D-049: a game without a box score says who plays instead of leaving him out.
  it('a LIVE game without a box score gives an upcoming row', () => {
    const p = player('nhl-10', PIT.id);
    const live = game(G1, CBJ, PIT, { status: 'LIVE', boxScoreStored: false });
    expect(rowsOf({ games: [live], lines: [], players: [p] })).toEqual([
      { game: G1, rows: ['upcoming:nhl-10'] },
    ]);
  });

  it('a LIVE game with a stored box score gives no row for a player not in it', () => {
    const p = player('nhl-10', PIT.id);
    const live = game(G1, CBJ, PIT, { status: 'LIVE' });
    expect(rowsOf({ games: [live], lines: [], players: [p] })).toEqual([]);
  });

  it("a FINAL game whose box score isn't stored gives an upcoming row", () => {
    const p = player('nhl-10', PIT.id);
    const unfetched = game(G1, CBJ, PIT, { boxScoreStored: false });
    expect(rowsOf({ games: [unfetched], lines: [], players: [p] })).toEqual([
      { game: G1, rows: ['upcoming:nhl-10'] },
    ]);
  });

  it('a line whose team is neither away nor home throws', () => {
    const p = player('nhl-10', TBL.id);
    const day = { games: [one], lines: [skaterLine(G1, p, TBL, 1)], players: [p] };
    expect(() => gameDayRows(day, prefs())).toThrow(
      'stat line nhl-1/nhl-10: team 3 not in the game',
    );
  });

  it('no not-in-lineup row for a player with a line in another game that day (traded since)', () => {
    const p = player('nhl-10', TBL.id);
    const newTeamGame = game(G2, TBL, BOS);
    const day = { games: [one, newTeamGame], lines: [skaterLine(G1, p, CBJ, 1)], players: [p] };
    expect(rowsOf(day)).toEqual([{ game: G1, rows: ['line:nhl-10'] }]);
  });

  it('games with the same start time are ordered by public ID', () => {
    const p = player('nhl-10', CBJ.id);
    const q = player('nhl-11', TBL.id);
    const day = {
      games: [game(G2, TBL, BOS), one],
      lines: [skaterLine(G1, p, CBJ, 1), skaterLine(G2, q, TBL, 1)],
      players: [p, q],
    };
    expect(rowsOf(day).map((g) => g.game)).toEqual([G1, G2]);
  });

  it('rows that rank the same are ordered by public ID', () => {
    const [a, b, c, d] = ['nhl-10', 'nhl-11', 'nhl-12', 'nhl-13'].map((id) => player(id, CBJ.id));
    if (!a || !b || !c || !d) throw new Error('test setup');
    const day = {
      games: [one],
      lines: [
        goalieLine(G1, d, CBJ),
        goalieLine(G1, c, CBJ),
        skaterLine(G1, b, CBJ, 1),
        skaterLine(G1, a, CBJ, 1),
      ],
      players: [d, c, b, a],
    };
    expect(rowsOf(day)).toEqual([
      { game: G1, rows: ['line:nhl-10', 'line:nhl-11', 'line:nhl-12', 'line:nhl-13'] },
    ]);
  });

  it('no row for a player with no current team', () => {
    const p = player('nhl-10', null);
    expect(rowsOf({ games: [one], lines: [], players: [p] })).toEqual([]);
  });

  it('games without shown players are left out; groups are in start-time order', () => {
    const early = game(G2, TBL, BOS, { startTimeUtc: '2026-01-17T23:00:00.000Z' });
    const empty = game('nhl-3', { id: 5, abbrev: 'NYR' }, { id: 6, abbrev: 'NJD' });
    const a = player('nhl-10', CBJ.id);
    const b = player('nhl-11', TBL.id);
    const day = {
      games: [one, empty, early],
      lines: [skaterLine(G1, a, CBJ, 1), skaterLine(G2, b, TBL, 1)],
      players: [a, b],
    };
    expect(rowsOf(day).map((g) => g.game)).toEqual([G2, G1]);
  });

  it('rows: away team first; skaters by points descending, then goalies, then dnp and not-in-lineup', () => {
    const homeSkater = player('nhl-20', PIT.id);
    const awayLow = player('nhl-10', CBJ.id);
    const awayHigh = player('nhl-11', CBJ.id);
    const awayGoalie = player('nhl-12', CBJ.id);
    const awayDnp = player('nhl-13', CBJ.id);
    const awayScratch = player('nhl-14', CBJ.id);
    const day = {
      games: [one],
      lines: [
        skaterLine(G1, homeSkater, PIT, 3),
        dnpLine(G1, awayDnp, CBJ, null),
        goalieLine(G1, awayGoalie, CBJ),
        skaterLine(G1, awayLow, CBJ, 0),
        skaterLine(G1, awayHigh, CBJ, 2),
      ],
      players: [awayScratch, homeSkater, awayLow, awayHigh, awayGoalie, awayDnp],
    };
    expect(rowsOf(day)).toEqual([
      {
        game: G1,
        rows: [
          'line:nhl-11',
          'line:nhl-10',
          'line:nhl-12',
          'dnp:nhl-13',
          'not-in-lineup:nhl-14',
          'line:nhl-20',
        ],
      },
    ]);
  });

  describe('upcoming rows', () => {
    const scheduled = game(G1, CBJ, PIT, {
      status: 'SCHEDULED',
      boxScoreStored: false,
      awayScore: null,
      homeScore: null,
      endedIn: null,
    });

    it('a SCHEDULED game gives an upcoming row for the team the player is on', () => {
      const p = player('nhl-10', PIT.id);
      const [group] = gameDayRows({ games: [scheduled], lines: [], players: [p] }, prefs());
      expect(group?.rows.map((r) => `${r.kind}:${r.player.publicId}`)).toEqual(['upcoming:nhl-10']);
      expect(group?.rows[0]?.team).toEqual(PIT);
    });

    it.each(['POSTPONED', 'CANCELLED'] as const)('a %s game gives no upcoming row', (status) => {
      const p = player('nhl-10', PIT.id);
      const off = game(G1, CBJ, PIT, {
        status,
        boxScoreStored: false,
        awayScore: null,
        homeScore: null,
        endedIn: null,
      });
      expect(rowsOf({ games: [off], lines: [], players: [p] })).toEqual([]);
    });

    it('a player with a line in another game that day gets no upcoming row', () => {
      const p = player('nhl-10', PIT.id);
      const day = {
        games: [scheduled, game(G2, TBL, BOS)],
        lines: [skaterLine(G2, p, TBL, 1)],
        players: [p],
      };
      expect(rowsOf(day)).toEqual([{ game: G2, rows: ['line:nhl-10'] }]);
    });

    it('a hidden player gets no upcoming row', () => {
      const p = player('nhl-10', PIT.id);
      const day = { games: [scheduled], lines: [], players: [p] };
      expect(rowsOf(day, prefs({ hidden: new Set(['nhl-10']) }))).toEqual([]);
    });

    it('a favorite from another country gets an upcoming row', () => {
      const p = player('nhl-10', PIT.id, 'SWE');
      const day = { games: [scheduled], lines: [], players: [p] };
      expect(rowsOf(day, prefs({ favorites: new Set(['nhl-10']) }))).toEqual([
        { game: G1, rows: ['upcoming:nhl-10'] },
      ]);
    });

    it('a player with no current team gets no upcoming row', () => {
      const p = player('nhl-10', null);
      expect(rowsOf({ games: [scheduled], lines: [], players: [p] })).toEqual([]);
    });

    it('upcoming rows: away team first', () => {
      const home = player('nhl-10', PIT.id);
      const away = player('nhl-11', CBJ.id);
      const day = { games: [scheduled], lines: [], players: [home, away] };
      expect(rowsOf(day)).toEqual([{ game: G1, rows: ['upcoming:nhl-11', 'upcoming:nhl-10'] }]);
    });
  });
});

describe('boxScoreRows', () => {
  it("boxScoreRows lists an unshown player's line", () => {
    const p = player('nhl-10', CBJ.id, 'SWE');
    const rows = boxScoreRows(
      { games: [one], lines: [skaterLine(G1, p, CBJ, 2)], players: [p] },
      one,
      prefs(),
    );
    expect(rows.map((r) => `${r.kind}:${r.player.publicId}:${r.shown}`)).toEqual([
      'line:nhl-10:false',
    ]);
  });

  it('boxScoreRows gives an unshown player of the team no not-in-lineup row', () => {
    const p = player('nhl-10', PIT.id, 'SWE');
    expect(boxScoreRows({ games: [one], lines: [], players: [p] }, one, prefs())).toEqual([]);
  });
});
