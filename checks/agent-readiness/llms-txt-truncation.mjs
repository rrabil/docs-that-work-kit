/**
 * llms-txt-truncation (hard): fetch llms.txt over HTTP the way an agent
 * does, cut it at the smallest cutoff an agent tool was seen to use, and
 * confirm the last entry is still whole. Catches a file that is over the
 * cutoff, or a served copy that differs from the build.
 */
export default {
  id: 'llms-txt-truncation',
  title: 'llms.txt survives an agent fetch intact',
  tier: 'hard',
  needs: ['http'],
  async run({http, thresholds}) {
    const res = await http('llms.txt');
    if (res.status !== 200) return {failures: [`GET llms.txt returned ${res.status}, not 200.`], warnings: []};
    const text = await res.text();
    const cutoff = thresholds.agent_fetch_cutoff;
    const seen = [...text].slice(0, cutoff).join('');
    const entries = text.split('\n').filter((l) => /^\s*-\s*\[.*\]\(.*\)/.test(l));
    if (!entries.length) return {failures: ['llms.txt has no link entries.'], warnings: []};
    const last = entries[entries.length - 1];
    const failures = [];
    if (!seen.includes(last))
      failures.push(`Cut at ${cutoff.toLocaleString('en-US')} characters, the last entry is lost: ${last.trim().slice(0, 100)}. An agent would never see it.`);
    const type = res.headers.get('content-type') ?? '';
    const warnings = /^text\//.test(type) ? [] : [`llms.txt is served as \`${type}\`; serve it as text/plain or text/markdown.`];
    return {failures, warnings, summary: failures.length ? undefined : `The last of ${entries.length} entries survives a ${cutoff.toLocaleString('en-US')}-character cut.`};
  },
};
