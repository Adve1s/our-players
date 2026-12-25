import {
  type BracketResponse,
  type BracketSeries,
  type League,
  PLAY_IN,
  roundName,
} from '@our-players/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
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
import { useColors, useRoom } from '../theme';
import { space } from '../tokens';
import { Icon, Tap } from './button';
import { Section, useGutter } from './page';
import { Planet } from './planet';
import { Txt } from './text';

const ICONS = { spot: 'checkmark-circle', seed: 'lock-closed' } as const;

// Two teams, one over the other, with their seeds and wins; a series lost is muted. Opens the series' game: under
// way, next, or the last one played.
function Series({
  league,
  round,
  series,
  marks,
  named = false,
}: {
  league: League;
  round: number;
  series: BracketSeries;
  marks: readonly Mark[];
  named?: boolean;
}) {
  const c = useColors();
  const { fontScale } = useRoom();
  const { winner, gameId, conference } = series;
  const line = (which: 'top' | 'bottom') => {
    const spot = series[which];
    const strong = spot.team !== null && (winner === null || winner === which);
    const v = strong ? 'strong' : 'body';
    const ink = strong ? 'ink' : 'muted';
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 }}>
        {conference ? (
          <Txt
            v="small"
            c="muted"
            style={{ width: (league === 'NHL' ? 36 : 16) * Math.max(1, fontScale) }}
          >
            {spot.seed ?? ''}
          </Txt>
        ) : null}
        {spot.team ? <Planet league={league} abbrev={spot.team.abbrev} size={18} /> : null}
        <Txt v={v} c={ink} style={{ flex: 1 }} numberOfLines={named ? 2 : 1}>
          {named && spot.team ? teamName(league, spot.team.abbrev) : spotText(league, round, spot)}
        </Txt>
        {/* A play-in game is one game: who went through says it. */}
        {round !== PLAY_IN && gameId && !spot.standing ? (
          <Txt v="figure" c={ink} num>
            {spot.wins}
          </Txt>
        ) : null}
        {spot.standing ? (
          <Txt v="small" c="muted" num>
            {standingText(spot.standing)}
          </Txt>
        ) : null}
        {marks.length > 0 ? (
          <View style={{ width: 16 }}>
            {spot.standing?.secured ? (
              <Icon name={ICONS[spot.standing.secured]} size={14} color={c.paint} />
            ) : null}
          </View>
        ) : null}
      </View>
    );
  };
  const inner = (
    <>
      {forEighth(round, series) ? (
        <Txt v="small" c="muted">
          {FOR_EIGHTH}
        </Txt>
      ) : null}
      {line('top')}
      {line('bottom')}
    </>
  );
  const label = seriesLabel(league, round, series);
  const box = { paddingHorizontal: space.sm, paddingVertical: space.xs, borderRadius: 6 } as const;
  return (
    <View style={{ borderRadius: 6 }}>
      {gameId ? (
        <Tap accessibilityLabel={label} onPress={() => router.push(`/game/${gameId}`)} style={box}>
          {inner}
        </Tap>
      ) : (
        <View accessible accessibilityLabel={label} style={box}>
          {inner}
        </View>
      )}
    </View>
  );
}

const open: BracketSeries['top'] = { seed: null, team: null, wins: 0 };
// The four rounds with every place in them, also the ones nobody has reached yet.
const PLACES = [4, 2, 1];
const placesOf = (bracket: BracketResponse, conference: 'WEST' | 'EAST' | null) =>
  (conference ? PLACES : [1]).map((n, i) => {
    const round = conference ? i + 1 : PLACES.length + 1;
    const known =
      bracket.rounds
        .find((r) => r.round === round)
        ?.series.filter((s) => s.conference === conference) ?? [];
    const list = Array.from(
      { length: n },
      (_, k): BracketSeries =>
        known[k] ?? { conference, top: open, bottom: open, winner: null, gameId: null },
    );
    return { round, list };
  });

const JOINT = 20;

