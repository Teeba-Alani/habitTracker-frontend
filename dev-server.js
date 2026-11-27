// Local web server for development (plain Node.js, no packages):  npm start  ->  http://localhost:8080
// - serves the files of this folder; any other address gets index.html (so /settings, /calendar work)
// - forwards /api/* to the gateway (shared service), so the browser only ever talks to one address
// - sends the same security headers as nginx.conf in production
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 8080;
const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:3000';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json',
};
export const SECURITY_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

async function proxy(req, res) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const headers = {};
  for (const name of ['authorization', 'content-type', 'accept']) if (req.headers[name]) headers[name] = req.headers[name];
  try {
    const upstream = await fetch(GATEWAY + req.url, {
      method: req.method,
      headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
      redirect: 'manual',
    });
    const out = {};
    for (const name of ['content-type', 'location', 'x-request-id', 'retry-after']) {
      const v = upstream.headers.get(name);
      if (v) out[name] = v;
    }
    res.writeHead(upstream.status, out);
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.writeHead(503, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: { code: 'SERVICE_UNAVAILABLE', message: 'The server is not reachable right now. Please try again in a moment.' } }));
  }
}

async function serveFile(req, res) {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = normalize(join(ROOT, path));
  // Never serve anything outside this folder, or the server's own files.
  const inside = file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep);
  const blocked = /(^|[\\/])(\.|node_modules|tests|dev-server\.js|package)/.test(path);
  let target = join(ROOT, 'index.html');
  if (inside && !blocked && extname(file)) {
    try {
      if ((await stat(file)).isFile()) target = file;
    } catch {
      res.writeHead(404, SECURITY_HEADERS);
      return res.end('Not found');
    }
  }
  const body = await readFile(target);
  res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': TYPES[extname(target)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  return res.end(body);
}

export function createServer() {
  return http.createServer((req, res) => {
    const handle = req.url.startsWith('/api/') ? proxy : serveFile;
    handle(req, res).catch(() => {
      res.writeHead(500);
      res.end('Server error');
    });
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === normalize(process.argv[1])) {
  createServer().listen(PORT, () => console.log(`Frontend on http://localhost:${PORT}  (API -> ${GATEWAY})`));
}
