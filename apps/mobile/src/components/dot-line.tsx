import { type StyleProp, Text, type TextStyle, View } from 'react-native';
import { useTheme } from '../theme';

// A "·" line ("FG 7–17 · 3PT 2–6 · FT 6–7") with real space around each dot: Instrument Sans's space
// is so narrow that " · " reads no wider than a hyphen. Each part keeps its dot and wraps whole. Its
// row or plate is labelled as one, so the parts never become stops of their own. `lead` styles the first
// part (the plate's status beside its date), on the others' baseline.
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
  const parts = text.split(' · ');
  const align = lead ? ('baseline' as const) : undefined;
  const partStyle = {
    flexDirection: 'row',
    maxWidth: '100%',
    alignItems: align,
    columnGap: t.space.sm,
  } as const;
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: center ? 'center' : 'flex-start',
        alignItems: align,
        columnGap: t.space.sm,
      }}
    >
      {parts.map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a part's place is its identity.
        <View key={i} style={partStyle}>
          {/* A part wider than the line wraps inside itself rather than run off. */}
          <Text style={[{ flexShrink: 1 }, style, i === 0 && lead]}>{part}</Text>
          {i < parts.length - 1 ? <Text style={style}>·</Text> : null}
        </View>
      ))}
    </View>
  );
}
