// Control and text-direction characters can rewrite what a terminal shows, and names, payloads and request paths come
// from outside. Line breaks stay; inside a JSON string the escape is valid JSON for the same character.
export const printable = (text: string): string =>
  text.replace(/[\p{Cc}\p{Bidi_Control}\u2028\u2029]/gu, (ch) =>
    ch === '\n' ? ch : `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

export type LogLevel = 'info' | 'warn' | 'error';
export type Logger = {
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
  child(fields: Record<string, unknown>): Logger;
};

const defaultWrite = (level: LogLevel, line: string) =>
  level === 'error' ? console.error(line) : console.log(line);

export function createLogger(
  write: (level: LogLevel, line: string) => void = defaultWrite,
): Logger {
  return boundLogger(write, {});
}

function boundLogger(
  write: (level: LogLevel, line: string) => void,
  bound: Record<string, unknown>,
): Logger {
  const at = (level: LogLevel) => (msg: string, fields?: Record<string, unknown>) =>
    write(level, printable(JSON.stringify({ level, msg, ...bound, ...fields })));
  return {
    info: at('info'),
    warn: at('warn'),
    error: at('error'),
    child: (fields) => boundLogger(write, { ...bound, ...fields }),
  };
}

// Printed by the scripts and stored in job_runs, where Postgres would refuse a NUL.
export const errorMessage = (e: unknown): string =>
  printable(e instanceof Error ? e.message : String(e));
