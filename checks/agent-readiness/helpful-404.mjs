/**
 * helpful-404 (soft): a missing page returns a real 404 status, and its
 * body links to every top page and to llms.txt.
 */
import {topRelFor} from '../lib/pages.mjs';

export default {
  id: 'helpful-404',
  title: 'The 404 page is real and helpful',
  tier: 'soft',
  needs: ['http'],
  async run({http, root, meta}) {
    const failures = [];
    const res = await http('this-page-does-not-exist-dtw-probe/');
    if (res.status !== 404) failures.push(`A missing page returned ${res.status}, not 404. Agents treat a 200 as real content.`);
    const body = await res.text();
    // Some builds shorten the HTML and leave out the quotes: href=/work/
    const hrefs = [...body.matchAll(/\bhref=(?:"([^"]+)"|'([^']+)'|([^\s"'>]+))/g)].map((m) => m[1] ?? m[2] ?? m[3]);
    const basePath = new URL(root).pathname;
    for (const p of meta?.top_pages ?? []) {
      const want = basePath + topRelFor(p, meta);
      if (!hrefs.some((h) => h === want || h === root + topRelFor(p, meta))) failures.push(`The 404 page does not link to top page ${p}.`);
    }
    if (!hrefs.some((h) => h.endsWith('llms.txt'))) failures.push('The 404 page does not link to llms.txt.');
    return {failures, warnings: [], summary: failures.length ? undefined : 'Missing pages return 404 and list the top pages.'};
  },
};
