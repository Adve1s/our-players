import { ApiError, type BoxScoreRow, type GameResponse } from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useGame } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Section, SectionHeading } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { ErrorPage } from '../../components/error-state';
import { TeamStripe } from '../../components/matchup';
import { PeriodTableView } from '../../components/period-table';
import { Plate } from '../../components/plate';
import { GameRowLine, RankedRowLine } from '../../components/player-line';
import { ResultTag } from '../../components/result-tag';
import { Skeleton } from '../../components/skeleton';
import { StatTable, type StatTableRow } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import {
  boxName,
  boxNote,
  dayLabel,
  pageId,
  rowLabel,
  scoreText,
  sharedSurnames,
  shortName,
  statusLabel,
} from '../../lib/format';
import { boxSections, periodTable } from '../../lib/game-page';
import { gameRanks } from '../../lib/game-ranks';
import { sideResult } from '../../lib/player-page';
import { bySide } from '../../lib/side';
import { boxGroups, columns, type LineKind, values } from '../../lib/stat-table';
import { usePrefs } from '../../state/prefs-store';
import { useTheme } from '../../theme';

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
  const { width: screen } = useWindowDimensions();
  // Regular, so the numbers lead the table; your players' names semibold, with the row's wash and bar.
  const style = { color: t.colors.text, ...(strong ? t.type.bodyStrong : t.type.body) };
  // Two lines hold any name, so only a one-line row may need the surname alone.
  const measure = lines === 1 && !shared && need === null;
  return (
    <View onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      <Text numberOfLines={lines} style={style}>
        {lines === 1 ? boxName(first, last, need, room, shared) : shortName(first, last)}
      </Text>
      {measure ? (
        // As wide as the screen, so the name lays out unwrapped (no box name is wider), anchored right so
        // it never widens the page; the zero height hides it.
        <View
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            right: 0,
            width: screen,
            flexDirection: 'row',
            height: 0,
            overflow: 'hidden',
          }}
        >
          <Text style={style} onLayout={(e) => setNeed(e.nativeEvent.layout.width)}>
            {shortName(first, last)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

// The band atop a side's card under "Your players": "W ▌CBJ" on the plate tint, as Today's card has
// it. The plate above already gives the score.
function SideLabel({ game, side }: { game: GameResponse; side: 'away' | 'home' }) {
  const t = useTheme();
  const team = game[side].abbrev;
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
      <TeamStripe league={game.league} abbrev={team} />
      <Text style={{ color: t.colors.onPlate, ...t.type.headingBold }}>{team}</Text>
    </View>
  );
}

export default function GamePage() {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const q = useGame(id, { leagues, countries, favorites, hidden });
  const g = q.data;

  const box = {
    backgroundColor: t.colors.surface,
    borderRadius: t.radius.sheet,
    overflow: 'hidden',
  } as const;

  let body: ReactNode;
  if (g) {
    const table = periodTable(g);
    // A scheduled game's status is its local start, bold in the status slot as on Today's plate; the
    // line under the plate is the US game day alone, so one game has one date everywhere.
    const status = statusLabel(g);
    const when = dayLabel(g.gameDate);
    // A game without box-score rows (only upcoming ones, or none) has only your players to show.
    const upcoming = g.rows.every((r) => r.type === 'upcoming');
    const sections = upcoming ? [] : boxSections(g);
    const yours = upcoming ? g.rows : g.rows.filter((r) => r.shown);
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
      <Section title="Box score">
        <Caption>No box score yet.</Caption>
      </Section>
    );
    body = (
      <ScrollView>
        {/* space.xl between sections, as on Settings; boxes within a section stay space.md apart. */}
        <View style={[t.column, { padding: t.layout.gutter, gap: t.space.xl }]}>
          {/* The plate is the page's h1 (the header draws none), read as one line, as it shows. */}
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={[g.league, scoreText(g), status, when].filter(Boolean).join(', ')}
            style={box}
          >
            <Plate away={g.away} home={g.home} status={status} league={g.league} when={when} />
          </View>
          {/* Your players first, so the reason you opened the game is above the fold. */}
          {/* One card per side, so a game with your players on both sides reads as two groups. */}
          {yours.length > 0 ? (
            <View style={{ gap: t.space.sm }}>
              <SectionHeading title="Your players" />
              <View style={{ gap: t.space.md }}>
                {bySide(yours).map(({ side, rows }) => (
                  <View key={side} style={box}>
                    <SideLabel game={g} side={side} />
                    <View style={{ paddingHorizontal: t.space.lg }}>
                      {rows.map((row, i) => {
                        // A final's line shows his place in the game; any other row, Today's form.
                        const ranks = g.status === 'FINAL' ? gameRanks(row, g.rows) : null;
                        return ranks && row.type === 'line' ? (
                          <RankedRowLine
                            key={row.player.id}
                            row={row}
                            team={g[row.side].abbrev}
                            ranks={ranks}
                            divider={i > 0}
                          />
                        ) : (
                          <GameRowLine key={row.player.id} row={row} game={g} divider={i > 0} />
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
          {table ? (
            <Section title="By period">
              <PeriodTableView table={table} />
            </Section>
          ) : null}
          {sections.map((s) => {
            const shared = sharedSurnames(s.rows.map((r) => r.player));
            return (
              <View key={s.side} style={{ gap: t.space.sm }}>
                <SectionHeading title={s.abbrev} />
                <View style={box}>
                  {boxGroups(s.rows).map((group, i) => (
                    <StatTable
                      key={group.kind ?? 'text'}
                      scroll
                      columns={group.kind ? columns(group.kind, 'box') : null}
                      rows={group.rows.map((row) => tableRow(row, s.abbrev, shared))}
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
        text="No such game."
        actions={[{ label: 'Go to Today', onPress: () => router.navigate('/') }]}
      />
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorPage message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
  } else {
    body = <Skeleton />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      {/* The bar shows only Back, since the plate under it says the score. */}
      <Stack.Screen options={{ title: g ? scoreText(g) : 'Game', headerTitle: () => null }} />
      {/* The web tab's name; Expo Router leaves document.title alone, so Head sets it. */}
      <Head>
        <title>{g ? `${scoreText(g)} · Our Players` : 'Our Players'}</title>
      </Head>
      {body}
    </View>
  );
}
