import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ApiError,
  type GameLogEntry,
  localDate,
  type PlayerResponse,
  playoffText,
  type SeasonStatsEntry,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePlayer } from '../../api/queries';
import { useBarEdge } from '../../components/bar-edge';
import { Caption } from '../../components/caption';
import { Section } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { DotLine } from '../../components/dot-line';
import { ErrorPage } from '../../components/error-state';
import { FlagChip } from '../../components/flag-chip';
import { goHome } from '../../components/home-button';
import { MarkToggles } from '../../components/mark-button';
import { TeamStripe } from '../../components/matchup';
import { Measure } from '../../components/measure';
import { NormalRows } from '../../components/normal-rows';
import { Notice } from '../../components/notice';
import { PlayerLine, TileGrid } from '../../components/player-line';
import { ResultTag } from '../../components/result-tag';
import { Skeleton } from '../../components/skeleton';
import { StatTable } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import { pageId, rowLabel, rowNote, rowText } from '../../lib/format';
import { laidOut } from '../../lib/laid-out';
import {
  baseline,
  capHeight,
  factCells,
  jerseyFits,
  type LogResult,
  logLead,
  logResult,
  logResultLabel,
  normalNote,
  normalRows,
  playerRole,
  roleTeamId,
  seasonCells,
  seasonHeading,
} from '../../lib/player-page';
import { logGroups, spokenSeries } from '../../lib/playoffs';
import { lastTeam, logDay, logSeasons } from '../../lib/search-line';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { withTeamNames } from '../../lib/team-names';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { pressTint, useHeaderInset, useTheme } from '../../theme';

