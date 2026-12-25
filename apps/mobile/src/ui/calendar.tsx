import { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import { useDockDays, useOnline } from '../api/queries';
import { addMonths, monthOf, monthTitle, monthWeeks } from '../lib/calendar';
import { dayTitle } from '../lib/format';
import type { StoredPrefs } from '../state/prefs';
import { tint, useColors, useReducedMotion } from '../theme';
import { layout, space } from '../tokens';
import { Button, IconButton } from './button';
import { Star } from './star';
import { Heading, Txt } from './text';

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
// A month asks for its days, a request each, and our API allows 120 a minute: marks for the month it opens on and
// one more, then only what is cached.
const MARKED_MONTHS = 2;

// Any night at once, and which ones had your players: a small shirt-tail under the day.
export function Calendar({
  date,
  latest,
  prefs,
  onPick,
  onClose,
}: {
  date: string;
  latest: string | null;
  prefs: StoredPrefs;
  onPick: (date: string) => void;
  onClose: () => void;
}) {
  const c = useColors();
  const online = useOnline();
  const reduced = useReducedMotion();
  const [month, setMonth] = useState(monthOf(date));
  const [asked, setAsked] = useState<string[]>([]);
  useEffect(() => {
    // Leafing through months asks for nothing; staying on one does.
    const wait = setTimeout(
      () => setAsked((m) => (m.includes(month) || m.length >= MARKED_MONTHS ? m : [...m, month])),
      350,
    );
    return () => clearTimeout(wait);
  }, [month]);
  const weeks = monthWeeks(month);
  const days = weeks.flat().filter((d) => d !== null);
  const queries = useDockDays(days, prefs, online && asked.includes(month));
  const mine = new Set(
    days.filter((_, i) => queries[i]?.data?.games.some((g) => g.rows.length > 0)),
  );
  return (
    <Modal
      transparent
      visible
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: space.md,
          backgroundColor: '#000000A6',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close calendar"
          onPress={onClose}
          // Behind the sheet: a tap beside it closes.
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          tabIndex={-1}
        />
        <View
          aria-modal
          accessibilityViewIsModal
          role={Platform.OS === 'web' ? 'dialog' : undefined}
          aria-label="Choose a night"
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: c.wall,
            borderRadius: 26,
            padding: space.lg,
            gap: space.sm,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconButton
              icon="chevron-back"
              label={`Show ${monthTitle(addMonths(month, -1))}`}
              onPress={() => setMonth(addMonths(month, -1))}
            />
            <Heading style={{ flex: 1, textAlign: 'center' }}>{monthTitle(month)}</Heading>
            <IconButton
              icon="chevron-forward"
              label={`Show ${monthTitle(addMonths(month, 1))}`}
              onPress={() => setMonth(addMonths(month, 1))}
            />
          </View>
          <View aria-hidden style={{ flexDirection: 'row' }}>
            {DAYS.map((d) => (
              <Txt key={d} v="small" c="muted" style={{ flex: 1, textAlign: 'center' }}>
                {d}
              </Txt>
            ))}
          </View>
          <View>
            {weeks.map((week) => (
              <View key={week.find(Boolean)} style={{ flexDirection: 'row' }}>
                {week.map((d, i) => {
                  // biome-ignore lint/suspicious/noArrayIndexKey: a blank before or after the month.
                  if (d === null) return <View key={i} style={{ flex: 1 }} />;
                  const here = d === date;
                  const has = mine.has(d);
                  return (
                    <Pressable
                      key={d}
                      accessibilityRole="button"
                      accessibilityLabel={`${dayTitle(d)}${has ? ', your players' : ''}`}
                      aria-current={here ? 'date' : undefined}
                      onPress={() => onPick(d)}
                      style={(state) => ({
                        flex: 1,
                        minHeight: layout.target,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 26,
                        backgroundColor: here ? c.paint : tint(c, state),
                      })}
                    >
                      <Txt
                        v={has || here ? 'strong' : 'body'}
                        c={here ? 'onPaint' : has ? 'ink' : 'muted'}
                        num
                        maxFontSizeMultiplier={1.5}
                      >
                        {Number(d.slice(8))}
                      </Txt>
                      <View style={{ height: 14 }}>
                        {has ? (
                          here ? (
                            <View
                              style={{
                                width: 6,
                                height: 6,
                                marginTop: 4,
                                borderRadius: 3,
                                backgroundColor: c.onPaint,
                              }}
                            />
                          ) : (
                            <Star glow={0.45} size={18} gold />
                          )
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <Txt v="small" c="muted">
            Starred nights have your players.
          </Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {latest ? <Button label="Latest night" onPress={() => onPick(latest)} /> : null}
            <Button quiet label="Close" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
