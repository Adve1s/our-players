import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { type NormalRow, normalTrack } from '../lib/player-page';
import { useTheme } from '../theme';

// The track behind a bar, with a tick at its middle, his average, reaching past the track so it shows
// over an ink bar too. Decoration: the row's label says it all.
function Bar({ share, better }: Pick<NormalRow, 'share' | 'better'>) {
  const t = useTheme();
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        height: t.layout.normalTrack + 2 * t.space.xs,
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          height: t.layout.normalTrack,
          borderRadius: t.radius.control,
          backgroundColor: t.colors.fill,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${share * 100}%`,
            height: '100%',
            borderRadius: t.radius.control,
            backgroundColor: better ? t.colors.text : t.colors.textMuted,
          }}
        />
      </View>
      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          bottom: 0,
          width: t.layout.normalTick,
          marginLeft: -t.layout.normalTick / 2,
          backgroundColor: t.colors.text,
        }}
      />
    </View>
  );
}

// The last game against his season, one row a stat: label, value, a bar whose middle tick is his
// average (ink at or above it, muted under it), then the average. Fixed columns put every tick on one
// x; when a large font leaves the track too narrow, it takes a line of its own under its numbers.
export function NormalRows({ heading, rows }: { heading: string; rows: NormalRow[] }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const scale = Math.max(1, fontScale);
  const own = width !== null && normalTrack(width, fontScale) < t.layout.normalTrackMin;
  const average = { width: t.layout.normalAverage * scale, textAlign: 'right' as const };
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: t.space.sm }}>
      {/* A column header, like the box score's: each row's label already says "season average". */}
      <Text
        aria-hidden
        importantForAccessibility="no"
        style={{ alignSelf: 'flex-end', color: t.colors.textMuted, ...t.type.label }}
      >
        {heading}
      </Text>
      {rows.map((row) => (
        <View key={row.stat} accessible accessibilityLabel={row.label} style={{ gap: t.space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
            <Text
              style={{
                width: t.layout.normalLabel * scale,
                color: t.colors.textMuted,
                ...t.type.label,
              }}
            >
              {row.stat}
            </Text>
            <Text
              style={{
                width: t.layout.normalValue * scale,
                color: t.colors.text,
                fontVariant: ['tabular-nums'],
                ...t.type.stat,
              }}
            >
              {row.value}
            </Text>
            {own ? <View style={{ flex: 1 }} /> : <Bar share={row.share} better={row.better} />}
            <Text
              style={{
                ...average,
                color: t.colors.textMuted,
                fontVariant: ['tabular-nums'],
                ...t.type.meta,
              }}
            >
              {row.average}
            </Text>
          </View>
          {own ? (
            <View style={{ flexDirection: 'row' }}>
              <Bar share={row.share} better={row.better} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}
