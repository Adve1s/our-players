import type { League } from '@our-players/shared';
import { useState } from 'react';
import { ScrollView, Text, type TextStyle, useWindowDimensions, View } from 'react-native';
import { type PeriodTable, periodTableLabel } from '../lib/game-page';
import { laidOut } from '../lib/laid-out';
import { columnStarts, cutMask } from '../lib/stat-table';
import { useTheme } from '../theme';
import { MoreHint } from './stat-table';

// The period columns share the width (at least a fixed cell each, so they line up across rows); the
// total sits apart behind a hairline. The team and total columns stay put and only the periods scroll,
// so a 4OT playoff game or a large font never pushes the total off screen; the box score's › says
// there are more periods.
export function PeriodTableView({ table, league }: { table: PeriodTable; league: League }) {
  const t = useTheme();
  // Widths grow with the system font scale, so "137" and "DAL" still fit their columns.
  const { fontScale } = useWindowDimensions();
  const first = t.space.xl * 2 * fontScale;
  const cell = (t.space.xl + t.space.md) * fontScale;
  // The periods pane's scroll offset and width, for the box score's veil over cut columns.
  const [view, setView] = useState({ x: 0, width: 0 });
  const track = (next: Partial<typeof view>) =>
    setView((v) =>
      (next.x ?? v.x) === v.x && (next.width ?? v.width) === v.width ? v : { ...v, ...next },
    );
  const periods = table.labels.length - 1;
  // Scrolling, every period is at its minimum width; fitting, the mask is 0 whatever they stretch to.
  const widths = Array.from({ length: periods }, () => cell);
  const mask = view.width > 0 ? cutMask(widths, 0, view.x, view.width, t.icon.inline) : 0;
  const lines = [
    // The header row is all label, its team cell an empty line of it; below it the team and totals
    // columns are bold.
    { key: 'head', head: ' ', cells: table.labels, header: true },
    ...table.rows.map((r) => ({ key: r.abbrev, head: r.abbrev, cells: r.cells, header: false })),
  ];
  const text = (
    key: string | number,
    value: string,
    header: boolean,
    bold: boolean,
    style: TextStyle,
  ) => {
    const type = header ? t.type.label : bold ? t.type.bodyStrong : t.type.body;
    return (
      <Text
        key={key}
        style={{
          paddingVertical: t.space.xs,
          color: header ? t.colors.textMuted : t.colors.text,
          fontVariant: ['tabular-nums'],
          ...style,
          ...type,
        }}
      >
        {value}
      </Text>
    );
  };
  return (
    // One stop for the screen reader, each number with its period; the columns are only the look.
    <View
      accessible
      accessibilityLabel={periodTableLabel(table, league)}
      style={{ flexDirection: 'row' }}
    >
      <View style={{ width: first }}>
        {lines.map((l) => text(l.key, l.head, l.header, true, {}))}
      </View>
      {/* The periods get their share of the row as the total gets its own: equal cells when they fit. */}
      <View style={{ flex: periods }} onLayout={laidOut((l) => track({ width: l.width }))}>
        <ScrollView
          horizontal
          contentContainerStyle={{ flexGrow: 1 }}
          scrollEventThrottle={16}
          snapToOffsets={columnStarts(widths, 0)}
          decelerationRate="fast"
          onScroll={(e) => track({ x: e.nativeEvent.contentOffset.x })}
        >
          <View style={{ flexGrow: 1 }}>
            {lines.map((l) => (
              <View key={l.key} style={{ flexDirection: 'row' }}>
                {l.cells
                  .slice(0, periods)
                  .map((c, i) =>
                    text(i, c, l.header, false, { flex: 1, minWidth: cell, textAlign: 'center' }),
                  )}
              </View>
            ))}
          </View>
        </ScrollView>
        {mask > 0 ? (
          // Veils the cut periods down the whole table, with the › in the header row.
          <View
            style={{
              pointerEvents: 'none',
              position: 'absolute',
              top: 0,
              bottom: 0,
              right: 0,
              width: mask,
            }}
          >
            <MoreHint />
            <View
              style={{ flex: 1, backgroundColor: t.colors.background, opacity: t.opacity.veil }}
            />
          </View>
        ) : null}
      </View>
      <View
        style={{
          flex: 1,
          minWidth: cell,
          borderLeftWidth: t.layout.hairline,
          borderLeftColor: t.colors.rule,
        }}
      >
        {lines.map((l) =>
          text(l.key, l.cells[periods] ?? '', l.header, true, { textAlign: 'center' }),
        )}
      </View>
    </View>
  );
}
