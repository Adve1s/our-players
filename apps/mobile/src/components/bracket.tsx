import Ionicons from '@expo/vector-icons/Ionicons';
import {
  type BracketResponse,
  type BracketSeries,
  type League,
  PLAY_IN,
  roundName,
} from '@our-players/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import {
  type BracketRound,
  bracketMarks,
  bracketNote,
  bracketRounds,
  bracketTree,
  FOR_EIGHTH,
  forEighth,
  MARKS,
  type Mark,
  seriesLabel,
  spotNumber,
  spotText,
  standingText,
} from '../lib/playoffs';
import { seriesHref } from '../lib/series';
import { teamName } from '../lib/team-names';
import { pressTint, type Theme, useTheme } from '../theme';
import { Caption } from './caption';
import { Section } from './card';
import { TeamStripe } from './matchup';

// Tighter where a line also holds the season so far and a mark: "UTAH 52–30" and a lock on a 360 dp phone.
const tilePadding = (t: Theme, tight: unknown) => (tight ? t.space.sm : t.space.md);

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
// games. Opens the series' page, or a play-in pair's game.
function SeriesTile({
  league,
  round,
  series,
  marks = [],
  named = false,
  tree = false,
}: {
  league: League;
  round: number;
  series: BracketSeries;
  marks?: readonly Mark[];
  named?: boolean;
  // In the drawn tree: tighter, the seeds in round 1 alone, and the label says the round.
  tree?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const { winner, conference } = series;
  const href = seriesHref(league, round, series);
  const line = (which: 'top' | 'bottom') => {
    const spot = series[which];
    const number = spotNumber(round, series, which);
    const strong = spot.team !== null && (winner === null || winner === which);
    const style = {
      color: strong ? t.colors.text : t.colors.textMuted,
      fontVariant: ['tabular-nums' as const],
      ...(strong ? t.type.bodyStrong : t.type.body),
    };
    return (
      <View key={which} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
        {conference && !(tree && round > 1) ? (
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
        {number !== null && !spot.standing ? <Text style={style}>{number}</Text> : null}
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
    paddingHorizontal: tilePadding(t, tree || series.top.standing || series.bottom.standing),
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
  const label = [tree ? roundName(league, round) : null, seriesLabel(league, round, series)]
    .filter(Boolean)
    .join(', ');
  // The surface sits under the button, so its press tint darkens it, not replaces it.
  return (
    <View style={{ backgroundColor: t.colors.surface, borderRadius: t.radius.control }}>
      {href ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push(href)}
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

// What a tree's tile needs beside its text: padding, stripe, gaps.
const treeTile = (t: Theme) => 2 * t.space.sm + t.layout.stripe + 3 * t.space.xs;
const treeText = (t: Theme) => t.layout.abbrevSlot + t.layout.statGap;

// The widths of a tree's tiles in `room`, round 1's (with its seeds) and a later round's; null when they don't fit.
function treeWidths(t: Theme, league: League, room: number, fontScale: number) {
  const scale = Math.max(1, fontScale);
  const seed = (league === 'NHL' ? t.layout.seedSlot : t.layout.statRank) * scale + t.space.xs;
  const later = treeTile(t) + treeText(t) * scale;
  const spare = (room - 2 * t.layout.bracketLine - 3 * later - seed) / 3;
  return spare < 0 ? null : { first: later + seed + spare, later: later + spare };
}

// One conference from left to right, each pair of series joined to the one its winners meet in. Each half is as tall
// as the other, so the lines leave from their middles, a quarter from either end.
function Tree({
  league,
  title,
  aside,
  rounds,
  widths,
}: {
  league: League;
  title: string;
  aside?: string;
  rounds: BracketSeries[][];
  widths: { first: number; later: number };
}) {
  const t = useTheme();
  const widthOf = (round: number) => (round === 1 ? widths.first : widths.later);
  const line = { borderColor: t.colors.textMuted } as const;
  const node = (round: number, n: number): ReactNode => {
    const series = rounds[round - 1]?.[n];
    return (
      <View key={n} style={{ flexDirection: 'row', alignItems: 'center' }}>
        {round > 1 ? (
          <>
            <View>
              {node(round - 1, 2 * n)}
              {node(round - 1, 2 * n + 1)}
            </View>
            <View style={{ width: t.layout.bracketLine, alignSelf: 'stretch' }}>
              <View
                style={{
                  ...line,
                  position: 'absolute',
                  top: '25%',
                  bottom: '25%',
                  left: 0,
                  width: '50%',
                  borderTopWidth: t.layout.hairline,
                  borderRightWidth: t.layout.hairline,
                  borderBottomWidth: t.layout.hairline,
                }}
              />
              <View
                style={{
                  ...line,
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  right: 0,
                  borderTopWidth: t.layout.hairline,
                }}
              />
            </View>
          </>
        ) : null}
        <View style={{ width: widthOf(round), paddingVertical: t.space.xs }}>
          {series ? <SeriesTile league={league} round={round} series={series} tree /> : null}
        </View>
      </View>
    );
  };
  return (
    <Section title={title} aside={aside} flat>
      <View>
        {/* Over its column; every tile's label says its round. */}
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: t.layout.bracketLine }}
        >
          {[1, 2, 3].map((round) => (
            <Text
              key={round}
              style={{ width: widthOf(round), color: t.colors.textMuted, ...t.type.label }}
            >
              {round === 3 ? 'Conf. Final' : roundName(league, round)}
            </Text>
          ))}
        </View>
        {node(3, 0)}
      </View>
    </Section>
  );
}

// One round as a list, East beside West.
function Round({
  league,
  round: { round, east, west, final },
  aside,
  marks,
  stacked,
}: {
  league: League;
  round: BracketRound;
  aside?: string;
  marks: readonly Mark[];
  stacked: boolean;
}) {
  const t = useTheme();
  return (
    <Section title={roundName(league, round)} aside={aside} flat>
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
  );
}

// The playoffs as a drawn bracket, a conference at a time: a phone has the width for its three rounds. Before the
// playoffs (only round 1 is known), in a narrow window or at a large font it is a list, the newest round on top, East
// beside West; a round's series keep the bracket's order, so two neighbours' winners meet.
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
  const season = bracket.season?.replace('-', '–');
  const tree = bracketTree(bracket);
  const room = Math.min(width, t.layout.maxWidth) - 2 * (t.layout.gutter + t.space.xs);
  const widths = treeWidths(t, league, room, fontScale);
  // On top while it is played, under the bracket once it has filled the last seeds.
  const first = rounds.find(({ round }) => round === PLAY_IN);
  const deciding = first ? [...first.east, ...first.west].some((s) => s.winner === null) : false;
  const playIn = first ? (
    <Round league={league} round={first} marks={marks} stacked={stacked} />
  ) : null;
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
      {tree && widths ? (
        <>
          {deciding ? playIn : null}
          <Tree league={league} title="East" aside={season} rounds={tree.east} widths={widths} />
          {/* Between the two it comes out of, as on a drawn bracket. */}
          <Section title={roundName(league, 4)} flat>
            <SeriesTile league={league} round={4} series={tree.final} named />
          </Section>
          <Tree league={league} title="West" rounds={tree.west} widths={widths} />
          {deciding ? null : playIn}
        </>
      ) : (
        <>
          {rounds.map((round, i) => (
            <Round
              key={round.round}
              league={league}
              round={round}
              aside={i === 0 ? season : undefined}
              marks={marks}
              stacked={stacked}
            />
          ))}
          {bracket.state === 'finished' ? null : (
            <View style={{ paddingHorizontal: t.space.xs }}>
              <Caption>
                From Round 1 on, the winners of a column’s first two series meet next, as do those
                of its last two.
              </Caption>
            </View>
          )}
        </>
      )}
    </>
  );
}
