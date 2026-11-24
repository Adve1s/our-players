import {
  ApiError,
  type GameLogEntry,
  localDate,
  type PlayerResponse,
  type SeasonStatsEntry,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { usePlayer } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Card } from '../../components/card';
import { DayMessageCard } from '../../components/day-message';
import { ErrorState } from '../../components/error-state';
import { FlagChip } from '../../components/flag-chip';
import { MarkToggles } from '../../components/mark-button';
import { PlayerLine } from '../../components/player-line';
import { Skeleton } from '../../components/skeleton';
import { StatTable } from '../../components/stat-table';
import { dayLabel, pageId, rowLabel, rowNote, rowText } from '../../lib/format';
import {
  factCells,
  logCaption,
  playerRole,
  seasonCells,
  seasonHeading,
} from '../../lib/player-page';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { useTheme } from '../../theme';

// The hero sits on the page, not in a box: flag chip, name, "#17 Right wing, Penguins", then the
// three facts side by side.
function Bio({ player }: { player: PlayerResponse }) {
  const t = useTheme();
  const facts = factCells(player, localDate(new Date()));
  return (
    <View style={{ gap: t.space.md }}>
      <View style={{ paddingHorizontal: t.space.xs, gap: t.space.xs }}>
        {player.nationality ? <FlagChip code={player.nationality} /> : null}
        <Text accessibilityRole="header" style={{ color: t.colors.text, ...t.type.title }}>
          {`${player.firstName} ${player.lastName}`}
        </Text>
        <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{playerRole(player)}</Text>
      </View>
      {facts.length > 0 ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            rowGap: t.space.md,
            backgroundColor: t.colors.surface,
            borderRadius: t.radius.sheet,
            padding: t.space.lg,
          }}
        >
          {facts.map((fact) => (
            // A third each; a value too long for it at a large font scale takes a line of its own.
            <View
              key={fact.label}
              accessible
              accessibilityLabel={`${fact.label}: ${fact.value}${fact.tag ? `, ${fact.tag}` : ''}`}
              style={{ flexGrow: 1, minWidth: '33%', paddingRight: t.space.md, gap: t.space.xs }}
            >
              <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{fact.label}</Text>
              {/* The hero's chip already shows the flag. */}
              <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
                {fact.value}
                {fact.tag ? (
                  <Text
                    style={{ color: t.colors.textMuted, ...t.type.meta }}
                  >{`  ${fact.tag}`}</Text>
                ) : null}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Season({ entry }: { entry: SeasonStatsEntry }) {
  const t = useTheme();
  return (
    <Card title={seasonHeading(entry)}>
      {/* Four per row; a value too wide for its quarter at a large font scale takes more room and
          wraps the rest, so a 360 px phone never clips it. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: t.space.md }}>
        {seasonCells(entry).map((cell) => (
          <View
            key={cell.label}
            accessible
            style={{ minWidth: '25%', paddingRight: t.space.md, gap: t.space.xs }}
          >
            <Text style={{ color: t.colors.textMuted, ...t.type.label }}>{cell.label}</Text>
            <Text
              style={{ color: t.colors.text, fontVariant: ['tabular-nums'], ...t.type.heading }}
            >
              {cell.value}
            </Text>
          </View>
        ))}
      </View>
    </Card>
  );
}

// The log entry is a day row without the player, so the day row's label words it the same way.
function logLabel(entry: GameLogEntry, player: PlayerResponse): string {
  const label = rowLabel({ ...entry, player }, entry.game.status, entry.game[entry.side].abbrev);
  return `${dayLabel(entry.game.gameDate)}, ${logCaption(entry)}, ${label}, open game`;
}

// The newest game in large tiles, as on Today; the rest of the log follows under Recent games.
function LastGame({ entry, player }: { entry: GameLogEntry; player: PlayerResponse }) {
  const t = useTheme();
  return (
    <Card title="Last game">
      {/* The card's gap already spaces the row from the heading. */}
      <View style={{ marginVertical: -t.space.md }}>
        <PlayerLine
          title={dayLabel(entry.game.gameDate)}
          caption={logCaption(entry)}
          columns={entry.type === 'line' ? columns(entry.line.kind, 'today') : null}
          values={entry.type === 'line' ? values(entry.line, 'today') : null}
          note={rowNote({ ...entry, player }, entry.game.status)}
          label={logLabel(entry, player)}
          onPress={() => router.push(`/game/${entry.game.id}`)}
        />
      </View>
    </Card>
  );
}

function RecentGames({ player, log }: { player: PlayerResponse; log: GameLogEntry[] }) {
  const t = useTheme();
  const row = (entry: GameLogEntry) => ({
    key: entry.game.id,
    lead: (
      <>
        <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
          {dayLabel(entry.game.gameDate)}
        </Text>
        <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{logCaption(entry)}</Text>
      </>
    ),
    values: entry.type === 'line' ? values(entry.line, 'today') : null,
    text: rowText({ ...entry, player }, entry.game.status)[0],
    label: logLabel(entry, player),
    onPress: () => router.push(`/game/${entry.game.id}`),
  });
  return (
    <Card title="Recent games">
      {/* One table per run of the same kind, as on Today; no gap between them. */}
      <View>
        {todayGroups(log).map((group) => (
          <StatTable
            key={group.rows[0]?.game.id}
            columns={group.kind ? columns(group.kind, 'today') : null}
            rows={group.rows.map(row)}
            chevron
          />
        ))}
      </View>
    </Card>
  );
}

export default function PlayerPage() {
  const t = useTheme();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const q = usePlayer(id);
  const p = q.data;

  let body: ReactNode;
  if (p) {
    const [last, ...older] = p.gameLog;
    body = (
      <ScrollView>
        <View style={[t.column, { padding: t.space.md, gap: t.space.md }]}>
          <Bio player={p} />
          {last ? <LastGame entry={last} player={p} /> : null}
          {p.seasonStats.length > 0 ? (
            p.seasonStats.map((e) => <Season key={`${e.seasonType}-${e.season}`} entry={e} />)
          ) : (
            <Card>
              <Caption>No season stats yet.</Caption>
            </Card>
          )}
          {last ? (
            older.length > 0 ? (
              <RecentGames player={p} log={older} />
            ) : null
          ) : (
            <Card title="Recent games">
              <Caption>No games yet.</Caption>
            </Card>
          )}
        </View>
      </ScrollView>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the player exist.
    body = (
      <View style={[t.column, { padding: t.space.md }]}>
        <DayMessageCard text="No such player." />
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
      <Stack.Screen
        options={{
          // The title names the page for the web tab and screen readers; the header shows only the toggles.
          title: p ? `${p.firstName} ${p.lastName}` : 'Player',
          headerTitle: '',
          headerRight: p
            ? () => (
                <View style={{ flexDirection: 'row' }}>
                  <MarkToggles player={p} />
                </View>
              )
            : undefined,
        }}
      />
      {body}
    </View>
  );
}
