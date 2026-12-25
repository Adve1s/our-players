import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment, type ReactNode, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import { laidOut } from '../lib/laid-out';
import {
  type Column,
  columnStarts,
  columnWidth,
  cutMask,
  fitGap,
  leadWidth,
} from '../lib/stat-table';
import { pressTint, useRowPress, useTheme } from '../theme';
import { Measure } from './measure';

// One empty line of header type: a header cell with no text of its own gets the stats header's height.
function LabelStrut() {
  const t = useTheme();
  return (
    <Text aria-hidden importantForAccessibility="no" style={t.type.label}>
      {' '}
    </Text>
  );
}

// The scroll hint's header cell, over the cut columns' veil: a › at the pane's right edge (or …),
// in one line of header type so it sits in the header row. Only the icon's own room hides the label under it.
export function MoreHint({ minHeight, dots = false }: { minHeight?: number; dots?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        minHeight,
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingVertical: t.space.xs,
      }}
    >
      <View
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: t.colors.background,
          opacity: t.opacity.veil,
        }}
      />
      <LabelStrut />
      <Ionicons
        name={dots ? 'ellipsis-horizontal' : 'chevron-forward'}
        size={t.icon.inline}
        color={t.colors.textMuted}
        style={{ position: 'absolute', backgroundColor: t.colors.background }}
      />
    </View>
  );
}

export type StatTableRow = {
  key: string;
  lead: ReactNode;
  values: string[] | null;
  text?: string;
  label: string;
  onPress: () => void;
  marked?: boolean;
  // A heavier line above this row (the standings' playoff line).
  cut?: boolean;
};

// Side by side, the name keeps at least this share of the width (it wraps); past that the table
// switches to the box score's layout: names fixed, stats scrolling. Just under 0.3, so a hockey log row
// ("Mon, Mar 16" over "W 7–2 @ COL") stays side by side with its chevron on a 412 dp phone, as
// basketball's does.
const NAME_SHARE = 0.28;

