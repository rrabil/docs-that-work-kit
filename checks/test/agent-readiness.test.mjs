// Proves each agent-readiness check passes on the plugin's real output
// and fails, with a clear message, on a deliberately broken build.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync, rmSync, readdirSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildFixture, LIVE} from './fixture-site.mjs';

const RUN = fileURLToPath(new URL('../run.mjs', import.meta.url));

function run(dir, ...extra) {
  const r = spawnSync(process.execPath, [RUN, '--sample', dir, ...extra], {encoding: 'utf8'});
  const results = Object.fromEntries(
    readdirSync(path.join(dir, 'results')).map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(path.join(dir, 'results', f), 'utf8'))])
  );
  return {code: r.status, out: r.stdout + r.stderr, results};
}

test('the plugin output passes every check', async () => {
  const {dir} = await buildFixture();
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
  for (const [id, res] of Object.entries(r.results)) {
    assert.notEqual(res.status, 'fail', `${id} failed:\n${r.out}`);
    assert.equal(res.format, 'docs-that-work-result/0');
  }
  // The soft guessed-path list (quickstart, errors...) does not exist in the fixture: warnings, not failures.
  assert.equal(r.results['guessed-paths'].status, 'warn');
  assert.equal(r.results['meta-schema'].status, 'pass');
});

test('the plugin writes what the checks expect', async () => {
  const {build, globalData} = await buildFixture();
  const llms = readFileSync(path.join(build, 'llms.txt'), 'utf8');
  assert.match(llms, /## Start here\n\n- \[Fixture sample\]\(https:\/\/example\.github\.io\/fixture-sample\/index\.md\)/);
  const twin = readFileSync(path.join(build, 'index.md'), 'utf8');
  assert.match(twin, /^---\ntitle: Fixture sample/); // front matter kept
  assert.match(twin, /\[Get started\]\(https:\/\/example\.github\.io\/fixture-sample\/getting-started\/index\.md\)/);
  assert.match(twin, /\[reference\]\(https:\/\/example\.github\.io\/fixture-sample\/reference\/index\.md\)/);
  assert.match(twin, /\[left alone\]\(\.\/in-code\.md\)/); // code untouched
  assert.deepEqual(globalData.topPages.map((p) => p.title), ['Fixture sample', 'Get started']);
});

test('a broken build fails with clear messages', async () => {
  const {dir, build} = await buildFixture();
  // 1. Missing twin
  rmSync(path.join(build, 'reference', 'index.md'));
  // 2. Missing directive on one page (strip the body directive and head comment)
  const gs = path.join(build, 'getting-started', 'index.html');
  writeFileSync(gs, readFileSync(gs, 'utf8').replace(/<div data-llms-txt-directive[\s\S]*?<\/div>/, '').replace(/<!-- llms-txt-directive:[\s\S]*?-->/, ''));
  // 3. Oversize llms.txt (pad the description of the last entry)
  const lt = path.join(build, 'llms.txt');
  writeFileSync(lt, `${readFileSync(lt, 'utf8')}- [Padding](${LIVE}/reference/index.md): ${'x'.repeat(15000)}\n`);
  // 4. A root-relative link in a twin
  const tw = path.join(build, 'getting-started', 'index.md');
  writeFileSync(tw, `${readFileSync(tw, 'utf8')}\nSee [the reference](/reference/).\n`);

  const r = run(dir);
  assert.equal(r.code, 1);
  const fails = (id) => r.results[id].failures.join('\n');
  assert.equal(r.results.twins.status, 'fail');
  assert.match(fails('twins'), /\/reference\/: no Markdown twin at \/reference\/index\.md/);
  assert.equal(r.results['page-directives'].status, 'fail');
  assert.match(fails('page-directives'), /\/getting-started\/: no link to .*llms\.txt in the page body/);
  assert.match(fails('page-directives'), /\/getting-started\/: no <head> comment/);
  assert.equal(r.results['llms-txt-size'].status, 'fail');
  assert.match(fails('llms-txt-size'), /characters; the budget is under 14,000/);
  assert.equal(r.results['llms-txt-truncation'].status, 'fail');
  assert.match(fails('llms-txt-truncation'), /the last entry is lost/);
  assert.equal(r.results['twin-links'].status, 'fail');
  assert.match(fails('twin-links'), /`\/reference\/` is a relative link/);
  assert.match(fails('llms-txt-coverage'), /listed 2 times/);
  assert.match(r.out, /Fix: see docs\/remediation\.md#twins/);
});

test('a forwarding page needs no twin, but a page with a slow refresh does', async () => {
  const {dir, build} = await buildFixture();
  const page = (seconds) =>
    `<!DOCTYPE html><html><head><meta http-equiv="refresh" content="${seconds}; url=/fixture-sample/reference"></head></html>`;
  mkdirSync(path.join(build, 'old-address'));
  writeFileSync(path.join(build, 'old-address', 'index.html'), page(0));
  let r = run(dir);
  assert.equal(r.code, 0, r.out);

  mkdirSync(path.join(build, 'slow'));
  writeFileSync(path.join(build, 'slow', 'index.html'), page(30));
  r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.results.twins.failures.join('\n'), /^\/slow\/: no Markdown twin/);
  assert.doesNotMatch(r.out, /old-address/);
});

test('missing core paths fail, a soft 404 problem only warns', async () => {
  const {dir, build} = await buildFixture();
  rmSync(path.join(build, 'sitemap.xml'));
  writeFileSync(path.join(build, '404.html'), readFileSync(path.join(build, '404.html'), 'utf8').replace(/<ul data-top-pages>[\s\S]*?<\/ul>/, ''));
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.match(r.results['guessed-paths'].failures.join('\n'), /\/sitemap\.xml returned 404/);
  assert.equal(r.results['helpful-404'].status, 'warn'); // soft tier never fails the run
  assert.match(r.results['helpful-404'].failures.join('\n'), /does not link to top page \/getting-started\//);
});

test('the 404 check reads links without quotes', async () => {
  const {dir, build} = await buildFixture();
  const f = path.join(build, '404.html');
  writeFileSync(f, readFileSync(f, 'utf8').replace(/href="([^"]+)"/g, 'href=$1'));
  const r = run(dir, '--only', 'helpful-404');
  assert.equal(r.results['helpful-404'].status, 'pass', r.out);
});

test('an unknown generator stops with a clear message', async () => {
  const {dir} = await buildFixture();
  const f = path.join(dir, 'sample.meta.yml');
  writeFileSync(f, readFileSync(f, 'utf8').replace('generator: docusaurus', 'generator: hugo'));
  const r = run(dir);
  assert.equal(r.code, 1);
  assert.deepEqual(Object.keys(r.results), ['meta-schema']);
  assert.match(r.out, /Unknown generator `hugo`/);
});

test('afdocs config drift only warns, with what to change', async () => {
  const {dir} = await buildFixture();
  const f = path.join(dir, 'agent-docs.config.yml');
  writeFileSync(f, readFileSync(f, 'utf8').replace('  - content-negotiation\n', '  - cache-header-hygiene\n'));
  const r = run(dir);
  assert.equal(r.code, 0, r.out);
  assert.equal(r.results['afdocs-config'].status, 'warn');
  assert.match(r.results['afdocs-config'].failures.join('\n'), /should include content-negotiation/);
});
