import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { sideHeader } from '../lib/side';
import { pressTint, useTheme } from '../theme';
import { TeamStripe } from './matchup';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for one side of a game with your players: a plate band written from that side
// ("W ▌PIT 7–2 @ COL") over their rows, so a glance says whether your team won, and the players'
// numbers stay the largest thing on the screen. A game with your players on both sides gets two.
// `tagSlot`: another card that day has a tag, so an untagged one keeps its width and the stripes line up.
export function GameCard({
  game,
  side,
  rows,
  tagSlot = false,
}: {
  game: DayGameResponse;
  side: 'away' | 'home';
  rows: PlayerRow[];
  tagSlot?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const header = sideHeader(game, side);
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
          accessibilityLabel={`${header.label}, open game`}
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
          <View
            style={{
              flexShrink: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space.sm,
            }}
          >
            {header.mark ? (
              <ResultTag mark={header.mark} onPlate />
            ) : tagSlot ? (
              <View style={{ width: t.layout.tag * Math.max(1, fontScale) }} />
            ) : null}
            <TeamStripe league={game.league} abbrev={header.team} />
            <Text style={{ flexShrink: 1, color: t.colors.onPlate, ...t.type.heading }}>
              <Text style={t.type.headingBold}>{header.team}</Text>
              {` ${header.line}`}
            </Text>
          </View>
          {/* Status over league, as on the game page's plate, so the longest side line ("GS 137–131 OT @ DAL")
              keeps them on its line at 320 dp. */}
          <View style={{ alignItems: 'flex-end' }}>
            {/* A tagged final's "Final" only repeats the tag, so it steps back like Other games' status. */}
            <Text
              style={
                header.mark
                  ? { color: t.colors.onPlateMuted, ...t.type.body }
                  : { color: t.colors.onPlate, ...t.type.bodyStrong }
              }
            >
              {header.status}
            </Text>
            <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{game.league}</Text>
          </View>
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: t.space.lg }}>
        {rows.map((row, i) => (
          <GameRowLine key={row.player.id} row={row} game={game} divider={i > 0} />
        ))}
      </View>
    </View>
  );
}
