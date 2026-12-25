import Ionicons from '@expo/vector-icons/Ionicons';
// Per-weight imports, so the unused italics stay out of the bundle.
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  type ErrorBoundaryProps,
  Stack,
  ThemeProvider,
} from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Platform, Text, View } from 'react-native';
import { retryQuery } from '../api/queries';
import { BackButton } from '../components/back-button';
import { ErrorPage } from '../components/error-state';
import { HomeButton } from '../components/home-button';
import { usePrefs } from '../state/prefs-store';
import { useHeaderInset, useReducedMotion, useTheme } from '../theme';
import { FONTS } from '../tokens';

// shortcut: the cache lives in memory only, so a cold start offline shows the error; persist it
// when the v2 revisit item (offline after restart) comes up.
const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: retryQuery, staleTime: 5 * 60_000 } },
});

// Web already refetches on visibilitychange; native needs AppState, so coming back to the app in
// the morning refetches stale meta and moves Today to the new latest day.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const sub = AppState.addEventListener('change', (status) => setFocused(status === 'active'));
    return () => sub.remove();
  });
}

// A deep-linked page (/player/…, /search, /settings) gets Today beneath it, so Back lands on /.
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
  const t = useTheme();
  const hydrated = useHydrated();
  const reduced = useReducedMotion();
  const inset = useHeaderInset();
  const [fontsLoaded, fontError] = useFonts({
    [FONTS.regular]: InstrumentSans_400Regular,
    [FONTS.medium]: InstrumentSans_500Medium,
    [FONTS.semiBold]: InstrumentSans_600SemiBold,
    [FONTS.bold]: InstrumentSans_700Bold,
    [FONTS.numeral]: require('../../assets/fonts/InstrumentSansCondensed-Bold.ttf'),
    ...Ionicons.font,
  });
  // A font error falls back to the system font rather than a blank app.
  if (!hydrated || (!fontsLoaded && !fontError)) return null;

  // Settings, Standings and Install name themselves in the back bar, beside the arrow: the page's heading, on
  // Android too (a native toolbar title isn't one).
  const barTitle = (text: string) => () => (
    <Text accessibilityRole="header" style={{ color: t.colors.text, ...t.type.heading }}>
      {text}
    </Text>
  );
  const base = t.dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: {
      primary: t.colors.accent,
      background: t.colors.background,
      card: t.colors.surface,
      text: t.colors.text,
      border: t.colors.border,
      notification: t.colors.danger,
    },
  };

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={navTheme}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: t.colors.background },
            headerShadowVisible: false,
            headerTintColor: t.colors.text,
            headerTitleStyle: t.type.heading,
            contentStyle: { backgroundColor: t.colors.background },
            // The screen below is Today, titled "index"; "Back" makes the label "Go back".
            headerBackTitle: 'Back',
            // Web's default Back is a 30 px link: Search's 48 dp button instead, the glyph where it was (in
            // the content column on a wide window).
            // Android keeps the toolbar's own, already 56 dp wide and as tall as the bar.
            headerLeft: () => (
              <View style={{ flexDirection: 'row' }}>
                {Platform.OS === 'web' ? <BackButton glyphX={inset + t.space.lg} /> : null}
                <HomeButton />
              </View>
            ),
            // Web's bar reckons with one button before the title; the title takes the room that is left (the
            // score at 200% zoom). Not in the native stack's types, whose platforms ignore it.
            ...{ headerTitleContainerStyle: { flexShrink: 1 } },
            // Android drops its back arrow for a headerLeft (Home) unless this forces it. The web header
            // ignores it.
            headerBackVisible: true,
            // Web never animates a push; Android's slide is dropped under reduced motion.
            animation: reduced ? 'none' : 'default',
          }}
        >
          {/* Today and Search draw their own top row (Search: Back and the field). */}
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="search" options={{ title: 'Search', headerShown: false }} />
          <Stack.Screen
            name="settings"
            options={{ title: 'Settings', headerTitle: barTitle('Settings') }}
          />
          <Stack.Screen
            name="standings"
            options={{ title: 'Standings', headerTitle: barTitle('Standings') }}
          />
          {/* The bar shows no title in any state: the page's hero or plate is its heading. Each page
              names the web tab with expo-router/head. */}
          <Stack.Screen name="player/[id]" options={{ title: 'Player', headerTitle: '' }} />
          <Stack.Screen name="game/[id]" options={{ title: 'Game', headerTitle: '' }} />
          <Stack.Screen name="team/[id]" options={{ title: 'Team', headerTitle: '' }} />
          <Stack.Screen name="series" options={{ title: 'Series', headerTitle: '' }} />
          <Stack.Screen
            name="install"
            options={{ title: 'Add to Home Screen', headerTitle: barTitle('Add to Home Screen') }}
          />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// Replaces the whole layout, so no navigation or query context here; error.message is never shown.
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <ErrorPage message="Something went wrong" onRetry={() => void retry()} />
    </View>
  );
}
