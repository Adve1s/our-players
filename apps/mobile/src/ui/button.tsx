import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, View, type ViewStyle } from 'react-native';
import { tint, useColors, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Txt } from './text';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({
  name,
  size = 20,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const c = useColors();
  const { fontScale } = useRoom();
  // Grows with the text beside it, to a point.
  return (
    <Ionicons
      aria-hidden
      name={name}
      size={size * Math.min(1.6, Math.max(1, fontScale))}
      color={color ?? c.ink}
    />
  );
}

// Anything tapped that isn't a filled button: a tint under it on press, a full target.
export function Tap({
  style,
  children,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={(state) => [{ borderRadius: 10 }, style, { backgroundColor: tint(c, state) }]}
    >
      {children}
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  color,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
}) {
  return (
    <Tap
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={{
        width: layout.target,
        height: layout.target,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : 1,
      }}
    >
      <Icon name={icon} size={24} color={color} />
    </Tap>
  );
}

export function Button({
  label,
  onPress,
  quiet = false,
}: {
  label: string;
  onPress: () => void;
  quiet?: boolean;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={(state) => ({
        minHeight: layout.target,
        justifyContent: 'center',
        paddingHorizontal: space.lg,
        paddingVertical: space.sm,
        borderRadius: 26,
        borderWidth: 2,
        borderColor: c.paint,
        backgroundColor: quiet ? tint(c, state) : c.paint,
        opacity: state.pressed && !quiet ? 0.8 : 1,
      })}
    >
      <Txt v="strong" c={quiet ? 'paint' : 'onPaint'} style={{ textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

// A line of text that leads somewhere, underlined as links are, in a full-height target.
export function TextLink({
  label,
  to,
  onPress,
  spoken,
  align = 'flex-start',
  v = 'strong',
}: {
  label: string;
  to?: Href;
  onPress?: () => void;
  spoken?: string;
  align?: 'flex-start' | 'center';
  v?: 'strong' | 'smallStrong';
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="link"
      accessibilityLabel={spoken ?? label}
      onPress={onPress ?? (() => to && router.push(to))}
      style={{
        minHeight: layout.target,
        justifyContent: 'center',
        alignSelf: align,
        paddingHorizontal: space.xs,
        marginHorizontal: -space.xs,
      }}
    >
      <View>
        <Txt
          v={v}
          c="paint"
          style={{
            textAlign: align === 'center' ? 'center' : 'left',
            textDecorationLine: 'underline',
            textDecorationColor: c.line,
          }}
        >
          {label}
        </Txt>
      </View>
    </Tap>
  );
}
