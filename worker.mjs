import { handleRequest, ttlSeconds } from './api.mjs';

const ACCESS_COOKIE = 'vpngate_uuid';
const ACCESS_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

function configuredUUID(env) {
  const value = typeof env?.UUID === 'string' ? env.UUID.trim() : '';
  return value || null;
}

function cookieValue(request) {
  const cookies = request.headers.get('Cookie')?.split(';') || [];
  const entry = cookies.map(cookie => cookie.trim()).find(cookie => cookie.startsWith(ACCESS_COOKIE + '='));
  if (!entry) return null;
  try { return decodeURIComponent(entry.slice(ACCESS_COOKIE.length + 1)); } catch { return null; }
}

export function authorizeRequest(request, env) {
  const expected = configuredUUID(env);
  if (!expected) return { enabled: false, authorized: true, setCookie: false };
  const supplied = new URL(request.url).searchParams.get('uuid');
  const cookieAuthorized = cookieValue(request) === expected;
  const authorized = supplied === expected || cookieAuthorized;
  return { enabled: true, authorized, setCookie: supplied === expected && !cookieAuthorized };
}

function unauthorizedResponse() {
  return new Response('UUID required', {
    status: 401,
    headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

function withAccessCookie(response, uuid) {
  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', `${ACCESS_COOKIE}=${encodeURIComponent(uuid)}; Path=/; Max-Age=${ACCESS_COOKIE_MAX_AGE}; Secure; HttpOnly; SameSite=Lax`);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export async function loadBundledSnapshot(assets, baseURL) {
  const snapshotURL = new URL('/generated/snapshot.json', baseURL);
  const response = await assets.fetch(new Request(snapshotURL));
  if (!response.ok) throw new Error(`Bundled snapshot HTTP ${response.status}`);
  return response.json();
}

export default {
  async fetch(request, env, ctx) {
    const access = authorizeRequest(request, env);
    if (!access.authorized) return unauthorizedResponse();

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
    const response = await handleRequest(request, getSnapshot, req => env.ASSETS.fetch(req));
    return access.setCookie ? withAccessCookie(response, new URL(request.url).searchParams.get('uuid')) : response;
  },
};
