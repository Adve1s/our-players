import {
  ApiError,
  type BoxScoreRow,
  type DayGameResponse,
  type DayResponse,
  type GameResponse,
  localDate,
} from '@our-players/shared';
import { type QueryState, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGame, useSeasonPreviews } from '../../api/queries';
import { useBarEdge } from '../../components/bar-edge';
import { Caption } from '../../components/caption';
import { Section, SectionHeading } from '../../components/card';
import { FlatMessage, PageMessage } from '../../components/day-message';
import { ErrorPage } from '../../components/error-state';
import { TeamStripe } from '../../components/matchup';
import { Measure } from '../../components/measure';
import { PeriodTableView } from '../../components/period-table';
import { Plate } from '../../components/plate';
import { GameRowLine } from '../../components/player-line';
import { ResultTag } from '../../components/result-tag';
import { Skeleton } from '../../components/skeleton';
import { StatTable, type StatTableRow } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import {
  boxName,
  boxNote,
  pageId,
  rowLabel,
  scoreText,
  sharedSurnames,
  shortName,
  statusLabel,
} from '../../lib/format';
import { boxSections, cachedGame, compactScore, pastPlate, periodTable } from '../../lib/game-page';
import { laidOut } from '../../lib/laid-out';
import { sideResult } from '../../lib/player-page';
import { logDay } from '../../lib/search-line';
import { cardPreviews, previewIds } from '../../lib/season-preview';
import { bySide } from '../../lib/side';
import { boxGroups, columns, type LineKind, values } from '../../lib/stat-table';
import { teamName, withTeamNames } from '../../lib/team-names';
import { usePrefs } from '../../state/prefs-store';
import { useReducedMotion, useTheme } from '../../theme';

// A box's tables name themselves in the header's name cell, so basketball's stat table is named as
// its "Did not play" table under it is.
const GROUP_TITLES: Record<LineKind, string> = {
  hockey_skater: 'Skaters',
  hockey_goalie: 'Goalies',
  basketball_player: 'Players',
};
// DNP and not-in-lineup rows close the box under their own name, so a skater there never reads as a goalie.
const TEXT_TITLE = 'Did not play';

// A box row's name: "E. Gudbranson", or "Gudbranson" where that would be cut (never when a teammate
// shares the surname). Its full width is measured once beside it, out of sight and out of the
// accessibility tree.
function BoxName({
  first,
  last,
  lines,
  strong,
  shared,
}: {
  first: string;
  last: string;
  lines: number;
  strong: boolean;
  shared: boolean;
}) {
  const t = useTheme();
  const [room, setRoom] = useState<number | null>(null);
  const [need, setNeed] = useState<number | null>(null);
  // Regular, so the numbers lead the table; your players' names semibold, with the row's wash and bar.
  const style = { color: t.colors.text, ...(strong ? t.type.bodyStrong : t.type.body) };
  // Two lines hold any name, so only a one-line row may need the surname alone.
  const measure = lines === 1 && !shared && need === null;
  return (
    <View onLayout={laidOut((l) => setRoom(l.width))}>
      <Text numberOfLines={lines} style={style}>
        {lines === 1 ? boxName(first, last, need, room, shared) : shortName(first, last)}
      </Text>
      {measure ? (
        <Measure>
          <Text style={style} onLayout={laidOut((l) => setNeed(l.width))}>
            {shortName(first, last)}
          </Text>
        </Measure>
      ) : null}
    </View>
  );
}

// The band atop a side's card under "Your players": "W ▌Blue Jackets" on the plate tint. The plate above
// already gives the score, so the team stands alone here and is named in words.
function SideLabel({ game, side }: { game: GameResponse; side: 'away' | 'home' }) {
  const t = useTheme();
  const abbrev = game[side].abbrev;
  const team = teamName(game.league, abbrev);
  const { mark } = sideResult({ game, side });
  return (
    <View
      accessible
      accessibilityRole="header"
      // Read as shown: the result first.
      accessibilityLabel={[mark === 'W' ? 'Win' : mark === 'L' ? 'Loss' : null, team]
        .filter(Boolean)
        .join(', ')}
      // A group under the "Your players" section; aria-level isn't in RN's types, Android ignores it.
      {...{ 'aria-level': 3 }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.sm,
        paddingHorizontal: t.space.lg,
        paddingVertical: t.space.sm,
        backgroundColor: t.colors.plate,
        // In light the plate is a pale tint, so a hairline marks where the rows start.
        borderBottomWidth: t.layout.hairline,
        borderBottomColor: t.colors.border,
      }}
    >
      {mark ? <ResultTag mark={mark} onPlate /> : null}
      <TeamStripe league={game.league} abbrev={abbrev} />
      <Text style={{ flexShrink: 1, color: t.colors.onPlate, ...t.type.headingBold }}>{team}</Text>
    </View>
  );
}

