import { router, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { type ScrollViewInstance, View } from 'react-native';
import { useNight } from '../api/use-night';
import { countryLabel } from '../lib/countries';
import { flag } from '../lib/flags';
import { dateParam, dateParamFor, dayLabel } from '../lib/format';
import { useRiver } from '../state/river';
import { useRoom } from '../theme';
import { space } from '../tokens';
import { Button, Icon, Tap, TextLink } from '../ui/button';
import { Calendar } from '../ui/calendar';
import { NightSky, NightWords, OlderNights, openSettings } from '../ui/night';
import { Page, useGutter } from '../ui/page';
import { Empty, Failed, LoadingSky, Notice } from '../ui/states';
import { Txt } from '../ui/text';
import { Tonight } from '../ui/tonight';

// How many nights one scroll may string together; the calendar goes further.
const NIGHTS_MAX = 21;

export default function Nights() {
  const gutter = useGutter();
  const { wide } = useRoom();
  const focused = useIsFocused();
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
  const { data, latest, prefs } = n;
  const { countries, favorites } = prefs;
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = () => {
    setRefreshing(true);
    void n.refresh().finally(() => setRefreshing(false));
  };

  const picking = useRiver((s) => s.picking);
  const pick = useRiver((s) => s.pick);
  const show = useRiver((s) => s.show);
  const scroll = useRef<ScrollViewInstance>(null);
  // How many nights are strung on below the first, and where each begins.
  const [older, setOlder] = useState(1);
  // Each night takes itself out as it goes, so nothing here outlives its river.
  const [places] = useState(() => new Map<string, number>());
  const [seen, setSeen] = useState<string | null>(null);
  const top = n.date;
  // Another first night is another river.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `top` is what starts it over.
  useEffect(() => {
    setOlder(1);
    setSeen(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [top]);
  const named = n.eyebrow ?? (top ? dayLabel(top) : null);
  useEffect(() => {
    if (focused) show(seen ? dayLabel(seen) : named);
  }, [focused, seen, named, show]);

  const go = (d: string) => {
    if (d === top) scroll.current?.scrollTo({ y: 0 });
    else router.setParams({ date: dateParamFor(d, latest) });
  };

  const follows =
    countries.length > 0
      ? countries.map((code) => `${flag(code)} ${countryLabel(code)}`).join('  ')
      : favorites.length > 0
        ? 'Your favorites'
        : 'Nobody followed yet';
  const header = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        columnGap: space.lg,
        paddingHorizontal: gutter,
        paddingTop: wide ? space.xl : space.sm,
      }}
    >
      <Tap
        accessibilityRole="link"
        accessibilityLabel={`Following ${countries.length > 0 ? countries.map(countryLabel).join(', ') : follows}, change countries`}
        onPress={openSettings}
        style={{
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs,
          flexShrink: 1,
        }}
      >
        <Txt v="strong" style={{ flexShrink: 1 }}>
          {follows}
        </Txt>
        <Icon name="chevron-forward" size={16} />
      </Tap>
      {/* The river only runs back in time, so the way forward stands at its head. */}
      {data?.nextGameDate && !n.stale ? (
        <TextLink
          label={latest && data.nextGameDate > latest ? 'Next games' : 'Next night'}
          spoken={`Next night, ${dayLabel(data.nextGameDate)}`}
          onPress={() => data.nextGameDate && go(data.nextGameDate)}
        />
      ) : null}
    </View>
  );

  let body: ReactNode;
  if (!data || (n.stepping && !n.stale)) {
    if (!data && n.date === null && n.meta.data) body = <Empty text="No games yet." heading />;
    else if (!data && (n.day.isError || n.offline || (n.date === null && n.meta.isError)))
      body = <Failed error={n.day.error ?? n.meta.error} onRetry={n.retry} heading />;
    else body = <LoadingSky />;
  } else {
    const nobody = countries.length === 0 && favorites.length === 0;
    const fallback =
      n.message?.text ??
      (n.summary ? n.summary.lead + n.summary.rest : 'None of your players played.');
    body = (
      <View style={{ opacity: n.stale ? 0.4 : 1 }}>
        <NightWords day={data} prefs={prefs} title={n.eyebrow} fallback={fallback} first>
          {latest && data.gameDate !== latest ? (
            <TextLink
              label="Back to the latest night"
              onPress={() => router.setParams({ date: undefined })}
            />
          ) : null}
          {nobody ? (
            <View style={{ flexDirection: 'row', paddingTop: space.sm }}>
              <Button label="Choose countries" onPress={openSettings} />
            </View>
          ) : null}
          {n.banner ? (
            <Notice
              icon={n.offline ? 'cloud-offline-outline' : 'alert-circle-outline'}
              text={n.banner.text}
              action={n.banner.retry ? { label: 'Try again', onPress: n.retry } : undefined}
            />
          ) : null}
          {n.tonight && n.tonight.rows.length > 0 ? <Tonight rows={n.tonight.rows} /> : null}
        </NightWords>
        <NightSky day={data} prefs={prefs} first />
        {data.prevGameDate && !n.stale ? (
          <OlderNights
            key={data.gameDate}
            date={data.prevGameDate}
            left={older - 1}
            prefs={prefs}
            places={places}
          />
        ) : null}
        {older >= NIGHTS_MAX ? (
          <View
            style={{ paddingHorizontal: gutter, paddingTop: space.xl, alignItems: 'flex-start' }}
          >
            <Button label="Choose another night" onPress={() => pick(true)} />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <>
      <Page
        title={null}
        scrollRef={scroll}
        refresh={{ refreshing, onRefresh }}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          const at = contentOffset.y + 160;
          const past = [...places].filter(([, y]) => y <= at).sort((a, b) => b[1] - a[1])[0];
          setSeen(past?.[0] ?? null);
          // The next one down is asked for a screen before it is reached.
          const strung = places.size + 1;
          if (
            contentOffset.y + 2 * layoutMeasurement.height > contentSize.height &&
            older < NIGHTS_MAX &&
            strung > older
          )
            setOlder(older + 1);
        }}
      >
        {header}
        {body}
      </Page>
      {picking && focused && n.date ? (
        <Calendar
          date={seen ?? n.date}
          latest={latest}
          prefs={prefs}
          onPick={(d) => {
            pick(false);
            go(d);
          }}
          onClose={() => pick(false)}
        />
      ) : null}
    </>
  );
}
