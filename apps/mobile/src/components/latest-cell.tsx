import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';
import { monthDay, pillLabel } from '../lib/format';
import { pressTint, useTheme } from '../theme';

// The day dock's last cell: "Latest" over the month and day ("Mar 23"), so it never reads as a day of
// the strip's month or repeats a day number beside it. Today renders it only off the latest day. Its
// chevron points the way it goes: back from a later day, forward from an earlier one. Its name starts
// with the words it shows, for voice control. It is as wide as its text; the days share what's left.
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
  const { text, back } = pillLabel(shown, date);
  const chevron = (name: 'chevron-back' | 'chevron-forward') => (
    <Ionicons name={name} size={t.icon.inline} color={t.colors.textMuted} />
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      onPress={onPress}
      style={(state) => ({
        minWidth: t.layout.target,
        alignItems: 'center',
        paddingHorizontal: t.space.sm,
        // A button, not a day: the divider keeps it out of the days it would otherwise read as.
        borderLeftWidth: t.layout.hairline,
        borderLeftColor: t.colors.border,
        backgroundColor: pressTint(t, state),
      })}
    >
      {/* The days' indicator slot, kept empty so "Latest" sits level with their weekdays. */}
      <View style={{ height: t.layout.markBar }} />
      {/* The chevron on the short line, so the cell is only as wide as the date and the days keep
          their room (7 at 412 dp, 5 at 320). */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: t.space.xs }}>
        {back ? chevron('chevron-back') : null}
        <Text style={{ color: t.colors.textMuted, ...t.type.label }}>Latest</Text>
        {back ? null : chevron('chevron-forward')}
      </View>
      {/* The days' dot row under their numbers, so the date stays level with them. */}
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          paddingBottom: t.space.xs + t.layout.dayDot + t.layout.dayDotGap,
        }}
      >
        <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{monthDay(date)}</Text>
      </View>
    </Pressable>
  );
}
