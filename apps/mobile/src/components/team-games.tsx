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
// beside the result, so it wraps between words. shortcut: measured by hand; measure again when a team with a longer
// name joins.
const NAME = 104;
// The widest score a league plays to, for one width of score column.
const WIDEST: Record<GameSummary['league'], string> = { NHL: '00–00', NBA: '000–000' };

// A team's games: the opponent over the day and its record going in; at the right the result in columns,
// so the Ws and Ls stand under each other and so do the scores. An overtime stands before its W or L, where the empty
// column of the other rows reads as the space after the name. Each row is one button to its game.
export function TeamGames({ games, abbrev }: { games: GameSummary[]; abbrev: string }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [scoreWidth, setScoreWidth] = useState(0);
  const [noteWidth, setNoteWidth] = useState(0);
  const [lines, setLines] = useState<Record<string, number>>({});
  const now = new Date();
  const league = games[0]?.league;
  const rows = games.map((g) => {
    const { day, record, ...row } = teamGame(g, abbrev, now);
    return { ...row, id: g.id, line: record === null ? day : `${day} · ${record}` };
  });
  // Kept in every row of a list with an overtime, so all its results need the same room.
  const noted = rows.some((row) => row.mark && row.note);
  const lineWidth = Math.max(
    NAME * Math.max(1, fontScale),
    ...rows.map((row) => lines[row.id] ?? 0),
  );
  const scoreStyle = {
    color: t.colors.text,
    fontVariant: ['tabular-nums' as const],
    ...t.type.body,
  };
  const lineStyle = {
    color: t.colors.textMuted,
    fontVariant: ['tabular-nums' as const],
    ...t.type.meta,
  };
  return (
    <View>
      {rows.map(({ id, where, line, mark, status, note, label }) => {
        return (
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
              // The tint reaches a little past the text; the content keeps its place.
              marginHorizontal: -t.space.sm,
              paddingHorizontal: t.space.sm,
              borderRadius: t.radius.control,
              backgroundColor: pressTint(t, state),
            })}
          >
            {/* Where the list's widest line has no room beside the result (a large font), every result goes under. */}
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: t.space.sm,
              }}
            >
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: lineWidth }}>
                <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{where}</Text>
                <DotLine text={line} style={lineStyle} />
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space.sm,
                  marginLeft: 'auto',
                }}
              >
                {note || (noted && mark) ? (
                  <View style={{ alignItems: 'flex-end', minWidth: noteWidth }}>
                    <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{note}</Text>
                  </View>
                ) : null}
                {mark ? <ResultTag mark={mark} small /> : null}
                <View style={{ alignItems: 'flex-end', minWidth: scoreWidth }}>
                  <Text style={scoreStyle}>{status}</Text>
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
          <Text onLayout={laidOut((l) => setNoteWidth(l.width))} style={t.type.meta}>
            SO
          </Text>
          {rows.map(({ id, line }) => (
            <View
              key={id}
              onLayout={laidOut(({ width: v }) =>
                setLines((p) => (p[id] === v ? p : { ...p, [id]: v })),
              )}
            >
              <DotLine text={line} style={lineStyle} />
            </View>
          ))}
        </Measure>
      ) : null}
    </View>
  );
}
