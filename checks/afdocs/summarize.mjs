#!/usr/bin/env node
/**
 * afdocs-trend (soft): turn an afdocs JSON report into the kit's baseline
 * record, so every run stores the same facts next to its score.
 *
 *   node checks/afdocs/summarize.mjs <afdocs-report.json> [--results <dir>] [--target <url>]
 *
 * afdocs is the external scorer. Its score is a trend, never the gate:
 * this script always exits 0 unless the report cannot be read. Record
 * fields follow "What the report's structure tells us" in the framework:
 * overall score and grade, category scores, summary counts, zero-weight
 * and skipped checks, and the three version fields. The fields move
 * between afdocs versions, so a missing field is reported, not guessed.
 */
import {readFileSync, writeFileSync, appendFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeResult, printResult} from '../lib/results.mjs';

export function summarize(report) {
  const missing = [];
  const pick = (label, value) => {
    if (value === undefined || value === null) missing.push(label);
    return value ?? null;
  };
  const scoring = report.scoring ?? {};
  const checkScores = scoring.checkScores ?? {};
  const scoreEntries = Array.isArray(checkScores) ? checkScores.map((c) => [c.id, c]) : Object.entries(checkScores);
  const results = Array.isArray(report.results) ? report.results : [];
  return {
    record: {
      overall: pick('scoring.overall', scoring.overall),
      grade: pick('scoring.grade', scoring.grade),
      categoryScores: pick('scoring.categoryScores', scoring.categoryScores),
      summary: pick('summary', report.summary),
      zeroWeightChecks: scoreEntries.filter(([, c]) => c?.coefficient === 0 || c?.effectiveWeight === 0).map(([id]) => id),
      skippedChecks: results.filter((r) => r.status === 'skip').map((r) => r.id),
      failedChecks: results.filter((r) => r.status === 'fail').map((r) => r.id),
      diagnostics: scoring.diagnostics ?? null,
      versions: {
        afdocsVersion: pick('afdocsVersion', report.afdocsVersion),
        specVersion: pick('specVersion', report.specVersion),
        scoringVersion: pick('scoring.scoringVersion', scoring.scoringVersion),
      },
      networkContext: report.networkContext ?? null,
    },
    missing,
  };
}

function main() {
  const args = process.argv.slice(2);
  const file = args[0];
  const opt = (name) => {
    const i = args.indexOf(name);
    return i > -1 ? args[i + 1] : undefined;
  };
  const resultsDir = path.resolve(opt('--results') ?? 'results');
  let report;
  try {
    report = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`Could not read the afdocs report ${file}: ${err.message}`);
    process.exit(1);
  }
  const {record, missing} = summarize(report);
  mkdirSync(resultsDir, {recursive: true});
  writeFileSync(path.join(resultsDir, 'afdocs-baseline.json'), `${JSON.stringify(record, null, 2)}\n`);
  const r = writeResult(resultsDir, {
    check: 'afdocs-trend',
    title: 'afdocs score (trend only)',
    tier: 'soft',
    status: missing.length ? 'warn' : 'pass',
    summary: `afdocs ${record.overall ?? '?'}/100 (${record.grade ?? '?'}); ${record.failedChecks.length} failed, ${record.skippedChecks.length} skipped, ${record.zeroWeightChecks.length} zero-weight.`,
    failures: [],
    warnings: missing.map((m) => `The report has no \`${m}\`. afdocs may have changed its output; check the pinned version.`),
    fix: 'docs/remediation.md#afdocs-trend',
    target: opt('--target') ?? null,
  });
  printResult(r);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const cats = Object.entries(record.categoryScores ?? {}).map(([k, v]) => `| ${k} | ${typeof v === 'object' ? (v.score ?? JSON.stringify(v)) : v} |`);
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      [`### afdocs: ${record.overall ?? '?'}/100 (${record.grade ?? '?'})`, '', '| Category | Score |', '|---|---|', ...cats, '',
        `Versions: afdocs ${record.versions.afdocsVersion}, spec ${record.versions.specVersion}, scoring ${record.versions.scoringVersion}`, ''].join('\n')
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
