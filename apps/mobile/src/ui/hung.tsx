import { type PublicId, playoffText } from '@our-players/shared';
import { router } from 'expo-router';
import { View } from 'react-native';
import { rowLabel, startTime, upcomingLine } from '../lib/format';
import { wearsWhite } from '../lib/kits';
import { feat, type Hung, opponent, resultWords, whyNot } from '../lib/rail';
import { logDay } from '../lib/search-line';
import type { Preview } from '../lib/season-preview';
import { teamName, withTeamNames } from '../lib/team-names';
import { useRoom } from '../theme';
import { space } from '../tokens';
import { Icon, Tap } from './button';
import { Line, useGutter } from './page';
import { Hanging, Plank, Rail } from './rail';
import { Folded, Shirt } from './shirt';
import { Txt } from './text';

type NumberOf = (p: Hung['row']['player']) => string | null;

const chunk = <T,>(list: readonly T[], n: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

// The game line under a shirt, and its spoken form.
function gameLine({ game, row }: Hung, near?: number) {
  const words = resultWords(game, row.side);
  const live = game.status === 'LIVE';
  const status =
    game.status === 'SCHEDULED'
      ? null
      : live
        ? `Live${words ? ` ${words}` : ''}`
        : (words ?? upcomingLine(game.status));
  return {
    live,
    text: [status, opponent(game, row.side)].filter(Boolean).join(' '),
    spoken: [
      teamName(game.league, game[row.side].abbrev),
      status ?? startTime(game.startTimeUtc, game.gameDate, undefined, undefined, near),
      opponent(game, row.side, true),
      playoffText(withTeamNames(game))?.replaceAll(' · ', ', '),
      'open game',
    ]
      .filter(Boolean)
      .join(', '),
  };
}

function HungShirt({
  hung,
  width,
  room,
  order,
  number,
  favorite,
  season,
  near,
  country,
}: {
  hung: Hung;
  width: number;
  room: number;
  order: number;
  number: string | null;
  favorite: boolean;
  season: Preview;
  near?: number | undefined;
  country: string | null;
}) {
  const { game, row } = hung;
  const { player } = row;
  const { fontScale } = useRoom();
  const { abbrev } = game[row.side];
  const line = gameLine(hung, near);
  const done = row.type === 'line' ? feat(row.line) : null;
  const starts = game.status === 'SCHEDULED';
  const big =
    done?.big ??
    (starts
      ? startTime(game.startTimeUtc, game.gameDate, undefined, undefined, near)
      : upcomingLine(game.status));
  const form = typeof season === 'object' && season !== null ? season : null;
  const series = playoffText(game)?.replaceAll(' · ', ', ');
  return (
    <View style={{ width: room, alignItems: 'center' }}>
      <Tap
        accessibilityLabel={`${rowLabel(row, game.status, teamName(game.league, abbrev), favorite)}${form ? `, ${form.label}` : ''}, open player`}
        onPress={() => router.push(`/player/${player.id}`)}
        style={{ alignSelf: 'stretch', alignItems: 'center', borderRadius: 0, paddingBottom: 2 }}
      >
        <Hanging width={width} order={order}>
          <Shirt
            league={game.league}
            abbrev={abbrev}
            name={player.lastName}
            number={number}
            white={wearsWhite(game.league, row.side)}
            width={width}
          />
        </Hanging>
        <View style={{ alignItems: 'center', paddingHorizontal: space.xs, paddingTop: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            {favorite ? <Icon name="star" size={15} /> : null}
            {/* The shirt's own lettering doesn't grow with the system font, so the name is always written out too. */}
            <Txt v="small" c="muted" style={{ textAlign: 'center', flexShrink: 1 }}>
              {player.firstName} {player.lastName}
              {country ? `, ${country}` : ''}
            </Txt>
          </View>
          <Txt v="feat" num style={{ textAlign: 'center' }}>
            {big}
          </Txt>
          {done ? (
            <Txt v="small" num style={{ textAlign: 'center' }}>
              {done.rest}
            </Txt>
          ) : null}
          {form ? (
            <Txt v="small" num style={{ textAlign: 'center' }}>
              {form.cells.map((cell) => `${cell.value} ${cell.label}`).join(', ')}
              {`\n${form.caption.replace(' · ', ', ')}`}
            </Txt>
          ) : null}
        </View>
      </Tap>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={line.spoken}
        onPress={() => router.push(`/game/${game.id}`)}
        style={{
          minHeight: 48,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: space.sm,
        }}
      >
        <Txt
          v="strong"
          c={line.live ? 'horn' : 'paint'}
          num
          style={{ textAlign: 'center', fontSize: fontScale > 1.3 ? 15 : 16 }}
        >
          {line.text}
        </Txt>
        {series ? (
          <Txt v="small" c="muted" num style={{ textAlign: 'center' }}>
            {series}
          </Txt>
        ) : null}
      </Tap>
    </View>
  );
}

// Shirts on as many rails as they need: one large when he's alone, two abreast on a phone, a long rail on a desktop.
export function HungRails({
  list,
  numberOf,
  favorites,
  seasons,
  near,
  countryOf,
}: {
  list: Hung[];
  numberOf: NumberOf;
  favorites: readonly PublicId[];
  seasons: Partial<Record<PublicId, Preview>>;
  near?: number | undefined;
  countryOf: (h: Hung) => string | null;
}) {
  const { width, wide, fontScale } = useRoom();
  const edge = wide ? 24 : 6;
  // Two abreast while a column still holds "Won 137–131 in OT".
  const fits = Math.max(1, Math.floor((width - 2 * edge) / (165 * Math.max(1, fontScale))));
  const perRow = Math.min(list.length, wide ? Math.min(fits, 5) : Math.min(2, fits));
  const room = Math.min(wide ? 270 : 340, (width - 2 * edge) / perRow);
  const shirt =
    list.length === 1 ? Math.min(250, room * 0.86) : Math.min(wide ? 230 : 210, room - 8);
  return (
    <View style={{ gap: space.lg }}>
      {chunk(list, perRow).map((row, r) => (
        <View key={row[0]?.row.player.id}>
          <Rail />
          <View
            style={{
              flexDirection: 'row',
              justifyContent: wide ? 'space-evenly' : 'center',
              paddingHorizontal: edge,
            }}
          >
            {row.map((h, i) => (
              <HungShirt
                key={h.row.player.id}
                hung={h}
                width={shirt}
                room={room}
                order={r * perRow + i}
                number={numberOf(h.row.player)}
                favorite={favorites.includes(h.row.player.id)}
                season={seasons[h.row.player.id] ?? null}
                near={near}
                country={countryOf(h)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

// More players than a rail can show at a glance: the same facts, a line each.
export function HungRows({
  list,
  numberOf,
  favorites,
}: {
  list: Hung[];
  numberOf: NumberOf;
  favorites: readonly PublicId[];
}) {
  return (
    <View>
      {list.map((h) => {
        const { game, row } = h;
        const done = row.type === 'line' ? feat(row.line) : null;
        const { abbrev } = game[row.side];
        return (
          <View key={row.player.id}>
            <Line />
            <Tap
              accessibilityLabel={`${rowLabel(row, game.status, teamName(game.league, abbrev), favorites.includes(row.player.id))}, ${gameLine(h).text}, open player`}
              onPress={() => router.push(`/player/${row.player.id}`)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.md,
                paddingVertical: space.sm,
              }}
            >
              <Shirt
                league={game.league}
                abbrev={abbrev}
                name={row.player.lastName}
                number={numberOf(row.player)}
                white={wearsWhite(game.league, row.side)}
                width={62}
              />
              <View style={{ flex: 1 }}>
                <Txt v="strong">{`${row.player.firstName} ${row.player.lastName}`}</Txt>
                <Txt v="small" num>
                  {done ? `${done.big}, ${done.rest}` : upcomingLine(game.status)}
                </Txt>
                <Txt v="small" c="muted" num>
                  {gameLine(h).text}
                </Txt>
              </View>
            </Tap>
          </View>
        );
      })}
    </View>
  );
}

// The bench: whoever sat the night out, then the rest of the squad with the last thing each did, shirts folded on
// a plank. `today` dates the old games.
export function Bench({
  out,
  rest,
  numberOf,
  today,
}: {
  out: Hung[];
  rest: Hung[];
  numberOf: NumberOf;
  today: string;
}) {
  const { width, wide, fontScale } = useRoom();
  const gutter = useGutter();
  const list = [
    ...out.map((h) => ({ h, big: whyNot(h.row), small: gameLine(h).text })),
    ...rest.map((h) => ({
      h,
      big: h.row.type === 'line' ? feat(h.row.line).big : '',
      small: `${gameLine(h).text}, ${logDay(h.date, today)}`,
    })),
  ];
  const fits = Math.max(1, Math.floor((width - 2 * gutter) / (165 * Math.max(1, fontScale))));
  const perRow = Math.min(fits, wide ? 5 : 2);
  const room = Math.floor((width - 2 * gutter) / perRow);
  const shirt = Math.min(150, room - 28);
  return (
    <View style={{ gap: space.lg }}>
      {chunk(list, perRow).map((row) => (
        <View key={row[0]?.h.row.player.id}>
          <View style={{ flexDirection: 'row', paddingHorizontal: gutter }}>
            {row.map(({ h }) => (
              <View key={h.row.player.id} style={{ width: room, alignItems: 'center' }}>
                <Folded
                  league={h.game.league}
                  abbrev={h.game[h.row.side].abbrev}
                  name={h.row.player.lastName}
                  number={numberOf(h.row.player)}
                  white={wearsWhite(h.game.league, h.row.side)}
                  width={shirt}
                />
              </View>
            ))}
          </View>
          <Plank />
          <View style={{ flexDirection: 'row', paddingHorizontal: gutter }}>
            {row.map(({ h, big, small }) => {
              const { player } = h.row;
              return (
                <Tap
                  key={player.id}
                  accessibilityLabel={`${player.firstName} ${player.lastName}, ${big}, ${small}, open player`}
                  onPress={() => router.push(`/player/${player.id}`)}
                  style={{
                    width: room,
                    alignItems: 'center',
                    paddingTop: space.sm,
                    paddingBottom: space.xs,
                    paddingHorizontal: space.xs,
                    minHeight: 60,
                    borderRadius: 0,
                  }}
                >
                  <Txt v="small" c="muted" style={{ textAlign: 'center' }}>
                    {`${player.firstName} ${player.lastName}`}
                  </Txt>
                  <Txt v="strong" num style={{ textAlign: 'center' }}>
                    {big}
                  </Txt>
                  <Txt v="small" c="muted" num style={{ textAlign: 'center' }}>
                    {small}
                  </Txt>
                </Tap>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
