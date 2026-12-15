import inquiry from '../api/inquiry.js';
import config from '../vercel.json' with { type: 'json' };
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.PORT) || 3000;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

export function createSiteServer(handler = inquiry) {
  return createServer(async (req, res) => {
    if (req.url.split('?')[0] === '/api/inquiry') return handler(req, res);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = decodeURIComponent(url.pathname);
      const page = /^\/(index|developers|gyms|memo|contact)(?:\.html\/?|\/)?$/.exec(pathname);
      const redirect = config.redirects.find(rule => rule.source === pathname.replace(/\/$/, ''));
      const target = redirect?.destination ?? (page && (page[1] === 'index' ? '/' : '/' + page[1]));
      if (target && pathname !== target) {
        res.writeHead(308, { Location: target + url.search }).end();
        return;
      }
      if (pathname.split('/').some(part => part.startsWith('.'))) throw new Error('Hidden path');
      if (/^\/(node_modules|api)\//.test(pathname)) throw new Error('Private path');
      let file = resolve(root, pathname === '/' ? 'index.html' : pathname.slice(1));
      if (!extname(file)) file += '.html';
      if (!file.startsWith(root + sep) || !(await stat(file)).isFile()) throw new Error('Missing file');
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : '404 Not Found');
    }
  });
}

if (process.argv[1] === import.meta.filename) {
  createSiteServer().listen(port, () => console.log(`Playfield Labs → http://localhost:${port}`));
}
