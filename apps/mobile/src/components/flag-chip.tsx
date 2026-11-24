import type { CountryCode } from '@our-players/shared';
import { Text, View } from 'react-native';
import { flag } from '../lib/flags';
import { useTheme } from '../theme';

// A small outlined pill: what Today follows, a player's nationality.
export function Chip({ text }: { text: string }) {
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
      <Text style={{ color: t.colors.text, ...t.type.label }}>{text}</Text>
    </View>
  );
}

// "🇱🇻 LVA": the code always beside the flag (Windows shows flags as letters).
export function FlagChip({ code }: { code: CountryCode }) {
  return <Chip text={`${flag(code)} ${code}`} />;
}
