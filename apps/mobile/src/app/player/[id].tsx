import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ApiError,
  type GameLogEntry,
  localDate,
  type PlayerResponse,
  type SeasonStatsEntry,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { usePlayer } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Section } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { ErrorPage } from '../../components/error-state';
import { FlagChip } from '../../components/flag-chip';
import { MarkToggles } from '../../components/mark-button';
import { PlayerLine, TileGrid } from '../../components/player-line';
import { Skeleton } from '../../components/skeleton';
import { StatTable } from '../../components/stat-table';
import { errorMessage } from '../../lib/errors';
import { dayLabel, pageId, rowLabel, rowNote, rowText } from '../../lib/format';
import {
  factCells,
  logResult,
  logResultLabel,
  playerRole,
  seasonCells,
  seasonHeading,
} from '../../lib/player-page';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { pressTint, useTheme } from '../../theme';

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
  const t = useTheme();
  const toggleHidden = usePrefs((s) => s.toggleHidden);
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: t.space.sm,
        paddingHorizontal: t.space.xs,
      }}
    >
      <Ionicons name="eye-off-outline" size={t.icon.inline} color={t.colors.textMuted} />
      <Text aria-live="polite" style={{ flex: 1, color: t.colors.textMuted, ...t.type.meta }}>
        {unfavorited
          ? 'Removed from favorites and hidden from Today and game pages.'
          : 'Hidden from Today and game pages.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Unhide ${player.firstName} ${player.lastName}`}
        onPress={() => toggleHidden(player.id)}
        style={(state) => ({
          minHeight: t.layout.target,
          justifyContent: 'center',
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>Unhide</Text>
      </Pressable>
    </View>
  );
}

// The log entry is a day row without the player, so the day row's label words it the same way.
function logLabel(entry: GameLogEntry, player: PlayerResponse): string {
  const label = rowLabel({ ...entry, player }, entry.game.status, entry.game[entry.side].abbrev);
  return `${dayLabel(entry.game.gameDate)}, ${logResultLabel(logResult(entry))}, ${label}, open game`;
}

// "W 4–3 SO vs PIT" under the day, inside a muted caption: the result a small bold tag, ink for a win.
function ResultCaption({ entry }: { entry: GameLogEntry }) {
  const t = useTheme();
  const { mark, text } = logResult(entry);
  return (
    <>
      {mark ? (
        <Text style={{ color: mark === 'W' ? t.colors.text : t.colors.textMuted, ...t.type.label }}>
          {`${mark} `}
        </Text>
      ) : null}
      {text}
    </>
  );
}

// The newest game in large tiles, as on Today; the rest of the log follows under Recent games.
function LastGame({ entry, player }: { entry: GameLogEntry; player: PlayerResponse }) {
  const t = useTheme();
  return (
    <Section title="Last game">
      {/* The card's padding already spaces the row from its edges. */}
      <View style={{ marginVertical: -t.space.md }}>
        <PlayerLine
          title={dayLabel(entry.game.gameDate)}
          caption={<ResultCaption entry={entry} />}
          line={entry.type === 'line' ? entry.line : null}
          note={rowNote({ ...entry, player }, entry.game.status)}
          label={logLabel(entry, player)}
          onPress={() => router.push(`/game/${entry.game.id}`)}
          chevron
        />
      </View>
    </Section>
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
        <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
          <ResultCaption entry={entry} />
        </Text>
      </>
    ),
    values: entry.type === 'line' ? values(entry.line, 'today') : null,
    text: rowText({ ...entry, player }, entry.game.status)[0],
    label: logLabel(entry, player),
    onPress: () => router.push(`/game/${entry.game.id}`),
  });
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

  let body: ReactNode;
  if (p) {
    const [last, ...older] = p.gameLog;
    body = (
      <ScrollView>
        <View style={[t.column, { padding: t.layout.gutter, gap: t.space.md }]}>
          <Bio player={p} />
          {hidden ? <HiddenNote player={p} unfavorited={unfavorited} /> : null}
          {last ? <LastGame entry={last} player={p} /> : null}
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
    body = <Skeleton />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          // The title names the page for the web tab; the hero's name is the page's one h1, so the header
          // draws no (empty) heading of its own, only the toggles.
          title: p ? `${p.firstName} ${p.lastName}` : 'Player',
          headerTitle: () => null,
          headerRight: p
            ? () => (
                <View style={{ flexDirection: 'row' }}>
                  <MarkToggles player={p} onHide={setUnfavorited} />
                </View>
              )
            : undefined,
        }}
      />
      {body}
    </View>
  );
}
