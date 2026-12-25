import {
  ApiError,
  type BoxScoreRow,
  type DayGameResponse,
  type DayResponse,
  type GameResponse,
  localDate,
} from '@our-players/shared';
import { type QueryState, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useGame } from '../../api/queries';
import { useNightSeasons, useNumbers } from '../../api/use-night';
import { boxNote, pageId, rowLabel, scoreText, shortName, statusLabel } from '../../lib/format';
import { boxSections, cachedGame, periodTable, periodTableLabel } from '../../lib/game-page';
import { kitOf, wearsWhite } from '../../lib/kits';
import { spokenSeries } from '../../lib/playoffs';
import { feat, whyNot } from '../../lib/rail';
import { logDay } from '../../lib/search-line';
import { cardPreviews, type Preview } from '../../lib/season-preview';
import { gamePlace, recordText, shownStanding, teamLinkLabel } from '../../lib/standings';
import { boxGroups, columns, values } from '../../lib/stat-table';
import { teamName, withTeamNames } from '../../lib/team-names';
import { usePrefs } from '../../state/prefs-store';
import { useColors, useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Tap } from '../../ui/button';
import { seriesLine } from '../../ui/games';
import { goHome } from '../../ui/nav';
import { Line, Page, Section, useGutter } from '../../ui/page';
import { Hanging, Rail } from '../../ui/rail';
import { Badge, Shirt } from '../../ui/shirt';
import { EmptyRail, ErrorRail, LoadingRail } from '../../ui/states';
import { Table } from '../../ui/table';
import { Txt } from '../../ui/text';

type AnyGame = GameResponse | DayGameResponse;
const SIDES = ['away', 'home'] as const;

// The score is on the shirts: each side's hangs from the rail with its goals or points as the number.
function Score({ game }: { game: AnyGame }) {
  const { width, wide, fontScale } = useRoom();
  const c = useColors();
  const status = statusLabel(game);
  const when = logDay(game.gameDate, localDate(new Date()));
  const series = seriesLine(game);
  const half = Math.min(320, width / 2 - 6);
  const shirt = Math.min(wide ? 230 : 200, half - 4);
  const scored = game.away.score !== null && game.home.score !== null;
  const label = [game.league, scoreText(withTeamNames(game)), status, spokenSeries(game), when]
    .filter(Boolean)
    .join(', ');
  return (
    <View>
      <Rail />
      {/* One heading for the page, read as one line; the drawings and figures under it are its picture. */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}
        {...{ 'aria-level': 1 }}
      >
        <View
          aria-hidden
          style={{ flexDirection: 'row', justifyContent: 'center', gap: wide ? 48 : 0 }}
        >
          {SIDES.map((side, i) => {
            const team = game[side];
            return (
              <View key={side} style={{ width: half, alignItems: 'center' }}>
                <Hanging width={shirt} order={i}>
                  <Shirt
                    league={game.league}
                    abbrev={team.abbrev}
                    name={kitOf(game.league, team.abbrev).nick}
                    number={team.score === null ? null : String(team.score)}
                    white={wearsWhite(game.league, side)}
                    width={shirt}
                  />
                </Hanging>
              </View>
            );
          })}
        </View>
        <View aria-hidden style={{ alignItems: 'center', paddingTop: space.md }}>
          {/* A large font outgrows the shirts' lettering, so the score is written out as well. */}
          {scored && fontScale > 1.3 ? (
            <Txt v="heading" num style={{ textAlign: 'center' }}>
              {scoreText(game)}
            </Txt>
          ) : null}
          <Txt v="feat" num c={game.status === 'LIVE' ? 'horn' : 'ink'}>
            {status}
          </Txt>
          <Txt c="muted" style={{ textAlign: 'center' }}>
            {[when, series].filter(Boolean).join('\n')}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', paddingTop: space.sm }}>
        {SIDES.map((side) => {
          const standing = shownStanding(game, side);
          const team = { ...game[side], standing };
          const place = gamePlace(game.league, standing);
          const inner = (
            <>
              <Txt v="strong" c={team.id ? 'paint' : 'ink'} style={{ textAlign: 'center' }}>
                {teamName(game.league, team.abbrev)}
              </Txt>
              {standing ? (
                <Txt v="small" c="muted" num style={{ textAlign: 'center' }}>
                  {[recordText(standing), place].filter(Boolean).join(', ')}
                </Txt>
              ) : null}
            </>
          );
          const box = {
            width: half,
            minHeight: 56,
            alignItems: 'center' as const,
            justifyContent: 'center' as const,
            paddingHorizontal: space.sm,
          };
          return team.id ? (
            <Tap
              key={side}
              accessibilityRole="link"
              accessibilityLabel={teamLinkLabel(game.league, team)}
              onPress={() => router.push(`/team/${team.id}`)}
              style={box}
            >
              {inner}
            </Tap>
          ) : (
            <View key={side} style={box}>
              {inner}
            </View>
          );
        })}
      </View>
      <View style={{ height: 1, backgroundColor: c.line, marginTop: space.sm }} />
    </View>
  );
}

