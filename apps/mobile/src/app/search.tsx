import { type League, localDate, type PlayerSummary, type PublicId } from '@our-players/shared';
import { type Href, router } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import { View } from 'react-native';
import {
  useFallbackSearch,
  useLastGames,
  usePlayers,
  useSearch,
  useStandings,
} from '../api/queries';
import { matchDay, matchPages, matchTeams } from '../lib/find';
import { dayTitle } from '../lib/format';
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
import { teamName } from '../lib/team-names';
import { markOf } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Icon, type IconName, Tap } from '../ui/button';
import { Field } from '../ui/field';
import { Star } from '../ui/marks';
import { Page, PageTitle, Section, useGutter } from '../ui/page';
import { Planet } from '../ui/planet';
import { PlayerRow } from '../ui/player-row';
import { ErrorLine, Spinner } from '../ui/states';
import { Txt } from '../ui/text';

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

// Something found that isn't a player: a day, a page.
function Way({ icon, label, to }: { icon: IconName; label: string; to: Href }) {
  return (
    <Tap
      accessibilityRole="link"
      onPress={() => router.navigate(to)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 }}
    >
      <Icon name={icon} size={22} />
      <Txt v="strong" style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Tap>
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
          <PlayerRow key={player.id} player={player} lastTeam={teamOf(player.id)} />
        ))}
      </View>
    );
  return <Section title="Favorites">{body}</Section>;
}

// Every team of a league that is on, a planet each. Their pages go by the ids in the table.
function useTeams() {
  const leagues = usePrefs((s) => s.leagues);
  const tables = { NHL: useStandings('NHL'), NBA: useStandings('NBA') };
  const idOf = (league: League, abbrev: string): PublicId | null =>
    tables[league].data?.teams.find((t) => t.team.abbrev === abbrev)?.team.id ?? null;
  return { leagues, tables, idOf };
}

function TeamRow({ league, abbrev, id }: { league: League; abbrev: string; id: PublicId }) {
  const { tight } = useRoom();
  return (
    <Tap
      accessibilityRole="link"
      accessibilityLabel={`${teamName(league, abbrev)}, ${league}`}
      onPress={() => router.push(`/team/${id}`)}
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52 }}
    >
      {tight ? null : <Planet league={league} abbrev={abbrev} size={26} />}
      <Txt v="strong" style={{ flexShrink: 1 }}>
        {teamName(league, abbrev)}
      </Txt>
      <Txt c="muted">{league}</Txt>
    </Tap>
  );
}

function AllTeams({ room }: { room: number }) {
  const { leagues, tables } = useTeams();
  const { fontScale } = useRoom();
  const n = Math.max(2, Math.floor(room / (74 * Math.max(1, fontScale))));
  // Always in one order, whichever was switched on last.
  return (['NHL', 'NBA'] as const)
    .filter((l) => leagues.includes(l))
    .map((league) => {
      const teams = [...(tables[league].data?.teams ?? [])].sort((a, b) =>
        teamName(league, a.team.abbrev).localeCompare(teamName(league, b.team.abbrev)),
      );
      if (teams.length === 0) return null;
      return (
        <Section key={league} title={`${league} teams`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.xs }}>
            {teams.map(({ team }) => (
              <Tap
                key={team.id}
                accessibilityRole="link"
                accessibilityLabel={teamName(league, team.abbrev)}
                onPress={() => router.push(`/team/${team.id}`)}
                style={{
                  width: Math.floor(room / n),
                  minHeight: 66,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                }}
              >
                <Planet league={league} abbrev={team.abbrev} size={34} />
                <Txt v="small">{team.abbrev}</Txt>
              </Tap>
            ))}
          </View>
        </Section>
      );
    });
}

