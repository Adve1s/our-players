import Ionicons from '@expo/vector-icons/Ionicons';
import type { GameSummary } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { laidOut } from '../lib/laid-out';
import { teamGame } from '../lib/team-page';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { Measure } from './measure';
import { ResultTag } from './result-tag';

// The longest word of a full name at type.bodyStrong ("Timberwolves"), with room to spare: what the opponent needs
// beside the result. shortcut: measured by hand; measure again when a team with a longer name joins.
const NAME = 104;
// The widest score a league plays to, for one width of score column.
const WIDEST: Record<GameSummary['league'], string> = { NHL: '00–00', NBA: '000–000' };

// A team's games: the opponent over the day and its record going in; at the right the result in columns, so the Ws
// and Ls stand under each other and so do the scores, with an overtime under its score. Each row is one button to
// its game.
export function TeamGames({ games, abbrev }: { games: GameSummary[]; abbrev: string }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [scoreWidth, setScoreWidth] = useState(0);
  const now = new Date();
  const league = games[0]?.league;
  const scoreStyle = {
    color: t.colors.text,
    fontVariant: ['tabular-nums' as const],
    ...t.type.body,
  };
  return (
    <View>
      {games.map((g) => {
        const { day, where, record, mark, status, note, label } = teamGame(g, abbrev, now);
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
              <View
                style={{ flexGrow: 1, flexShrink: 1, flexBasis: NAME * Math.max(1, fontScale) }}
              >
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
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: t.space.sm,
                  marginLeft: 'auto',
                }}
              >
                {mark ? <ResultTag mark={mark} small /> : null}
                <View style={{ alignItems: 'flex-end', minWidth: scoreWidth }}>
                  <Text style={scoreStyle}>{status}</Text>
                  {note ? (
                    <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{note}</Text>
                  ) : null}
                </View>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
          </Pressable>
        );
      })}
      {league ? (
        <Measure>
          <Text onLayout={laidOut((l) => setScoreWidth(l.width))} style={scoreStyle}>
            {WIDEST[league]}
          </Text>
        </Measure>
      ) : null}
    </View>
  );
}
