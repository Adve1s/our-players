import type { CountryCode, DayResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { type ReactNode, useEffect, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useDay, useLastGames, useOnline } from '../api/queries';
import { useNightSeasons } from '../api/use-night';
import { flag } from '../lib/flags';
import { dayTitle } from '../lib/format';
import { headline } from '../lib/headline';
import { laidOut } from '../lib/laid-out';
import { hung, satOut } from '../lib/rail';
import { LAST_GAMES_MAX } from '../lib/search-line';
import { cardPreviews } from '../lib/season-preview';
import { localHour, toneAt } from '../lib/sky';
import type { StoredPrefs } from '../state/prefs';
import { useRiver } from '../state/river';
import { useColors, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Icon, Tap } from './button';
import { FaintGame, Hours, lightOf } from './lights';
import { useGutter } from './page';
import { Panorama, panorama, Strip } from './panorama';
import { Band, Horizon } from './sky';
import { ErrorLine, LoadingSky } from './states';
import { Heading, Txt } from './text';

// The games nobody of yours was in, as they look before they are lit: one far star each.
function Specks({ n }: { n: number }) {
  const c = useColors();
  return (
    <Svg aria-hidden width={Math.min(n, 12) * 11 + 4} height={30}>
      {Array.from({ length: Math.min(n, 12) }, (_, i) => (
        <Circle
          // biome-ignore lint/suspicious/noArrayIndexKey: they are only counted.
          key={i}
          cx={6 + i * 11}
          cy={5 + ((i * 17 + 9) % 21)}
          r={1.4 + ((i * 7) % 3) * 0.45}
          fill={c.star}
          opacity={0.75}
        />
      ))}
    </Svg>
  );
}

// The dark part of one night: its stars, and the other games when they are lit.
export function NightSky({
  day,
  prefs,
  first = false,
}: {
  day: DayResponse;
  prefs: StoredPrefs;
  first?: boolean;
}) {
  const { width, wide, fontScale } = useRoom();
  const gutter = useGutter();
  const online = useOnline();
  const lit = useRiver((s) => s.lit);
  const light = useRiver((s) => s.light);
  const { favorites, countries } = prefs;
  const people = useMemo(() => [...hung(day, favorites), ...satOut(day)], [day, favorites]);
  const others = day.games.filter((g) => g.rows.length === 0);

  // His own season says how bright the night was for him; a tap then opens his page from cache.
  const ids = [...new Set(people.filter((h) => h.row.type === 'line').map((h) => h.row.player.id))];
  const asked = ids.length > LAST_GAMES_MAX ? [] : ids;
  const pages = useLastGames(asked, online);
  const forms = useNightSeasons(day.games);
  const lights = people.map((h) => {
    const { id } = h.row.player;
    return lightOf(
      h,
      pages[asked.indexOf(id)]?.data?.seasonStats,
      cardPreviews(h.game, [forms[id] ?? null])[0] ?? null,
      favorites.includes(id),
    );
  });
  // Whose player he is matters once more than one country is followed.
  const countryOf = (_id: string, code: CountryCode | null) =>
    countries.length > 1 && code ? `${flag(code)} ${code}` : null;

  if (day.games.length === 0) return null;
  // Nobody of yours: then the night is the other games'.
  const show = lit || people.length === 0;
  const view = wide && lights.length > 0 ? panorama(lights, width, fontScale) : null;
  const room = width - 2 * gutter;
  const tones = day.games.map((g) => toneAt(localHour(g.startTimeUtc)));
  // Where the games are on by daylight there is no dawn to cross.
  const tone = tones.every((t) => t === 'day') ? 'day' : 'night';
  const n = Math.max(1, Math.floor(room / 150));
  const sky = (
    <>
      {view ? <Panorama view={view} others={show ? [] : others} countryOf={countryOf} /> : null}
      <View style={{ paddingHorizontal: gutter, paddingBottom: space.sm, gap: space.lg }}>
        {!view && (lights.length > 0 || show) ? (
          <Hours lights={lights} others={show ? others : []} room={room} countryOf={countryOf} />
        ) : null}
        {view && show && others.length > 0 ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingTop: space.md }}>
            {[...others]
              .sort((a, b) => a.startTimeUtc.localeCompare(b.startTimeUtc))
              .map((g) => (
                <FaintGame key={g.id} game={g} width={Math.floor(room / n)} />
              ))}
          </View>
        ) : null}
        {people.length > 0 && others.length > 0 ? (
          <Tap
            aria-expanded={lit}
            onPress={() => light(!lit)}
            style={{
              minHeight: layout.target,
              flexDirection: 'row',
              alignItems: 'center',
              alignSelf: 'flex-start',
              gap: space.sm,
              paddingRight: space.md,
            }}
          >
            <Icon name={lit ? 'eye-off-outline' : 'eye-outline'} size={20} />
            <Txt v="strong">
              {lit
                ? 'Hide the other games'
                : `Show ${others.length === 1 ? 'the other game' : `${others.length} other games`}`}
            </Txt>
            {lit || view || width < 360 ? null : <Specks n={others.length} />}
          </Tap>
        ) : null}
      </View>
    </>
  );
  return (
    <>
      {tone === 'night' && !view ? <Horizon height={first ? 150 : 110} /> : null}
      <Band tone={tone}>{view ? <Strip>{sky}</Strip> : sky}</Band>
      {tone === 'night' && !view ? <Horizon dusk height={wide ? 90 : 110} /> : null}
    </>
  );
}