// One field for everything: players, teams, days, pages.
export default function Find() {
  const gutter = useGutter();
  const { wide, width } = useRoom();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const { idOf } = useTeams();
  const [query, setQuery] = useState('');
  // The hint follows what's typed at once; only the search waits for the debounce.
  const idle = searchTerm(query) === null;
  const term = searchTerm(useDebounced(query, 300));
  const result = useSearch(term, leagues);
  const view = searchView(term, result);
  // No match: once more with the term's first letters (the same search query, so its cache is shared).
  const fallback = view === 'empty' ? fallbackTerm(term) : null;
  const retry = useFallbackSearch(fallback, leagues);
  const retryView = fallback === null ? null : searchView(fallback, retry);

  const day = matchDay(query, localDate(new Date()));
  const pages = matchPages(query);
  const teams = matchTeams(query, leagues).flatMap((t) => {
    const id = idOf(t.league, t.abbrev);
    return id ? [{ ...t, id }] : [];
  });
  const elsewhere = day !== null || pages.length + teams.length > 0;
  // A day or a team was meant: a player whose name only begins alike would be noise.
  const shown = view === 'results' ? result : retryView === 'results' && !elsewhere ? retry : null;
  const players = shown ? searchOrder(shown.data?.players ?? [], countries) : [];
  const teamOf = useLastTeams(players, shown !== null && !shown.isPlaceholderData);

  let found: ReactNode;
  if (view === 'offline')
    found = <Txt>You’re offline. Players can be searched when you’re back online.</Txt>;
  else if (view === 'error')
    found = <ErrorLine error={result.error} onRetry={() => void result.refetch()} />;
  // `hint` here: typed far enough, the debounce still running.
  else if (view === 'hint' || view === 'loading' || (retryView === 'loading' && !elsewhere))
    found = <Spinner />;
  else if (shown)
    found = (
      <View>
        {view === 'results' ? null : (
          <Txt c="muted" style={{ paddingBottom: space.sm }}>
            No exact match for “{term}”. Players matching “{fallback}”:
          </Txt>
        )}
        {players.map((p) => (
          <Result key={p.id} player={p} last={teamOf(p.id)} />
        ))}
      </View>
    );
  else found = elsewhere ? null : <Txt>Nothing matches “{term}”.</Txt>;

  const page = width - 2 * gutter;
  // A desktop lays the teams beside the field and your favorites.
  const beside = wide && idle && page >= 900;
  const room = Math.min(page, 760);
  const left = beside ? 420 : room;
  return (
    <Page title="Find">
      <PageTitle>Find</PageTitle>
      <View
        style={{
          paddingHorizontal: gutter,
          flexDirection: beside ? 'row' : 'column',
          gap: beside ? 72 : space.xl,
        }}
      >
        <View style={{ gap: space.xl, width: left }}>
          <View style={{ gap: space.sm }}>
            <Field
              value={query}
              onChangeText={setQuery}
              label="A player, team or day"
              maxLength={SEARCH_MAX}
              autoFocus={wide}
            />
            {query === '' ? <Txt c="muted">Try a name, “penguins” or “16 march”.</Txt> : null}
            {query !== '' && idle ? <Txt c="muted">Type at least 2 letters.</Txt> : null}
          </View>
          {idle ? (
            <>
              <Favorites />
              <View style={{ minHeight: layout.target }}>
                <Way
                  icon="options-outline"
                  label="Countries, leagues and hidden players"
                  to="/settings"
                />
              </View>
            </>
          ) : (
            <View style={{ gap: space.lg }}>
              {elsewhere ? (
                <View>
                  {day ? (
                    <Way
                      icon="moon-outline"
                      label={dayTitle(day)}
                      to={{ pathname: '/', params: { date: day } }}
                    />
                  ) : null}
                  {teams.map((t) => (
                    <TeamRow key={t.id} {...t} />
                  ))}
                  {pages.map((p) => (
                    <Way key={p.label} icon="arrow-forward" label={p.label} to={p.to} />
                  ))}
                </View>
              ) : null}
              {found}
            </View>
          )}
        </View>
        {idle ? (
          <View style={{ gap: space.xl, width: beside ? page - left - 72 : room }}>
            <AllTeams room={beside ? page - left - 72 : room} />
          </View>
        ) : null}
      </View>
    </Page>
  );
}
