import { useState } from 'react';
import { type StyleProp, Text, type TextStyle, View } from 'react-native';
import { keepsDot, lineRows } from '../lib/dot-line';
import { laidOut } from '../lib/laid-out';
import { useTheme } from '../theme';

// A "·" line ("FG 7–17 · 3PT 2–6 · FT 6–7") with real space around each dot: Instrument Sans's space
// is so narrow that " · " reads no wider than a hyphen. Each part keeps its dot and wraps whole. Its
// row or plate is labelled as one, so the parts never become stops of their own. `lead` styles the first
// part (the plate's status beside its date), on the others' baseline. A row's last dot is hidden but
// keeps its room: removing it could pull the next part up beside it, and the line would flip back and forth.
export function DotLine({
  text,
  style,
  center = false,
  lead,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  center?: boolean;
  lead?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  // Each part's width (its dot's room included) and the line's: which row each part lands on comes
  // from these, so a line that widens shows its dot again.
  const [widths, setWidths] = useState<(number | undefined)[]>([]);
  const [line, setLine] = useState<number | null>(null);
  const parts = text.split(' · ');
  // A single part has no dot to place, so nothing is measured.
  const dotted = parts.length > 1;
  const rows = dotted
    ? lineRows(
        parts.map((_, i) => widths[i]),
        t.space.sm,
        line,
      )
    : null;
  const align = lead ? ('baseline' as const) : undefined;
  const partStyle = {
    flexDirection: 'row',
    maxWidth: '100%',
    alignItems: align,
    columnGap: t.space.sm,
  } as const;
  return (
    <View
      // Remounts when dots come or go: web never measures a view that mounted without `onLayout`.
      key={dotted ? 'dotted' : 'single'}
      onLayout={dotted ? laidOut((l) => setLine(l.width)) : undefined}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: center ? 'center' : 'flex-start',
        alignItems: align,
        columnGap: t.space.sm,
      }}
    >
      {parts.map((part, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: a part's place is its identity.
          key={i}
          onLayout={
            dotted
              ? laidOut(({ width }) =>
                  setWidths((p) => (p[i] === width ? p : Object.assign([...p], { [i]: width }))),
                )
              : undefined
          }
          style={partStyle}
        >
          {/* A part wider than the line wraps inside itself rather than run off. */}
          <Text style={[{ flexShrink: 1 }, style, i === 0 && lead]}>{part}</Text>
          {i < parts.length - 1 ? (
            <Text style={[style, !keepsDot(rows, i) && { opacity: 0 }]}>·</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
