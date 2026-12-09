#!/usr/bin/env node
/**
 * Runs the kit's checks against one sample.
 *
 *   node checks/run.mjs --sample <dir>                 # check the build folder
 *   node checks/run.mjs --sample <dir> --live          # check the published site
 *   node checks/run.mjs --sample <dir> --only twins,llms-txt-size
 *
 * Options:
 *   --sample <dir>    The sample repo (default: current folder)
 *   --build <dir>     Its build output (default: <sample>/build)
 *   --results <dir>   Where result files go (default: <sample>/results)
 *   --live [url]      Check the live site instead of the build. The URL
 *                     defaults to links.live in sample.meta.yml.
 *   --only <ids>      Run only these checks (comma-separated)
 *
 * Reads `generator` from sample.meta.yml, picks the matching profile in
 * checks/profiles/, and runs only that profile's checks. Writes one JSON
 * result per check (see lib/results.mjs). Exits 1 if any hard check fails.
 */
import {readFileSync, readdirSync, existsSync, writeFileSync, appendFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'yaml';
import {readMeta, siteRoot} from './lib/meta.mjs';
import {statusFor, writeResult, printResult} from './lib/results.mjs';
import {serveBuild} from './lib/static-server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const CHECKS = {
  'meta-schema': './schema/check.mjs',
  twins: './agent-readiness/twins.mjs',
  'page-directives': './agent-readiness/page-directives.mjs',
  'twin-links': './agent-readiness/twin-links.mjs',
  'llms-txt-coverage': './agent-readiness/llms-txt-coverage.mjs',
  'llms-txt-size': './agent-readiness/llms-txt-size.mjs',
  'llms-txt-truncation': './agent-readiness/llms-txt-truncation.mjs',
  'guessed-paths': './agent-readiness/guessed-paths.mjs',
  'helpful-404': './agent-readiness/helpful-404.mjs',
  'afdocs-config': './afdocs/config-check.mjs',
};

function parseArgs(argv) {
  const args = {sample: process.cwd(), live: false};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--sample') args.sample = next();
    else if (a === '--build') args.build = next();
    else if (a === '--results') args.results = next();
    else if (a === '--only') args.only = next().split(',').map((s) => s.trim());
    else if (a === '--live') args.live = argv[i + 1] && !argv[i + 1].startsWith('--') ? next() : true;
    else throw new Error(`Unknown option ${a}. See the comment at the top of checks/run.mjs.`);
  }
  args.sample = path.resolve(args.sample);
  args.build = path.resolve(args.build ?? path.join(args.sample, 'build'));
  args.results = path.resolve(args.results ?? path.join(args.sample, 'results'));
  return args;
}

function loadProfiles() {
  const dir = path.join(HERE, 'profiles');
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yml'))
    .map((f) => parse(readFileSync(path.join(dir, f), 'utf8')));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const {meta, errors: metaErrors} = readMeta(path.join(args.sample, 'sample.meta.yml'));
  const profiles = loadProfiles();
  const ready = profiles.filter((p) => p.status !== 'planned');
  const knownGenerators = ready.flatMap((p) => p.generators);
  const profile = ready.find((p) => p.generators.includes(meta?.generator));

  let root = null;
  try {
    root = meta ? siteRoot(meta).root : null;
  } catch {
    root = null;
  }
  const liveRoot = args.live === true ? root : args.live ? args.live.replace(/\/?$/, '/') : null;

  let server = null;
  let http = null;
  if (liveRoot) {
    http = (p) => fetch(liveRoot + p, {redirect: 'follow', headers: {'user-agent': 'docs-that-work-kit-checks'}});
  } else if (root && existsSync(args.build)) {
    server = await serveBuild(args.build, new URL(root).pathname);
    const local = server.origin + new URL(root).pathname;
    http = (p) => fetch(local + p, {redirect: 'follow'});
  }

  const ctx = {
    sampleDir: args.sample,
    buildDir: args.build,
    meta,
    metaErrors,
    knownGenerators,
    profile,
    thresholds: profile?.thresholds ?? {},
    root,
    http,
    async getLlmsTxt() {
      if (liveRoot) {
        const r = await http('llms.txt');
        return r.ok ? r.text() : null;
      }
      const f = path.join(args.build, 'llms.txt');
      return existsSync(f) ? readFileSync(f, 'utf8') : null;
    },
  };

  let ids = profile
    ? profile.checks.filter((c) => !liveRoot || c.live).map((c) => c.id)
    : ['meta-schema'];
  if (liveRoot && !ids.includes('meta-schema') && !profile) ids = ['meta-schema'];
  if (args.only) ids = ids.filter((id) => args.only.includes(id));

  console.log(`Docs That Work Kit checks: ${meta?.id ?? path.basename(args.sample)}, ${liveRoot ? `live site ${liveRoot}` : `build ${path.relative(process.cwd(), args.build) || '.'}`}, profile ${profile?.profile ?? 'none'}\n`);

  const records = [];
  for (const id of ids) {
    const check = (await import(new URL(CHECKS[id], import.meta.url))).default;
    const missing =
      (check.needs.includes('build') && !existsSync(args.build) && `No build folder at ${args.build}. Run the build first.`) ||
      (check.needs.includes('http') && !http && 'No build to serve and no live URL.') ||
      (check.needs.length && !root && 'sample.meta.yml has no valid links.live, so the site root is unknown.');
    let out;
    if (missing) out = {failures: [missing], warnings: []};
    else {
      try {
        out = await check.run(ctx);
      } catch (err) {
        out = {failures: [`The check crashed: ${err.message}`], warnings: []};
      }
    }
    const status = statusFor(check.tier, out.failures, out.warnings);
    const summary =
      out.summary && status !== 'fail'
        ? out.summary
        : status === 'pass'
          ? check.title
          : `${out.failures.length} failure(s), ${out.warnings.length} warning(s): ${check.title.toLowerCase()}`;
    const record = writeResult(args.results, {
      check: id,
      title: check.title,
      tier: check.tier,
      status,
      summary,
      failures: out.failures,
      warnings: out.warnings,
      fix: `docs/remediation.md#${id}`,
      target: liveRoot ?? 'build',
      sample: meta?.id ?? null,
      profile: profile?.profile ?? null,
    });
    printResult(record);
    records.push(record);
  }
  if (server) await server.close();

  const failed = records.filter((r) => r.status === 'fail');
  const warned = records.filter((r) => r.status === 'warn');
  console.log(`\n${records.length} check(s): ${records.length - failed.length - warned.length} passed, ${warned.length} warned, ${failed.length} failed.`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = records.map((r) => `| \`${r.check}\` | ${r.tier} | ${r.status} | ${r.summary.replace(/\|/g, '\\|')} |`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, ['| Check | Tier | Result | Summary |', '|---|---|---|---|', ...rows, ''].join('\n'));
  }
  if (!profile && meta?.generator) console.error(`\nNo profile for generator "${meta.generator}", so only the metadata check ran.`);
  process.exit(failed.length || !profile ? 1 : 0);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(2);
});
