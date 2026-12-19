import { copyFile, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { copySiteAssets } from './site-assets.mjs';

export async function copyWorkerAssets(project, staging, copyAssets = copySiteAssets) {
  await copyAssets(staging);
  await mkdir(join(staging, 'generated'), { recursive: true });
  await copyFile(join(project, 'generated', 'snapshot.json'), join(staging, 'generated', 'snapshot.json'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const project = fileURLToPath(new URL('../', import.meta.url));
  const wrangler = join(project, '.wrangler');
  await mkdir(wrangler, { recursive: true });
  const staging = await mkdtemp(join(wrangler, 'build-assets-'));
  const assets = join(wrangler, 'site-assets');
  try {
    await copyWorkerAssets(project, staging);
    await rm(assets, { recursive: true, force: true });
    await rename(staging, assets);
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
