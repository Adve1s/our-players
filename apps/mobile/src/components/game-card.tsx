import type { DayGameResponse, PlayerRow, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { lineRows } from '../lib/dot-line';
import { laidOut } from '../lib/laid-out';
import { cardPreviews, type Preview } from '../lib/season-preview';
import { sideHeader } from '../lib/side';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { TeamStripe } from './matchup';
import { Measure } from './measure';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for one side of a game with your players: a plate band written from that side
// ("W ▌PIT 7–2 @ COL") over their rows, so a glance says whether your team won, and the players'
// numbers stay the largest thing on the screen. A game with your players on both sides gets two.
// `tagSlot`: another card that day has a tag, so an untagged one keeps its width and the stripes line up.
// `seasons`: upcoming rows' season previews by player, worded for this card (cardPreviews).
// `now`: the day is under a "Tonight" eyebrow, so a start within a day of it shows without its weekday.
export function GameCard({
  game,
  side,
  rows,
  tagSlot = false,
  seasons,
  now,
}: {
  game: DayGameResponse;
  side: 'away' | 'home';
  rows: PlayerRow[];
  tagSlot?: boolean;
  seasons?: Partial<Record<PublicId, Preview>>;
  now?: number;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const header = sideHeader(game, side, undefined, undefined, now);
  const previews = cardPreviews(
    game.gameDate,
    rows.map((r) => seasons?.[r.player.id] ?? null),
  );
  // What the matchup and the status stack need, measured unwrapped, and the header's width: when they
  // don't share a row, the status goes under the matchup as one line.
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const fill = lineRows(
    [w.lead, w.status],
    t.space.md,
    w.row === undefined ? null : w.row - 2 * t.space.lg,
  );
  const inline = fill === null || fill[1] === 0;
  const lead = {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
  } as const;
  const tag = header.mark ? (
    <ResultTag mark={header.mark} onPlate />
  ) : tagSlot ? (
    <View style={{ width: t.layout.tag * Math.max(1, fontScale) }} />
  ) : null;
  // "GS 137–131 OT" and "@ DAL" each stay whole, so a narrow card breaks the matchup only before "@".
  const line = header.line.replace(/ /g, '\u00A0').replace(/\u00A0(?=(@|vs)\u00A0)/, ' ');
  const matchup = (
    <Text style={{ flexShrink: 1, color: t.colors.onPlate, ...t.type.heading }}>
      <Text style={t.type.headingBold}>{header.team}</Text>
      {`\u00A0${line}`}
    </Text>
  );
  // Status over league, as on the game page's plate, so the longest side line ("GS 137–131 OT @ DAL")
  // keeps them on its line at 320 dp.
  const status = (
    <View style={{ alignItems: 'flex-end' }}>
      {/* A W/L tag only shows on a final, so a tagged card's "Final" would say it twice. */}
      {header.mark ? null : (
        <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>{header.status}</Text>
      )}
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
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            // A wrapping row packs its line to the top: this centres it in the band's minHeight.
            alignContent: 'center',
            justifyContent: 'space-between',
            columnGap: t.space.md,
            minHeight: t.layout.target,
            paddingHorizontal: t.space.lg,
            paddingVertical: t.space.sm,
            backgroundColor: pressTint(t, state),
          })}
        >
          <View style={lead}>
            {tag}
            <TeamStripe league={game.league} abbrev={header.team} />
            {inline ? (
              matchup
            ) : (
              // The status under the matchup at its left edge, where a wrapped stack would sit alone.
              <View style={{ flexShrink: 1 }}>
                {matchup}
                {header.mark ? (
                  <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>
                    {game.league}
                  </Text>
                ) : (
                  <DotLine
                    text={`${header.status} · ${game.league}`}
                    lead={{ color: t.colors.onPlate, ...t.type.bodyStrong }}
                    style={{ color: t.colors.onPlateMuted, ...t.type.meta }}
                  />
                )}
              </View>
            )}
          </View>
          {inline ? status : null}
          <Measure>
            <View onLayout={on('lead')} style={lead}>
              {tag}
              <TeamStripe league={game.league} abbrev={header.team} />
              {matchup}
            </View>
            <View onLayout={on('status')}>{status}</View>
          </Measure>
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
