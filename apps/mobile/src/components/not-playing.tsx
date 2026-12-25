import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import { laidOut } from '../lib/laid-out';
import { seriesBrief } from '../lib/playoffs';
import { cardBand, gameHeader, sideHeader } from '../lib/side';
import { teamName } from '../lib/team-names';
import { trustedRoom } from '../lib/tonight';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { Measure } from './measure';

type Sides = { side: 'away' | 'home'; rows: PlayerRow[] }[];

// Your players who sat out, in one box under the cards: a line each, his game small at the right. A card per
// game made "Not in lineup" as large as a 30-point night. The left half opens the player, the right the game,
// as a card's rows and band do.
export function NotPlaying({
  games,
  now,
}: {
  games: { game: DayGameResponse; sides: Sides }[];
  now?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        overflow: 'hidden',
      }}
    >
      {games.map(({ game, sides }, i) => (
        <View key={game.id}>
          {i > 0 ? (
            <View
              style={{
                height: t.layout.hairline,
                marginHorizontal: t.space.lg,
                backgroundColor: t.colors.border,
              }}
            />
          ) : null}
          <Missed game={game} sides={sides} now={now} />
        </View>
      ))}
    </View>
  );
}

// One game: its players beside its score, or over it when a name's or reason's longest word wouldn't fit beside
// the score unbroken (a narrow window, a large font). Both are measured unwrapped.
function Missed({ game, sides, now }: { game: DayGameResponse; sides: Sides; now?: number }) {
  const t = useTheme();
  const only = sides.length === 1 ? sides[0]?.side : undefined;
  const rows = sides.flatMap((s) => s.rows);
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const words = [
    ...rows
      .flatMap((r) => `${r.player.firstName} ${r.player.lastName}\u00a0★`.split(' '))
      .map((text) => ({ text, type: t.type.bodyStrong })),
    ...rows
      .flatMap((r) => note(game, r, only === undefined).split(' '))
      .map((text) => ({ text, type: t.type.meta })),
  ];
  const word = Math.max(0, ...words.map((_, i) => w[i] ?? 0));
  const room = trustedRoom(w.row);
  const beside = room === null || word + (w.score ?? 0) + 2 * (t.space.lg + t.space.sm) <= room;
  return (
    <View onLayout={on('row')} style={{ flexDirection: beside ? 'row' : 'column' }}>
      <View style={beside ? { flex: 1 } : undefined}>
        {rows.map((row) => (
          <Name key={row.player.id} game={game} row={row} coded={only === undefined} />
        ))}
      </View>
      <Score game={game} only={only} now={now} beside={beside} />
      <Measure>
        {words.map(({ text, type }, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a word's place is its identity.
          <Text key={i} onLayout={on(`${i}`)} style={type}>
            {text}
          </Text>
        ))}
        <View onLayout={on('score')}>
          <ScoreText game={game} only={only} now={now} />
        </View>
      </Measure>
    </View>
  );
}

// Why he sat out; `coded`: with your players on both teams, after his team's code.
const note = (game: DayGameResponse, row: PlayerRow, coded: boolean): string =>
  [coded ? game[row.side].abbrev : null, rowNote(row, game.status)].filter(Boolean).join(' · ');

function Name({ game, row, coded }: { game: DayGameResponse; row: PlayerRow; coded: boolean }) {
  const t = useTheme();
  const favorite = usePrefs((s) => s.favorites.includes(row.player.id));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rowLabel(
        row,
        game.status,
        teamName(game.league, game[row.side].abbrev),
        favorite,
      )}
      onPress={() => router.push(`/player/${row.player.id}`)}
      style={(state) => ({
        minHeight: t.layout.rowTwoLine,
        justifyContent: 'center',
        paddingVertical: t.space.sm,
        paddingLeft: t.space.lg,
        paddingRight: t.space.sm,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
        {`${row.player.firstName} ${row.player.lastName}`}
        {favorite ? <Text style={{ color: t.colors.accent }}>{'\u00a0★'}</Text> : null}
      </Text>
      <DotLine
        text={note(game, row, coded)}
        style={{ color: t.colors.textMuted, ...t.type.meta }}
      />
    </Pressable>
  );
}

type ScoreProps = { game: DayGameResponse; only?: 'away' | 'home'; now?: number };

const headerOf = ({ game, only, now }: ScoreProps) =>
  only
    ? sideHeader(game, only, undefined, undefined, now)
    : gameHeader(game, undefined, undefined, now);

function Score({ beside, ...props }: ScoreProps & { beside: boolean }) {
  const t = useTheme();
  const { game } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${headerOf(props).label}, open game`}
      onPress={() => router.push(`/game/${game.id}`)}
      style={(state) => ({
        minHeight: beside ? t.layout.rowTwoLine : t.layout.target,
        justifyContent: 'center',
        alignItems: beside ? 'flex-end' : 'flex-start',
        paddingVertical: t.space.sm,
        paddingLeft: beside ? t.space.sm : t.space.lg,
        paddingRight: t.space.lg,
        backgroundColor: pressTint(t, state),
      })}
    >
      <ScoreText {...props} end={beside} />
    </Pressable>
  );
}

// "CBJ 3–4 PIT" over "Final · NHL", and in the playoffs the series. Plain texts, not a DotLine: its flexWrap broke
// a line that had room on the owner's Android phone.
function ScoreText({ end = true, ...props }: ScoreProps & { end?: boolean }) {
  const t = useTheme();
  const { game, only } = props;
  const own = only ?? 'away';
  const other = own === 'away' ? 'home' : 'away';
  const band = cardBand(game, own, headerOf(props));
  const side = (won: boolean) =>
    band.mark !== null && !won
      ? { color: t.colors.textMuted, ...t.type.body }
      : { color: t.colors.text, ...t.type.bodyStrong };
  const mine = side(band.mark !== 'L');
  const theirs = side(band.mark !== 'W');
  const textAlign = end ? ('right' as const) : ('left' as const);
  const muted = { color: t.colors.textMuted, textAlign, ...t.type.meta };
  const series = seriesBrief(game);
  return (
    <>
      <Text style={{ fontVariant: ['tabular-nums'], textAlign }}>
        <Text style={mine}>
          {game[own].abbrev}
          {band.score ? ` ${band.score[0]}` : ''}
        </Text>
        <Text style={{ color: t.colors.textMuted, ...t.type.body }}>
          {band.score ? '–' : ' · '}
        </Text>
        <Text style={theirs}>
          {band.score ? `${band.score[1]} ` : ''}
          {game[other].abbrev}
        </Text>
      </Text>
      <View style={{ flexDirection: 'row', gap: t.space.xs }}>
        <Text style={muted}>{band.status}</Text>
        <Text style={muted}>·</Text>
        <Text style={muted}>{game.league}</Text>
      </View>
      {series ? <Text style={muted}>{series}</Text> : null}
    </>
  );
}
