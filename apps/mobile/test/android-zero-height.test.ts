/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// On Android, Yoga gives a child of a `height: 0` box "at most 0" height, and Android measures text
// under it 0 px high: it isn't drawn, and `laidOut` drops its size. The web build lays out in the
// browser, so no screenshot can see this; the real proof is the phone. This pins where the zero
// height may sit in the source: only as Measure's clip, over an absolute box (Yoga lays an absolute
// box out at its own height).
const src = new URL('../src/', import.meta.url);
const files = (dir: URL): URL[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? files(new URL(`${e.name}/`, dir))
      : /\.tsx?$/.test(e.name)
        ? [new URL(e.name, dir)]
        : [],
  );

describe('zero-height boxes', () => {
  it('only Measure has one', () => {
    const zero = files(src)
      .filter((f) => /\bheight: 0\b/.test(readFileSync(f, 'utf8')))
      .map((f) => f.pathname.slice(src.pathname.length));
    expect(zero).toEqual(['components/measure.tsx']);
  });

  it('Measure lays its children out in an absolute box inside its zero-height clip', () => {
    const source = readFileSync(new URL('components/measure.tsx', src), 'utf8');
    const clip = source.indexOf('height: 0');
    const inner = source.indexOf("position: 'absolute'", clip);
    expect(inner).toBeGreaterThan(clip);
    expect(source.indexOf('{children}')).toBeGreaterThan(inner);
  });
});
