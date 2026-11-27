import Ionicons from '@expo/vector-icons/Ionicons';
import type { PlayerSummary } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { playerMeta } from '../lib/players';
import type { LastGame } from '../lib/search-line';
import { useRowPress, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { FlagChip } from './flag-chip';
import { ResultTag } from './result-tag';
import { usePulse } from './skeleton';

type Action = { text: string; label: string; strong: boolean; onPress: () => void };

// The last game at the row's end, right-aligned so every row's number shares one edge: his side's result
// tag and the headline value, "SV · Jan 17" under it. A season figure isn't a game, so it gets no big
// number: one muted line on the captions' edge. Its words are in the row's label.
function LastColumn({
  last,
  onWidth,
}: {
  last: Exclude<LastGame, null>;
  onWidth: (w: number) => void;
}) {
  const t = useTheme();
  const pulse = usePulse();
  const bar = (width: number) => (
    <View
      style={{
        height: t.space.md,
        width,
        backgroundColor: t.colors.border,
        borderRadius: t.radius.full,
      }}
    />
  );
  return (
    <View
      aria-hidden
      onLayout={(e) => onWidth(e.nativeEvent.layout.width)}
      style={{ alignItems: 'flex-end' }}
    >
      {last === 'loading' ? (
        <Animated.View style={{ alignItems: 'flex-end', gap: t.space.sm, opacity: pulse }}>
          {bar(t.layout.statColumn)}
          {bar(t.layout.statTile)}
        </Animated.View>
      ) : last.kind === 'season' ? (
        <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
          {`${last.value} ${last.caption}`}
        </Text>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
            {last.mark ? <ResultTag mark={last.mark} quiet={last.muted} /> : null}
            <Text
              style={{ color: last.muted ? t.colors.textMuted : t.colors.text, ...t.type.stat }}
            >
              {last.value}
            </Text>
          </View>
          <DotLine text={last.caption} style={{ color: t.colors.textMuted, ...t.type.label }} />
        </>
      )}
    </View>
  );
}

// Name, then flag chip and "FLA, Defense"; `tag` ("Hidden") sits muted beside the name. A two-line row:
// `layout.rowTwoLine` tall, so the name and its meta keep air above and below, as a country row does.
// `children` are icon buttons beside the name (the star); `action` is a text button at the row's end
// (Remove, Undo) that tints the whole row as the name does. `chevron` ends a row with nothing else to
// do but open the player with a muted ›, as the log's rows that open a game. `last` (Search) adds his
// last game: a column at the row's end, or one muted line under the meta while the name would have less
// than a box score's name column beside it (a narrow phone, a large font); undefined leaves it out.
export function PlayerItem({
  player,
  dimmed = false,
  divider = true,
  tag,
  action,
  chevron = false,
  last,
  children,
}: {
  player: PlayerSummary;
  dimmed?: boolean;
  divider?: boolean;
  tag?: string;
  action?: Action;
  chevron?: boolean;
  last?: LastGame;
  children?: ReactNode;
}) {
  const t = useTheme();
  const press = useRowPress(t);
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  // Kept while the column is folded under the meta, so the choice doesn't flip back and forth.
  const [column, setColumn] = useState<number | null>(null);
  const line = last && last !== 'loading' ? last : null;
  // The press target's padding, the gap before the column and a chevron's slot come off the name's room.
  const room =
    width === null || column === null
      ? null
      : width - column - 2 * t.space.sm - (chevron ? t.icon.inline + t.space.sm : 0);
  const inline = room === null || room >= t.layout.statLead * Math.max(1, fontScale);
  return (
    <>
      {divider ? (
        <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.md,
          minHeight: t.layout.rowTwoLine,
          // The whole row tints while its name or action is pressed or hovered, a little past the
          // text, as every other row does; icon buttons beside the name keep their own targets.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: press.tint('row') ?? press.tint('action'),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${player.firstName} ${player.lastName}${line ? `, ${line.label}` : ''}`}
          onPress={() => router.push(`/player/${player.id}`)}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          {...press.handlers('row')}
          style={{
            flex: 1,
            alignSelf: 'stretch',
            // Over the row's padding to the tint's edge (and its far edge when nothing follows), so the
            // web focus ring draws the tint's shape instead of hugging the name.
            marginLeft: -t.space.sm,
            paddingLeft: t.space.sm,
            ...(children || action ? null : { marginRight: -t.space.sm, paddingRight: t.space.sm }),
            borderRadius: t.radius.control,
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.space.sm,
            opacity: dimmed ? t.opacity.dimmed : 1,
            paddingVertical: t.space.sm,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
              {`${player.firstName} ${player.lastName}`}
              {tag ? (
                <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{`  ${tag}`}</Text>
              ) : null}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: t.space.sm,
              }}
            >
              {player.nationality ? <FlagChip code={player.nationality} /> : null}
              <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
                {playerMeta(player, line?.team ?? null)}
              </Text>
            </View>
            {line && !inline ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: t.space.sm }}>
                {line.mark ? <ResultTag mark={line.mark} small quiet={line.muted} /> : null}
                <View style={{ flexShrink: 1 }}>
                  <DotLine
                    text={
                      line.kind === 'dnp'
                        ? `DNP · ${line.caption}`
                        : `${line.value} ${line.caption}`
                    }
                    style={{ color: t.colors.textMuted, ...t.type.meta }}
                  />
                </View>
              </View>
            ) : null}
          </View>
          {last && inline ? <LastColumn last={last} onWidth={setColumn} /> : null}
          {chevron ? (
            <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
          ) : null}
        </Pressable>
        {children ? <View style={{ flexDirection: 'row' }}>{children}</View> : null}
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.label}
            onPress={action.onPress}
            {...press.handlers('action')}
            style={{
              minWidth: t.layout.target,
              minHeight: t.layout.target,
              // Right-aligned on the content edge, so Remove ↔ Undo keeps the label in place.
              alignItems: 'flex-end',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                color: action.strong ? t.colors.text : t.colors.textMuted,
                ...t.type.bodyStrong,
              }}
            >
              {action.text}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </>
  );
}
