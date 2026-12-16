import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Minimal .env loader using Node.js built-ins; existing OS environment wins.
const envPath = resolve(process.cwd(), '.env');
if (existsSync(envPath)) {
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const separator = line.indexOf('=');
    if (separator < 1) continue;
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function readString(name, fallback) {
  const value = process.env[name]?.trim();
  return value || fallback;
}

export const config = Object.freeze({
  botName: readString('BOT_NAME', 'AnimeBot'),
  commandPrefix: readString('COMMAND_PREFIX', '.'),
  logLevel: readString('LOG_LEVEL', 'info'),
});

if (config.commandPrefix.length > 3) {
  throw new Error('COMMAND_PREFIX must be 1–3 characters long.');
}
