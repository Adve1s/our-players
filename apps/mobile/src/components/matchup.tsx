import type { DayGameResponse } from '@our-players/shared';
import { Text, View } from 'react-native';
import { type Theme, useTheme } from '../theme';

type Team = DayGameResponse['away'];

// A team's color beside its abbreviation, as tall as the text it stands with.
export function TeamStripe({
  league,
  abbrev,
}: {
  league: DayGameResponse['league'];
  abbrev: string;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        width: t.layout.stripe,
        marginHorizontal: t.space.xs / 2,
        alignSelf: 'stretch',
        borderRadius: t.radius.full,
        backgroundColor: t.teams[league][abbrev] ?? t.colors.border,
      }}
    />
  );
}

// A team's color down its own edge of a box: the left, or the right with `end`. The text inside then starts
// on one line, a code with the name and numbers under it.
export function TeamEdge({
  league,
  abbrev,
  end = false,
}: {
  league: DayGameResponse['league'];
  abbrev: string;
  end?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        [end ? 'right' : 'left']: 0,
        width: t.layout.edge,
        backgroundColor: t.teams[league][abbrev] ?? t.colors.border,
        pointerEvents: 'none',
      }}
    />
  );
}

// One side of an Other games tile at body size, quieter than your players' lines: the winner strong, the
// loser muted, a tie or a game without scores both strong. The tile's button carries the label, so the
// abbreviation (TeamLine) and score (TeamScore) are only what the eye reads.
function sideStyle(t: Theme, team: Team, other: Team) {
  const loser = team.score !== null && other.score !== null && team.score < other.score;
  return {
    color: loser ? t.colors.textMuted : t.colors.text,
    fontVariant: ['tabular-nums' as const],
    ...(loser ? t.type.body : t.type.bodyStrong),
  };
}

type Side = { league: DayGameResponse['league']; team: Team; other: Team };

export function TeamLine({ league, team, other }: Side) {
  const t = useTheme();
  return (
    // The stripe's own margin handed back, so it stands on the heading's text edge.
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.xs,
        marginLeft: -t.space.xs / 2,
      }}
    >
      <TeamStripe league={league} abbrev={team.abbrev} />
      {/* Never squeezed: a status beside the names shrinks or wraps instead (Other games). */}
      <Text numberOfLines={1} style={{ flexShrink: 0, ...sideStyle(t, team, other) }}>
        {team.abbrev}
      </Text>
    </View>
  );
}

export function TeamScore({ team, other }: Omit<Side, 'league'>) {
  const t = useTheme();
  return <Text style={sideStyle(t, team, other)}>{team.score}</Text>;
}
