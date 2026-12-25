import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { type SeriesRow, scoresBeside } from '../lib/series';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';

// A series' games as a score sheet: a column a team, in the plate's order, so who won which reads straight down. The
// winner is strong and the loser muted, as everywhere. Each row opens its game.
export function SeriesGames({ rows, teams }: { rows: SeriesRow[]; teams: [string, string] }) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale);
  const column = { width: t.layout.abbrevSlot * scale, textAlign: 'right' } as const;
  const beside = scoresBeside(width, fontScale);
  const inset = { marginHorizontal: -t.space.sm, paddingHorizontal: t.space.sm };
  return (
    <View>
      {/* Over its columns; every row's label names the teams. */}
      <View
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: t.space.sm, ...inset }}
      >
        {teams.map((abbrev) => (
          <Text key={abbrev} style={{ color: t.colors.textMuted, ...column, ...t.type.label }}>
            {abbrev}
          </Text>
        ))}
        <View style={{ width: t.icon.inline }} />
      </View>
      {rows.map(({ id, title, line, scores, status, label }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push(`/game/${id}`)}
          style={(state) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.space.sm,
            minHeight: t.layout.target,
            paddingVertical: t.space.xs,
            borderRadius: t.radius.control,
            backgroundColor: pressTint(t, state),
            ...inset,
          })}
        >
          {/* Where a game's name has no room beside its score (a large font), the score goes under. */}
          <View
            style={{
              flex: 1,
              ...(beside
                ? { flexDirection: 'row', alignItems: 'center', gap: t.space.sm }
                : { flexDirection: 'column' }),
            }}
          >
            <View style={beside ? { flex: 1 } : undefined}>
              <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{title}</Text>
              <DotLine
                text={line}
                style={{
                  color: t.colors.textMuted,
                  fontVariant: ['tabular-nums'],
                  ...t.type.meta,
                }}
              />
            </View>
            <View
              style={{
                flexDirection: 'row',
                gap: t.space.sm,
                alignSelf: beside ? 'center' : 'flex-end',
              }}
            >
              {scores ? (
                scores.map((score, i) => {
                  const lost = score < (scores[1 - i] ?? 0);
                  return (
                    <Text
                      key={teams[i]}
                      style={{
                        color: lost ? t.colors.textMuted : t.colors.text,
                        fontVariant: ['tabular-nums'],
                        ...column,
                        ...(lost ? t.type.body : t.type.bodyStrong),
                      }}
                    >
                      {score}
                    </Text>
                  );
                })
              ) : (
                <Text
                  style={{
                    color: t.colors.text,
                    fontVariant: ['tabular-nums'],
                    ...t.type.body,
                  }}
                >
                  {status}
                </Text>
              )}
            </View>
          </View>
          <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}
