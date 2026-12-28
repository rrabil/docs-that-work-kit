/**
 * guessed-paths (hard for core paths and top pages, soft for the rest):
 * request the paths agents commonly guess and flag any that return 404.
 */
import {topRelFor, twinRelFor} from '../lib/pages.mjs';

export default {
  id: 'guessed-paths',
  title: 'Commonly guessed paths resolve',
  tier: 'hard',
  needs: ['http'],
  async run({http, profile, meta}) {
    const failures = [];
    const warnings = [];
    const tops = (meta?.top_pages ?? []).flatMap((p) => [topRelFor(p, meta), twinRelFor(topRelFor(p, meta), meta)]);
    const core = [...profile.guessed_paths.core.map((p) => p.replace(/^\//, '')), ...tops];
    const common = profile.guessed_paths.common.map((p) => p.replace(/^\//, ''));
    if (meta?.openapi_url) core.push('openapi.json');
    for (const p of [...new Set(core)]) {
      const s = (await http(p)).status;
      if (s >= 400) failures.push(`/${p} returned ${s}.`);
    }
    for (const p of common.filter((c) => !core.includes(c))) {
      const s = (await http(p)).status;
      if (s >= 400) warnings.push(`/${p} returned ${s}. Agents often guess it; add the page or a redirect if the topic exists.`);
    }
    return {failures, warnings, summary: failures.length ? undefined : `${new Set(core).size} core path(s) resolve.`};
  },
};
