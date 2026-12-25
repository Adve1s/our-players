import { hostname } from 'node:os';
import pkg from '../package.json' with { type: 'json' };
import { loadConfig } from '../src/config';
import { userAgent } from '../src/http/polite-client';
import { probeTargets, runProbe } from '../src/probe';

const now = new Date();
const ua = userAgent(pkg.version, loadConfig(process.env).contactUrl);

console.log(`probe from ${hostname()} at ${now.toISOString()} as ${ua}`);
const targets = probeTargets(now);
const { lines, failed } = await runProbe(targets, { userAgent: ua, fetch });
for (const line of lines) console.log(line);
console.log(`${targets.length - failed}/${targets.length} ok`);
process.exitCode = failed === 0 ? 0 : 1;
