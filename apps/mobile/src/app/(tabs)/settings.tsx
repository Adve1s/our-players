import type { League, PublicId } from '@our-players/shared';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { useCountries, usePlayers } from '../../api/queries';
import {
  type CountryRow,
  countryPreview,
  countryRows,
  type Pin,
  pinnedRows,
} from '../../lib/countries';
import { flag } from '../../lib/flags';
import { PRIVACY_URL } from '../../lib/links';
import { listIds, listRows, listView } from '../../lib/players';
import { type Mark, markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { tint, useColors, useRoom } from '../../theme';
import { layout, space } from '../../tokens';
import { Icon, Tap, TextLink } from '../../ui/button';
import { Field } from '../../ui/field';
import { Line, Page, PageTitle, Section, useGutter } from '../../ui/page';
import { PlayerRow, RowAction } from '../../ui/player-row';
import { Shirt } from '../../ui/shirt';
import { spaceKey } from '../../ui/space-key';
import { ErrorLine, Spinner } from '../../ui/states';
import { Txt } from '../../ui/text';

const LEAGUES: League[] = ['NHL', 'NBA'];
// The short country list: besides the selected ones, the first this many others (A–Z).
const COUNTRY_PREVIEW = 6;

function CountryItem({ row, onPress }: { row: CountryRow; onPress: () => void }) {
  const c = useColors();
  const counts = LEAGUES.filter((l) => row.counts[l])
    // A no-break space: a wrapped line never leaves a count without its league.
    .map((l) => `${l}\u00a0${row.counts[l]}`)
    .join(', ');
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={row.selected}
      accessibilityLabel={row.name}
      onPress={onPress}
      onKeyDown={spaceKey(onPress)}
      style={(state) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        minHeight: 56,
        paddingVertical: space.sm,
        paddingHorizontal: space.xs,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
        backgroundColor: tint(c, state),
      })}
    >
      <Icon
        name={row.selected ? 'checkbox' : 'square-outline'}
        size={24}
        color={row.selected ? c.paint : c.muted}
      />
      <Txt v={row.selected ? 'strong' : 'body'} style={{ flex: 1 }}>
        {`${flag(row.code)}  ${row.name}`}
      </Txt>
      {counts ? (
        <Txt v="small" c="muted" num style={{ flexShrink: 1, textAlign: 'right' }}>
          {counts}
        </Txt>
      ) : null}
    </Pressable>
  );
}

