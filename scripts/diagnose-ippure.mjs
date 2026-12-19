import { classifyResidentialServer } from '../residential.mjs';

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

try {
  const response = await fetch('https://my.ippure.com/v1/info', {
    headers: { accept: 'application/json', 'user-agent': headers['user-agent'] },
    signal: AbortSignal.timeout(12_000),
  });
  if (response.ok) {
    const info = await response.json();
    console.log(JSON.stringify({
      probe: 'caller-egress',
      status: response.status,
      countryCode: info.countryCode || null,
      asn: info.asn || null,
      asOrganization: info.asOrganization || null,
      isResidential: typeof info.isResidential === 'boolean' ? info.isResidential : null,
    }));
  } else {
    console.log(JSON.stringify({ probe: 'caller-egress', status: response.status }));
  }
} catch (error) {
  console.log(JSON.stringify({ probe: 'caller-egress', error: error instanceof Error ? error.message : String(error) }));
}

for (const host of ['api.123169.xyz', 'api.ippure.com']) {
  try {
    const response = await fetch(`https://${host}/api/ads?tag=home`, {
      headers,
      signal: AbortSignal.timeout(12_000),
    });
    console.log(JSON.stringify({
      probe: 'ippure-bootstrap',
      host,
      status: response.status,
      contentType: response.headers.get('content-type'),
      challengeKey: Boolean(response.headers.get('x-k')),
      challengeTime: Boolean(response.headers.get('x-t')),
    }));
    await response.body?.cancel();
  } catch (error) {
    console.log(JSON.stringify({ probe: 'ippure-bootstrap', host, error: error instanceof Error ? error.message : String(error) }));
  }
}

const decision = await classifyResidentialServer({ ip: '8.8.8.8', hostName: 'vpn123456' });
console.log(JSON.stringify({ probe: 'full-ip-check', requestedIP: '8.8.8.8', ...decision }));
