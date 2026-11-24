import type { DayGameResponse } from '@our-players/shared';
import { Text, View } from 'react-native';
import { useTheme } from '../theme';

type TeamScore = DayGameResponse['away'];

// "▌PIT 7 – 2 COL▐" on one line: team stripes, the winner bold, the loser muted. Its row's button
// carries the label, so this is only what the eye reads.
export function Matchup({
  league,
  away,
  home,
  onPlate = false,
  compact = false,
}: {
  league: DayGameResponse['league'];
  away: TeamScore;
  home: TeamScore;
  onPlate?: boolean;
  // Other games: body size, so those rows stay quieter than your players'.
  compact?: boolean;
}) {
  const t = useTheme();
  const [strong, weak] = onPlate
    ? [t.colors.onPlate, t.colors.onPlateMuted]
    : [t.colors.text, t.colors.textMuted];
  // A tie or a game without scores leaves both strong.
  const lost = (own: number | null, other: number | null) =>
    own !== null && other !== null && own < other;
  const side = (team: TeamScore, other: TeamScore, end: boolean) => {
    const loser = lost(team.score, other.score);
    const style = {
      color: loser ? weak : strong,
      fontVariant: ['tabular-nums' as const],
      ...(compact
        ? loser
          ? t.type.body
          : t.type.bodyStrong
        : loser
          ? t.type.heading
          : t.type.headingBold),
    };
    // row-reverse puts the home stripe on the outer edge, mirroring the away side.
    return (
      <View
        style={{
          flexDirection: end ? 'row-reverse' : 'row',
          alignItems: 'center',
          gap: t.space.xs,
        }}
      >
        <View
          style={{
            width: t.layout.stripe,
            marginHorizontal: t.space.xs / 2,
            alignSelf: 'stretch',
            borderRadius: t.radius.full,
            backgroundColor: t.teams[league][team.abbrev] ?? t.colors.border,
          }}
        />
        <Text style={style}>{team.abbrev}</Text>
        {team.score === null ? null : <Text style={style}>{team.score}</Text>}
      </View>
    );
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: t.space.sm,
      }}
    >
      {side(away, home, false)}
      <Text style={{ color: weak, ...t.type.body }}>{away.score === null ? '@' : '–'}</Text>
      {side(home, away, true)}
    </View>
  );
}
