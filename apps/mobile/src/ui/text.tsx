import { Text, type TextProps } from 'react-native';
import { useColors } from '../theme';
import { type Colors, type TypeRole, type } from '../tokens';

// Every word in the app: one type role, one colour role. Figures line up wherever they stand in columns.
export function Txt({
  v = 'body',
  c = 'ink',
  num = false,
  style,
  ...rest
}: TextProps & { v?: TypeRole; c?: keyof Colors; num?: boolean }) {
  const colors = useColors();
  return (
    <Text
      {...rest}
      style={[
        type[v],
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
