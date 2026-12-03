import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { laidOut } from '../lib/laid-out';
import { namesShown, type TonightRow } from '../lib/tonight';
import { pressTint, useTheme } from '../theme';
import { Caption } from './caption';
import { SectionHeading } from './card';
import { TeamStripe } from './matchup';
import { Measure } from './measure';

const joined = (names: string[], k: number) => names.slice(0, k).join(' · ');

// Who plays tonight, printed on the page under last night's lines: a row per side with your players,
// their names first (one line, "+N" for those cut), the team's line under them and the start time at the
// right edge. `more` games past the cap send the pager to tonight, as a dock day does.
export function Tonight({
  rows,
  more,
  moreLabel,
  onMore,
}: {
  rows: TonightRow[];
  more: number;
  moreLabel: string;
  onMore: () => void;
}) {
  const t = useTheme();
  // A row's press tint reaches past the text by space.sm, as Other games' tiles do; the content stays
  // on the heading's text edge, and the stripe's own margin is taken back so it starts there too.
  const reach = { marginHorizontal: -t.space.sm, paddingHorizontal: t.space.sm } as const;
  const rule = <View style={{ height: t.layout.hairline, backgroundColor: t.colors.rule }} />;
  const moreText = `${more} more ${more === 1 ? 'game' : 'games'} tonight`;
  // A big country's names stay one line: the whole names that fit the line's laid-out width (not the
  // window's, which a zoomed web page doesn't shrink), then "+N" for the rest. Every name list and "+N"
  // a row may show is measured unwrapped below, keyed by its text.
  const [rooms, setRooms] = useState<Record<string, number>>({});
  const [widths, setWidths] = useState<Record<string, number>>({});
  const names = new Set(rows.flatMap((r) => r.names.map((_, i) => joined(r.names, i + 1))));
  const plus = new Set(rows.flatMap((r) => r.names.slice(1).map((_, i) => `+${i + 1}`)));
  const measured = (text: string) =>
    laidOut(({ width: v }) => setWidths((p) => (p[text] === v ? p : { ...p, [text]: v })));
  const moreStyle = {
    flexShrink: 0,
    color: t.colors.textMuted,
    fontVariant: ['tabular-nums' as const],
    ...t.type.body,
  };
  return (
    // Today's column puts space.md before it.
    <View style={{ marginTop: t.space.xl - t.space.md, gap: t.space.sm }}>
      <SectionHeading title="Tonight" />
      <View style={{ paddingHorizontal: t.space.xs }}>
        {rows.map((r, i) => {
          const key = `${r.gameId}-${r.side}`;
          const count = r.names.length;
          const shown = namesShown(
            count,
            rooms[key] ?? null,
            (k) => widths[joined(r.names, k)],
            (n) => widths[`+${n}`],
            t.space.xs,
          );
          return (
            <Fragment key={key}>
              {i > 0 ? rule : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={r.label}
                onPress={() => router.push(`/game/${r.gameId}`)}
                style={(state) => ({
                  ...reach,
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: t.space.sm,
                  minHeight: t.layout.target,
                  paddingVertical: t.space.sm,
                  borderRadius: t.radius.control,
                  backgroundColor: pressTint(t, state),
                })}
              >
                <View
                  style={{
                    alignSelf: 'stretch',
                    flexDirection: 'row',
                    marginLeft: -t.space.xs / 2,
                  }}
                >
                  <TeamStripe league={r.league} abbrev={r.team} />
                </View>
                <View style={{ flex: 1, flexShrink: 1 }}>
                  {/* One line; a lone name too long for it ellipsizes. */}
                  <View
                    onLayout={laidOut(({ width: v }) =>
                      setRooms((p) => (p[key] === v ? p : { ...p, [key]: v })),
                    )}
                    style={{ flexDirection: 'row', gap: t.space.xs }}
                  >
                    <Text
                      numberOfLines={1}
                      style={{
                        flexShrink: 1,
                        minWidth: 0,
                        color: t.colors.text,
                        ...t.type.bodyStrong,
                      }}
                    >
                      {joined(r.names, shown)}
                    </Text>
                    {shown < count ? <Text style={moreStyle}>{`+${count - shown}`}</Text> : null}
                  </View>
                  <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>
                    {`${r.team} ${r.line}`}
                  </Text>
                </View>
                <View style={{ flexShrink: 0, alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      color: t.colors.text,
                      fontVariant: ['tabular-nums'],
                      ...t.type.bodyStrong,
                    }}
                  >
                    {r.status}
                  </Text>
                  <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{r.league}</Text>
                </View>
              </Pressable>
            </Fragment>
          );
        })}
        {more > 0 ? (
          <>
            {rule}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${moreText}, show ${moreLabel}`}
              onPress={onMore}
              style={(state) => ({
                ...reach,
                minHeight: t.layout.target,
                justifyContent: 'center',
                borderRadius: t.radius.control,
                backgroundColor: pressTint(t, state),
              })}
            >
              <Text style={{ color: t.colors.textMuted, ...t.type.body }}>{moreText}</Text>
            </Pressable>
          </>
        ) : null}
        <View style={{ paddingTop: t.space.xs }}>
          <Caption>Start times are in your time zone.</Caption>
        </View>
      </View>
      <Measure>
        {[...names].map((text) => (
          <Text key={text} onLayout={measured(text)} style={t.type.bodyStrong}>
            {text}
          </Text>
        ))}
        {[...plus].map((text) => (
          <Text key={text} onLayout={measured(text)} style={moreStyle}>
            {text}
          </Text>
        ))}
      </Measure>
    </View>
  );
}
