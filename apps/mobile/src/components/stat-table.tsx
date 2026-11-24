import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import { type Column, columnWidth, leadWidth } from '../lib/stat-table';
import { pressTint, useRowPress, useTheme } from '../theme';

export type StatTableRow = {
  key: string;
  lead: ReactNode;
  values: string[] | null;
  text?: string;
  label: string;
  onPress: () => void;
  marked?: boolean;
};

// Side by side, the name keeps at least this share of the width (it wraps); past that the table
// switches to the box score's layout: names fixed, stats scrolling.
const NAME_SHARE = 0.3;

// One header row over the rows of one stat kind; each row is a single button for the screen reader.
// `scroll` (the box score) keeps the names fixed and scrolls every stat column; it runs edge to edge
// in its box and insets the names itself, so the mark bar sits on the box edge and never scrolls away.
// Without `scroll` the table sits in a box padded `lg`; when its columns crowd the names it takes the
// same layout, stretched over that padding.
// `chevron` (side by side only) ends each row with a ›, as rows that open another page.
export function StatTable({
  columns,
  rows,
  scroll = false,
  chevron = false,
}: {
  columns: Column[] | null;
  rows: StatTableRow[];
  scroll?: boolean;
  chevron?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // null until the first layout: side by side until then.
  const [width, setWidth] = useState<number | null>(null);
  // Scrolling, a name lives outside its stat row, so each stat row takes its name's measured height.
  const [heights, setHeights] = useState<Record<string, number>>({});
  // Columns past the right edge: the fade there says the table scrolls.
  const [more, setMore] = useState(false);
  // A ref, not state: layout, content size and scroll can all land before the next render.
  const view = useRef({ x: 0, width: 0, content: 0 });
  const track = (next: Partial<typeof view.current>) => {
    const v = Object.assign(view.current, next);
    setMore(v.content - v.x - v.width > 1);
  };
  const measure = (key: string) => (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setHeights((hs) => (hs[key] === h ? hs : { ...hs, [key]: h }));
  };
  // Over a washed row too: the tint replaces the wash while pressed, then the wash comes back.
  const tint = (state: { pressed: boolean }) => {
    const color = pressTint(t, state);
    return color ? { backgroundColor: color } : null;
  };
  const rowTint = (key: string) => {
    const color = shared.tint(key);
    return color ? { backgroundColor: color } : null;
  };
  // A scrolling row's name and stats are two Pressables; they press and hover as one.
  const shared = useRowPress(t);
  const widths = columns?.map((c) => columnWidth(c.wide, fontScale)) ?? [];
  const gap = t.layout.statGap;
  const total = widths.reduce((sum, w) => sum + w, 0) + gap * Math.max(0, widths.length - 1);
  // The chevron's room (its icon and gap) counts against the name's share too.
  const trail = chevron ? t.icon.inline + t.space.xs : 0;
  const crowded =
    !scroll && width !== null && width * NAME_SHARE + t.space.md + total + trail > width;
  // The fixed layout runs edge to edge; a crowded table measures inside its box's padding.
  const edge = width === null ? null : crowded ? width + 2 * t.space.lg : width;
  const cell = (i: number, value: string, color: string, type: TextStyle) => (
    <Text
      key={i}
      style={{
        width: widths[i],
        textAlign: 'right',
        color,
        fontVariant: ['tabular-nums'],
        ...type,
      }}
    >
      {value}
    </Text>
  );
  let content: ReactNode;
  if (scroll || crowded) {
    const lines = rows.filter((row) => row.values !== null);
    const lead = leadWidth(edge, fontScale);
    const rule = { borderTopWidth: t.layout.hairline, borderTopColor: t.colors.border };
    // Your player: the amber bar and a wash across the whole row, so he stands out in a long box.
    const wash = (marked?: boolean) => (marked ? { backgroundColor: t.colors.accentWash } : null);
    const inset = (marked?: boolean) =>
      marked
        ? {
            borderLeftWidth: t.layout.markBar,
            borderLeftColor: t.colors.accent,
            paddingLeft: t.space.lg - t.layout.markBar,
            ...wash(marked),
          }
        : { paddingLeft: t.space.lg };
    // The padding sits inside each row, so its rule meets the name's rule.
    const statRow = {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap,
      paddingRight: t.space.lg,
    } as const;
    content = (
      <View style={crowded ? { marginHorizontal: -t.space.lg } : undefined}>
        {lines.length > 0 ? (
          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                width: lead,
                borderRightWidth: t.layout.hairline,
                borderRightColor: t.colors.border,
              }}
            >
              <View style={{ height: heights[''] }} />
              {lines.map((row) => (
                <Pressable
                  key={row.key}
                  accessibilityRole="button"
                  accessibilityLabel={row.label}
                  onPress={row.onPress}
                  {...shared.handlers(row.key)}
                  onLayout={measure(row.key)}
                  style={[
                    rule,
                    inset(row.marked),
                    {
                      minHeight: t.layout.target,
                      justifyContent: 'center',
                      paddingVertical: t.space.xs,
                      paddingRight: t.space.sm,
                    },
                    rowTint(row.key),
                  ]}
                >
                  {row.lead}
                </Pressable>
              ))}
            </View>
            {/* Header and values scroll together; on a wide screen the columns sit right, as on Today. */}
            <View style={{ flex: 1 }}>
              <ScrollView
                horizontal
                style={{ flex: 1 }}
                contentContainerStyle={{ flexGrow: 1 }}
                scrollEventThrottle={16}
                onScroll={(e) => track({ x: e.nativeEvent.contentOffset.x })}
                onLayout={(e) => track({ width: e.nativeEvent.layout.width })}
                onContentSizeChange={(w) => track({ content: w })}
              >
                <View style={{ flexGrow: 1 }}>
                  {columns ? (
                    <View onLayout={measure('')} style={[statRow, { paddingVertical: t.space.xs }]}>
                      {columns.map((c, i) => cell(i, c.label, t.colors.textMuted, t.type.label))}
                    </View>
                  ) : null}
                  {lines.map((row) => (
                    // The same row's other half: it opens the player too, but the name is its one
                    // screen-reader and keyboard stop.
                    <Pressable
                      key={row.key}
                      accessible={false}
                      // react-native-web makes every Pressable a tab stop unless told otherwise.
                      tabIndex={-1}
                      aria-hidden
                      importantForAccessibility="no-hide-descendants"
                      onPress={row.onPress}
                      {...shared.handlers(row.key)}
                      style={[
                        rule,
                        statRow,
                        wash(row.marked),
                        { height: heights[row.key], minHeight: t.layout.target },
                        rowTint(row.key),
                      ]}
                    >
                      {row.values?.map((v, i) =>
                        cell(
                          i,
                          v,
                          t.colors.text,
                          columns?.[i]?.strong ? t.type.bodyStrong : t.type.body,
                        ),
                      )}
                    </Pressable>
                  ))}
                </View>
              </ScrollView>
              {more ? (
                // Each row fades from its own background, so a washed row keeps its wash at the edge.
                <View
                  style={{
                    pointerEvents: 'none',
                    position: 'absolute',
                    top: 0,
                    right: 0,
                  }}
                >
                  {[{ key: '', marked: false }, ...lines].map((row) => (
                    <View key={row.key} style={{ height: heights[row.key], flexDirection: 'row' }}>
                      {Array.from({ length: t.layout.fadeSteps }, (_, i) => (
                        <View
                          // biome-ignore lint/suspicious/noArrayIndexKey: the steps never reorder.
                          key={i}
                          style={{
                            width: t.layout.fade / t.layout.fadeSteps,
                            backgroundColor: row.marked ? t.colors.accentWash : t.colors.surface,
                            opacity: (i + 1) / t.layout.fadeSteps,
                          }}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
        {/* A text row has no stat cells: its name sits in the same fixed column, its text spans the rest. */}
        {rows
          .filter((row) => row.values === null)
          .map((row) => (
            <Pressable
              key={row.key}
              accessibilityRole="button"
              accessibilityLabel={row.label}
              onPress={row.onPress}
              style={(state) => [
                rule,
                wash(row.marked),
                { flexDirection: 'row', minHeight: t.layout.target },
                tint(state),
              ]}
            >
              <View
                style={[
                  inset(row.marked),
                  {
                    width: lead,
                    justifyContent: 'center',
                    paddingVertical: t.space.xs,
                    paddingRight: t.space.sm,
                    borderRightWidth: t.layout.hairline,
                    borderRightColor: t.colors.border,
                  },
                ]}
              >
                {row.lead}
              </View>
              <Text
                style={{
                  flex: 1,
                  alignSelf: 'center',
                  paddingHorizontal: t.space.md,
                  color: t.colors.textMuted,
                  ...t.type.body,
                }}
              >
                {row.text}
              </Text>
            </Pressable>
          ))}
      </View>
    );
  } else {
    content = (
      <>
        {columns ? (
          <View style={{ flexDirection: 'row', paddingTop: t.space.xs }}>
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', gap }}>
              {columns.map((c, i) => cell(i, c.label, t.colors.textMuted, t.type.label))}
            </View>
            {chevron ? <View style={{ width: t.icon.inline + t.space.xs }} /> : null}
          </View>
        ) : null}
        {rows.map((row) => (
          <Pressable
            key={row.key}
            accessibilityRole="button"
            accessibilityLabel={row.label}
            onPress={row.onPress}
            style={(state) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.space.md,
                // A name wrapped onto two lines keeps some air above and below.
                paddingVertical: t.space.xs,
                minHeight: t.layout.target,
                // The press tint reaches a little past the text; the content keeps its place.
                marginHorizontal: -t.space.sm,
                paddingHorizontal: t.space.sm,
                borderRadius: t.radius.control,
              },
              row.marked && {
                borderLeftWidth: t.layout.markBar,
                borderLeftColor: t.colors.accent,
                paddingLeft: t.space.sm,
                marginLeft: -(t.space.sm + t.layout.markBar),
              },
              tint(state),
            ]}
          >
            {/* A text row lets name and text share the width; a stat row gives the name what the columns leave. */}
            <View style={row.values ? { flex: 1 } : { flexShrink: 1 }}>{row.lead}</View>
            {row.values ? (
              <View style={{ flexDirection: 'row', gap }}>
                {row.values.map((v, i) =>
                  cell(i, v, t.colors.text, columns?.[i]?.strong ? t.type.bodyStrong : t.type.body),
                )}
              </View>
            ) : (
              <Text
                style={{
                  flexGrow: 1,
                  flexShrink: 1,
                  textAlign: 'right',
                  color: t.colors.textMuted,
                  ...t.type.body,
                }}
              >
                {row.text}
              </Text>
            )}
            {chevron ? (
              <Ionicons
                name="chevron-forward"
                size={t.icon.inline}
                color={t.colors.textMuted}
                style={{ marginLeft: -t.space.sm }}
              />
            ) : null}
          </Pressable>
        ))}
      </>
    );
  }
  return <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>{content}</View>;
}
