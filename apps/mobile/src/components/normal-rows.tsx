import { useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { type NormalRow, normalTrack } from '../lib/player-page';
import { useTheme } from '../theme';

// The track behind a bar, with a tick at its middle, his average, reaching past the track; where the
// bar covers it, the tick cuts a card-coloured gap so it shows on an ink bar too. Past 2× his average
// the full bar breaks near its end, as a chart's broken axis does. Decoration: the row's label says it all.
function Bar({
  share,
  better,
  multiple,
  tick,
}: Pick<NormalRow, 'share' | 'better' | 'multiple'> & { tick: boolean }) {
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
      {tick ? (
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
      ) : null}
    </View>
  );
}

// A row of the table: the right column is the difference from his average, or his rank in the game;
// a null share draws no bar (a stat whose rank says it all).
type NormalRowView = Omit<NormalRow, 'share'> & { share: number | null };

// The last game against his season, one row a stat: label, value (and "2.5×" once off the scale), a bar
// whose middle tick is his average (ink when better, muted when worse; GA's runs mirrored), then the
// difference from it, ink when better. The Season card below has the averages themselves. Fixed columns put every tick on one
// x; when a large font leaves the track too narrow, it takes a line of its own under its numbers.
// `tick` off: the game page's rows, whose full bar is the game high, have no middle to mark.
export function NormalRows({
  heading,
  rows,
  tick = true,
}: {
  heading: string;
  rows: NormalRowView[];
  tick?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const scale = Math.max(1, fontScale);
  const own = width !== null && normalTrack(width, fontScale) < t.layout.normalTrackMin;
  const delta = { width: t.layout.normalAverage * scale, textAlign: 'right' as const };
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ gap: t.space.sm }}>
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
                color: t.colors.textMuted,
                ...t.type.label,
              }}
            >
              {row.stat}
            </Text>
            <View
              style={{
                width: t.layout.normalValue * scale,
                flexDirection: 'row',
                alignItems: 'baseline',
                gap: t.space.xs,
              }}
            >
              <Text style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type.stat }}>
                {row.value}
              </Text>
              {row.multiple ? (
                <Text
                  style={{
                    flexShrink: 1,
                    color: t.colors.textMuted,
                    fontVariant: ['tabular-nums'],
                    ...t.type.meta,
                  }}
                >
                  {row.multiple}
                </Text>
              ) : null}
            </View>
            {own || row.share === null ? (
              <View style={{ flex: 1 }} />
            ) : (
              <Bar {...row} share={row.share} tick={tick} />
            )}
            <Text
              style={{
                ...delta,
                color: row.better ? t.colors.text : t.colors.textMuted,
                fontVariant: ['tabular-nums'],
                ...t.type.meta,
              }}
            >
              {row.delta}
            </Text>
          </View>
          {own && row.share !== null ? (
            <View style={{ flexDirection: 'row' }}>
              <Bar {...row} share={row.share} tick={tick} />
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}
