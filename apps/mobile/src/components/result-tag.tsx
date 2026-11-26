import { Text, useWindowDimensions, View } from 'react-native';
import type { LogResult } from '../lib/player-page';
import { useTheme } from '../theme';

// A side's result: W filled in ink, L outlined and muted, both one size. `onPlate` sets it on a
// card's plate band; otherwise it sits on a box's surface. `small` drops its vertical padding, so it
// stands in a meta line (the player page's log) without making it taller. `quiet` (Search's older or
// hidden rows) outlines a W as an L, so a quiet row's tag isn't its heaviest mark. Its row's label says
// it in words.
export function ResultTag({
  mark,
  onPlate = false,
  small = false,
  quiet = false,
}: {
  mark: NonNullable<LogResult['mark']>;
  onPlate?: boolean;
  small?: boolean;
  quiet?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [ink, ground, muted] = onPlate
    ? [t.colors.onPlate, t.colors.plate, t.colors.onPlateMuted]
    : [t.colors.text, t.colors.surface, t.colors.textMuted];
  const win = mark === 'W' && !quiet;
  return (
    <View
      aria-hidden
      style={{
        // A fixed width, so a filled W and an outlined L line up the text after them on two-sided nights.
        width: t.layout.tag * Math.max(1, fontScale),
        alignItems: 'center',
        paddingVertical: small ? 0 : t.space.xs / 2,
        borderRadius: t.radius.tag,
        borderWidth: t.layout.hairline,
        borderColor: win ? ink : muted,
        backgroundColor: win ? ink : undefined,
      }}
    >
      <Text style={{ color: win ? ground : muted, ...t.type.label }}>{mark}</Text>
    </View>
  );
}
