import type { DayGameResponse } from '@our-players/shared';
import { Text, View } from 'react-native';
import { useTheme } from '../theme';

type TeamScore = DayGameResponse['away'];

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

// One side of an Other games tile: "▌ORL ... 112" at body size, quieter than your players' lines: the
// winner strong, the loser muted, a tie or a game without scores both strong. The tile's button carries
// the label, so this is only what the eye reads.
export function TeamLine({
  league,
  team,
  other,
}: {
  league: DayGameResponse['league'];
  team: TeamScore;
  other: TeamScore;
}) {
  const t = useTheme();
  const loser = team.score !== null && other.score !== null && team.score < other.score;
  const style = {
    color: loser ? t.colors.textMuted : t.colors.text,
    fontVariant: ['tabular-nums' as const],
    ...(loser ? t.type.body : t.type.bodyStrong),
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
      <TeamStripe league={league} abbrev={team.abbrev} />
      <Text numberOfLines={1} style={{ flex: 1, ...style }}>
        {team.abbrev}
      </Text>
      {team.score === null ? null : <Text style={style}>{team.score}</Text>}
    </View>
  );
}
