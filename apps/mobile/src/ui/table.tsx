import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, View, type ViewInstance } from 'react-native';
import { laidOut } from '../lib/laid-out';
import { type Column, columnWidth } from '../lib/stat-table';
import { ToneContext, tint, useColors, useDark, useRoom, useSky } from '../theme';
import { layout, space, type Tone } from '../tokens';
import { useGutter } from './page';
import { Txt } from './text';

export type Row = {
  key: string;
  lead: ReactNode;
  values: string[] | null;
  // In place of figures, under the lead: why there are none.
  text?: string | undefined;
  // The whole row in words: the figures alone mean nothing read aloud.
  label: string;
  onPress: () => void;
  // One of yours, or the team you came from.
  marked?: boolean;
  // The playoff line runs under this row.
  cut?: string | undefined;
  // The sky this row lies in, when the table crosses the horizon.
  zone?: Tone | undefined;
  ref?: ((v: ViewInstance | null) => void) | undefined;
};

const GAP = 10;

// Names on the left, figures on the right. When the figures don't fit, they alone scroll sideways and the names stay.
export function Table({
  title,
  columns,
  rows,
  leadMin = 150,
  rowHeight = 46,
}: {
  title?: string;
  columns: Column[];
  rows: Row[];
  // What the names need at font scale 1.
  leadMin?: number;
  rowHeight?: number;
}) {
  const c = useColors();
  const sky = useSky();
  const { width, wide, tight, fontScale } = useRoom();
  const dark = useDark();
  const gutter = useGutter();
  // Rows run past the words on both sides: to the window's edge on a phone, so the ground is a ground.
  const bleed = wide ? space.md : gutter;
  const scale = Math.max(1, fontScale);
  const [room, setRoom] = useState(width - 2 * gutter);
  const [over, setOver] = useState<{ key: string; pressed: boolean } | null>(null);
  const least = columns.map((col) => columnWidth(col.wide, fontScale));
  // Room to spare goes between the figures too, so a wide row's names don't stand a page away from them.
  const spare = room - least.reduce((sum, w) => sum + w + GAP, 0) - 260 * scale;
  const more = Math.max(0, Math.min(40, Math.floor(spare / Math.max(1, columns.length))));
  const widths = least.map((w) => w + more);
  const figures = widths.reduce((sum, w) => sum + w + GAP, 0);
  const scrolls = figures + leadMin * scale > room;
  // Scrolling, the names give up room for at least three columns.
  const lead = scrolls
    ? Math.round(
        Math.min(
          leadMin * scale,
          Math.max(room * (tight ? 0.58 : 0.42), room - (widths[0] ?? 0) * 3 - 3 * GAP),
        ),
      )
    : room - figures;
  const heightOf = (row: Row) => (row.text ? rowHeight + 14 : rowHeight) * scale;
  const head = 30 * scale;

  const press = (row: Row) => ({
    onPress: row.onPress,
    onHoverIn: () => setOver({ key: row.key, pressed: false }),
    onHoverOut: () => setOver(null),
    onPressIn: () => setOver({ key: row.key, pressed: true }),
    onPressOut: () => setOver(null),
  });
  const inks = (row: Row) => (row.zone ? sky[row.zone] : c);
  const zoned = (row: Row, content: ReactNode) =>
    row.zone ? <ToneContext.Provider value={row.zone}>{content}</ToneContext.Provider> : content;
  const box = (row: Row) => ({
    height: heightOf(row),
    justifyContent: 'center' as const,
    borderBottomWidth: row.cut ? 3 : row.zone ? 0 : 1,
    borderBottomColor: row.cut ? inks(row).paint : c.line,
    backgroundColor:
      over?.key === row.key && !row.zone
        ? tint(c, { pressed: over.pressed, hovered: true })
        : row.marked || over?.key === row.key
          ? inks(row).panel
          : row.zone
            ? inks(row).wall
            : undefined,
  });

  // The light at the horizon: the last of the sky before the ground, or the first of the play-in's band.
  const glowOf = (row: Row) => {
    const i = rows.indexOf(row);
    const low = row.zone === 'day' && rows[i + 1]?.zone === 'ground';
    if (!low && !(row.zone === 'dusk' && rows[i - 1]?.zone === 'day')) return null;
    return (
      <LinearGradient
        aria-hidden
        colors={[sky.day.wall, dark ? sky.dusk.panel : sky.dusk.wall]}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
    );
  };

  const header = (
    <View
      style={{
        flexDirection: 'row',
        height: head,
        alignItems: 'flex-end',
        paddingBottom: 4,
        paddingRight: bleed,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
      }}
    >
      {columns.map((col, i) => (
        <Txt
          key={col.label}
          v="smallStrong"
          c="muted"
          numberOfLines={1}
          style={{ width: (widths[i] ?? 0) + GAP, textAlign: 'right' }}
        >
          {col.label}
        </Txt>
      ))}
    </View>
  );
  const figuresOf = (row: Row) => (
    <Pressable
      key={row.key}
      {...press(row)}
      // The name's half carries the label; one stop per row.
      aria-hidden
      tabIndex={-1}
      importantForAccessibility="no-hide-descendants"
      style={[box(row), { paddingRight: bleed }]}
    >
      {glowOf(row)}
      {zoned(
        row,
        <View style={{ flexDirection: 'row' }}>
          {columns.map((col, i) => (
            <Txt
              key={col.label}
              v={col.strong ? 'strong' : 'body'}
              num
              numberOfLines={1}
              style={{ width: (widths[i] ?? 0) + GAP, textAlign: 'right' }}
            >
              {row.values?.[i] ?? ''}
            </Txt>
          ))}
        </View>,
      )}
    </Pressable>
  );

  return (
    <View
      onLayout={laidOut((l) => setRoom(l.width - 2 * bleed))}
      style={{ flexDirection: 'row', marginHorizontal: -bleed }}
    >
      <View style={{ width: Math.max(0, lead) + bleed }}>
        <View
          style={{
            height: head,
            justifyContent: 'flex-end',
            paddingBottom: 4,
            paddingLeft: bleed,
            borderBottomWidth: 1,
            borderBottomColor: c.line,
          }}
        >
          {title ? (
            <Txt
              v="smallStrong"
              c="muted"
              numberOfLines={1}
              accessibilityRole="header"
              {...{ 'aria-level': 3 }}
            >
              {title}
            </Txt>
          ) : null}
        </View>
        {rows.map((row) => (
          <Pressable
            key={row.key}
            ref={row.ref}
            {...press(row)}
            accessibilityRole="button"
            accessibilityLabel={row.label}
            style={[box(row), { paddingLeft: bleed }]}
          >
            {glowOf(row)}
            {zoned(
              row,
              <>
                {row.lead}
                {row.text ? (
                  <Txt v="small" c="muted" numberOfLines={1}>
                    {row.text}
                  </Txt>
                ) : null}
              </>,
            )}
          </Pressable>
        ))}
      </View>
      {scrolls ? (
        <ScrollView
          horizontal
          // A visible bar on web says there is more; the cut column says it on a phone.
          showsHorizontalScrollIndicator
          contentContainerStyle={{ flexDirection: 'column' }}
          style={{ flex: 1, borderLeftWidth: 1, borderLeftColor: c.line }}
        >
          {header}
          {rows.map(figuresOf)}
        </ScrollView>
      ) : (
        <View style={{ width: figures + bleed }}>
          {header}
          {rows.map(figuresOf)}
        </View>
      )}
    </View>
  );
}

export const ROW = layout.target;
