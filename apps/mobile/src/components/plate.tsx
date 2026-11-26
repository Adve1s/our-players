import type { DayGameResponse } from '@our-players/shared';
import { Text, View } from 'react-native';
import { useTheme } from '../theme';
import { DotLine } from './dot-line';

type TeamScore = DayGameResponse['away'];

// The game page's score panel; Today's boxes use the slim strip in GameCard.
export function Plate({
  away,
  home,
  status,
  league,
  when,
}: {
  away: TeamScore;
  home: TeamScore;
  status: string;
  league: DayGameResponse['league'];
  when?: string;
}) {
  const t = useTheme();
  const scoreType = t.type.scoreLarge;
  // A tie or a game without scores leaves both bright.
  const muted = (own: number | null, other: number | null) =>
    own !== null && other !== null && own < other;
  const side = (team: TeamScore, other: TeamScore, end: boolean) => {
    const abbrev = (
      <View style={{ flexDirection: end ? 'row-reverse' : 'row', gap: t.space.sm }}>
        <View
          style={{
            width: t.layout.stripe,
            borderRadius: t.radius.full,
            backgroundColor: t.teams[league][team.abbrev] ?? t.colors.border,
          }}
        />
        <Text style={{ color: t.colors.onPlate, ...t.type.heading }}>{team.abbrev}</Text>
      </View>
    );
    const score =
      team.score === null ? null : (
        <Text
          maxFontSizeMultiplier={t.layout.scoreMaxScale}
          style={{
            color: muted(team.score, other.score) ? t.colors.onPlateMuted : t.colors.onPlate,
            fontVariant: ['tabular-nums'],
            ...scoreType,
          }}
        >
          {team.score}
        </Text>
      );
    // At large font scales the score wraps under the abbreviation instead of running into the status;
    // row-reverse keeps the home abbreviation first, so it stays on the top line, right-aligned.
    return (
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: end ? 'row-reverse' : 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: t.space.md,
        }}
      >
        {abbrev}
        {score}
      </View>
    );
  };
  const content = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        {side(away, home, false)}
        <View style={{ alignItems: 'center' }}>
          {status ? (
            <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>{status}</Text>
          ) : null}
          <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{league}</Text>
        </View>
        {side(home, away, true)}
      </View>
      {when ? (
        <DotLine text={when} center style={{ color: t.colors.onPlateMuted, ...t.type.meta }} />
      ) : null}
    </>
  );
  return (
    <View
      style={{
        backgroundColor: t.colors.plate,
        paddingHorizontal: t.space.lg,
        paddingVertical: t.space.sm,
        minHeight: t.layout.target,
        justifyContent: 'center',
        gap: t.space.sm,
      }}
    >
      {content}
    </View>
  );
}