// The hero sits on the page, not in a box: flag chip, name, "Right wing, Pittsburgh Penguins", then the facts
// in one muted line ("Age 33 · Born Pontiac, United States"), so the Last game comes up a card sooner.
// Beside the first three his number, large, after his team's stripe: what a fan knows him by without a
// photo. Its ink ends on the name's line, so the facts run the full width under both. When the name's
// longest word wouldn't fit beside it, the number goes back into the role line ("#17 Right wing,
// Pittsburgh Penguins") and the hero is one column.
function Bio({ player }: { player: PlayerResponse }) {
  const t = useTheme();
  const facts = factCells(player, localDate(new Date())).map((f) => `${f.label} ${f.value}`);
  const name = `${player.firstName} ${player.lastName}`;
  const words = name.split(' ');
  // The row's room and height (chip, name and role; the column takes none), each name word's width and
  // the column's size, measured unwrapped.
  const [hero, setHero] = useState<{ width: number; height: number } | null>(null);
  const [w, setW] = useState<Record<string, number>>({});
  const [col, setCol] = useState<{ width: number; height: number } | undefined>(undefined);
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const gap = t.space.md;
  // The figures' baseline sits on the hero's second line's: the name's first with a chip, else the role
  // line. That line's top (measured) plus its baseline is also where the column's ink ends.
  const { fontScale } = useWindowDimensions();
  const [lineY, setLineY] = useState<number | null>(null);
  const chip = player.nationality !== null;
  const teamId = roleTeamId(player);
  // The role line's link is a 48 dp target; the margins hand the room around the line back, so nothing moves.
  const slack = (t.layout.target - t.type.body.lineHeight) / 2;
  // The line's text starts that far into the link.
  const inset = !chip && teamId ? slack : 0;
  const onLine = laidOut(({ y }) => setLineY((p) => (p === y + inset ? p : y + inset)));
  const inkEnd =
    lineY === null ? null : lineY + baseline(chip ? t.type.title : t.type.body, fontScale);
  // Until the column is measured the role line carries the number ("#17 Center"), so it never goes missing.
  const jersey =
    player.jersey !== null &&
    col !== undefined &&
    jerseyFits(
      words.map((_, i) => w[i]),
      inkEnd !== null ? { width: col.width, height: inkEnd } : col,
      hero,
      gap,
      // Clear of the facts line under the row, else of the hidden note, md under the hero.
      facts.length > 0 ? 0 : t.space.sm,
    );
  const role = playerRole(player, !jersey);
  const team = player.team?.abbrev ?? lastTeam(player);
  const column =
    player.jersey === null ? null : (
      // A drawn number, so an image to the screen reader, read after the role line, as the fallback's
      // "#17" is, and before the facts (web drops a label on a plain view).
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Number ${player.jersey}`}
        style={{ flexDirection: 'row', gap: t.space.sm }}
      >
        {team ? (
          // The stripe runs the figures' ink, not their line box.
          <View
            style={{
              flexDirection: 'row',
              marginTop: baseline(t.type.jersey, fontScale) - capHeight(t.type.jersey, fontScale),
              height: capHeight(t.type.jersey, fontScale),
            }}
          >
            <TeamStripe league={player.league} abbrev={team} />
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <Text style={{ color: t.colors.textMuted, ...t.type.jerseyHash }}>#</Text>
          <Text style={{ color: t.colors.textMuted, ...t.type.jersey }}>{player.jersey}</Text>
        </View>
      </View>
    );
  return (
    <View style={{ paddingHorizontal: t.space.xs, gap: t.space.xs }}>
      <View
        onLayout={laidOut(({ width, height }) => setHero({ width, height }))}
        style={{ flexDirection: 'row', gap }}
      >
        <View style={{ flex: 1, minWidth: 0, gap: t.space.xs }}>
          {player.nationality ? <FlagChip code={player.nationality} /> : null}
          <Text
            accessibilityRole="header"
            onLayout={chip ? onLine : undefined}
            style={{ color: t.colors.text, ...t.type.title }}
          >
            {name}
          </Text>
          {teamId ? (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`${role}, open team`}
              onPress={() => router.push(`/team/${teamId}`)}
              onLayout={chip ? undefined : onLine}
              style={{
                alignSelf: 'flex-start',
                paddingVertical: slack,
                marginVertical: -slack,
                // Room for the ›: it hangs into the gap, so a line that just fitted without it still does.
                marginRight: t.space.xs - gap,
              }}
            >
              {(state) => (
                // The tint keeps to the line: over the whole target it would cover the name and the facts.
                <View
                  style={{
                    marginHorizontal: -t.space.xs,
                    paddingHorizontal: t.space.xs,
                    borderRadius: t.radius.tag,
                    backgroundColor: pressTint(t, state),
                  }}
                >
                  {/* The › in the text, so it follows the last word when the line wraps. It scales with the text,
                      or on Android its smaller line height could squeeze that line; on web the icon font's
                      baseline would make the line a pixel taller. */}
                  <Text style={{ color: t.colors.textMuted, ...t.type.body }}>
                    {role}
                    <Ionicons
                      name="chevron-forward"
                      size={t.icon.inline}
                      color={t.colors.textMuted}
                      allowFontScaling
                      style={Platform.OS === 'web' ? { lineHeight: t.icon.inline } : undefined}
                    />
                  </Text>
                </View>
              )}
            </Pressable>
          ) : (
            <Text
              onLayout={chip ? undefined : onLine}
              style={{ color: t.colors.textMuted, ...t.type.body }}
            >
              {role}
            </Text>
          )}
        </View>
        {jersey && col ? (
          // The column's width in the row but no height, so the Last game never moves; its ink ends on
          // the second line's baseline. Absolute, not under a 0-high box: Android would measure the
          // figures 0 px high and never draw them.
          <View style={{ flexShrink: 0, width: col.width }}>
            <View
              style={{
                position: 'absolute',
                right: 0,
                top: inkEnd === null ? 0 : inkEnd - baseline(t.type.jersey, fontScale),
              }}
            >
              {column}
            </View>
          </View>
        ) : null}
        {column ? (
          <Measure>
            {words.map((word, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a name can repeat a word.
              <Text key={i} onLayout={on(String(i))} style={t.type.title}>
                {word}
              </Text>
            ))}
            <View onLayout={laidOut(({ width, height }) => setCol({ width, height }))}>
              {column}
            </View>
          </Measure>
        ) : null}
      </View>
      {facts.length > 0 ? (
        // One stop, a comma where the line has a dot. Touches pass through to the role link's target under it.
        <View accessible accessibilityLabel={facts.join(', ')} style={{ pointerEvents: 'none' }}>
          <DotLine text={facts.join(' · ')} style={{ color: t.colors.textMuted, ...t.type.meta }} />
        </View>
      ) : null}
    </View>
  );
}

// The season in the same tiles and columns as the last game above it, one step smaller.
function Season({ entry }: { entry: SeasonStatsEntry }) {
  return (
    <Section title={seasonHeading(entry)} flat>
      <TileGrid kind={entry.kind} tiles={seasonCells(entry)} small accessible />
    </Section>
  );
}

// Under the hero while he's hidden, so the state and its way back are on the page, not only in the
// header's pill.
function HiddenNote({ player, unfavorited }: { player: PlayerResponse; unfavorited: boolean }) {
  const toggleHidden = usePrefs((s) => s.toggleHidden);
  return (
    <Notice
      icon="eye-off-outline"
      text={
        unfavorited
          ? 'Removed from favorites and hidden from Today and game pages.'
          : 'Hidden from Today and game pages.'
      }
      action={{
        label: 'Unhide',
        accessibilityLabel: `Unhide ${player.firstName} ${player.lastName}`,
        onPress: () => toggleHidden(player.id),
      }}
    />
  );
}

// The log entry is a day row without the player, so the day row's label words it the same way; over
// the normal rows, which say the line themselves, it stops at the game.
function logLabel(entry: GameLogEntry, player: PlayerResponse, brief = false): string {
  // Spoken with the teams in words; the caption on screen keeps the code beside the score.
  const game = withTeamNames(entry.game);
  const head = [
    logDay(game.gameDate, localDate(new Date())),
    logResultLabel(logResult({ ...entry, game })),
    spokenSeries(entry.game),
  ]
    .filter(Boolean)
    .join(', ');
  if (brief) return `${head}, open game`;
  const label = rowLabel({ ...entry, player }, game.status, game[entry.side].abbrev);
  return `${head}, ${label}, open game`;
}

// "W 4–3 SO vs PIT" under the day as a muted caption, the result first in the small tag Today's cards use.
function ResultCaption({ mark, text }: LogResult) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
      {mark ? <ResultTag mark={mark} small /> : null}
      {/* "vs CBJ" stays together, so a narrow name column breaks "3–4 SO" / "vs CBJ", not after "vs". */}
      <Text style={{ flexShrink: 1, color: t.colors.textMuted, ...t.type.meta }}>
        {text.replace(/(vs|@) /, '$1\u00A0')}
      </Text>
    </View>
  );
}

// The newest game against his season (bars around his average) when there's a season of the same type
// to compare with; otherwise in large tiles, as on Today. The rest of the log follows under Recent games.
function LastGame({
  entry,
  player,
  seasons,
}: {
  entry: GameLogEntry;
  player: PlayerResponse;
  seasons: SeasonStatsEntry[];
}) {
  const t = useTheme();
  const normal = normalRows(entry, seasons);
  const series = playoffText(entry.game);
  const note = normal && entry.type === 'line' ? normalNote(entry.line) : null;
  return (
    <Section title="Last game">
      {/* The card's padding already spaces the row from its edges, and its gap from the rows below. */}
      <View style={{ marginVertical: -t.space.md }}>
        <PlayerLine
          title={logDay(entry.game.gameDate, localDate(new Date()))}
          caption={
            <>
              <ResultCaption {...logResult(entry)} />
              {series ? (
                <DotLine text={series} style={{ color: t.colors.textMuted, ...t.type.meta }} />
              ) : null}
            </>
          }
          line={!normal && entry.type === 'line' ? entry.line : null}
          note={rowNote({ ...entry, player }, entry.game.status)}
          label={logLabel(entry, player, normal !== null)}
          onPress={() => router.push(`/game/${entry.game.id}`)}
          chevron
        />
      </View>
      {normal ? <NormalRows {...normal} /> : null}
      {note ? (
        // One stop, spelled out: the screen reader can't say "+/−" or "3PT".
        <View accessible accessibilityLabel={note.label}>
          <DotLine
            text={note.text}
            style={{ color: t.colors.textMuted, fontVariant: ['tabular-nums'], ...t.type.meta }}
          />
        </View>
      ) : null}
    </Section>
  );
}

function RecentGames({ player, log }: { player: PlayerResponse; log: GameLogEntry[] }) {
  const t = useTheme();
  const row = (entry: GameLogEntry) => {
    const { day, where, ...result } = logLead(entry);
    return {
      key: entry.game.id,
      // "Jan 17 @ CBJ" over "L 3–4 SO": the opponent in muted meta keeps the longest ("Dec 28 @ UTAH") on
      // one line in the 104 dp lead, so every row is two lines; if it wraps, "@ CBJ" moves whole.
      lead: (
        <>
          <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
            {`${day} `}
            <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
              {where.replace(' ', '\u00A0')}
            </Text>
          </Text>
          <ResultCaption {...result} />
        </>
      ),
      values: entry.type === 'line' ? values(entry.line, 'today') : null,
      text: rowText({ ...entry, player }, entry.game.status)[0],
      label: logLabel(entry, player),
      onPress: () => router.push(`/game/${entry.game.id}`),
    };
  };
  return (
    <Section
      flat
      title="Recent games"
      aside={logSeasons(
        log.map((e) => e.game.gameDate),
        localDate(new Date()),
      )}
    >
      {/* One table per run of the same kind (a DNP joins its run), so one header; no gap between them. */}
      <View>
        {/* The playoffs apart from the regular season, each named. */}
        {logGroups(log).map((stretch) =>
          todayGroups(stretch.log).map((group, i) => (
            <StatTable
              key={group.rows[0]?.game.id}
              title={(i === 0 && stretch.title) || undefined}
              columns={group.kind ? columns(group.kind, 'today') : null}
              rows={group.rows.map(row)}
              chevron
            />
          )),
        )}
      </View>
    </Section>
  );
}

export default function PlayerPage() {
  const t = useTheme();
  const inset = useHeaderInset();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const insets = useSafeAreaInsets();
  const id = pageId(raw);
  const q = usePlayer(id);
  const p = q.data;
  const hidden = usePrefs((s) => id !== null && markOf(s, id) === 'hidden');
  // Set on each hide: whether that hide also cleared his star.
  const [unfavorited, setUnfavorited] = useState(false);
  const { edge, onScroll } = useBarEdge();

  let body: ReactNode;
  if (p) {
    const [last, ...older] = p.gameLog;
    body = (
      <ScrollView scrollEventThrottle={16} onScroll={onScroll}>
        {/* space.xl between sections, as on Settings; the hidden note belongs to the hero above it. */}
        <View
          style={[
            t.column,
            // Android draws edge to edge: the last row scrolls clear of the navigation bar.
            {
              padding: t.layout.gutter,
              paddingBottom: t.layout.gutter + insets.bottom,
              gap: t.space.xl,
            },
          ]}
        >
          <View style={{ gap: t.space.md }}>
            <Bio player={p} />
            {hidden ? <HiddenNote player={p} unfavorited={unfavorited} /> : null}
          </View>
          {last ? <LastGame entry={last} player={p} seasons={p.seasonStats} /> : null}
          {p.seasonStats.length > 0 ? (
            p.seasonStats.map((e) => <Season key={`${e.seasonType}-${e.season}`} entry={e} />)
          ) : (
            // Titled like a season with stats, so it isn't the one box without a heading.
            <Section title="Season" flat>
              <Caption>No season stats yet.</Caption>
            </Section>
          )}
          {/* Always titled, so the page has the same sections for every player. */}
          {older.length > 0 ? (
            <RecentGames player={p} log={older} />
          ) : (
            <Section title="Recent games" flat>
              <Caption>{last ? 'No other games yet.' : 'No games yet.'}</Caption>
            </Section>
          )}
        </View>
      </ScrollView>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the player exist.
    body = (
      <PageMessage
        bottom={insets.bottom}
        text="No such player."
        actions={[{ label: 'Go to Today', onPress: goHome }]}
      />
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = (
      <ErrorPage
        message={errorMessage(q.error)}
        onRetry={() => void q.refetch()}
        bottom={insets.bottom}
      />
    );
  } else {
    body = <Skeleton shape="player" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          // The hero's name is the page's one h1, so the header draws no (empty) heading of its own,
          // only the toggles.
          title: p ? `${p.firstName} ${p.lastName}` : 'Player',
          headerTitle: () => null,
          headerShadowVisible: edge,
          headerRight: p
            ? () => (
                <View style={{ flexDirection: 'row', marginRight: inset }}>
                  <MarkToggles player={p} onHide={setUnfavorited} />
                </View>
              )
            : undefined,
        }}
      />
      {/* The web tab's name; Expo Router leaves document.title alone, so Head sets it. */}
      <Head>
        <title>{p ? `${p.firstName} ${p.lastName} · Our Players` : 'Our Players'}</title>
      </Head>
      {body}
    </View>
  );
}
