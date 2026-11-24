import type { PlayerSummary } from '@our-players/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { playerMeta } from '../lib/players';
import { useRowPress, useTheme } from '../theme';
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
          paddingVertical: t.space.sm,
          minHeight: t.layout.target,
          // The whole row tints while its name is pressed or hovered, a little past the text, as
          // every other row does; the buttons beside the name keep their own targets.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: press.tint('row'),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${player.firstName} ${player.lastName}`}
          onPress={() => router.push(`/player/${player.id}`)}
          {...press.handlers('row')}
          style={{
            flex: 1,
            opacity: dimmed ? t.opacity.dimmed : 1,
            minHeight: t.layout.target,
            justifyContent: 'center',
            marginVertical: -t.space.sm,
          }}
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
    </>
  );
}
