import { Text, type TextProps } from 'react-native';
import { useColors, useRoom } from '../theme';
import { type Colors, type TypeRole, type } from '../tokens';

// The block letters are large already: past this they'd break inside a word.
const BLOCK_MAX = 1.6;
const BLOCK = new Set<TypeRole>(['title', 'name', 'heading', 'feat', 'figure']);

// Every word in the app: one type role, one colour role. Figures line up wherever they stand in columns.
export function Txt({
  v = 'body',
  c = 'ink',
  num = false,
  style,
  ...rest
}: TextProps & { v?: TypeRole; c?: keyof Colors; num?: boolean }) {
  const colors = useColors();
  const { width } = useRoom();
  return (
    <Text
      maxFontSizeMultiplier={BLOCK.has(v) ? BLOCK_MAX : undefined}
      {...rest}
      style={[
        type[v],
        v === 'title' && width < 240 ? { fontSize: 42, lineHeight: 44 } : null,
        { color: colors[c] },
        num ? { fontVariant: ['tabular-nums' as const] } : null,
        style,
      ]}
    />
  );
}

export const Heading = ({
  children,
  level = 2,
  v = 'heading',
  ...rest
}: Omit<TextProps, 'role'> & { level?: 1 | 2 | 3; v?: TypeRole }) => (
  // aria-level isn't in RN's types; Android ignores it.
  <Txt v={v} accessibilityRole="header" {...{ 'aria-level': level }} {...rest}>
    {children}
  </Txt>
);
