import { View } from 'react-native';
import type { NormalRow } from '../lib/player-page';
import { useColors, useRoom } from '../theme';
import { space } from '../tokens';
import { Star } from './star';
import { Txt } from './text';

// A season's figures, each over its name, in as many equal columns as fit.
export function Figures({
  cells,
  room,
}: {
  cells: readonly { label: string; value: string; spoken?: string | undefined; wide?: boolean }[];
  // The width they have, known by the caller.
  room: number;
}) {
  const { fontScale } = useRoom();
  const n = Math.max(2, Math.min(8, Math.floor(room / (76 * Math.max(1, fontScale)))));
  const cell = Math.floor(room / n);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md }}>
      {cells.map((f) => (
        <View
          key={f.label}
          accessible
          accessibilityLabel={f.spoken ?? `${f.label} ${f.value}`}
          style={{ width: f.wide && cell < 90 * fontScale ? cell * 2 : cell }}
        >
          <Txt v="figure" num>
            {f.value}
          </Txt>
          <Txt v="small" c="muted">
            {f.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

// A game against his own average: the tick in the middle of each line is a usual night, the star is this one.
export function AgainstUsual({ heading, rows }: { heading: string; rows: NormalRow[] }) {
  const c = useColors();
  const { fontScale, tight } = useRoom();
  const scale = Math.max(1, fontScale);
  return (
    <View style={{ gap: space.sm }}>
      <Txt v="small" c="muted" aria-hidden>
        {`${heading
          .replace(/^vs /, 'Against his ')
          .replace('Playoffs', 'playoff')
          .replace(/avg$/, 'average')}, the mark in the middle`}
      </Txt>
      {rows.map((r) => {
        const track = (
          <View
            key="track"
            style={[
              { height: 34, justifyContent: 'center' },
              // A line of its own under the figures.
              tight ? { width: '100%' } : { flex: 1, marginHorizontal: 10 },
            ]}
          >
            <View style={{ height: 1, backgroundColor: c.muted }} />
            <View
              style={{
                position: 'absolute',
                left: '50%',
                width: 2,
                height: 14,
                marginLeft: -1,
                backgroundColor: c.muted,
              }}
            />
            <View
              style={{
                position: 'absolute',
                left: `${Math.round(r.share * 100)}%`,
                marginLeft: -17,
              }}
            >
              <Star glow={r.better ? 0.6 : 0.15} size={34} gold={r.better} />
            </View>
          </View>
        );
        const delta = (
          <Txt
            key="delta"
            v={r.better ? 'strong' : 'body'}
            c={r.better ? 'paint' : 'muted'}
            num
            style={{ width: 58 * scale, textAlign: 'right' }}
          >
            {r.multiple ?? r.delta}
          </Txt>
        );
        return (
          <View
            key={r.stat}
            accessible
            accessibilityLabel={r.label}
            style={{
              flexDirection: 'row',
              flexWrap: tight ? 'wrap' : 'nowrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              columnGap: space.md,
            }}
          >
            <View
              style={{ width: 82 * scale, flexDirection: 'row', alignItems: 'baseline', gap: 6 }}
            >
              <Txt v="figure" num>
                {r.value}
              </Txt>
              <Txt v="small" c="muted">
                {r.stat}
              </Txt>
            </View>
            {tight ? [delta, track] : [track, delta]}
          </View>
        );
      })}
    </View>
  );
}
