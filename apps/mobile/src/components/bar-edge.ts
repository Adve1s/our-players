import { useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

// The stack bar's edge (web's hairline, Android's lifted bar) shows only while content is scrolled
// under it, so a page at rest keeps the flat bar.
export function useBarEdge() {
  const [edge, setEdge] = useState(false);
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setEdge(e.nativeEvent.contentOffset.y > 0);
  return { edge, onScroll };
}
