import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { sql } from 'drizzle-orm';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { type DbHandle, openPglite, resetPglite, takeLock } from '../src/db/client';

// The lock is a sibling of the data dir, so both live under `base`.
let base: string;
let dir: string;
const makeDir = () => {
  base = mkdtempSync(join(tmpdir(), 'db-lock-'));
  dir = join(base, 'pglite');
};
const removeDir = () => rmSync(base, { recursive: true, force: true });

// One handle for these: an on-disk PGlite takes seconds to boot.
describe('a data dir opened over the lock of a dead process', () => {
  let holder: DbHandle;
  beforeAll(async () => {
    makeDir();
    writeFileSync(`${dir}.lock`, '999999999');
    holder = openPglite(dir);
    await holder.db.execute(sql`select 1`);
  });
  afterAll(removeDir);

  it('has our lock and leaves no guard or temporary file behind', () => {
    expect(readFileSync(`${dir}.lock`, 'utf8')).toBe(String(process.pid));
    expect(readdirSync(base).sort()).toEqual(['pglite', 'pglite.lock']);
  });

  it('a second open throws naming the holder', () => {
    expect(() => openPglite(dir)).toThrow(
      /is in use by process \d+ \(is pnpm dev:server running\?\)/,
    );
  });

  it('a reset is refused and deletes nothing', () => {
    expect(() => resetPglite(dir)).toThrow(/is in use by process \d+/);
    expect(existsSync(join(dir, 'PG_VERSION'))).toBe(true);
  });

  it('close releases the lock, so the dir opens again', async () => {
    await holder.close();
    expect(existsSync(`${dir}.lock`)).toBe(false);
    await openPglite(dir).close();
  });
});

describe('PGlite data-dir lock', () => {
  beforeEach(makeDir);
  afterEach(removeDir);

  it('an open that fails after taking the lock removes it', () => {
    // The data dir path is a regular file, so creating the dir throws.
    writeFileSync(dir, 'x');
    expect(() => openPglite(dir)).toThrow(/EEXIST: file already exists, mkdir/);
    expect(existsSync(`${dir}.lock`)).toBe(false);
  });

  it('a stale lock already being taken over is left alone', () => {
    const guard = `${dir}.lock.999999999.takeover`;
    writeFileSync(`${dir}.lock`, '999999999');
    writeFileSync(guard, '');
    let message = '';
    try {
      openPglite(dir);
    } catch (err) {
      message = (err as Error).message;
    }
    expect(message).toMatch(/being taken over/);
    expect(message).toContain(guard);
    expect(readFileSync(`${dir}.lock`, 'utf8')).toBe('999999999');
  });

  it('a lock taken without retry while another process holds it reports that process', () => {
    // The state a stale takeover reaches when a rival takeover finished first.
    writeFileSync(`${dir}.lock`, '4242');
    expect(() => takeLock(`${dir}.lock`, dir, false)).toThrow(/is in use by process 4242 /);
  });

  it('a lock whose content is not a pid is reported in use without a pid', () => {
    writeFileSync(`${dir}.lock`, '');
    expect(() => takeLock(`${dir}.lock`, dir, false)).toThrow(/is in use by another process /);
  });
});
