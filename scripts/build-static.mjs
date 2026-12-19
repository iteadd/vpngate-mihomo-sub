import { lstat, mkdir, mkdtemp, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { makeSnapshot } from '../api.mjs';
import { filterResidentialServers } from '../residential.mjs';
import { ruleSources } from '../public/subscription.mjs';
import { fetchServers } from '../vpngate.mjs';
import { siteAssets, copySiteAssets } from './site-assets.mjs';

const officialRules = 'https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/';
const mrsMagic = Buffer.from([0x4d, 0x52, 0x53, 0x01]);
// Publish the subscription last so every URL in a new profile already exists.
const generated = ['.nojekyll', 'api/servers.json', 'subscription.yaml'];
const siteFiles = new Set([...siteAssets.keys(), ...generated]);
const siteDirectories = new Set(['api', 'docs', 'docs/images', 'rules']);
const ruleNames = new Set(ruleSources.map(([name]) => name + '.mrs'));

function publicDirectory(value) {
  const base = new URL(value);
  if (base.protocol !== 'https:' || base.username || base.password || base.search || base.hash) {
    throw new Error('Provide a public HTTPS URL without credentials, query parameters or a fragment');
  }
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return base;
}

async function downloadRule([name, source, behavior]) {
  const url = new URL(source + '.mrs', officialRules);
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Download failed for ${name} (HTTP ${response.status})`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  let decoded;
  try {
    decoded = zlib.zstdDecompressSync(bytes, { maxOutputLength: 64 * 1024 * 1024 });
  } catch {
    throw new Error(`Could not decompress the Zstandard data for ${name}`);
  }
  const expectedType = behavior === 'domain' ? 0 : 1;
  if (decoded.length <= 13 || !decoded.subarray(0, 4).equals(mrsMagic) ||
      decoded[4] !== expectedType || decoded.readBigInt64BE(5) <= 0n) {
    throw new Error(`Invalid MRS format, rule type or entry count for ${name}`);
  }
  return { filename: name + '.mrs', bytes };
}

async function checkOutput(output) {
  await mkdir(output, { recursive: true });
  if (!(await lstat(output)).isDirectory()) throw new Error('The output path must be a directory');
  async function checkDirectory(relative = '') {
    for (const entry of await readdir(join(output, relative), { withFileTypes: true })) {
      const path = relative ? relative + '/' + entry.name : entry.name;
      if (entry.isFile() && (siteFiles.has(path) || (relative === 'rules' && ruleNames.has(entry.name)))) continue;
      if (entry.isDirectory() && siteDirectories.has(path)) {
        await checkDirectory(path);
        continue;
      }
      throw new Error(`Unexpected file in the output directory: ${path}. Use a dedicated output directory.`);
    }
  }
  await checkDirectory();
}

export async function buildStatic(baseURL, directory = 'dist', {
  load = fetchServers,
  classifyResidentialServers = filterResidentialServers,
} = {}) {
  if (typeof zlib.zstdDecompressSync !== 'function') {
    throw new Error('Static builds require Node.js 22.15+ LTS or 24+ with Zstandard support');
  }
  const base = publicDirectory(baseURL);
  const output = resolve(directory);
  await checkOutput(output);

  const [feed, rules] = await Promise.all([load(), Promise.all(ruleSources.map(downloadRule))]);
  const rulesBaseURL = new URL('rules/', base);
  const { data, subscription } = await makeSnapshot(feed, {
    rulesBaseURL,
    residentialOnly: true,
    filterResidentialServers: classifyResidentialServers,
  });
  if (!subscription?.count) throw new Error('The feed contained no convertible servers');

  // Keep temporary files beside the site, outside the directory served or uploaded.
  const staging = await mkdtemp(join(dirname(output), '.vpngate-build-'));
  try {
    const stagedRules = join(staging, 'rules');
    const stagedSub = join(staging, 'subscription.yaml');
    await mkdir(stagedRules);
    for (const { filename, bytes } of rules) await writeFile(join(stagedRules, filename), bytes);
    await mkdir(join(staging, 'api'));
    await copySiteAssets(staging);
    await writeFile(join(staging, '.nojekyll'), '');
    await writeFile(join(staging, 'api/servers.json'), JSON.stringify(data));
    await writeFile(stagedSub, subscription.yaml);
    for (const folder of siteDirectories) await mkdir(join(output, folder), { recursive: true });
    for (const { filename } of rules) await rename(join(stagedRules, filename), join(output, 'rules', filename));
    for (const file of siteFiles) await rename(join(staging, file), join(output, file));
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  return { count: subscription.count, rules: rules.length, output, url: new URL('subscription.yaml', base).href };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const args = process.argv.slice(2);
    if (!args[0] || args.length > 2 || args[1] === '') {
      throw new Error('Usage: node scripts/build-static.mjs https://sub.example.com[/prefix/] [output-directory]');
    }
    const result = await buildStatic(...args);
    console.log(`Built ${result.count} servers and ${result.rules} rule sets in ${result.output}`);
    console.log(result.url);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
