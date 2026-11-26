import type { DayGameResponse } from '@our-players/shared';
import { Text, View } from 'react-native';
import { teamField } from '../lib/team-field';
import { useTheme } from '../theme';
import { DotLine } from './dot-line';

type TeamScore = DayGameResponse['away'];

// The game page's hero: each side on its team's field, the abbreviation over a display score, a
// page-coloured seam between the two and each team's stripe on its outer edge; status, league and
// day in one line under it. Today's boxes use the slim neutral strip in GameCard.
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
  // A team without a field (not in the token table) stays on the neutral plate.
  const neutral = {
    field: t.colors.plate,
    ink: t.colors.onPlate,
    muted: t.colors.onPlateMuted,
    edge: null,
  };
  // A tie or a game without scores leaves both bright.
  const lost = (own: number | null, other: number | null) =>
    own !== null && other !== null && own < other;
  const half = (team: TeamScore, other: TeamScore, end: boolean) => {
    const f = teamField(league, team.abbrev, t.dark ? 'dark' : 'light') ?? neutral;
    return (
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: end ? 'row-reverse' : 'row',
          backgroundColor: f.field,
        }}
      >
        {f.edge ? <View style={{ width: t.layout.stripe, backgroundColor: f.edge }} /> : null}
        <View
          style={{
            flex: 1,
            minWidth: 0,
            paddingHorizontal: t.space.md,
            paddingVertical: t.space.lg,
            justifyContent: 'center',
            alignItems: end ? 'flex-end' : 'flex-start',
          }}
        >
          {/* Before the game there is no score, so the abbreviation alone fills the half. */}
          <Text
            style={{ color: f.ink, ...(team.score === null ? t.type.title : t.type.headingBold) }}
          >
            {team.abbrev}
          </Text>
          {team.score === null ? null : (
            // One line always: on Android a large font shrinks the score to its half, never wraps it.
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={t.layout.scoreMaxScale}
              style={{
                color: lost(team.score, other.score) ? f.muted : f.ink,
                fontVariant: ['tabular-nums'],
                ...t.type.scoreDisplay,
              }}
            >
              {team.score}
            </Text>
          )}
        </View>
      </View>
    );
  };
  return (
    <View style={{ gap: t.space.sm }}>
      <View
        style={{
          flexDirection: 'row',
          gap: t.layout.seam,
          borderRadius: t.radius.sheet,
          overflow: 'hidden',
        }}
      >
        {half(away, home, false)}
        {half(home, away, true)}
      </View>
      <DotLine
        center
        text={[status, league, when].filter(Boolean).join(' · ')}
        style={{ color: t.colors.textMuted, ...t.type.body }}
      />
    </View>
  );
}
