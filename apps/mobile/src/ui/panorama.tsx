import type { CountryCode, DayGameResponse, PublicId } from '@our-players/shared';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line as SvgLine } from 'react-native-svg';
import { byHour, joins, lanes, localHour, sinceNoon, span, untangle } from '../lib/sky';
import { useColors, useDark, useRoom } from '../theme';
import { HORIZON, space } from '../tokens';
import { type Light, LightWords } from './lights';
import { ComesOut, Star, starSize } from './star';
import { Txt } from './text';

const LANE = 172;
const LABEL = 300;
const LANES = 3;
// The words keep to the dark between dusk and dawn.
const EDGE = 0.09;

// A desktop shows a night at one look: evening on the left, morning on the right, every star at its hour. null when
// it is too crowded for that; the hours then run down the page as on a phone.
export function panorama(lights: readonly Light[], width: number, fontScale: number) {
  if (fontScale > 1.2) return null;
  const hours = span(lights.map((l) => localHour(l.game.startTimeUtc)));
  const inner = width * (1 - 2 * EDGE);
  const xOf = (hour: number) =>
    width * EDGE + ((sinceNoon(hour) - hours.from) / (hours.to - hours.from)) * inner;
  const placed = lanes(
    lights.map((item) => ({ item, x: xOf(localHour(item.game.startTimeUtc)) })),
    LABEL,
    width * (1 - EDGE),
    LANES,
  );
  return placed && { placed: untangle(placed, LABEL, width * EDGE), hours, xOf };
}

// The strip of night it hangs in: dusk at its left end, dawn at its right.
export function Strip({ children }: { children: ReactNode }) {
  const dark = useDark();
  const [day, , apricot, brick, , steel, night] = dark ? HORIZON.dark : HORIZON.light;
  return (
    <View>
      <LinearGradient
        aria-hidden
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        colors={[day, apricot, brick, steel, night, night, steel, brick, apricot, day]}
        locations={[0, 0.012, 0.03, 0.058, 0.09, 0.91, 0.942, 0.97, 0.988, 1]}
        style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
      />
      {children}
    </View>
  );
}

export function Panorama({
  view,
  others,
  countryOf,
}: {
  view: NonNullable<ReturnType<typeof panorama>>;
  others: readonly DayGameResponse[];
  countryOf: (id: PublicId, code: CountryCode | null) => string | null;
}) {
  const c = useColors();
  const { width } = useRoom();
  const { placed, hours, xOf } = view;
  const rows = Math.max(1, ...placed.map((p) => p.lane + 1));
  const height = rows * LANE + 70;
  const yOf = (lane: number) => 58 + lane * LANE;
  const ticks = [];
  for (let h = Math.ceil(hours.from / 2) * 2; h <= hours.to; h += 2) ticks.push((h + 12) % 24);
  return (
    <View style={{ height }}>
      <Svg aria-hidden width={width} height={height} style={{ position: 'absolute' }}>
        {placed.slice(1).map((p, i) => {
          const from = placed[i];
          return from && joins(from, p) ? (
            <SvgLine
              key={p.item.row.player.id}
              x1={from.x}
              y1={yOf(from.lane)}
              x2={p.x}
              y2={yOf(p.lane)}
              stroke={c.muted}
              strokeWidth={1}
              opacity={0.55}
            />
          ) : null;
        })}
        {/* The other games, faint, over the hour each began. */}
        {byHour(others, (g) => g.startTimeUtc).flatMap((h) =>
          h.items.map((g, i) => (
            <Circle
              key={g.id}
              cx={xOf(h.hour) + ((i % 4) - 1.5) * 9}
              cy={height - 44 - Math.floor(i / 4) * 9}
              r={2.2}
              fill={c.star}
              opacity={0.6}
            />
          )),
        )}
      </Svg>
      <View aria-hidden style={{ position: 'absolute', bottom: 8, left: 0, right: 0, height: 24 }}>
        {ticks.map((h) => (
          <Txt
            key={h}
            v="small"
            c="muted"
            num
            style={{ position: 'absolute', left: xOf(h) - 30, width: 60, textAlign: 'center' }}
          >
            {`${String(h).padStart(2, '0')}:00`}
          </Txt>
        ))}
      </View>
      {placed.map(({ item, x, lane, left }, i) => {
        const size = item.row.type === 'line' ? starSize(item.glow, 1.35) : 40;
        const { id, nationality } = item.row.player;
        return (
          <View key={id} style={{ position: 'absolute', top: yOf(lane) - 30, left: 0, right: 0 }}>
            <View style={{ position: 'absolute', left: x - size / 2, top: 30 - size / 2 }}>
              <ComesOut order={i}>
                <Star
                  glow={item.glow}
                  size={size}
                  gold={item.favorite}
                  hollow={item.row.type !== 'line'}
                />
              </ComesOut>
            </View>
            <View
              style={{
                position: 'absolute',
                // Under the star, so the line that comes in level passes over the words.
                top: 34,
                width: LABEL - 44,
                ...(left ? { left: x - LABEL } : { left: x + 44 - space.xs }),
              }}
            >
              <LightWords light={item} right={left} country={countryOf(id, nationality)} />
            </View>
          </View>
        );
      })}
    </View>
  );
}
