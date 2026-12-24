import Ionicons from '@expo/vector-icons/Ionicons';
import type { DayGameResponse } from '@our-players/shared';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { plateFits } from '../lib/game-page';
import { laidOut } from '../lib/laid-out';
import { placeText, recordText } from '../lib/standings';
import { teamName } from '../lib/team-names';
import { useTheme } from '../theme';
import { DotLine } from './dot-line';
import { Measure } from './measure';

type TeamScore = DayGameResponse['away'];

// The game page's score panel; Today's boxes use the slim strip in GameCard.
export function Plate({
  away,
  home,
  status,
  league,
  when,
}: {
  away: TeamScore;
  home: TeamScore;
  status: string;
  league: DayGameResponse['league'];
  when?: string;
}) {
  const t = useTheme();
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
  // its code's left edge, the home name ending at its code's right edge. When the two don't share a line
  // the home name takes the next one, still at the right, so a long word ("Timberwolves") never splits.
  // Its record and place from before the game wrap with it. A name that opens its team (the page lays the
  // link over the plate) has a ›; the home one hangs under the stripe, so the name still ends at its code's.
  const name = (team: TeamScore, end: boolean) => {
    const line = {
      ...meta,
      fontVariant: ['tabular-nums' as const],
      textAlign: end ? ('right' as const) : undefined,
    };
    const { standing } = team;
    return (
      <View
        style={{
          flexShrink: 1,
          alignItems: end ? 'flex-end' : 'flex-start',
          marginLeft: end ? 'auto' : undefined,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginRight: end && team.id ? -t.icon.inline : undefined,
          }}
        >
          <Text style={{ flexShrink: 1, ...line }}>{teamName(league, team.abbrev)}</Text>
          {team.id ? (
            <Ionicons name="chevron-forward" size={t.icon.inline} color={t.colors.onPlateMuted} />
          ) : null}
        </View>
        {standing ? <Text style={line}>{recordText(standing)}</Text> : null}
        {standing?.place ? <Text style={line}>{placeText(standing.place)}</Text> : null}
      </View>
    );
  };
  const content = (
    <>
      <View>
        <View
          onLayout={on('row')}
          style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}
        >
          {side(a, false)}
          {inline ? center : null}
          {side(h, true)}
        </View>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: t.space.md,
            paddingHorizontal: t.layout.stripe + t.space.sm,
          }}
        >
          {name(away, false)}
          {name(home, true)}
        </View>
      </View>
      {inline ? (
        when ? (
          <DotLine text={when} center style={meta} />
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
    <View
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
  );
}
