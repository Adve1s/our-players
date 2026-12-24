import type { DayGameResponse, PlayerRow, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { lineRows } from '../lib/dot-line';
import { laidOut } from '../lib/laid-out';
import { sideResult } from '../lib/player-page';
import { cardPreviews, type Preview } from '../lib/season-preview';
import { gameHeader, matchupBreaks, sideHeader } from '../lib/side';
import { recordsLine } from '../lib/standings';
import { teamName } from '../lib/team-names';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { TeamStripe } from './matchup';
import { Measure } from './measure';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for a game with your players: with them on one side, a plate band written from that side
// ("W ▌PIT 7–2 @ COL") over their rows, so a glance says whether your team won, and the players'
// numbers stay the largest thing on the screen. With them on both sides, one box still (two read as two
// games): the band writes the game once, away first, and each side's rows sit under a small label with
// its own result ("W ▌Blue Jackets"). Under the matchup, both teams' records from before the game; a side
// whose record isn't known is left out.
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
  // What the matchup and the status stack need, measured unwrapped, and the header's width: when they
  // don't share a row, the status goes under the matchup as one line. The records don't count: on a
  // narrow card they wrap beside the status, a team a line.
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
  ) : tagSlot && one ? (
    <View style={{ width: t.layout.tag * Math.max(1, fontScale) }} />
  ) : null;
  const records = recordsLine(game, one?.side);
  const matchup = (
    <Text style={{ flexShrink: 1, color: t.colors.onPlate, ...t.type.heading }}>
      {/* Bold is "your team": a two-sided card's away team isn't more yours than the home team. */}
      <Text style={one ? t.type.headingBold : undefined}>{header.team}</Text>
      {`\u00A0${matchupBreaks(header.line)}`}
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
            alignItems: 'center',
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
            {one ? <TeamStripe league={game.league} abbrev={header.team} /> : null}
            {/* The records, and the status when it has no room beside the matchup, stand at the matchup's
                own left edge. */}
            <View style={{ flexShrink: 1 }}>
              {matchup}
              {inline ? null : header.mark ? (
                <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{game.league}</Text>
              ) : (
                <DotLine
                  text={`${header.status} · ${game.league}`}
                  lead={{ color: t.colors.onPlate, ...t.type.bodyStrong }}
                  style={{ color: t.colors.onPlateMuted, ...t.type.meta }}
                />
              )}
              {records ? (
                <DotLine
                  text={records}
                  style={{
                    color: t.colors.onPlateMuted,
                    fontVariant: ['tabular-nums'],
                    ...t.type.meta,
                  }}
                />
              ) : null}
            </View>
          </View>
          {inline ? status : null}
          <Measure>
            <View onLayout={on('lead')} style={lead}>
              {tag}
              {one ? <TeamStripe league={game.league} abbrev={header.team} /> : null}
              {matchup}
            </View>
            <View onLayout={on('status')}>{status}</View>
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
