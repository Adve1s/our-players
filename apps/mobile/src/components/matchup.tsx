import type { DayGameResponse } from '@our-players/shared';
import { Text, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../theme';

type TeamScore = DayGameResponse['away'];

// "▌PIT 7 – 2 COL▐": team stripes, the winner bold, the loser muted. `compact` (Other games) sets
// it in fixed columns at body size ("▌PIT 7 – 2 ▌COL"), so stripes, abbreviations and scores line up
// row under row and stay quieter than your players'. Its row's button carries the label, so this is only what the eye reads.
export function Matchup({
  league,
  away,
  home,
  onPlate = false,
  compact = false,
  scores = true,
}: {
  league: DayGameResponse['league'];
  away: TeamScore;
  home: TeamScore;
  onPlate?: boolean;
  compact?: boolean;
  // compact only: whether rows beside this one show scores, so a scheduled row keeps their columns.
  scores?: boolean;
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
    // Stripe then abbreviation, left-aligned in a fixed slot, so stripes and names start at one x row
    // under row on both sides.
    const slot = (team: TeamScore, other: TeamScore) => (
      <View
        style={{
          width: t.layout.stripe + t.space.xs * 2 + t.layout.abbrevSlot * scale,
          flexDirection: 'row',
          gap: t.space.xs,
        }}
      >
        {stripe(team)}
        <Text numberOfLines={1} style={style(team, other)}>
          {team.abbrev}
        </Text>
      </View>
    );
    const scoreWidth = t.layout.scoreSlot[league] * scale;
    const dash = t.space.lg * scale;
    // Scores hug the dash; a slot holds the league's usual digits.
    const score = (team: TeamScore, other: TeamScore, end: boolean) => (
      <Text style={{ width: scoreWidth, textAlign: end ? 'left' : 'right', ...style(team, other) }}>
        {team.score}
      </Text>
    );
    // A game without scores keeps the block's width only where scored rows share its columns.
    const middle =
      away.score === null ? (
        <View style={{ width: scores ? 2 * scoreWidth + dash : dash }}>{separator}</View>
      ) : (
        <>
          {score(away, home, false)}
          <View style={{ width: dash }}>{separator}</View>
          {score(home, away, true)}
        </>
      );
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        {slot(away, home)}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>{middle}</View>
        {slot(home, away)}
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
