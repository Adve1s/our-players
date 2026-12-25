import type { PlayerSummary, PublicId } from '@our-players/shared';
import { useIsFocused } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFallbackSearch, useLastGames, usePlayers, useSearch } from '../../api/queries';
import {
  fallbackTerm,
  listRows,
  listView,
  SEARCH_MAX,
  searchOrder,
  searchTerm,
  searchView,
} from '../../lib/players';
import { lastGameIds, lastTeam } from '../../lib/search-line';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { useRoom } from '../../theme';
import { space } from '../../tokens';
import { Icon } from '../../ui/button';
import { Field } from '../../ui/field';
import { Star } from '../../ui/marks';
import { Page, PageTitle, Section, useGutter } from '../../ui/page';
import { PlayerRow } from '../../ui/player-row';
import { ErrorLine, Spinner } from '../../ui/states';
import { Txt } from '../../ui/text';

const COLUMN = 720;

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

// Each row's last team, by player, for one with no current team: only for a list of at most LAST_GAMES_MAX, fetched
// once the list is settled (`fetch`). The same page a tap opens, so it opens from cache.
function useLastTeams(players: readonly PlayerSummary[], fetch: boolean) {
  const ids = lastGameIds(players);
  const queries = useLastGames(ids, fetch);
  return (id: PublicId) => {
    const data = queries[ids.indexOf(id)]?.data;
    return data ? lastTeam(data) : null;
  };
}

function Result({ player, last }: { player: PlayerSummary; last: string | null }) {
  const hidden = usePrefs((s) => markOf(s, player.id) === 'hidden');
  // The star is the one thing to do from here; hiding lives on the player's page.
  return (
    <PlayerRow
      player={player}
      lastTeam={last}
      tag={hidden ? 'Hidden' : undefined}
      end={<Star player={player} />}
    />
  );
}

// Before a search, your favorites: one who didn't play last night is a tap away.
function Favorites() {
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
  if (view === 'offline')
    body = <Txt c="muted">You’re offline. Your favorites load when you’re back online.</Txt>;
  else if (view === 'error') body = <ErrorLine error={r.error} onRetry={() => void r.refetch()} />;
  else if (view === 'loading') body = <Spinner />;
  else
    body = (
      <View>
        {rows.map(({ player }) => (
          <PlayerRow
            key={player.id}
            player={player}
            lastTeam={teamOf(player.id)}
            end={<Icon name="chevron-forward" size={18} />}
          />
        ))}
      </View>
    );
  return <Section title="Favorites">{body}</Section>;
}

export default function Search() {
  const gutter = useGutter();
  const { wide } = useRoom();
  const focused = useIsFocused();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const [query, setQuery] = useState('');
  // The hint follows what's typed at once; only the search waits for the debounce.
  const hint = searchTerm(query) === null;
  const term = searchTerm(useDebounced(query, 300));
  const result = useSearch(term, leagues);
  const view = searchView(term, result);
  // No match: once more with the term's first letters (the same search query, so its cache is shared).
  const fallback = view === 'empty' ? fallbackTerm(term) : null;
  const retry = useFallbackSearch(fallback, leagues);
  const retryView = fallback === null ? null : searchView(fallback, retry);
  const shown = view === 'results' ? result : retryView === 'results' ? retry : null;
  const players = shown ? searchOrder(shown.data?.players ?? [], countries) : [];
  const teamOf = useLastTeams(players, shown !== null && !shown.isPlaceholderData);

  let body: ReactNode;
  if (hint)
    body = (
      <>
        <Txt c="muted">Type at least 2 letters of a player’s name.</Txt>
        <Favorites />
      </>
    );
  else if (view === 'offline')
    body = <Txt>You’re offline. Search works when you’re back online.</Txt>;
  else if (view === 'error')
    body = <ErrorLine error={result.error} onRetry={() => void result.refetch()} />;
  // `hint` here: typed far enough, the debounce still running.
  else if (view === 'hint' || view === 'loading' || retryView === 'loading') body = <Spinner />;
  else if (shown)
    body = (
      <>
        {view === 'results' ? null : (
          <Txt c="muted">
            No exact match for “{term}”. Players matching “{fallback}”:
          </Txt>
        )}
        <View>
          {players.map((p) => (
            <Result key={p.id} player={p} last={teamOf(p.id)} />
          ))}
        </View>
      </>
    );
  else body = <Txt>No player matches “{term}”.</Txt>;

  return (
    <Page title="Search">
      <PageTitle>Search</PageTitle>
      <View
        style={{
          width: '100%',
          maxWidth: COLUMN + 2 * gutter,
          paddingHorizontal: gutter,
          gap: space.lg,
        }}
      >
        <Field
          // A tab stays mounted: a new visit starts with the field ready on a desktop, where no keyboard covers
          // the favorites under it.
          key={wide && focused ? 'open' : 'rest'}
          value={query}
          onChangeText={setQuery}
          label="Search players"
          maxLength={SEARCH_MAX}
          autoFocus={wide && focused}
        />
        {body}
      </View>
    </Page>
  );
}
