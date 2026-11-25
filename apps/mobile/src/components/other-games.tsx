import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { leagueGroups, scoreText, statusLabel } from '../lib/format';
import { pressTint, useReducedMotion, useTheme } from '../theme';
import { Matchup } from './matchup';

const web = Platform.OS === 'web';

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
  // The toggle is a section heading: space.xl over its text, space.sm under it, as on every screen.
  // Its 48 dp target takes what the text leaves from the space under it (up to the box) and the rest
  // from the space over it, which the margins hand back, so the target never moves the heading.
  const { fontScale } = useWindowDimensions();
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
            paddingHorizontal: t.space.lg,
          }}
        >
          {leagueGroups(games).map((group, gi) => {
            const scores = group.games.some((g) => g.away.score !== null);
            return (
              <View key={group.league ?? 'all'}>
                {/* A league header only on a night with both leagues; a one-league night says it in the rows' labels. */}
                {group.league ? (
                  <Text
                    accessibilityRole="header"
                    {...{ 'aria-level': 3 }}
                    style={{
                      paddingTop: t.space.md,
                      paddingBottom: t.space.xs,
                      borderTopWidth: gi === 0 ? 0 : t.layout.hairline,
                      borderTopColor: t.colors.border,
                      color: t.colors.textMuted,
                      ...t.type.label,
                    }}
                  >
                    {group.league}
                  </Text>
                ) : null}
                {group.games.map((g, i) => {
                  const score = scoreText(g);
                  const status = statusLabel(g);
                  return (
                    <Fragment key={g.id}>
                      {i === 0 ? null : (
                        <View
                          style={{ height: t.layout.hairline, backgroundColor: t.colors.border }}
                        />
                      )}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${g.league}, ${score}, ${status}, open game`}
                        onPress={() => router.push(`/game/${g.id}`)}
                        style={(state) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          // At large font scales the status wraps under the matchup; alignContent keeps a
                          // single line centred in the row.
                          flexWrap: 'wrap',
                          alignContent: 'center',
                          columnGap: t.space.sm,
                          minHeight: t.layout.target,
                          paddingVertical: t.space.sm,
                          // The tint reaches a little past the text, as on your players' rows.
                          marginHorizontal: -t.space.sm,
                          paddingHorizontal: t.space.sm,
                          borderRadius: t.radius.control,
                          backgroundColor: pressTint(t, state),
                        })}
                      >
                        <Matchup league={g.league} away={g.away} home={g.home} scores={scores} />
                        <Text
                          style={{
                            flexGrow: 1,
                            textAlign: 'right',
                            color: t.colors.textMuted,
                            ...t.type.meta,
                          }}
                        >
                          {status}
                        </Text>
                      </Pressable>
                    </Fragment>
                  );
                })}
              </View>
            );
          })}
        </Animated.View>
      ) : null}
    </View>
  );
}
