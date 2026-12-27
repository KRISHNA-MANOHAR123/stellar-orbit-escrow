import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_ROOT = path.resolve(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 4102;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

export function resolveSafeDistPath(reqUrl, root = DIST_ROOT) {
  let decoded;
  try { decoded = decodeURIComponent((reqUrl || '/').split('?')[0]); }
  catch { return null; }
  if (decoded.includes('\0')) return null;
  const rel = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const resolved = path.resolve(root, rel);
  const rootPrefix = path.resolve(root) + path.sep;
  if (resolved !== path.resolve(root) && !resolved.startsWith(rootPrefix)) return null;
  return resolved;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  http.createServer((req, res) => {
    const sec = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
    if (req.url === '/api/health' && req.method === 'GET') {
      res.writeHead(200, { ...sec, 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ status: 'ok', service: 'stellar-orbit-escrow' }));
    }
    const target = resolveSafeDistPath(req.url);
    if (!target) {
      res.writeHead(403, { ...sec, 'Content-Type': 'text/plain' });
      return res.end('Forbidden');
    }
    if (fs.existsSync(target) && fs.statSync(target).isFile()) {
      res.writeHead(200, { ...sec, 'Content-Type': MIME[path.extname(target)] || 'application/octet-stream' });
      return fs.createReadStream(target).pipe(res);
    }
    res.writeHead(404, { ...sec, 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }).listen(PORT, () => console.log(`OrbitEscrow server listening on http://localhost:${PORT}`));
}
