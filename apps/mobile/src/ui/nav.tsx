import { type Href, router, usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tint, useColors, useRoom } from '../theme';
import { layout, SIDE_RAIL, space } from '../tokens';
import { Icon, type IconName } from './button';
import { Txt } from './text';

const PLACES: { to: Href & string; label: string; icon: IconName; on: IconName }[] = [
  { to: '/', label: 'Nights', icon: 'shirt-outline', on: 'shirt' },
  { to: '/standings', label: 'Tables', icon: 'podium-outline', on: 'podium' },
  { to: '/search', label: 'Search', icon: 'search-outline', on: 'search' },
  { to: '/settings', label: 'Settings', icon: 'options-outline', on: 'options' },
];

// From however deep a page, one tap: the pages over the four places close, and the place is as it was left.
export function goTo(to: Href): void {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(to);
}
export const goHome = () => goTo('/');

const current = (path: string, to: string) =>
  path === to || (to === '/settings' && path === '/install');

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

// At the thumb on a phone. It clears Android's navigation bar for every page above it.
export function BottomBar() {
  const { tight } = useRoom();
  const c = useColors();
  const path = usePathname();
  const insets = useSafeAreaInsets();
  if (useKeyboardUp()) return null;
  return (
    <View
      role="navigation"
      style={{
        flexDirection: 'row',
        paddingBottom: insets.bottom,
        backgroundColor: c.panel,
        borderTopWidth: 1,
        borderTopColor: c.line,
      }}
    >
      {PLACES.map(({ to, label, icon, on }) => {
        const here = current(path, to);
        return (
          <Pressable
            key={to}
            accessibilityRole="link"
            aria-current={here ? 'page' : undefined}
            aria-selected={here}
            accessibilityLabel={label}
            onPress={() => goTo(to)}
            style={(state) => ({
              flex: 1,
              minHeight: 58,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: space.xs + 2,
              backgroundColor: tint(c, state),
            })}
          >
            <Icon name={here ? on : icon} size={23} color={here ? c.paint : c.muted} />
            <Txt
              v={here ? 'smallStrong' : 'small'}
              c={here ? 'paint' : 'muted'}
              numberOfLines={1}
              maxFontSizeMultiplier={1.4}
              style={tight ? { fontSize: 12 } : undefined}
            >
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SideRail() {
  const c = useColors();
  const path = usePathname();
  return (
    <View
      role="navigation"
      style={{
        width: SIDE_RAIL,
        paddingTop: space.xl,
        paddingHorizontal: space.md,
        gap: space.xs,
        backgroundColor: c.panel,
        borderRightWidth: 1,
        borderRightColor: c.line,
      }}
    >
      <Txt
        v="heading"
        c="paint"
        style={{ paddingHorizontal: space.md, marginBottom: space.lg, lineHeight: 30 }}
      >
        Our Players
      </Txt>
      {PLACES.map(({ to, label, icon, on }) => {
        const here = current(path, to);
        return (
          <Pressable
            key={to}
            accessibilityRole="link"
            aria-current={here ? 'page' : undefined}
            accessibilityLabel={label}
            onPress={() => goTo(to)}
            style={(state) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.md,
              minHeight: layout.target,
              paddingHorizontal: space.md,
              borderRadius: 6,
              backgroundColor: here ? c.paint : tint(c, state),
            })}
          >
            <Icon name={here ? on : icon} size={22} color={here ? c.onPaint : c.muted} />
            <Txt v="strong" c={here ? 'onPaint' : 'ink'}>
              {label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
