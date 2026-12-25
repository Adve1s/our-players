import type { DayGameResponse, LineStats } from '@our-players/shared';
import { clockTime, count } from './format';
import { extraTime, settled } from './player-page';
import type { Hung } from './rail';

const did = (line: LineStats): string => {
  switch (line.kind) {
    case 'hockey_skater': {
      const { goals, assists } = line.stats;
      if (goals > 0)
        return `scored ${count(goals, 'goal')}${assists > 0 ? ` and set up ${assists}` : ''}`;
      return assists > 0 ? `had ${count(assists, 'assist')}` : 'had no points';
    }
    case 'hockey_goalie':
      return `made ${count(line.stats.saves, 'save')}`;
    case 'basketball_player':
      return `scored ${count(line.stats.points, 'point')}`;
  }
};

const outcome = (game: DayGameResponse, side: 'away' | 'home'): string => {
  const own = game[side].score;
  const other = game[side === 'away' ? 'home' : 'away'].score;
  if (own === null || other === null || !settled(game)) return ' so far';
  const extra = extraTime(game.endedIn);
  return ` in ${extra === 'SO' ? 'a shootout' : extra ? 'an overtime' : 'a'} ${own > other ? 'win' : 'loss'}`;
};

// "Porzingis", or "K. Porzingis" beside another of the name.
const namer = (all: readonly Hung[]) => (h: Hung) => {
  const { id, firstName, lastName } = h.row.player;
  return all.some(({ row }) => row.player.id !== id && row.player.lastName === lastName)
    ? `${firstName.charAt(0)}. ${lastName}`
    : lastName;
};

const list = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

// The morning's answer in a sentence or three. `on`: the night's players, the biggest night first; `out`: those of
// yours who sat. null: nobody to speak of, and the caller has its own words for why.
export function headline(
  on: readonly Hung[],
  out: readonly Hung[],
  locale?: string,
  timeZone?: string,
): string | null {
  const name = namer([...on, ...out]);
  const played = on.filter((h) => h.row.type === 'line');
  const lines = played
    .slice(0, 2)
    .flatMap((h) =>
      h.row.type === 'line' ? [`${name(h)} ${did(h.row.line)}${outcome(h.game, h.row.side)}.`] : [],
    );
  const more = played.length - lines.length;
  if (more === 1) {
    const last = played.at(-1);
    if (last) lines.push(`${name(last)} played too.`);
  } else if (more > 1) lines.push(`${more} more played.`);

  const coming = on.filter((h) => h.row.type === 'upcoming');
  const scheduled = coming.filter((h) => h.game.status === 'SCHEDULED');
  const first = scheduled[0];
  if (first) {
    const together = scheduled.filter((h) => h.game.startTimeUtc === first.game.startTimeUtc);
    const at = clockTime(new Date(first.game.startTimeUtc), locale, timeZone);
    lines.push(
      together.length > 3
        ? `${together.length} of yours play at ${at}.`
        : `${list(together.map(name))} ${together.length === 1 ? 'plays' : 'play'} at ${at}.`,
    );
  }
  if (lines.length === 0) return null;
  if (out.length > 2) lines.push(`${out.length} sat out.`);
  else if (out.length > 0) lines.push(`${list(out.map(name))} sat out.`);
  return lines.join(' ');
}
