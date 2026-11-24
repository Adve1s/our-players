import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { scoreText, statusLabel } from '../lib/format';
import { pressTint, useTheme } from '../theme';
import { Matchup } from './matchup';
import { GameRowLine } from './player-line';

// Today's box for a game with your players: a slim plate strip over their rows, so the players'
// numbers, not the score, are the largest thing on the screen.
export function GameCard({ game }: { game: DayGameResponse }) {
  const t = useTheme();
  const status = statusLabel(game);
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        overflow: 'hidden',
      }}
    >
      {/* The plate color sits under the button, so its press tint darkens the plate, not replaces it. */}
      <View
        style={{
          backgroundColor: t.colors.plate,
          // In light the plate is a pale tint, so a hairline marks where the body starts.
          borderBottomWidth: t.layout.hairline,
          borderBottomColor: t.colors.border,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${game.league}, ${scoreText(game)}, ${status}, open game`}
          onPress={() => router.push(`/game/${game.id}`)}
          style={(state) => ({
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            columnGap: t.space.md,
            minHeight: t.layout.target,
            paddingHorizontal: t.space.lg,
            paddingVertical: t.space.sm,
            backgroundColor: pressTint(t, state),
          })}
        >
          <Matchup league={game.league} away={game.away} home={game.home} onPlate />
          <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>
            {status}
            <Text
              style={{ color: t.colors.onPlateMuted, ...t.type.meta }}
            >{`  ${game.league}`}</Text>
          </Text>
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: t.space.lg }}>
        {game.rows.map((row, i) => (
          <GameRowLine key={row.player.id} row={row} game={game} divider={i > 0} />
        ))}
      </View>
    </View>
  );
}
