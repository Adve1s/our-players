import type { CountryCode, DayGameResponse, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line as SvgLine } from 'react-native-svg';
import { clockTime, rowLabel, scoreText, statusLabel, upcomingLine } from '../lib/format';
import { glow, glowWords } from '../lib/glow';
import { laidOut } from '../lib/laid-out';
import { seriesBrief, spokenSeries } from '../lib/playoffs';
import { feat, type Hung, opponent, resultWords, whyNot } from '../lib/rail';
import type { Preview } from '../lib/season-preview';
import { byHour } from '../lib/sky';
import { teamName, withTeamNames } from '../lib/team-names';
import { useColors, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Icon, Tap } from './button';
import { Planet } from './planet';
import { ComesOut, Star, starSize } from './star';
import { Txt } from './text';

// One of yours on this night: what he did, and how bright it was.
export type Light = Hung & { glow: number; form: Preview; favorite: boolean };

export const lightOf = (
  h: Hung,
  seasons: Parameters<typeof glow>[1],
  form: Preview,
  favorite: boolean,
): Light => ({
  ...h,
  glow: h.row.type === 'line' ? glow({ ...h.row, game: h.game }, seasons) : 0,
  form,
  favorite,
});

const clock = (iso: string) => clockTime(new Date(iso));

// "Won 4–3 in a shootout at PIT"; under way the score, before it only the opponent.
export function gameWords({ game, row }: Hung): string {
  const other = opponent(game, row.side);
  if (game.status === 'FINAL') return `${resultWords(game, row.side) ?? 'Final'} ${other}`;
  if (game.status === 'LIVE') return `Live, ${resultWords(game, row.side) ?? ''} ${other}`;
  return game.status === 'SCHEDULED' ? other : `${statusLabel(game)}, ${other}`;
}

// His name, his night, his game. The words of a star, wherever it stands.
export function LightWords({
  light,
  right = false,
  withGame = true,
  country,
}: {
  light: Light;
  right?: boolean;
  // Teammates one under the other: only the last of them says how the game went.
  withGame?: boolean;
  country: string | null;
}) {
  const { game, row, form, favorite } = light;
  const { player } = row;
  const line = row.type === 'line' ? feat(row.line) : null;
  const season = typeof form === 'object' && form !== null ? form : null;
  const textAlign = right ? 'right' : 'left';
  const series = seriesBrief(game)?.replaceAll(' · ', ', ');
  return (
    <View>
      <Tap
        accessibilityLabel={`${rowLabel(row, game.status, teamName(game.league, game[row.side].abbrev), favorite)}${line ? `, ${glowWords(light.glow)}` : ''}${season ? `, ${season.label}` : ''}, open player`}
        onPress={() => router.push(`/player/${player.id}`)}
        style={{ paddingVertical: space.xs }}
      >
        <View
          style={{
            flexDirection: right ? 'row-reverse' : 'row',
            alignItems: 'center',
            gap: space.xs,
          }}
        >
          <Txt v="strong" style={{ flexShrink: 1, textAlign }}>
            {`${player.firstName} ${player.lastName}${country ? `, ${country}` : ''}`}
          </Txt>
          {favorite ? <Icon name="star" size={14} /> : null}
        </View>
        {line ? (
          <>
            <Txt v="feat" num style={{ textAlign }}>
              {line.big}
            </Txt>
            <Txt v="small" c="muted" num style={{ textAlign }}>
              {line.rest}
            </Txt>
          </>
        ) : (
          <Txt c="muted" num style={{ textAlign }}>
            {row.type === 'upcoming'
              ? season
                ? `${season.cells.map((cell) => `${cell.value} ${cell.label}`).join(', ')}\n${season.caption.replace(' · ', ', ')}`
                : game.status === 'SCHEDULED'
                  ? 'Plays this night'
                  : upcomingLine(game.status)
              : whyNot(row)}
          </Txt>
        )}
      </Tap>
      {withGame ? (
        <Tap
          accessibilityRole="link"
          accessibilityLabel={`${scoreText(withTeamNames(game))}, ${statusLabel(game)}${series ? `, ${spokenSeries(game)}` : ''}, open game`}
          onPress={() => router.push(`/game/${game.id}`)}
          style={{ minHeight: layout.target, justifyContent: 'center', marginTop: -space.xs }}
        >
          <Txt v="strong" c={game.status === 'LIVE' ? 'horn' : 'paint'} num style={{ textAlign }}>
            {gameWords(light)}
          </Txt>
          {series ? (
            <Txt v="small" c="muted" num style={{ textAlign }}>
              {series}
            </Txt>
          ) : null}
        </Tap>
      ) : null}
    </View>
  );
}

