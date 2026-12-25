import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse, LineStats, PlayerRow } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { rowLabel, rowNote } from '../lib/format';
import { laidOut } from '../lib/laid-out';
import type { Preview, SeasonPreview } from '../lib/season-preview';
import {
  balancedColumns,
  columns,
  type LineKind,
  shootingLine,
  tileColumns,
  tileMin,
  tileSpans,
  tilesFit,
  values,
} from '../lib/stat-table';
import { teamName } from '../lib/team-names';
import { usePrefs } from '../state/prefs-store';
import { pressTint, type Theme, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { Measure } from './measure';
import { Bar, usePulse } from './skeleton';

// A tile's figure. A game's zeros step back, so on a page of lines the goal or the assist is what the eye meets.
const valueStyle = (t: Theme, value: string, small: boolean, zeros = small) => ({
  color: !zeros && value === '0' ? t.colors.textMuted : t.colors.text,
  fontVariant: ['tabular-nums' as const],
  ...(small ? t.type.statSmall : t.type.stat),
});

// A number over its muted label, on one line; `small` is the season grid, one step under a game's tiles.
export function StatTile({
  value,
  label,
  small = false,
  season,
}: {
  value: string;
  label: string | undefined;
  small?: boolean;
  // A season's zeros keep their ink; a game's step back at either size.
  season: boolean;
}) {
  const t = useTheme();
  return (
    <>
      <Text numberOfLines={1} style={valueStyle(t, value, small, season)}>
        {value}
      </Text>
      <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{label}</Text>
    </>
  );
}

// Shares of five columns, four narrow and one wide.
const LENT = { wide: 1.4, rest: 0.9 };
// And a goalie's: SV/SA, SV%, GA, DEC. "30/33" is the widest figure of all and a goals-against the narrowest.
const GOALIE = [1.7, 1.4, 0.9, 1];
const SHARES = 5;

// Tiles in fixed columns, as many per row as the sport takes (lib/stat-table), so a goalie's numbers
// sit under another goalie's; his wide SV/SA and SV% borrow from GA and DEC (GOALIE). Fewer columns when the
// width or a large font needs it, in even rows; `accessible` makes each tile one stop for the screen reader (the season grid).
// A game's line whose figure is wider than its column (a narrow window at a large zoom) sets the whole
// line a step smaller, so a "30/33" never breaks over two lines; the small grid has no smaller step, so
// it takes wider columns instead, fewer to a row.
export function TileGrid({
  kind,
  tiles,
  small = false,
  accessible = false,
}: {
  kind: LineKind;
  // `spoken`: the tile's words for a screen reader, where its value and label don't read as they look.
  tiles: { value: string; label: string | undefined; wide?: boolean; spoken?: string }[];
  small?: boolean;
  accessible?: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState<number | null>(null);
  const [needs, setNeeds] = useState<number[]>([]);
  const grid = (ratio: number, most = small ? 4 : 5) => {
    const min = tileMin(t.layout.statTile, fontScale, ratio);
    // A hockey season takes one line where every tile has room (seven at 412 dp), rather than 5 + 2.
    // Basketball's eight go 4 + 4, and so do a team's tiles.
    const line =
      small &&
      ratio < 1 &&
      kind !== 'basketball_player' &&
      width !== null &&
      width / tiles.length >= t.layout.tileLine * Math.max(1, fontScale);
    const n = line
      ? tiles.length
      : balancedColumns(kind, tiles.length, Math.min(most, tileColumns(kind, width, min)));
    const spans = tileSpans(
      kind,
      tiles.map((tile) => tile.wide ?? false),
      n,
    );
    return { n, spans, fits: tilesFit(width, spans, n, t.space.xs, needs) };
  };
  // A small grid's columns are as much narrower as its figures, unless one then doesn't fit.
  const scaled = small ? grid(t.type.statSmall.fontSize / t.type.stat.fontSize) : null;
  let full = scaled?.fits ? scaled : grid(1);
  // A season's figures are never cut: a team's "17-10-8" on a narrow phone takes a wider column instead.
  while (small && !full.fits && full.n > 1) full = grid(1, full.n - 1);
  // A skater's ice time is the one figure too wide for a fifth of a phone: it borrows from the other four, on
  // every skater's line alike, so a "9:45" stands in the same column as the "14:03" above it.
  const lent =
    !small && kind === 'hockey_skater' && tiles.length === full.n
      ? tiles.map((tile) => (tile.wide ? LENT.wide : LENT.rest))
      : !small && kind === 'hockey_goalie' && tiles.length <= GOALIE.length
        ? GOALIE.slice(0, tiles.length)
        : null;
  const lends = lent !== null && tilesFit(width, lent, SHARES, t.space.xs, needs);
  const n = lends ? SHARES : full.n;
  const spans = lends ? lent : full.spans;
  const fits = full.fits || lends;
  const step = small || !fits;
  const need = (i: number) =>
    laidOut(({ width: v }) =>
      setNeeds((p) => (p[i] === v ? p : Object.assign([...p], { [i]: v }))),
    );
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
          accessibilityLabel={tile.spoken}
          style={{ width: `${(100 * (spans[i] ?? 1)) / n}%`, paddingRight: t.space.xs }}
        >
          <StatTile value={tile.value} label={tile.label} small={step} season={small} />
        </View>
      ))}
      <Measure>
        {tiles.map((tile, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a column's place is its identity.
          <Text key={i} onLayout={need(i)} style={valueStyle(t, tile.value, small)}>
            {tile.value}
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
      <Bar width="85%" />
    </Animated.View>
  );
}

// A player's season going in, set apart from a game's numbers so neither reads as the other: a tinted panel that
// names the season, its figures in one line of text ("29 G  36 A"), never the large tiles, which are always a game's.
function SeasonPanel({ season }: { season: SeasonPreview | 'loading' }) {
  const t = useTheme();
  const muted = { color: t.colors.textMuted, ...t.type.meta };
  return (
    <View
      style={{
        gap: t.space.xs,
        paddingHorizontal: t.space.md,
        paddingVertical: t.space.sm,
        borderRadius: t.radius.control,
        backgroundColor: t.colors.season,
      }}
    >
      {season === 'loading' ? (
        <PreviewPlaceholder />
      ) : (
        <>
          <DotLine text={season.caption} style={muted} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: t.space.lg }}>
            {season.cells.map(({ label, value }) => (
              <Text key={label} style={{ fontVariant: ['tabular-nums'], ...muted }}>
                <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>{value}</Text>
                {`\u00a0${label}`}
              </Text>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

// One of your players in a game: the name, then his numbers as tiles (value large, label under), or
// one muted line (a caption, a note). `season` (an upcoming row) shows his season going in, in a panel of its own
// (SeasonPanel), or "No season stats yet" when his page has none. The whole row is one button for the screen reader.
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
  const cols = line ? columns(line.kind, 'today') : null;
  // Basketball's shooting, the one line the tiles leave out (the box score has it in columns).
  const shooting = line ? shootingLine(line) : null;
  // He sat out: his name and the reason on one line, a size under the names with numbers.
  const out = typeof caption === 'string' && !line;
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
          paddingVertical: out ? t.space.sm : t.space.md,
          // The tint reaches a little past the text, so a pressed row isn't cut at its letters.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
          <View
            style={
              out
                ? {
                    flex: 1,
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    columnGap: t.space.md,
                  }
                : { flex: 1 }
            }
          >
            <Text style={{ color: t.colors.text, ...(out ? t.type.bodyStrong : t.type.heading) }}>
              {title}
              {star ? <Text style={{ color: t.colors.accent }}>{'\u00a0★'}</Text> : null}
            </Text>
            {typeof caption === 'string' ? (
              // It shrinks, so a long reason wraps: on web a row's child keeps its full width otherwise.
              <View style={{ flexShrink: 1 }}>
                <DotLine text={caption} style={{ color: t.colors.textMuted, ...t.type.meta }} />
              </View>
            ) : (
              // A node caption brings its own type (the player page's result line).
              (caption ?? null)
            )}
            {season === 'none' ? (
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
        ) : season && season !== 'none' ? (
          <SeasonPanel season={season} />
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
  game: Pick<DayGameResponse, 'league' | 'status' | 'away' | 'home'>;
  divider: boolean;
  season?: Preview;
}) {
  const favorite = usePrefs((s) => s.favorites.includes(row.player.id));
  const label = rowLabel(row, game.status, teamName(game.league, game[row.side].abbrev), favorite);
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
