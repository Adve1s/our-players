import {
  type Conference,
  type League,
  localDate,
  type PublicId,
  type StandingRow,
} from '@our-players/shared';
import { type Href, router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useRef } from 'react';
import {
  type LayoutChangeEvent,
  ScrollView,
  type ScrollViewInstance,
  Text,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStandings } from '../api/queries';
import { useBarEdge } from '../components/bar-edge';
import { Caption } from '../components/caption';
import { Section } from '../components/card';
import { PageMessage } from '../components/day-message';
import { ErrorPage } from '../components/error-state';
import { TeamStripe } from '../components/matchup';
import { Segments } from '../components/segments';
import { Skeleton } from '../components/skeleton';
import { StatTable } from '../components/stat-table';
import { errorMessage } from '../lib/errors';
import { laidOut } from '../lib/laid-out';
import {
  isLastSeason,
  LEAD_GAP,
  LEAD_OVERLAP,
  nicknamesFit,
  playoffNote,
  revealOffset,
  standingLabel,
  standingsColumns,
  standingsGroups,
  standingsParams,
  standingValues,
} from '../lib/standings';
import { teamName } from '../lib/team-names';
import { usePrefs } from '../state/prefs-store';
import { useTheme } from '../theme';

const LEAGUES: { value: League; label: string }[] = [
  { value: 'NHL', label: 'NHL' },
  { value: 'NBA', label: 'NBA' },
];
const CONFERENCES: { value: Conference; label: string }[] = [
  { value: 'EAST', label: 'East' },
  { value: 'WEST', label: 'West' },
];

// "3 ▌Penguins": the place in the group, muted, then the team; its code where the nicknames have no room.
function TeamLead({
  league,
  row,
  place,
  named,
}: {
  league: League;
  row: StandingRow;
  place: number;
  named: boolean;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const { abbrev } = row.team;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: LEAD_GAP,
        marginRight: named ? -LEAD_OVERLAP : 0,
        // A code never breaks: with the largest font on a narrow phone it goes under the place instead.
        flexWrap: named ? 'nowrap' : 'wrap',
      }}
    >
      <Text
        style={{
          width: t.layout.statRank * Math.max(1, fontScale),
          textAlign: 'right',
          fontVariant: ['tabular-nums'],
          color: t.colors.textMuted,
          ...t.type.meta,
        }}
      >
        {place}
      </Text>
      <View style={{ flexShrink: 1, flexDirection: 'row', gap: t.space.xs }}>
        <TeamStripe league={league} abbrev={abbrev} />
        <Text style={{ flexShrink: 1, color: t.colors.text, ...t.type.body }}>
          {named ? teamName(league, abbrev) : abbrev}
        </Text>
      </View>
    </View>
  );
}

export default function Standings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const leagues = usePrefs((s) => s.leagues);
  const { league, conference, team } = standingsParams(useLocalSearchParams(), leagues);
  const q = useStandings(league);
  const { edge, onScroll } = useBarEdge();

  // The `team` parameter's row comes into view once per opening: when both it and the list are laid out, whichever
  // is last. Measured against the content, so the switches and the groups above it count.
  const list = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewInstance>(null);
  const lead = useRef<ViewInstance>(null);
  const scrolled = useRef(0);
  const visible = useRef(0);
  const revealed = useRef<PublicId | null>(null);
  const reveal = () => {
    if (!content.current || visible.current === 0 || revealed.current === team) return;
    lead.current?.measureLayout(content.current, (_x, y, _width, height) => {
      if (revealed.current === team) return;
      revealed.current = team;
      const to = revealOffset({ y, height }, { y: scrolled.current, height: visible.current });
      if (to !== null) list.current?.scrollTo({ y: to, animated: false });
    });
  };

  const groups = q.data ? standingsGroups(league, conference, q.data.teams) : [];
  const season = q.data?.season ?? null;
  let body: ReactNode;
  if (groups.length > 0) {
    const named = nicknamesFit(league, width, fontScale);
    body = (
      <View style={[t.column, { padding: t.layout.gutter, paddingBottom: 0, gap: t.space.xl }]}>
        {season !== null && isLastSeason(season, localDate(new Date())) ? (
          <View style={{ paddingHorizontal: t.space.xs }}>
            <Caption>
              Last season’s final table. The new one starts with the season’s first games.
            </Caption>
          </View>
        ) : null}
        {groups.map((g, i) => (
          <Section
            key={g.title}
            flat
            // The NBA's one list has no division to name it.
            title={g.title ?? CONFERENCES.find((c) => c.value === conference)?.label ?? ''}
            aside={i === 0 ? season?.replace('-', '–') : undefined}
          >
            <StatTable
              columns={standingsColumns(league)}
              rows={g.rows.map((row, n) => {
                const marked = row.team.id === team;
                return {
                  key: row.team.id,
                  // Every row in the same wrapper; only the marked one is measured.
                  lead: (
                    <View
                      ref={marked ? lead : undefined}
                      onLayout={marked ? laidOut(reveal) : undefined}
                    >
                      <TeamLead league={league} row={row} place={n + 1} named={named} />
                    </View>
                  ),
                  values: standingValues(league, row),
                  // The amber bar in words, as the box score's "your player".
                  label: `${standingLabel(league, row)}${marked ? ', the team you came from' : ''}`,
                  onPress: () => router.push(`/team/${row.team.id}` as Href),
                  marked,
                  cut: g.cuts.includes(n),
                };
              })}
            />
            {i === groups.length - 1 ? <Caption>{playoffNote(league)}</Caption> : null}
          </Section>
        ))}
      </View>
    );
  } else if (q.data) {
    body = <PageMessage text="No standings yet." section />;
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorPage message={errorMessage(q.error)} onRetry={() => void q.refetch()} section />;
  } else {
    body = <Skeleton shape="table" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen options={{ headerShadowVisible: edge }} />
      <Head>
        <title>Standings · Our Players</title>
      </Head>
      <ScrollView
        ref={list}
        scrollEventThrottle={16}
        onScroll={(e) => {
          onScroll(e);
          scrolled.current = e.nativeEvent.contentOffset.y;
        }}
        onLayout={(e: LayoutChangeEvent) => {
          // Behind the navigation bar isn't in view.
          visible.current = Math.max(0, e.nativeEvent.layout.height - insets.bottom);
          reveal();
        }}
      >
        {/* Android draws edge to edge: the last row scrolls clear of the navigation bar. */}
        <View ref={content} style={{ paddingBottom: t.layout.gutter + insets.bottom }}>
          {/* The switches stay in every state, so a league that failed isn't a dead end. */}
          <View style={[t.column, { padding: t.layout.gutter, gap: t.space.sm }]}>
            <Segments
              label="League"
              options={LEAGUES}
              value={league}
              onChange={(to) => router.setParams({ league: to })}
            />
            <Segments
              label="Conference"
              options={CONFERENCES}
              value={conference}
              onChange={(to) => router.setParams({ conference: to })}
            />
          </View>
          {body}
        </View>
      </ScrollView>
    </View>
  );
}
