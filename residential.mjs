const IPPURE_BASE_URLS = ['https://api.123169.xyz', 'https://api.ippure.com'];
const IPPURE_MAX_ATTEMPTS = 3;
const DEFAULT_CONCURRENCY = 4;
const MAX_CONCURRENCY = 16;

async function hmacSha256Hex(keyText, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(keyText),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function fetchIpPurePath(path, session, fetcher, { allowUnsuccessful = false } = {}) {
  const url = `${session.baseURL}${path}`;
  for (let attempt = 0; attempt < IPPURE_MAX_ATTEMPTS; attempt++) {
    const headers = {
      accept: '*/*',
      'accept-language': 'en-US',
      origin: 'https://ippure.com',
      referer: 'https://ippure.com/',
      'sec-ch-ua': '"Chromium";v="131", "Not_A Brand";v="24", "Google Chrome";v="131"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Linux"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'cross-site',
      'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    };
    if (session.key && session.serverTime && session.localTime) {
      const timestamp = Math.floor(session.serverTime + Date.now() - session.localTime);
      const signature = await hmacSha256Hex(session.key, `GET-${url}--${timestamp}`);
      headers['x-k'] = session.key;
      headers['x-t'] = `${timestamp}-${signature}`;
    }

    const response = await fetcher(url, { headers, signal: AbortSignal.timeout(12_000) });
    let payload;
    try {
      payload = await response.json();
    } catch {
      const contentType = response.headers.get('content-type') || 'unknown content type';
      throw new Error(`IPPure ${path} returned non-JSON data (HTTP ${response.status}, ${contentType})`);
    }
    const nextKey = response.headers.get('x-k');
    const nextTime = Number(response.headers.get('x-t'));
    if (nextKey && Number.isFinite(nextTime) && nextTime > 0) {
      session.key = nextKey;
      session.serverTime = nextTime;
      session.localTime = Date.now();
      continue;
    }
    if (!response.ok || (!allowUnsuccessful && payload?.ok !== true)) {
      throw new Error(`IPPure ${path} returned HTTP ${response.status} or an unsuccessful result`);
    }
    return payload;
  }
  throw new Error(`IPPure authentication failed for ${path}`);
}

export function classifyHomeGuardianHost(host) {
  const name = String(host || '').trim().toLowerCase();
  if (name.startsWith('public-vpn')) return false;
  return /^vpn\d{5,}|^vpnv\d+/.test(name);
}

export function classifyIpPure(basic, risk, requestedIP) {
  const data = basic?.data;
  const riskData = risk?.data;
  const residential = data?.asn?.is_residential ?? data?.is_residential;
  const score = Number(riskData?.risk_score ?? riskData?.fraudScore);
  if (basic?.ok !== true || risk?.ok !== true || data?.ip !== requestedIP ||
      typeof residential !== 'boolean' || !Number.isFinite(score)) {
    throw new Error('IPPure response is incomplete or does not match the requested IP');
  }
  return {
    residential: residential && score < 40,
    source: 'ippure',
    riskScore: score,
    ipType: data.type || null,
    asn: data.asn || null,
  };
}

async function createIpPureSession(fetcher) {
  const failures = [];
  for (const baseURL of IPPURE_BASE_URLS) {
    const session = { baseURL };
    try {
      await fetchIpPurePath('/api/ads?tag=home', session, fetcher, { allowUnsuccessful: true });
      if (!session.key || !session.serverTime) throw new Error('IPPure did not issue an authentication challenge');
      return session;
    } catch (error) {
      failures.push(`${baseURL}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  throw new Error(failures.join('; '));
}

async function checkWithIpPure(server, fetcher, session) {
  const ip = encodeURIComponent(server.ip);
  const basic = await fetchIpPurePath(`/api/info/ip-basic/${ip}`, session, fetcher);
  const risk = await fetchIpPurePath(`/api/info/ip-risk/${ip}`, session, fetcher);
  return classifyIpPure(basic, risk, server.ip);
}

export async function classifyResidentialServer(server, fetcher = fetch, sharedSession) {
  try {
    const session = sharedSession || await createIpPureSession(fetcher);
    return await checkWithIpPure(server, fetcher, session);
  } catch (error) {
    return {
      residential: classifyHomeGuardianHost(server.hostName),
      source: 'homeguardian-hostname-fallback',
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function filterResidentialServers(servers, { fetcher = fetch, concurrency = DEFAULT_CONCURRENCY } = {}) {
  const limit = Math.max(1, Math.min(MAX_CONCURRENCY, Math.floor(concurrency) || DEFAULT_CONCURRENCY));
  const decisions = new Map();
  const uniqueServers = [...new Map(servers.filter(server => server?.ip).map(server => [server.ip, server])).values()];
  let session = null;
  let sessionError = null;
  try {
    session = await createIpPureSession(fetcher);
  } catch (error) {
    sessionError = error;
  }
  let cursor = 0;

  async function run() {
    while (true) {
      const index = cursor++;
      if (index >= uniqueServers.length) return;
      const server = uniqueServers[index];
      decisions.set(server.ip, sessionError
        ? { residential: classifyHomeGuardianHost(server.hostName), source: 'homeguardian-hostname-fallback', reason: sessionError.message }
        : await classifyResidentialServer(server, fetcher, session));
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, uniqueServers.length) }, run));
  return servers
    .filter(server => decisions.get(server.ip)?.residential)
    .map(server => ({ ...server, residentialCheck: decisions.get(server.ip) }));
}
