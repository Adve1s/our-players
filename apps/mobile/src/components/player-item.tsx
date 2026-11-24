import type { PlayerSummary } from '@our-players/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { playerMeta } from '../lib/players';
import { pressTint, useTheme } from '../theme';
import { FlagChip } from './flag-chip';

// Name, then flag chip and "FLA, Defense"; `tag` ("Hidden") sits muted beside the name.
export function PlayerItem({
  player,
  dimmed = false,
  divider = true,
  tag,
  children,
}: {
  player: PlayerSummary;
  dimmed?: boolean;
  divider?: boolean;
  tag?: string;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        paddingVertical: t.space.sm,
        minHeight: t.layout.target,
        borderTopWidth: divider ? t.layout.hairline : 0,
        borderTopColor: t.colors.border,
      }}
    >
      {/* The name opens the player; the buttons beside it keep their own targets. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${player.firstName} ${player.lastName}`}
        onPress={() => router.push(`/player/${player.id}`)}
        style={(state) => ({
          flex: 1,
          opacity: dimmed ? t.opacity.dimmed : 1,
          minHeight: t.layout.target,
          justifyContent: 'center',
          marginVertical: -t.space.sm,
          // The tint reaches a little past the name.
          marginLeft: -t.space.sm,
          paddingLeft: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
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
          <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{playerMeta(player)}</Text>
        </View>
      </Pressable>
      {/* The buttons' 48 px touch targets reach into the row's padding, so a row is as tall as a CountryItem. */}
      <View style={{ flexDirection: 'row', marginVertical: -t.space.sm }}>{children}</View>
    </View>
  );
}
