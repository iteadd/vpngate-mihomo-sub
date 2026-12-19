import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { extname, join } from 'node:path';
import { handleRequest, subscriptionPath } from './api.mjs';
import { openCache } from './cache.mjs';
import { siteAssets } from './scripts/site-assets.mjs';

const port = Number(process.env.PORT || 18788);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535');
const origin = 'http://127.0.0.1:' + port;
const cacheRoot = process.env.XDG_CACHE_HOME ||
  join(homedir(), process.platform === 'darwin' ? 'Library/Caches' : '.cache');
const getSnapshot = await openCache(join(cacheRoot, 'vpngate-mihomo-sub', 'servers.json'), fetchServers, { residentialOnly: true });

const mimeTypes = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.png': 'image/png',
};
async function serveAsset(request) {
  const path = new URL(request.url).pathname;
  const file = siteAssets.get(path === '/' ? 'index.html' : path.slice(1));
  if (!file) return new Response(null, { status: 404 });
  const content = await readFile(file);
  return new Response(request.method === 'HEAD' ? null : content, {
    headers: { 'Content-Type': mimeTypes[extname(file)], 'Cache-Control': 'no-cache' },
  });
}

const server = createServer(async (req, res) => {
  try {
    const request = new Request(origin + req.url, { method: req.method });
    const response = await handleRequest(request, getSnapshot, serveAsset);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
  } catch (error) {
    console.error('Request failed', error.message);
    res.writeHead(500).end();
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port already in use. Set PORT to a different port.' : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('Server browser', origin + '/');
  console.log('Mihomo subscription', origin + subscriptionPath);
});
