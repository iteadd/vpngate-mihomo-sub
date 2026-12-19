import { handleRequest, ttlSeconds } from './api.mjs';

export async function loadBundledSnapshot(assets, baseURL) {
  const snapshotURL = new URL('/generated/snapshot.json', baseURL);
  const response = await assets.fetch(new Request(snapshotURL));
  if (!response.ok) throw new Error(`Bundled snapshot HTTP ${response.status}`);
  return response.json();
}

export default {
  async fetch(request, env, ctx) {
    const cache = caches.default;
    const key = new Request(new URL('/__vpngate-mihomo-sub_snapshot_v3', request.url));
    async function getSnapshot(force) {
      if (!force) {
        const hit = await cache.match(key);
        if (hit) return hit.json();
      }
      const snapshot = await loadBundledSnapshot(env.ASSETS, request.url);
      ctx.waitUntil(cache.put(key, Response.json(snapshot, {
        headers: { 'Cache-Control': 'public, max-age=' + ttlSeconds },
      })));
      return snapshot;
    }
    return handleRequest(request, getSnapshot, req => env.ASSETS.fetch(req));
  },
};
