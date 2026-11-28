import type { DayGameResponse, PlayerRow, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { lineRows } from '../lib/dot-line';
import { laidOut } from '../lib/laid-out';
import { gridTile } from '../lib/score-grid';
import { cardPreviews, type Preview } from '../lib/season-preview';
import { sideHeader, sideTile } from '../lib/side';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { TeamLine, TeamScore } from './matchup';
import { Measure } from './measure';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for one side of a game with your players: a plate band holding the game as Other games'
// tile (away over home, the winner bold, the loser muted, scores right-aligned) with your side's W/L tag
// after its score, over their rows; the same face as the grid, so a glance says whether your team won,
// and the players' numbers stay the largest thing on the screen. A game with your players on both sides
// gets two.
// `seasons`: upcoming rows' season previews by player, worded for this card (cardPreviews).
export function GameCard({
  game,
  side,
  rows,
  seasons,
}: {
  game: DayGameResponse;
  side: 'away' | 'home';
  rows: PlayerRow[];
  seasons?: Partial<Record<PublicId, Preview>>;
}) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale);
  const header = sideHeader(game, side);
  const tile = sideTile(game, side);
  const previews = cardPreviews(
    game.gameDate,
    rows.map((r) => seasons?.[r.player.id] ?? null),
  );
  // What the tile and the status stack need, measured unwrapped, and the header's width: when they
  // don't share a row, the status goes under the tile as one line.
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const fill = lineRows(
    [w.lead, w.status],
    t.space.md,
    w.row === undefined ? null : w.row - 2 * t.space.lg,
  );
  const inline = fill === null || fill[1] === 0;
  const tagged = tile.tags.away !== null || tile.tags.home !== null;
  // The grid's left-column tile, so the band's abbreviations and scores share its edges; where the grid
  // has one full-width column, the tag after the score keeps its room.
  const content = Math.min(width, t.layout.maxWidth) - 2 * t.layout.gutter - 2 * t.space.lg;
  const tileWidth = Math.min(
    gridTile(width, scale).tile,
    content - (tagged ? t.space.sm + t.layout.tag * scale : 0),
  );
  const teams = [
    [game.away, game.home],
    [game.home, game.away],
  ] as const;
  const band = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
      <View
        style={{
          // At least the grid's tile: a wider pair at a large font pushes the score out rather than onto the names.
          minWidth: tile.scored ? tileWidth : undefined,
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.xs,
        }}
      >
        <View style={{ flexGrow: 1, gap: t.space.xs / 2 }}>
          {teams.map(([team, other]) => (
            <TeamLine key={team.abbrev} onPlate league={game.league} team={team} other={other} />
          ))}
        </View>
        {tile.extra ? (
          <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{tile.extra}</Text>
        ) : null}
        {tile.scored ? (
          <View style={{ alignItems: 'flex-end', gap: t.space.xs / 2 }}>
            {teams.map(([team, other]) => (
              <TeamScore key={team.abbrev} onPlate team={team} other={other} />
            ))}
          </View>
        ) : null}
      </View>
      {/* Each tag centred on its own row, so it sits after your team's score. */}
      {tagged ? (
        <View style={{ alignSelf: 'stretch', gap: t.space.xs / 2 }}>
          {(['away', 'home'] as const).map((s) => {
            const mark = tile.tags[s];
            return (
              <View key={s} style={{ flex: 1, justifyContent: 'center' }}>
                {mark ? <ResultTag mark={mark} onPlate /> : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
  // Status over league, as on the game page's plate.
  const status = (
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
  );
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
          onLayout={on('row')}
          style={(state) => ({
            justifyContent: 'center',
            gap: t.space.xs / 2,
            minHeight: t.layout.target,
            paddingHorizontal: t.space.lg,
            paddingVertical: t.space.sm,
            backgroundColor: pressTint(t, state),
          })}
        >
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              columnGap: t.space.md,
            }}
          >
            {band}
            {inline ? status : null}
            <Measure>
              <View onLayout={on('lead')}>{band}</View>
              <View onLayout={on('status')}>{status}</View>
            </Measure>
          </View>
          {inline ? null : (
            // Under the tile at its abbreviations' edge, as Other games puts a status that can't fit.
            <View style={{ paddingLeft: t.layout.stripe + 2 * t.space.xs }}>
              <DotLine
                text={`${header.status} · ${game.league}`}
                lead={header.mark ? undefined : { color: t.colors.onPlate, ...t.type.bodyStrong }}
                style={{ color: t.colors.onPlateMuted, ...t.type.meta }}
              />
            </View>
          )}
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: t.space.lg }}>
        {rows.map((row, i) => (
          <GameRowLine
            key={row.player.id}
            row={row}
            game={game}
            divider={i > 0}
            season={previews[i]}
          />
        ))}
      </View>
    </View>
  );
}
