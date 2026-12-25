import { type Href, router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRiver } from '../state/river';
import { useDark, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Icon, type IconName } from './button';
import { Txt } from './text';

// Its own colours: it floats over every sky there is.
const LIGHT = {
  base: '#FFFBF1',
  ink: '#0C1F38',
  on: '#0C1F38',
  onInk: '#FFFBF1',
  edge: '#0C1F3833',
};
const DARK = {
  base: '#24436A',
  ink: '#F7F2E6',
  on: '#FFD37C',
  onInk: '#231703',
  edge: '#F7F2E640',
};
export const capsuleColors = { light: LIGHT, dark: DARK };

// Everything above it leaves this much room under its last line.
export const CAPSULE_ROOM = 104;

export const goHome = () => {
  if (router.canDismiss()) router.dismissTo('/');
  else router.replace('/');
};

function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setUp(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return up;
}

export function Capsule() {
  const c = useDark() ? DARK : LIGHT;
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const { width, tight, fontScale } = useRoom();
  // A small phone: a day's name still fits beside the two words, with less air and no calendar.
  const small = width / Math.max(1, Math.min(1.3, fontScale)) < 370;
  const label = useRiver((s) => s.label);
  const pick = useRiver((s) => s.pick);
  if (useKeyboardUp()) return null;
  const home = path === '/';
  const place = (icon: IconName, text: string, to: Href, here: boolean) => (
    <Pressable
      key={text}
      accessibilityRole="link"
      accessibilityLabel={text}
      aria-current={here ? 'page' : undefined}
      onPress={() => router.navigate(to)}
      style={({ pressed }) => [
        part,
        { backgroundColor: here ? c.on : pressed ? c.edge : undefined },
      ]}
    >
      <Icon name={icon} size={20} color={here ? c.onInk : c.ink} />
      {tight ? null : (
        <Txt v="strong" maxFontSizeMultiplier={1.3} style={{ color: here ? c.onInk : c.ink }}>
          {text}
        </Txt>
      )}
    </Pressable>
  );
  const part = {
    minHeight: layout.target,
    minWidth: layout.target,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: small && !tight ? space.sm + 2 : space.lg,
    borderRadius: 28,
  } as const;
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: insets.bottom + space.lg,
        alignItems: 'center',
        pointerEvents: 'box-none',
      }}
    >
      <View
        role="navigation"
        style={{
          flexDirection: 'row',
          padding: 5,
          gap: 2,
          borderRadius: 33,
          backgroundColor: c.base,
          borderWidth: 1,
          borderColor: c.edge,
          boxShadow: '0 6px 22px rgba(5, 14, 28, 0.32)',
        }}
      >
        <Pressable
          accessibilityRole={home ? 'button' : 'link'}
          accessibilityLabel={home ? `${label ?? 'Nights'}, choose another night` : 'Nights'}
          onPress={() => (home ? pick(true) : goHome())}
          style={({ pressed }) => [
            part,
            { backgroundColor: home ? c.on : pressed ? c.edge : undefined },
          ]}
        >
          {small && home ? null : (
            <Icon
              name={home ? 'calendar-outline' : 'moon-outline'}
              size={20}
              color={home ? c.onInk : c.ink}
            />
          )}
          {tight && !home ? null : (
            <Txt
              v="strong"
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              style={{ color: home ? c.onInk : c.ink }}
            >
              {home ? (label ?? 'Nights') : 'Nights'}
            </Txt>
          )}
        </Pressable>
        {place('podium-outline', 'Tables', '/standings', path === '/standings')}
        {place('search', 'Find', '/search', path === '/search')}
      </View>
    </View>
  );
}
