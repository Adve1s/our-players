import { router } from 'expo-router';
import { Fragment } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { TonightRow } from '../lib/tonight';
import { pressTint, useTheme } from '../theme';
import { Caption } from './caption';
import { SectionHeading } from './card';
import { TeamStripe } from './matchup';

// Who plays tonight, printed on the page under last night's lines: a row per side with your players,
// their names first, the team's line under them and the start time at the right edge. `more` games past
// the cap send the pager to tonight, as a dock day does.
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
  return (
    // Today's column puts space.md before it.
    <View style={{ marginTop: t.space.xl - t.space.md, gap: t.space.sm }}>
      <SectionHeading title="Tonight" />
      <View style={{ paddingHorizontal: t.space.xs }}>
        {rows.map((r, i) => (
          <Fragment key={`${r.gameId}-${r.side}`}>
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
                style={{ alignSelf: 'stretch', flexDirection: 'row', marginLeft: -t.space.xs / 2 }}
              >
                <TeamStripe league={r.league} abbrev={r.team} />
              </View>
              <View style={{ flex: 1, flexShrink: 1 }}>
                {/* Whole names as wrap items, the dot kept with the name before it, so a line breaks
                    between names; a name too long for a line alone breaks at its own space. */}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: t.space.xs }}>
                  {r.names.map((name, ni) => (
                    <Text
                      key={name}
                      style={{
                        flexShrink: 1,
                        maxWidth: '100%',
                        color: t.colors.text,
                        ...t.type.bodyStrong,
                      }}
                    >
                      {ni < r.names.length - 1 ? `${name} ·` : name}
                    </Text>
                  ))}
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
        ))}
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
    </View>
  );
}
