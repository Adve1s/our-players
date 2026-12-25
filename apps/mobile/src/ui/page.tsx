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
import { space, type Tone } from '../tokens';
import { IconButton } from './button';
import { CAPSULE_ROOM, goHome } from './capsule';
import { Band } from './sky';
import { Heading, Txt } from './text';

const PAGE_MAX = 1120;
// How far words stand from the window's edge; the skies run to the edge itself.
export const useGutter = () => {
  const { width, wide } = useRoom();
  if (!wide) return width < 360 ? space.md : 22;
  return Math.max(40, Math.round((width - PAGE_MAX) / 2));
};

type Props = {
  // The web tab's name; null is the app's own.
  title: string | null;
  // The sky the page begins in, and the one it ends in when that is another.
  tone?: Tone;
  end?: Tone;
  back?: boolean;
  bar?: ReactNode;
  // Stands in the bar once the page's own heading has scrolled away.
  barTitle?: string;
  children: ReactNode;
  refresh?: { refreshing: boolean; onRefresh: () => void };
  scrollRef?: Ref<ScrollViewInstance>;
  onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void;
  onLayout?: (e: LayoutChangeEvent) => void;
};

export function Page({ tone = 'day', ...props }: Props) {
  return (
    <Band tone={tone} style={{ flex: 1 }}>
      <Frame {...props} />
    </Band>
  );
}

function Frame({
  title,
  end,
  back = false,
  bar,
  barTitle,
  children,
  refresh,
  scrollRef,
  onScroll,
  onLayout,
}: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const gutter = useGutter();
  const [past, setPast] = useState(false);
  const foot = <View style={{ flexGrow: 1, minHeight: CAPSULE_ROOM + insets.bottom }} />;
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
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
        contentContainerStyle={{ flexGrow: 1 }}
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
      >
        {children}
        {end ? (
          <Band tone={end} style={{ flexGrow: 1 }}>
            {foot}
          </Band>
        ) : (
          foot
        )}
      </ScrollView>
    </View>
  );
}

export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string | null;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: space.md }}>
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          columnGap: space.md,
        }}
      >
        <Heading>{title}</Heading>
        {aside ? <Txt c="muted">{aside}</Txt> : null}
      </View>
      {children}
    </View>
  );
}

export function Line() {
  const c = useColors();
  return <View style={{ height: 1, backgroundColor: c.line }} />;
}

export function PageTitle({ children }: { children: string }) {
  const gutter = useGutter();
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.xxl, paddingBottom: space.lg }}>
      <Heading level={1} v="title">
        {children}
      </Heading>
    </View>
  );
}
