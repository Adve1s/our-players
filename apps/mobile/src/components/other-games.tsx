import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { leagueGroups, scoreText, statusLabel } from '../lib/format';
import { type GridTile, scoreGrid } from '../lib/score-grid';
import { pressTint, useReducedMotion, useTheme } from '../theme';
import { TeamLine } from './matchup';

const web = Platform.OS === 'web';
// Equal columns whatever they hold: a zero basis, so only a cell's padding (the same in each) counts
// before the space is shared.
const half = { flexGrow: 1, flexShrink: 1, flexBasis: 0 } as const;

// Open on mount, so a night with one of your games isn't one box over an empty screen; the screen
// keys it by date so each new day starts open again.
export function OtherGames({ games }: { games: DayGameResponse[] }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(true);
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
  const inner =
    Math.min(width, t.layout.maxWidth) - 2 * t.layout.gutter - 2 * t.space.sm - t.layout.hairline;
  const need =
    2 * t.space.sm +
    t.layout.stripe +
    2 * t.space.xs +
    (t.layout.abbrevSlot + t.layout.scoreSlot) * scale +
    t.space.lg;
  const columns = inner / 2 >= need ? 2 : 1;
  // Away over home, the status under them; a wide tile (a lone game) keeps the teams in the left
  // column's width, so its scores line up with the tiles above, and puts the status at the right.
  const tile = ({ game: g, status }: GridTile<DayGameResponse>, wide: boolean) => {
    const teams = (
      <View style={{ gap: t.space.xs / 2 }}>
        <TeamLine league={g.league} team={g.away} other={g.home} />
        <TeamLine league={g.league} team={g.home} other={g.away} />
      </View>
    );
    const line =
      status === null ? null : (
        <Text
          style={{
            // Under the abbreviations, past the stripe.
            marginLeft: wide ? 0 : t.layout.stripe + 2 * t.space.xs,
            textAlign: wide ? 'right' : 'left',
            color: t.colors.textMuted,
            ...t.type.meta,
          }}
        >
          {status}
        </Text>
      );
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${g.league}, ${scoreText(g)}, ${statusLabel(g)}, open game`}
        onPress={() => router.push(`/game/${g.id}`)}
        style={(state) => ({
          ...half,
          minHeight: t.layout.target,
          paddingVertical: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
          ...(wide
            ? {
                flexDirection: 'row' as const,
                alignItems: 'center' as const,
                gap: t.layout.hairline,
              }
            : { paddingHorizontal: t.space.sm, gap: t.space.xs / 2 }),
        })}
      >
        {wide ? (
          <>
            <View style={{ ...half, paddingHorizontal: t.space.sm }}>{teams}</View>
            <View style={{ ...half, paddingHorizontal: t.space.sm }}>{line}</View>
          </>
        ) : (
          <>
            {teams}
            {line}
          </>
        )}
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
          onPress={() => setOpen((o) => !o)}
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
          style={{
            opacity: fade,
            backgroundColor: t.colors.surface,
            borderRadius: t.radius.sheet,
            // Tiles carry their own inset, so their press tint reaches the hairlines.
            paddingHorizontal: t.space.sm,
            paddingVertical: t.space.xs,
          }}
        >
          {scoreGrid(leagueGroups(games), columns).map((group, gi) => (
            <View key={group.league ?? 'all'}>
              {group.caption ? (
                <Text
                  // A league caption is a heading; a one-league night's lone "Final" is already in every
                  // tile's label, so screen readers skip it.
                  {...(group.league
                    ? {
                        accessibilityRole: 'header' as const,
                        'aria-level': 3,
                        accessibilityLabel: group.caption.replace(' · ', ', '),
                      }
                    : { 'aria-hidden': true, importantForAccessibility: 'no' as const })}
                  style={{
                    marginHorizontal: t.space.sm,
                    paddingTop: gi === 0 ? t.space.sm : t.space.md,
                    paddingBottom: t.space.xs,
                    borderTopWidth: gi === 0 ? 0 : t.layout.hairline,
                    borderTopColor: t.colors.border,
                    color: t.colors.textMuted,
                    ...t.type.label,
                  }}
                >
                  {group.caption}
                </Text>
              ) : null}
              {group.rows.map((row, ri) => (
                <Fragment key={row[0]?.game.id}>
                  {ri === 0 ? null : (
                    <View
                      style={{
                        height: t.layout.hairline,
                        marginHorizontal: t.space.sm,
                        backgroundColor: t.colors.border,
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
                              backgroundColor: cell ? t.colors.border : undefined,
                            }}
                          />
                        )}
                        {cell ? (
                          tile(cell, group.wide)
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
    </View>
  );
}
