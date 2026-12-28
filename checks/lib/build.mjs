/** Helpers that read a finished build folder. */
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import path from 'node:path';

/**
 * True for a page that only forwards an old address to a new one. Redirect
 * plugins write these with an instant refresh. A delayed refresh is a real page.
 */
export function isForwardingPage(html) {
  const tags = html.match(/<meta\b[^>]*>/gi) ?? [];
  return tags.some((t) => /http-equiv=["']?refresh\b/i.test(t) && /content=["']?\s*0\s*;\s*url=/i.test(t));
}

/**
 * Every page folder in the build that has an index.html, as site-relative
 * paths ("" for home, "guide/" ...). Forwarding pages are left out, because
 * they have no content of their own.
 */
export function listPages(buildDir) {
  const pages = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      if (!e.isDirectory() || e.name === 'assets') continue;
      walk(path.join(dir, e.name), `${rel}${e.name}/`);
    }
    const file = path.join(dir, 'index.html');
    if (existsSync(file) && !isForwardingPage(readFileSync(file, 'utf8'))) pages.push(rel);
  };
  walk(buildDir, '');
  return pages.sort();
}

export const pageHtml = (buildDir, rel) => path.join(buildDir, ...rel.split('/').filter(Boolean), 'index.html');
export const pageTwin = (buildDir, rel) => path.join(buildDir, ...rel.split('/').filter(Boolean), 'index.md');

/** Markdown links outside code: [{text, target, line}] */
export function markdownLinks(md) {
  const out = [];
  let fence = null;
  md.split('\n').forEach((line, i) => {
    const f = line.match(/^\s*(`{3,}|~{3,})/);
    if (f) {
      if (!fence) fence = f[1][0];
      else if (f[1][0] === fence) fence = null;
      return;
    }
    if (fence) return;
    line.split(/(`[^`]*`)/).forEach((part, j) => {
      if (j % 2 === 1) return;
      for (const m of part.matchAll(/\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        out.push({text: m[1], target: m[2], line: i + 1});
      }
    });
  });
  return out;
}
