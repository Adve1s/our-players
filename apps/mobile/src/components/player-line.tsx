import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import type { Column } from '../lib/stat-table';
import { useTheme } from '../theme';

// One of your players in a game: the name, then his numbers as tiles (value large, label under), or
// a note (DNP, not in lineup). The whole row is one button for the screen reader.
export function PlayerLine({
  title,
  caption,
  columns,
  values,
  note,
  label,
  onPress,
  divider = false,
}: {
  title: string;
  caption?: string;
  columns: Column[] | null;
  values: string[] | null;
  note: string | null;
  label: string;
  onPress: () => void;
  divider?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: t.layout.target,
        justifyContent: 'center',
        gap: t.space.sm,
        paddingVertical: t.space.md,
        borderTopWidth: divider ? t.layout.hairline : 0,
        borderTopColor: t.colors.border,
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <View>
        <Text style={{ color: t.colors.text, ...t.type.heading }}>{title}</Text>
        {caption ? (
          <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{caption}</Text>
        ) : null}
      </View>
      {values && columns ? (
        // Tiles share the width and wrap onto a second line when a large font needs it.
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: t.space.md,
            rowGap: t.space.sm,
          }}
        >
          {values.map((value, i) => (
            <View
              // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
              key={i}
              style={{ flexGrow: 1, minWidth: t.layout.statTile * Math.max(1, fontScale) }}
            >
              <Text style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type.stat }}>
                {value}
              </Text>
              <Text style={{ color: t.colors.textMuted, ...t.type.label }}>
                {columns[i]?.label}
              </Text>
            </View>
          ))}
        </View>
      ) : note ? (
        <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{note}</Text>
      ) : null}
    </Pressable>
  );
}
