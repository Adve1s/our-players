import type { DayGameResponse, PlayerRow, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { lineRows } from '../lib/dot-line';
import { laidOut } from '../lib/laid-out';
import { sideResult } from '../lib/player-page';
import { cardPreviews, type Preview } from '../lib/season-preview';
import { cardBand, gameHeader, sideHeader } from '../lib/side';
import { recordText } from '../lib/standings';
import { teamName } from '../lib/team-names';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { TeamStripe } from './matchup';
import { Measure } from './measure';
import { GameRowLine } from './player-line';
import { ResultTag } from './result-tag';

// Today's box for a game with your players: with them on one side, a plate band written from that side
// ("W ▌PIT 7–2 @ COL", each team's record under its code) over their rows, so a glance says whether your team won, and the players'
// numbers stay the largest thing on the screen. With them on both sides, one box still (two read as two
// games): the band writes the game once, away first, and each side's rows sit under a small label with
// its own result ("W ▌Columbus Blue Jackets"). The records are from before the game; one that isn't known is
// left out.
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
  ) : tagSlot && one ? (
    <View style={{ width: t.layout.tag * Math.max(1, fontScale) }} />
  ) : null;
  const first = one?.side ?? 'away';
  const band = cardBand(game, first, header);
  const muted = { color: t.colors.onPlateMuted, ...t.type.meta };
  // A code over its record. Bold is "your team": a two-sided card's away team isn't more yours than the home one.
  const team = ({ abbrev, standing }: DayGameResponse['away'], yours: boolean, where?: string) => (
    <View>
      <Text style={{ color: t.colors.onPlate, ...(yours ? t.type.headingBold : t.type.heading) }}>
        {where ? <Text style={{ color: t.colors.onPlateMuted }}>{`${where}\u00A0`}</Text> : null}
        {abbrev}
      </Text>
      {standing ? (
        <Text style={{ fontVariant: ['tabular-nums'], ...muted }}>{recordText(standing)}</Text>
      ) : null}
    </View>
  );
  // The score stands alone between the teams. Too wide for its line (a large font), the opponent takes the next.
  const matchup = (
    <View
      style={{
        flexShrink: 1,
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        columnGap: t.space.lg,
      }}
    >
      {team(game[first], one !== undefined)}
      {band.score ? (
        <Text
          style={{
            color: t.colors.onPlate,
            fontVariant: ['tabular-nums'],
            ...t.type.headingBold,
          }}
        >
          {band.score}
        </Text>
      ) : null}
      {team(game[first === 'away' ? 'home' : 'away'], false, band.where)}
    </View>
  );
  // Status over league, as on the game page's plate.
  const status = (
    <View style={{ alignItems: 'flex-end' }}>
      {band.status ? (
        <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>{band.status}</Text>
      ) : null}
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
            {/* A status without room beside the matchup stands at the matchup's own left edge. */}
            <View style={{ flexShrink: 1 }}>
              {matchup}
              {inline ? null : (
                <DotLine
                  text={[band.status, game.league].filter(Boolean).join(' · ')}
                  lead={band.status ? { color: t.colors.onPlate, ...t.type.bodyStrong } : undefined}
                  style={muted}
                />
              )}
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
