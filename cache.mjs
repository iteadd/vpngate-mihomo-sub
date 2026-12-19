import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { makeSnapshot, ttlSeconds } from './api.mjs';
import { fetchServers } from './vpngate.mjs';

export async function openCache(file, load = fetchServers, snapshotOptions = {}) {
  let current, pending;
  let retryAt = 0;
  try {
    current = await makeSnapshot(JSON.parse(await readFile(file, 'utf8')), snapshotOptions);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn('Ignoring invalid server cache', error.message);
  }

  async function refresh() {
    const raw = await load();
    const snapshot = await makeSnapshot(raw, snapshotOptions);
    const temporary = file + '.' + process.pid + '.tmp';
    try {
      await mkdir(dirname(file), { recursive: true, mode: 0o700 });
      await writeFile(temporary, JSON.stringify(raw), { mode: 0o600 });
      await rename(temporary, file);
    } catch (error) {
      console.warn('Could not save the server cache', error.message);
      await rm(temporary, { force: true }).catch(() => {});
    }
    current = snapshot;
    retryAt = 0;
    return current;
  }

  return async function getSnapshot(force = false) {
    if (current && !force) {
      const age = Date.now() - Date.parse(current.data.updatedAt);
      if (age < ttlSeconds * 1000 || Date.now() < retryAt) return current;
    }
    pending ??= refresh().catch(error => {
      if (!current) throw error;
      retryAt = Date.now() + 30_000;
      console.warn('Refresh failed. Using the previous server list.', error.message);
      return current;
    }).finally(() => { pending = undefined; });
    // Give subscription clients the previous snapshot while a stale feed refreshes.
    return current && !force ? current : pending;
  };
}