// One header row over the rows of one stat kind; each row is a single button for the screen reader.
// `scroll` (the box score) keeps the names fixed and scrolls every stat column. Printed on the page, the
// table, its rules and a marked row's wash keep to the section's edges: the names start on the heading's
// text, and the mark bar sits on that edge, its name just after it, so the bar never scrolls away.
// Without `scroll` the table sits side by side; when its columns crowd the names it takes the same layout
// within the same edges.
// Scrolling, a column cut at the pane's right edge shows faint, so half a number doesn't read as a whole one
// and the column doesn't pop in once it fits: a table that overflows by less than its gaps narrows them and
// fits; otherwise the columns past the last whole one are under a veil, a › in the header
// says there are more, and on Android the scroll snaps to a column's edge.
// `chevron` ends each row with a ›, as rows that open another page; crowded, it gets a column of its own
// outside the scroller, so it stays on the row's right end. `title` names the group in the header's
// name cell ("Goalies"); `ruled` (scrolling only) draws a rule above the header, for a group
// under another in one box.
export function StatTable({
  columns,
  rows,
  scroll = false,
  chevron = false,
  title,
  ruled = false,
  heading = false,
}: {
  columns: Column[] | null;
  rows: StatTableRow[];
  scroll?: boolean;
  chevron?: boolean;
  title?: string;
  ruled?: boolean;
  // The title is a section's heading (a division), not a group's label within one.
  heading?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // null until the first layout: side by side until then.
  const [width, setWidth] = useState<number | null>(null);
  // Scrolling, a name lives outside its stat row, so each stat row takes its name's measured height.
  const [heights, setHeights] = useState<Record<string, number>>({});
  // The marked names' own widths.
  const [leads, setLeads] = useState<Record<string, number>>({});
  // The stats pane's scroll offset and width. The mask is derived in render, so it always uses the gap
  // the columns are drawn with (the gap changes once the table's width is known).
  const [view, setView] = useState({ x: 0, width: 0 });
  const measure = (key: string) =>
    laidOut(({ height: h }) => setHeights((hs) => (hs[key] === h ? hs : { ...hs, [key]: h })));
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
  const total =
    widths.reduce((sum, w) => sum + w, 0) + t.layout.statGap * Math.max(0, widths.length - 1);
  // The chevron's room (its icon and gap) counts against the name's share too.
  const trail = chevron ? t.icon.inline + t.space.xs : 0;
  const crowded =
    !scroll && width !== null && width * NAME_SHARE + t.space.md + total + trail > width;
  const edge = width;
  // The name column as it was when it reached `lg` past the section on each side and inset its names
  // by as much: the same room for names, now from the section's edge.
  // A box score widens it so a marked row's name (yours) stays on one line beside its bar.
  const marked = scroll ? rows.filter((row) => row.marked) : [];
  const names = Math.max(0, ...marked.map((row) => leads[row.key] ?? 0));
  const beside = t.layout.markBar + 2 * t.space.sm + t.layout.hairline;
  const lead =
    leadWidth(
      edge === null ? null : edge + 2 * t.space.lg,
      fontScale,
      // A dp of slack for Android's rounding.
      names > 0 ? names + beside + 1 + t.space.lg : 0,
    ) - t.space.lg;
  // The › hint's room at the pane's right edge: the icon alone, its glyph's own side bearing is the air.
  const hint = t.icon.inline;
  // Crowded, the row's own › ends on the section's right edge, beside the pane; the stats keep `sm` from
  // the pane's edge (and a marked row's wash).
  const end = crowded && chevron ? t.icon.inline : 0;
  const pad = t.space.sm;
  // The stats pane: what the name column leaves of the edge until it is measured. The gap and the mask
  // both use this one width, so a column the gap brings in is never masked.
  const pane = view.width > 0 ? view.width : edge === null ? 0 : edge - lead - end;
  const gap =
    (scroll || crowded) && pane > 0
      ? fitGap(widths, t.layout.statGap, t.layout.statGapMin, pane, pad, hint)
      : t.layout.statGap;
  // The same values keep the same object, so a repeated layout doesn't render again.
  const track = (next: Partial<typeof view>) =>
    setView((v) =>
      (next.x ?? v.x) === v.x && (next.width ?? v.width) === v.width ? v : { ...v, ...next },
    );
  // How much of the pane's right edge covers cut columns; > 0 says the table scrolls.
  const mask = pane > 0 ? cutMask(widths, gap, view.x, pane, hint) : 0;
  // A zero steps back, as on Today's cards: in a box score most of the numbers are zeros.
  const ink = (value: string) => (value === '0' ? t.colors.textMuted : t.colors.text);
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
  const titleText = title ? (
    <Text
      numberOfLines={1}
      accessibilityRole={heading ? 'header' : undefined}
      {...(heading ? { 'aria-level': 3 } : {})}
      style={
        heading
          ? { color: t.colors.text, ...t.type.heading }
          : { color: t.colors.textMuted, ...t.type.label }
      }
    >
      {title}
    </Text>
  ) : null;
  let content: ReactNode;
  if (scroll || crowded) {
    // Among stat rows (a log's DNP) a text row keeps its place in the columns, its text over the stat
    // columns as one merged cell; text rows alone (a box score's group) take the full-width rows below.
    const lines = rows.some((row) => row.values !== null) ? rows : [];
    // Between two washed rows the hairline would vanish into the wash; a line of the page keeps them apart.
    const rule = ({ marked, cut }: Partial<StatTableRow> = {}) => ({
      borderTopWidth: cut ? 2 * t.layout.hairline : t.layout.hairline,
      borderTopColor: cut ? t.colors.textMuted : marked ? t.colors.background : t.colors.rule,
    });
    // Your player: the amber bar and a wash across the whole row, so he stands out in a long box.
    const wash = (marked?: boolean) => (marked ? { backgroundColor: t.colors.accentWash } : null);
    const inset = (marked?: boolean) =>
      marked
        ? {
            borderLeftWidth: t.layout.markBar,
            borderLeftColor: t.colors.accent,
            paddingLeft: t.space.sm,
            ...wash(marked),
          }
        : null;
    // The padding sits inside each row, so its rule meets the name's rule.
    const statRow = {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      alignItems: 'center',
      gap,
      paddingRight: pad,
    } as const;
    // The row's ›, in the same box padding where the column of them stands.
    const endChevron = (
      <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
    );
    // The name column's header cell: the group's title, or an empty line of header type. As tall as
    // the stats header on its own (the same type and padding), so the first frame, before anything is
    // measured, already lines each name up with its stats.
    const headerCell = (
      <View
        style={{
          minHeight: heights[''],
          justifyContent: 'center',
          paddingVertical: t.space.xs,
        }}
      >
        {titleText ?? <LabelStrut />}
      </View>
    );
    content = (
      // A group after the first in its box starts at a rule, as its rows do.
      <View style={ruled ? rule() : null}>
        {lines.length > 0 ? (
          <View style={{ flexDirection: 'row' }}>
            <View
              style={{
                width: lead,
                borderRightWidth: t.layout.hairline,
                borderRightColor: t.colors.rule,
              }}
            >
              {headerCell}
              {lines.map((row) => (
                <Pressable
                  key={row.key}
                  accessibilityRole="button"
                  accessibilityLabel={row.label}
                  onPress={row.onPress}
                  {...shared.handlers(row.key)}
                  onLayout={measure(row.key)}
                  style={[
                    rule(row),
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
            {/* Header and values scroll together; on a wide screen the columns sit right, as on Today.
                Measured here, not on the scroller: the scroller ends a hairline short under a mask that
                reaches the edge, and measuring that trim masked the last column the gap brought in. */}
            <View style={{ flex: 1 }} onLayout={laidOut((l) => track({ width: l.width }))}>
              {/* Not drawn until the box is measured: a first frame at the default gap showed cut columns. */}
              {pane > 0 ? (
                <ScrollView
                  horizontal
                  // Under the card's rounded corner Chrome antialiases each layer's clip on its own, so a cut
                  // header bled a sliver past the mask; ending a hairline short keeps it fully covered.
                  style={{ flex: 1, marginRight: mask > 0 ? t.layout.hairline : 0 }}
                  contentContainerStyle={{ flexGrow: 1 }}
                  scrollEventThrottle={16}
                  snapToOffsets={columnStarts(widths, gap)}
                  decelerationRate="fast"
                  onScroll={(e) => track({ x: e.nativeEvent.contentOffset.x })}
                >
                  <View style={{ flexGrow: 1 }}>
                    {columns ? (
                      <View
                        onLayout={measure('')}
                        style={[statRow, { paddingVertical: t.space.xs }]}
                      >
                        {columns.map((c, i) => cell(i, c.label, t.colors.textMuted, t.type.label))}
                      </View>
                    ) : null}
                    {lines.map((row) => (
                      // The same row's other half: it opens the player too, but the name is its one
                      // screen-reader and keyboard stop.
                      <Pressable
                        key={row.key}
                        accessibilityLabel={row.label}
                        accessible={false}
                        // react-native-web makes every Pressable a tab stop unless told otherwise.
                        tabIndex={-1}
                        aria-hidden
                        importantForAccessibility="no-hide-descendants"
                        onPress={row.onPress}
                        {...shared.handlers(row.key)}
                        style={[
                          rule(row),
                          statRow,
                          row.values ? null : { justifyContent: 'flex-start', paddingLeft: pad },
                          wash(row.marked),
                          { height: heights[row.key], minHeight: t.layout.target },
                          rowTint(row.key),
                        ]}
                      >
                        {row.values ? (
                          row.values.map((v, i) =>
                            cell(
                              i,
                              v,
                              ink(v),
                              columns?.[i]?.strong ? t.type.bodyStrong : t.type.body,
                            ),
                          )
                        ) : (
                          <Text
                            numberOfLines={2}
                            style={{
                              maxWidth: pane - 2 * pad,
                              color: t.colors.textMuted,
                              ...t.type.body,
                            }}
                          >
                            {row.text}
                          </Text>
                        )}
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
              ) : null}
              {mask > 0 ? (
                // Veils the cut columns, each row in its own background, so a washed row keeps its wash.
                <View
                  style={{
                    pointerEvents: 'none',
                    position: 'absolute',
                    top: 0,
                    right: -t.layout.hairline,
                    width: mask + t.layout.hairline,
                  }}
                >
                  {/* Beside a column of the rows' own ›, "more columns" takes another shape. */}
                  <MoreHint minHeight={heights['']} dots={end > 0} />
                  {lines.map((row) => (
                    // The row's own colors at one opacity, so only the numbers under them fade.
                    <View
                      key={row.key}
                      style={[
                        rule(row),
                        {
                          height: heights[row.key],
                          minHeight: t.layout.target,
                          opacity: t.opacity.veil,
                          // A text row has no columns to cut: its text shows through.
                          backgroundColor:
                            row.values === null
                              ? undefined
                              : row.marked && !shared.tint(row.key)
                                ? t.colors.accentWash
                                : t.colors.background,
                        },
                      ]}
                    >
                      <View style={[{ flex: 1 }, rowTint(row.key)]} />
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
            {end > 0 ? (
              <View style={{ width: end }}>
                <View style={{ minHeight: heights[''], paddingVertical: t.space.xs }}>
                  <LabelStrut />
                </View>
                {lines.map((row) => (
                  // Like the stats half: the row's other end, one press, no stop of its own.
                  <Pressable
                    key={row.key}
                    accessibilityLabel={row.label}
                    accessible={false}
                    tabIndex={-1}
                    aria-hidden
                    importantForAccessibility="no-hide-descendants"
                    onPress={row.onPress}
                    {...shared.handlers(row.key)}
                    style={[
                      rule(row),
                      wash(row.marked),
                      {
                        height: heights[row.key],
                        minHeight: t.layout.target,
                        justifyContent: 'center',
                      },
                      rowTint(row.key),
                    ]}
                  >
                    {endChevron}
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
        {marked.length > 0 ? (
          <Measure>
            {marked.map((row) => (
              <View
                key={row.key}
                onLayout={laidOut(({ width: v }) =>
                  setLeads((p) => (p[row.key] === v ? p : { ...p, [row.key]: v })),
                )}
              >
                {row.lead}
              </View>
            ))}
          </Measure>
        ) : null}
        {/* A table of text rows alone still names its group, over the same fixed column. */}
        {lines.length === 0 && title ? (
          <View
            style={{
              width: lead,
              borderRightWidth: t.layout.hairline,
              borderRightColor: t.colors.rule,
            }}
          >
            {headerCell}
          </View>
        ) : null}
        {/* A text row has no stat cells: its name sits in the same fixed column, its text spans the rest. */}
        {(lines.length > 0 ? [] : rows).map((row) => (
          <Pressable
            key={row.key}
            accessibilityRole="button"
            accessibilityLabel={row.label}
            onPress={row.onPress}
            style={(state) => [
              rule(row),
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
                  borderRightColor: t.colors.rule,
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
            {end > 0 ? <View style={{ alignSelf: 'center' }}>{endChevron}</View> : null}
          </Pressable>
        ))}
      </View>
    );
  } else {
    content = (
      <>
        {columns ? (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingTop: t.space.xs }}>
            <View style={{ flex: 1 }}>{titleText}</View>
            <View style={{ flexDirection: 'row', gap }}>
              {columns.map((c, i) => cell(i, c.label, t.colors.textMuted, t.type.label))}
            </View>
            {chevron ? <View style={{ width: t.icon.inline + t.space.xs }} /> : null}
          </View>
        ) : null}
        {rows.map((row) => (
          <Fragment key={row.key}>
            {/* A line of its own: as the row's border it would bend with the row's rounded corners. */}
            {row.cut ? (
              <View
                style={{ height: 2 * t.layout.hairline, backgroundColor: t.colors.textMuted }}
              />
            ) : null}
            <Pressable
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
                  // A straight bar: rounded, the border bends into a bracket.
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0,
                },
                tint(state),
              ]}
            >
              {/* A text row lets name and text share the width; a stat row gives the name what the columns leave. */}
              <View style={row.values ? { flex: 1 } : { flexShrink: 1 }}>{row.lead}</View>
              {row.values ? (
                <View style={{ flexDirection: 'row', gap }}>
                  {row.values.map((v, i) =>
                    cell(i, v, ink(v), columns?.[i]?.strong ? t.type.bodyStrong : t.type.body),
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
          </Fragment>
        ))}
      </>
    );
  }
  return <View onLayout={laidOut((l) => setWidth(l.width))}>{content}</View>;
}
