import { router } from 'expo-router';
import Head from 'expo-router/head';
import { type ReactNode, type Ref, useState } from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  RefreshControl,
  ScrollView,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors, useRoom } from '../theme';
import { space } from '../tokens';
import { IconButton } from './button';
import { goHome } from './nav';
import { Heading, Txt } from './text';

// How far text stands from the window's edge; rails and planks run to the edge itself.
export const useGutter = () => {
  const { width, wide } = useRoom();
  if (!wide) return width < 360 ? space.md : 20;
  // On a very wide window the columns stop growing and stand in the middle.
  return Math.max(space.xxl, Math.round((width - PAGE_MAX) / 2));
};
const PAGE_MAX = 1200;

// The frame of every page: the window's title, an optional bar, and the scroll under it.
export function Page({
  title,
  back = false,
  bar,
  barTitle,
  children,
  refresh,
  scrollRef,
  onScroll,
  onLayout,
  handlers,
}: {
  // The web tab's name; null is the app's own.
  title: string | null;
  back?: boolean;
  // At the bar's right end.
  bar?: ReactNode;
  // Stands in the bar once the page's own heading has scrolled away.
  barTitle?: string;
  children: ReactNode;
  refresh?: { refreshing: boolean; onRefresh: () => void };
  scrollRef?: Ref<ScrollViewInstance>;
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout?: (e: LayoutChangeEvent) => void;
  handlers?: object;
}) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const gutter = useGutter();
  const [past, setPast] = useState(false);
  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: c.wall }}>
      <Head>
        <title>{title === null ? 'Our Players' : `${title} · Our Players`}</title>
      </Head>
      {back ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 52,
            paddingHorizontal: gutter - 12,
            borderBottomWidth: 1,
            borderBottomColor: past ? c.line : 'transparent',
          }}
        >
          <IconButton
            icon="arrow-back"
            label="Go back"
            onPress={() => (router.canGoBack() ? router.back() : goHome())}
          />
          <View style={{ flex: 1, paddingHorizontal: space.sm }}>
            {past && barTitle ? (
              // The page's heading already says it to a screen reader.
              <Txt v="strong" num aria-hidden numberOfLines={1}>
                {barTitle}
              </Txt>
            ) : null}
          </View>
          {bar}
        </View>
      ) : null}
      <ScrollView
        ref={scrollRef}
        onLayout={onLayout}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        onScroll={(e) => {
          setPast(e.nativeEvent.contentOffset.y > 150);
          onScroll?.(e);
        }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: space.xxl }}
        refreshControl={
          refresh ? (
            <RefreshControl
              {...refresh}
              colors={[c.paint]}
              tintColor={c.paint}
              progressBackgroundColor={c.panel}
            />
          ) : undefined
        }
        {...handlers}
      >
        {children}
      </ScrollView>
    </View>
  );
}

// A section of a page: its heading, an aside at the line's end, and what it holds.
export function Section({
  title,
  aside,
  children,
  level = 2,
}: {
  title: string;
  aside?: string | null;
  children: ReactNode;
  level?: 2 | 3;
}) {
  return (
    <View style={{ gap: space.sm }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          columnGap: space.md,
        }}
      >
        <Heading level={level} v={level === 2 ? 'heading' : 'sub'}>
          {title}
        </Heading>
        {aside ? (
          <Txt v="small" c="muted">
            {aside}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Line() {
  const c = useColors();
  return <View style={{ height: 1, backgroundColor: c.line }} />;
}

// The page's own heading for a place without a drawn hero.
export function PageTitle({ children, under }: { children: string; under?: ReactNode }) {
  const gutter = useGutter();
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.lg, paddingBottom: space.md }}>
      <Heading level={1} v="title">
        {children}
      </Heading>
      {under}
    </View>
  );
}
