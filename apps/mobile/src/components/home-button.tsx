import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { pressTint, useTheme } from '../theme';

// Home in one tap however deep the pages go (standings › team › player › game › …). It closes them all, so Today is
// as you left it, on its day; a page with nothing under it is replaced.
export const goHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));

// Beside Back in the stack's bar, the same place on every page.
export function HomeButton() {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go to Today"
      onPress={goHome}
      style={(state) => ({
        width: t.layout.target,
        height: t.layout.target,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: t.radius.full,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Ionicons name="home-outline" size={t.icon.bar} color={t.colors.text} />
    </Pressable>
  );
}
