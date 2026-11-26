import { type BoxScoreRow, type LineStats, savePct, toi } from '@our-players/shared';
import { count, sharedSurnames, shortName, spokenToi } from './format';

// One stat of a finished game against everyone of his kind with a line in it: a competition rank
// ("3rd", "T-2nd"), the bar as a share of the game high (null: rank only), `top` in the game's top 3.
export type RankRow = {
  stat: string;
  value: string;
  rank: string;
  share: number | null;
  top: boolean;
  label: string;
};

export type GameRanks = {
  heading: string;
  rows: RankRow[];
  // The game highs other players hold; null when he holds them all.
  highs: { text: string; label: string } | null;
};

type Stat = {
  stat: string;
  name: string;
  // The number compared (as shown, so ".909" ties ".909"); null leaves him out of this stat.
  get: (line: LineStats) => number | null;
  text: (n: number) => string;
  spoken: (n: number) => string;
  // "Flagg 32 points" in the highs' label.
  amount: (n: number) => string;
  lowerIsBetter?: boolean;
  bar: boolean;
};

const plain = (stat: string, name: string, word: string, get: Stat['get']): Stat => ({
  stat,
  name,
  get,
  text: String,
  spoken: String,
  amount: (n) => count(n, word),
  bar: true,
});

const minutesOnIce: Stat = {
  stat: 'TOI',
  name: 'Time on ice',
  get: (l) => (l.kind === 'hockey_skater' ? l.stats.toiSeconds : null),
  text: toi,
  spoken: spokenToi,
  amount: (n) => `${spokenToi(n)} time on ice`,
  bar: true,
};

// The rows of the player page's comparison, in the same order.
const STATS: Record<LineStats['kind'], { noun: string; stats: Stat[] }> = {
  basketball_player: {
    noun: 'players',
    stats: [
      plain('PTS', 'Points', 'point', (l) =>
        l.kind === 'basketball_player' ? l.stats.points : null,
      ),
      plain('REB', 'Rebounds', 'rebound', (l) =>
        l.kind === 'basketball_player' ? l.stats.rebounds : null,
      ),
      plain('AST', 'Assists', 'assist', (l) =>
        l.kind === 'basketball_player' ? l.stats.assists : null,
      ),
      plain('MIN', 'Minutes', 'minute', (l) =>
        l.kind === 'basketball_player' ? l.stats.minutes : null,
      ),
    ],
  },
  hockey_skater: {
    noun: 'skaters',
    stats: [
      plain('G', 'Goals', 'goal', (l) => (l.kind === 'hockey_skater' ? l.stats.goals : null)),
      plain('A', 'Assists', 'assist', (l) => (l.kind === 'hockey_skater' ? l.stats.assists : null)),
      {
        ...plain('SOG', 'Shots on goal', 'shot', (l) =>
          l.kind === 'hockey_skater' ? l.stats.shots : null,
        ),
        amount: (n) => `${count(n, 'shot')} on goal`,
      },
      minutesOnIce,
    ],
  },
  hockey_goalie: {
    noun: 'goalies',
    stats: [
      plain('SV', 'Saves', 'save', (l) => (l.kind === 'hockey_goalie' ? l.stats.saves : null)),
      // Percentages sit too close together for a bar to say anything the rank doesn't.
      {
        stat: 'SV%',
        name: 'Save percentage',
        get: (l) =>
          l.kind === 'hockey_goalie' && l.stats.savePct !== null
            ? Number(l.stats.savePct.toFixed(3))
            : null,
        text: savePct,
        spoken: savePct,
        amount: (n) => `${savePct(n)} save percentage`,
        bar: false,
      },
      {
        ...plain('GA', 'Goals against', 'goal', (l) =>
          l.kind === 'hockey_goalie' ? l.stats.goalsAgainst : null,
        ),
        lowerIsBetter: true,
        bar: false,
      },
    ],
  },
};

const SUFFIXES: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
const plural = new Intl.PluralRules('en', { type: 'ordinal' });
export const ordinal = (n: number): string => `${n}${SUFFIXES[plural.select(n)] ?? 'th'}`;

type Line = BoxScoreRow & { type: 'line' };

// His place in the game, stat by stat, among every player of his kind with a line (both teams); null
// without a line or with nobody to compare him with.
export function gameRanks(row: BoxScoreRow, rows: readonly BoxScoreRow[]): GameRanks | null {
  if (row.type !== 'line') return null;
  const kind = row.line.kind;
  const field = rows.filter((r): r is Line => r.type === 'line' && r.line.kind === kind);
  if (field.length < 2) return null;
  const { noun, stats } = STATS[kind];
  const of = `of ${field.length} ${noun} in this game`;
  const shared = sharedSurnames(field.map((r) => r.player));
  const who = ({ player: p }: Line) =>
    shared.has(p.lastName) ? shortName(p.firstName, p.lastName) : p.lastName;

  const ranked: RankRow[] = [];
  const highs: { text: string; label: string }[] = [];
  for (const s of stats) {
    const v = s.get(row.line);
    if (v === null) continue;
    const others = field.flatMap((r) => {
      const n = r.player.id === row.player.id ? null : s.get(r.line);
      return n === null ? [] : [{ r, n }];
    });
    const beats = (a: number, b: number) => (s.lowerIsBetter ? a < b : a > b);
    const ahead = others.filter((o) => beats(o.n, v)).length;
    const tied = others.some((o) => o.n === v);
    const best = others.reduce((b, o) => (beats(o.n, b) ? o.n : b), v);
    const max = Math.max(v, ...others.map((o) => o.n));
    const place = ordinal(ahead + 1);
    ranked.push({
      stat: s.stat,
      value: s.text(v),
      rank: `${tied ? 'T-' : ''}${place}`,
      share: s.bar ? (max === 0 ? 0 : v / max) : null,
      top: ahead < 3,
      label: [
        `${s.name} ${s.spoken(v)}`,
        `${tied ? 'tied for ' : ''}${place} of ${field.length} ${noun} in this game`,
        ahead === 0 ? null : `${s.lowerIsBetter ? 'fewest' : 'game high'} ${s.spoken(best)}`,
      ]
        .filter((part) => part !== null)
        .join(', '),
    });
    // A high he holds (alone or tied) isn't news; fewest goals against is no "high".
    if (ahead === 0 || s.lowerIsBetter) continue;
    const holders = others.filter((o) => o.n === best);
    const [one] = holders;
    if (holders.length === 1 && one) {
      highs.push({
        text: `${who(one.r)} ${s.text(best)} ${s.stat}`,
        label: `${who(one.r)} ${s.amount(best)}`,
      });
    } else {
      highs.push({
        text: `${s.text(best)} ${s.stat} (${holders.length} tied)`,
        label: `${holders.length} players with ${s.amount(best)}`,
      });
    }
  }
  return {
    heading: of,
    rows: ranked,
    highs:
      highs.length === 0
        ? null
        : {
            text: `Game highs: ${highs.map((h) => h.text).join(' · ')}`,
            label: `Game highs: ${highs.map((h) => h.label).join(', ')}`,
          },
  };
}
