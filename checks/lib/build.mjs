/** Helpers that read a finished build folder. */
import {readdirSync, existsSync} from 'node:fs';
import path from 'node:path';

/** Every page folder in the build that has an index.html, as site-relative paths ("" for home, "guide/" ...). */
export function listPages(buildDir) {
  const pages = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, {withFileTypes: true})) {
      if (!e.isDirectory() || e.name === 'assets') continue;
      walk(path.join(dir, e.name), `${rel}${e.name}/`);
    }
    if (existsSync(path.join(dir, 'index.html'))) pages.push(rel);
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
