import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, View } from 'react-native';
import { useNight, useNightSeasons, useNumbers } from '../../api/use-night';
import { countryLabel } from '../../lib/countries';
import { flag } from '../../lib/flags';
import { dateParam, dateParamFor, dayTitle, stripStep } from '../../lib/format';
import { type Hung, hung, restOfSquad, satOut } from '../../lib/rail';
import { cardPreviews } from '../../lib/season-preview';
import { useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Icon, IconButton, Tap, TextLink } from '../../ui/button';
import { Calendar } from '../../ui/calendar';
import { useDaySwipe } from '../../ui/day-swipe';
import { OtherGames, Tonight } from '../../ui/games';
import { Bench, HungRails, HungRows } from '../../ui/hung';
import { Page, Section, useGutter } from '../../ui/page';
import { EmptyRail, ErrorRail, LoadingRail, Notice } from '../../ui/states';
import { Heading, Txt } from '../../ui/text';

// More than this many of your players, and the rest go in a list under the rails.
const ON_RAILS = { phone: 6, wide: 10 };
// A whole nation of regulars isn't a bench.
const BENCH_MAX = 10;
// Between tonight and the other games, side by side on a desktop.
const SPLIT = 56;

export default function Nights() {
  const { width, wide } = useRoom();
  const gutter = useGutter();
  const { date: rawDate, id: stray } = useLocalSearchParams<{
    date?: string | string[];
    id?: string | string[];
  }>();
  // Under a deep-linked page this one inherits its id; drop it, so Back lands on a clean "/".
  const navigation = useNavigation<{ setParams: (p: { id?: string }) => void }>();
  useEffect(() => {
    if (stray !== undefined) navigation.setParams({ id: undefined });
  }, [stray, navigation]);
  const n = useNight(dateParam(rawDate));
  const [picking, setPicking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { data, latest, prefs } = n;
  const { favorites, countries } = prefs;

  const on = useMemo(() => (data ? hung(data, favorites) : []), [data, favorites]);
  const out = data ? satOut(data) : [];
  const rest = data && !n.stale ? restOfSquad(data, n.nights) : [];
  const bench = rest.length > BENCH_MAX ? [] : rest;
  const numberOf = useNumbers([...on, ...out, ...bench].map((h) => h.row.player));
  const seasons = useNightSeasons(data?.games ?? []);

  const go = (d: string) => {
    if (d === n.date) n.retry();
    else router.setParams({ date: dateParamFor(d, latest) });
  };
  const step = (key: 'increment' | 'decrement') => {
    const to = n.date === null || n.stepping ? null : stripStep(n.date, key);
    if (to) go(to);
  };
  const swipe = useDaySwipe(step);
  const onRefresh = () => {
    setRefreshing(true);
    void n.refresh().finally(() => setRefreshing(false));
  };

  const shownDate = n.stepping ? n.date : (data?.gameDate ?? n.date);
  const weekday = shownDate ? (dayTitle(shownDate).split(',')[0] ?? '') : '';
  const title = shownDate === null ? 'Last night' : ((n.stepping ? null : n.eyebrow) ?? weekday);
  const follows =
    countries.length > 0
      ? countries.map((code) => `${flag(code)} ${countryLabel(code)}`).join('  ')
      : favorites.length > 0
        ? 'Your favorites'
        : 'Nobody followed yet';

  const header = (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.md }}>
      <Tap
        accessibilityRole="link"
        accessibilityLabel={`Following ${countries.length > 0 ? countries.map(countryLabel).join(', ') : follows}, change countries`}
        onPress={() => router.navigate('/settings')}
        style={{
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          alignSelf: 'flex-start',
          gap: space.xs,
          paddingRight: space.sm,
        }}
      >
        <Txt v="strong" c="muted" style={{ flexShrink: 1 }}>
          {follows}
        </Txt>
        <Icon name="chevron-forward" size={16} />
      </Tap>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
        }}
      >
        <Heading level={1} v="title" style={{ flexShrink: 1 }}>
          {title}
        </Heading>
        {n.date ? (
          <View style={{ flexDirection: 'row', marginRight: -space.sm }}>
            <IconButton
              icon="chevron-back"
              label="Night before"
              onPress={() => step('decrement')}
            />
            <IconButton
              icon="chevron-forward"
              label="Night after"
              onPress={() => step('increment')}
            />
          </View>
        ) : null}
      </View>
      {shownDate ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: space.lg,
          }}
        >
          <Tap
            accessibilityLabel={`${dayTitle(shownDate)}, choose another night`}
            onPress={() => setPicking(true)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              minHeight: 48,
              paddingRight: space.sm,
            }}
          >
            <Icon name="calendar-outline" size={19} />
            <Txt v="strong">{dayTitle(shownDate)}</Txt>
          </Tap>
          {latest !== null && shownDate !== latest ? (
            <TextLink label="Latest night" onPress={() => router.setParams({ date: undefined })} />
          ) : null}
        </View>
      ) : null}
      {n.banner ? (
        <Notice
          icon={n.offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
          text={n.banner.text}
          action={n.banner.retry ? { label: 'Try again', onPress: n.retry } : undefined}
        />
      ) : null}
    </View>
  );

  let body: ReactNode;
  if (!data) {
    if (n.date === null && n.meta.data) body = <EmptyRail text="No games yet." />;
    else if (n.day.isError || n.offline || (n.date === null && n.meta.isError))
      body = <ErrorRail error={n.day.error ?? n.meta.error} onRetry={n.retry} />;
    else body = <LoadingRail />;
  } else if (n.stepping && !n.stale) {
    body = <LoadingRail />;
  } else {
    const others = data.games.filter((g) => g.rows.length === 0);
    const actions = {
      prev: () => data.prevGameDate && go(data.prevGameDate),
      next: () => data.nextGameDate && go(data.nextGameDate),
      settings: () => router.navigate('/settings'),
    };
    const labels = {
      prev: 'Game night before',
      next: 'Next game night',
      settings: 'Choose countries',
    };
    const beside = wide && others.length > 0 && (n.tonight?.rows.length ?? 0) > 0;
    const cap = wide ? ON_RAILS.wide : ON_RAILS.phone;
    const rails = on.slice(0, cap);
    const more = on.slice(cap);
    const previews = Object.fromEntries(
      on.map((h) => [
        h.row.player.id,
        cardPreviews(h.game, [seasons[h.row.player.id] ?? null])[0] ?? null,
      ]),
    );
    // Whose player he is matters once more than one country is followed.
    const countryOf = ({ row }: Hung) =>
      countries.length > 1 && row.player.nationality
        ? `${flag(row.player.nationality)} ${row.player.nationality}`
        : null;
    const message =
      n.message ??
      (rails.length === 0 && n.summary
        ? { text: n.summary.lead + n.summary.rest, actions: [] }
        : null);
    body = (
      <View style={{ opacity: n.stale ? 0.4 : 1, gap: space.xxl }}>
        {message && rails.length === 0 ? (
          <EmptyRail text={message.text}>
            {message.actions.length > 0
              ? message.actions.map((a, i) => (
                  <Button key={a} label={labels[a]} onPress={actions[a]} quiet={i > 0} />
                ))
              : null}
          </EmptyRail>
        ) : (
          <HungRails
            list={rails}
            numberOf={numberOf}
            favorites={favorites}
            seasons={previews}
            near={n.near}
            countryOf={countryOf}
          />
        )}
        {more.length > 0 ? (
          <View style={{ paddingHorizontal: gutter }}>
            <Section title="Also played" aside={`${more.length} players`}>
              <HungRows list={more} numberOf={numberOf} favorites={favorites} />
            </Section>
          </View>
        ) : null}
        {out.length + bench.length > 0 ? (
          <View style={{ gap: space.md }}>
            <View style={{ paddingHorizontal: gutter }}>
              <Heading>On the bench</Heading>
            </View>
            <Bench out={out} rest={bench} numberOf={numberOf} today={n.today} />
          </View>
        ) : null}
        <View
          style={{
            paddingHorizontal: gutter,
            flexDirection: beside ? 'row' : 'column',
            gap: beside ? SPLIT : space.xxl,
          }}
        >
          {n.tonight && n.tonight.rows.length > 0 ? (
            <View style={beside ? { flex: 1 } : undefined}>
              <Tonight {...n.tonight} />
            </View>
          ) : null}
          {others.length > 0 ? (
            <View style={beside ? { flex: 1 } : undefined}>
              <OtherGames
                games={others}
                now={n.near}
                room={beside ? (width - 2 * gutter - SPLIT) / 2 : width - 2 * gutter}
              />
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <Page title={null} refresh={{ refreshing, onRefresh }}>
      <Animated.View {...swipe.handlers} style={[{ flexGrow: 1 }, swipe.style]}>
        {header}
        {body}
      </Animated.View>
      {picking && n.date && latest ? (
        <Calendar
          date={n.date}
          latest={latest}
          prefs={prefs}
          onPick={(d) => {
            setPicking(false);
            go(d);
          }}
          onClose={() => setPicking(false)}
        />
      ) : null}
    </Page>
  );
}