function Periods({ game }: { game: GameResponse }) {
  const c = useColors();
  const { width, fontScale } = useRoom();
  const gutter = useGutter();
  const table = periodTable(game);
  if (!table) return null;
  const scale = Math.max(1, fontScale);
  const cell = 34 * scale;
  const least = 86 * scale + table.labels.length * cell;
  // Too many periods for large text: the table keeps its columns apart and scrolls sideways.
  const scrolls = least > width - 2 * gutter;
  const row = (key: string, lead: ReactNode, cells: string[], head = false) => (
    <View
      key={key}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: head ? 26 : 40,
        borderBottomWidth: 1,
        borderBottomColor: c.line,
      }}
    >
      <View style={{ width: 86 * Math.max(1, fontScale) }}>{lead}</View>
      {cells.map((text, i) => (
        <Txt
          // biome-ignore lint/suspicious/noArrayIndexKey: a period's place is its identity.
          key={i}
          v={i === cells.length - 1 ? 'strong' : head ? 'small' : 'body'}
          c={head ? 'muted' : 'ink'}
          num
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: cell, maxWidth: 90, textAlign: 'center' }}
        >
          {text}
        </Txt>
      ))}
    </View>
  );
  return (
    <Section title="By period">
      <ScrollView horizontal={scrolls} scrollEnabled={scrolls}>
        <View
          accessible
          accessibilityLabel={periodTableLabel(table, game.league)}
          style={scrolls ? { width: least } : undefined}
        >
          {row('head', null, table.labels, true)}
          {table.rows.map((r) =>
            row(
              r.abbrev,
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Badge league={game.league} abbrev={r.abbrev} />
                <Txt v="strong">{r.abbrev}</Txt>
              </View>,
              r.cells,
            ),
          )}
        </View>
      </ScrollView>
    </Section>
  );
}

// One of yours in this game: his shirt, what he did, and his whole line spelled out in labelled figures.
function Mine({
  row,
  game,
  number,
  season,
}: {
  row: BoxScoreRow;
  game: GameResponse;
  number: string | null;
  season: Preview;
}) {
  const { width, tight } = useRoom();
  const { player } = row;
  const { abbrev } = game[row.side];
  const line = row.type === 'line' ? row.line : null;
  const form = typeof season === 'object' && season !== null ? season : null;
  // The feat already says the first two or three of them; the rest of the line is what he opened the game for.
  const cells = line
    ? columns(line.kind, 'box').map((col, i) => ({
        label: col.label,
        value: values(line, 'box')[i] ?? '',
      }))
    : (form?.cells ?? []);
  const figures = (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        rowGap: space.sm,
        width: tight ? '100%' : undefined,
      }}
    >
      {cells.map((cell) => (
        <View key={cell.label} style={{ minWidth: 58, paddingRight: space.md }}>
          <Txt v="strong" num>
            {cell.value}
          </Txt>
          <Txt v="small" c="muted">
            {cell.label}
          </Txt>
        </View>
      ))}
    </View>
  );
  return (
    <Tap
      accessibilityLabel={`${rowLabel(row, game.status, teamName(game.league, abbrev))}${form ? `, ${form.label}` : ''}, open player`}
      onPress={() => router.push(`/player/${player.id}`)}
      style={{
        flexDirection: 'row',
        flexWrap: tight ? 'wrap' : 'nowrap',
        gap: space.lg,
        paddingVertical: space.md,
        borderRadius: 0,
      }}
    >
      <Shirt
        league={game.league}
        abbrev={abbrev}
        name={player.lastName}
        number={number}
        white={wearsWhite(game.league, row.side)}
        width={width < 340 ? 72 : 104}
      />
      <View style={{ flex: 1, gap: space.xs }}>
        <View>
          <Txt v="strong">{`${player.firstName} ${player.lastName}`}</Txt>
          <Txt v="feat" num>
            {line
              ? feat(line).big
              : row.type === 'upcoming'
                ? game.status === 'SCHEDULED'
                  ? 'Plays tonight'
                  : statusLabel(game)
                : whyNot(row)}
          </Txt>
        </View>
        {form ? (
          <Txt v="small" c="muted">
            {form.caption.replace(' · ', ', ')}
          </Txt>
        ) : null}
        {tight ? null : figures}
      </View>
      {tight ? figures : null}
    </Tap>
  );
}

