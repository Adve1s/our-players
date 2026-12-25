import { ApiError, type GameLogEntry, localDate, type PlayerResponse } from '@our-players/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { View } from 'react-native';
import { usePlayer } from '../../api/queries';
import { countryLabel } from '../../lib/countries';
import { flag } from '../../lib/flags';
import { pageId, rowLabel, rowText } from '../../lib/format';
import {
  factCells,
  logLead,
  logResult,
  logResultLabel,
  normalNote,
  normalRows,
  playerRole,
  roleTeamId,
  seasonCells,
  seasonHeading,
} from '../../lib/player-page';
import { logGroups, spokenSeries } from '../../lib/playoffs';
import { feat, opponent, resultWords, whyNot } from '../../lib/rail';
import { lastTeam, logDay, logSeasons } from '../../lib/search-line';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { withTeamNames } from '../../lib/team-names';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Icon, Tap, TextLink } from '../../ui/button';
import { AgainstUsual, Figures } from '../../ui/figures';
import { seriesLine } from '../../ui/games';
import { Hide, Star } from '../../ui/marks';
import { goHome } from '../../ui/nav';
import { Page, Section, useGutter } from '../../ui/page';
import { Hanging, Rail } from '../../ui/rail';
import { Badge, Shirt } from '../../ui/shirt';
import { EmptyRail, ErrorRail, LoadingRail, Notice } from '../../ui/states';
import { Table } from '../../ui/table';
import { Heading, Txt } from '../../ui/text';

const LEFT = 330;

// The shirt on its hanger, and under it who wears it.
function Hero({ player, children }: { player: PlayerResponse; children?: ReactNode }) {
  const { width, wide } = useRoom();
  const teamId = roleTeamId(player);
  const role = playerRole(player);
  const facts = factCells(player, localDate(new Date())).map((f) => `${f.label} ${f.value}`);
  const team = player.team?.abbrev ?? lastTeam(player) ?? '';
  const shirt = wide ? 270 : Math.min(236, width * 0.64);
  return (
    <View style={{ alignItems: 'center' }}>
      <Hanging width={shirt}>
        <Shirt
          league={player.league}
          abbrev={team}
          name={player.lastName}
          number={player.jersey}
          width={shirt}
        />
      </Hanging>
      <View style={{ alignItems: 'center', paddingTop: space.lg, paddingHorizontal: space.lg }}>
        <Heading level={1} v="name" style={{ textAlign: 'center' }}>
          {`${player.firstName} ${player.lastName}`}
        </Heading>
        {player.nationality ? (
          <Txt v="strong">{`${flag(player.nationality)} ${countryLabel(player.nationality)}`}</Txt>
        ) : null}
        {teamId ? (
          <TextLink
            align="center"
            label={role}
            spoken={`${role}, open team`}
            to={`/team/${teamId}`}
          />
        ) : (
          <Txt style={{ textAlign: 'center', paddingVertical: space.sm }}>{role}</Txt>
        )}
        {facts.length > 0 ? (
          <Txt v="small" c="muted" style={{ textAlign: 'center' }}>
            {facts.join(', ')}
          </Txt>
        ) : null}
        {children}
      </View>
    </View>
  );
}

// The log entry is a day row without the player, so the day row's label words it the same way; over the bars,
// which say the line themselves, it stops at the game.
function logLabel(entry: GameLogEntry, player: PlayerResponse, brief = false): string {
  const game = withTeamNames(entry.game);
  const head = [
    logDay(game.gameDate, localDate(new Date())),
    logResultLabel(logResult({ ...entry, game })),
    spokenSeries(entry.game),
  ]
    .filter(Boolean)
    .join(', ');
  if (brief) return `${head}, open game`;
  return `${head}, ${rowLabel({ ...entry, player }, game.status, game[entry.side].abbrev)}, open game`;
}

function LastGame({ entry, player }: { entry: GameLogEntry; player: PlayerResponse }) {
  const normal = normalRows(entry, player.seasonStats);
  const line = entry.type === 'line' ? entry.line : null;
  const note = normal && line ? normalNote(line) : null;
  const { game, side } = entry;
  const series = seriesLine(game);
  const other = game[side === 'home' ? 'away' : 'home'];
  const { status } = logResult(entry).text.includes(',')
    ? { status: logResult(entry).text.split(', ').at(-1) }
    : { status: null };
  return (
    <Section title="Last game">
      <View style={{ gap: space.md }}>
        <Tap
          accessibilityLabel={logLabel(entry, player, normal !== null)}
          onPress={() => router.push(`/game/${game.id}`)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64 }}
        >
          <Badge league={game.league} abbrev={other.abbrev} size={44} />
          <View style={{ flex: 1 }}>
            <Txt v="feat" num>
              {line
                ? feat(line).big
                : whyNot({
                    ...entry,
                    type: 'dnp',
                    reason: entry.type === 'dnp' ? entry.reason : null,
                    player,
                  })}
            </Txt>
            <Txt v="strong" c="paint" num>
              {[resultWords(game, side), opponent(game, side), status].filter(Boolean).join(' ')}
            </Txt>
            <Txt v="small" c="muted" num>
              {[logDay(game.gameDate, localDate(new Date())), series].filter(Boolean).join(', ')}
            </Txt>
          </View>
          <Icon name="chevron-forward" size={18} />
        </Tap>
        {normal ? <AgainstUsual {...normal} /> : line ? <Txt num>{feat(line).rest}</Txt> : null}
        {note ? (
          <Txt v="small" c="muted" num accessibilityLabel={note.label}>
            {note.text.replaceAll(' · ', ', ')}
          </Txt>
        ) : null}
      </View>
    </Section>
  );
}

