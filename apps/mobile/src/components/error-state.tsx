import { errorMessage } from '../lib/errors';
import { Message, PageMessage } from './day-message';

// Inside a box (Search's favorites, Settings' countries): the message and Try again at the box's own padding.
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <Message text={errorMessage(error)} actions={[{ label: 'Try again', onPress: onRetry }]} />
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
