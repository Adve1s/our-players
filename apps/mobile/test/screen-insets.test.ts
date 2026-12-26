/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The web build always gets zero insets from expo-router, so no browser check can see this; the
// real proof is scrolling on a phone. This only pins where the padding sits in the source. With no
// tab bar, nothing else clears Android's navigation bar: each screen pads it itself.
const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('screens without the stack header', () => {
  it.each(['index', 'search'])(
    '%s keeps the status bar inset outside its scrolling part',
    (screen) => {
      const source = read(`app/${screen}.tsx`);
      // Today's list is an Animated.ScrollView, so its header can follow the scroll.
      const list = source.search(/<(Animated\.)?ScrollView\b/);
      expect(source.indexOf('paddingTop: insets.top')).toBeGreaterThan(-1);
      expect(list).toBeGreaterThan(-1);
      expect(source.indexOf('paddingTop: insets.top')).toBeLessThan(list);
    },
  );
});

describe('the bottom of each top-level screen', () => {
  it('the day dock, Today’s only bottom bar, pads the navigation bar under its days', () => {
    const source = read('components/day-strip.tsx');
    expect(source).toContain('paddingBottom: insets.bottom');
  });

  it('Today without the dock pads its list instead', () => {
    expect(read('app/index.tsx')).toContain('paddingBottom: dock ? 0 : insets.bottom');
  });

  it.each(['search', 'settings', 'standings', 'series'])(
    '%s keeps its last row above the navigation bar',
    (screen) => {
      const source = read(`app/${screen}.tsx`);
      const scroll = source.search(/<ScrollView\b/);
      const pad = source.indexOf('paddingBottom: t.layout.gutter + insets.bottom');
      expect(scroll).toBeGreaterThan(-1);
      expect(pad).toBeGreaterThan(scroll);
    },
  );

  it('settings leaves the status bar inset to the stack’s back bar', () => {
    expect(read('app/settings.tsx')).not.toContain('paddingTop: insets.top');
  });
});

describe('stack screens', () => {
  it.each(['game', 'player', 'team'])(
    '%s keeps its last row above the navigation bar in every state',
    (screen) => {
      const source = read(`app/${screen}/[id].tsx`);
      const scroll = source.search(/<ScrollView\b/);
      const pad = source.indexOf('paddingBottom: t.layout.gutter + insets.bottom');
      expect(scroll).toBeGreaterThan(-1);
      expect(pad).toBeGreaterThan(scroll);
      // The not-found and error pages.
      const messages = source.match(/<(PageMessage|ErrorPage)\b[\s\S]*?\/>/g) ?? [];
      expect(messages).toHaveLength(2);
      for (const m of messages) expect(m).toContain('bottom={insets.bottom}');
    },
  );

  it('pads a page message by the inset it is given', () => {
    expect(read('components/day-message.tsx')).toContain('paddingBottom: t.layout.gutter + bottom');
    expect(read('components/error-state.tsx')).toContain('bottom={bottom}');
  });
});
