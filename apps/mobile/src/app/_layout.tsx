import Ionicons from '@expo/vector-icons/Ionicons';
import { Jost_400Regular } from '@expo-google-fonts/jost/400Regular';
import { Jost_500Medium } from '@expo-google-fonts/jost/500Medium';
import { Jost_600SemiBold } from '@expo-google-fonts/jost/600SemiBold';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  type ErrorBoundaryProps,
  Stack,
  ThemeProvider,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { retryQuery } from '../api/queries';
import { usePrefs } from '../state/prefs-store';
import { useColors, useDark, useReducedMotion } from '../theme';
import { FONTS } from '../tokens';
import { Button } from '../ui/button';
import { Capsule } from '../ui/capsule';
import { Empty } from '../ui/states';

// shortcut: the cache lives in memory only, so a cold start offline shows the error; persist it
// when the v2 revisit item (offline after restart) comes up.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: retryQuery, staleTime: 5 * 60_000 } },
});

// Web already refetches on visibilitychange; native needs AppState, so coming back to the app in
// the morning refetches stale meta and moves to the new latest night.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const sub = AppState.addEventListener('change', (status) => setFocused(status === 'active'));
    return () => sub.remove();
  });
}

// A deep-linked page gets the nights beneath it, so Back lands on /.
export const unstable_settings = { anchor: 'index' };

// Until the stored prefs are in, queries would go out with the defaults and then again.
function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => usePrefs.persist.hasHydrated());
  useEffect(() => {
    const unsubscribe = usePrefs.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(usePrefs.persist.hasHydrated());
    return unsubscribe;
  }, []);
  return hydrated;
}

export default function RootLayout() {
  const c = useColors();
  const dark = useDark();
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({
    [FONTS.text]: Jost_400Regular,
    [FONTS.strong]: Jost_600SemiBold,
    [FONTS.block]: Jost_500Medium,
    ...Ionicons.font,
  });
  // A font error falls back to the system font rather than a blank app.
  if (!hydrated || (!fontsLoaded && !fontError)) return null;

  const base = dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      primary: c.paint,
      background: c.wall,
      card: c.panel,
      text: c.ink,
      border: c.line,
      notification: c.horn,
    },
  };
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={{ flex: 1, backgroundColor: c.wall }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: c.wall },
              animation: reduced ? 'none' : 'fade',
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="standings" />
            <Stack.Screen name="search" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="player/[id]" />
            <Stack.Screen name="game/[id]" />
            <Stack.Screen name="team/[id]" />
            <Stack.Screen name="install" />
          </Stack>
          <Capsule />
        </View>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// Replaces the whole layout, so no navigation or query context here; error.message is never shown.
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const c = useColors();
  return (
    <View style={{ flex: 1, paddingTop: 80, backgroundColor: c.wall }}>
      <Empty text="Something went wrong." heading>
        <Button label="Try again" onPress={() => void retry()} />
      </Empty>
    </View>
  );
}
