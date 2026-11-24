import { ApiError, type BoxScoreRow } from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useGame } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Section, SectionHeading } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { ErrorPage } from '../../components/error-state';
import { PeriodTableView } from '../../components/period-table';
import { Plate } from '../../components/plate';
import { GameRowLine } from '../../components/player-line';
import { Skeleton } from '../../components/skeleton';
import { StatTable, type StatTableRow } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import { pageId, rowLabel, rowText, scoreText, shortName, statusLabel } from '../../lib/format';
import { boxSections, gameWhen, periodTable } from '../../lib/game-page';
import { boxGroups, columns, type LineKind, values } from '../../lib/stat-table';
import { usePrefs } from '../../state/prefs-store';
import { useTheme } from '../../theme';

// A hockey box's two tables name themselves in the header's name cell; basketball has only one.
const GROUP_TITLES: Partial<Record<LineKind, string>> = {
  hockey_skater: 'Skaters',
  hockey_goalie: 'Goalies',
};

export default function GamePage() {
  const t = useTheme();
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
    // A scheduled game's status is its start time, which the when line already has.
    const status = g.status === 'SCHEDULED' ? '' : statusLabel(g);
    const when = gameWhen(g);
    // A game without box-score rows (only upcoming ones, or none) has only your players to show.
    const upcoming = g.rows.every((r) => r.type === 'upcoming');
    const sections = upcoming ? [] : boxSections(g);
    const yours = upcoming ? g.rows : g.rows.filter((r) => r.shown);
    // One line per name, initial and surname; the label still says the full name. Your player's name
    // may take a second line on a narrow phone rather than lose its end.
    const tableRow = (row: BoxScoreRow, team: string): StatTableRow => ({
      key: row.player.id,
      lead: (
        <Text
          numberOfLines={row.shown ? 2 : 1}
          style={{ color: t.colors.text, ...t.type.bodyStrong }}
        >
          {shortName(row.player.firstName, row.player.lastName)}
        </Text>
      ),
      values: row.type === 'line' ? values(row.line, 'box') : null,
      text: rowText(row, g.status)[0],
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
        <View style={[t.column, { padding: t.layout.gutter, gap: t.space.md }]}>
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
          {yours.length > 0 ? (
            <Section title="Your players">
              {/* The card's padding already spaces the rows from its edges. */}
              <View style={{ marginVertical: -t.space.md }}>
                {yours.map((row, i) => (
                  <GameRowLine key={row.player.id} row={row} game={g} divider={i > 0} />
                ))}
              </View>
            </Section>
          ) : null}
          {table ? (
            <Section title="By period">
              <PeriodTableView table={table} />
            </Section>
          ) : null}
          {sections.map((s) => (
            <View key={s.side} style={{ gap: t.space.sm }}>
              <SectionHeading title={s.abbrev} />
              <View style={box}>
                {boxGroups(s.rows).map((group) => (
                  <StatTable
                    key={group.kind ?? 'text'}
                    scroll
                    columns={group.kind ? columns(group.kind, 'box') : null}
                    rows={group.rows.map((row) => tableRow(row, s.abbrev))}
                    title={group.kind ? GROUP_TITLES[group.kind] : undefined}
                  />
                ))}
              </View>
            </View>
          ))}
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
      {/* The title names the web tab; the bar shows only Back, since the plate under it says the score. */}
      <Stack.Screen options={{ title: g ? scoreText(g) : 'Game', headerTitle: () => null }} />
      {body}
    </View>
  );
}
