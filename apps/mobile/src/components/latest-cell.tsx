import Ionicons from '@expo/vector-icons/Ionicons';
import { localDate } from '@our-players/shared';
import { Pressable, Text, View } from 'react-native';
import { pillLabel } from '../lib/format';
import { pressTint, useTheme } from '../theme';

// The day dock's last cell, shaped like a day ("Latest" over its date) so it reads as one more stop in
// the strip; Today renders it only off the latest day. Its chevron points the way it goes: back from a
// later day, forward from an earlier one. It answers to "Latest" plus the day, for voice control.
export function LatestCell({
  date,
  shown,
  onPress,
}: {
  date: string;
  shown: string;
  onPress: () => void;
}) {
  const t = useTheme();
  const { text, back } = pillLabel(shown, date, localDate(new Date()));
  const chevron = (name: 'chevron-back' | 'chevron-forward') => (
    <Ionicons name={name} size={t.icon.inline} color={t.colors.textMuted} />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      onPress={onPress}
      style={(state) => ({
        minWidth: t.layout.target + t.space.sm,
        alignItems: 'center',
        paddingHorizontal: t.space.xs,
        // A button, not a day: the divider keeps it out of the days it would otherwise read as.
        borderLeftWidth: t.layout.hairline,
        borderLeftColor: t.colors.border,
        backgroundColor: pressTint(t, state),
      })}
    >
      {/* The days' indicator slot, kept empty so the two lines sit level with theirs. */}
      <View style={{ height: t.layout.markBar }} />
      <Text style={{ color: t.colors.textMuted, paddingTop: t.space.sm, ...t.type.label }}>
        Latest
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: t.space.sm }}>
        {back ? chevron('chevron-back') : null}
        <Text style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type.heading }}>
          {Number(date.slice(8))}
        </Text>
        {back ? null : chevron('chevron-forward')}
      </View>
    </Pressable>
  );
}
