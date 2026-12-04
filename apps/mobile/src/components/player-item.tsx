import Ionicons from '@expo/vector-icons/Ionicons';
import type { PlayerSummary } from '@our-players/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { playerMeta } from '../lib/players';
import { useRowPress, useTheme } from '../theme';
import { FlagChip } from './flag-chip';

type Action = { text: string; label: string; strong: boolean; onPress: () => void };

// Name, then flag chip and "FLA, Defense"; `tag` ("Hidden") sits muted beside the name. A two-line row:
// `layout.rowTwoLine` tall, so the name and its meta keep air above and below, as a country row does.
// `children` are icon buttons beside the name (the star); `action` is a text button at the row's end
// (Remove, Undo) that tints the whole row as the name does. `chevron` ends a row with nothing else to
// do but open the player with a muted ›, as the log's rows that open a game. `lastTeam` (Search) is the
// side of his last game, which the meta shows when he has no current team.
export function PlayerItem({
  player,
  dimmed = false,
  divider = true,
  tag,
  action,
  chevron = false,
  lastTeam = null,
  children,
}: {
  player: PlayerSummary;
  dimmed?: boolean;
  divider?: boolean;
  tag?: string;
  action?: Action;
  chevron?: boolean;
  lastTeam?: string | null;
  children?: ReactNode;
}) {
  const t = useTheme();
  const press = useRowPress(t);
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
          // The label replaces the row's text, so it speaks the meta and the tag too (why Search's star is
          // disabled for a hidden player).
          accessibilityLabel={`Open ${player.firstName} ${player.lastName}, ${playerMeta(player, lastTeam)}${tag ? `, ${tag.toLowerCase()}` : ''}`}
          onPress={() => router.push(`/player/${player.id}`)}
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
                {playerMeta(player, lastTeam)}
              </Text>
            </View>
          </View>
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