// The bar's score once the plate has scrolled under it, so deep in the box the score is still on screen.
// Hidden from screen readers: the page title and the plate already say it.
function CompactScore({ game, shown }: { game: GameResponse; shown: boolean }) {
  const t = useTheme();
  const reduced = useReducedMotion();
  const fade = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) {
      fade.setValue(shown ? 1 : 0);
      return;
    }
    // Web has no native animated module.
    const anim = Animated.timing(fade, {
      toValue: shown ? 1 : 0,
      duration: t.motion.expand,
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start();
    return () => anim.stop();
  }, [shown, reduced, fade, t.motion.expand]);
  const sides = compactScore(game);
  if (!sides) return null;
  // The winner bold in ink, the loser muted, as on Today's slim plate.
  const side = ({ muted }: { muted: boolean }) => ({
    color: muted ? t.colors.textMuted : t.colors.text,
    ...(muted ? t.type.heading : t.type.headingBold),
  });
  return (
    <Animated.View aria-hidden style={{ opacity: fade, pointerEvents: 'none' }}>
      <Text numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>
        <Text style={side(sides[0])}>{sides[0].text}</Text>
        <Text style={{ color: t.colors.textMuted, ...t.type.heading }}>–</Text>
        <Text style={side(sides[1])}>{sides[1].text}</Text>
      </Text>
    </Animated.View>
  );
}

// The plate is the page's h1 (the header draws none), read as one line, as it shows. A scheduled game's
// status is its local start, bold in the status slot as on Today's plate; the line under the plate is the
// US game day alone (with the year once `dated`, as the player page says it), so one game has one date
// everywhere.
function PlateBlock({
  game: g,
  onLayout,
}: {
  game: GameResponse | DayGameResponse;
  onLayout?: ReturnType<typeof laidOut>;
}) {
  const t = useTheme();
  const status = statusLabel(g);
  const when = logDay(g.gameDate, localDate(new Date()));
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={[g.league, scoreText(withTeamNames(g)), status, when]
        .filter(Boolean)
        .join(', ')}
      onLayout={onLayout}
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        overflow: 'hidden',
      }}
    >
      <Plate away={g.away} home={g.home} status={status} league={g.league} when={when} />
    </View>
  );
}

