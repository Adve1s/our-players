import { router } from 'expo-router';
import { View } from 'react-native';
import type { TonightRow } from '../lib/tonight';
import { layout, space } from '../tokens';
import { Tap } from './button';
import { Heading, Txt } from './text';

// A line per game still to come: when, and who of yours. The day part of the page, before the night begins.
export function Tonight({ rows }: { rows: readonly TonightRow[] }) {
  return (
    <View style={{ paddingTop: space.md }}>
      <Heading v="sub">Tonight</Heading>
      {rows.map((r) => (
        <Tap
          key={`${r.gameId}-${r.side}`}
          accessibilityLabel={r.label}
          onPress={() => router.push(`/game/${r.gameId}`)}
          style={{
            flexDirection: 'row',
            gap: space.md,
            alignItems: 'baseline',
            minHeight: layout.target,
            paddingVertical: space.sm,
          }}
        >
          <Txt v="strong" c="paint" num style={{ minWidth: 48 }}>
            {r.status}
          </Txt>
          <View style={{ flex: 1 }}>
            <Txt>{r.names.join(', ')}</Txt>
            <Txt v="small" c="muted" num>
              {r.line.replaceAll(' · ', ', ')}
            </Txt>
          </View>
        </Tap>
      ))}
    </View>
  );
}
