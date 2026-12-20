import { X509Certificate, createPrivateKey, createPublicKey } from 'node:crypto';
import { buildSubscription, validateServer } from './public/subscription.mjs';
import { filterResidentialServers } from './residential.mjs';

export const ttlSeconds = 300;
export const subscriptionPath = '/subscription.yaml';

export async function makeSnapshot({ fetchedAt, servers }, options = {}) {
  const timestamp = Date.parse(fetchedAt);
  if (!Number.isFinite(timestamp) || timestamp > Date.now() || !Array.isArray(servers) || !servers.length) {
    throw new Error('Invalid server list or update timestamp');
  }
  const residentialServers = options.residentialOnly
    ? await (options.filterResidentialServers || filterResidentialServers)(servers, options.residentialOptions)
    : servers;
  const verified = new Map();
  function checkCredentials({ ca, cert, key }) {
    // VPN Gate often reuses a credential set across many rows of one feed.
    const id = [ca, cert, key].join('\0');
    if (!verified.has(id)) {
      new X509Certificate(ca);
      const spki = { format: 'der', type: 'spki' };
      const expected = new X509Certificate(cert).publicKey.export(spki);
      const actual = createPublicKey(createPrivateKey(key)).export(spki);
      verified.set(id, expected.equals(actual));
    }
    return verified.get(id);
  }
  const checked = residentialServers.map(server => ({
    ...server, conversionError: validateServer(server, checkCredentials),
  }));
  const data = {
    error: false,
    updatedAt: fetchedAt,
    count: checked.length,
    sourceCount: servers.length,
    residentialCount: options.residentialOnly ? checked.length : undefined,
    ippureCount: options.residentialOnly
      ? checked.filter(server => server.residentialCheck?.source?.startsWith('ippure')).length : undefined,
    fallbackCount: options.residentialOnly
      ? checked.filter(server => server.residentialCheck?.source === 'homeguardian-hostname-fallback').length : undefined,
    servers: checked,
  };
  const subscription = checked.some(server => !server.conversionError)
    ? buildSubscription(checked, { ...options, updatedAt: fetchedAt }) : null;
  return { data, subscription };
}

// Both runtimes expose the same import URL, cache headers and error contract.
export async function handleRequest(request, getSnapshot, serveAsset) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  }
  const url = new URL(request.url);
  const isServerList = ['/api/servers', '/api/servers.json'].includes(url.pathname);
  if (url.pathname !== subscriptionPath && !isServerList) return serveAsset(request);

  const headers = new Headers({ 'Cache-Control': 'no-store' });
  let body, status = 200;
  try {
    const { data, subscription } = await getSnapshot(url.searchParams.get('refresh') === '1');
    headers.set('Last-Modified', new Date(data.updatedAt).toUTCString());
    if (url.pathname === subscriptionPath && subscription) {
      headers.set('Content-Type', 'application/yaml; charset=utf-8');
      headers.set('Content-Disposition', 'inline; filename="VPNGate-Test.yaml"');
      headers.set('X-Node-Count', String(subscription.count));
      headers.set('profile-update-interval', '2');
      body = subscription.yaml;
    } else if (isServerList) {
      headers.set('Content-Type', 'application/json; charset=utf-8');
      body = request.method === 'HEAD' ? null : JSON.stringify(data);
    } else {
      status = 422;
      body = JSON.stringify({ error: true, message: 'No servers in the current list can be converted to Mihomo' });
    }
  } catch (error) {
    status = 502;
    body = JSON.stringify({ error: true, message: error.message });
  }
  if (status >= 400) headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(request.method === 'HEAD' ? null : body, { status, headers });
}
