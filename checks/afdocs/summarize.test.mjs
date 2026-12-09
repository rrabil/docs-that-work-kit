// Proves the afdocs report reader records the baseline fields, and flags
// a report whose shape changed instead of guessing.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from './summarize.mjs';

// Shaped like the 2026-12-08 portfolio report (afdocs 0.24.0), trimmed.
const REPORT = {
  afdocsVersion: '0.24.0',
  specVersion: '0.6.0',
  networkContext: 'ci',
  summary: {total: 28, pass: 20, warn: 2, fail: 3, skip: 3, error: 0},
  results: [
    {id: 'llms-txt-directive-html', category: 'content-discoverability', status: 'fail'},
    {id: 'content-negotiation', category: 'markdown-availability', status: 'fail'},
    {id: 'llms-txt-links-resolve', category: 'content-discoverability', status: 'skip'},
  ],
  scoring: {
    scoringVersion: '0.2.0',
    overall: 87,
    grade: 'B',
    categoryScores: {'content-discoverability': {score: 66, grade: 'D'}},
    checkScores: {
      'llms-txt-directive-html': {baseWeight: 7, coefficient: 1, effectiveWeight: 7, proportion: 0},
      'markdown-code-fence-validity': {baseWeight: 4, coefficient: 0, effectiveWeight: 0, proportion: 1},
    },
    diagnostics: [{id: 'markdown-undiscoverable'}],
  },
};

test('records score, counts, versions, and zero-weight and skipped checks', () => {
  const {record, missing} = summarize(REPORT);
  assert.deepEqual(missing, []);
  assert.equal(record.overall, 87);
  assert.equal(record.grade, 'B');
  assert.deepEqual(record.versions, {afdocsVersion: '0.24.0', specVersion: '0.6.0', scoringVersion: '0.2.0'});
  assert.deepEqual(record.zeroWeightChecks, ['markdown-code-fence-validity']);
  assert.deepEqual(record.skippedChecks, ['llms-txt-links-resolve']);
  assert.deepEqual(record.failedChecks, ['llms-txt-directive-html', 'content-negotiation']);
});

test('reports missing fields when the report shape changes', () => {
  const {missing} = summarize({results: []});
  assert.ok(missing.includes('scoring.overall'));
  assert.ok(missing.includes('afdocsVersion'));
});
