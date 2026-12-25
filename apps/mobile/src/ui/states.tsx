import { type ReactNode, useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Platform, View } from 'react-native';
import { errorMessage } from '../lib/errors';
import { useColors, useReducedMotion, useRoom } from '../theme';
import { space } from '../tokens';
import { Button, Icon, type IconName, TextLink } from './button';
import { useGutter } from './page';
import { Hanging, Rail } from './rail';
import { Shirt } from './shirt';
import { Txt } from './text';

// Loading: the shirts that are coming, not dyed yet. A screen reader hears one "Loading".
export function LoadingRail({ count = 4 }: { count?: number }) {
  const { width, wide } = useRoom();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced !== false) return;
    const to = (toValue: number) =>
      Animated.timing(pulse, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' });
    const loop = Animated.loop(Animated.sequence([to(0.45), to(1)]));
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);
  const perRow = wide ? 4 : count === 1 ? 1 : 2;
  const shirt = count === 1 ? Math.min(230, width * 0.6) : Math.min(210, (width - 40) / perRow - 8);
  const rows = Math.ceil(count / perRow);
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, r) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders.
        <View key={r} style={{ marginBottom: 96 }}>
          <Rail />
          <Animated.View
            style={{ flexDirection: 'row', justifyContent: 'space-evenly', opacity: pulse }}
          >
            {Array.from({ length: Math.min(perRow, count - r * perRow) }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: identical placeholders.
              <Hanging key={i} width={shirt}>
                <Shirt ghost league={(r + i) % 2 ? 'NBA' : 'NHL'} abbrev="" width={shirt} />
              </Hanging>
            ))}
          </Animated.View>
        </View>
      ))}
    </View>
  );
}

export function Spinner() {
  const c = useColors();
  return (
    <View style={{ paddingVertical: space.xl }}>
      <ActivityIndicator accessibilityLabel="Loading" color={c.paint} />
    </View>
  );
}

// Nothing to hang: the rail with bare hangers, what happened, and the way on.
export function EmptyRail({
  text,
  children,
  heading = false,
}: {
  text: string;
  children?: ReactNode;
  heading?: boolean;
}) {
  const gutter = useGutter();
  const { width, wide } = useRoom();
  const hanger = Math.min(150, width / 3 - 16);
  return (
    <View>
      <Rail />
      <View style={{ flexDirection: 'row', justifyContent: 'space-evenly' }}>
        {Array.from({ length: wide ? 5 : 3 }, (_, i) => (
          // The hanger alone: its box without the shirt under it.
          // biome-ignore lint/suspicious/noArrayIndexKey: identical hangers.
          <View key={i} style={{ height: hanger * 0.24, overflow: 'visible' }}>
            <Hanging width={hanger} order={i} />
          </View>
        ))}
      </View>
      <View
        style={{
          alignItems: 'center',
          gap: space.md,
          paddingHorizontal: gutter,
          paddingTop: space.lg,
        }}
      >
        <Txt
          v="sub"
          accessibilityRole={heading ? 'header' : undefined}
          style={{ textAlign: 'center', maxWidth: 420 }}
        >
          {text}
        </Txt>
        {children ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: space.sm,
              justifyContent: 'center',
            }}
          >
            {children}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export const ErrorRail = ({
  error,
  onRetry,
  heading,
}: {
  error: unknown;
  onRetry: () => void;
  heading?: boolean;
}) => (
  <EmptyRail text={errorMessage(error)} heading={heading}>
    <Button label="Try again" onPress={onRetry} />
  </EmptyRail>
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
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: space.md,
        paddingHorizontal: space.md,
        paddingVertical: action ? 0 : space.md,
        backgroundColor: c.panel,
        borderRadius: 6,
      }}
    >
      <Icon name={icon} color={c.muted} />
      <Txt style={{ flex: 1, minWidth: 150, paddingVertical: action ? space.sm : 0 }}>{text}</Txt>
      {action ? (
        <TextLink label={action.label} spoken={action.spoken} onPress={action.onPress} />
      ) : null}
    </View>
  );
}
