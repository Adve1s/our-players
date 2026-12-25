import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { leagueGroups, scoreText, statusLabel } from '../lib/format';
import { laidOut } from '../lib/laid-out';
import { seriesBrief, spokenSeries } from '../lib/playoffs';
import { type GridTile, scoreGrid } from '../lib/score-grid';
import { withTeamNames } from '../lib/team-names';
import { pressTint, useReducedMotion, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { TeamLine, TeamScore } from './matchup';
import { Measure } from './measure';

const web = Platform.OS === 'web';
// Equal columns whatever they hold: a zero basis, so only a cell's padding (the same in each) counts
// before the space is shared.
const half = { flexGrow: 1, flexShrink: 1, flexBasis: 0 } as const;

// Open at launch, so a night with one of your games isn't one box over an empty screen. Closing it
// holds for the session: the screen keys this by date, and each day (a step, a swipe) starts the way
// the last was left. Not stored (round 1), so a fresh launch opens it again.
let sessionOpen = true;

// `now`: as GameCard's, for a day under a "Tonight" eyebrow.
export function OtherGames({ games, now }: { games: DayGameResponse[]; now?: number }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(sessionOpen);
  const fade = useRef(new Animated.Value(0)).current;
  // Before paint, so a reopened list never shows a frame at its old opacity.
  useLayoutEffect(() => {
    if (!open) return;
    if (reduced) {
      fade.setValue(1);
      return;
    }
    fade.setValue(0);
    // Web has no native animated module.
    const anim = Animated.timing(fade, {
      toValue: 1,
      duration: t.motion.expand,
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
  }, [open, reduced, fade, t.motion.expand]);
  const title = `Other games (${games.length})`;
  const { width, fontScale } = useWindowDimensions();
  const scale = Math.max(1, fontScale);
  // Two tiles a row while each still holds its padding, the stripe, the widest abbreviation and score
  // ("UTAH", "143") and space.lg between them at the current font scale; otherwise one.
  // Printed on the page, the grid reaches past the column by its tiles' padding less the heading's
  // inset, and on the left by the stripe's own margin too, so stripes and scores line up with the
  // heading's text and chevron.
  const reach = t.space.sm - t.space.xs;
  const stripeIn = t.space.xs / 2;
  const inner =
    Math.min(width, t.layout.maxWidth) -
    2 * t.layout.gutter +
    2 * reach +
    stripeIn -
    t.layout.hairline;
  const need =
    2 * t.space.sm +
    t.layout.stripe +
    2 * t.space.xs +
    (t.layout.abbrevSlot + t.layout.scoreSlot) * scale +
    t.space.lg;
  const columns = inner / 2 >= need ? 2 : 1;
  // What a tile leaves beside the widest abbreviation (its slot holds the gap after it too), for its
  // status and scores.
  const lead = t.layout.stripe + 2 * t.space.xs;
  // What a status may take beside the names in a tile of `span` tiles a row: its maxWidth, so it wraps
  // past this.
  const room = (span: number, across = inner) =>
    across / span - 2 * t.space.sm - lead - t.layout.abbrevSlot * scale;
  // A lone game keeps the left column's width unless its status, measured unwrapped below, would wrap
  // there; until measured it counts as fitting. The grid's own laid-out width, once known, stands in for
  // the window's, which a zoomed web page doesn't shrink.
  const [widths, setWidths] = useState<Record<string, number>>({});
  const [across, setAcross] = useState<number | null>(null);
  const asked = new Set<string>();
  const grid = scoreGrid(
    leagueGroups(games),
    columns,
    undefined,
    undefined,
    (status) => {
      asked.add(status);
      return (widths[status] ?? 0) <= room(2, across === null ? inner : across - t.layout.hairline);
    },
    now,
  );
  // Away over home; the status sits between the names and the scores ("OT", "Live"), or in the scores'
  // place for a game without them (a start time, "Postponed"), so every tile is two lines tall. A start
  // time wraps at its weekday, and its clock always fits beside the names; any other status too wide for
  // the tile goes on a third line under the names. The names take their abbreviations' width (never
  // "B."), so a wide status beside them (a 12-hour "Sat 5:00 AM" at a large font) shrinks and wraps.
  // A playoff game's series is one more line, under both.
  const tile = ({ game: g, status }: GridTile<DayGameResponse>, span: number) => {
    const series = seriesBrief(g);
    const scored = g.away.score !== null && g.home.score !== null;
    const inline =
      status === null ||
      g.status === 'SCHEDULED' ||
      room(span) >=
        (scored
          ? (t.layout.markSlot + t.layout.scoreSlot) * scale + t.space.xs
          : t.layout.statusSlot * scale);
    const statusText = (
      <Text
        style={{
          color: t.colors.textMuted,
          fontVariant: ['tabular-nums'],
          ...t.type.meta,
          ...(inline
            ? { flexShrink: 1, textAlign: 'right' as const, maxWidth: room(span) }
            : // Under the abbreviations, past the stripe.
              { marginLeft: lead }),
        }}
      >
        {status}
      </Text>
    );
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${g.league}, ${scoreText(withTeamNames(g))}, ${[statusLabel(g), spokenSeries(g)].filter(Boolean).join(', ')}, open game`}
        onPress={() => router.push(`/game/${g.id}`)}
        style={(state) => ({
          ...half,
          minHeight: t.layout.target,
          padding: t.space.sm,
          gap: t.space.xs / 2,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
          <View style={{ flexGrow: 1, gap: t.space.xs / 2 }}>
            <TeamLine league={g.league} team={g.away} other={g.home} />
            <TeamLine league={g.league} team={g.home} other={g.away} />
          </View>
          {status !== null && inline ? statusText : null}
          {scored ? (
            <View style={{ alignItems: 'flex-end', gap: t.space.xs / 2 }}>
              <TeamScore team={g.away} other={g.home} />
              <TeamScore team={g.home} other={g.away} />
            </View>
          ) : null}
        </View>
        {status !== null && !inline ? statusText : null}
        {series ? (
          <View style={{ marginLeft: lead }}>
            <DotLine text={series} style={{ color: t.colors.textMuted, ...t.type.meta }} />
          </View>
        ) : null}
      </Pressable>
    );
  };
  // The toggle is a section heading: space.xl over its text, space.sm under it, as on every screen.
  // Its 48 dp target takes what the text leaves from the space under it (up to the box) and the rest
  // from the space over it, which the margins hand back, so the target never moves the heading.
  const slack = Math.max(0, t.layout.target - t.type.heading.lineHeight * fontScale);
  const below = Math.min(slack, t.space.sm);
  const above = slack - below;
  return (
    // Today's column puts space.md before it.
    <View style={{ marginTop: t.space.xl - t.space.md, gap: t.space.sm }}>
      {/* Web: an h2 holding the toggle, so the section sits in the heading outline over its league h3s.
          Native keeps the plain button: aria-level means nothing there, and a header role belongs on
          the focusable node, which is the button. */}
      <View role={web ? 'heading' : undefined} {...(web ? { 'aria-level': 2 } : {})}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          aria-expanded={open}
          onPress={() => {
            sessionOpen = !open;
            setOpen(sessionOpen);
          }}
          style={(state) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: t.layout.target,
            paddingTop: above,
            paddingBottom: below,
            marginTop: -above,
            marginBottom: -below,
            paddingHorizontal: t.space.xs,
            borderRadius: t.radius.control,
            backgroundColor: pressTint(t, state),
          })}
        >
          <Text style={{ color: t.colors.text, ...t.type.heading }}>{title}</Text>
          <Ionicons
            name={open ? 'chevron-up' : 'chevron-down'}
            size={t.icon.inline}
            color={t.colors.textMuted}
          />
        </Pressable>
      </View>
      {open ? (
        <Animated.View
          onLayout={laidOut(({ width: v }) => setAcross(v))}
          style={{
            opacity: fade,
            // No box: only your players' lines sit on cards.
            marginLeft: -(reach + stripeIn),
            marginRight: -reach,
            paddingVertical: t.space.xs,
          }}
        >
          {grid.map((group, gi) => (
            <View key={group.league ?? 'all'}>
              {group.caption ? (
                <View
                  // A league caption is a heading, one stop; a one-league night's lone "Final" is already
                  // in every tile's label, so screen readers skip it.
                  {...(group.league
                    ? {
                        accessible: true,
                        accessibilityRole: 'header' as const,
                        'aria-level': 3,
                        accessibilityLabel: group.caption.replace(' · ', ', '),
                      }
                    : {
                        'aria-hidden': true,
                        importantForAccessibility: 'no-hide-descendants' as const,
                      })}
                  style={{
                    marginLeft: t.space.sm + stripeIn,
                    marginRight: t.space.sm,
                    paddingTop: gi === 0 ? t.space.sm : t.space.md,
                    paddingBottom: t.space.xs,
                    borderTopWidth: gi === 0 ? 0 : t.layout.hairline,
                    borderTopColor: t.colors.rule,
                  }}
                >
                  <DotLine
                    text={group.caption}
                    style={{ color: t.colors.textMuted, ...t.type.label }}
                  />
                </View>
              ) : null}
              {group.rows.map((row, ri) => (
                <Fragment key={row[0]?.game.id}>
                  {ri === 0 ? null : (
                    <View
                      style={{
                        height: t.layout.hairline,
                        marginLeft: t.space.sm + stripeIn,
                        marginRight: t.space.sm,
                        backgroundColor: t.colors.rule,
                      }}
                    />
                  )}
                  <View style={{ flexDirection: 'row' }}>
                    {row.map((cell, ci) => (
                      <Fragment key={cell?.game.id ?? 'empty'}>
                        {ci === 0 ? null : (
                          // Beside the empty cell the divider stays as a gap, so columns keep one width.
                          <View
                            style={{
                              width: t.layout.hairline,
                              marginVertical: t.space.sm,
                              backgroundColor: cell ? t.colors.rule : undefined,
                            }}
                          />
                        )}
                        {cell ? (
                          tile(cell, row.length)
                        ) : (
                          // A tile's padding, so the flex share left over matches its neighbour's.
                          <View style={{ ...half, paddingHorizontal: t.space.sm }} />
                        )}
                      </Fragment>
                    ))}
                  </View>
                </Fragment>
              ))}
            </View>
          ))}
        </Animated.View>
      ) : null}
      <Measure>
        {[...asked].map((status) => (
          <Text
            key={status}
            onLayout={laidOut(({ width: v }) =>
              setWidths((p) => (p[status] === v ? p : { ...p, [status]: v })),
            )}
            style={{ fontVariant: ['tabular-nums'], ...t.type.meta }}
          >
            {status}
          </Text>
        ))}
      </Measure>
    </View>
  );
}
