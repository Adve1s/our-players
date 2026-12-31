import { describe, expect, it } from 'vitest';
import { createLogger, errorMessage } from '../src/log';

// ESC, NUL, CSI (C1), right-to-left override, line separator.
const ODD = 'a\u001b[2J\u0000\u009b2J\u202eb\u2028';
const UNSAFE = /[\p{Cc}\p{Bidi_Control}\u2028\u2029]/u;

describe('control characters', () => {
  it('a log line holds none, and still parses to the value logged', () => {
    const lines: string[] = [];
    createLogger((_, line) => lines.push(line)).info('request', { path: ODD });
    expect(lines[0]).not.toMatch(UNSAFE);
    expect(JSON.parse(lines[0] ?? '')).toMatchObject({ path: ODD });
  });

  it('an error message holds none but its line breaks', () => {
    const text = errorMessage(new Error(`bad position "${ODD}"\nparams: ļ`));
    expect(text.split('\n')).toHaveLength(2);
    expect(text.replace('\n', '')).not.toMatch(UNSAFE);
    expect(text).toContain('params: ļ');
  });
});
