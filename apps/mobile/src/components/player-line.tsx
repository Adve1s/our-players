import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowCaption, rowLabel } from '../lib/format';
import {
  columns,
  type LineKind,
  shootingLine,
  tileColumns,
  tileSpans,
  values,
} from '../lib/stat-table';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';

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
// one muted line (a caption, a note). The whole row is one button for the screen reader. `team` hangs
// its color stripe in the box's padding beside the name, so a game with players on both sides says who
// played for whom while name, tiles and caption all start at one edge.
export function PlayerLine({
  title,
  caption,
  line,
  note,
  label,
  onPress,
  team,
  chevron = false,
  divider = false,
}: {
  title: string;
  caption?: ReactNode;
  line: LineStats | null;
  note: string | null;
  label: string;
  onPress: () => void;
  team?: { league: DayGameResponse['league']; abbrev: string };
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
            <View>
              {team ? (
                // As tall as the name, in the padding left of it.
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: -(t.space.sm + t.layout.stripe),
                    width: t.layout.stripe,
                    borderRadius: t.radius.full,
                    backgroundColor: t.teams[team.league][team.abbrev] ?? t.colors.border,
                  }}
                />
              ) : null}
              <Text style={{ color: t.colors.text, ...t.type.heading }}>{title}</Text>
            </View>
            {typeof caption === 'string' ? (
              <DotLine text={caption} style={{ color: t.colors.textMuted, ...t.type.meta }} />
            ) : caption ? (
              <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{caption}</Text>
            ) : null}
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

// A game's row for one of your players, on Today and the game page alike. A row without numbers says
// its side in words in one muted line ("for FLA · Waiting for stats").
export function GameRowLine({
  row,
  game,
  divider,
}: {
  row: PlayerRow;
  game: Pick<DayGameResponse, 'league' | 'status' | 'away' | 'home'>;
  divider: boolean;
}) {
  const abbrev = game[row.side].abbrev;
  return (
    <PlayerLine
      title={`${row.player.firstName} ${row.player.lastName}`}
      caption={rowCaption(row, game.status, abbrev)}
      line={row.type === 'line' ? row.line : null}
      note={null}
      label={rowLabel(row, game.status, abbrev)}
      onPress={() => router.push(`/player/${row.player.id}`)}
      team={{ league: game.league, abbrev }}
      divider={divider}
    />
  );
}
