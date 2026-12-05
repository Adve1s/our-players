import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

// Lays its children out unwrapped and unseen, each at its own width, so their onLayout reports what they
// need rather than the room they were given: as wide as the screen (nothing measured is wider), anchored
// right so it never widens the page, and the zero-height clip hides it. The children sit in an absolute
// box inside the clip: under a 0-high box Android measures text 0 px high, and `laidOut` drops that size.
export function Measure({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: 'absolute', right: 0, width, height: 0, overflow: 'hidden' }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width,
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
        }}
      >
        {children}
      </View>
    </View>
  );
}
