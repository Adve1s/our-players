import Ionicons from '@expo/vector-icons/Ionicons';
import type { PublicId } from '@our-players/shared';
import type { ReactNode } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { markOf } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { useTheme } from '../theme';
import { spaceKey } from './space-key';

// The ★ and Hide toggles of Search and the player page.
export function MarkButton({
  label,
  checked,
  onPress,
  disabled = false,
  children,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      accessibilityLabel={label}
      onPress={onPress}
      onKeyDown={spaceKey(onPress, disabled)}
      style={({ pressed }) => ({
        minWidth: t.layout.target,
        minHeight: t.layout.target,
        flexDirection: 'row',
        gap: t.space.xs,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

// The player page's pair; Search shows the star alone (hide = false), so the two can't drift.
// While hidden the star rests: hiding already took him off favorites, and Unhide comes first.
// `onHide` hears whether the hide just cleared a favorite, so the page can say so.
export function MarkToggles({
  player,
  hide = true,
  onHide,
}: {
  player: { id: PublicId; firstName: string; lastName: string };
  hide?: boolean;
  onHide?: (wasFavorite: boolean) => void;
}) {
  const t = useTheme();
  const mark = usePrefs((s) => markOf(s, player.id));
  const toggleFavorite = usePrefs((s) => s.toggleFavorite);
  const toggleHidden = usePrefs((s) => s.toggleHidden);
  const { width, fontScale } = useWindowDimensions();
  const name = `${player.firstName} ${player.lastName}`;
  const hidden = mark === 'hidden';
  return (
    <>
      {/* Hide is the secondary action: muted, away from the edge; Hidden is a filled neutral pill,
          never amber, which means yours. */}
      {hide ? (
        <MarkButton
          label={`Hide ${name}`}
          checked={hidden}
          onPress={() => {
            if (!hidden) onHide?.(mark === 'favorite');
            toggleHidden(player.id);
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space.xs,
              paddingHorizontal: t.space.md,
              paddingVertical: t.space.xs,
              borderRadius: t.radius.full,
              backgroundColor: hidden ? t.colors.fill : undefined,
            }}
          >
            <Ionicons
              name="eye-off-outline"
              size={t.icon.bar}
              color={hidden ? t.colors.text : t.colors.textMuted}
            />
            {width >= t.layout.barButtons + t.layout.hideWord * Math.max(1, fontScale) ? (
              <Text
                style={{ color: hidden ? t.colors.text : t.colors.textMuted, ...t.type.bodyStrong }}
              >
                {hidden ? 'Hidden' : 'Hide'}
              </Text>
            ) : null}
          </View>
        </MarkButton>
      ) : null}
      {/* The star is why people search: on the edge and larger than Hide's text. */}
      <MarkButton
        label={`Favorite ${name}`}
        checked={mark === 'favorite'}
        disabled={hidden}
        onPress={() => toggleFavorite(player.id)}
      >
        <Ionicons
          name={mark === 'favorite' ? 'star' : 'star-outline'}
          size={t.icon.bar}
          color={mark === 'favorite' ? t.colors.accent : t.colors.textMuted}
        />
      </MarkButton>
    </>
  );
}