function BoxScore({ game }: { game: GameResponse }) {
  return (
    <>
      {boxSections(game).map((s) => {
        const team = teamName(game.league, s.abbrev);
        return (
          <Section key={s.side} title={team}>
            <View style={{ gap: space.sm }}>
              {boxGroups(s.rows).map((group) => (
                <Table
                  key={group.title}
                  title={group.title}
                  columns={group.kind ? columns(group.kind, 'box') : []}
                  leadMin={170}
                  rows={group.rows.map((row) => ({
                    key: row.player.id,
                    lead: (
                      <Txt v={row.shown ? 'strong' : 'body'} numberOfLines={1}>
                        {shortName(row.player.firstName, row.player.lastName)}
                      </Txt>
                    ),
                    values: row.type === 'line' ? values(row.line, 'box') : null,
                    text: row.type === 'line' ? undefined : boxNote(row, game.status),
                    label: `${rowLabel(row, game.status, team)}${row.shown ? ', your player' : ''}`,
                    onPress: () => router.push(`/player/${row.player.id}`),
                    marked: row.shown,
                  }))}
                />
              ))}
            </View>
          </Section>
        );
      })}
    </>
  );
}

export default function GamePage() {
  const gutter = useGutter();
  const { wide } = useRoom();
  const { id: raw } = useLocalSearchParams<{ id?: string | string[] }>();
  const id = pageId(raw);
  const leagues = usePrefs((s) => s.leagues);
  const countries = usePrefs((s) => s.countries);
  const favorites = usePrefs((s) => s.favorites);
  const hidden = usePrefs((s) => s.hidden);
  const q = useGame(id, { leagues, countries, favorites, hidden });
  const client = useQueryClient();
  const g = q.data;
  // A game without box-score rows (only upcoming ones, or none) has only your players to show.
  const upcoming = g?.rows.every((r) => r.type === 'upcoming') ?? false;
  const yours = !g ? [] : upcoming ? g.rows : g.rows.filter((r) => r.shown);
  const seasons = useNightSeasons(g ? [{ status: g.status, rows: yours }] : []);
  const numberOf = useNumbers(yours.map((r) => r.player));

  let body: ReactNode;
  let titled: AnyGame | undefined = g;
  if (g) {
    const previews = cardPreviews(
      g,
      yours.map((r) => seasons[r.player.id] ?? null),
    );
    const sections = upcoming ? [] : boxSections(g);
    const mine =
      yours.length > 0 ? (
        <Section title="Your players">
          <View>
            {yours.map((row, i) => (
              <View key={row.player.id}>
                <Line />
                <Mine
                  row={row}
                  game={g}
                  number={numberOf(row.player)}
                  season={previews[i] ?? null}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null;
    const periods = g.periodScores?.length ? <Periods game={g} /> : null;
    body = (
      <>
        <Score game={g} />
        <View
          style={{
            paddingHorizontal: gutter,
            paddingTop: space.xl,
            gap: space.xxl,
          }}
        >
          {wide && mine && periods ? (
            <View style={{ flexDirection: 'row', gap: 48 }}>
              <View style={{ flex: 1 }}>{mine}</View>
              <View style={{ flex: 1 }}>{periods}</View>
            </View>
          ) : (
            <>
              {mine}
              {periods}
            </>
          )}
          {sections.length > 0 ? (
            <BoxScore game={g} />
          ) : (
            <Section title="Box score">
              <Txt c="muted">No box score yet. It comes a few minutes after the final.</Txt>
            </Section>
          )}
        </View>
      </>
    );
  } else if (id === null || (q.error instanceof ApiError && q.error.status === 404)) {
    // Trying again can't make the game exist.
    body = (
      <EmptyRail text="No such game." heading>
        <Button label="Go to last night" onPress={goHome} />
      </EmptyRail>
    );
  } else {
    // Opened from the night, the day already holds the game: its score shows at once.
    const early = cachedGame(
      client
        .getQueryCache()
        .findAll({ queryKey: ['day'] })
        .map((entry) => entry.state as QueryState<DayResponse>),
      id,
    );
    // A paused query never errors: with nothing cached, offline on web reads as "can't reach".
    const failed = q.isError || q.fetchStatus === 'paused';
    if (early) titled = early;
    body = (
      <>
        {early ? <Score game={early} /> : null}
        <View style={{ paddingTop: early ? space.xl : 0 }}>
          {failed ? (
            <ErrorRail error={q.error} onRetry={() => void q.refetch()} heading={!early} />
          ) : (
            <LoadingRail count={2} />
          )}
        </View>
      </>
    );
  }

  const name = titled ? scoreText(titled) : null;
  return (
    <Page back title={name} {...(name ? { barTitle: name } : {})}>
      {body}
    </Page>
  );
}
