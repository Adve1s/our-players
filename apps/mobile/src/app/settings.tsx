import Ionicons from '@expo/vector-icons/Ionicons';
import type { League, PublicId } from '@our-players/shared';
import Constants from 'expo-constants';
import { router, Stack, useFocusEffect } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCountries, usePlayers } from '../api/queries';
import { useBarEdge } from '../components/bar-edge';
import { Caption } from '../components/caption';
import { Card, Section, SectionHeading } from '../components/card';
import { ErrorState } from '../components/error-state';
import { LinkRow } from '../components/link-row';
import { PlayerItem } from '../components/player-item';
import { SearchField } from '../components/search-field';
import { spaceKey } from '../components/space-key';
import {
  type CountryRow,
  countryPreview,
  countryRows,
  type Pin,
  pinnedRows,
} from '../lib/countries';
import { flag } from '../lib/flags';
import { PRIVACY_URL } from '../lib/links';
import { listIds, listRows, listView } from '../lib/players';
import { type Mark, markOf } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { pressTint, useTheme } from '../theme';

const LEAGUES: League[] = ['NHL', 'NBA'];
// Settings' short country list: besides the selected ones, the first this many others (A–Z).
const COUNTRY_PREVIEW = 6;

function CountryItem({ row, onPress }: { row: CountryRow; onPress: () => void }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const counts = LEAGUES.filter((l) => row.counts[l])
    // A no-break space: a wrapped meta line never leaves a count without its league.
    .map((l) => `${l}\u00a0${row.counts[l]}`)
    .join(', ');
  return (
    <>
      <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={row.selected}
        accessibilityLabel={row.name}
        onPress={onPress}
        onKeyDown={spaceKey(onPress)}
        style={(state) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space.md,
          paddingVertical: t.space.sm,
          minHeight: t.layout.target,
          // The tint reaches a little past the text; the divider above keeps its inset.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <Text
          style={{
            color: t.colors.text,
            ...t.type.bodyStrong,
            // Wide enough for a flag and any code at the default size, so the names line up.
            minWidth: t.layout.target + t.space.xl,
          }}
        >
          {`${flag(row.code)} ${row.code}`}
        </Text>
        {/* The name and its counts on one line, so the list is short; a long pair wraps. */}
        <View
          style={{
            flex: 1,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            columnGap: t.space.sm,
          }}
        >
          <Text
            style={{ color: t.colors.text, ...(row.selected ? t.type.bodyStrong : t.type.body) }}
          >
            {row.name}
          </Text>
          {counts ? <Caption>{counts}</Caption> : null}
        </View>
        {/* The check's room stays on every row, so the counts stand in one column. */}
        <View style={{ width: t.icon.bar * Math.max(1, fontScale) }}>
          {row.selected ? (
            // Grows with the text it marks.
            <Ionicons
              name="checkmark"
              size={t.icon.bar * Math.max(1, fontScale)}
              color={t.colors.accent}
            />
          ) : null}
        </View>
      </Pressable>
    </>
  );
}

// A league's on/off row: the whole row is the switch, its track and thumb drawn here.
function LeagueRow({
  league,
  on,
  locked,
  divider,
  onPress,
}: {
  league: League;
  on: boolean;
  locked: boolean;
  divider: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const inset = (t.layout.switchHeight - t.layout.switchThumb) / 2;
  return (
    <>
      {divider ? (
        <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />
      ) : null}
      <Pressable
        accessibilityRole="switch"
        aria-checked={on}
        aria-disabled={locked}
        disabled={locked}
        accessibilityLabel={league}
        onPress={onPress}
        onKeyDown={spaceKey(onPress, locked)}
        style={(state) => ({
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          minHeight: t.layout.target,
          // The tint reaches a little past the text, as on the country rows above it.
          marginHorizontal: -t.space.sm,
          paddingHorizontal: t.space.sm,
          borderRadius: t.radius.control,
          backgroundColor: pressTint(t, state),
        })}
      >
        <Text style={{ color: t.colors.text, ...t.type.body }}>{league}</Text>
        {/* The last league on can't go off: the switch keeps its on look (a faded track read as a broken
            third state); the caption under the list and aria-disabled say it's locked. */}
        <View
          style={{
            width: t.layout.switchWidth,
            height: t.layout.switchHeight,
            padding: inset,
            borderRadius: t.radius.full,
            alignItems: on ? 'flex-end' : 'flex-start',
            backgroundColor: on ? t.colors.switchOn : t.colors.fill,
          }}
        >
          <View
            style={{
              width: t.layout.switchThumb,
              height: t.layout.switchThumb,
              borderRadius: t.radius.full,
              backgroundColor: on ? t.colors.thumb : t.colors.textMuted,
            }}
          />
        </View>
      </Pressable>
    </>
  );
}

function PlayerList({
  title,
  mark,
  empty,
  noneShown,
  removed,
  onRemove,
  onUndo,
}: {
  title: string;
  mark: 'favorite' | 'hidden';
  empty: string;
  noneShown: string;
  removed: ReadonlyMap<PublicId, Mark>;
  onRemove: (id: PublicId) => void;
  onUndo: (id: PublicId) => void;
}) {
  const t = useTheme();
  const leagues = usePrefs((s) => s.leagues);
  const list = usePrefs((s) => (mark === 'favorite' ? s.favorites : s.hidden));
  const ids = listIds(list, removed, mark);
  const r = usePlayers(ids);
  const rows = listRows(r.data?.players ?? [], ids, leagues, new Set(removed.keys()));
  const view = listView(ids, r, rows);

  let body: ReactNode;
  if (view === 'empty') {
    body = <Caption>{empty}</Caption>;
  } else if (view === 'offline') {
    body = <Caption>You’re offline. Your players load when you’re back online.</Caption>;
  } else if (view === 'error') {
    body = <ErrorState error={r.error} onRetry={() => void r.refetch()} />;
  } else if (view === 'loading') {
    body = <ActivityIndicator color={t.colors.textMuted} />;
  } else if (view === 'none-shown') {
    body = <Caption>{noneShown}</Caption>;
  } else {
    // A hidden player is unhidden, in the player page's word for it.
    const [verb, undone] = mark === 'hidden' ? ['Unhide', 'unhiding'] : ['Remove', 'removing'];
    body = (
      <View>
        {rows.map(({ player, removed: gone }, i) => {
          const name = `${player.firstName} ${player.lastName}`;
          return (
            // The box's top edge already bounds the first row. Remove or Unhide stays quiet on every
            // row; Undo, the one thing to do after it, is ink.
            <PlayerItem
              key={player.id}
              player={player}
              dimmed={gone}
              divider={i > 0}
              action={{
                text: gone ? 'Undo' : verb,
                label: gone ? `Undo ${undone} ${name}` : `${verb} ${name}`,
                strong: gone,
                onPress: () => (gone ? onUndo(player.id) : onRemove(player.id)),
              }}
            />
          );
        })}
      </View>
    );
  }

  // No count until the list is in: "0" beside a spinner reads as "your favorites are gone". None
  // shows no count either: the box already says the list is empty.
  const counted = view === 'empty' || view === 'none-shown' || view === 'rows';
  // A row pending Undo still counts: the number matches the rows shown until leaving Settings.
  const n = rows.length;
  return (
    <Section
      title={title}
      aside={counted && n > 0 ? `${n} ${n === 1 ? 'player' : 'players'}` : undefined}
      // An empty list is one line under its heading, not a card holding it; the card comes with rows.
      flat={view === 'empty'}
      list={view === 'rows'}
    >
      {body}
    </Section>
  );
}

export default function Settings() {
  const t = useTheme();
  const { edge, onScroll } = useBarEdge();
  const insets = useSafeAreaInsets();
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const toggleLeague = usePrefs((s) => s.toggleLeague);
  const toggleCountry = usePrefs((s) => s.toggleCountry);
  const { data, isPending, isError, error, fetchStatus, refetch } = useCountries();
  const [query, setQuery] = useState('');
  const [allCountries, setAllCountries] = useState(false);
  const setMark = usePrefs((s) => s.setMark);
  // The mark each player had before Remove; leaving Settings clears it, so removals become final.
  const [removed, setRemoved] = useState<ReadonlyMap<PublicId, Mark>>(new Map());
  // Each visit lays the countries out afresh (ticked first); within one, a tick moves no row.
  const [visit, setVisit] = useState(0);
  useFocusEffect(
    useCallback(() => {
      setVisit((v) => v + 1);
      return () => setRemoved(new Map());
    }, []),
  );
  const remove = (id: PublicId) => {
    // Read before setMark: React may run the updater after it, and then the old mark is null.
    const prev = markOf(usePrefs.getState(), id);
    setRemoved((m) => new Map(m).set(id, prev));
    setMark(id, null);
  };
  const undo = (id: PublicId) => {
    setMark(id, removed.get(id) ?? null);
    setRemoved((m) => {
      const next = new Map(m);
      next.delete(id);
      return next;
    });
  };
  // Without data (loading, error) this still lists the selected countries, so they can be unticked.
  const rows = countryRows(data?.countries ?? [], countries, query, leagues);
  // In the page's own scroll, not a box of its own: the selected and the first few, then Show all,
  // which turns into Show fewer (production has 20–40 countries). A search looks through every country.
  const searching = query.trim() !== '';
  const preview = countryPreview(rows, COUNTRY_PREVIEW);
  const [pin, setPin] = useState<Pin>();
  const laidOut = pinnedRows(
    pin,
    JSON.stringify([visit, allCountries, query, data !== undefined]),
    allCountries || searching ? rows : preview,
    rows,
  );
  // Stored during render (React's "adjusting state on a change"), so the new layout shows at once.
  if (laidOut.key !== pin?.key) setPin(laidOut);
  const shown = laidOut.rows;
  // Collapsed, an unticked row stays in the short list, so count what is on screen.
  const toggle = !searching && (allCountries ? preview : shown).length < rows.length;

  let status: ReactNode = null;
  if (isPending && fetchStatus === 'paused') {
    // shortcut: only web detects offline (no NetInfo, S09), on Android an offline fetch fails and shows the error; add NetInfo if Android needs the offline state.
    status = <Caption>You’re offline. Countries load when you’re back online.</Caption>;
  } else if (isPending) {
    status = <ActivityIndicator color={t.colors.textMuted} />;
  } else if (isError) {
    status = <ErrorState error={error} onRetry={() => void refetch()} />;
  }

  // The stack's back bar takes the status bar inset and the title (the root layout's header).
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen options={{ headerShadowVisible: edge }} />
      <Head>
        <title>Settings · Our Players</title>
      </Head>
      <ScrollView keyboardShouldPersistTaps="handled" scrollEventThrottle={16} onScroll={onScroll}>
        <View
          style={[
            t.column,
            {
              padding: t.layout.gutter,
              paddingTop: t.space.lg,
              // Android draws edge to edge: the last row scrolls clear of the navigation bar.
              paddingBottom: t.layout.gutter + insets.bottom,
              gap: t.space.xl,
            },
          ]}
        >
          {/* The status sits in the heading's aside and the note under the card, so the last untick
              moves no row: the next tap lands on the same country. */}
          <View style={{ gap: t.space.sm }}>
            <Section
              title="Countries"
              aside={countries.length > 0 ? `${countries.length} selected` : 'None selected'}
            >
              {/* Without the list, search would only filter the selected fallback rows. */}
              <SearchField
                value={query}
                onChangeText={setQuery}
                label="Search countries"
                disabled={isError && !data}
              />
              {status}
              {/* No gap between rows: the Card's gap would add a band under each row's text. Show all (or
                fewer) is the list's last row, under a hairline like the rows above it; its target reaches
                into the box's padding, so the space under the text matches the top. */}
              {shown.length > 0 ? (
                <View style={toggle ? { marginBottom: -t.space.md } : undefined}>
                  {shown.map((row) => (
                    <CountryItem key={row.code} row={row} onPress={() => toggleCountry(row.code)} />
                  ))}
                  {toggle ? (
                    <>
                      <View
                        style={{ height: t.layout.hairline, backgroundColor: t.colors.border }}
                      />
                      <LinkRow
                        label={
                          allCountries
                            ? 'Show fewer countries'
                            : `Show all ${rows.length} countries`
                        }
                        expanded={allCountries}
                        onPress={() => setAllCountries((all) => !all)}
                      />
                    </>
                  ) : null}
                </View>
              ) : null}
              {data && rows.length === 0 && query.trim() ? (
                <Caption>No country matches “{query.trim()}”.</Caption>
              ) : null}
            </Section>
            {countries.length === 0 ? (
              <View style={{ paddingHorizontal: t.space.xs }}>
                <Caption>Today stays empty until you pick one.</Caption>
              </View>
            ) : null}
          </View>

          <Section title="Leagues" list>
            {/* No gap between rows: each draws its own divider. */}
            <View>
              {LEAGUES.map((l, i) => {
                const on = leagues.includes(l);
                const locked = on && leagues.length === 1;
                return (
                  <LeagueRow
                    key={l}
                    league={l}
                    on={on}
                    locked={locked}
                    divider={i > 0}
                    onPress={() => toggleLeague(l)}
                  />
                );
              })}
            </View>
            {/* Its own room under it: the box's padding stays, so the rows never move under the finger. */}
            {leagues.length === 1 ? (
              <View style={{ paddingBottom: t.space.md }}>
                <Caption>At least one league stays on.</Caption>
              </View>
            ) : null}
          </Section>

          <PlayerList
            title="Favorites"
            mark="favorite"
            empty="No favorites yet. Star players in Search."
            noneShown="None of your favorites play in the leagues you have on."
            removed={removed}
            onRemove={remove}
            onUndo={undo}
          />
          <PlayerList
            title="Hidden"
            mark="hidden"
            empty="Nobody hidden. Hidden players never show on Today."
            noneShown="None of your hidden players play in the leagues you have on."
            removed={removed}
            onRemove={remove}
            onUndo={undo}
          />

          {/* The two rows you tap sit on a card under the heading; the app's details are a footer printed
              on the page under it, lg clear of the card. */}
          <View style={{ gap: t.space.sm }}>
            <SectionHeading title="About" />
            <Card list>
              {/* One list with hairlines between. */}
              <View>
                <LinkRow
                  role="link"
                  label="Privacy policy"
                  onPress={() => void Linking.openURL(PRIVACY_URL)}
                />
                {/* Web only: on Android the app is already installed. */}
                {Platform.OS === 'web' ? (
                  <>
                    <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />
                    <LinkRow
                      role="link"
                      label="Add to Home Screen"
                      onPress={() => router.push('/install')}
                    />
                  </>
                ) : null}
              </View>
            </Card>
            {/* The column's gap is sm: this tops it up to lg. */}
            <View style={{ paddingHorizontal: t.space.xs, marginTop: t.space.lg - t.space.sm }}>
              <Caption>Our Players</Caption>
              <Caption>{`Version ${Constants.expoConfig?.version}`}</Caption>
              <Caption>Data from the public NHL and ESPN web APIs.</Caption>
              <Caption>Not affiliated with the NHL or NBA.</Caption>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
