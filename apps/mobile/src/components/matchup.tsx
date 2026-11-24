import type { DayGameResponse } from '@our-players/shared';
import { Text, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme';

type TeamScore = DayGameResponse['away'];

// "▌PIT 7 – 2 COL▐": team stripes, the winner bold, the loser muted. `compact` (Other games) sets
// it in fixed columns at body size, so abbreviations and scores line up row under row and stay
// quieter than your players'. Its row's button carries the label, so this is only what the eye reads.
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
  compact?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [strong, weak] = onPlate
    ? [t.colors.onPlate, t.colors.onPlateMuted]
    : [t.colors.text, t.colors.textMuted];
  // A tie or a game without scores leaves both strong.
  const lost = (own: number | null, other: number | null) =>
    own !== null && other !== null && own < other;
  const style = (team: TeamScore, other: TeamScore) => {
    const loser = lost(team.score, other.score);
    return {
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
  };
  const stripe = (team: TeamScore) => (
    <View
      style={{
        width: t.layout.stripe,
        marginHorizontal: t.space.xs / 2,
        alignSelf: 'stretch',
        borderRadius: t.radius.full,
        backgroundColor: t.teams[league][team.abbrev] ?? t.colors.border,
      }}
    />
  );
  const separator = (
    <Text style={{ color: weak, textAlign: 'center', ...t.type.body }}>
      {away.score === null ? '@' : '–'}
    </Text>
  );

  if (compact) {
    const scale = Math.max(1, fontScale);
    // The stripe hugs its abbreviation on the outer side; each pair sits against the score block.
    const slot = (team: TeamScore, end: boolean) => (
      <View
        style={{
          width: t.layout.stripe + t.space.xs * 2 + t.layout.abbrevSlot * scale,
          flexDirection: 'row',
          justifyContent: end ? 'flex-start' : 'flex-end',
          gap: t.space.xs,
        }}
      >
        {end ? null : stripe(team)}
        <Text numberOfLines={1} style={style(team, end ? away : home)}>
          {team.abbrev}
        </Text>
        {end ? stripe(team) : null}
      </View>
    );
    const score = (team: TeamScore, other: TeamScore, end: boolean) => (
      <Text
        style={{
          width: t.layout.scoreSlot * scale,
          textAlign: end ? 'left' : 'right',
          ...style(team, other),
        }}
      >
        {team.score ?? ''}
      </Text>
    );
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {slot(away, false)}
        {score(away, home, false)}
        <View style={{ width: (t.space.lg + t.space.xs) * scale }}>{separator}</View>
        {score(home, away, true)}
        {slot(home, true)}
      </View>
    );
  }

  const side = (team: TeamScore, other: TeamScore, end: boolean) => (
    // row-reverse puts the home stripe on the outer edge, mirroring the away side.
    <View
      style={{
        flexDirection: end ? 'row-reverse' : 'row',
        alignItems: 'center',
        gap: t.space.xs,
      }}
    >
      {stripe(team)}
      <Text style={style(team, other)}>{team.abbrev}</Text>
      {team.score === null ? null : <Text style={style(team, other)}>{team.score}</Text>}
    </View>
  );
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
      {separator}
      {side(home, away, true)}
    </View>
  );
}
