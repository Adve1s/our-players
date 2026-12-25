import { type DayGameResponse, type GameSummary, playoffText } from '@our-players/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { leagueGroups, scoreText, statusLabel } from '../lib/format';
import { seriesBrief, spokenSeries } from '../lib/playoffs';
import { withTeamNames } from '../lib/team-names';
import { teamGame } from '../lib/team-page';
import type { TonightRow } from '../lib/tonight';
import { useColors, useRoom } from '../theme';
import { space } from '../tokens';
import { Tap } from './button';
import { Line, Section } from './page';
import { Badge } from './shirt';
import { Txt } from './text';

// One game between other people: two shirts, two scores, and only what isn't plain "Final".
function GameTile({
  game,
  width,
  now,
}: {
  game: DayGameResponse;
  width: number;
  now?: number | undefined;
}) {
  const c = useColors();
  const { away, home, league } = game;
  const status =
    game.status === 'FINAL'
      ? game.endedIn === 'OT' || game.endedIn === 'SO'
        ? game.endedIn
        : null
      : statusLabel(game, undefined, undefined, now);
  const series = seriesBrief(game);
  const side = (team: typeof away, other: typeof away) => {
    const lost = team.score !== null && other.score !== null && team.score < other.score;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Badge league={league} abbrev={team.abbrev} size={26} />
        <Txt v={lost ? 'body' : 'strong'} c={lost ? 'muted' : 'ink'} style={{ flex: 1 }}>
          {team.abbrev}
        </Txt>
        <Txt v={lost ? 'body' : 'strong'} c={lost ? 'muted' : 'ink'} num>
          {team.score ?? ''}
        </Txt>
      </View>
    );
  };
  return (
    <Tap
      accessibilityLabel={[
        scoreText(withTeamNames(game)),
        statusLabel(game),
        league,
        spokenSeries(game),
        'open game',
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push(`/game/${game.id}`)}
      style={{
        width,
        paddingVertical: space.sm,
        paddingHorizontal: space.sm,
        borderTopWidth: 1,
        borderTopColor: c.line,
        borderRadius: 0,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          {side(away, home)}
          {side(home, away)}
        </View>
        {status ? (
          <Txt
            v="small"
            c={game.status === 'LIVE' ? 'horn' : 'muted'}
            style={{ minWidth: 26, maxWidth: 74, textAlign: 'right' }}
          >
            {status}
          </Txt>
        ) : null}
      </View>
      {series ? (
        <Txt v="small" c="muted" style={{ paddingTop: 2 }}>
          {series}
        </Txt>
      ) : null}
    </Tap>
  );
}

export function OtherGames({
  games,
  now,
  room,
}: {
  games: DayGameResponse[];
  now?: number | undefined;
  // The width they have.
  room: number;
}) {
  const { fontScale } = useRoom();
  const gap = space.lg;
  const n = Math.max(1, Math.min(5, Math.floor((room + gap) / (160 * Math.max(1, fontScale)))));
  const tile = Math.floor((room - gap * (n - 1)) / n);
  return (
    <Section title="Other games" aside={games.length === 1 ? '1 game' : `${games.length} games`}>
      <View style={{ gap: space.lg }}>
        {leagueGroups(games).map((g) => (
          <View key={g.league ?? 'all'}>
            {g.league ? (
              <Txt v="smallStrong" c="muted" style={{ paddingBottom: space.xs }}>
                {g.league}
              </Txt>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap }}>
              {g.games.map((game) => (
                <GameTile key={game.id} game={game} width={tile} now={now} />
              ))}
            </View>
          </View>
        ))}
      </View>
    </Section>
  );
}

// Who plays tonight: the start, your players, and the two shirts.
export function Tonight({
  rows,
  games,
}: {
  rows: TonightRow[];
  games: readonly DayGameResponse[];
}) {
  const { tight } = useRoom();
  return (
    <Section title="Tonight">
      <View>
        {rows.map((r) => {
          const game = games.find((g) => g.id === r.gameId);
          return (
            <View key={`${r.gameId}-${r.side}`}>
              <Line />
              <Tap
                accessibilityLabel={r.label}
                onPress={() => router.push(`/game/${r.gameId}`)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  paddingVertical: space.sm,
                  minHeight: 60,
                }}
              >
                {game && !tight ? (
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    <Badge league={game.league} abbrev={game.away.abbrev} size={34} />
                    <Badge league={game.league} abbrev={game.home.abbrev} size={34} />
                  </View>
                ) : null}
                <View style={{ flex: 1 }}>
                  <Txt v="strong">{r.names.join(', ')}</Txt>
                  <Txt v="small" c="muted" num>
                    {r.line}
                  </Txt>
                </View>
                <Txt v="figure" c={game?.status === 'LIVE' ? 'horn' : 'paint'} num>
                  {r.status}
                </Txt>
              </Tap>
            </View>
          );
        })}
      </View>
    </Section>
  );
}

// A team's games, its own side: day, opponent's shirt, result or start.
export function TeamGames({ games, abbrev }: { games: GameSummary[]; abbrev: string }) {
  const { tight } = useRoom();
  return (
    <View>
      {games.map((g) => {
        const row = teamGame(g, abbrev, new Date());
        const other = g.home.abbrev === abbrev ? g.away : g.home;
        return (
          <View key={g.id}>
            <Line />
            <Tap
              accessibilityLabel={row.label}
              onPress={() => router.push(`/game/${g.id}`)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                minHeight: 54,
                paddingVertical: space.xs + 2,
              }}
            >
              {tight ? null : <Badge league={g.league} abbrev={other.abbrev} size={32} />}
              <View style={{ flex: 1 }}>
                <Txt v="strong">{row.where}</Txt>
                <Txt v="small" c="muted" num>
                  {[row.day, row.record].filter(Boolean).join(', ')}
                </Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt v="strong" num>
                  {[row.mark === 'W' ? 'Won' : row.mark === 'L' ? 'Lost' : null, row.status]
                    .filter(Boolean)
                    .join(' ')}
                </Txt>
                {row.note ? (
                  <Txt v="small" c={g.status === 'LIVE' ? 'horn' : 'muted'}>
                    {row.note}
                  </Txt>
                ) : null}
              </View>
            </Tap>
          </View>
        );
      })}
    </View>
  );
}

export const seriesLine = (game: GameSummary): string | null =>
  playoffText(game)?.replaceAll(' · ', ', ') ?? null;
