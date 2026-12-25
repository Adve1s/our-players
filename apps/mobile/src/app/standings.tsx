import {
  conferenceSchema,
  type League,
  localDate,
  type PublicId,
  type StandingRow,
} from '@our-players/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useRef } from 'react';
import { type ScrollViewInstance, View, type ViewInstance } from 'react-native';
import { useBracket, useStandings } from '../api/queries';
import { kitOf } from '../lib/kits';
import { type StandingsView, standingsView } from '../lib/playoffs';
import {
  CONFERENCE_TITLES,
  isLastSeason,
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
import { useRoom } from '../theme';
import { space } from '../tokens';
import { Bracket } from '../ui/bracket';
import { Page, PageTitle, Section, useGutter } from '../ui/page';
import { Planet } from '../ui/planet';
import { Segments } from '../ui/segments';
import { Empty, Failed, LoadingSky } from '../ui/states';
import { Table } from '../ui/table';
import { Txt } from '../ui/text';

const LEAGUES: League[] = ['NHL', 'NBA'];
const VIEWS: { value: StandingsView; label: string }[] = [
  { value: 'table', label: 'Table' },
  { value: 'bracket', label: 'Bracket' },
];

function Lead({ league, row, place }: { league: League; row: StandingRow; place: number }) {
  const { width, fontScale, tight } = useRoom();
  const { abbrev } = row.team;
  const scale = Math.max(1, fontScale);
  // The full name where it has the room, the nickname on a phone, the code on a small one or with large text.
  const full = width / scale >= 620;
  const name = full
    ? teamName(league, abbrev)
    : width / scale >= 390
      ? kitOf(league, abbrev).nick
      : abbrev;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: full ? 6 : 5 }}>
      <Txt v="small" c="muted" num style={{ width: 18 * scale, textAlign: 'right' }}>
        {place}
      </Txt>
      {tight ? null : <Planet league={league} abbrev={abbrev} size={full ? 20 : 16} />}
      <Txt
        style={{ flex: 1 }}
        numberOfLines={1}
        // "Blue Jackets" needs the smaller size to fit beside its figures.
        v={!full && name.length > 11 ? 'smallStrong' : 'strong'}
      >
        {name}
      </Txt>
    </View>
  );
}

export default function Tables() {
  const gutter = useGutter();
  const { wide, width } = useRoom();
  const leagues = usePrefs((s) => s.leagues);
  const params = useLocalSearchParams();
  const { league, team } = standingsParams(params, leagues);
  const q = useStandings(league);
  const bracket = useBracket(league);
  const view = standingsView(params, bracket.data);
  // Offered from the regular season's last weeks through the summer: the API sends no rounds before that. A bracket
  // that was asked for and failed keeps the way back to the table.
  const switchable = bracket.data ? bracket.data.rounds.length > 0 : view === 'bracket';
  // Nothing shows before the bracket says which view opens, or the table would flash and jump.
  const undecided =
    params.view !== 'table' && bracket.isPending && bracket.fetchStatus !== 'paused';

  // The `team` parameter's row comes into view once per opening.
  const list = useRef<ScrollViewInstance>(null);
  const content = useRef<ViewInstance>(null);
  const scrolled = useRef(0);
  const height = useRef(0);
  const revealed = useRef<PublicId | null>(null);
  const row = useRef<ViewInstance | null>(null);
  const reveal = () => {
    if (!content.current || height.current === 0 || revealed.current === team) return;
    row.current?.measureLayout(content.current, (_x, y, _w, h) => {
      if (revealed.current === team) return;
      revealed.current = team;
      const to = revealOffset({ y, height: h }, { y: scrolled.current, height: height.current });
      if (to !== null) list.current?.scrollTo({ y: to, animated: false });
    });
  };

  const conferences = conferenceSchema.options
    .map((conference) => ({
      conference,
      groups: q.data ? standingsGroups(league, conference, q.data.teams) : [],
    }))
    .filter((group) => group.groups.length > 0);
  const season = q.data?.season ?? null;
  const over = bracket.data !== undefined && bracket.data.state !== 'projected';
  const shown = view === 'bracket' ? bracket : q;
  const beside = wide && width >= 1000;

  let body: ReactNode;
  if (undecided) body = <LoadingSky />;
  else if (view === 'bracket' && bracket.data)
    body = (
      <View style={{ paddingHorizontal: gutter }}>
        <Bracket bracket={bracket.data} />
      </View>
    );
  else if (view === 'table' && conferences.length > 0) {
    const note =
      season !== null && isLastSeason(season, localDate(new Date()))
        ? 'Last season’s final table. The new one starts with the season’s first games.'
        : over
          ? 'The final regular-season table. Playoff games don’t count in it.'
          : null;
    body = (
      <View style={{ paddingHorizontal: gutter, gap: space.xl }}>
        <Txt c="muted" style={{ maxWidth: 620 }}>
          {[note, playoffNote(league)].filter(Boolean).join(' ')}
        </Txt>
        <View style={{ flexDirection: beside ? 'row' : 'column', gap: beside ? 48 : space.xxl }}>
          {conferences.map(({ conference, groups }) => (
            <View key={conference} style={beside ? { flex: 1, minWidth: 0 } : undefined}>
              <Section
                title={CONFERENCE_TITLES[conference]}
                aside={season?.replace('-', '–') ?? null}
              >
                <View style={{ gap: space.lg }}>
                  {groups.map((g) => (
                    <Table
                      key={g.title}
                      {...(g.title ? { title: g.title } : {})}
                      columns={standingsColumns(league)}
                      leadMin={104}
                      rows={g.rows.map((r, n) => {
                        // The playoffs are the sky; the play-in the band at the horizon; the rest lie under it.
                        const under = g.cuts.filter((cut) => n + 1 > cut).length;
                        const marked = r.team.id === team;
                        return {
                          key: r.team.id,
                          lead: <Lead league={league} row={r} place={n + 1} />,
                          values: standingValues(league, r),
                          label: `${standingLabel(league, r)}${marked ? ', the team you came from' : ''}`,
                          onPress: () => router.push(`/team/${r.team.id}`),
                          marked,
                          zone:
                            under === 0
                              ? 'day'
                              : under === 1 && g.cuts.length > 1
                                ? 'dusk'
                                : 'ground',
                          ref: marked
                            ? (v: ViewInstance | null) => {
                                row.current = v;
                                requestAnimationFrame(reveal);
                              }
                            : undefined,
                        };
                      })}
                    />
                  ))}
                </View>
              </Section>
            </View>
          ))}
        </View>
      </View>
    );
  } else if (shown.data) body = <Empty text="No standings yet." />;
  else if (shown.isError || shown.fetchStatus === 'paused')
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <Failed error={shown.error} onRetry={() => void shown.refetch()} />;
  else body = <LoadingSky />;

  return (
    <Page
      title="Tables"
      tone={view === 'bracket' && !undecided ? 'night' : 'day'}
      scrollRef={list}
      onScroll={(e) => {
        scrolled.current = e.nativeEvent.contentOffset.y;
      }}
      onLayout={(e) => {
        height.current = e.nativeEvent.layout.height;
        reveal();
      }}
    >
      <View ref={content}>
        <PageTitle>Tables</PageTitle>
        <View
          style={{
            paddingHorizontal: gutter,
            paddingBottom: space.lg,
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: space.xl,
            rowGap: space.sm,
          }}
        >
          <Segments
            label="League"
            options={LEAGUES.map((value) => ({ value, label: value }))}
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
        {body}
      </View>
    </Page>
  );
}
