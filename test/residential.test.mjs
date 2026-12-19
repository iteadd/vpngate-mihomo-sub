import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyHomeGuardianHost, classifyIpPure, classifyResidentialServer, filterResidentialServers } from '../residential.mjs';

test('IPPure accepts residential IP only when risk score is below 40', () => {
  assert.equal(classifyIpPure({ ok: true, data: { ip: '192.0.2.1', asn: { is_residential: true } } }, { ok: true, data: { risk_score: 39 } }, '192.0.2.1').residential, true);
  assert.equal(classifyIpPure({ ok: true, data: { ip: '192.0.2.1', asn: { is_residential: true } } }, { ok: true, data: { risk_score: 40 } }, '192.0.2.1').residential, false);
  assert.equal(classifyIpPure({ ok: true, data: { ip: '192.0.2.1', asn: { is_residential: false } } }, { ok: true, data: { risk_score: 1 } }, '192.0.2.1').residential, false);
  assert.throws(() => classifyIpPure({ ok: true, data: { ip: '192.0.2.1', asn: { is_residential: true } } }, { ok: true, data: { risk_score: 1 } }, '192.0.2.2'));
});

test('HomeGuardian hostname fallback rejects public-vpn and accepts vpn numeric hosts', () => {
  assert.equal(classifyHomeGuardianHost('public-vpn-255.opengw.net'), false);
  assert.equal(classifyHomeGuardianHost('vpn123456'), true);
  assert.equal(classifyHomeGuardianHost('vpnv123'), true);
  assert.equal(classifyHomeGuardianHost('example-host'), false);
});

test('IPPure failure falls back to HomeGuardian hostname heuristic', async () => {
  const result = await classifyResidentialServer({ ip: '192.0.2.1', hostName: 'vpn123456' }, async () => {
    throw new Error('IPPure unavailable');
  });
  assert.equal(result.residential, true);
  assert.equal(result.source, 'homeguardian-hostname-fallback');
});

test('IPPure tries the website alternate API host before HomeGuardian fallback', async () => {
  const hosts = [];
  let challenged = false;
  const fetcher = async (url, options = {}) => {
    const endpoint = String(url);
    const host = new URL(endpoint).hostname;
    hosts.push(host);
    if (host === 'api.123169.xyz') return new Response('<html>forbidden</html>', { status: 403, headers: { 'content-type': 'text/html' } });
    if (endpoint.includes('/api/ads?tag=home') && !challenged) {
      challenged = true;
      return new Response(JSON.stringify({ ok: false }), { headers: { 'x-k': 'fallback-key', 'x-t': String(Date.now()) } });
    }
    if (endpoint.includes('/api/ads?tag=home')) return Response.json({ ok: true, data: [] });
    if (endpoint.includes('ip-basic')) return Response.json({ ok: true, data: { ip: '192.0.2.9', asn: { is_residential: true } } });
    if (endpoint.includes('ip-risk')) return Response.json({ ok: true, data: { risk_score: 4 } });
    throw new Error('unexpected URL');
  };
  const result = await classifyResidentialServer({ ip: '192.0.2.9', hostName: 'vpn123456' }, fetcher);
  assert.equal(result.residential, true);
  assert.equal(result.source, 'ippure');
  assert.ok(hosts.includes('api.123169.xyz'));
  assert.ok(hosts.includes('api.ippure.com'));
  assert.ok(hosts.filter(host => host === 'api.ippure.com').length >= 4);
});


test('filter keeps IPPure result and fallback result together', async () => {
  const calls = [];
  const fetcher = async (url, options = {}) => {
    const endpoint = String(url);
    calls.push(endpoint);
    if (endpoint.includes('/api/ads?tag=home') && !options.headers?.['x-k']) {
      return new Response(JSON.stringify({ ok: false }), {
        headers: { 'x-k': 'test-key', 'x-t': String(Date.now()) },
      });
    }
    if (endpoint.includes('/api/ads?tag=home')) return Response.json({ ok: true, data: [] });
    if (endpoint.includes('ip-basic')) {
      return Response.json({ ok: true, data: { ip: '192.0.2.1', asn: { is_residential: true } } });
    }
    if (endpoint.includes('ip-risk')) {
      return Response.json({ ok: true, data: { risk_score: 10 } });
    }
    throw new Error('unexpected');
  };
  const result = await filterResidentialServers([
    { ip: '192.0.2.1', hostName: 'vpn123456' },
    { ip: '192.0.2.2', hostName: 'vpn654321' },
  ], { fetcher, concurrency: 2 });
  assert.deepEqual(result.map(server => server.ip), ['192.0.2.1', '192.0.2.2']);
  assert.equal(result[0].residentialCheck.source, 'ippure');
  assert.equal(result[1].residentialCheck.source, 'homeguardian-hostname-fallback');
  assert.equal(calls.filter(url => url.includes('192.0.2.1')).length, 2);
  assert.equal(calls.filter(url => url.includes('/api/ads?tag=home')).length, 2);
});
