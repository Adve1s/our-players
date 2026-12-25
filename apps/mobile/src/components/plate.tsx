import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse } from '@our-players/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { type LayoutRectangle, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { linkAreas, nameBoxes, namesShareLine, plateFits } from '../lib/game-page';
import { laidOut } from '../lib/laid-out';
import { gamePlace, recordText, teamLinkLabel } from '../lib/standings';
import { teamName } from '../lib/team-names';
import { pressTint, useTheme } from '../theme';
import { DotLine } from './dot-line';
import { Measure } from './measure';

type TeamScore = DayGameResponse['away'];

// The game page's score panel, read as one heading (`label`); Today's boxes use the slim strip in GameCard.
// Each team's part of it opens the team: links laid over the panel and beside the heading, not inside it,
// since Android swallows a button inside an `accessible` parent.
export function Plate({
  away,
  home,
  status,
  league,
  when,
  series,
  label,
}: {
  away: TeamScore;
  home: TeamScore;
  status: string;
  league: DayGameResponse['league'];
  when?: string;
  // A playoff game's round, number and series score.
  series?: string | null;
  label: string;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const scoreType = t.type.scoreLarge;
  // What each part needs, measured unwrapped, and the row's width: when the scores, the status and
  // their gaps don't fit, the status takes the line under the scores, over the date (scores stay large).
  const [w, setW] = useState<Record<string, number>>({});
  const on = (key: string) =>
    laidOut(({ width: v }) => setW((p) => (p[key] === v ? p : { ...p, [key]: v })));
  const inline = plateFits(
    w.row ?? null,
    w.center ?? 0,
    ['awayAbbrev', 'awayScore', 'homeAbbrev', 'homeScore'].map((k) => w[k] ?? 0),
    t.space.sm,
  );
  // The panel's boxes that place the names, for the links.
  const [boxes, setBoxes] = useState<Record<string, LayoutRectangle>>({});
  const at = (key: string) =>
    laidOut((l) =>
      setBoxes((p) => {
        const o = p[key];
        return o?.x === l.x && o.y === l.y && o.width === l.width && o.height === l.height
          ? p
          : { ...p, [key]: l };
      }),
    );
  const nameInset = t.layout.stripe + t.space.sm;
  const placed =
    boxes.teams && boxes.names && boxes.away && boxes.home
      ? nameBoxes(boxes.teams, boxes.names, boxes.away, boxes.home, nameInset)
      : null;
  const sideBySide = namesShareLine(
    boxes.names ? boxes.names.width - 2 * nameInset : null,
    fontScale,
  );
  const areas = linkAreas(boxes.panel?.width ?? 0, placed?.away, placed?.home);
  // A tie or a game without scores leaves both bright.
  const muted = (own: number | null, other: number | null) =>
    own !== null && other !== null && own < other;
  const parts = (team: TeamScore, other: TeamScore, end: boolean) => {
    const abbrev = (
      <View style={{ flexDirection: end ? 'row-reverse' : 'row', gap: t.space.sm }}>
        <View
          style={{
            width: t.layout.stripe,
            borderRadius: t.radius.full,
            backgroundColor: t.teams[league][team.abbrev] ?? t.colors.border,
          }}
        />
        <Text style={{ color: t.colors.onPlate, ...t.type.heading }}>{team.abbrev}</Text>
      </View>
    );
    const score =
      team.score === null ? null : (
        <Text
          maxFontSizeMultiplier={t.layout.scoreMaxScale}
          style={{
            color: muted(team.score, other.score) ? t.colors.onPlateMuted : t.colors.onPlate,
            fontVariant: ['tabular-nums'],
            ...scoreType,
          }}
        >
          {team.score}
        </Text>
      );
    return { abbrev, score };
  };
  const side = ({ abbrev, score }: ReturnType<typeof parts>, end: boolean) => {
    // At large font scales the score wraps under the abbreviation instead of running into the status;
    // row-reverse keeps the home abbreviation first, so it stays on the top line, right-aligned.
    return (
      <View
        style={{
          flex: 1,
          minWidth: 0,
          flexDirection: end ? 'row-reverse' : 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: t.space.md,
        }}
      >
        {abbrev}
        {score}
      </View>
    );
  };
  const center = (
    <View style={{ alignItems: 'center' }}>
      {status ? (
        <Text style={{ color: t.colors.onPlate, ...t.type.bodyStrong }}>{status}</Text>
      ) : null}
      <Text style={{ color: t.colors.onPlateMuted, ...t.type.meta }}>{league}</Text>
    </View>
  );
  const a = parts(away, home, false);
  const h = parts(home, away, true);
  const meta = { color: t.colors.onPlateMuted, ...t.type.meta };
  // The teams in words under their codes (a fan following a player may not know "CBJ"): the away name at
  // its code's left edge, the home name ending at its code's right edge. Two long names take two lines each side
  // by side; where even their words have no room (a large font), the home name goes under the away one, still at
  // the right, so a long word ("Timberwolves") never splits.
  // Its record and place wrap with it. A name that opens its team (the page lays the
  // link over the plate) has a chevron at its outer end, mirrored as the sides are, hanging under the stripe so the
  // name keeps its code's edge.
  const name = (team: TeamScore, end: boolean) => {
    const line = {
      ...meta,
      fontVariant: ['tabular-nums' as const],
      textAlign: end ? ('right' as const) : undefined,
    };
    const { standing } = team;
    const place = gamePlace(league, standing);
    return (
      <View
        onLayout={at(end ? 'home' : 'away')}
        style={{
          flexShrink: 1,
          // On a line of its own the away name is its link's whole height; the home one's reaches the panel's end.
          minHeight: placed?.stacked && !end && team.id ? t.layout.target : undefined,
          alignItems: end ? 'flex-end' : 'flex-start',
          marginLeft: end ? 'auto' : undefined,
        }}
      >
        <View
          style={{
            flexDirection: end ? 'row' : 'row-reverse',
            alignItems: 'center',
            [end ? 'marginRight' : 'marginLeft']: team.id ? -t.icon.inline : undefined,
          }}
        >
          <Text style={{ flexShrink: 1, ...line }}>{teamName(league, team.abbrev)}</Text>
          {team.id ? (
            <Ionicons
              name={end ? 'chevron-forward' : 'chevron-back'}
              size={t.icon.inline}
              color={t.colors.onPlateMuted}
            />
          ) : null}
        </View>
        {standing ? <Text style={line}>{recordText(standing)}</Text> : null}
        {place ? <Text style={line}>{place}</Text> : null}
      </View>
    );
  };
  const content = (
    <>
      <View onLayout={at('teams')}>
        <View
          onLayout={on('row')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}
        >
          {side(a, false)}
          {inline ? center : null}
          {side(h, true)}
        </View>
        <View
          onLayout={at('names')}
          style={{
            flexDirection: 'row',
            flexWrap: sideBySide ? 'nowrap' : 'wrap',
            columnGap: t.space.md,
            paddingHorizontal: nameInset,
          }}
        >
          {name(away, false)}
          {name(home, true)}
        </View>
      </View>
      {inline ? (
        when || series ? (
          <View>
            {series ? <DotLine text={series} center style={meta} /> : null}
            {when ? <DotLine text={when} center style={meta} /> : null}
          </View>
        ) : null
      ) : (
        // The date on its own line: a wrapped "Final/OT · NBA" would sit off-centre by its hidden dot.
        <View>
          <DotLine
            text={[status, league].filter(Boolean).join(' · ')}
            center
            lead={status ? { color: t.colors.onPlate, ...t.type.bodyStrong } : undefined}
            style={meta}
          />
          {series ? <DotLine text={series} center style={meta} /> : null}
          {when ? <DotLine text={when} center style={meta} /> : null}
        </View>
      )}
      <Measure>
        <View onLayout={on('awayAbbrev')}>{a.abbrev}</View>
        <View onLayout={on('awayScore')}>{a.score}</View>
        <View onLayout={on('homeAbbrev')}>{h.abbrev}</View>
        <View onLayout={on('homeScore')}>{h.score}</View>
        <View onLayout={on('center')}>{center}</View>
      </Measure>
    </>
  );
  return (
    <>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={label}
        onLayout={at('panel')}
        style={{
          backgroundColor: t.colors.plate,
          paddingHorizontal: t.space.lg,
          paddingVertical: t.space.sm,
          minHeight: t.layout.target,
          justifyContent: 'center',
          gap: t.space.sm,
        }}
      >
        {content}
      </View>
      {(['away', 'home'] as const).map((side) => {
        const team = side === 'away' ? away : home;
        return team.id ? (
          <Pressable
            key={side}
            accessibilityRole="link"
            accessibilityLabel={teamLinkLabel(league, team)}
            onPress={() => router.push(`/team/${team.id}`)}
            style={(state) => ({
              position: 'absolute',
              ...areas[side],
              backgroundColor: pressTint(t, state),
            })}
          />
        ) : null;
      })}
    </>
  );
}
