import type { GameLogEntry, SeasonStatsEntry } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import Svg, { Line as SvgLine } from 'react-native-svg';
import { monthDay } from '../lib/format';
import { glow, glowWords } from '../lib/glow';
import { opponent, resultWords } from '../lib/rail';
import { useColors, useRoom } from '../theme';
import { layout } from '../tokens';
import { ComesOut, Star, starSize } from './star';
import { Txt } from './text';

type Played = Extract<GameLogEntry, { type: 'line' }>;
// From the best night a star can have to the worst, and the room its rays need above and below.
const SPREAD = 122;
const RAYS = 30;

// His last games, oldest on the left: the better the night, the higher and the brighter its star. The line across
// the middle is a usual night. Every star opens its game.
export function Constellation({
  log,
  seasons,
  room,
}: {
  // Newest first, as the API sends it.
  log: readonly GameLogEntry[];
  seasons: SeasonStatsEntry[];
  room: number;
}) {
  const c = useColors();
  const { fontScale } = useRoom();
  // As many as leave each a full target's width.
  const most = Math.max(2, Math.floor(room / 36));
  const games = log
    .filter((e): e is Played => e.type === 'line')
    .slice(0, most)
    .reverse();
  if (games.length < 3) return null;
  const step = room / games.length;
  const glows = games.map((entry) => glow(entry, seasons));
  // Only the part of the sky he was in: a poor run needs no empty dark above it.
  const best = Math.max(0.5, ...glows);
  const worst = Math.min(0.5, ...glows);
  const yOf = (g: number) => RAYS + (best - g) * SPREAD;
  const height = Math.max(96, yOf(worst) + RAYS);
  const at = games.map((entry, i) => {
    const g = glows[i] ?? 0;
    return { entry, g, x: step * (i + 0.5), y: yOf(g) };
  });
  const usual = yOf(0.5);
  return (
    <View>
      <View style={{ height, width: room }}>
        <Svg aria-hidden width={room} height={height} style={{ position: 'absolute' }}>
          <SvgLine
            x1={0}
            y1={usual}
            x2={room}
            y2={usual}
            stroke={c.muted}
            strokeWidth={1}
            strokeDasharray="2 7"
            opacity={0.8}
          />
          {at.slice(1).map((p, i) => {
            const from = at[i];
            return from ? (
              <SvgLine
                key={p.entry.game.id}
                x1={from.x}
                y1={from.y}
                x2={p.x}
                y2={p.y}
                stroke={c.muted}
                strokeWidth={1.2}
              />
            ) : null;
          })}
        </Svg>
        {at.map(({ entry, g, x, y }, i) => {
          const size = starSize(g, 0.9);
          const { game, side } = entry;
          return (
            <Pressable
              key={game.id}
              accessibilityRole="link"
              accessibilityLabel={`${monthDay(game.gameDate)}, ${opponent(game, side, true)}, ${resultWords(game, side) ?? ''}, ${glowWords(g)}, open game`}
              onPress={() => router.push(`/game/${game.id}`)}
              style={{
                position: 'absolute',
                left: x - Math.max(step, 24) / 2,
                top: Math.max(0, Math.min(height - layout.target, y - layout.target / 2)),
                width: Math.max(step, 24),
                height: layout.target,
              }}
            >
              <View
                style={{
                  position: 'absolute',
                  left: (Math.max(step, 24) - size) / 2,
                  top:
                    y -
                    Math.max(0, Math.min(height - layout.target, y - layout.target / 2)) -
                    size / 2,
                }}
              >
                <ComesOut order={i / 2}>
                  <Star glow={g} size={size} gold={i === at.length - 1} />
                </ComesOut>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View aria-hidden style={{ flexDirection: 'row' }}>
        {at.map(({ entry: { game, side } }) => (
          <Txt
            key={game.id}
            v="small"
            c="muted"
            maxFontSizeMultiplier={1}
            style={{ width: step, textAlign: 'center', fontSize: 12.5 }}
          >
            {game[side === 'away' ? 'home' : 'away'].abbrev}
          </Txt>
        ))}
      </View>
      <Txt
        v="small"
        c="muted"
        style={{ paddingTop: 4, textAlign: fontScale > 1.3 ? 'left' : 'center' }}
      >
        His last {games.length} games. The dotted line is a usual night.
      </Txt>
    </View>
  );
}
