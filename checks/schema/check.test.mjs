// Proves the schema check accepts a good file and rejects bad ones.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse, stringify} from 'yaml';
import {checkMeta} from './check.mjs';
import {readMeta} from '../lib/meta.mjs';

const GOOD = parse(readFileSync(new URL('./fixtures/good.meta.yml', import.meta.url), 'utf8'));
const GENS = ['docusaurus'];
const withChange = (fn) => {
  const m = structuredClone(GOOD);
  fn(m);
  return checkMeta(m, GENS);
};

test('accepts a good file', () => {
  assert.deepEqual(checkMeta(GOOD, GENS), {failures: [], warnings: []});
});

test('rejects a missing required field', () => {
  const r = withChange((m) => delete m.practice);
  assert.match(r.failures.join('\n'), /Missing required field `practice`/);
});

test('rejects a score in the metadata (K12)', () => {
  const r = withChange((m) => (m.afdocs_score = 87));
  assert.match(r.failures.join('\n'), /Unknown field `afdocs_score`/);
});

test('rejects a practice outside the three', () => {
  const r = withChange((m) => (m.practice = 'Marketing'));
  assert.match(r.failures.join('\n'), /practice` must be one of/);
});

test('rejects tags that are not a list of strings', () => {
  const r = withChange((m) => (m.tags = 'docusaurus'));
  assert.match(r.failures.join('\n'), /tags` must be array/);
});

test('accepts any tag value (the portfolio owns the vocabulary, K23)', () => {
  assert.deepEqual(withChange((m) => (m.tags = ['anything-at-all'])).failures, []);
});

test('rejects an unknown generator with a clear message', () => {
  const r = withChange((m) => (m.generator = 'hugo'));
  assert.match(r.failures.join('\n'), /Unknown generator `hugo`.*needs a profile/);
});

test('rejects placeholders in a published sample, warns in a draft', () => {
  const pub = withChange((m) => (m.role = 'TODO-PLACEHOLDER-ROLE'));
  assert.match(pub.failures.join('\n'), /`role` still holds a TODO-PLACEHOLDER/);
  const draft = withChange((m) => {
    m.role = 'TODO-PLACEHOLDER-ROLE';
    m.status = 'draft';
  });
  assert.deepEqual(draft.failures, []);
  assert.equal(draft.warnings.length, 1);
});

test('rejects malformed YAML with a parser error, not a crash', async () => {
  const {mkdtempSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const dir = mkdtempSync(`${tmpdir()}/dtw-`);
  writeFileSync(`${dir}/sample.meta.yml`, `${stringify(GOOD)}\ntitle: duplicate key\n`);
  const r = readMeta(`${dir}/sample.meta.yml`);
  assert.equal(r.meta, null);
  assert.match(r.errors[0], /YAML error/);
});
