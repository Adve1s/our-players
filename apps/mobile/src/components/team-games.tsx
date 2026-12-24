import Ionicons from '@expo/vector-icons/Ionicons';
import type { GameSummary, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { teamGame } from '../lib/team-page';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { ResultTag } from './result-tag';

// A team's games: the opponent over the day and its record going in, the start or the result at the right.
// Each row is one button to its game.
export function TeamGames({ games, teamId }: { games: GameSummary[]; teamId: PublicId }) {
  const t = useTheme();
  const now = new Date();
  return (
    <View>
      {games.map((g) => {
        const { day, where, record, mark, status, label } = teamGame(g, teamId, now);
        return (
          <Pressable
            key={g.id}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => router.push(`/game/${g.id}`)}
            style={(state) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space.sm,
              minHeight: t.layout.target,
              paddingVertical: t.space.xs,
              // The tint reaches a little past the text; the content keeps its place.
              marginHorizontal: -t.space.sm,
              paddingHorizontal: t.space.sm,
              borderRadius: t.radius.control,
              backgroundColor: pressTint(t, state),
            })}
          >
            {/* Too wide to share the line (a large font), the result goes under the opponent, never through it. */}
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: t.space.sm,
              }}
            >
              <View style={{ flexGrow: 1, flexShrink: 1 }}>
                <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{where}</Text>
                <DotLine
                  text={record === null ? day : `${day} · ${record}`}
                  style={{
                    color: t.colors.textMuted,
                    fontVariant: ['tabular-nums'],
                    ...t.type.meta,
                  }}
                />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
                {mark ? <ResultTag mark={mark} small /> : null}
                <Text
                  style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type.body }}
                >
                  {status}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
          </Pressable>
        );
      })}
    </View>
  );
}
