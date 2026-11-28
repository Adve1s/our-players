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

// One side of an Other games tile at body size, quieter than your players' lines: the winner strong, the
// loser muted, a tie or a game without scores both strong. `onPlate` is a Today card's band, the same
// tile one type step up in the plate's pair. The tile's button carries the label, so the abbreviation
// (TeamLine) and score (TeamScore) are only what the eye reads.
function sideStyle(t: Theme, team: Team, other: Team, onPlate: boolean) {
  const loser = team.score !== null && other.score !== null && team.score < other.score;
  const [ink, muted] = onPlate
    ? [t.colors.onPlate, t.colors.onPlateMuted]
    : [t.colors.text, t.colors.textMuted];
  const [strong, quiet] = onPlate
    ? [t.type.headingBold, t.type.heading]
    : [t.type.bodyStrong, t.type.body];
  return {
    color: loser ? muted : ink,
    fontVariant: ['tabular-nums' as const],
    ...(loser ? quiet : strong),
  };
}

type Side = { league: DayGameResponse['league']; team: Team; other: Team; onPlate?: boolean };

export function TeamLine({ league, team, other, onPlate = false }: Side) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
      <TeamStripe league={league} abbrev={team.abbrev} />
      {/* Never squeezed: a status beside the names shrinks or wraps instead (Other games). */}
      <Text numberOfLines={1} style={{ flexShrink: 0, ...sideStyle(t, team, other, onPlate) }}>
        {team.abbrev}
      </Text>
    </View>
  );
}

export function TeamScore({ team, other, onPlate = false }: Omit<Side, 'league'>) {
  const t = useTheme();
  return <Text style={sideStyle(t, team, other, onPlate)}>{team.score}</Text>;
}