// A game between others: a faint pair of planets and the score.
export function FaintGame({ game, width }: { game: DayGameResponse; width: number }) {
  const { away, home, league } = game;
  const { tight } = useRoom();
  const lost = (own: typeof away, other: typeof away) =>
    own.score !== null && other.score !== null && own.score < other.score;
  const done = game.status === 'FINAL';
  const status = done
    ? game.endedIn === 'OT' || game.endedIn === 'SO'
      ? game.endedIn
      : null
    : statusLabel(game);
  const series = seriesBrief(game)?.replaceAll(' · ', ', ');
  const side = (team: typeof away, other: typeof away) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      {tight ? null : <Planet league={league} abbrev={team.abbrev} size={18} />}
      <Txt c={lost(team, other) ? 'muted' : 'ink'} style={{ minWidth: 46 }}>
        {team.abbrev}
      </Txt>
      <Txt v={lost(team, other) ? 'body' : 'strong'} c={lost(team, other) ? 'muted' : 'ink'} num>
        {team.score ?? ''}
      </Txt>
    </View>
  );
  return (
    <Tap
      accessibilityLabel={[
        scoreText(withTeamNames(game)),
        statusLabel(game),
        league,
        spokenSeries(game),
        'open game',
      ]
        .filter(Boolean)
        .join(', ')}
      onPress={() => router.push(`/game/${game.id}`)}
      style={{ width, minHeight: layout.target, justifyContent: 'center', paddingVertical: 6 }}
    >
      {side(away, home)}
      {side(home, away)}
      {status || series ? (
        <Txt v="small" c={game.status === 'LIVE' ? 'horn' : 'muted'} num>
          {[status, series].filter(Boolean).join(', ')}
        </Txt>
      ) : null}
    </Tap>
  );
}

const sameGame = (a: Light, b: Light | undefined) =>
  b !== undefined && a.game.id === b.game.id && a.row.side === b.row.side;

// Teammates together, in the night's order.
const sides = (lights: readonly Light[]): Light[][] =>
  lights.reduce<Light[][]>((groups, light) => {
    const own = groups.find((g) => sameGame(light, g[0]));
    if (own) own.push(light);
    else groups.push([light]);
    return groups;
  }, []);

const AXIS = 62;
const SKY = 78;
// Where the stars of a night stand across the column of sky: uneven, as stars are, and the same every time.
const DRIFT = [0.62, 0.3, 0.76, 0.42, 0.22, 0.68, 0.5];
const drift = (i: number) => (DRIFT[i % DRIFT.length] ?? 0.5) * SKY;

// A star with its words, and its part of the line to the ones above and below.
function LightRow({
  light,
  order,
  first,
  last,
  withGame,
  country,
}: {
  light: Light;
  order: number;
  first: boolean;
  last: boolean;
  withGame: boolean;
  country: string | null;
}) {
  const c = useColors();
  const [height, setHeight] = useState(0);
  const played = light.row.type === 'line';
  const size = played ? starSize(light.glow) : 34;
  const x = drift(order);
  const y = 26;
  const above = (drift(order - 1 < 0 ? order : order - 1) + x) / 2;
  const below = (drift(order + 1) + x) / 2;
  return (
    <View style={{ flexDirection: 'row' }} onLayout={laidOut((l) => setHeight(l.height))}>
      <View aria-hidden style={{ width: SKY }}>
        <Svg width={SKY} height={height} style={{ position: 'absolute', top: 0, left: 0 }}>
          {first ? null : (
            <SvgLine
              x1={above}
              y1={0}
              x2={x}
              y2={y}
              stroke={c.muted}
              strokeWidth={1}
              opacity={0.6}
            />
          )}
          {last ? null : (
            <SvgLine
              x1={x}
              y1={y}
              x2={below}
              y2={height}
              stroke={c.muted}
              strokeWidth={1}
              opacity={0.6}
            />
          )}
        </Svg>
        <View style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }}>
          <ComesOut order={order}>
            <Star glow={light.glow} size={size} gold={light.favorite} hollow={!played} />
          </ComesOut>
        </View>
      </View>
      <View style={{ flex: 1, paddingBottom: withGame ? space.md : 0 }}>
        <LightWords light={light} withGame={withGame} country={country} />
      </View>
    </View>
  );
}

