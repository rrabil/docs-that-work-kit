/**
 * twins (hard): every HTML page in the build has a Markdown twin at
 * <page>/index.md, a <link rel="alternate" type="text/markdown"> tag
 * pointing at it, and the llms.txt directive line in the twin.
 */
import {readFileSync, existsSync} from 'node:fs';
import {listPages, pageHtml, pageTwin} from '../lib/build.mjs';

export default {
  id: 'twins',
  title: 'Every page has a Markdown twin',
  tier: 'hard',
  needs: ['build'],
  async run({buildDir, root}) {
    const failures = [];
    const pages = listPages(buildDir);
    const llms = `${root}llms.txt`;
    for (const rel of pages) {
      const name = `/${rel}`;
      if (!existsSync(pageTwin(buildDir, rel))) {
        failures.push(`${name}: no Markdown twin at ${name}index.md.`);
        continue;
      }
      const html = readFileSync(pageHtml(buildDir, rel), 'utf8');
      const href = `${root}${rel}index.md`;
      const links = html.match(/<link\b[^>]*>/gi) ?? [];
      if (!links.some((l) => l.includes('rel="alternate"') && l.includes('type="text/markdown"') && l.includes(`href="${href}"`))) {
        failures.push(`${name}: the HTML has no <link rel="alternate" type="text/markdown" href="${href}">.`);
      }
      const md = readFileSync(pageTwin(buildDir, rel), 'utf8');
      if (!md.includes(`](${llms})`)) failures.push(`${name}index.md: no directive line linking to ${llms}.`);
    }
    return {failures, warnings: [], summary: failures.length ? undefined : `${pages.length} page(s) have twins, alternate links, and twin directives.`};
  },
};