// The words over a night: its date, and what happened in a sentence.
export function NightWords({
  day,
  prefs,
  title,
  fallback,
  first = false,
  children,
}: {
  day: DayResponse;
  prefs: StoredPrefs;
  // "Last night", for the ones that have such a name.
  title?: string | null;
  // When there is nobody to speak of.
  fallback: string;
  first?: boolean;
  children?: ReactNode;
}) {
  const gutter = useGutter();
  const { wide } = useRoom();
  const text = headline(hung(day, prefs.favorites), satOut(day)) ?? fallback;
  const Date_ = (
    <Txt v="strong" c="muted">
      {[title, dayTitle(day.gameDate)].filter(Boolean).join(', ')}
    </Txt>
  );
  return (
    <View
      style={{
        paddingHorizontal: gutter,
        paddingTop: first ? space.md : space.xl,
        paddingBottom: space.lg,
        gap: space.sm,
      }}
    >
      {Date_}
      <Heading
        level={first ? 1 : 2}
        v={first ? 'title' : 'heading'}
        style={[
          { maxWidth: first && wide ? 1080 : 860 },
          first && wide ? { fontSize: 46, lineHeight: 54 } : null,
        ]}
      >
        {text}
      </Heading>
      {children}
    </View>
  );
}

// Every night before the first, one under the other for as long as the reader goes on down.
export function OlderNights({
  date,
  left,
  prefs,
  places,
}: {
  date: string;
  left: number;
  prefs: StoredPrefs;
  // Where each night begins, for the page to know which one it shows.
  places: Map<string, number>;
}) {
  const day = useDay(date, prefs);
  const { data } = day;
  const gutter = useGutter();
  useEffect(() => () => void places.delete(date), [places, date]);
  if (!data || day.isPlaceholderData)
    return (
      <View style={{ paddingHorizontal: gutter, paddingTop: space.xl }}>
        {day.isError || day.fetchStatus === 'paused' ? (
          <ErrorLine error={day.error} onRetry={() => void day.refetch()} />
        ) : (
          <LoadingSky />
        )}
      </View>
    );
  return (
    <>
      {/* Its own key: react-native-web measures only a view born with onLayout, not the loading one taken over. */}
      <View key="night" onLayout={laidOut((l) => places.set(date, l.y))}>
        <NightWords
          day={data}
          prefs={prefs}
          fallback={data.games.length > 0 ? 'None of your players played.' : 'No games this night.'}
        />
        <NightSky day={data} prefs={prefs} />
      </View>
      {left > 0 && data.prevGameDate ? (
        <OlderNights date={data.prevGameDate} left={left - 1} prefs={prefs} places={places} />
      ) : null}
    </>
  );
}

export const openSettings = () => router.push('/settings');
