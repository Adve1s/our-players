import {
  conferenceSchema,
  type League,
  localDate,
  type PublicId,
  type StandingRow,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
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
import { useBracket, useStandings } from '../api/queries';
import { useBarEdge } from '../components/bar-edge';
import { Bracket } from '../components/bracket';
import { Caption } from '../components/caption';
import { PageMessage } from '../components/day-message';
import { ErrorPage } from '../components/error-state';
import { TeamStripe } from '../components/matchup';
import { Segments } from '../components/segments';
import { Skeleton } from '../components/skeleton';
import { StatTable } from '../components/stat-table';
import { errorMessage } from '../lib/errors';
import { laidOut } from '../lib/laid-out';
import { type StandingsView, standingsView } from '../lib/playoffs';
import {
  CONFERENCE_TITLES,
  isLastSeason,
  LEAD_GAP,
  namesFit,
  playoffNote,
  recordText,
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

const VIEWS: { value: StandingsView; label: string }[] = [
  { value: 'table', label: 'Table' },
  { value: 'bracket', label: 'Bracket' },
];

// "3 ▌Pittsburgh Penguins": the place in the group, muted, then the team over its record; its code where the names have no room.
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
        // A code never breaks: with the largest font on a narrow phone it goes under the place instead.
        flexWrap: named ? 'nowrap' : 'wrap',
      }}
    >
      <Text
        style={{
          width: t.layout.statRank * Math.max(1, fontScale),
          // On web a long name squeezes it otherwise, and the stripes step out of line.
          flexShrink: 0,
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
        <View style={{ flexShrink: 1 }}>
          <Text style={{ color: t.colors.text, ...t.type.bodyStrong }}>
            {named ? teamName(league, abbrev) : abbrev}
          </Text>
          {named ? (
            <Text
              style={{ color: t.colors.textMuted, fontVariant: ['tabular-nums'], ...t.type.meta }}
            >
              {recordText(row)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// A step above its divisions' headings.
function ConferenceHeading({ title, aside }: { title: string; aside?: string }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        columnGap: t.space.sm,
        paddingHorizontal: t.space.xs,
      }}
    >
      <Text accessibilityRole="header" style={{ color: t.colors.text, ...t.type.subtitle }}>
        {title}
      </Text>
      {aside ? <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{aside}</Text> : null}
    </View>
  );
}

export default function Standings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const leagues = usePrefs((s) => s.leagues);
  const params = useLocalSearchParams();
  const { league, team } = standingsParams(params, leagues);
  const q = useStandings(league);
  const bracket = useBracket(league);
  const view = standingsView(params, bracket.data);
  // Offered from the regular season's last weeks through the summer: the API sends no rounds before that. A bracket
  // that was asked for and failed keeps the way back to the table.
  const switchable = bracket.data ? bracket.data.rounds.length > 0 : view === 'bracket';
  // The view and its switch hang on the bracket, so nothing shows before it: the table would flash or jump,
  // and a team's row slip out of view. Only a chosen table doesn't wait. Where the
  // bracket can't load the table opens.
  const undecided =
    params.view !== 'table' && bracket.isPending && bracket.fetchStatus !== 'paused';
  const { edge, onScroll } = useBarEdge();

  // The `team` parameter's row comes into view once per opening: when both it and the list are laid out, whichever
  // is last. Measured against the content, so the switch and the groups above it count.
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

  // Both conferences, one under the other.
  const conferences = conferenceSchema.options
    .map((conference) => ({
      conference,
      groups: q.data ? standingsGroups(league, conference, q.data.teams) : [],
    }))
    .filter((c) => c.groups.length > 0);
  const season = q.data?.season ?? null;
  // Between the regular season's end and the next season the table stands still.
  const over = bracket.data !== undefined && bracket.data.state !== 'projected';
  const shown = view === 'bracket' ? bracket : q;
  let body: ReactNode;
  if (undecided) {
    body = <Skeleton shape="table" />;
  } else if (view === 'bracket' && bracket.data) {
    body = (
      <View style={[t.column, { padding: t.layout.gutter, paddingBottom: 0, gap: t.space.xl }]}>
        <Bracket bracket={bracket.data} />
      </View>
    );
  } else if (view === 'table' && conferences.length > 0) {
    const named = namesFit(league, width, fontScale);
    body = (
      <View style={[t.column, { padding: t.layout.gutter, paddingBottom: 0, gap: t.space.xl }]}>
        {season !== null && isLastSeason(season, localDate(new Date())) ? (
          <View style={{ paddingHorizontal: t.space.xs }}>
            <Caption>
              Last season’s final table. The new one starts with the season’s first games.
            </Caption>
          </View>
        ) : over ? (
          <View style={{ paddingHorizontal: t.space.xs }}>
            <Caption>The final regular-season table. Playoff games don’t count in it.</Caption>
          </View>
        ) : null}
        {conferences.map(({ conference, groups }) => (
          <View key={conference} style={{ gap: t.space.lg }}>
            <ConferenceHeading
              title={CONFERENCE_TITLES[conference]}
              aside={season?.replace('-', '–')}
            />
            {groups.map((g) => (
              <View key={g.title} style={{ paddingHorizontal: t.space.xs }}>
                {/* The division on its columns' own line, over codes on a line of its own ("Metropolitan" has no
                    room there); the NBA's one list has only its conference's heading. */}
                {g.title && !named ? (
                  <Text
                    accessibilityRole="header"
                    {...{ 'aria-level': 3 }}
                    style={{ color: t.colors.text, ...t.type.heading }}
                  >
                    {g.title}
                  </Text>
                ) : null}
                <StatTable
                  title={named ? (g.title ?? undefined) : undefined}
                  heading
                  columns={standingsColumns(league, named)}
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
                      values: standingValues(league, row, named),
                      // The amber bar in words, as the box score's "your player".
                      label: `${standingLabel(league, row)}${marked ? ', the team you came from' : ''}`,
                      onPress: () => router.push(`/team/${row.team.id}`),
                      marked,
                      cut: g.cuts.includes(n),
                    };
                  })}
                />
              </View>
            ))}
          </View>
        ))}
        <View style={{ paddingHorizontal: t.space.xs }}>
          <Caption>{playoffNote(league)}</Caption>
        </View>
      </View>
    );
  } else if (shown.data) {
    body = <PageMessage text="No standings yet." section />;
  } else if (shown.isError || shown.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = (
      <ErrorPage message={errorMessage(shown.error)} onRetry={() => void shown.refetch()} section />
    );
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
          {/* The switch stays in every state, so a league that failed isn't a dead end. */}
          <View style={[t.column, { paddingHorizontal: t.layout.gutter, paddingTop: t.space.sm }]}>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                columnGap: t.space.sm,
                paddingHorizontal: t.space.xs,
                borderBottomWidth: t.layout.hairline,
                borderColor: t.colors.border,
              }}
            >
              <Segments
                tabs
                label="League"
                options={LEAGUES}
                value={league}
                onChange={(to) => router.setParams({ league: to })}
              />
              {switchable ? (
                <Segments
                  label="View"
                  options={VIEWS}
                  value={view}
                  onChange={(to) => router.setParams({ view: to })}
                />
              ) : null}
            </View>
          </View>
          {body}
        </View>
      </ScrollView>
    </View>
  );
}
