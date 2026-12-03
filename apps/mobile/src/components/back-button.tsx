import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';
import { pressTint, useTheme } from '../theme';

// Back at a 48 dp target, the glyph `glyphX` from the container's start: Search's top row and the
// stack's back bar on web, so the same action has one size and role everywhere.
export function BackButton({ glyphX }: { glyphX: number }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      // A deep link has Today beneath it (the root layout's anchor), so Back lands on /.
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      style={(state) => ({
        width: t.layout.target,
        height: t.layout.target,
        marginLeft: glyphX - (t.layout.target - t.icon.bar) / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: t.radius.full,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Ionicons name="arrow-back" size={t.icon.bar} color={t.colors.text} />
    </Pressable>
  );
}
