import type { DayGameResponse, PlayerRow, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { plateFits } from '../lib/game-page';
import { laidOut } from '../lib/laid-out';
import { sideResult } from '../lib/player-page';
import { cardPreviews, type Preview } from '../lib/season-preview';
import { cardBand, gameHeader, sideHeader } from '../lib/side';
import { recordText } from '../lib/standings';
import { teamName } from '../lib/team-names';
import { pressTint, useTheme } from '../theme';
import { TeamStripe } from './matchup';
import { Measure } from './measure';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for a game with your players: a band in three lanes over their rows, a team at each end (its code
// over its record from before the game) and the score alone in the middle, always at the same place, over its
// status and league. With your players on one side that side stands left with its W or L; with them on both, one
// box still (two read as two games), away left, and each side's rows sit under a small label with its own result
// ("W ▌Columbus Blue Jackets").
// `tagSlot`: another card that day has a tag, so an untagged one keeps its width and the stripes line up.
// `seasons`: upcoming rows' season previews by player, worded for this card (cardPreviews).
// `now`: the day is under a "Tonight" eyebrow, so a start within a day of it shows without its weekday.
export function GameCard({
  game,
  sides,
  tagSlot = false,
  seasons,
  now,
}: {
  game: DayGameResponse;
  sides: { side: 'away' | 'home'; rows: PlayerRow[] }[];
  tagSlot?: boolean;
  seasons?: Partial<Record<PublicId, Preview>>;
  now?: number;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const one = sides.length === 1 ? sides[0] : undefined;
  const header = one
    ? sideHeader(game, one.side, undefined, undefined, now)
    : gameHeader(game, undefined, undefined, now);
  const rows = sides.flatMap((s) => s.rows);
  const previews = cardPreviews(
    game.gameDate,
    rows.map((r) => seasons?.[r.player.id] ?? null),
  );
  // The band's width and what each lane needs, measured unwrapped: when three lanes don't fit (a large font), the
  // middle one, with the W or L, goes under the teams, still centred.
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const lanes = plateFits(
    w.row === undefined ? null : w.row - 2 * t.space.lg,
    w.middle ?? 0,
    [w.left ?? 0, w.right ?? 0],
    t.space.sm,
  );
  const tag = header.mark ? (
    <ResultTag mark={header.mark} onPlate />
  ) : tagSlot && one ? (
    <View style={{ width: t.layout.tag * Math.max(1, fontScale) }} />
  ) : null;
  const left = one?.side ?? 'away';
  const band = cardBand(game, left, header);
  const muted = { color: t.colors.onPlateMuted, ...t.type.meta };
  const strong = { color: t.colors.onPlate, fontVariant: ['tabular-nums' as const] };
  // Bold is "your team": a two-sided card's away team isn't more yours than the home one.
  // `gap`: tighter once the middle has moved. The measured copies keep the three-lane gap, so the fit can't flip.
  const team = (end: boolean, gap: number = t.space.sm) => {
    const { abbrev, standing } = game[end ? (left === 'away' ? 'home' : 'away') : left];
    return (
      <View style={{ flexDirection: end ? 'row-reverse' : 'row', gap }}>
        <TeamStripe league={game.league} abbrev={abbrev} />
        <View style={{ alignItems: end ? 'flex-end' : 'flex-start' }}>
          <Text
            style={{
              color: t.colors.onPlate,
              ...(one && !end ? t.type.headingBold : t.type.heading),
            }}
          >
            {abbrev}
          </Text>
          {standing ? (
            <Text style={{ fontVariant: ['tabular-nums'], ...muted }}>{recordText(standing)}</Text>
          ) : null}
        </View>
      </View>
    );
  };
  const gap = lanes ? t.space.sm : t.space.xs;
  const leftLane = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
      {tag}
      {team(false)}
    </View>
  );
  // Without a score, its status takes the score's place.
  const middle = (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ ...strong, ...t.type.headingBold }}>{band.score ?? band.status}</Text>
      <View style={{ flexDirection: 'row', gap: t.space.xs }}>
        {band.score ? (
          <>
            <Text style={muted}>{band.status}</Text>
            <Text style={muted}>·</Text>
          </>
        ) : null}
        <Text style={muted}>{game.league}</Text>
      </View>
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
            gap: t.space.xs,
            minHeight: t.layout.target,
            paddingHorizontal: t.space.lg,
            paddingVertical: t.space.sm,
            backgroundColor: pressTint(t, state),
          })}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap,
            }}
          >
            {/* The ends share what the middle leaves, so the score stands in the card's middle. */}
            <View style={{ flex: 1, alignItems: 'flex-start' }}>
              {lanes ? leftLane : team(false, gap)}
            </View>
            {lanes ? middle : null}
            <View style={{ flex: 1, alignItems: 'flex-end' }}>{team(true, gap)}</View>
          </View>
          {lanes ? null : (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: t.space.sm,
              }}
            >
              {header.mark ? tag : null}
              {middle}
            </View>
          )}
          <Measure>
            <View onLayout={on('left')}>{leftLane}</View>
            <View onLayout={on('middle')}>{middle}</View>
            <View onLayout={on('right')}>{team(true)}</View>
          </Measure>
        </Pressable>
      </View>
      <View style={{ paddingHorizontal: t.space.lg }}>
        {sides.map(({ side, rows: sideRows }, g) => {
          const before = sides.slice(0, g).reduce((n, s) => n + s.rows.length, 0);
          return (
            <View key={side}>
              {/* Edge to edge, as under the band, so it reads as the next team, not the next player
                  (their lines are inset). */}
              {g > 0 ? (
                <View
                  style={{
                    marginTop: t.space.lg,
                    marginHorizontal: -t.space.lg,
                    height: t.layout.hairline,
                    backgroundColor: t.colors.border,
                  }}
                />
              ) : null}
              {one ? null : <SideLabel game={game} side={side} />}
              {sideRows.map((row, i) => (
                <GameRowLine
                  key={row.player.id}
                  row={row}
                  game={game}
                  divider={i > 0}
                  season={previews[before + i]}
                />
              ))}
            </View>
          );
        })}
      </View>
    </View>
  );
}

// A side's label in a two-sided card: its result, stripe and team in words, small and muted, so the
// players' names and numbers under it still lead.
function SideLabel({ game, side }: { game: DayGameResponse; side: 'away' | 'home' }) {
  const t = useTheme();
  const abbrev = game[side].abbrev;
  const team = teamName(game.league, abbrev);
  const { mark } = sideResult({ game, side });
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={[mark === 'W' ? 'Win' : mark === 'L' ? 'Loss' : null, team]
        .filter(Boolean)
        .join(', ')}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.sm,
        paddingTop: t.space.md,
      }}
    >
      {mark ? <ResultTag mark={mark} /> : null}
      <TeamStripe league={game.league} abbrev={abbrev} />
      <Text style={{ flexShrink: 1, color: t.colors.textMuted, ...t.type.body }}>{team}</Text>
    </View>
  );
}
