import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { laidOut } from '../lib/laid-out';
import { type NormalRow, normalTrack } from '../lib/player-page';
import { useTheme } from '../theme';

// The track behind a bar, with a tick at its middle, his average, reaching past the track; where the
// bar covers it, the tick cuts a card-coloured gap so it shows on an ink bar too. Past 2× his average
// the full bar breaks near its end, as a chart's broken axis does. Decoration: the row's label says it all.
function Bar({ share, better, multiple }: Pick<NormalRow, 'share' | 'better' | 'multiple'>) {
  const t = useTheme();
  const gap = { width: t.layout.normalTick, backgroundColor: t.colors.surface } as const;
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
        {multiple ? (
          <View style={[gap, { position: 'absolute', top: 0, bottom: 0, right: t.space.sm }]} />
        ) : null}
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
      >
        {share > 0.5 ? (
          <View style={[gap, { marginTop: t.space.xs, height: t.layout.normalTrack }]} />
        ) : null}
      </View>
    </View>
  );
}

// The last game against his season, one row a stat: label, value, a bar whose middle tick is his average
// (ink when better, muted when worse; GA's runs mirrored), then the difference from it, ink when better,
// over "2.5× avg" once off the scale. The Season card below has the averages themselves. Fixed columns put every tick on one
// x; when a large font leaves the track too narrow, it takes a line of its own under its numbers,
// which then need no columns and take only their own width.
export function NormalRows({ heading, rows }: { heading: string; rows: NormalRow[] }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const scale = Math.max(1, fontScale);
  const own = width !== null && normalTrack(width, fontScale) < t.layout.normalTrackMin;
  // A minimum, not a width: "2.5× avg" all but fills it, and a dp of track is cheaper than a wrapped line.
  const delta = {
    minWidth: own ? undefined : t.layout.normalAverage * scale,
    alignItems: 'flex-end' as const,
  };
  return (
    <View onLayout={laidOut((l) => setWidth(l.width))} style={{ gap: t.space.sm }}>
      {/* A column header over the differences, like the box score's: each row's label says "season average". */}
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
                flexShrink: own ? 1 : 0,
                color: t.colors.textMuted,
                ...t.type.label,
              }}
            >
              {row.stat}
            </Text>
            <Text
              style={{
                width: own ? undefined : t.layout.normalValue * scale,
                color: row.value === '0' ? t.colors.textMuted : t.colors.text,
                fontVariant: ['tabular-nums'],
                ...t.type.stat,
              }}
            >
              {row.value}
            </Text>
            {own ? <View style={{ flex: 1 }} /> : <Bar {...row} />}
            <View style={delta}>
              <Text
                style={{
                  textAlign: 'right',
                  color: row.better ? t.colors.text : t.colors.textMuted,
                  fontVariant: ['tabular-nums'],
                  ...t.type.meta,
                }}
              >
                {row.delta}
              </Text>
              {row.multiple ? (
                <Text
                  style={{
                    textAlign: 'right',
                    color: t.colors.textMuted,
                    fontVariant: ['tabular-nums'],
                    ...t.type.label,
                  }}
                >
                  {`${row.multiple} avg`}
                </Text>
              ) : null}
            </View>
          </View>
          {own ? (
            <View style={{ flexDirection: 'row' }}>
              <Bar {...row} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}
