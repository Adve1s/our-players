import { ApiError, type League, localDate, type TeamResponse } from '@our-players/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { useTeam } from '../../api/queries';
import { pageId } from '../../lib/format';
import { kitOf } from '../../lib/kits';
import { seasonHeading } from '../../lib/player-page';
import { countsAsPlayoffs, playoffRoster } from '../../lib/playoffs';
import { isLastSeason, recordText, rowPlace, spokenRecord } from '../../lib/standings';
import { teamName } from '../../lib/team-names';
import {
  rosterGroups,
  rosterLabel,
  rosterSeason,
  rosterShortNames,
  seasonTiles,
} from '../../lib/team-page';
import { usePrefs } from '../../state/prefs-store';
import { useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, TextLink } from '../../ui/button';
import { Figures } from '../../ui/figures';
import { TeamGames } from '../../ui/games';
import { goHome } from '../../ui/nav';
import { Page, Section, useGutter } from '../../ui/page';
import { Hanging, Rail } from '../../ui/rail';
import { Segments } from '../../ui/segments';
import { Shirt } from '../../ui/shirt';
import { EmptyRail, ErrorRail, LoadingRail } from '../../ui/states';
import { Table } from '../../ui/table';
import { Heading, Txt } from '../../ui/text';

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
  const { width, fontScale } = useRoom();
  // Both seasons once anyone has playoff numbers, opening on the playoffs while they count (countsAsPlayoffs).
  const playoffs = playoffRoster(regular);
  const [chosen, setChosen] = useState<'POST' | 'REG' | null>(null);
  const counting =
    inPlayoffs && regular.some((p) => p.playoffStats && countsAsPlayoffs(p.playoffStats));
  const view = chosen ?? (counting ? 'POST' : 'REG');
  const roster = (view === 'POST' && playoffs) || regular;
  // On a phone the initial and the surname, so a long first name never costs the surname its end.
  const names =
    width / Math.max(1, fontScale) >= 480
      ? roster.map((p) => `${p.firstName} ${p.lastName}`)
      : rosterShortNames(roster);
  const nameOf = Object.fromEntries(roster.map((p, i) => [p.id, names[i]]));
  return (
    <Section title="Roster" aside={rosterSeason(roster) ?? null}>
      <View style={{ gap: space.lg }}>
        {playoffs ? (
          <Segments label="Stats from" options={ROSTER_VIEWS} value={view} onChange={setChosen} />
        ) : null}
        {roster.length === 0 ? <Txt c="muted">No players yet.</Txt> : null}
        {rosterGroups(league, roster).map((group) => (
          <Table
            key={group.title}
            title={group.title}
            columns={group.columns}
            leadMin={140}
            rows={group.rows.map((row) => {
              const { id, shown, jersey } = row.player;
              return {
                key: id,
                lead: (
                  <View style={{ flexDirection: 'row', gap: space.sm }}>
                    <Txt num c="muted" style={{ width: 24 * Math.max(1, fontScale) }}>
                      {jersey ?? ''}
                    </Txt>
                    <Txt v={shown ? 'strong' : 'body'} numberOfLines={1} style={{ flex: 1 }}>
                      {nameOf[id]}
                    </Txt>
                  </View>
                ),
                values: row.values,
                label: rosterLabel(group, row),
                onPress: () => router.push(`/player/${id}`),
                marked: shown,
              };
            })}
          />
        ))}
      </View>
    </Section>
  );
}

function Hero({ data, name }: { data: TeamResponse; name: string }) {
  const { width, wide } = useRoom();
  const { team, standing } = data;
  const shirt = wide ? 250 : Math.min(210, width * 0.56);
  const place = standing
    ? `${isLastSeason(standing.season, localDate(new Date())) ? 'Last season: ' : ''}${rowPlace(team.league, standing)}`
    : null;
  // The number on a club's shirt is its place, the one the line under it names.
  const rank = standing
    ? team.league === 'NHL'
      ? (standing.divisionRank ?? standing.conferenceRank)
      : standing.conferenceRank
    : null;
  return (
    <View style={{ alignItems: 'center' }}>
      <Hanging width={shirt}>
        <Shirt
          league={team.league}
          abbrev={team.abbrev}
          name={kitOf(team.league, team.abbrev).nick}
          number={rank === null ? null : String(rank)}
          width={shirt}
        />
      </Hanging>
      <View style={{ alignItems: 'center', paddingTop: space.lg }}>
        <Heading level={1} v="name" style={{ textAlign: 'center' }}>
          {name}
        </Heading>
        {standing && place ? (
          <TextLink
            align="center"
            label={`${place}, ${recordText(standing)}`}
            spoken={`${place}, ${spokenRecord(standing)}, open standings`}
            to={{ pathname: '/standings', params: { league: team.league, team: team.id } }}
          />
        ) : null}
      </View>
    </View>
  );
}

export default function TeamPage() {
  const gutter = useGutter();
  const { width, wide } = useRoom();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const q = useTeam(id, { leagues, countries, favorites, hidden });
  const data = q.data;
  // The full name comes with the standings row.
  const name = data
    ? (data.standing?.team.fullName ?? teamName(data.team.league, data.team.abbrev, data.team.name))
    : null;

  let body: ReactNode;
  if (data && name !== null) {
    const { team, standing, nextGames, lastGames, roster } = data;
    const page = width - 2 * gutter;
    const left = wide ? Math.round(page * 0.42) : page;
    const games = (title: string, list: typeof nextGames, none: string) => (
      <Section title={title}>
        {list.length > 0 ? (
          <TeamGames games={list} abbrev={team.abbrev} />
        ) : (
          <Txt c="muted">{none}</Txt>
        )}
      </Section>
    );
    const club = (
      <>
        <Hero data={data} name={name} />
        <Section
          title={
            standing ? seasonHeading({ seasonType: 'REG', season: standing.season }) : 'Season'
          }
        >
          {standing ? (
            <Figures cells={seasonTiles(team.league, standing)} room={left} />
          ) : (
            <Txt c="muted">No standings yet.</Txt>
          )}
        </Section>
        {games('Next games', nextGames, 'No games in the next week.')}
        {games('Last games', lastGames, 'No games yet.')}
      </>
    );
    const players = (
      <Roster
        key={team.id}
        league={team.league}
        roster={roster}
        inPlayoffs={lastGames[0]?.seasonType === 'POST'}
      />
    );
    body = (
      <>
        <Rail />
        <View
          style={{
            paddingHorizontal: gutter,
            flexDirection: wide ? 'row' : 'column',
            gap: wide ? 48 : space.xxl,
          }}
        >
          <View style={[{ gap: space.xxl }, wide ? { width: left } : null]}>{club}</View>
          <View style={wide ? { flex: 1, paddingTop: space.xl } : undefined}>{players}</View>
        </View>
      </>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the team exist.
    body = (
      <EmptyRail text="No such team." heading>
        <Button label="Go to last night" onPress={goHome} />
      </EmptyRail>
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorRail error={q.error} onRetry={() => void q.refetch()} heading />;
  } else {
    body = <LoadingRail count={1} />;
  }

  return (
    <Page back title={name} {...(name ? { barTitle: name } : {})}>
      {body}
    </Page>
  );
}
