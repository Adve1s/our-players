/// <reference types="node" />
import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// The web build always gets zero insets from expo-router, so no browser check can see this; the real proof is
// scrolling on a phone. This only pins where the padding sits in the source.
const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('safe areas', () => {
  it('a page keeps the status bar inset outside its scrolling part', () => {
    const source = read('ui/page.tsx');
    const inset = source.indexOf('paddingTop: insets.top');
    expect(inset).toBeGreaterThan(-1);
    expect(source.search(/<ScrollView\b/)).toBeGreaterThan(inset);
  });

  it('the capsule floats clear of Android’s navigation bar, and a page ends above both', () => {
    expect(read('ui/capsule.tsx')).toContain('bottom: insets.bottom +');
    expect(read('ui/page.tsx')).toContain('minHeight: CAPSULE_ROOM + insets.bottom');
  });

  it('every screen is drawn in the page’s frame', () => {
    const screens = globSync('**/*.tsx', { cwd: new URL('../src/app/', import.meta.url) }).filter(
      (f) => !f.endsWith('_layout.tsx') && !f.startsWith('+'),
    );
    expect(screens.length).toBeGreaterThanOrEqual(8);
    for (const screen of screens) expect(read(`app/${screen}`), screen).toMatch(/<Page\b/);
  });
});
