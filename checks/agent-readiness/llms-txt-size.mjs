/**
 * llms-txt-size (hard over budget, soft near it): llms.txt stays under the
 * character budget (K15: under 14,000), so agent tools that cut long
 * files never cut it.
 */

export default {
  id: 'llms-txt-size',
  title: 'llms.txt is under the size budget',
  tier: 'hard',
  needs: ['llms'],
  async run({getLlmsTxt, thresholds}) {
    const text = await getLlmsTxt();
    if (text === null) return {failures: ['llms.txt is missing.'], warnings: []};
    const n = [...text].length;
    const {llms_txt_budget: budget, llms_txt_warn_at: warnAt} = thresholds;
    if (n >= budget)
      return {failures: [`llms.txt is ${n.toLocaleString('en-US')} characters; the budget is under ${budget.toLocaleString('en-US')}. Cut entries that are not top pages, or shorten descriptions.`], warnings: []};
    const warnings = n >= warnAt ? [`llms.txt is ${n.toLocaleString('en-US')} characters, within ${(budget - n).toLocaleString('en-US')} of the budget.`] : [];
    return {failures: [], warnings, summary: `llms.txt is ${n.toLocaleString('en-US')} of ${budget.toLocaleString('en-US')} characters.`};
  },
};
