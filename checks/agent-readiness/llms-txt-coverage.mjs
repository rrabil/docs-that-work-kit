/**
 * llms-txt-coverage (hard): llms.txt lists every page once, as an
 * absolute link to the page's twin, and every entry resolves in the
 * build. Soft warnings: top_pages are not listed first, or an entry has
 * no one-line description.
 */
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {markdownLinks} from '../lib/build.mjs';
import {listPagesFor, topRelFor, twinRelFor} from '../lib/pages.mjs';

export default {
  id: 'llms-txt-coverage',
  title: 'llms.txt lists every page, top pages first',
  tier: 'hard',
  needs: ['build'],
  async run({buildDir, root, meta}) {
    const failures = [];
    const warnings = [];
    const file = path.join(buildDir, 'llms.txt');
    if (!existsSync(file)) return {failures: ['No llms.txt at the root of the build.'], warnings};
    const text = readFileSync(file, 'utf8');
    const entries = markdownLinks(text).map((l) => l.target);
    const lines = text.split('\n').filter((l) => /^\s*-\s*\[/.test(l));
    const expected = listPagesFor(buildDir, meta).map((rel) => `${root}${twinRelFor(rel, meta)}`);

    for (const url of expected) {
      const n = entries.filter((e) => e === url).length;
      if (n === 0) failures.push(`No entry for ${url}.`);
      if (n > 1) failures.push(`${url} is listed ${n} times; list each page once.`);
    }
    for (const e of entries) {
      if (!/^https?:\/\//.test(e)) {
        failures.push(`Entry \`${e}\` is not an absolute URL.`);
        continue;
      }
      if (e.startsWith(root) && !existsSync(path.join(buildDir, ...e.slice(root.length).split(/[?#]/)[0].split('/').filter(Boolean))))
        failures.push(`Entry ${e} points to a file that is not in the build.`);
    }
    const top = (meta?.top_pages ?? []).map((p) => `${root}${twinRelFor(topRelFor(p, meta), meta)}`);
    const firstEntries = entries.slice(0, top.length);
    if (top.length && top.some((u, i) => firstEntries[i] !== u))
      warnings.push(`The first ${top.length} entries should be the top_pages in order: ${top.join(', ')}.`);
    for (const l of lines) if (!/\)\s*:\s*\S/.test(l)) warnings.push(`Entry has no description: ${l.trim()}`);
    return {failures, warnings, summary: failures.length ? undefined : `llms.txt lists all ${expected.length} page(s).`};
  },
};
