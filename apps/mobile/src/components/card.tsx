import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { type Theme, useTheme } from '../theme';

// Every section title sits above its box, never inside it.
export function SectionHeading({
  title,
  aside,
  level = 2,
  quiet = false,
}: {
  title: string;
  aside?: string;
  level?: 1 | 2;
  // Today's: a label over the cards, so the names and numbers in them lead.
  quiet?: boolean;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: t.space.xs,
      }}
    >
      <Text
        accessibilityRole="header"
        // A section under the screen's h1 title (a whole-page message is the h1 itself); aria-level
        // isn't in RN's types, Android ignores it.
        {...{ 'aria-level': level }}
        style={
          quiet
            ? { color: t.colors.textMuted, ...t.type.bodyStrong }
            : { color: t.colors.text, ...t.type.heading }
        }
      >
        {title}
      </Text>
      {aside ? <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{aside}</Text> : null}
    </View>
  );
}

// The hairline between a box's rows. The row's own theme: `useTheme` would add a listener per divider.
export function Divider({ t }: { t: Theme }) {
  return <View style={{ height: t.layout.hairline, backgroundColor: t.colors.border }} />;
}

// `list`: rows that bring their own height, so the box adds only a sliver over and under them.
export function Card({ children, list = false }: { children: ReactNode; list?: boolean }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        paddingHorizontal: t.space.lg,
        paddingVertical: list ? t.space.xs : t.space.lg,
        gap: t.space.md,
      }}
    >
      {children}
    </View>
  );
}

// A list screen's section: the heading above its box. `flat` prints it on the page instead, lined up
// with the heading's text, for what isn't your player's line or a control (a card holds only those).
export function Section({
  title,
  aside,
  flat = false,
  list = false,
  children,
}: {
  title: string;
  aside?: string;
  flat?: boolean;
  list?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <SectionHeading title={title} aside={aside} />
      {flat ? (
        <View style={{ paddingHorizontal: t.space.xs, gap: t.space.md }}>{children}</View>
      ) : (
        <Card list={list}>{children}</Card>
      )}
    </View>
  );
}
