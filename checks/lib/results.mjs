/**
 * The one place that decides how check results are written. The result
 * format for the dashboard is not decided yet, so every check goes
 * through this file: change the format here and every check follows.
 *
 * One JSON file per check, at <results dir>/<check id>.json:
 *   {
 *     "format": "docs-that-work-result/0",
 *     "check": "llms-txt-size", "title": "...", "tier": "hard" | "soft",
 *     "status": "pass" | "fail" | "warn" | "skip",
 *     "summary": "one line",
 *     "failures": ["..."], "warnings": ["..."],
 *     "fix": "docs/remediation.md#llms-txt-size",
 *     "target": "build" | "<live URL>", "sample": "<sample id>",
 *     "finishedAt": "<ISO time>"
 *   }
 */
import {mkdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';

export const RESULT_FORMAT = 'docs-that-work-result/0';

/**
 * Decide the status: any failure fails the check. A soft check that fails
 * reports "warn" so it never blocks a merge.
 */
export function statusFor(tier, failures, warnings) {
  if (failures.length) return tier === 'hard' ? 'fail' : 'warn';
  return warnings.length ? 'warn' : 'pass';
}

export function writeResult(resultsDir, result) {
  mkdirSync(resultsDir, {recursive: true});
  const record = {format: RESULT_FORMAT, ...result, finishedAt: new Date().toISOString()};
  writeFileSync(path.join(resultsDir, `${result.check}.json`), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

const ICON = {pass: 'PASS', fail: 'FAIL', warn: 'WARN', skip: 'SKIP'};

export function printResult(r) {
  const out = r.status === 'fail' ? console.error : console.log;
  out(`[${ICON[r.status]}] ${r.check} (${r.tier}): ${r.summary}`);
  for (const f of r.failures) out(`    - ${f}`);
  for (const w of r.warnings) out(`    ~ ${w}`);
  if (r.status === 'fail' || r.status === 'warn') out(`    Fix: see ${r.fix}`);
}
