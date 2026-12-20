import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import test from 'node:test';
import { probeAllResidentialExits, probeResidentialExit } from '../scripts/openvpn-probe.mjs';

function createHarness({ tunnelReady = true, info, fetchError, tunnelDropsDuringLookup = false, connectivityAvailable = false, connectivityStatus = 200, ippureResponse } = {}) {
  const calls = { spawn: [], fetch: [], connectivity: [], written: [], removed: [], child: null };
  const spawnProcess = (command, args, options) => {
    calls.spawn.push({ command, args, options });
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.killed = false;
    child.kill = signal => {
      child.killed = true;
      queueMicrotask(() => child.emit('exit', null, signal));
      return true;
    };
    calls.child = child;
    queueMicrotask(() => {
      if (tunnelReady) child.stdout.write('Initialization Sequence Completed\n');
      else child.stderr.write('AUTH_FAILED\n');
    });
    return child;
  };
  const fetcher = async (url, options) => {
    if (String(url).startsWith('https://my.ippure.com/')) {
      calls.fetch.push({ url, options });
      if (tunnelDropsDuringLookup) {
        calls.child.exitCode = 1;
        calls.child.emit('exit', 1, null);
      }
      if (fetchError) throw fetchError;
      if (ippureResponse) return ippureResponse;
      return Response.json(info ?? { ip: '198.51.100.7', isResidential: true, riskScore: 39 });
    }
    calls.connectivity.push(String(url));
    if (!connectivityAvailable) throw new Error('network unavailable');
    return new Response('', { status: connectivityStatus });
  };
  const dependencies = {
    fetcher,
    spawnProcess,
    makeTemp: async () => '/tmp/openvpn-probe-test',
    removeTemp: async (...args) => calls.removed.push(args),
    writeText: async (...args) => calls.written.push(args),
    tempRoot: '/tmp',
    connectTimeoutMs: 100,
  };
  return { calls, dependencies };
}

const server = {
  ip: '203.0.113.10',
  hostName: 'public-vpn-123.opengw.net',
  configDataBase64: Buffer.from([
    'client', 'dev tun', 'remote 203.0.113.10 1194', 'proto udp', 'cipher AES-128-CBC', 'auth SHA1',
    '<ca>', '-----BEGIN CERTIFICATE-----', 'AAAA', '-----END CERTIFICATE-----', '</ca>',
    '<cert>', '-----BEGIN CERTIFICATE-----', 'AAAA', '-----END CERTIFICATE-----', '</cert>',
    '<key>', '-----BEGIN PRIVATE KEY-----', 'AAAA', '-----END PRIVATE KEY-----', '</key>', '',
  ].join('\n')).toString('base64'),
};

test('starts the VPN tunnel before querying IPPure and accepts residential risk below 40', async () => {
  const { calls, dependencies } = createHarness();
  const result = await probeResidentialExit(server, dependencies);

  assert.equal(result.residential, true);
  assert.equal(result.source, 'ippure-openvpn-egress');
  assert.equal(result.ip, '198.51.100.7');
  assert.equal(result.riskScore, 39);
  assert.equal(calls.fetch.length, 1);
  assert.equal(calls.fetch[0].url, 'https://my.ippure.com/v1/info');
  assert.equal(calls.spawn[0].command, 'sudo');
  assert.ok(calls.spawn[0].args.includes('openvpn'));
  assert.match(calls.written[0][1], /redirect-gateway def1/);
  assert.equal(calls.child.killed, true);
  assert.equal(calls.removed.length, 1);
});

test('keeps an IPPure non-residential or risk-40 exit out', async () => {
  const { dependencies } = createHarness({ info: { ip: '198.51.100.7', isResidential: true, riskScore: 40 } });
  const result = await probeResidentialExit(server, dependencies);
  assert.equal(result.residential, false);
  assert.equal(result.source, 'ippure-openvpn-egress');
});

test('rejects executable OpenVPN directives before starting the privileged process', async () => {
  const { calls, dependencies } = createHarness();
  const unsafe = {
    ...server,
    configDataBase64: Buffer.from(`up /tmp/untrusted-hook\n${Buffer.from(server.configDataBase64, 'base64').toString('utf8')}`).toString('base64'),
  };
  const result = await probeResidentialExit(unsafe, dependencies);
  assert.equal(result.residential, false);
  assert.equal(result.source, 'openvpn-probe-failed');
  assert.equal(calls.spawn.length, 0);
  assert.equal(calls.fetch.length, 0);
});

