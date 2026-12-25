import type { PublicId } from '@our-players/shared';
import { Pressable } from 'react-native';
import { markOf } from '../state/prefs';
import { usePrefs } from '../state/prefs-store';
import { tint, useColors, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Icon, type IconName } from './button';
import { spaceKey } from './space-key';
import { Txt } from './text';

type Who = { id: PublicId; firstName: string; lastName: string };

function Toggle({
  label,
  word,
  icon,
  checked,
  disabled = false,
  onPress,
}: {
  label: string;
  word?: string;
  icon: IconName;
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={checked}
      aria-disabled={disabled}
      disabled={disabled}
      accessibilityLabel={label}
      onPress={onPress}
      onKeyDown={spaceKey(onPress, disabled)}
      style={(state) => ({
        minWidth: layout.target,
        minHeight: layout.target,
        flexDirection: 'row',
        gap: space.xs,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: word ? space.md : 0,
        borderRadius: 24,
        opacity: disabled ? 0.4 : 1,
        backgroundColor: checked && word ? c.panel : tint(c, state),
      })}
    >
      <Icon name={icon} size={23} color={checked ? c.paint : c.ink} />
      {word ? <Txt v="strong">{word}</Txt> : null}
    </Pressable>
  );
}

export function Star({ player }: { player: Who }) {
  const mark = usePrefs((s) => markOf(s, player.id));
  const toggle = usePrefs((s) => s.toggleFavorite);
  const on = mark === 'favorite';
  return (
    <Toggle
      label={`Favorite ${player.firstName} ${player.lastName}`}
      icon={on ? 'star' : 'star-outline'}
      checked={on}
      // While hidden the star rests: Unhide comes first.
      disabled={mark === 'hidden'}
      onPress={() => toggle(player.id)}
    />
  );
}

// `onHide` hears whether the hide just cleared a favorite, so the page can say so.
export function Hide({ player, onHide }: { player: Who; onHide: (wasFavorite: boolean) => void }) {
  const mark = usePrefs((s) => markOf(s, player.id));
  const toggle = usePrefs((s) => s.toggleHidden);
  const { width, fontScale } = useRoom();
  const hidden = mark === 'hidden';
  const word = width / Math.max(1, fontScale) >= 300;
  return (
    <Toggle
      label={`Hide ${player.firstName} ${player.lastName}`}
      {...(word ? { word: hidden ? 'Hidden' : 'Hide' } : {})}
      icon={hidden ? 'eye-off' : 'eye-off-outline'}
      checked={hidden}
      onPress={() => {
        if (!hidden) onHide(mark === 'favorite');
        toggle(player.id);
      }}
    />
  );
}
