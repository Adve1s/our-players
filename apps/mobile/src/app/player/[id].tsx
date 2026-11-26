import {
  ApiError,
  type GameLogEntry,
  localDate,
  type PlayerResponse,
  type SeasonStatsEntry,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { usePlayer } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Section } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { DotLine } from '../../components/dot-line';
import { ErrorPage } from '../../components/error-state';
import { FlagChip } from '../../components/flag-chip';
import { MarkToggles } from '../../components/mark-button';
import { NormalRows } from '../../components/normal-rows';
import { Notice } from '../../components/notice';
import { PlayerLine, TileGrid } from '../../components/player-line';
import { ResultTag } from '../../components/result-tag';
import { Skeleton } from '../../components/skeleton';
import { StatTable } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import { dayLabel, pageId, rowLabel, rowNote, rowText } from '../../lib/format';
import {
  factCells,
  type LogResult,
  logLead,
  logResult,
  logResultLabel,
  normalNote,
  normalRows,
  playerRole,
  playerTeam,
  seasonCells,
  seasonHeading,
} from '../../lib/player-page';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { type TeamField, teamField } from '../../lib/team-field';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { useTheme } from '../../theme';

// The hero, not in a box: flag chip, name, "#17 Right wing, Penguins", then the facts in one muted
// line ("Age 33 · Born Pontiac, United States"), so the Last game comes up a card sooner. With a team
// field it sits on that colour, in light ink.
function Bio({ player, field }: { player: PlayerResponse; field: TeamField | null }) {
  const t = useTheme();
  const facts = factCells(player, localDate(new Date())).map((f) => `${f.label} ${f.value}`);
  const ink = field?.ink ?? t.colors.text;
  const muted = field?.muted ?? t.colors.textMuted;
  return (
    <View style={{ paddingHorizontal: t.space.xs, gap: t.space.xs }}>
      {player.nationality ? <FlagChip code={player.nationality} /> : null}
      <Text accessibilityRole="header" style={{ color: ink, ...t.type.title }}>
        {`${player.firstName} ${player.lastName}`}
      </Text>
      <Text style={{ color: muted, ...t.type.body }}>{playerRole(player)}</Text>
      {facts.length > 0 ? (
        // One stop, a comma where the line has a dot.
        <View accessible accessibilityLabel={facts.join(', ')}>
          <DotLine text={facts.join(' · ')} style={{ color: muted, ...t.type.meta }} />
        </View>
      ) : null}
    </View>
  );
}

// The season in the same tiles and columns as the last game above it, one step smaller.
function Season({ entry }: { entry: SeasonStatsEntry }) {
  return (
    <Section title={seasonHeading(entry)}>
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
  const head = `${dayLabel(entry.game.gameDate)}, ${logResultLabel(logResult(entry))}`;
  if (brief) return `${head}, open game`;
  const label = rowLabel({ ...entry, player }, entry.game.status, entry.game[entry.side].abbrev);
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
  const note = normal && entry.type === 'line' ? normalNote(entry.line) : null;
  return (
    <Section title="Last game">
      {/* The card's padding already spaces the row from its edges, and its gap from the rows below. */}
      <View style={{ marginVertical: -t.space.md }}>
        <PlayerLine
          title={dayLabel(entry.game.gameDate)}
          caption={<ResultCaption {...logResult(entry)} />}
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
    <Section title="Recent games">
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
    </Section>
  );
}

export default function PlayerPage() {
  const t = useTheme();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const q = usePlayer(id);
  const p = q.data;
  const hidden = usePrefs((s) => id !== null && markOf(s, id) === 'hidden');
  // Set on each hide: whether that hide also cleared his star.
  const [unfavorited, setUnfavorited] = useState(false);

  // His team's colours on the band and the bar above it; a player without a known team keeps the page's.
  const field = p ? teamField(p.league, playerTeam(p), t.dark ? 'dark' : 'light') : null;

  let body: ReactNode;
  if (p) {
    const [last, ...older] = p.gameLog;
    const note = hidden ? <HiddenNote player={p} unfavorited={unfavorited} /> : null;
    body = (
      <ScrollView>
        {/* Full-bleed under the header, which wears the same field, so the two read as one band; its
            lower edge in the team's stripe, as the game hero's outer edges. */}
        {field ? (
          <View
            style={{
              backgroundColor: field.field,
              borderBottomWidth: t.layout.stripe,
              borderBottomColor: field.edge,
            }}
          >
            <View
              style={[
                t.column,
                {
                  paddingHorizontal: t.layout.gutter,
                  paddingTop: t.space.sm,
                  paddingBottom: t.space.xl,
                },
              ]}
            >
              <Bio player={p} field={field} />
            </View>
          </View>
        ) : null}
        {/* space.xl between sections, as on Settings; the hidden note belongs to the hero above it. */}
        <View
          style={[
            t.column,
            { padding: t.layout.gutter, gap: t.space.xl },
            field ? { paddingTop: t.space.xl } : null,
          ]}
        >
          {field ? (
            note
          ) : (
            <View style={{ gap: t.space.md }}>
              <Bio player={p} field={null} />
              {note}
            </View>
          )}
          {last ? <LastGame entry={last} player={p} seasons={p.seasonStats} /> : null}
          {p.seasonStats.length > 0 ? (
            p.seasonStats.map((e) => <Season key={`${e.seasonType}-${e.season}`} entry={e} />)
          ) : (
            // Titled like a season with stats, so it isn't the one box without a heading.
            <Section title="Season">
              <Caption>No season stats yet.</Caption>
            </Section>
          )}
          {/* Always titled, so the page has the same sections for every player. */}
          {older.length > 0 ? (
            <RecentGames player={p} log={older} />
          ) : (
            <Section title="Recent games">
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
        text="No such player."
        actions={[{ label: 'Go to Today', onPress: () => router.navigate('/') }]}
      />
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorPage message={errorMessage(q.error)} onRetry={() => void q.refetch()} />;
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
          ...(field
            ? {
                headerStyle: { backgroundColor: field.field },
                headerTintColor: field.ink,
                statusBarStyle: 'light' as const,
              }
            : null),
          headerRight: p
            ? () => (
                <View style={{ flexDirection: 'row' }}>
                  <MarkToggles player={p} onHide={setUnfavorited} onField={field !== null} />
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
