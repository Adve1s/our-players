import type { PlayerSummary } from '@our-players/shared';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { flag } from '../lib/flags';
import { playerMeta } from '../lib/players';
import { useColors, useRoom } from '../theme';
import { layout, space } from '../tokens';
import { Tap } from './button';
import { Badge } from './shirt';
import { Txt } from './text';

// A player in a list: his team's shirt, his name, who he is. The row opens his page; `end` is what else can be done.
export function PlayerRow({
  player,
  lastTeam = null,
  tag,
  dimmed = false,
  end,
}: {
  player: PlayerSummary;
  // The side of his last game, for one with no current team.
  lastTeam?: string | null;
  tag?: string | undefined;
  dimmed?: boolean;
  end?: ReactNode;
}) {
  const c = useColors();
  const { tight } = useRoom();
  const name = `${player.firstName} ${player.lastName}`;
  const meta = playerMeta(player, lastTeam);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: c.line,
      }}
    >
      <Tap
        accessibilityLabel={`Open ${name}, ${meta}${tag ? `, ${tag.toLowerCase()}` : ''}`}
        onPress={() => router.push(`/player/${player.id}`)}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.md,
          minHeight: 68,
          paddingVertical: space.sm,
          opacity: dimmed ? 0.55 : 1,
        }}
      >
        {tight ? null : (
          <Badge league={player.league} abbrev={player.team?.abbrev ?? lastTeam ?? ''} size={40} />
        )}
        <View style={{ flex: 1 }}>
          <Txt v="strong">{name}</Txt>
          <Txt v="small" c="muted">
            {[player.nationality ? flag(player.nationality) : null, meta, tag ? `(${tag})` : null]
              .filter(Boolean)
              .join(' ')}
          </Txt>
        </View>
      </Tap>
      {end}
    </View>
  );
}

// The word at a row's end: Remove, Unhide, Undo.
export function RowAction({
  text,
  label,
  onPress,
}: {
  text: string;
  label: string;
  onPress: () => void;
}) {
  return (
    <Tap
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        minWidth: layout.target,
        minHeight: layout.target,
        justifyContent: 'center',
        paddingHorizontal: space.sm,
      }}
    >
      <Txt v="strong" c="paint">
        {text}
      </Txt>
    </Tap>
  );
}