// A desktop has the width for the drawn bracket: the West comes in from the left, the East from the right, and they
// meet in the final. Lines join two neighbours of a round to the series their winners play.
function Tree({ bracket }: { bracket: BracketResponse }) {
  const c = useColors();
  const { league } = bracket;
  const column = (
    { round, list }: { round: number; list: BracketSeries[] },
    side: 'left' | 'right' | null,
  ) => {
    const inner = side === 'left' ? 'right' : 'left';
    const line = { position: 'absolute', backgroundColor: c.muted } as const;
    return (
      <View key={`${side}${round}`} style={{ flex: 1, minWidth: 0 }}>
        <Txt v="smallStrong" c="muted" numberOfLines={1} style={{ height: 28 }}>
          {side && round === 1 ? (side === 'left' ? 'West, ' : 'East, ') : ''}
          {roundName(league, round)}
        </Txt>
        {list.map((series, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a series' place in the bracket is its identity.
          <View key={i} style={{ flex: 1, justifyContent: 'center', paddingVertical: space.sm }}>
            {side ? (
              <>
                <View
                  style={[line, { [inner]: -JOINT / 2, width: JOINT / 2, height: 2, top: '50%' }]}
                />
                {list.length > 1 ? (
                  <View
                    style={[
                      line,
                      { [inner]: -JOINT / 2, width: 2, height: '50%' },
                      i % 2 ? { top: 0 } : { bottom: -2 },
                    ]}
                  />
                ) : null}
              </>
            ) : null}
            {side && round > 1 ? (
              <View
                style={[line, { [side]: -JOINT / 2, width: JOINT / 2, height: 2, top: '50%' }]}
              />
            ) : null}
            {side ? null : (
              <>
                <View
                  style={[line, { left: -JOINT / 2, width: JOINT / 2, height: 2, top: '50%' }]}
                />
                <View
                  style={[line, { right: -JOINT / 2, width: JOINT / 2, height: 2, top: '50%' }]}
                />
              </>
            )}
            <Series league={league} round={round} series={series} marks={[]} />
          </View>
        ))}
      </View>
    );
  };
  return (
    <View style={{ flexDirection: 'row', gap: JOINT, minHeight: 460 }}>
      {placesOf(bracket, 'WEST').map((r) => column(r, 'left'))}
      {placesOf(bracket, null).map((r) => column(r, null))}
      {placesOf(bracket, 'EAST')
        .reverse()
        .map((r) => column(r, 'right'))}
    </View>
  );
}

export function Bracket({ bracket }: { bracket: BracketResponse }) {
  const c = useColors();
  const { width, wide, fontScale } = useRoom();
  const gutter = useGutter();
  const { league } = bracket;
  const rounds = bracketRounds(bracket.rounds);
  const note = bracketNote(bracket);
  const marks = bracketMarks(bracket);
  const column = (width - 2 * gutter - space.md) / 2;
  const stacked = column < (bracket.state === 'projected' ? 172 : 140) * Math.max(1, fontScale);
  const playIn = rounds.filter((r) => r.round === PLAY_IN);
  const tree = wide && width >= 1000 && bracket.state !== 'projected';
  return (
    <View style={{ gap: space.xl }}>
      {note ? (
        <View style={{ gap: space.xs }}>
          <Txt style={{ maxWidth: 620 }}>{note}</Txt>
          {marks.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg }}>
              {marks.map((m) => (
                <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name={ICONS[m]} size={14} color={c.paint} />
                  <Txt v="small" c="muted">
                    {MARKS[m]}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {tree ? <Tree bracket={bracket} /> : null}
      {(tree ? playIn : rounds).map(({ round, east, west, final }, i) => (
        <Section
          key={round}
          title={roundName(league, round)}
          aside={i === 0 ? bracket.season?.replace('-', '–') : null}
        >
          {final ? <Series league={league} round={round} series={final} marks={[]} named /> : null}
          {east.length + west.length > 0 ? (
            <View
              style={{
                flexDirection: stacked ? 'column' : 'row',
                gap: wide ? space.xxl : space.md,
                maxWidth: 760,
              }}
            >
              {(
                [
                  ['West', west],
                  ['East', east],
                ] as const
              ).map(([title, list]) => (
                <View
                  key={title}
                  style={[{ gap: space.sm }, stacked ? null : { flex: 1, minWidth: 0 }]}
                >
                  <Txt v="smallStrong" c="muted">
                    {title}
                  </Txt>
                  {list.map((series, n) => (
                    <Series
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
      {bracket.state === 'finished' || tree ? null : (
        <Txt v="small" c="muted">
          From Round 1 on, the winners of a column’s first two series meet next, as do those of its
          last two.
        </Txt>
      )}
    </View>
  );
}
