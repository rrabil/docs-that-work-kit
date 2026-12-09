/**
 * A small static file server that behaves like GitHub Pages for the
 * questions the checks ask: index.html for folders, a 301 redirect from
 * /page to /page/, and the site's 404.html with a real 404 status.
 * Used to test a build before it ships, so the HTTP checks see what an
 * agent would see on the live site.
 */
import {createServer} from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

async function isFile(p) {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
}
async function isDir(p) {
  try {
    return (await stat(p)).isDirectory();
  } catch {
    return false;
  }
}

/**
 * Serve `buildDir` under `basePath` (for example "/my-sample/").
 * Resolves to {origin, close()}.
 */
export function serveBuild(buildDir, basePath = '/', port = 0) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    const send = async (status, file, headers = {}) => {
      const body = await readFile(file);
      res.writeHead(status, {'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream', ...headers});
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const notFound = async () => {
      const page = path.join(buildDir, '404.html');
      if (await isFile(page)) return send(404, page);
      res.writeHead(404, {'content-type': 'text/plain'});
      res.end('Not found');
    };
    if (!pathname.startsWith(basePath) && `${pathname}/` !== basePath) return notFound();
    if (`${pathname}/` === basePath) {
      res.writeHead(301, {location: basePath});
      return res.end();
    }
    const rel = pathname.slice(basePath.length);
    const target = path.normalize(path.join(buildDir, rel));
    if (!target.startsWith(path.normalize(buildDir))) return notFound();
    if (await isFile(target)) return send(200, target);
    if (await isDir(target)) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, {location: `${pathname}/${url.search}`});
        return res.end();
      }
      const index = path.join(target, 'index.html');
      if (await isFile(index)) return send(200, index);
    }
    if (await isFile(`${target}.html`)) return send(200, `${target}.html`);
    return notFound();
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const {port} = server.address();
      resolve({origin: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(r))});
    });
  });
}
