import Ionicons from '@expo/vector-icons/Ionicons';
import type { PlayerSummary, PublicId } from '@our-players/shared';
import { router } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLastGames, usePlayers, useSearch } from '../api/queries';
import { Caption } from '../components/caption';
import { Card, Section } from '../components/card';
import { FlatMessage } from '../components/day-message';
import { ErrorState } from '../components/error-state';
import { MarkToggles } from '../components/mark-button';
import { PlayerItem } from '../components/player-item';
import { SearchField } from '../components/search-field';
import { errorMessage } from '../lib/errors';
import {
  fallbackTerm,
  listRows,
  listView,
  SEARCH_MAX,
  searchOrder,
  searchTerm,
  searchView,
} from '../lib/players';
import { lastGameIds, lastTeam } from '../lib/search-line';
import { markOf } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

// Each row's last team, by player, for one with no current team: only for a list of at most
// LAST_GAMES_MAX, fetched once the list is settled (`fetch`); an earlier term's rows still on screen read
// what's cached. The same page a tap opens, so it opens from cache.
function useLastTeams(players: readonly PlayerSummary[], fetch: boolean) {
  const ids = lastGameIds(players);
  const queries = useLastGames(ids, fetch);
  return (id: PublicId) => {
    const data = queries[ids.indexOf(id)]?.data;
    return data ? lastTeam(data) : null;
  };
}

function ResultItem({
  player,
  first,
  lastTeam,
}: {
  player: PlayerSummary;
  first: boolean;
  lastTeam: string | null;
}) {
  const mark = usePrefs((s) => markOf(s, player.id));
  const hidden = mark === 'hidden';
  return (
    // The card's top edge already bounds the first row. A hidden player gets a readable tag rather than
    // a dimmed row; the star is the one inline action, Hide lives on the player page.
    <PlayerItem
      player={player}
      divider={!first}
      tag={hidden ? 'Hidden' : undefined}
      lastTeam={lastTeam}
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
  const teamOf = useLastTeams(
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
            lastTeam={teamOf(player.id)}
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
  // Back pops Search, so the term goes with it; opening a player over it keeps it for Back.
  const [query, setQuery] = useState('');
  // The hint follows what's typed at once; only the search waits for the debounce.
  const hint = searchTerm(query) === null;
  const term = searchTerm(useDebounced(query, 300));
  const result = useSearch(term, leagues);
  const view = searchView(term, result);
  // No match: once more with the term's first letters (the same search query, so its cache is shared).
  const fallback = view === 'empty' ? fallbackTerm(term) : null;
  const retry = useSearch(fallback, leagues);
  const retryView = fallback === null ? null : searchView(fallback, retry);
  const shown = view === 'results' ? result : retryView === 'results' ? retry : null;
  const players = shown ? searchOrder(shown.data?.players ?? [], countries) : [];
  const teamOf = useLastTeams(players, shown !== null && !shown.isPlaceholderData);
  const rows = (
    // No gap between rows: each PlayerItem draws its own divider.
    <View>
      {players.map((p, i) => (
        <ResultItem key={p.id} player={p} first={i === 0} lastTeam={teamOf(p.id)} />
      ))}
    </View>
  );

  let body: ReactNode;
  let caption: ReactNode = null;
  if (view === 'hint') {
    // Typed far enough, the debounce still running: the search is about to start.
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else if (view === 'offline') {
    // shortcut: only web detects offline (no NetInfo, S09), on Android an offline fetch fails and shows the error; add NetInfo if Android needs the offline state.
    body = <Caption>You’re offline. Search works when you’re back online.</Caption>;
  } else if (view === 'error') {
    // The search itself failed: the page has nothing else, so it's printed flat as Today's error is.
    body = (
      <FlatMessage
        text={errorMessage(result.error)}
        actions={[{ label: 'Try again', onPress: () => void result.refetch() }]}
      />
    );
  } else if (view === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else if (view === 'results') {
    body = rows;
  } else if (retryView === 'results') {
    // The fallback's line is printed on the page over its card, as the idle hint is.
    body = rows;
    caption = (
      <>
        No exact match for “{term}”. Players matching “{fallback}”:
      </>
    );
  } else if (retryView === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else {
    // Also when the shorter term fails or finds nothing too: the plain answer to what was typed, a line
    // in the idle hint's place rather than a card holding one line.
    body = null;
    caption = <>No player matches “{term}”.</>;
  }
  // One quiet line close under the field, not a box of its own.
  const line = (text: ReactNode) => (
    <View style={{ marginTop: -t.space.sm, paddingHorizontal: t.space.xs }}>
      <Caption>{text}</Caption>
    </View>
  );

  // Search hides the stack's header, so the status bar inset is the screen's own; outside the
  // scrolling part, or the content slides under the status bar.
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: t.colors.background }}>
      <Head>
        <title>Search · Our Players</title>
      </Head>
      <ScrollView keyboardShouldPersistTaps="handled">
        <View
          style={[
            t.column,
            {
              padding: t.layout.gutter,
              paddingTop: t.space.lg,
              // Android draws edge to edge: the last row scrolls clear of the navigation bar.
              paddingBottom: t.layout.gutter + insets.bottom,
              gap: t.space.lg,
            },
          ]}
        >
          {/* The field is the page's visible title; the heading stays for screen readers' outline,
              drawn in a hairline box in the page's own colour. */}
          <Text
            accessibilityRole="header"
            style={{
              position: 'absolute',
              width: t.layout.hairline,
              height: t.layout.hairline,
              overflow: 'hidden',
              color: t.colors.background,
              ...t.type.title,
            }}
          >
            Search
          </Text>
          {/* Back and the field share the top row, as the game and player pages' back bar sits atop
              them; the glyph lines up with the text below. */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              // A deep link has Today beneath it (the root layout's anchor), so Back lands on /.
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={(state) => ({
                width: t.layout.target,
                height: t.layout.target,
                marginLeft: t.space.xs - (t.layout.target - t.icon.bar) / 2,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: t.radius.full,
                backgroundColor: pressTint(t, state),
              })}
            >
              <Ionicons name="arrow-back" size={t.icon.bar} color={t.colors.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <SearchField
                value={query}
                onChangeText={setQuery}
                label="Search players"
                maxLength={SEARCH_MAX}
                autoFocus
              />
            </View>
          </View>
          {hint ? (
            <>
              {line('Type at least 2 letters of a player’s name.')}
              <Favorites />
            </>
          ) : (
            <>
              {caption ? line(caption) : null}
              {body ? view === 'error' ? body : <Card>{body}</Card> : null}
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