// A league is on while its shirt hangs there dyed: a sweater for hockey, a tank for basketball.
function LeagueToggle({
  league,
  on,
  locked,
  onPress,
}: {
  league: League;
  on: boolean;
  locked: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      aria-checked={on}
      aria-disabled={locked}
      disabled={locked}
      accessibilityLabel={league}
      onPress={onPress}
      onKeyDown={spaceKey(onPress, locked)}
      style={(state) => ({
        flex: 1,
        maxWidth: 220,
        alignItems: 'center',
        gap: space.sm,
        padding: space.md,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: on ? c.paint : c.line,
        backgroundColor: on ? c.panel : tint(c, state),
      })}
    >
      <Shirt league={league} abbrev="" ghost={!on} width={84} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
        <Txt v="strong">{league}</Txt>
        <Txt c="muted">{on ? 'on' : 'off'}</Txt>
      </View>
    </Pressable>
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
  const leagues = usePrefs((s) => s.leagues);
  const list = usePrefs((s) => (mark === 'favorite' ? s.favorites : s.hidden));
  const ids = listIds(list, removed, mark);
  const r = usePlayers(ids);
  const rows = listRows(r.data?.players ?? [], ids, leagues, new Set(removed.keys()));
  const view = listView(ids, r, rows);

  let body: ReactNode;
  if (view === 'empty') body = <Txt c="muted">{empty}</Txt>;
  else if (view === 'offline')
    body = <Txt c="muted">You’re offline. Your players load when you’re back online.</Txt>;
  else if (view === 'error') body = <ErrorLine error={r.error} onRetry={() => void r.refetch()} />;
  else if (view === 'loading') body = <Spinner />;
  else if (view === 'none-shown') body = <Txt c="muted">{noneShown}</Txt>;
  else {
    // A hidden player is unhidden, in the player page's word for it.
    const [verb, undone] = mark === 'hidden' ? ['Unhide', 'unhiding'] : ['Remove', 'removing'];
    body = (
      <View>
        {rows.map(({ player, removed: gone }) => {
          const name = `${player.firstName} ${player.lastName}`;
          return (
            <PlayerRow
              key={player.id}
              player={player}
              dimmed={gone}
              end={
                <RowAction
                  text={gone ? 'Undo' : verb}
                  label={gone ? `Undo ${undone} ${name}` : `${verb} ${name}`}
                  onPress={() => (gone ? onUndo(player.id) : onRemove(player.id))}
                />
              }
            />
          );
        })}
      </View>
    );
  }
  // No count until the list is in: "0" beside a spinner reads as "your favorites are gone".
  const n = view === 'rows' ? rows.length : 0;
  return (
    <Section title={title} aside={n > 0 ? `${n} ${n === 1 ? 'player' : 'players'}` : null}>
      {body}
    </Section>
  );
}

export default function Settings() {
  const gutter = useGutter();
  const { wide } = useRoom();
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
  // shortcut: only web detects offline (no NetInfo, S09), on Android an offline fetch fails and shows the error; add NetInfo if Android needs the offline state.
  if (isPending && fetchStatus === 'paused')
    status = <Txt c="muted">You’re offline. Countries load when you’re back online.</Txt>;
  else if (isPending) status = <Spinner />;
  else if (isError) status = <ErrorLine error={error} onRetry={() => void refetch()} />;

  const who = (
    <>
      {/* The count sits in the heading's aside and the note under the list, so the last untick moves no row. */}
      <Section
        title="Countries"
        aside={countries.length > 0 ? `${countries.length} selected` : 'None selected'}
      >
        <Field
          value={query}
          onChangeText={setQuery}
          label="Search countries"
          // Without the list, search would only filter the selected fallback rows.
          disabled={isError && !data}
        />
        {status}
        <View>
          {shown.map((row) => (
            <CountryItem key={row.code} row={row} onPress={() => toggleCountry(row.code)} />
          ))}
        </View>
        {toggle ? (
          <Tap
            aria-expanded={allCountries}
            onPress={() => setAllCountries((all) => !all)}
            style={{ minHeight: layout.target, justifyContent: 'center', alignSelf: 'flex-start' }}
          >
            <Txt v="strong" c="paint">
              {allCountries ? 'Show fewer countries' : `Show all ${rows.length} countries`}
            </Txt>
          </Tap>
        ) : null}
        {data && rows.length === 0 && searching ? (
          <Txt c="muted">No country matches “{query.trim()}”.</Txt>
        ) : null}
        {countries.length === 0 ? (
          <Txt c="muted">The rail stays empty until you pick one.</Txt>
        ) : null}
      </Section>
    </>
  );
  const rest = (
    <>
      <Section title="Leagues">
        <View style={{ flexDirection: 'row', gap: space.md }}>
          {LEAGUES.map((l) => {
            const on = leagues.includes(l);
            return (
              <LeagueToggle
                key={l}
                league={l}
                on={on}
                locked={on && leagues.length === 1}
                onPress={() => toggleLeague(l)}
              />
            );
          })}
        </View>
        {leagues.length === 1 ? <Txt c="muted">At least one league stays on.</Txt> : null}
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
        empty="Nobody hidden. Hidden players never show on your nights."
        noneShown="None of your hidden players play in the leagues you have on."
        removed={removed}
        onRemove={remove}
        onUndo={undo}
      />
      <Section title="About">
        <View>
          <TextLink label="Privacy policy" onPress={() => void Linking.openURL(PRIVACY_URL)} />
          {/* Web only: on Android the app is already installed. */}
          {Platform.OS === 'web' ? (
            <TextLink label="Add to Home Screen" onPress={() => router.push('/install')} />
          ) : null}
        </View>
        <Line />
        <Txt v="small" c="muted">
          {`Our Players, version ${Constants.expoConfig?.version}\nData from the public NHL and ESPN web APIs.\nNot affiliated with the NHL or NBA.`}
        </Txt>
      </Section>
    </>
  );

  return (
    <Page title="Settings">
      <PageTitle>Settings</PageTitle>
      <View
        style={{
          paddingHorizontal: gutter,
          flexDirection: wide ? 'row' : 'column',
          gap: wide ? 56 : 40,
        }}
      >
        <View style={wide ? { flex: 1 } : undefined}>{who}</View>
        <View style={[{ gap: 40 }, wide ? { flex: 1 } : null]}>{rest}</View>
      </View>
    </Page>
  );
}
