import { type KeyDownEvent, Platform } from 'react-native';

// Web: react-native-web presses only role="button" on Space, so a focused checkbox, switch or radio
// scrolled the page instead. Space runs the same action as Enter (once per press, not on key repeat).
// Native: no keyboard handler; TalkBack presses as before.
export function spaceKey(
  onPress: () => void,
  disabled = false,
): ((e: KeyDownEvent) => void) | undefined {
  if (Platform.OS !== 'web') return undefined;
  return (e) => {
    if (e.nativeEvent.key !== ' ') return;
    e.preventDefault();
    if (!disabled && !e.nativeEvent.repeat) onPress();
  };
}
