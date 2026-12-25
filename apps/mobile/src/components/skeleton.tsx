import { type ReactNode, useEffect, useRef } from 'react';
import { Animated, Platform, Text, type TextStyle, View } from 'react-native';
import { useReducedMotion, useTheme } from '../theme';

// A placeholder's opacity: a slow pulse, held still under reduce motion.
export function usePulse(): Animated.Value {
  const t = useTheme();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    pulse.setValue(1);
    if (reduced) return;
    const half = t.motion.pulse / 2;
    // Web has no native animated module.
    const native = Platform.OS !== 'web';
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: t.opacity.dimmed,
          duration: half,
          useNativeDriver: native,
        }),
        Animated.timing(pulse, { toValue: 1, duration: half, useNativeDriver: native }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduced, pulse, t.motion.pulse, t.opacity.dimmed]);
  return pulse;
}

// A placeholder bar, as tall as a line of small text by default.
export function Bar({ width, height }: { width: number | `${number}%`; height?: number }) {
  const t = useTheme();
  return (
    <View
      style={{
        height: height ?? t.space.md,
        width,
        backgroundColor: t.colors.border,
        borderRadius: t.radius.full,
      }}
    />
  );
}

// Today loads as two game-box shapes, a plate over three rows. The game page as its own: the plate, then
// a section printed on the page (a heading and ruled rows), as the box score arrives. The player page:
// the hero's chip, name, role and facts line on the page, a box of rows (Last game), then two rows of the
// season grid on the page. A game page given its `plate` (from a cached day) shows it still, in the
// block's place, and pulses only the bars below. The standings: one such section, longer.
export function Skeleton({
  shape = 'games',
  plate,
  heading,
}: {
  shape?: 'games' | 'player' | 'game' | 'table';
  plate?: ReactNode;
  // Today's own heading, still over the pulsing boxes.
  heading?: ReactNode;
}) {
  const t = useTheme();
  const pulse = usePulse();
  const line = (width: `${number}%`, height?: number) => <Bar width={width} height={height} />;
  const box = {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.sheet,
    overflow: 'hidden',
  } as const;
  const rows = (
    <View style={{ padding: t.space.lg, gap: t.space.lg }}>
      {line('70%')}
      {line('85%')}
      {line('55%')}
    </View>
  );
  // Lines of the type they stand for, so the shape holds its height at any font size.
  const strut = (type: TextStyle, max?: number) => (
    <Text maxFontSizeMultiplier={max} style={type}>
      {' '}
    </Text>
  );
  // The box score's place: a heading bar over three ruled rows. The standings (`table`) have more, unruled.
  const section = (widths: `${number}%`[] = ['70%', '85%', '55%'], ruled = true) => (
    <View style={{ paddingHorizontal: t.space.xs, gap: t.space.sm }}>
      {line('30%', t.space.lg)}
      <View>
        {widths.map((w, i) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed placeholder rows, and widths repeat.
            key={i}
            style={{
              minHeight: t.layout.target,
              justifyContent: 'center',
              borderTopWidth: i === 0 || !ruled ? 0 : t.layout.hairline,
              borderTopColor: t.colors.rule,
            }}
          >
            {line(w)}
          </View>
        ))}
      </View>
    </View>
  );
  const loading = {
    accessible: true,
    accessibilityRole: 'progressbar',
    accessibilityLabel: 'Loading',
  } as const;
  if (shape === 'game' && plate)
    return (
      <View style={[t.column, { padding: t.layout.gutter, gap: t.space.xl }]}>
        {plate}
        <Animated.View {...loading} style={{ opacity: pulse }}>
          {section()}
        </Animated.View>
      </View>
    );
  const shapes = (
    <Animated.View
      {...loading}
      style={[
        t.column,
        {
          padding: heading ? 0 : t.layout.gutter,
          gap: shape === 'game' ? t.space.xl : t.space.md,
          opacity: pulse,
        },
      ]}
    >
      {shape === 'player' ? (
        <>
          <View style={{ paddingHorizontal: t.space.xs, gap: t.space.sm }}>
            {line('20%')}
            {line('60%', t.space.xl)}
            {line('45%')}
            {line('55%')}
          </View>
          <View style={box}>{rows}</View>
          <View
            style={{
              marginTop: t.space.xl - t.space.md,
              paddingHorizontal: t.space.xs,
              gap: t.space.xl,
            }}
          >
            {line('90%', t.space.lg)}
            {line('90%', t.space.lg)}
          </View>
        </>
      ) : shape === 'game' ? (
        <>
          {/* The plate's height: its score line over the team names and records, then the date line (only an upcoming NBA
              game has a place too). */}
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            style={[
              box,
              { backgroundColor: t.colors.plate, paddingVertical: t.space.sm, gap: t.space.sm },
            ]}
          >
            <View>
              {strut(t.type.scoreLarge, t.layout.scoreMaxScale)}
              {strut(t.type.meta)}
              {strut(t.type.meta)}
            </View>
            {strut(t.type.meta)}
          </View>
          {section()}
        </>
      ) : shape === 'table' ? (
        section(['70%', '85%', '55%', '75%', '60%', '80%', '65%', '70%'], false)
      ) : (
        [0, 1].map((i) => (
          <View key={i} style={box}>
            {/* As tall as a card's band (the matchup over the records), at any font size, so nothing shifts. */}
            <View
              aria-hidden
              importantForAccessibility="no-hide-descendants"
              style={{
                paddingVertical: t.space.sm,
                backgroundColor: t.colors.plate,
                borderBottomWidth: t.layout.hairline,
                borderBottomColor: t.colors.border,
              }}
            >
              <Text style={t.type.scoreBand}> </Text>
              <Text style={t.type.meta}> </Text>
            </View>
            {rows}
          </View>
        ))
      )}
    </Animated.View>
  );
  return heading ? (
    <View style={[t.column, { padding: t.layout.gutter, gap: t.space.sm }]}>
      {heading}
      {shapes}
    </View>
  ) : (
    shapes
  );
}
