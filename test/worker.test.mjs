import assert from 'node:assert/strict';
import test from 'node:test';
import { loadBundledSnapshot } from '../worker.mjs';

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
