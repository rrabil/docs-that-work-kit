/** Reads sample.meta.yml with a real YAML parser (K19). */
import {readFileSync, existsSync} from 'node:fs';
import {parseDocument} from 'yaml';

export function readMeta(file) {
  if (!existsSync(file)) {
    return {meta: null, errors: [`${file} not found. Every sample needs a sample.meta.yml at its root.`]};
  }
  const doc = parseDocument(readFileSync(file, 'utf8'), {uniqueKeys: true});
  if (doc.errors.length) {
    return {meta: null, errors: doc.errors.map((e) => `YAML error in sample.meta.yml: ${e.message.split('\n')[0]}`)};
  }
  return {meta: doc.toJS(), errors: []};
}

/** "https://host/base" -> {origin, basePath: "/base/"} */
export function siteRoot(meta) {
  const u = new URL(meta.links.live);
  const basePath = u.pathname.endsWith('/') ? u.pathname : `${u.pathname}/`;
  return {origin: u.origin, basePath, root: u.origin + basePath};
}

/** "/getting-started" -> "getting-started/" (relative to the site root) */
export function topPageRel(p) {
  return p.replace(/^\/+/, '').replace(/([^/])$/, '$1/');
}
