import { roundName, seriesScore } from '@our-players/shared';
import { Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBracket } from '../api/queries';
import { useBarEdge } from '../components/bar-edge';
import { Section } from '../components/card';
import { PageMessage } from '../components/day-message';
import { ErrorPage } from '../components/error-state';
import { goHome } from '../components/home-button';
import { Plate } from '../components/plate';
import { SeriesGames } from '../components/series-games';
import { Skeleton } from '../components/skeleton';
import { errorMessage } from '../lib/errors';
import { findSeries, seriesParams, seriesRows } from '../lib/series';
import { teamName } from '../lib/team-names';
import { useTheme } from '../theme';

// One playoff series: its score on the plate a game's stands on, then its games. All of it comes with the bracket.
export default function SeriesScreen() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const ref = seriesParams(useLocalSearchParams());
  const q = useBracket(ref?.league ?? 'NHL');
  const { edge, onScroll } = useBarEdge();
  const page = ref && q.data ? findSeries(q.data, ref) : null;

  let body: ReactNode;
  let title: string | null = null;
  if (ref && page) {
    const { league, round } = ref;
    const { top, bottom, games } = page;
    const names = [teamName(league, top.abbrev), teamName(league, bottom.abbrev)] as const;
    title = `${names[0]} vs ${names[1]}`;
    const wins = { awayWins: top.wins, homeWins: bottom.wins };
    const plateTeam = ({ id, abbrev, wins: score }: typeof top) => ({ id, abbrev, score });
    body = (
      <ScrollView scrollEventThrottle={16} onScroll={onScroll}>
        <View
          style={[
            t.column,
            // Android draws edge to edge: the last row scrolls clear of the navigation bar.
            {
              padding: t.layout.gutter,
              paddingBottom: t.layout.gutter + insets.bottom,
              gap: t.space.xl,
            },
          ]}
        >
          <View style={{ borderRadius: t.radius.sheet, overflow: 'hidden' }}>
            <Plate
              away={plateTeam(top)}
              home={plateTeam(bottom)}
              status={roundName(league, round)}
              league={league}
              series={seriesScore({ away: top, home: bottom }, wins)}
              label={[
                league,
                roundName(league, round),
                title,
                seriesScore({ away: { abbrev: names[0] }, home: { abbrev: names[1] } }, wins),
              ]
                .filter(Boolean)
                .join(', ')}
            />
          </View>
          <Section title="Games" flat>
            <SeriesGames
              rows={seriesRows(games, top, new Date())}
              teams={[top.abbrev, bottom.abbrev]}
            />
          </Section>
        </View>
      </ScrollView>
    );
  } else if (ref === null || q.data) {
    // Trying again can't make the series exist.
    body = (
      <PageMessage
        bottom={insets.bottom}
        text="No such series."
        actions={[{ label: 'Go to Today', onPress: goHome }]}
      />
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = (
      <ErrorPage
        message={errorMessage(q.error)}
        onRetry={() => void q.refetch()}
        bottom={insets.bottom}
      />
    );
  } else {
    body = <Skeleton shape="game" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          // The plate is the page's heading, so the bar draws none of its own.
          title: title ?? 'Series',
          headerTitle: () => null,
          headerShadowVisible: edge,
        }}
      />
      {/* The web tab's name; Expo Router leaves document.title alone, so Head sets it. */}
      <Head>
        <title>{title === null ? 'Our Players' : `${title} · Our Players`}</title>
      </Head>
      {body}
    </View>
  );
}
