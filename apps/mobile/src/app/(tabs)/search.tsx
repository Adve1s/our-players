import type { PlayerSummary } from '@our-players/shared';
import { useSegments } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePlayers, useSearch } from '../../api/queries';
import { Caption } from '../../components/caption';
import { Card, Section } from '../../components/card';
import { ErrorState } from '../../components/error-state';
import { MarkToggles } from '../../components/mark-button';
import { PlayerItem } from '../../components/player-item';
import { SearchField } from '../../components/search-field';
import {
  listRows,
  listView,
  SEARCH_MAX,
  searchOrder,
  searchTerm,
  searchView,
} from '../../lib/players';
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

function ResultItem({ player, first }: { player: PlayerSummary; first: boolean }) {
  const mark = usePrefs((s) => markOf(s, player.id));
  return (
    // The card's top edge already bounds the first row. A hidden player gets a readable tag rather than
    // a dimmed row; the star is the one inline action, Hide lives on the player page.
    <PlayerItem player={player} divider={!first} tag={mark === 'hidden' ? 'Hidden' : undefined}>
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
          <PlayerItem key={player.id} player={player} divider={i > 0} chevron />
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
  } else if (view === 'empty') {
    body = <Caption>No player matches “{term}”.</Caption>;
  } else {
    // No gap between rows: each PlayerItem draws its own divider.
    body = (
      <View>
        {searchOrder(result.data?.players ?? [], countries).map((p, i) => (
          <ResultItem key={p.id} player={p} first={i === 0} />
        ))}
      </View>
    );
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