// The night by its hours, latest first: down the page is back in time. Your players are the stars, the other games
// the faint ones between them.
export function Hours({
  lights,
  others,
  room,
  countryOf,
}: {
  lights: readonly Light[];
  others: readonly DayGameResponse[];
  room: number;
  countryOf: (id: PublicId, code: CountryCode | null) => string | null;
}) {
  const c = useColors();
  const { tight, fontScale } = useRoom();
  const scale = Math.min(1.6, Math.max(1, fontScale));
  type Item = { start: string; light?: Light; game?: DayGameResponse };
  const items: Item[] = [
    ...lights.map((light) => ({ start: light.game.startTimeUtc, light })),
    ...others.map((game) => ({ start: game.startTimeUtc, game })),
  ];
  const hours = byHour(items, (i) => i.start);
  // Every star's place down the whole night, for the line through them.
  const order = new Map(
    hours.flatMap((h) => h.items.flatMap((i) => (i.light ? [i.light] : []))).map((l, i) => [l, i]),
  );
  // Large text needs the whole width: the hour then stands over its row and the sky beside it goes.
  const axis = tight ? 0 : AXIS * scale;
  const columnsRoom = room - axis;
  // A desktop sets the teams side by side, each its own constellation.
  const abreast = Math.max(1, Math.floor(columnsRoom / (360 * scale)));
  const n = Math.max(1, Math.floor(columnsRoom / (128 * Math.max(1, fontScale))));
  return (
    <View style={{ gap: space.lg }}>
      {hours.map((h) => {
        const mine = h.items.flatMap((i) => (i.light ? [i.light] : []));
        const faint = h.items.flatMap((i) => (i.game ? [i.game] : []));
        return (
          <View key={h.start} style={{ flexDirection: tight ? 'column' : 'row' }}>
            <View style={{ width: tight ? undefined : axis, paddingTop: 13 }}>
              <Txt
                v={mine.length > 0 ? 'strong' : 'body'}
                c="muted"
                num
                maxFontSizeMultiplier={1.6}
              >
                {clock(h.start)}
              </Txt>
            </View>
            <View style={{ flex: tight ? undefined : 1 }}>
              {tight ? (
                mine.map((light, i) => (
                  <LightWords
                    key={light.row.player.id}
                    light={light}
                    withGame={!sameGame(light, mine[i + 1])}
                    country={countryOf(light.row.player.id, light.row.player.nationality)}
                  />
                ))
              ) : (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {(abreast > 1 ? sides(mine) : [mine]).map((group) => (
                    <View key={group[0]?.row.player.id} style={{ width: columnsRoom / abreast }}>
                      {group.map((light, i) => (
                        <LightRow
                          key={light.row.player.id}
                          light={light}
                          order={order.get(light) ?? 0}
                          withGame={!sameGame(light, group[i + 1])}
                          first={abreast > 1 ? i === 0 : (order.get(light) ?? 0) === 0}
                          last={
                            abreast > 1
                              ? i === group.length - 1
                              : (order.get(light) ?? 0) === order.size - 1
                          }
                          country={countryOf(light.row.player.id, light.row.player.nationality)}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              )}
              {faint.length > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    borderTopWidth: mine.length > 0 ? 0 : 1,
                    borderTopColor: c.line,
                  }}
                >
                  {faint.map((g) => (
                    <FaintGame key={g.id} game={g} width={Math.floor(columnsRoom / n)} />
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}
