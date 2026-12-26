import { router } from 'expo-router';
import { useTheme } from '../theme';
import { IconButton } from './icon-button';

// Back, its glyph `glyphX` from the container's start: Search's top row and the stack's back bar on web, so the
// same action has one size and role everywhere.
export function BackButton({ glyphX }: { glyphX: number }) {
  const t = useTheme();
  return (
    <IconButton
      icon="arrow-back"
      label="Go back"
      // A deep link has Today beneath it (the root layout's anchor), so Back lands on /.
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      marginLeft={glyphX - (t.layout.target - t.icon.bar) / 2}
    />
  );
}