export default function GamePage() {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const q = useGame(id, { leagues, countries, favorites, hidden });
  const queryClient = useQueryClient();
  const g = q.data;
  // A game without box-score rows (only upcoming ones, or none) has only your players to show.
  const upcoming = g?.rows.every((r) => r.type === 'upcoming') ?? false;
  const yours = !g ? [] : upcoming ? g.rows : g.rows.filter((r) => r.shown);
  // Upcoming rows show their season going in, as on Today.
  const seasons = useSeasonPreviews(g ? previewIds([{ status: g.status, rows: yours }]) : []);
  // The plate's bottom in the scroll content, and whether it has scrolled under the header.
  const [plateBottom, setPlateBottom] = useState<number | null>(null);
  const [past, setPast] = useState(false);
  const { edge, onScroll } = useBarEdge();

  const box = {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.sheet,
    overflow: 'hidden',
  } as const;

  let body: ReactNode;
  // The tab's game: the loaded one, or the cached plate's when the request failed under it.
  let titled: Parameters<typeof scoreText>[0] | undefined = g;
  if (g) {
    const table = periodTable(g);
    const sections = upcoming ? [] : boxSections(g);
    // One line per name, initial and surname (the surname alone where that would be cut); the label still
    // says the full name. Your player's name may take a second line on a narrow phone rather than lose its end.
    const tableRow = (row: BoxScoreRow, team: string, shared: Set<string>): StatTableRow => ({
      key: row.player.id,
      lead: (
        <BoxName
          // Remeasured when the system font size changes.
          key={fontScale}
          first={row.player.firstName}
          last={row.player.lastName}
          lines={row.shown ? 2 : 1}
          strong={row.shown}
          shared={shared.has(row.player.lastName)}
        />
      ),
      values: row.type === 'line' ? values(row.line, 'box') : null,
      text: boxNote(row, g.status),
      label: `${rowLabel(row, g.status, team)}${row.shown ? ', your player' : ''}`,
      onPress: () => router.push(`/player/${row.player.id}`),
      marked: row.shown,
    });
    const noBox = (
      <Section title="Box score" flat>
        <Caption>No box score yet.</Caption>
      </Section>
    );
    body = (
      <ScrollView
        scrollEventThrottle={16}
        onScroll={(e) => {
          onScroll(e);
          setPast(pastPlate(e.nativeEvent.contentOffset.y, plateBottom));
        }}
      >
        {/* space.xl between sections, as on Settings; boxes within a section stay space.md apart. */}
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
          <PlateBlock game={g} onLayout={laidOut((l) => setPlateBottom(l.y + l.height))} />
          {/* Your players first, so the reason you opened the game is above the fold. */}
          {/* One card per side, so a game with your players on both sides reads as two groups. */}
          {yours.length > 0 ? (
            <View style={{ gap: t.space.sm }}>
              <SectionHeading title="Your players" />
              <View style={{ gap: t.space.md }}>
                {bySide(yours).map(({ side, rows }) => {
                  const previews = cardPreviews(
                    g.gameDate,
                    rows.map((r) => seasons[r.player.id] ?? null),
                  );
                  return (
                    <View key={side} style={box}>
                      <SideLabel game={g} side={side} />
                      <View style={{ paddingHorizontal: t.space.lg }}>
                        {rows.map((row, i) => (
                          <GameRowLine
                            key={row.player.id}
                            row={row}
                            game={g}
                            divider={i > 0}
                            season={previews[i]}
                          />
                        ))}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
          {/* The scores by period and both boxes are printed on the page: only your players sit on
              cards. They keep to the headings' text edges, as Today's and the player page's do. */}
          {table ? (
            <View style={{ gap: t.space.sm }}>
              <SectionHeading title="By period" />
              <View style={{ paddingHorizontal: t.space.xs }}>
                <PeriodTableView table={table} league={g.league} />
              </View>
            </View>
          ) : null}
          {/* A box's heading stands alone, so it names the team; the table's rows keep to players. */}
          {sections.map((s) => {
            const shared = sharedSurnames(s.rows.map((r) => r.player));
            const team = teamName(g.league, s.abbrev);
            return (
              <View key={s.side} style={{ gap: t.space.sm }}>
                <SectionHeading title={team} />
                {/* Clipped as the card was: the scroll mask reaches a hairline past the table's edge. */}
                <View style={{ overflow: 'hidden', marginHorizontal: t.space.xs }}>
                  {boxGroups(s.rows).map((group, i) => (
                    <StatTable
                      key={group.kind ?? 'text'}
                      scroll
                      columns={group.kind ? columns(group.kind, 'box') : null}
                      rows={group.rows.map((row) => tableRow(row, team, shared))}
                      title={group.kind ? GROUP_TITLES[group.kind] : TEXT_TITLE}
                      ruled={i > 0}
                    />
                  ))}
                </View>
              </View>
            );
          })}
          {upcoming || sections.length === 0 ? noBox : null}
        </View>
      </ScrollView>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the game exist.
    body = (
      <PageMessage
        bottom={insets.bottom}
        text="No such game."
        actions={[{ label: 'Go to Today', onPress: () => router.navigate('/') }]}
      />
    );
  } else {
    // Opened from Today, the day already holds the game: its plate shows at once, bars only below.
    const early = cachedGame(
      queryClient
        .getQueryCache()
        .findAll({ queryKey: ['day'] })
        .map((q) => q.state as QueryState<DayResponse>),
      id,
    );
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    const failed = q.isError || q.fetchStatus === 'paused';
    if (failed && early) {
      // The score already shown stays: the message takes Your players' place under the plate.
      titled = early;
      body = (
        <ScrollView>
          <View
            style={[
              t.column,
              {
                padding: t.layout.gutter,
                paddingBottom: t.layout.gutter + insets.bottom,
                gap: t.space.xl,
              },
            ]}
          >
            <PlateBlock game={early} />
            <FlatMessage
              text={errorMessage(q.error)}
              actions={[{ label: 'Try again', onPress: () => void q.refetch() }]}
            />
          </View>
        </ScrollView>
      );
    } else if (failed) {
      body = (
        <ErrorPage
          message={errorMessage(q.error)}
          onRetry={() => void q.refetch()}
          bottom={insets.bottom}
        />
      );
    } else {
      body = <Skeleton shape="game" plate={early ? <PlateBlock game={early} /> : undefined} />;
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      {/* The bar shows only Back while the plate under it says the score, then the score in one line. */}
      <Stack.Screen
        options={{
          title: g ? scoreText(g) : 'Game',
          headerTitle: () => (g ? <CompactScore game={g} shown={past} /> : null),
          headerShadowVisible: edge,
        }}
      />
      {/* The web tab's name; Expo Router leaves document.title alone, so Head sets it. */}
      <Head>
        <title>{titled ? `${scoreText(titled)} · Our Players` : 'Our Players'}</title>
      </Head>
      {body}
    </View>
  );
}
