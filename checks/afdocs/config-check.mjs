/**
 * afdocs-config (soft): agent-docs.config.yml exists, points at the live
 * site, keeps the host's skip list, and scores the same pages as
 * top_pages in sample.meta.yml, so the trend compares like with like.
 */
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import {parse} from 'yaml';
import {topPageRel} from '../lib/meta.mjs';

export default {
  id: 'afdocs-config',
  title: 'afdocs config matches the sample',
  tier: 'soft',
  needs: [],
  async run({sampleDir, meta, root, profile}) {
    const file = path.join(sampleDir, 'agent-docs.config.yml');
    if (!existsSync(file)) return {failures: ['No agent-docs.config.yml at the sample root.'], warnings: []};
    let cfg;
    try {
      cfg = parse(readFileSync(file, 'utf8'));
    } catch (err) {
      return {failures: [`agent-docs.config.yml is not valid YAML: ${err.message.split('\n')[0]}`], warnings: []};
    }
    const failures = [];
    const norm = (u) => String(u ?? '').replace(/\/?$/, '/');
    if (norm(cfg.url) !== root) failures.push(`\`url\` is ${cfg.url}; it should be ${root} (links.live).`);
    for (const s of profile?.afdocs_skip ?? []) {
      if (!(cfg.skipChecks ?? []).includes(s.id)) failures.push(`\`skipChecks\` should include ${s.id}: ${s.reason}`);
    }
    const want = (meta?.top_pages ?? []).map((p) => root + topPageRel(p));
    const have = (cfg.pages ?? []).map((p) => norm(typeof p === 'string' ? p : p.url));
    if (want.join() !== have.join()) failures.push(`\`pages\` should list the top_pages in order: ${want.join(', ')}.`);
    return {failures, warnings: [], summary: failures.length ? undefined : 'agent-docs.config.yml matches links.live, the skip list, and top_pages.'};
  },
};
