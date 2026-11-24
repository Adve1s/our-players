import type { CountryCode } from '@our-players/shared';
import { Text, View } from 'react-native';
import { flag } from '../lib/flags';
import { useTheme } from '../theme';

// A small outlined pill: what Today follows, a player's nationality. `star` leads with an amber ★, as
// every favorite star is.
export function Chip({ text, star = false }: { text: string; star?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderWidth: t.layout.hairline,
        borderColor: t.colors.border,
        borderRadius: t.radius.full,
        backgroundColor: t.colors.surface,
        paddingHorizontal: t.space.sm,
        paddingVertical: t.layout.hairline,
      }}
    >
      <Text style={{ color: t.colors.text, ...t.type.label }}>
        {star ? <Text style={{ color: t.colors.accent }}>★ </Text> : null}
        {text}
      </Text>
    </View>
  );
}

// "🇱🇻 LVA": the code always beside the flag (Windows shows flags as letters).
export function FlagChip({ code }: { code: CountryCode }) {
  return <Chip text={`${flag(code)} ${code}`} />;
}
