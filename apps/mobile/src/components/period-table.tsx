import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { type PeriodTable, periodTableLabel } from '../lib/game-page';
import { useTheme } from '../theme';

// The period columns share the width (at least a fixed cell each, so they line up across rows); the
// total sits apart behind a hairline. The horizontal scroll takes a 4OT playoff game.
export function PeriodTableView({ table }: { table: PeriodTable }) {
  const t = useTheme();
  // Widths grow with the system font scale, so "137" and "DAL" still fit their columns.
  const { fontScale } = useWindowDimensions();
  const first = t.space.xl * 2 * fontScale;
  const cell = (t.space.xl + t.space.md) * fontScale;
  const last = table.labels.length - 1;
  const label = periodTableLabel(table);
  const line = (head: string, cells: string[], header: boolean) => {
    // The header row is all label; below it the team and totals columns are bold.
    const [plain, bold] = header ? [t.type.label, t.type.label] : [t.type.body, t.type.bodyStrong];
    const color = header ? t.colors.textMuted : t.colors.text;
    return (
      <View key={head} style={{ flexDirection: 'row' }}>
        <Text style={{ width: first, paddingVertical: t.space.xs, color, ...bold }}>{head}</Text>
        {cells.map((c, i) => (
          <Text
            // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
            key={i}
            style={{
              flex: 1,
              minWidth: cell,
              paddingVertical: t.space.xs,
              textAlign: 'center',
              ...(i === last
                ? { borderLeftWidth: t.layout.hairline, borderLeftColor: t.colors.border }
                : null),
              color,
              fontVariant: ['tabular-nums'],
              ...(i === last ? bold : plain),
            }}
          >
            {c}
          </Text>
        ))}
      </View>
    );
  };
  return (
    <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
      <View accessible accessibilityLabel={label} style={{ flexGrow: 1 }}>
        {line('', table.labels, true)}
        {table.rows.map((r) => line(r.abbrev, r.cells, false))}
      </View>
    </ScrollView>
  );
}
