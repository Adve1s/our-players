import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { rowLabel, rowNote, scoreText, statusLabel } from '../lib/format';
import { columns, values } from '../lib/stat-table';
import { useTheme } from '../theme';
import { Matchup } from './matchup';
import { PlayerLine } from './player-line';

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
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${game.league}, ${scoreText(game)}, ${status}, open game`}
        onPress={() => router.push(`/game/${game.id}`)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: t.space.md,
          minHeight: t.layout.target,
          paddingHorizontal: t.space.lg,
          paddingVertical: t.space.sm,
          backgroundColor: t.colors.plate,
          opacity: pressed ? t.opacity.pressed : 1,
        })}
      >
        <Matchup league={game.league} away={game.away} home={game.home} onPlate />
        <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>
          {status}
          <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{`  ${game.league}`}</Text>
        </Text>
      </Pressable>
      <View style={{ paddingHorizontal: t.space.lg }}>
        {game.rows.map((row, i) => (
          <PlayerLine
            key={row.player.id}
            title={`${row.player.firstName} ${row.player.lastName}`}
            columns={row.type === 'line' ? columns(row.line.kind, 'today') : null}
            values={row.type === 'line' ? values(row.line, 'today') : null}
            note={rowNote(row, game.status)}
            label={rowLabel(row, game.status, game[row.side].abbrev)}
            onPress={() => router.push(`/player/${row.player.id}`)}
            divider={i > 0}
          />
        ))}
      </View>
    </View>
  );
}
