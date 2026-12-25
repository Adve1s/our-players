import {
  ApiError,
  type BoxScoreRow,
  type DayGameResponse,
  type DayResponse,
  type GameResponse,
  localDate,
  type SeasonStatsEntry,
} from '@our-players/shared';
import { type QueryState, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useGame, useLastGames, useOnline } from '../../api/queries';
import { useNightSeasons } from '../../api/use-night';
import { boxNote, pageId, rowLabel, scoreText, shortName, statusLabel } from '../../lib/format';
import { boxSections, cachedGame, periodTable, periodTableLabel } from '../../lib/game-page';
import { glow, glowWords } from '../../lib/glow';
import { seriesLine, spokenSeries } from '../../lib/playoffs';
import { feat, whyNot } from '../../lib/rail';
import { LAST_GAMES_MAX, logDay } from '../../lib/search-line';
import { cardPreviews, type Preview } from '../../lib/season-preview';
import { localHour, toneAt } from '../../lib/sky';
import { gamePlace, recordText, shownStanding, teamLinkLabel } from '../../lib/standings';
import { boxGroups, columns, values } from '../../lib/stat-table';
import { teamName, withTeamNames } from '../../lib/team-names';
import { usePrefs } from '../../state/prefs-store';
import { useColors, useRoom } from '../../theme';
import { space } from '../../tokens';
import { Button, Tap } from '../../ui/button';
import { goHome } from '../../ui/capsule';
import { Page, Section, useGutter } from '../../ui/page';
import { Planet } from '../../ui/planet';
import { Star, starSize } from '../../ui/star';
import { Empty, Failed, LoadingSky } from '../../ui/states';
import { Table } from '../../ui/table';
import { Txt } from '../../ui/text';

type AnyGame = GameResponse | DayGameResponse;
const SIDES = ['away', 'home'] as const;

