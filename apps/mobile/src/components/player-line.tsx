import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import { type Column, columns, values } from '../lib/stat-table';
import { useTheme } from '../theme';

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

// One of your players in a game: the name, then his numbers as tiles (value large, label under), or
// a note (DNP, not in lineup). The whole row is one button for the screen reader. `team` puts its
// color stripe before the name, so a game with players on both sides says who played for whom.
export function PlayerLine({
  title,
  caption,
  columns,
  values,
  note,
  label,
  onPress,
  team,
  chevron = false,
  divider = false,
}: {
  title: string;
  caption?: string;
  columns: Column[] | null;
  values: string[] | null;
  note: string | null;
  label: string;
  onPress: () => void;
  team?: { league: DayGameResponse['league']; abbrev: string };
  chevron?: boolean;
  divider?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: t.layout.target,
        justifyContent: 'center',
        gap: t.space.sm,
        paddingVertical: t.space.md,
        borderTopWidth: divider ? t.layout.hairline : 0,
        borderTopColor: t.colors.border,
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        {team ? (
          <View
            style={{
              width: t.layout.stripe,
              alignSelf: 'stretch',
              borderRadius: t.radius.full,
              backgroundColor: t.teams[team.league][team.abbrev] ?? t.colors.border,
            }}
          />
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={{ color: t.colors.text, ...t.type.heading }}>{title}</Text>
          {caption ? (
            <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{caption}</Text>
          ) : null}
        </View>
        {chevron ? (
          <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
        ) : null}
      </View>
      {values && columns ? (
        // Tiles share the width and wrap onto a second line when a large font needs it.
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: t.space.md,
            rowGap: t.space.sm,
          }}
        >
          {values.map((value, i) => (
            <View
              // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
              key={i}
              style={{ flexGrow: 1, minWidth: t.layout.statTile * Math.max(1, fontScale) }}
            >
              <StatTile value={value} label={columns[i]?.label} />
            </View>
          ))}
        </View>
      ) : note ? (
        <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{note}</Text>
      ) : null}
    </Pressable>
  );
}

// A game's row for one of your players, on Today and the game page alike.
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
      // A scheduled row has no numbers yet, so it says the side in words too.
      caption={row.type === 'upcoming' ? `for ${abbrev}` : undefined}
      columns={row.type === 'line' ? columns(row.line.kind, 'today') : null}
      values={row.type === 'line' ? values(row.line, 'today') : null}
      note={rowNote(row, game.status)}
      label={rowLabel(row, game.status, abbrev)}
      onPress={() => router.push(`/player/${row.player.id}`)}
      team={{ league: game.league, abbrev }}
      divider={divider}
    />
  );
}
