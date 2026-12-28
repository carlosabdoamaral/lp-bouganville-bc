// Servidor local, só neste computador: npm run dev  (PORTA=4173 por padrão)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { join, normalize, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
export function serve(pasta = 'dist', porta = 4173) {
  const s = createServer(async (req, res) => {
    try {
      let p = join(pasta, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
      if ((await stat(p)).isDirectory()) p = join(p, 'index.html');
      let corpo = await readFile(p);
      const cab = { 'Content-Type': TIPOS[extname(p)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
      if (/html|css|js|svg|txt/.test(extname(p))) {
        corpo = gzipSync(corpo);
        cab['Content-Encoding'] = 'gzip';
      }
      res.writeHead(200, cab).end(corpo);
    } catch {
      res.writeHead(404).end('404');
    }
  });
  return new Promise((ok) => s.listen(porta, '127.0.0.1', () => ok(s)));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await import('./build.mjs');
  const porta = Number(process.env.PORTA || 4173);
  await serve('dist', porta);
  console.log(`Aberto em http://localhost:${porta}`);
}
