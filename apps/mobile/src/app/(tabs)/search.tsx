import { localDate, type PlayerSummary, type PublicId } from '@our-players/shared';
import { useSegments } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLastGames, usePlayers, useSearch } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Card, Section } from '../../components/card';
import { ErrorState } from '../../components/error-state';
import { MarkToggles } from '../../components/mark-button';
import { PlayerItem } from '../../components/player-item';
import { SearchField } from '../../components/search-field';
import {
  fallbackTerm,
  listRows,
  listView,
  SEARCH_MAX,
  searchOrder,
  searchTerm,
  searchView,
} from '../../lib/players';
import { type LastGame, lastGameIds, lastGameState } from '../../lib/search-line';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { useTheme } from '../../theme';

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

// Each row's last game, by player: only for a list of at most LAST_GAMES_MAX, fetched once the list is
// settled (`fetch`); an earlier term's rows still on screen show what's cached. Undefined: no column.
function useLastLines(players: readonly PlayerSummary[], fetch: boolean) {
  const ids = lastGameIds(players);
  const queries = useLastGames(ids, fetch);
  const today = localDate(new Date());
  return (id: PublicId) => {
    const q = queries[ids.indexOf(id)];
    return q ? lastGameState(q, today) : undefined;
  };
}

function ResultItem({
  player,
  first,
  last,
}: {
  player: PlayerSummary;
  first: boolean;
  last: LastGame | undefined;
}) {
  const mark = usePrefs((s) => markOf(s, player.id));
  const hidden = mark === 'hidden';
  return (
    // The card's top edge already bounds the first row. A hidden player gets a readable tag rather than
    // a dimmed row, and his number goes muted beside it; the star is the one inline action, Hide lives
    // on the player page.
    <PlayerItem
      player={player}
      divider={!first}
      tag={hidden ? 'Hidden' : undefined}
      last={hidden && last && last !== 'loading' ? { ...last, muted: true } : last}
    >
      <MarkToggles player={player} hide={false} />
    </PlayerItem>
  );
}

// Before a search, your favorites as Settings lists them, so one who didn't play tonight is a tap away.
// Nothing while there are none to show: the hint above says what to do.
function Favorites() {
  const t = useTheme();
  const leagues = usePrefs((s) => s.leagues);
  const ids = usePrefs((s) => s.favorites);
  const r = usePlayers(ids);
  const rows = listRows(r.data?.players ?? [], ids, leagues, new Set());
  const view = listView(ids, r, rows);
  const lastOf = useLastLines(
    rows.map((row) => row.player),
    view === 'rows' && !r.isPlaceholderData,
  );
  if (view === 'empty' || view === 'none-shown') return null;

  let body: ReactNode;
  if (view === 'offline') {
    body = <Caption>You’re offline. Your favorites load when you’re back online.</Caption>;
  } else if (view === 'error') {
    body = <ErrorState error={r.error} onRetry={() => void r.refetch()} />;
  } else if (view === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else {
    // No gap between rows: each PlayerItem draws its own divider.
    body = (
      <View>
        {rows.map(({ player }, i) => (
          <PlayerItem
            key={player.id}
            player={player}
            divider={i > 0}
            chevron
            last={lastOf(player.id)}
          />
        ))}
      </View>
    );
  }
  return (
    // space.xl over a section, as on every screen: the page's own gap is space.lg.
    <View style={{ marginTop: t.space.xl - t.space.lg }}>
      <Section title="Favorites">{body}</Section>
    </View>
  );
}

export default function Search() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const [query, setQuery] = useState('');
  // Switching to another tab clears the search; opening a player over it keeps it for Back.
  // Widened: without Expo's generated route types (CI) the tuple has one element.
  const segments: string[] = useSegments();
  const otherTab = segments[0] === '(tabs)' && segments[1] !== 'search';
  useEffect(() => {
    if (otherTab) setQuery('');
  }, [otherTab]);
  const term = searchTerm(useDebounced(query, 300));
  const result = useSearch(term, leagues);
  const view = searchView(term, result);
  // No match: once more with the term's first letters (the same search query, so its cache is shared).
  const fallback = view === 'empty' ? fallbackTerm(term) : null;
  const retry = useSearch(fallback, leagues);
  const retryView = fallback === null ? null : searchView(fallback, retry);
  const shown = view === 'results' ? result : retryView === 'results' ? retry : null;
  const players = shown ? searchOrder(shown.data?.players ?? [], countries) : [];
  const lastOf = useLastLines(players, shown !== null && !shown.isPlaceholderData);
  const rows = (
    // No gap between rows: each PlayerItem draws its own divider.
    <View>
      {players.map((p, i) => (
        <ResultItem key={p.id} player={p} first={i === 0} last={lastOf(p.id)} />
      ))}
    </View>
  );

  let body: ReactNode;
  if (view === 'hint') {
    body = null;
  } else if (view === 'offline') {
    // shortcut: only web detects offline (no NetInfo, S09), on Android an offline fetch fails and shows the error; add NetInfo if Android needs the offline state.
    body = <Caption>You’re offline. Search works when you’re back online.</Caption>;
  } else if (view === 'error') {
    body = <ErrorState error={result.error} onRetry={() => void result.refetch()} />;
  } else if (view === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else if (view === 'results') {
    body = rows;
  } else if (retryView === 'results') {
    body = (
      <View style={{ gap: t.space.sm }}>
        <Caption>
          No exact match for “{term}”. Players matching “{fallback}”:
        </Caption>
        {rows}
      </View>
    );
  } else if (retryView === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else {
    // Also when the shorter term fails or finds nothing too: the plain answer to what was typed.
    body = <Caption>No player matches “{term}”.</Caption>;
  }

  // The tab hides the navigator's header, so the status bar inset is the screen's own; outside the
  // scrolling part, or the content slides under the status bar.
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: t.colors.background }}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View
          style={[t.column, { padding: t.layout.gutter, paddingTop: t.space.lg, gap: t.space.lg }]}
        >
          <Text
            accessibilityRole="header"
            style={{ paddingHorizontal: t.space.xs, color: t.colors.text, ...t.type.title }}
          >
            Search
          </Text>
          <SearchField
            value={query}
            onChangeText={setQuery}
            label="Search players"
            maxLength={SEARCH_MAX}
          />
          {view === 'hint' ? (
            <>
              {/* One quiet line close under the field, not a box of its own. */}
              <View style={{ marginTop: -t.space.sm, paddingHorizontal: t.space.xs }}>
                <Caption>Type at least 2 letters of a player’s name.</Caption>
              </View>
              <Favorites />
            </>
          ) : (
            <Card>{body}</Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
