import type { PastRecord, TeamRecord } from '@our-players/shared';
import type * as z from 'zod';
import { lookup, parsePayload, SEASON_TYPES, seasonFromYear, winLoss } from './common';
import { type scoreboardEventSchema, scoreboardSchema } from './schemas';

type RawCompetitor = z.output<
  typeof scoreboardEventSchema
>['competitions'][0]['competitors'][number];

const CUP_FINAL = 'CC';

// The source gives the record after the game, so the game's own result comes off.
function beforeResult(after: TeamRecord, winner: boolean | undefined, where: string): TeamRecord {
  if (winner === undefined) throw new Error(`${where}: final without a winner flag`);
  const before = winner
    ? { ...after, wins: after.wins - 1 }
    : { ...after, losses: after.losses - 1 };
  if (before.wins < 0 || before.losses < 0) {
    throw new Error(
      `${where}: record "${after.wins}-${after.losses}" can't contain its ${winner ? 'win' : 'loss'}`,
    );
  }
  return before;
}

function totalRecord(records: NonNullable<RawCompetitor['records']>, where: string): TeamRecord {
  const total = records.find((r) => r.type === 'total')?.summary;
  if (total === undefined) throw new Error(`${where}: records without a "total"`);
  return winLoss(total, where);
}

// Each team's record going into its final on this scoreboard.
export function mapRecordsBefore(raw: unknown): { records: PastRecord[]; warnings: string[] } {
  const { events } = parsePayload(scoreboardSchema, 'scoreboard', raw);
  const records: PastRecord[] = [];
  const warnings: string[] = [];
  for (const e of events) {
    // An unknown season type is skipped silently: mapScoreboard already warns about it.
    const seasonType = lookup(SEASON_TYPES, e.season.type);
    if (e.status.type.name !== 'STATUS_FINAL' || !seasonType || seasonType === 'PRE') continue;
    const [{ competitors, type }] = e.competitions;
    for (const c of competitors) {
      const where = `espn-nba scoreboard: game ${e.id}: team ${c.team.abbreviation}`;
      if (!c.records) {
        // The Cup final counts for no record and carries none.
        if (type?.abbreviation !== CUP_FINAL) warnings.push(`${where}: no records`);
        continue;
      }
      const total = totalRecord(c.records, where);
      records.push({
        season: seasonFromYear(e.season.year),
        teamExternalId: c.team.id,
        teamAbbrev: c.team.abbreviation,
        standing: {
          // Playoff games leave the regular-season record as it was.
          ...(seasonType === 'REG' ? beforeResult(total, c.winner, where) : total),
          place: null,
        },
      });
    }
  }
  return { records, warnings };
}
