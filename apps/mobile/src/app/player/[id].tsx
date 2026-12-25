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
import { logGroups, seriesLine, spokenSeries } from '../../lib/playoffs';
import { feat, opponent, resultWords, whyNot } from '../../lib/rail';
import { logDay, logSeasons } from '../../lib/search-line';
import { columns, todayGroups, values } from '../../lib/stat-table';
import { withTeamNames } from '../../lib/team-names';
import { markOf } from '../../state/prefs';
import { usePrefs } from '../../state/prefs-store';
import { useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Icon, Tap, TextLink } from '../../ui/button';
import { goHome } from '../../ui/capsule';
import { Constellation } from '../../ui/constellation';
import { AgainstUsual, Figures } from '../../ui/figures';
import { Hide, Star } from '../../ui/marks';
import { Page, Section, useGutter } from '../../ui/page';
import { Planet } from '../../ui/planet';
import { Band, Horizon } from '../../ui/sky';
import { Empty, Failed, LoadingSky, Notice } from '../../ui/states';
import { Table } from '../../ui/table';
import { Heading, Txt } from '../../ui/text';

// Who he is, over his last games.
function Hero({ player, room }: { player: PlayerResponse; room: number }) {
  const { wide } = useRoom();
  const teamId = roleTeamId(player);
  const role = playerRole(player);
  const facts = factCells(player, localDate(new Date())).map((f) => `${f.label} ${f.value}`);
  return (
    <View style={{ gap: space.xs }}>
      <Heading level={1} v="name" style={wide ? { fontSize: 52, lineHeight: 60 } : undefined}>
        {`${player.firstName} ${player.lastName}`}
      </Heading>
      {teamId ? (
        <TextLink label={role} spoken={`${role}, open team`} to={`/team/${teamId}`} />
      ) : (
        <Txt style={{ paddingVertical: space.sm }}>{role}</Txt>
      )}
      <Txt c="muted">
        {[
          player.nationality
            ? `${flag(player.nationality)} ${countryLabel(player.nationality)}`
            : null,
          ...facts,
        ]
          .filter(Boolean)
          .join(', ')}
      </Txt>
      <View style={{ paddingTop: space.lg }}>
        <Constellation log={player.gameLog} seasons={player.seasonStats} room={room} />
      </View>
    </View>
  );
}

// Between the page's two columns on a desktop.
const SPLIT = 64;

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
  const { tight } = useRoom();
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
          {tight ? null : <Planet league={game.league} abbrev={other.abbrev} size={40} />}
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
    const page = width - 2 * gutter;
    const beside = wide && width >= 1000;
    const half = beside ? (page - SPLIT) / 2 : page;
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
    body = (
      <>
        <View
          style={{
            paddingHorizontal: gutter,
            paddingTop: space.sm,
            gap: beside ? SPLIT : space.xl,
            flexDirection: beside ? 'row' : 'column',
          }}
        >
          <View style={{ width: half, gap: space.md }}>
            <Hero player={p} room={half} />
            {note}
          </View>
          {last ? (
            <View style={{ width: half }}>
              <LastGame entry={last} player={p} />
            </View>
          ) : null}
        </View>
        <Horizon dusk height={wide ? 110 : 130} />
        <Band
          tone="day"
          style={{
            paddingHorizontal: gutter,
            paddingTop: space.lg,
            gap: beside ? SPLIT : space.xxl,
            flexDirection: beside ? 'row' : 'column',
          }}
        >
          <View style={{ width: half, gap: space.xxl }}>
            {p.seasonStats.length > 0 ? (
              p.seasonStats.map((e) => (
                <Section key={`${e.seasonType}-${e.season}`} title={seasonHeading(e)}>
                  <Figures cells={seasonCells(e)} room={half} />
                </Section>
              ))
            ) : (
              <Section title="Season">
                <Txt c="muted">No season stats yet.</Txt>
              </Section>
            )}
          </View>
          <View style={{ width: half }}>
            {older.length > 0 ? (
              <Recent player={p} log={older} />
            ) : (
              <Section title="Recent games">
                <Txt c="muted">{last ? 'No other games yet.' : 'No games yet.'}</Txt>
              </Section>
            )}
          </View>
        </Band>
      </>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the player exist.
    body = (
      <Empty text="No such player." heading>
        <Button label="Go to last night" onPress={goHome} />
      </Empty>
    );
  } else if (q.isError || q.fetchStatus === 'paused') {
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    body = <Failed error={q.error} onRetry={() => void q.refetch()} heading />;
  } else {
    body = <LoadingSky />;
  }

  const name = p ? `${p.firstName} ${p.lastName}` : null;
  return (
    <Page
      back
      tone="night"
      end={p ? 'day' : undefined}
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
