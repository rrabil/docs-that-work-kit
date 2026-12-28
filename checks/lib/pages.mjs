/**
 * How a site names its pages and Markdown twins.
 *
 * Two page styles, set by `page_style` in sample.meta.yml:
 *   folders (default): page /guide/ is guide/index.html, twin guide/index.md.
 *     Used by Docusaurus and MkDocs.
 *   flat: page guide.html, twin guide.llms.md. Used by Quarto with
 *     llms-txt on. The home page is index.html.
 *
 * `twin_url_pattern` names the twin. {page} stands for the page's folder
 * path (folders style). {stem} stands for the page's file name without
 * .html (flat style). The default for folders is "{page}index.md".
 */
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {isForwardingPage, listPages, pageHtml} from './build.mjs';
import {topPageRel} from './meta.mjs';

export const pageStyle = (meta) => (meta?.page_style === 'flat' ? 'flat' : 'folders');
const pattern = (meta) => meta?.twin_url_pattern ?? '{page}index.md';

/** Pages in the build, as site-relative paths (folders) or file names (flat). */
export function listPagesFor(buildDir, meta) {
  if (pageStyle(meta) === 'folders') return listPages(buildDir);
  return readdirSync(buildDir, {withFileTypes: true})
    .filter((e) => e.isFile() && /\.html$/i.test(e.name) && e.name !== '404.html')
    .map((e) => e.name)
    .filter((name) => !isForwardingPage(readFileSync(path.join(buildDir, name), 'utf8')))
    .sort();
}

export const pageHtmlFor = (buildDir, rel, meta) =>
  pageStyle(meta) === 'folders' ? pageHtml(buildDir, rel) : path.join(buildDir, rel);

/** Site-relative path of a page's twin, for example "guide/index.md" or "guide.llms.md". */
export function twinRelFor(rel, meta) {
  if (pageStyle(meta) === 'folders') return pattern(meta).replace('{page}', rel);
  return pattern(meta).replace('{stem}', rel.replace(/\.html$/i, ''));
}

export const twinFileFor = (buildDir, rel, meta) => path.join(buildDir, twinRelFor(rel, meta));

/** A top_pages entry ("/", "/guide/") as the same page path that listPagesFor returns. */
export function topRelFor(p, meta) {
  if (pageStyle(meta) === 'folders') return topPageRel(p);
  return p === '/' ? 'index.html' : p.replace(/^\/+/, '');
}
