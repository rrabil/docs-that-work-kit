/**
 * page-directives (hard): every HTML page, the 404 page included, tells
 * an agent where llms.txt is, in two ways: a visually hidden directive
 * near the top of <body> (what afdocs looks for) and a comment in
 * <head> (what the Mintlify study used). Pages with a twin must also
 * name the twin in both.
 */
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {listPagesFor, pageHtmlFor, twinRelFor} from '../lib/pages.mjs';

export default {
  id: 'page-directives',
  title: 'Every HTML page points agents to llms.txt',
  tier: 'hard',
  needs: ['build'],
  async run({buildDir, root, thresholds, meta}) {
    const failures = [];
    const llms = `${root}llms.txt`;
    const targets = listPagesFor(buildDir, meta).map((rel) => ({name: `/${rel}`, file: pageHtmlFor(buildDir, rel, meta), twin: `${root}${twinRelFor(rel, meta)}`}));
    const notFound = path.join(buildDir, '404.html');
    if (existsSync(notFound)) targets.push({name: '/404.html', file: notFound, twin: null});
    for (const t of targets) {
      const html = readFileSync(t.file, 'utf8');
      const body = html.match(/<body[^>]*>/i);
      if (!body) {
        failures.push(`${t.name}: no <body> tag.`);
        continue;
      }
      const afterBody = html.slice(body.index + body[0].length);
      const at = afterBody.indexOf(`href="${llms}"`);
      if (at === -1) failures.push(`${t.name}: no link to ${llms} in the page body.`);
      else if (at > thresholds.directive_near_top_chars)
        failures.push(`${t.name}: the llms.txt directive starts ${at} characters into <body>; keep it within the first ${thresholds.directive_near_top_chars}.`);
      else if (t.twin && !afterBody.slice(0, thresholds.directive_near_top_chars + 400).includes(`href="${t.twin}"`))
        failures.push(`${t.name}: the body directive does not link to the page's twin ${t.twin}.`);
      const head = html.slice(0, html.search(/<\/head>/i));
      const comments = [...head.matchAll(/<!--([\s\S]*?)-->/g)].map((m) => m[1]);
      if (!comments.some((c) => c.includes(llms) && (!t.twin || c.includes(t.twin))))
        failures.push(`${t.name}: no <head> comment naming ${llms}${t.twin ? ` and ${t.twin}` : ''}.`);
    }
    return {failures, warnings: [], summary: failures.length ? undefined : `${targets.length} HTML page(s) carry both directives.`};
  },
};
