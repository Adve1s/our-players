import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '../theme';

// Every section title sits above its box, never inside it.
export function SectionHeading({ title, aside }: { title: string; aside?: string }) {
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
        // A section under the screen's h1 title; aria-level isn't in RN's types, Android ignores it.
        {...{ 'aria-level': 2 }}
        style={{ color: t.colors.text, ...t.type.heading }}
      >
        {title}
      </Text>
      {aside ? <Text style={{ color: t.colors.textMuted, ...t.type.meta }}>{aside}</Text> : null}
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.colors.surface,
        borderRadius: t.radius.sheet,
        padding: t.space.lg,
        gap: t.space.md,
      }}
    >
      {children}
    </View>
  );
}

// A list screen's section: the heading above its box, as "Other games" does on Today.
export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: string;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <SectionHeading title={title} aside={aside} />
      <Card>{children}</Card>
    </View>
  );
}
