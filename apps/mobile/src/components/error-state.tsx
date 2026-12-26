import { Text, View } from 'react-native';
import { errorMessage } from '../lib/errors';
import { useTheme } from '../theme';
import { PageMessage } from './day-message';
import { TonalButton } from './tonal-button';

// Inside a box (Search's favorites, Settings' countries): the message and Try again at the box's own padding.
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useTheme();
  return (
    // Left-aligned like every other box's content.
    <View style={{ gap: t.space.md, alignItems: 'flex-start' }}>
      <Text style={{ color: t.colors.text, ...t.type.body }}>{errorMessage(error)}</Text>
      <TonalButton label="Try again" onPress={onRetry} />
    </View>
  );
}

// A screen the error leaves empty (Today, a player, a game, the root ErrorBoundary): printed on the page.
export function ErrorPage({
  message,
  onRetry,
  bottom,
  section,
}: {
  message: string;
  onRetry: () => void;
  bottom?: number;
  section?: boolean;
}) {
  return (
    <PageMessage
      text={message}
      actions={[{ label: 'Try again', onPress: onRetry }]}
      bottom={bottom}
      section={section}
    />
  );
}