test('drops a failed VPN tunnel without querying IPPure or applying hostname fallback', async () => {
  const { calls, dependencies } = createHarness({ tunnelReady: false });
  const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
  assert.equal(result.residential, false);
  assert.equal(result.source, 'openvpn-probe-failed');
  assert.equal(calls.fetch.length, 0);
  assert.equal(calls.removed.length, 1);
});

test('falls back only when IPPure fails but an independent egress check succeeds', async () => {
  for (const message of ['IPPure unavailable', 'IPPure exit check timeout']) {
    const { calls, dependencies } = createHarness({
      fetchError: new Error(message),
      connectivityAvailable: true,
    });
    const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
    assert.equal(result.residential, true, message);
    assert.equal(result.source, 'homeguardian-hostname-fallback', message);
    assert.equal(calls.connectivity.length, 2, message);
  }
});

test('treats an HTTP response from an independent egress endpoint as proof of connectivity', async () => {
  const { dependencies } = createHarness({
    fetchError: new Error('IPPure unavailable'),
    connectivityAvailable: true,
    connectivityStatus: 403,
  });
  const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
  assert.equal(result.residential, true);
  assert.equal(result.source, 'homeguardian-hostname-fallback');
});

test('drops the relay when both IPPure and independent egress checks fail', async () => {
  const { calls, dependencies } = createHarness({ fetchError: new Error('IPPure exit check timeout') });
  const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
  assert.equal(result.residential, false);
  assert.equal(result.source, 'network-unreachable');
  assert.equal(calls.connectivity.length, 2);
});

test('falls back when IPPure returns an error response but the tunnel is still live', async () => {
  const { calls, dependencies } = createHarness({
    ippureResponse: new Response('service unavailable', { status: 503 }),
  });
  const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
  assert.equal(result.residential, true);
  assert.equal(result.source, 'homeguardian-hostname-fallback');
  assert.equal(calls.connectivity.length, 0);
});

test('drops the relay if its tunnel exits while the IPPure request is in flight', async () => {
  const { dependencies } = createHarness({
    fetchError: new Error('network unavailable'),
    tunnelDropsDuringLookup: true,
  });
  const result = await probeResidentialExit({ ...server, hostName: 'vpn123456' }, dependencies);
  assert.equal(result.residential, false);
  assert.equal(result.source, 'openvpn-probe-failed');
});

test('probes servers sequentially and returns only residential exits', async () => {
  const order = [];
  const classifications = [];
  let queryCount = 0;
  const servers = [
    { ...server, ip: '203.0.113.10' },
    {
      ...server,
      ip: '203.0.113.11',
      configDataBase64: Buffer.from(Buffer.from(server.configDataBase64, 'base64').toString('utf8').replace('203.0.113.10', '203.0.113.11')).toString('base64'),
    },
  ];
  const results = await probeAllResidentialExits(servers, {
    async makeTemp() { return '/tmp/openvpn-probe-test'; },
    async writeText() {},
    async removeTemp() {},
    async fetcher(url) {
      order.push(`fetch:${url}`);
      queryCount++;
      return Response.json({ ip: '198.51.100.7', isResidential: queryCount === 1, riskScore: 1 });
    },
    spawnProcess(command, args) {
      order.push('spawn');
      const child = new EventEmitter();
      child.stdout = new PassThrough();
      child.stderr = new PassThrough();
      child.killed = false;
      child.kill = signal => {
        child.killed = true;
        queueMicrotask(() => child.emit('exit', null, signal));
        return true;
      };
      queueMicrotask(() => child.stdout.write('Initialization Sequence Completed\n'));
      return child;
    },
    onResult(result) { classifications.push(result.source); },
  });
  assert.deepEqual(order, ['spawn', 'fetch:https://my.ippure.com/v1/info', 'spawn', 'fetch:https://my.ippure.com/v1/info']);
  assert.deepEqual(classifications, ['ippure-openvpn-egress', 'ippure-openvpn-egress']);
  assert.deepEqual(results.map(item => item.ip), ['203.0.113.10']);
});
