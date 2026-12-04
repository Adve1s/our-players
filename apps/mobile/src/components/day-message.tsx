import Head from 'expo-router/head';
import { Text, View } from 'react-native';
import { messageParts } from '../lib/errors';
import { useTheme } from '../theme';
import { SectionHeading } from './card';
import { TonalButton } from './tonal-button';

type Action = { label: string; onPress: () => void };

// A message and its buttons, for inside a box: Settings' countries error, Search's favorites error.
export function Message({ text, actions = [] }: { text: string; actions?: Action[] }) {
  const t = useTheme();
  return (
    // Left-aligned like every other box's content.
    <View style={{ gap: t.space.md, alignItems: 'flex-start' }}>
      <Text style={{ color: t.colors.text, ...t.type.body }}>{text}</Text>
      {actions.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
          {actions.map((a) => (
            <TonalButton key={a.label} label={a.label} onPress={a.onPress} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// A screen with nothing else to show (an error, a game or player that doesn't exist), printed on the
// page as Today's empty day is: the first sentence as a heading (an h2, the h1 when it is the whole
// page), the rest a muted line, then the buttons.
export function FlatMessage({
  text,
  actions = [],
  level,
}: {
  text: string;
  actions?: Action[];
  level?: 1 | 2;
}) {
  const t = useTheme();
  const { title, text: rest } = messageParts(text);
  return (
    <View style={{ gap: t.space.md }}>
      <View style={{ gap: t.space.xs }}>
        <SectionHeading title={title} level={level} />
        {rest ? (
          <Text
            style={{ paddingHorizontal: t.space.xs, color: t.colors.textMuted, ...t.type.body }}
          >
            {rest}
          </Text>
        ) : null}
      </View>
      {actions.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
          {actions.map((a) => (
            <TonalButton key={a.label} label={a.label} onPress={a.onPress} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

// FlatMessage at the page's padding, where the first box would sit, so every such state has one geometry.
// When it is all the page says, its heading is the h1 and names the web tab (mounted after the page's own
// Head, so it wins). `section`: a page that keeps its own h1 and tab title (Today's error under its
// title) gets an h2 and no Head. `bottom`: a stack screen's navigation bar inset (Today's dock or list
// already clears it there).
export function PageMessage({
  text,
  actions,
  bottom = 0,
  section = false,
}: {
  text: string;
  actions?: Action[];
  bottom?: number;
  section?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={[t.column, { padding: t.layout.gutter, paddingBottom: t.layout.gutter + bottom }]}>
      {section ? null : (
        <Head>
          <title>{`${messageParts(text).title} · Our Players`}</title>
        </Head>
      )}
      <FlatMessage text={text} actions={actions} level={section ? 2 : 1} />
    </View>
  );
}
