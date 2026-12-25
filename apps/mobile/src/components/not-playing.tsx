import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import { cardBand, gameHeader, sideHeader } from '../lib/side';
import { teamName } from '../lib/team-names';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';

// Your players who sat out, in one box under the cards: a line each, his game small at the right. A card per
// game made "Not in lineup" as large as a 30-point night. The left half opens the player, the right the game,
// as a card's rows and band do.
export function NotPlaying({
  games,
  now,
}: {
  games: { game: DayGameResponse; sides: { side: 'away' | 'home'; rows: PlayerRow[] }[] }[];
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
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              {sides
                .flatMap((s) => s.rows)
                .map((row) => (
                  <Name key={row.player.id} game={game} row={row} />
                ))}
            </View>
            <Score game={game} only={sides.length === 1 ? sides[0]?.side : undefined} now={now} />
          </View>
        </View>
      ))}
    </View>
  );
}

function Name({ game, row }: { game: DayGameResponse; row: PlayerRow }) {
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
        text={rowNote(row, game.status) ?? ''}
        style={{ color: t.colors.textMuted, ...t.type.meta }}
      />
    </Pressable>
  );
}

function Score({
  game,
  only,
  now,
}: {
  game: DayGameResponse;
  only?: 'away' | 'home';
  now?: number;
}) {
  const t = useTheme();
  const own = only ?? 'away';
  const other = own === 'away' ? 'home' : 'away';
  const header = only
    ? sideHeader(game, only, undefined, undefined, now)
    : gameHeader(game, undefined, undefined, now);
  const band = cardBand(game, own, header);
  const side = (won: boolean) =>
    band.mark !== null && !won
      ? { color: t.colors.textMuted, ...t.type.body }
      : { color: t.colors.text, ...t.type.bodyStrong };
  const mine = side(band.mark !== 'L');
  const theirs = side(band.mark !== 'W');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${header.label}, open game`}
      onPress={() => router.push(`/game/${game.id}`)}
      style={(state) => ({
        maxWidth: '50%',
        minHeight: t.layout.rowTwoLine,
        justifyContent: 'center',
        alignItems: 'flex-end',
        paddingVertical: t.space.sm,
        paddingLeft: t.space.sm,
        paddingRight: t.space.lg,
        backgroundColor: pressTint(t, state),
      })}
    >
      <Text style={{ fontVariant: ['tabular-nums'], textAlign: 'right' }}>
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
      <DotLine
        text={`${band.status} · ${game.league}`}
        style={{ color: t.colors.textMuted, ...t.type.meta }}
      />
    </Pressable>
  );
}
