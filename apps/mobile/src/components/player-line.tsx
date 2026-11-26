import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import { normalNote } from '../lib/player-page';
import {
  columns,
  heroSize,
  type LineKind,
  tileColumns,
  tileSpans,
  values,
} from '../lib/stat-table';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';

// A number over its muted label, at the grid's size: a line's statHero or stat, the season grid's headingBold.
export function StatTile({
  value,
  label,
  size,
}: {
  value: string;
  label: string | undefined;
  size: 'statHero' | 'stat' | 'headingBold';
}) {
  const t = useTheme();
  return (
    <>
      <Text style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type[size] }}>
        {value}
      </Text>
      <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{label}</Text>
    </>
  );
}

// Tiles in equal columns (lib/stat-table): four for every game line, so a goalie's numbers sit under a
// skater's and a basketball player's; the season grid (`small`, one step under) keeps a hockey player's
// five. Fewer columns when the width or a large font needs it; a line's values step down from statHero
// to stat when a column can't hold them, and a goalie's wide tiles take a bigger share when even stat
// would wrap. `accessible` makes each tile one stop (the season grid).
export function TileGrid({
  kind,
  tiles,
  small = false,
  accessible = false,
}: {
  kind: LineKind;
  tiles: { value: string; label: string | undefined; wide?: boolean }[];
  small?: boolean;
  accessible?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const n = tileColumns(
    kind,
    small ? 'season' : 'line',
    width,
    t.layout.statTile * Math.max(1, fontScale),
  );
  const column = width === null ? null : width / n;
  const size = small ? 'headingBold' : heroSize(column, fontScale);
  const spans = tileSpans(
    tiles.map((tile) => tile.wide ?? false),
    n,
    column,
    fontScale,
  );
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: t.space.sm }}
    >
      {tiles.map((tile, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
          key={i}
          accessible={accessible}
          style={{ width: `${(100 * (spans[i] ?? 1)) / n}%`, paddingRight: t.space.xs }}
        >
          <StatTile value={tile.value} label={tile.label} size={size} />
        </View>
      ))}
    </View>
  );
}

// One of your players in a game: the name, then his numbers as tiles (value large, label under), or
// one muted line (a caption, a note). The whole row is one button for the screen reader.
export function PlayerLine({
  title,
  star = false,
  caption,
  line,
  note,
  label,
  onPress,
  chevron = false,
  divider = false,
}: {
  title: string;
  // A favorite: an amber ★ after the name (the label says ", favorite").
  star?: boolean;
  caption?: ReactNode;
  line: LineStats | null;
  note: string | null;
  label: string;
  onPress: () => void;
  chevron?: boolean;
  divider?: boolean;
}) {
  const t = useTheme();
  const cols = line ? columns(line.kind, 'tiles') : null;
  // What the tiles leave out, worded as the player page's note: a skater's "+1 +/−", basketball's
  // shooting; a goalie's tiles hold his whole line. The row's label already reads both.
  const under = line && line.kind !== 'hockey_goalie' ? (normalNote(line)?.text ?? null) : null;
  return (
    <>
      {divider ? (
        <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={(state) => ({
          minHeight: t.layout.target,
          justifyContent: 'center',
          gap: t.space.sm,
          paddingVertical: t.space.md,
          // The tint reaches a little past the text, so a pressed row isn't cut at its letters.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.colors.text, ...t.type.heading }}>
              {title}
              {star ? <Text style={{ color: t.colors.accent }}>{'\u00a0★'}</Text> : null}
            </Text>
            {typeof caption === 'string' ? (
              <DotLine text={caption} style={{ color: t.colors.textMuted, ...t.type.meta }} />
            ) : (
              // A node caption brings its own type (the player page's result line).
              (caption ?? null)
            )}
          </View>
          {chevron ? (
            <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
          ) : null}
        </View>
        {line && cols ? (
          <TileGrid
            kind={line.kind}
            tiles={values(line, 'tiles').map((value, i) => ({
              value,
              label: cols[i]?.label,
              wide: cols[i]?.wide,
            }))}
          />
        ) : note ? (
          <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{note}</Text>
        ) : null}
        {under ? (
          <DotLine
            text={under}
            style={{ color: t.colors.textMuted, fontVariant: ['tabular-nums'], ...t.type.meta }}
          />
        ) : null}
      </Pressable>
    </>
  );
}

// A game's row for one of your players, on Today and the game page alike. Its side's header above
// names the team, so a row without numbers says only why ("DNP — Coach's decision"); the label still
// names the team for the screen reader.
export function GameRowLine({
  row,
  game,
  divider,
}: {
  row: PlayerRow;
  game: Pick<DayGameResponse, 'status' | 'away' | 'home'>;
  divider: boolean;
}) {
  const favorite = usePrefs((s) => s.favorites.includes(row.player.id));
  return (
    <PlayerLine
      title={`${row.player.firstName} ${row.player.lastName}`}
      star={favorite}
      caption={rowNote(row, game.status) ?? undefined}
      line={row.type === 'line' ? row.line : null}
      note={null}
      label={rowLabel(row, game.status, game[row.side].abbrev, favorite)}
      onPress={() => router.push(`/player/${row.player.id}`)}
      divider={divider}
    />
  );
}
