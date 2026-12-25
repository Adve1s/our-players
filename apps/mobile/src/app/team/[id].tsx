import Ionicons from '@expo/vector-icons/Ionicons';
import {
  ApiError,
  type League,
  localDate,
  type StandingRow,
  type TeamResponse,
} from '@our-players/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTeam } from '../../api/queries';
import { useBarEdge } from '../../components/bar-edge';
import { Caption } from '../../components/caption';
import { Section } from '../../components/card';
import { PageMessage } from '../../components/day-message';
import { DotLine } from '../../components/dot-line';
import { ErrorPage } from '../../components/error-state';
import { goHome } from '../../components/home-button';
import { TeamStripe } from '../../components/matchup';
import { Measure } from '../../components/measure';
import { TileGrid } from '../../components/player-line';
import { Segments } from '../../components/segments';
import { Skeleton } from '../../components/skeleton';
import { StatTable } from '../../components/stat-table';
import { TeamGames } from '../../components/team-games';
import { errorMessage } from '../../lib/errors';
import { pageId } from '../../lib/format';
import { laidOut } from '../../lib/laid-out';
import { seasonHeading } from '../../lib/player-page';
import { countsAsPlayoffs, playoffRoster } from '../../lib/playoffs';
import { isLastSeason, recordText, rowPlace, spokenRecord } from '../../lib/standings';
import type { LineKind } from '../../lib/stat-table';
import { teamName } from '../../lib/team-names';
import {
  rosterGroups,
  rosterLabel,
  rosterSeason,
  rosterShortNames,
  seasonTiles,
} from '../../lib/team-page';
import { trustedRoom } from '../../lib/tonight';
import { usePrefs } from '../../state/prefs-store';
import { pressTint, useTheme } from '../../theme';

// How many tiles a row: points to streak fill the NHL's five; the NBA's eight go 4 + 4.
const TILES: Record<League, LineKind> = { NHL: 'hockey_skater', NBA: 'basketball_player' };

// The wide tiles (the NHL's home and away) in a grid of their own: among seven tiles they'd get one column each.
function Season({ league, row }: { league: League; row: StandingRow }) {
  const t = useTheme();
  const tiles = seasonTiles(league, row);
  const wide = tiles.filter((tile) => tile.wide);
  return (
    <View style={{ gap: t.space.sm }}>
      <TileGrid kind={TILES[league]} tiles={tiles.filter((tile) => !tile.wide)} small accessible />
      {wide.length > 0 ? <TileGrid kind={TILES[league]} tiles={wide} small accessible /> : null}
    </View>
  );
}

