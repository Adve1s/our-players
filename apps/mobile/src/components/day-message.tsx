import { Text, View } from 'react-native';
import { useTheme } from '../theme';
import { TonalButton } from './tonal-button';

type Action = { label: string; onPress: () => void };

// A message and its buttons, for inside a box: Search's and Settings' errors, every card below.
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

// The empty/info card for the day states; the wording comes from lib/day-message.
export function DayMessageCard({ text, actions }: { text: string; actions?: Action[] }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        padding: t.space.lg,
      }}
    >
      <Message text={text} actions={actions} />
    </View>
  );
}

// A screen with nothing else to show (an error, a game or player that doesn't exist): the card where
// the first box would sit, so every such state has one geometry.
// `bottom`: a stack screen's navigation bar inset (Today's dock or list already clears it there).
export function PageMessage({
  text,
  actions,
  bottom = 0,
}: {
  text: string;
  actions?: Action[];
  bottom?: number;
}) {
  const t = useTheme();
  return (
    <View style={[t.column, { padding: t.layout.gutter, paddingBottom: t.layout.gutter + bottom }]}>
      <DayMessageCard text={text} actions={actions} />
    </View>
  );
}
