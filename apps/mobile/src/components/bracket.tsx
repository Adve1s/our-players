import Ionicons from '@expo/vector-icons/Ionicons';
import {
  type BracketResponse,
  type BracketSeries,
  type League,
  PLAY_IN,
  roundName,
} from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import {
  bracketMarks,
  bracketNote,
  bracketRounds,
  FOR_EIGHTH,
  forEighth,
  MARKS,
  type Mark,
  seriesLabel,
  spotText,
  standingText,
} from '../lib/playoffs';
import { teamName } from '../lib/team-names';
import { pressTint, type Theme, useTheme } from '../theme';
import { Caption } from './caption';
import { Section } from './card';
import { TeamStripe } from './matchup';

// Tighter where a line also holds the season so far and a mark: "UTAH 52–30" and a lock on a 360 dp phone.
const tilePadding = (t: Theme, projected: unknown) => (projected ? t.space.sm : t.space.md);

const MARK_ICONS = { spot: 'checkmark-circle', seed: 'lock-closed' } as const;
// Named beside a team; silent in the legend, whose words follow it.
function MarkIcon({ mark, named = false }: { mark: Mark; named?: boolean }) {
  const t = useTheme();
  return (
    <Ionicons
      name={MARK_ICONS[mark]}
      size={t.icon.mark}
      color={t.colors.textMuted}
      {...(named
        ? { accessibilityRole: 'image', accessibilityLabel: MARKS[mark] }
        : { 'aria-hidden': true })}
    />
  );
}

// Two teams, one over the other, each with its seed and its wins; the winner strong, the loser muted, as in Other
// games. Opens the series' game: under way, next, or the last one played.
function SeriesTile({
  league,
  round,
  series,
  marks = [],
  named = false,
}: {
  league: League;
  round: number;
  series: BracketSeries;
  marks?: readonly Mark[];
  named?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const { winner, gameId, conference } = series;
  const line = (which: 'top' | 'bottom') => {
    const spot = series[which];
    const strong = spot.team !== null && (winner === null || winner === which);
    const style = {
      color: strong ? t.colors.text : t.colors.textMuted,
      fontVariant: ['tabular-nums' as const],
      ...(strong ? t.type.bodyStrong : t.type.body),
    };
    return (
      <View key={which} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
        {conference ? (
          <Text
            style={{
              // The NBA's seeds are numbers.
              width:
                (league === 'NHL' ? t.layout.seedSlot : t.layout.statRank) * Math.max(1, fontScale),
              color: t.colors.textMuted,
              ...t.type.meta,
            }}
          >
            {spot.seed}
          </Text>
        ) : null}
        <TeamStripe league={league} abbrev={spot.team?.abbrev ?? ''} />
        <Text style={{ flex: 1, ...style }}>
          {named && spot.team ? teamName(league, spot.team.abbrev) : spotText(league, round, spot)}
        </Text>
        {/* A play-in game is one game: who went through says it. */}
        {round !== PLAY_IN && gameId && !spot.standing ? (
          <Text style={style}>{spot.wins}</Text>
        ) : null}
        {spot.standing ? (
          <Text
            style={{
              color: t.colors.textMuted,
              fontVariant: ['tabular-nums'],
              ...t.type.meta,
            }}
          >
            {standingText(spot.standing)}
          </Text>
        ) : null}
        {/* The slot stays without a mark, so the numbers line up. */}
        {marks.length > 0 ? (
          <View style={{ width: t.icon.mark }}>
            {marks.map((m) =>
              spot.standing?.secured === m ? <MarkIcon key={m} mark={m} named /> : null,
            )}
          </View>
        ) : null}
      </View>
    );
  };
  const box = {
    minHeight: t.layout.target,
    justifyContent: 'center',
    gap: t.space.xs / 2,
    paddingHorizontal: tilePadding(t, series.top.standing || series.bottom.standing),
    paddingVertical: t.space.sm,
    borderRadius: t.radius.control,
  } as const;
  const lines = (
    <>
      {forEighth(round, series) ? <Caption>{FOR_EIGHTH}</Caption> : null}
      {line('top')}
      {line('bottom')}
    </>
  );
  const label = seriesLabel(league, round, series);
  // The surface sits under the button, so its press tint darkens it, not replaces it.
  return (
    <View style={{ backgroundColor: t.colors.surface, borderRadius: t.radius.control }}>
      {gameId ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push(`/game/${gameId}`)}
          style={(state) => ({ ...box, backgroundColor: pressTint(t, state) })}
        >
          {lines}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={label} style={box}>
          {lines}
        </View>
      )}
    </View>
  );
}

// The playoffs round by round, the newest on top, East beside West: a phone has no width for a drawn tree. A round's
// series keep the bracket's order, so two neighbours' winners meet.
export function Bracket({ bracket }: { bracket: BracketResponse }) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const { league } = bracket;
  const rounds = bracketRounds(bracket.rounds);
  const note = bracketNote(bracket);
  const marks = bracketMarks(bracket);
  // Side by side while a column holds a tile: its padding, seed, stripe, code and wins at the current font scale.
  const column =
    (Math.min(width, t.layout.maxWidth) - 2 * (t.layout.gutter + t.space.xs) - t.space.md) / 2;
  const need =
    2 * tilePadding(t, bracket.state === 'projected') +
    t.layout.stripe +
    5 * t.space.xs +
    (t.layout.seedSlot + t.layout.abbrevSlot + t.space.sm) * Math.max(1, fontScale) +
    // Before the playoffs a team's points or record stand there, wider than its wins, and maybe a mark.
    (bracket.state === 'projected' ? t.layout.bracketAside : 0) * Math.max(1, fontScale);
  const stacked = column < need;
  return (
    <>
      {note ? (
        <View style={{ paddingHorizontal: t.space.xs }}>
          <Caption>{note}</Caption>
          {marks.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                columnGap: t.space.lg,
                paddingTop: t.space.xs,
              }}
            >
              {marks.map((m) => (
                <View
                  key={m}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}
                >
                  <MarkIcon mark={m} />
                  <Caption>{MARKS[m]}</Caption>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {rounds.map(({ round, east, west, final }, i) => (
        <Section
          key={round}
          title={roundName(league, round)}
          aside={i === 0 ? bracket.season?.replace('-', '–') : undefined}
          flat
        >
          {final ? <SeriesTile league={league} round={round} series={final} named /> : null}
          {east.length + west.length > 0 ? (
            <View style={{ flexDirection: stacked ? 'column' : 'row', gap: t.space.md }}>
              {(
                [
                  ['East', east],
                  ['West', west],
                ] as const
              ).map(([title, list]) => (
                <View
                  key={title}
                  style={{ ...(stacked ? {} : { flex: 1, minWidth: 0 }), gap: t.space.sm }}
                >
                  <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{title}</Text>
                  {list.map((series, n) => (
                    <SeriesTile
                      // biome-ignore lint/suspicious/noArrayIndexKey: a series' place in the bracket is its identity.
                      key={n}
                      league={league}
                      round={round}
                      series={series}
                      marks={marks}
                    />
                  ))}
                </View>
              ))}
            </View>
          ) : null}
        </Section>
      ))}
      {bracket.state === 'finished' ? null : (
        <View style={{ paddingHorizontal: t.space.xs }}>
          <Caption>
            From Round 1 on, the winners of a column’s first two series meet next, as do those of
            its last two.
          </Caption>
        </View>
      )}
    </>
  );
}
