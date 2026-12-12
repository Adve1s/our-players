import { Text, useWindowDimensions, View } from 'react-native';
import type { LogResult } from '../lib/player-page';
import { useTheme } from '../theme';

// A side's result, outlined: W in ink, L muted, both one size. Neither is filled: a solid W was the
// loudest shape on the screen and pulled the eye off the stats. `onPlate` sets it on a
// card's plate band; otherwise it sits on a box's surface. `small` drops its vertical padding, so it
// stands in a meta line (the player page's log) without making it taller.
export function ResultTag({
  mark,
  onPlate = false,
  small = false,
}: {
  mark: NonNullable<LogResult['mark']>;
  onPlate?: boolean;
  small?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const color =
    mark === 'W'
      ? onPlate
        ? t.colors.onPlate
        : t.colors.text
      : onPlate
        ? t.colors.onPlateMuted
        : t.colors.textMuted;
  return (
    <View
      aria-hidden
      style={{
        // A fixed width, so a W and an L line up the text after them on two-sided nights.
        width: t.layout.tag * Math.max(1, fontScale),
        alignItems: 'center',
        paddingVertical: small ? 0 : t.space.xs / 2,
        borderRadius: t.radius.tag,
        borderWidth: t.layout.hairline,
        borderColor: color,
      }}
    >
      <Text style={{ color, ...t.type.label }}>{mark}</Text>
    </View>
  );
}
