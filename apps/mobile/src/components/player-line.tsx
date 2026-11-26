import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import type { GameRanks } from '../lib/game-ranks';
import { normalNote } from '../lib/player-page';
import {
  columns,
  type LineKind,
  shootingLine,
  tileColumns,
  tileSpans,
  values,
} from '../lib/stat-table';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { NormalRows } from './normal-rows';

// A number over its muted label; `small` is the season grid, one step under a game's tiles.
export function StatTile({
  value,
  label,
  small = false,
}: {
  value: string;
  label: string | undefined;
  small?: boolean;
}) {
  const t = useTheme();
  return (
    <>
      <Text
        style={{
          color: t.colors.text,
          fontVariant: ['tabular-nums'],
          ...(small ? t.type.headingBold : t.type.stat),
        }}
      >
        {value}
      </Text>
      <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{label}</Text>
    </>
  );
}

// Tiles in fixed columns, as many per row as the sport takes (lib/stat-table), so a goalie's numbers
// sit under another goalie's and the season grid under the last game; a goalie's wide SV/SA and SV%
// take a column and a half, which puts GA and DEC under a skater's SOG and TOI. Fewer columns when the width or
// a large font needs it; `accessible` makes each tile one stop for the screen reader (the season grid).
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
  const n = tileColumns(kind, width, t.layout.statTile * Math.max(1, fontScale));
  const spans = tileSpans(
    kind,
    tiles.map((tile) => tile.wide ?? false),
    n,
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
          <StatTile value={tile.value} label={tile.label} small={small} />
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
  const cols = line ? columns(line.kind, 'today') : null;
  // Basketball's shooting, the one line the tiles leave out (the box score has it in columns).
  const shooting = line ? shootingLine(line) : null;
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
            tiles={values(line, 'today').map((value, i) => ({
              value,
              label: cols[i]?.label,
              wide: cols[i]?.wide,
            }))}
          />
        ) : note ? (
          <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{note}</Text>
        ) : null}
        {shooting ? (
          <DotLine
            text={shooting}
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

// A finished game's row for one of your players on the game page: the name opens his page, then his
// place in the game, stat by stat (the player page's comparison rows, with the game high as the full
// bar), the line they leave out, and the game highs others hold. Each row is a stop of its own, so the
// name's button says only who he is.
export function RankedRowLine({
  row,
  team,
  ranks,
  divider,
}: {
  row: PlayerRow & { type: 'line' };
  team: string;
  ranks: GameRanks;
  divider: boolean;
}) {
  const t = useTheme();
  const favorite = usePrefs((s) => s.favorites.includes(row.player.id));
  const name = `${row.player.firstName} ${row.player.lastName}`;
  const note = normalNote(row.line);
  const muted = {
    color: t.colors.textMuted,
    fontVariant: ['tabular-nums'],
    ...t.type.meta,
  } as const;
  return (
    <>
      <PlayerLine
        title={name}
        star={favorite}
        line={null}
        note={null}
        label={[name, favorite ? 'favorite' : null, team].filter(Boolean).join(', ')}
        onPress={() => router.push(`/player/${row.player.id}`)}
        divider={divider}
      />
      <View style={{ gap: t.space.sm, paddingBottom: t.space.md }}>
        <NormalRows
          heading={ranks.heading}
          rows={ranks.rows.map((r) => ({ ...r, delta: r.rank, multiple: null, better: r.top }))}
          tick={false}
        />
        {[note, ranks.highs].map((line) =>
          line ? (
            // One stop, spelled out: the screen reader can't say "+/−", "3PT" or "SOG".
            <View key={line.text} accessible accessibilityLabel={line.label}>
              <DotLine text={line.text} style={muted} />
            </View>
          ) : null,
        )}
      </View>
    </>
  );
}
