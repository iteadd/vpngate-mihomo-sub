import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import zlib from 'node:zlib';
import { buildStatic } from '../scripts/build-static.mjs';
import { copyWorkerAssets } from '../scripts/build-worker-assets.mjs';
import { copySiteAssets, siteAssets } from '../scripts/site-assets.mjs';

async function outputDirectory(t) {
  const output = await mkdtemp(join(tmpdir(), 'vpngate-static-'));
  t.after(() => rm(output, { recursive: true, force: true }));
  return output;
}

const includeFixtureRelays = async servers => servers.map(server => ({
  ...server,
  residential: true,
  residentialCheck: { source: 'test' },
}));

test('Worker assets bundle the snapshot from the checked-out repository', async t => {
  const project = await mkdtemp(join(tmpdir(), 'vpngate-worker-project-'));
  const staging = await mkdtemp(join(tmpdir(), 'vpngate-worker-assets-'));
  t.after(() => Promise.all([
    rm(project, { recursive: true, force: true }),
    rm(staging, { recursive: true, force: true }),
  ]));
  const snapshot = JSON.stringify({ residentialCount: 1, servers: [{ ip: '192.0.2.1' }] });
  await mkdir(join(project, 'generated'));
  await writeFile(join(project, 'generated', 'snapshot.json'), snapshot);
  await copyWorkerAssets(project, staging, async directory => {
    await writeFile(join(directory, 'index.html'), '<html></html>');
  });
  assert.equal(await readFile(join(staging, 'generated', 'snapshot.json'), 'utf8'), snapshot);
  assert.equal(await readFile(join(staging, 'index.html'), 'utf8'), '<html></html>');
});

test('a failed upstream refresh preserves the last published subscription', {
  skip: !zlib.zstdDecompressSync,
}, async t => {
  const output = await outputDirectory(t);
  const subscription = join(output, 'subscription.yaml');
  await writeFile(subscription, 'last successful subscription');
  t.mock.method(globalThis, 'fetch', async () => new Response('unavailable', { status: 503 }));
  await assert.rejects(buildStatic('https://example.com/project/', output), /503/);
  assert.equal(await readFile(subscription, 'utf8'), 'last successful subscription');
});

test('refuses to publish other files from a previously used output directory', {
  skip: !zlib.zstdDecompressSync,
}, async t => {
  const output = await outputDirectory(t);
  await writeFile(join(output, 'notes.txt'), 'unrelated file');
  await assert.rejects(buildStatic('https://example.com/project/', output), /Unexpected file/);
});

test('copies the site, translation module and all guides with the same relative URLs', async t => {
  const output = await outputDirectory(t);
  await copySiteAssets(output);
  for (const [file, source] of siteAssets) {
    assert.deepEqual(await readFile(join(output, file)), await readFile(source));
  }
  assert.ok(siteAssets.has('index.html') && siteAssets.has('i18n.mjs'));
  for (const locale of ['en', 'zh-CN', 'es', 'hi', 'ar', 'ja', 'ko']) {
    const image = await readFile(join(output, 'docs/images', locale + '-guide.png'));
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  }
});

test('an existing subscription fetches revised rule bytes from a fresh Pages deployment', {
  skip: !zlib.zstdDecompressSync,
}, async t => {
  const fixture = await outputDirectory(t);
  const first = await outputDirectory(t);
  const second = await outputDirectory(t);
  // Generate throwaway credentials so the fixture exercises the actual converter.
  const certFile = join(fixture, 'cert.pem');
  const keyFile = join(fixture, 'key.pem');
  const cert = spawnSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
    '-subj', '/CN=example.test', '-keyout', keyFile, '-out', certFile,
  ]);
  if (cert.error?.code === 'ENOENT') return t.skip('OpenSSL is required to generate a test certificate');
  assert.equal(cert.status, 0, 'OpenSSL should generate the temporary test certificate');
  const pem = (await readFile(certFile, 'utf8')).trim();
  const key = (await readFile(keyFile, 'utf8')).trim();
  const profile = [
    'client', 'dev tun', 'proto udp', 'remote 192.0.2.25 1194', 'cipher AES-128-CBC',
    '<ca>', pem, '</ca>', '<cert>', pem, '</cert>', '<key>', key, '</key>',
  ].join('\n');
  const csv = [
    '#HostName,IP,Score,Ping,Speed,CountryLong,CountryShort,NumVpnSessions,Uptime,TotalUsers,TotalTraffic,LogType,Operator,Message,OpenVPN_ConfigData_Base64',
    'vpn123456,192.0.2.25,10,20,300,Japan,JP,1,2,3,4,none,test,test,' + Buffer.from(profile).toString('base64'),
  ].join('\n');
  let revision = 1;
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).includes('www.vpngate.net')) return new Response(csv);
    const header = Buffer.alloc(14);
    header.write('MRS\x01');
    header[4] = String(url).includes('/geoip/') ? 1 : 0;
    header.writeBigInt64BE(BigInt(revision), 5);
    return new Response(zlib.zstdCompressSync(header));
  });
  const base = 'https://example.com/pages/';
  await buildStatic(base, first, { classifyResidentialServers: includeFixtureRelays });
  revision = 2;
  await buildStatic(base, second, { classifyResidentialServers: includeFixtureRelays });
  for (const output of [first, second]) {
    const snapshot = JSON.parse(await readFile(join(output, 'api/servers.json'), 'utf8'));
    const subscription = await readFile(join(output, 'subscription.yaml'), 'utf8');
    assert.ok(subscription.startsWith('# VPN Gate snapshot (UTC): ' + new Date(snapshot.updatedAt).toISOString() + '\n'));
    assert.match(subscription, /^# OpenVPN relays: 1$/m);
  }
  const urls = async dir => [...(await readFile(join(dir, 'subscription.yaml'), 'utf8'))
    .matchAll(/^    url: (".*")$/gm)].map(match => JSON.parse(match[1]));
  const oldURLs = await urls(first);
  assert.equal(oldURLs.length, 5);
  assert.deepEqual(oldURLs, await urls(second));
  for (const url of oldURLs) {
    assert.ok(url.startsWith(base + 'rules/'));
    const path = url.slice(base.length);
    assert.match(path, /^rules\/[a-z-]+\.mrs$/);
    const current = zlib.zstdDecompressSync(await readFile(join(second, path)));
    assert.equal(current.readBigInt64BE(5), 2n);
  }
  assert.equal((await readFile(join(second, 'index.html'), 'utf8')).includes('<html'), true);
});
