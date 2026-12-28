/**
 * twin-links (hard): links inside twins work for an agent that copied the
 * Markdown somewhere else. No relative or root-relative links, and every
 * link to another page on this site points to that page's .md twin.
 */
import {readFileSync, existsSync} from 'node:fs';
import {markdownLinks} from '../lib/build.mjs';
import {listPagesFor, twinFileFor, twinRelFor} from '../lib/pages.mjs';

export default {
  id: 'twin-links',
  title: 'Links in twins are absolute and point to .md',
  tier: 'hard',
  needs: ['build'],
  async run({buildDir, root, meta}) {
    const failures = [];
    let checked = 0;
    for (const rel of listPagesFor(buildDir, meta)) {
      const file = twinFileFor(buildDir, rel, meta);
      if (!existsSync(file)) continue; // the twins check reports this
      for (const link of markdownLinks(readFileSync(file, 'utf8'))) {
        const t = link.target;
        if (t.startsWith('#') || /^(mailto|tel):/i.test(t)) continue;
        checked++;
        const where = `/${twinRelFor(rel, meta)} line ${link.line}`;
        if (!/^[a-z][a-z0-9+.-]*:/i.test(t)) {
          failures.push(`${where}: \`${t}\` is a relative link. Use the full twin URL.`);
          continue;
        }
        if (!t.startsWith(root)) continue; // another site
        const p = t.split(/[?#]/)[0];
        const last = p.slice(root.length).split('/').pop();
        const isFile = /\.[a-z0-9]+$/i.test(last);
        if (!isFile || (/\.html?$/i.test(last)))
          failures.push(`${where}: \`${t}\` points to an HTML page. Point it to the page's twin.`);
      }
    }
    return {failures, warnings: [], summary: failures.length ? undefined : `${checked} link(s) in twins are absolute; site links point to .md.`};
  },
};
