/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// As with the tab screens, the web build gets zero insets, so this pins where the padding sits in the
// source; the proof is scrolling to the end of a page on an edge-to-edge Android phone.
describe('stack screens', () => {
  it.each(['game', 'player', 'team'])(
    '%s keeps its last row above the navigation bar in every state',
    (screen) => {
      const source = readFileSync(
        new URL(`../src/app/${screen}/[id].tsx`, import.meta.url),
        'utf8',
      );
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
    const source = readFileSync(
      new URL('../src/components/day-message.tsx', import.meta.url),
      'utf8',
    );
    expect(source).toContain('paddingBottom: t.layout.gutter + bottom');
    const error = readFileSync(
      new URL('../src/components/error-state.tsx', import.meta.url),
      'utf8',
    );
    expect(error).toContain('bottom={bottom}');
  });
});
