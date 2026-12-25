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
    write(level, JSON.stringify({ level, msg, ...bound, ...fields }));
  return {
    info: at('info'),
    warn: at('warn'),
    error: at('error'),
    child: (fields) => boundLogger(write, { ...bound, ...fields }),
  };
}

export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
