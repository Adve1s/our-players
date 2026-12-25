import { type ReactNode, useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Platform, View } from 'react-native';
import { errorMessage } from '../lib/errors';
import { useColors, useReducedMotion } from '../theme';
import { space } from '../tokens';
import { Button, Icon, type IconName, TextLink } from './button';
import { useGutter } from './page';
import { Star } from './star';
import { Heading, Txt } from './text';

const WAITING = [
  { x: 8, y: 20, glow: 0.7 },
  { x: 38, y: 96, glow: 0.35 },
  { x: 22, y: 190, glow: 0.9 },
  { x: 62, y: 270, glow: 0.5 },
  { x: 80, y: 70, glow: 0.25 },
];

// Loading: stars still behind the haze. A screen reader hears one "Loading".
export function LoadingSky() {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    if (reduced !== false) return;
    const to = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 900, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([to(0.15), to(0.6)]));
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{ height: 380 }}
    >
      <Animated.View style={{ flex: 1, opacity: pulse }}>
        {WAITING.map((s) => (
          <View key={s.y} style={{ position: 'absolute', left: `${s.x}%`, top: s.y }}>
            <Star glow={s.glow} size={34 + 40 * s.glow} />
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

export function Spinner() {
  const c = useColors();
  return (
    <View style={{ paddingVertical: space.xl, alignItems: 'flex-start' }}>
      <ActivityIndicator accessibilityLabel="Loading" color={c.paint} />
    </View>
  );
}

// What happened in a sentence as large as any other, and the way on.
export function Empty({
  text,
  children,
  heading = false,
}: {
  text: string;
  children?: ReactNode;
  heading?: boolean;
}) {
  const gutter = useGutter();
  return (
    <View style={{ paddingHorizontal: gutter, paddingVertical: space.xxl, gap: space.xl }}>
      {heading ? (
        <Heading level={1} v="title" style={{ maxWidth: 640 }}>
          {text}
        </Heading>
      ) : (
        <Txt v="heading" style={{ maxWidth: 640 }}>
          {text}
        </Txt>
      )}
      {children ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{children}</View>
      ) : null}
    </View>
  );
}

export const Failed = ({
  error,
  onRetry,
  heading,
}: {
  error: unknown;
  onRetry: () => void;
  heading?: boolean;
}) => (
  <Empty text={errorMessage(error)} heading={heading}>
    <Button label="Try again" onPress={onRetry} />
  </Empty>
);

// A failure inside a page that still has other things to show.
export function ErrorLine({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <View accessibilityRole="alert">
      <Txt>{errorMessage(error)}</Txt>
      <TextLink label="Try again" onPress={onRetry} />
    </View>
  );
}

export function Notice({
  icon,
  text,
  action,
}: {
  icon: IconName;
  text: string;
  action?: { label: string; spoken?: string; onPress: () => void };
}) {
  const c = useColors();
  return (
    <View
      accessibilityRole="alert"
      style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm }}
    >
      <Icon name={icon} color={c.muted} />
      <Txt style={{ flexShrink: 1 }}>{text}</Txt>
      {action ? (
        <TextLink label={action.label} spoken={action.spoken} onPress={action.onPress} />
      ) : null}
    </View>
  );
}