function Recent({ player, log }: { player: PlayerResponse; log: GameLogEntry[] }) {
  return (
    <Section
      title="Recent games"
      aside={logSeasons(
        log.map((e) => e.game.gameDate),
        localDate(new Date()),
      )}
    >
      <View style={{ gap: space.sm }}>
        {logGroups(log).map((stretch) =>
          todayGroups(stretch.log).map((group, i) => (
            <Table
              key={group.rows[0]?.game.id}
              {...(i === 0 && stretch.title ? { title: stretch.title } : {})}
              columns={group.kind ? columns(group.kind, 'today') : []}
              leadMin={128}
              rowHeight={56}
              rows={group.rows.map((entry) => {
                const { day, where, mark, text } = logLead(entry);
                return {
                  key: entry.game.id,
                  lead: (
                    <>
                      <Txt num numberOfLines={1} v="strong">
                        {[mark, text].filter(Boolean).join(' ')}
                      </Txt>
                      <Txt v="small" c="muted" num numberOfLines={1}>
                        {`${day} ${where}`}
                      </Txt>
                    </>
                  ),
                  values: entry.type === 'line' ? values(entry.line, 'today') : null,
                  text:
                    entry.type === 'line'
                      ? undefined
                      : rowText({ ...entry, player }, entry.game.status)[0]?.replace(' — ', ': '),
                  label: logLabel(entry, player),
                  onPress: () => router.push(`/game/${entry.game.id}`),
                };
              })}
            />
          )),
        )}
      </View>
    </Section>
  );
}

export default function PlayerPage() {
  const gutter = useGutter();
  const { width, wide } = useRoom();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const q = usePlayer(id);
  const p = q.data;
  const hidden = usePrefs((s) => id !== null && markOf(s, id) === 'hidden');
  const toggleHidden = usePrefs((s) => s.toggleHidden);
  // Set on each hide: whether that hide also cleared his star.
  const [unfavorited, setUnfavorited] = useState(false);

  let body: ReactNode;
  if (p) {
    const [last, ...older] = p.gameLog;
    const room = wide ? width - 2 * gutter - LEFT - 40 : width - 2 * gutter;
    const note = hidden ? (
      <Notice
        icon="eye-off-outline"
        text={
          unfavorited
            ? 'Removed from favorites and hidden from your nights and games.'
            : 'Hidden from your nights and games.'
        }
        action={{
          label: 'Unhide',
          spoken: `Unhide ${p.firstName} ${p.lastName}`,
          onPress: () => toggleHidden(p.id),
        }}
      />
    ) : null;
    const facts = (
      <>
        {last ? <LastGame entry={last} player={p} /> : null}
        {p.seasonStats.length > 0 ? (
          p.seasonStats.map((e) => (
            <Section key={`${e.seasonType}-${e.season}`} title={seasonHeading(e)}>
              <Figures cells={seasonCells(e)} room={room} />
            </Section>
          ))
        ) : (
          <Section title="Season">
            <Txt c="muted">No season stats yet.</Txt>
          </Section>
        )}
        {older.length > 0 ? (
          <Recent player={p} log={older} />
        ) : (
          <Section title="Recent games">
            <Txt c="muted">{last ? 'No other games yet.' : 'No games yet.'}</Txt>
          </Section>
        )}
      </>
    );
    body = (
      <>
        <Rail />
        <View
          style={{
            paddingHorizontal: gutter,
            gap: wide ? 40 : space.xl,
            flexDirection: wide ? 'row' : 'column',
          }}
        >
          <View style={wide ? { width: LEFT } : undefined}>
            <Hero player={p} />
            {note ? <View style={{ paddingTop: space.md }}>{note}</View> : null}
          </View>
          <View
            style={{ flex: wide ? 1 : undefined, gap: space.xxl, paddingTop: wide ? space.xl : 0 }}
          >
            {facts}
          </View>
        </View>
      </>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the player exist.
    body = (
      <EmptyRail text="No such player." heading>
        <Button label="Go to last night" onPress={goHome} />
      </EmptyRail>
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <ErrorRail error={q.error} onRetry={() => void q.refetch()} heading />;
  } else {
    body = <LoadingRail count={1} />;
  }

  const name = p ? `${p.firstName} ${p.lastName}` : null;
  return (
    <Page
      back
      title={name}
      {...(name ? { barTitle: name } : {})}
      bar={
        p ? (
          <>
            <Hide player={p} onHide={setUnfavorited} />
            <Star player={p} />
          </>
        ) : null
      }
    >
      {body}
    </Page>
  );
}