// Two planets met: each side comes in from its edge of the sky, the score between them.
function Score({ game }: { game: AnyGame }) {
  const { width, wide, tight } = useRoom();
  const gutter = useGutter();
  const status = statusLabel(game);
  const when = logDay(game.gameDate, localDate(new Date()));
  const series = seriesLine(game);
  const size = Math.round(Math.min(wide ? 330 : 230, width * 0.52));
  const scored = game.away.score !== null && game.home.score !== null;
  const label = [game.league, scoreText(withTeamNames(game)), status, spokenSeries(game), when]
    .filter(Boolean)
    .join(', ');
  const lost = (side: 'away' | 'home') => {
    const own = game[side].score;
    const other = game[side === 'away' ? 'home' : 'away'].score;
    return game.status === 'FINAL' && own !== null && other !== null && own < other;
  };
  // Three digits a side: smaller figures, and the planets stand further out, so they never meet.
  const long = Math.max(game.away.score ?? 0, game.home.score ?? 0) > 99;
  const digits = Math.min(wide ? 104 : 74, width * (long ? 0.135 : 0.17));
  // On a phone the planets are half out of the picture; a desktop has room for them whole.
  const inset = wide ? Math.max(gutter, width / 2 - 560) : -size * (long ? 0.64 : 0.52);
  return (
    <View>
      {/* One heading for the page, read as one line; the drawings and figures under it are its picture. */}
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}
        {...{ 'aria-level': 1 }}
      >
        <View aria-hidden style={{ height: size + 2, overflow: 'hidden' }}>
          <View style={{ position: 'absolute', left: inset, top: 0 }}>
            <Planet league={game.league} abbrev={game.away.abbrev} size={size} />
          </View>
          <View style={{ position: 'absolute', right: inset, top: 0 }}>
            <Planet league={game.league} abbrev={game.home.abbrev} size={size} />
          </View>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            {scored ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 44 : 14 }}>
                {SIDES.map((side) => (
                  <Txt
                    key={side}
                    v="title"
                    c={lost(side) ? 'muted' : 'ink'}
                    num
                    maxFontSizeMultiplier={1}
                    style={{ fontSize: digits, lineHeight: digits * 1.2 }}
                  >
                    {game[side].score}
                  </Txt>
                ))}
              </View>
            ) : null}
            <Txt
              v={scored ? 'strong' : 'title'}
              c={game.status === 'LIVE' ? 'horn' : 'ink'}
              num
              maxFontSizeMultiplier={1.4}
              style={{ textAlign: 'center' }}
            >
              {status}
            </Txt>
            <Txt v="small" c="muted" maxFontSizeMultiplier={1.4} style={{ textAlign: 'center' }}>
              {when}
            </Txt>
          </View>
        </View>
        {series ? (
          <Txt aria-hidden style={{ textAlign: 'center', paddingTop: space.sm }}>
            {series}
          </Txt>
        ) : null}
      </View>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: wide ? inset : gutter,
          paddingTop: space.sm,
        }}
      >
        {SIDES.map((side) => {
          const standing = shownStanding(game, side);
          const team = { ...game[side], standing };
          const place = gamePlace(game.league, standing);
          const right = side === 'home';
          const textAlign = right ? 'right' : 'left';
          const inner = (
            <>
              <Txt v="sub" c={team.id ? 'paint' : 'ink'} style={{ textAlign }}>
                {teamName(game.league, team.abbrev)}
              </Txt>
              {standing ? (
                <Txt v="small" c="muted" num style={{ textAlign }}>
                  {[recordText(standing), place].filter(Boolean).join(', ')}
                </Txt>
              ) : null}
            </>
          );
          const box = {
            width: tight ? ('49%' as const) : ('46%' as const),
            minHeight: 56,
            alignItems: right ? ('flex-end' as const) : ('flex-start' as const),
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
                <Planet league={game.league} abbrev={r.abbrev} size={20} />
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

// One of yours in this game: his star, what he did, and his whole line spelled out in labelled figures.
function Mine({
  row,
  game,
  seasons,
  season,
  favorite,
}: {
  row: BoxScoreRow;
  game: GameResponse;
  // His own seasons, once they are in: what this night is held against.
  seasons: SeasonStatsEntry[] | undefined;
  season: Preview;
  favorite: boolean;
}) {
  const { tight } = useRoom();
  const { player } = row;
  const { abbrev } = game[row.side];
  const line = row.type === 'line' ? row.line : null;
  const bright = row.type === 'line' ? glow({ ...row, game }, seasons) : 0;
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
        <View key={cell.label} style={{ minWidth: 60, paddingRight: space.sm }}>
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
      accessibilityLabel={`${rowLabel(row, game.status, teamName(game.league, abbrev))}${line ? `, ${glowWords(bright)}` : ''}${form ? `, ${form.label}` : ''}, open player`}
      onPress={() => router.push(`/player/${player.id}`)}
      style={{
        flexDirection: 'row',
        flexWrap: tight ? 'wrap' : 'nowrap',
        gap: space.md,
        paddingVertical: space.md,
        borderRadius: 0,
      }}
    >
      {tight ? null : (
        <View style={{ width: 48, alignItems: 'center' }}>
          <Star
            glow={bright}
            size={line ? starSize(bright, 0.95) : 40}
            gold={favorite}
            hollow={!line}
          />
        </View>
      )}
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
  const online = useOnline();
  const ids = yours.filter((r) => r.type === 'line').map((r) => r.player.id);
  const asked = ids.length > LAST_GAMES_MAX ? [] : ids;
  const pages = useLastGames(asked, online);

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
                <Mine
                  row={row}
                  game={g}
                  seasons={pages[asked.indexOf(row.player.id)]?.data?.seasonStats}
                  favorite={favorites.includes(row.player.id)}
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
      <Empty text="No such game." heading>
        <Button label="Go to last night" onPress={goHome} />
      </Empty>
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
            <Failed error={q.error} onRetry={() => void q.refetch()} heading={!early} />
          ) : (
            <LoadingSky />
          )}
        </View>
      </>
    );
  }

  const name = titled ? scoreText(titled) : null;
  return (
    <Page
      back
      // The sky of the hour it began.
      tone={titled ? toneAt(localHour(titled.startTimeUtc)) : 'night'}
      title={name}
      {...(name ? { barTitle: name } : {})}
    >
      {body}
    </Page>
  );
}
