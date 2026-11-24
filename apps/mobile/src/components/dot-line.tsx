import { type StyleProp, Text, type TextStyle, View } from 'react-native';
import { useTheme } from '../theme';

// A "·" line ("FG 7-17 · 3PT 2-6 · FT 6-7") with real space around each dot: Instrument Sans's space
// is so narrow that " · " reads no wider than a hyphen. Each part keeps its dot and wraps whole. Its
// row or plate is labelled as one, so the parts never become stops of their own.
export function DotLine({
  text,
  style,
  center = false,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  center?: boolean;
}) {
  const t = useTheme();
  const parts = text.split(' · ');
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: center ? 'center' : 'flex-start',
        columnGap: t.space.sm,
      }}
    >
      {parts.map((part, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a part's place is its identity.
        <View key={i} style={{ flexDirection: 'row', maxWidth: '100%', columnGap: t.space.sm }}>
          {/* A part wider than the line wraps inside itself rather than run off. */}
          <Text style={[{ flexShrink: 1 }, style]}>{part}</Text>
          {i < parts.length - 1 ? <Text style={style}>·</Text> : null}
        </View>
      ))}
    </View>
  );
}
