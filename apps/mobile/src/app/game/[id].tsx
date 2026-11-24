import { ApiError, type BoxScoreRow } from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useGame } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Card } from '../../components/card';
import { DayMessageCard } from '../../components/day-message';
import { ErrorState } from '../../components/error-state';
import { PeriodTableView } from '../../components/period-table';
import { Plate } from '../../components/plate';
import { PlayerLine } from '../../components/player-line';
import { Skeleton } from '../../components/skeleton';
import { StatTable, type StatTableRow } from '../../components/stat-table';
import {
  pageId,
  rowLabel,
  rowNote,
  rowText,
  scoreText,
  shortName,
  statusLabel,
} from '../../lib/format';
import { boxSections, gameWhen, periodTable } from '../../lib/game-page';
import { boxGroups, columns, values } from '../../lib/stat-table';
import { usePrefs } from '../../state/prefs-store';
import { useTheme } from '../../theme';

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
    // A game without box-score rows (only upcoming ones, or none) has only your players to show.
    const upcoming = g.rows.every((r) => r.type === 'upcoming');
    const sections = upcoming ? [] : boxSections(g);
    const yours = upcoming ? g.rows : g.rows.filter((r) => r.shown);
    // One line per name, initial and surname; the label still says the full name.
    const tableRow = (row: BoxScoreRow, team: string): StatTableRow => ({
      key: row.player.id,
      lead: (
        <Text numberOfLines={1} style={{ color: t.colors.text, ...t.type.bodyStrong }}>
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
      <Card>
        <Caption>No box score yet.</Caption>
      </Card>
    );
    body = (
      <ScrollView>
        <View style={[t.column, { padding: t.space.md, gap: t.space.md }]}>
          <View style={box}>
            <Plate
              away={g.away}
              home={g.home}
              // A scheduled game's status is its start time, which the when line already has.
              status={g.status === 'SCHEDULED' ? '' : statusLabel(g)}
              league={g.league}
              when={gameWhen(g)}
            />
          </View>
          {/* Your players first, so the reason you opened the game is above the fold. */}
          {yours.length > 0 ? (
            <Card title="Your players">
              {/* The card's gap already spaces the rows from the heading and its bottom edge. */}
              <View style={{ marginVertical: -t.space.md }}>
                {yours.map((row, i) => (
                  <PlayerLine
                    key={row.player.id}
                    title={`${row.player.firstName} ${row.player.lastName}`}
                    columns={row.type === 'line' ? columns(row.line.kind, 'today') : null}
                    values={row.type === 'line' ? values(row.line, 'today') : null}
                    note={rowNote(row, g.status)}
                    label={rowLabel(row, g.status, g[row.side].abbrev)}
                    onPress={() => router.push(`/player/${row.player.id}`)}
                    divider={i > 0}
                  />
                ))}
              </View>
            </Card>
          ) : null}
          {table ? (
            <Card>
              <PeriodTableView table={table} />
            </Card>
          ) : null}
          {sections.map((s) => (
            <View key={s.side} style={[box, { paddingTop: t.space.lg }]}>
              <Text
                accessibilityRole="header"
                style={{
                  color: t.colors.text,
                  ...t.type.heading,
                  paddingHorizontal: t.space.lg,
                  paddingBottom: t.space.sm,
                }}
              >
                {s.abbrev}
              </Text>
              {boxGroups(s.rows).map((group) => (
                <StatTable
                  key={group.kind ?? 'text'}
                  scroll
                  columns={group.kind ? columns(group.kind, 'box') : null}
                  rows={group.rows.map((row) => tableRow(row, s.abbrev))}
                />
              ))}
            </View>
          ))}
          {upcoming || sections.length === 0 ? noBox : null}
        </View>
      </ScrollView>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the game exist.
    body = (
      <View style={[t.column, { padding: t.space.md }]}>
        <DayMessageCard text="No such game." />
      </View>
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorState error={q.error} onRetry={() => void q.refetch()} />;
  } else {
    body = <Skeleton />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen options={{ title: g ? scoreText(g) : 'Game' }} />
      {body}
    </View>
  );
}
