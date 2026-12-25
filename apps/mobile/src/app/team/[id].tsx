import {
  ApiError,
  type GameSummary,
  type League,
  localDate,
  type TeamResponse,
} from '@our-players/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { useTeam } from '../../api/queries';
import { pageId } from '../../lib/format';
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
  teamGame,
} from '../../lib/team-page';
import { usePrefs } from '../../state/prefs-store';
import { useColors, useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Tap, TextLink } from '../../ui/button';
import { goHome } from '../../ui/capsule';
import { Figures } from '../../ui/figures';
import { Page, Section, useGutter } from '../../ui/page';
import { Planet } from '../../ui/planet';
import { Segments } from '../../ui/segments';
import { Empty, Failed, LoadingSky } from '../../ui/states';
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
  const { width, tight, fontScale } = useRoom();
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
                    {tight ? null : (
                      <Txt num c="muted" style={{ width: 24 * Math.max(1, fontScale) }}>
                        {jersey ?? ''}
                      </Txt>
                    )}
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
  const { width, wide, tight } = useRoom();
  const { team, standing } = data;
  const size = wide ? 200 : Math.min(130, width * 0.32);
  const place = standing
    ? `${isLastSeason(standing.season, localDate(new Date())) ? 'Last season: ' : ''}${rowPlace(team.league, standing)}`
    : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 32 : space.lg }}>
      {tight ? null : <Planet league={team.league} abbrev={team.abbrev} size={size} />}
      <View style={{ flex: 1 }}>
        <Heading level={1} v="name" style={width < 340 ? { fontSize: 27, lineHeight: 33 } : null}>
          {name}
        </Heading>
        {standing && place ? (
          <TextLink
            label={place}
            spoken={`${place}, ${spokenRecord(standing)}, open standings`}
            to={{ pathname: '/standings', params: { league: team.league, team: team.id } }}
          />
        ) : null}
        {standing ? (
          <Txt aria-hidden c="muted" num>
            {recordText(standing)}
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

// One line through the season: the games to come above today, the ones played under it, the newest nearest.
function Schedule({ data }: { data: TeamResponse }) {
  const c = useColors();
  const { tight } = useRoom();
  const { team, nextGames, lastGames } = data;
  const stop = (g: GameSummary, i: number, coming: boolean) => {
    const row = teamGame(g, team.abbrev, new Date());
    const other = g.home.abbrev === team.abbrev ? g.away : g.home;
    return (
      <Tap
        key={g.id}
        accessibilityLabel={row.label}
        onPress={() => router.push(`/game/${g.id}`)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 58 }}
      >
        {tight ? null : (
          <View style={{ width: 30, alignSelf: 'stretch', justifyContent: 'center' }}>
            <View
              style={{
                position: 'absolute',
                left: 14,
                width: 2,
                top: coming && i === 0 ? '50%' : 0,
                bottom: !coming && i === lastGames.length - 1 ? '50%' : 0,
                backgroundColor: c.line,
              }}
            />
            <Planet league={g.league} abbrev={other.abbrev} size={30} />
          </View>
        )}
        <View style={{ flex: 1 }}>
          <Txt v="strong">{row.where.replace(/^@/, 'at')}</Txt>
          <Txt v="small" c="muted" num>
            {[row.day, g.playoff ? null : row.record].filter(Boolean).join(', ')}
          </Txt>
          {g.playoff && row.record ? (
            <Txt v="small" c="muted" num>
              {row.record.replaceAll(' · ', ', ')}
            </Txt>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt v="strong" num>
            {[row.mark === 'W' ? 'Won' : row.mark === 'L' ? 'Lost' : null, row.status]
              .filter(Boolean)
              .join(' ')}
          </Txt>
          {row.note ? (
            <Txt v="small" c={g.status === 'LIVE' ? 'horn' : 'muted'}>
              {row.note}
            </Txt>
          ) : null}
        </View>
      </Tap>
    );
  };
  return (
    <Section title="Games">
      <View>
        {nextGames.length > 0 ? (
          [...nextGames].reverse().map((g, i) => stop(g, i, true))
        ) : (
          <Txt c="muted" style={{ paddingBottom: space.sm }}>
            No games in the next week.
          </Txt>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Txt v="smallStrong" c="paint">
            Today
          </Txt>
          <View style={{ flex: 1, height: 2, backgroundColor: c.paint }} />
        </View>
        {lastGames.length > 0 ? (
          lastGames.map((g, i) => stop(g, i, false))
        ) : (
          <Txt c="muted" style={{ paddingTop: space.sm }}>
            No games played yet.
          </Txt>
        )}
      </View>
    </Section>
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
    const { team, standing, lastGames, roster } = data;
    const page = width - 2 * gutter;
    const left = wide ? Math.round(page * 0.42) : page;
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
        <Schedule data={data} />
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
      <View
        style={{
          paddingHorizontal: gutter,
          paddingTop: space.sm,
          flexDirection: wide ? 'row' : 'column',
          gap: wide ? 48 : space.xxl,
        }}
      >
        <View style={[{ gap: space.xxl }, wide ? { width: left } : null]}>{club}</View>
        <View style={wide ? { flex: 1, paddingTop: space.xl } : undefined}>{players}</View>
      </View>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the team exist.
    body = (
      <Empty text="No such team." heading>
        <Button label="Go to last night" onPress={goHome} />
      </Empty>
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <Failed error={q.error} onRetry={() => void q.refetch()} heading />;
  } else {
    body = <LoadingSky />;
  }

  return (
    <Page back title={name} {...(name ? { barTitle: name } : {})}>
      {body}
    </Page>
  );
}
