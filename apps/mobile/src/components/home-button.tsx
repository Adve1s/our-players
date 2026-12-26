import { router } from 'expo-router';
import { IconButton } from './icon-button';

// Home in one tap however deep the pages go (standings › team › player › game › …). It closes them all, so Today is
// as you left it, on its day; a page with nothing under it is replaced.
export const goHome = () => (router.canDismiss() ? router.dismissAll() : router.replace('/'));

// Beside Back in the stack's bar, the same place on every page.
export const HomeButton = () => (
  <IconButton icon="home-outline" label="Go to Today" onPress={goHome} />
);