// "2nd in Atlantic · 23-12-9 ›": opens the standings at this team.
function PlaceLink({ league, row }: { league: League; row: StandingRow }) {
  const t = useTheme();
  const place = `${isLastSeason(row.season, localDate(new Date())) ? 'Last season: ' : ''}${rowPlace(league, row)}`;
  // The 48 dp target reaches into the space around the line, which the margins hand back: a little over it,
  // so the tint stays off the name, the rest under it.
  const above = t.space.sm;
  const below = t.layout.target - t.type.body.lineHeight - above;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${place}, ${spokenRecord(row)}, open standings`}
      onPress={() =>
        router.push({
          pathname: '/standings',
          params: { league, team: row.team.id },
        })
      }
      style={(state) => ({
        flexDirection: 'row',
        alignSelf: 'flex-start',
        gap: t.space.xs,
        minHeight: t.layout.target,
        paddingTop: above,
        paddingBottom: below,
        marginTop: -above,
        marginBottom: -below,
        marginHorizontal: -t.space.sm,
        paddingHorizontal: t.space.sm,
        borderRadius: t.radius.control,
        backgroundColor: pressTint(t, state),
      })}
    >
      <View style={{ flexShrink: 1 }}>
        <DotLine
          text={`${place} · ${recordText(row)}`}
          style={{ color: t.colors.textMuted, fontVariant: ['tabular-nums'], ...t.type.body }}
        />
      </View>
      <View style={{ justifyContent: 'center' }}>
        <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.textMuted} />
      </View>
    </Pressable>
  );
}

// On the page, not in a box, as the player page's: the stripe beside the name and the place under it.
function Hero({
  team,
  name,
  standing,
}: Pick<TeamResponse, 'team' | 'standing'> & { name: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: t.space.sm, paddingHorizontal: t.space.xs }}>
      <TeamStripe league={team.league} abbrev={team.abbrev} />
      <View style={{ flex: 1, gap: t.space.xs }}>
        {/* The name keeps most of the line; where that leaves the league no room (a large font), it goes under. */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            columnGap: t.space.sm,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{
              flexGrow: 1,
              flexShrink: 1,
              flexBasis: '80%',
              color: t.colors.text,
              ...t.type.title,
            }}
          >
            {name}
          </Text>
          <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{team.league}</Text>
        </View>
        {standing ? <PlaceLink league={team.league} row={standing} /> : null}
      </View>
    </View>
  );
}

const ROSTER_VIEWS = [
  { value: 'POST', label: 'Playoffs' },
  { value: 'REG', label: 'Regular season' },
] as const;

function Roster({
  league,
  roster: regular,
  inPlayoffs,
}: {
  league: League;
  roster: TeamResponse['roster'];
  inPlayoffs: boolean;
}) {
  const t = useTheme();
  // Both seasons once anyone has playoff numbers, opening on the playoffs while they count (countsAsPlayoffs).
  const playoffs = playoffRoster(regular);
  const [chosen, setChosen] = useState<'POST' | 'REG' | null>(null);
  const counting =
    inPlayoffs && regular.some((p) => p.playoffStats && countsAsPlayoffs(p.playoffStats));
  const view = chosen ?? (counting ? 'POST' : 'REG');
  const roster = (view === 'POST' && playoffs) || regular;
  // Each name's own width and the room it has: once one doesn't fit, all take the box score's short form, so the
  // surname isn't what a "…" cuts.
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const crowded = roster.some(
    ({ id }) => (w[`need ${id}`] ?? 0) > (trustedRoom(w[`room ${id}`]) ?? Infinity),
  );
  const names = crowded
    ? rosterShortNames(roster)
    : roster.map((p) => `${p.firstName} ${p.lastName}`);
  const nameOf = Object.fromEntries(roster.map((p, i) => [p.id, names[i]]));
  const style = (shown: boolean) => ({
    color: t.colors.text,
    ...(shown ? t.type.bodyStrong : t.type.body),
  });
  return (
    <Section title="Roster" aside={rosterSeason(roster)} flat>
      {playoffs ? (
        <Segments label="Stats from" options={ROSTER_VIEWS} value={view} onChange={setChosen} />
      ) : null}
      {roster.length === 0 ? <Caption>No players yet.</Caption> : null}
      {rosterGroups(league, roster).map((group) => (
        <StatTable
          key={group.title}
          title={group.title}
          columns={group.columns}
          rows={group.rows.map((row) => {
            const { id, shown } = row.player;
            return {
              key: id,
              // Yours semibold beside the bar, as in the box score.
              lead: (
                <Text numberOfLines={1} onLayout={on(`room ${id}`)} style={style(shown)}>
                  {nameOf[id]}
                </Text>
              ),
              values: row.values,
              label: rosterLabel(group, row),
              onPress: () => router.push(`/player/${id}`),
              marked: shown,
            };
          })}
        />
      ))}
      <Measure>
        {roster.map(({ id, firstName, lastName, shown }) => (
          <Text key={id} onLayout={on(`need ${id}`)} style={style(shown)}>
            {`${firstName} ${lastName}`}
          </Text>
        ))}
      </Measure>
    </Section>
  );
}

export default function TeamPage() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const q = useTeam(id, { leagues, countries, favorites, hidden });
  const { edge, onScroll } = useBarEdge();
  const data = q.data;
  // The full name comes with the standings row.
  const name = data
    ? (data.standing?.team.fullName ?? teamName(data.team.league, data.team.abbrev, data.team.name))
    : null;

  let body: ReactNode;
  if (data && name !== null) {
    const { team, standing, nextGames, lastGames, roster } = data;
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
          <Hero team={team} name={name} standing={standing} />
          <Section
            title={
              standing ? seasonHeading({ seasonType: 'REG', season: standing.season }) : 'Season'
            }
            flat
          >
            {standing ? (
              <Season league={team.league} row={standing} />
            ) : (
              <Caption>No standings yet.</Caption>
            )}
          </Section>
          <Section title="Next games" flat>
            {nextGames.length > 0 ? (
              <TeamGames games={nextGames} abbrev={team.abbrev} />
            ) : (
              <Caption>No games in the next week.</Caption>
            )}
          </Section>
          <Section title="Last games" flat>
            {lastGames.length > 0 ? (
              <TeamGames games={lastGames} abbrev={team.abbrev} />
            ) : (
              <Caption>No games yet.</Caption>
            )}
          </Section>
          <Roster
            key={team.id}
            league={team.league}
            roster={roster}
            inPlayoffs={lastGames[0]?.seasonType === 'POST'}
          />
        </View>
      </ScrollView>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the team exist.
    body = (
      <PageMessage
        bottom={insets.bottom}
        text="No such team."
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
    body = <Skeleton shape="table" />;
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Stack.Screen
        options={{
          // The hero's name is the page's one h1, so the header draws no heading of its own.
          title: name ?? 'Team',
          headerTitle: () => null,
          headerShadowVisible: edge,
        }}
      />
      {/* The web tab's name; Expo Router leaves document.title alone, so Head sets it. */}
      <Head>
        <title>{name === null ? 'Our Players' : `${name} · Our Players`}</title>
      </Head>
      {body}
    </View>
  );
}
