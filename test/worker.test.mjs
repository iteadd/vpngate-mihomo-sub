import assert from 'node:assert/strict';
import test from 'node:test';
import worker, { authorizeRequest, loadBundledSnapshot } from '../worker.mjs';

test('Worker allows the original site when UUID is not configured', () => {
  const result = authorizeRequest(new Request('https://worker.example/'), {});
  assert.deepEqual(result, { enabled: false, authorized: true, setCookie: false });
});

test('Worker requires the configured UUID and accepts the query parameter', () => {
  const denied = authorizeRequest(new Request('https://worker.example/'), { UUID: 'test-uuid' });
  assert.equal(denied.authorized, false);
  assert.equal(denied.enabled, true);

  const allowed = authorizeRequest(new Request('https://worker.example/?uuid=test-uuid'), { UUID: 'test-uuid' });
  assert.deepEqual(allowed, { enabled: true, authorized: true, setCookie: true });
});

test('Worker remembers an accepted UUID in a secure cookie for page assets', () => {
  const request = new Request('https://worker.example/style.css', {
    headers: { Cookie: 'other=value; vpngate_uuid=test%2Duuid' },
  });
  const result = authorizeRequest(request, { UUID: 'test-uuid' });
  assert.deepEqual(result, { enabled: true, authorized: true, setCookie: false });
});

test('Worker rejects a wrong UUID and does not accept a malformed cookie', () => {
  const wrong = authorizeRequest(new Request('https://worker.example/?uuid=wrong'), { UUID: 'test-uuid' });
  assert.equal(wrong.authorized, false);
  const malformed = authorizeRequest(new Request('https://worker.example/', {
    headers: { Cookie: 'vpngate_uuid=%E0%A4%A' },
  }), { UUID: 'test-uuid' });
  assert.equal(malformed.authorized, false);
});

test('Worker blocks and permits actual asset requests according to UUID configuration', async () => {
  let assetRequests = 0;
  const env = { UUID: 'test-uuid', ASSETS: { fetch: async () => {
    assetRequests++;
    return new Response('<html>ok</html>', { headers: { 'Content-Type': 'text/html' } });
  } } };
  const previousCaches = globalThis.caches;
  globalThis.caches = { default: { match: async () => null, put: async () => {} } };
  try {
    const denied = await worker.fetch(new Request('https://worker.example/'), env, { waitUntil() {} });
    assert.equal(denied.status, 401);
    assert.equal(assetRequests, 0);

    const allowed = await worker.fetch(new Request('https://worker.example/?uuid=test-uuid'), env, { waitUntil() {} });
    assert.equal(allowed.status, 200);
    assert.match(allowed.headers.get('set-cookie'), /vpngate_uuid=test-uuid/);
    assert.equal(assetRequests, 1);
  } finally {
    if (previousCaches === undefined) delete globalThis.caches;
    else globalThis.caches = previousCaches;
  }
});

test('Worker reads the snapshot from its bound static assets', async () => {
  let requestedURL;
  const snapshot = { residentialCount: 1, servers: [{ ip: '192.0.2.1' }] };
  const loaded = await loadBundledSnapshot({
    fetch: async request => {
      requestedURL = request.url;
      return Response.json(snapshot);
    },
  }, 'https://worker.example/subscription.yaml');
  assert.equal(requestedURL, 'https://worker.example/generated/snapshot.json');
  assert.deepEqual(loaded, snapshot);
});

test('Worker reports a missing bundled snapshot rather than using another repository URL', async () => {
  await assert.rejects(
    loadBundledSnapshot({ fetch: async () => new Response('not found', { status: 404 }) }, 'https://worker.example/'),
    /Bundled snapshot HTTP 404/,
  );
});
