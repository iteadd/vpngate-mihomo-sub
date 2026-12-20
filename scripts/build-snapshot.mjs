import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeSnapshot } from '../api.mjs';
import { fetchServers } from '../vpngate.mjs';
import { probeAllResidentialExits } from './openvpn-probe.mjs';

export async function buildSnapshot({ load = fetchServers, output = 'generated/snapshot.json' } = {}) {
  const probeCounts = {};
  const snapshot = await makeSnapshot(await load(), {
    residentialOnly: true,
    filterResidentialServers: (servers, options) => probeAllResidentialExits(servers, {
      ...options,
      onResult(result) {
        probeCounts[result.source] = (probeCounts[result.source] || 0) + 1;
      },
    }),
  });
  if (!snapshot.subscription?.count) {
    throw new Error('没有筛选出可转换的住宅候选节点');
  }
  const destination = resolve(output);
  await mkdir(dirname(destination), { recursive: true });
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(snapshot) + '\n', { mode: 0o644 });
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
  return { ...snapshot, probeCounts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const snapshot = await buildSnapshot({ output: process.argv[2] || 'generated/snapshot.json' });
    console.log(`已生成住宅订阅：${snapshot.subscription.count} 个节点（源列表 ${snapshot.data.sourceCount} 条）`);
    console.log(`探测结果：IPPure有效响应 ${snapshot.probeCounts['ippure-openvpn-egress'] || 0}，IPPure异常但联网 ${snapshot.probeCounts['homeguardian-hostname-fallback'] || 0}，网络不可达 ${snapshot.probeCounts['network-unreachable'] || 0}，OpenVPN失败 ${snapshot.probeCounts['openvpn-probe-failed'] || 0}`);
    console.log(`订阅住宅节点：IPPure ${snapshot.data.ippureCount || 0}，HomeGuardian回退 ${snapshot.data.fallbackCount || 0}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
