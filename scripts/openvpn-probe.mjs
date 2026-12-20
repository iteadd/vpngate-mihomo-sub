import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodeProfile, validateServer } from '../public/subscription.mjs';
import { classifyHomeGuardianHost } from '../residential.mjs';

const OPENVPN_CONNECT_TIMEOUT_MS = 25_000;
const IPPURE_TIMEOUT_MS = 12_000;
const EGRESS_CHECK_TIMEOUT_MS = 8_000;
const OPENVPN_KEEPALIVE_MS = 5_000;
const EGRESS_CHECK_URLS = ['https://api.ipify.org?format=json', 'https://icanhazip.com/'];

function stopProcess(child) {
  if (!child || child.exitCode !== null && child.exitCode !== undefined || child.signalCode) return Promise.resolve();
  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    child.once('exit', finish);
    child.once('error', finish);
    const timer = setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { /* 进程可能已在清理期间退出。 */ }
      finish();
    }, OPENVPN_KEEPALIVE_MS);
    timer.unref?.();
    try { child.kill('SIGTERM'); } catch { finish(); }
  });
}

function waitForTunnel(command, args, timeoutMs, onChild) {
  return new Promise((resolve, reject) => {
    const child = command('sudo', ['-n', 'openvpn', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    onChild(child);
    let output = '';
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
    };
    const onData = chunk => {
      output = (output + chunk.toString()).slice(-24_000);
      if (output.includes('Initialization Sequence Completed')) finish(null, child);
      if (/AUTH_FAILED|Exiting due to fatal error|Cannot open TUN|ERROR:.*(certificate|key)/i.test(output)) {
        finish(new Error(output.split(/\r?\n/).filter(Boolean).slice(-5).join(' | ')));
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.once('error', error => finish(error));
    child.once('exit', (code, signal) => finish(new Error(`OpenVPN exited before tunnel was ready (code=${code}, signal=${signal}): ${output.slice(-1200)}`)));
    const timer = setTimeout(() => finish(new Error(`OpenVPN handshake timeout after ${timeoutMs} ms`)), timeoutMs);
    timer.unref?.();
  });
}

class IpPureResponseError extends Error {}

async function fetchCallerInfo(fetcher = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('IPPure exit check timeout')), IPPURE_TIMEOUT_MS);
  timer.unref?.();
  try {
    const response = await fetcher('https://my.ippure.com/v1/info', {
      headers: { accept: 'application/json', 'user-agent': 'vpngate-mihomo-sub/0.2.0' },
      signal: controller.signal,
    });
    if (!response.ok) throw new IpPureResponseError(`IPPure exit lookup HTTP ${response.status}`);
    let info;
    try {
      info = await response.json();
    } catch {
      throw new IpPureResponseError('IPPure exit lookup returned invalid JSON');
    }
    if (typeof info?.ip !== 'string' || typeof info.isResidential !== 'boolean') {
      throw new IpPureResponseError('IPPure exit lookup omitted IP or residential flag');
    }
    const score = Number(info.riskScore ?? info.fraudScore);
    if (!Number.isFinite(score)) throw new IpPureResponseError('IPPure exit lookup omitted risk score');
    return { ip: info.ip, residential: info.isResidential && score < 40, riskScore: score };
  } finally {
    clearTimeout(timer);
  }
}

async function canReachInternet(fetcher = fetch) {
  const checks = await Promise.all(EGRESS_CHECK_URLS.map(async url => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), EGRESS_CHECK_TIMEOUT_MS);
    timer.unref?.();
    try {
      const response = await fetcher(url, { headers: { accept: 'application/json, text/plain' }, signal: controller.signal });
      return Number.isInteger(response?.status);
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }));
  return checks.some(Boolean);
}

export async function probeResidentialExit(server, {
  fetcher = fetch,
  spawnProcess = spawn,
  makeTemp = mkdtemp,
  removeTemp = rm,
  writeText = writeFile,
  tempRoot = tmpdir(),
  connectTimeoutMs = OPENVPN_CONNECT_TIMEOUT_MS,
} = {}) {
  const dir = await makeTemp(join(tempRoot, 'vpngate-openvpn-'));
  const profilePath = join(dir, 'client.ovpn');
  let child;
  let tunnelReady = false;
  const started = Date.now();
  try {
    const profileError = validateServer(server, () => true);
    if (profileError) throw new Error(`Invalid VPN Gate profile: ${profileError}`);
    let profile = decodeProfile(server.configDataBase64);
    if (!/^\s*redirect-gateway\b/im.test(profile)) profile += '\nredirect-gateway def1\n';
    await writeText(profilePath, profile, { mode: 0o600 });
    child = await waitForTunnel(spawnProcess, [
      '--config', profilePath,
      '--connect-timeout', String(Math.ceil(connectTimeoutMs / 1000)),
      '--connect-retry-max', '1', '--auth-nocache', '--verb', '3',
    ], connectTimeoutMs, process => { child = process; });
    tunnelReady = true;
    const exit = await fetchCallerInfo(fetcher);
    return {
      residential: exit.residential,
      source: 'ippure-openvpn-egress',
      ip: exit.ip,
      riskScore: exit.riskScore,
      elapsedMs: Date.now() - started,
      vpnGateServerIP: server.ip,
    };
  } catch (error) {
    const tunnelRunning = tunnelReady && child?.exitCode == null && child?.signalCode == null;
    const internetReachable = tunnelRunning && (
      error instanceof IpPureResponseError || await canReachInternet(fetcher)
    );
    if (internetReachable) {
      return {
        residential: classifyHomeGuardianHost(server.hostName),
        source: 'homeguardian-hostname-fallback',
        reason: error instanceof Error ? error.message : String(error),
        elapsedMs: Date.now() - started,
        vpnGateServerIP: server.ip,
      };
    }
    return {
      residential: false,
      source: tunnelRunning ? 'network-unreachable' : 'openvpn-probe-failed',
      reason: error instanceof Error ? error.message : String(error),
      elapsedMs: Date.now() - started,
      vpnGateServerIP: server.ip,
    };
  } finally {
    if (child) await stopProcess(child).catch(() => {});
    await removeTemp(dir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function probeAllResidentialExits(servers, options = {}) {
  const { onResult, ...probeOptions } = options;
  const results = [];
  for (const server of servers) {
    const result = await probeResidentialExit(server, probeOptions);
    onResult?.(result, server);
    if (result.residential) results.push({ ...server, residentialCheck: result });
  }
  return results;
}
