import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowLabel, rowNote, statWord } from '../lib/format';
import { laidOut } from '../lib/laid-out';
import type { Preview } from '../lib/season-preview';
import {
  columns,
  type LineKind,
  labelColumns,
  shootingLine,
  tileColumns,
  tileMin,
  tileSpans,
  tilesFit,
  values,
} from '../lib/stat-table';
import { usePrefs } from '../state/prefs-store';
import { pressTint, type Theme, useTheme } from '../theme';
import { FONTS } from '../tokens';
import { DotLine } from './dot-line';
import { Measure } from './measure';
import { Bar, usePulse } from './skeleton';

// A tile's figure; a goalie's decision ("W", "OTL") is a word, so it takes the text face at the same size.
const valueStyle = (t: Theme, value: string, small: boolean) => ({
  color: t.colors.text,
  fontVariant: ['tabular-nums' as const],
  ...(small ? t.type.statSmall : t.type.stat),
  ...(/^[A-Z]+$/.test(value) ? { fontFamily: FONTS.bold } : null),
});

const labelStyle = (t: Theme) => ({ color: t.colors.textMuted, ...t.type.label });

// A number over its muted label, on one line; `small` is the season grid, one step under a game's tiles.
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
      <Text numberOfLines={1} style={valueStyle(t, value, small)}>
        {value}
      </Text>
      {/* A word may take half the tile's right padding (labelColumns counts it), so "avg ice time" stays
          on one line in a 412 dp season grid's fifth of the row and the next column still starts clear. */}
      <Text style={[labelStyle(t), { marginRight: -t.space.xs / 2 }]}>{label}</Text>
    </>
  );
}

// Tiles in fixed columns, as many per row as the sport takes (lib/stat-table), so a goalie's numbers
// sit under another goalie's and the season grid under the last game; a goalie's wide SV/SA and SV%
// take a column and a half, which puts GA and DEC under a skater's SOG and TOI. Fewer columns when the width or
// a large font needs it, in even rows; `accessible` makes each tile one stop for the screen reader (the season grid).
// A game's line whose figure is wider than its column (a narrow window at a large zoom) sets the whole
// line a step smaller, so a "30/33" never breaks over two lines; the small grid has no smaller step, so
// it keeps the wider columns instead. Tiles take a stat's code ("PTS") and show its word ("points",
// lib/format's statWord); a word wider than its column drops a column (labelColumns), never wraps.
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
  const [needs, setNeeds] = useState<number[]>([]);
  const [words, setWords] = useState<number[]>([]);
  const wide = tiles.map((tile) => tile.wide ?? false);
  const labels = tiles.map((tile) => tile.label && statWord(tile.label, tile.value));
  const grid = (ratio: number) => {
    const max = tileColumns(kind, width, tileMin(t.layout.statTile, fontScale, ratio));
    const n = labelColumns(kind, wide, width, max, t.space.xs / 2, words);
    const spans = tileSpans(kind, wide, n);
    return { n, spans, fits: tilesFit(width, spans, n, t.space.xs, needs) };
  };
  // A small grid's columns are as much narrower as its figures, unless one then doesn't fit.
  const scaled = small ? grid(t.type.statSmall.fontSize / t.type.stat.fontSize) : null;
  const { n, spans, fits } = scaled?.fits ? scaled : grid(1);
  const step = small || !fits;
  const measured = (set: typeof setNeeds) => (i: number) =>
    laidOut(({ width: v }) => set((p) => (p[i] === v ? p : Object.assign([...p], { [i]: v }))));
  const need = measured(setNeeds);
  const word = measured(setWords);
  return (
    <View
      onLayout={laidOut((l) => setWidth(l.width))}
      style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: t.space.sm }}
    >
      {tiles.map((tile, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
          key={i}
          accessible={accessible}
          style={{ width: `${(100 * (spans[i] ?? 1)) / n}%`, paddingRight: t.space.xs }}
        >
          <StatTile value={tile.value} label={labels[i]} small={step} />
        </View>
      ))}
      <Measure>
        {tiles.map((tile, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
          <Text key={i} onLayout={need(i)} style={valueStyle(t, tile.value, small)}>
            {tile.value}
          </Text>
        ))}
        {labels.map((label, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
          <Text key={i} onLayout={word(i)} style={labelStyle(t)}>
            {label}
          </Text>
        ))}
      </Measure>
    </View>
  );
}

// A season preview's two lines while the player's page loads: still under reduce motion.
function PreviewPlaceholder() {
  const t = useTheme();
  const pulse = usePulse();
  return (
    <Animated.View aria-hidden style={{ gap: t.space.sm, opacity: pulse }}>
      <Bar width="55%" />
      <Bar width="85%" height={t.space.xl} />
    </Animated.View>
  );
}

// One of your players in a game: the name, then his numbers as tiles (value large, label under), or
// one muted line (a caption, a note). `season` (an upcoming row) shows his season going in: a muted
// "Last season · 72 games" (lib/season-preview's cardPreviews) under the name over the season grid's small
// tiles, or "No season stats yet" when his page has none. The whole row is one button for the screen reader.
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
  season = null,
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
  season?: Preview;
}) {
  const t = useTheme();
  const preview = typeof season === 'object' ? season : null;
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
            {preview ? (
              <DotLine
                text={preview.caption}
                style={{ color: t.colors.textMuted, ...t.type.meta }}
              />
            ) : season === 'none' ? (
              <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>No season stats yet</Text>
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
        ) : preview ? (
          <TileGrid kind={preview.kind} tiles={preview.cells} small />
        ) : season === 'loading' ? (
          <PreviewPlaceholder />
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
// names the team for the screen reader. `season` is an upcoming row's preview (lib/season-preview), its
// words at the label's end.
export function GameRowLine({
  row,
  game,
  divider,
  season = null,
}: {
  row: PlayerRow;
  game: Pick<DayGameResponse, 'status' | 'away' | 'home'>;
  divider: boolean;
  season?: Preview;
}) {
  const favorite = usePrefs((s) => s.favorites.includes(row.player.id));
  const label = rowLabel(row, game.status, game[row.side].abbrev, favorite);
  return (
    <PlayerLine
      title={`${row.player.firstName} ${row.player.lastName}`}
      star={favorite}
      caption={rowNote(row, game.status) ?? undefined}
      line={row.type === 'line' ? row.line : null}
      note={null}
      label={
        typeof season === 'object' && season
          ? `${label}, ${season.label}`
          : season === 'none'
            ? `${label}, no season stats yet`
            : label
      }
      onPress={() => router.push(`/player/${row.player.id}`)}
      divider={divider}
      season={season}
    />
  );
}
