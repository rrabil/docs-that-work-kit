#!/usr/bin/env node
// Collects the changes that merged since the last changelog entry.
//
// Reads merged pull requests (through the GitHub REST API) and direct commits to the default branch
// (through git). Writes one JSON file with every item, and writes small outputs for a GitHub Actions job.
//
// Usage:
//   node release-notes/collect-prs.mjs --settings release-notes.yml --out items.json \
//     [--changelog CHANGELOG.md] [--since YYYY-MM-DD] [--repo owner/name] [--dir .] \
//     [--github-output "$GITHUB_OUTPUT"] [--today YYYY-MM-DD]
//
// Environment: GH_TOKEN for the gh CLI. Needed to read pull requests.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import path from "node:path";
import { loadSettings, latestEntryDate, markReaderFacing } from "./lib/rules.mjs";

// The branch the weekly job uses for its own pull request. It must not appear in the next week's notes.
const OWN_RELEASE_BRANCH = "release-notes/next";

const SQUASH_OR_MERGE = /\(#(\d+)\)\s*$|^Merge pull request #(\d+)\b/;

export function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 2) {
    args[argv[i].replace(/^--/, "")] = argv[i + 1];
  }
  return args;
}

// Parses `git log --format=%H%x1f%cs%x1f%an%x1f%s%x1e` output into direct commits.
// A commit that came from a pull request (squash "(#12)" or a "Merge pull request #12" line) is left out,
// because the pull request list already has it.
export function parseDirectCommits(output, repoUrl) {
  const items = [];
  for (const record of output.split("\x1e")) {
    const trimmed = record.replace(/^\n+/, "");
    if (!trimmed.trim()) continue;
    const [sha, date, author, subject] = trimmed.split("\x1f");
    if (!sha || !subject) continue;
    if (SQUASH_OR_MERGE.test(subject)) continue;
    const short = sha.slice(0, 7);
    items.push({
      kind: "commit",
      id: short,
      title: subject.trim(),
      url: `${repoUrl}/commit/${sha}`,
      labels: [],
      author,
      bot: BOT_RE.test(author),
      date,
      releaseNote: null,
    });
  }
  return items;
}

const BOT_RE = /dependabot|renovate|\[bot\]/i;

// Maps one GitHub REST pull request to an item. Returns null when the PR is not merged,
// or when it is the weekly release-notes pull request itself.
export function pullRequestToItem(pr) {
  if (!pr.merged_at) return null;
  if (pr.head?.ref === OWN_RELEASE_BRANCH) return null;
  const body = pr.body ?? "";
  const releaseNoteMatch = body.match(/^Release note:\s*(.*)$/im);
  let releaseNote = null;
  if (releaseNoteMatch) {
    const text = releaseNoteMatch[1].trim();
    if (text) releaseNote = text.toLowerCase() === "none" ? "none" : text;
  }
  const login = pr.user?.login ?? "";
  return {
    kind: "pr",
    id: pr.number,
    title: pr.title.trim(),
    url: pr.html_url,
    labels: (pr.labels ?? []).map((l) => l.name),
    author: login,
    bot: pr.user?.type === "Bot" || BOT_RE.test(login),
    date: pr.merged_at.slice(0, 10),
    releaseNote,
  };
}

// Returns the month-day check: a monthly repo runs only in the first 7 days of a month.
export function shouldRunToday(cadence, today) {
  if (cadence !== "monthly") return true;
  return Number(today.slice(8, 10)) <= 7;
}

function git(dir, ...args) {
  return execFileSync("git", args, { cwd: dir, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

// Lists direct commits on the first-parent line since a date (YYYY-MM-DD).
// Git reads a bare date as "now" for the time of day, so pin the start to midnight UTC.
export function directCommitLog(dir, since) {
  return git(dir, "log", "--first-parent", "--no-merges", `--since=${since}T00:00:00Z`, "--format=%H%x1f%cs%x1f%an%x1f%s%x1e");
}

function readOptional(file) {
  return file && existsSync(file) ? readFileSync(file, "utf8") : "";
}

function repoSlugFromRemote(dir) {
  const url = git(dir, "remote", "get-url", "origin").trim();
  const match = url.match(/github\.com[:/]([^/]+\/[^/.]+)(?:\.git)?$/);
  if (!match) throw new Error(`Cannot read owner/name from remote: ${url}`);
  return match[1];
}

// Reads closed pull requests, newest first, through the gh CLI (it uses GH_TOKEN in GitHub Actions).
function fetchMergedPullRequests(repo, since) {
  const items = [];
  for (let page = 1; page <= 50; page++) {
    const endpoint = `repos/${repo}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100&page=${page}`;
    const pulls = JSON.parse(execFileSync("gh", ["api", endpoint], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
    if (pulls.length === 0) break;
    let reachedOld = false;
    for (const pr of pulls) {
      if (pr.merged_at && pr.merged_at.slice(0, 10) < since) continue;
      if (!pr.merged_at && pr.updated_at.slice(0, 10) < since) reachedOld = true;
      const item = pullRequestToItem(pr);
      if (item && item.date >= since) items.push(item);
    }
    if (reachedOld || pulls.length < 100) break;
  }
  return items;
}

export function collect(options) {
  const dir = path.resolve(options.dir ?? ".");
  const settings = loadSettings(readOptional(path.join(dir, options.settings ?? "release-notes.yml")));
  const changelogText = readOptional(path.join(dir, options.changelog ?? "CHANGELOG.md"));
  const today = options.today ?? new Date().toISOString().slice(0, 10);

  let since = options.since ?? latestEntryDate(changelogText);
  if (!since) {
    since = git(dir, "log", "--reverse", "--format=%cs").split("\n").find(Boolean) ?? today;
  }

  const runToday = shouldRunToday(settings["release-notes"].cadence, today);
  const repo = options.repo ?? repoSlugFromRemote(dir);
  const repoUrl = `https://github.com/${repo}`;

  const pulls = fetchMergedPullRequests(repo, since);
  const commitLog = directCommitLog(dir, since);
  const commits = parseDirectCommits(commitLog, repoUrl);

  const all = [...pulls, ...commits]
    .map((item) => markReaderFacing(item, settings["skip-labels"]))
    .filter((item) => !changelogText.includes(item.url))
    .sort((a, b) => a.date.localeCompare(b.date));

  const result = {
    generatedAt: new Date().toISOString(),
    repo,
    since,
    today,
    settings,
    items: all,
  };
  if (options.out) writeFileSync(options.out, JSON.stringify(result, null, 2) + "\n");

  const readerFacing = all.filter((i) => i.readerFacing);
  const outputs = {
    run: String(runToday),
    enabled: String(Boolean(settings["release-notes"].enabled) && runToday),
    output: settings["release-notes"].output ?? "",
    changelog_items: String(all.filter((i) => !i.skipped).length),
    reader_items: String(readerFacing.length),
    since,
  };
  if (options["github-output"]) {
    appendFileSync(options["github-output"], Object.entries(outputs).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
  }
  return { result, outputs };
}

// Run as a script, not when the tests import this file.
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = parseArgs(process.argv.slice(2));
  Promise.resolve().then(() => collect(args))
    .then(({ outputs }) => {
      console.log(`Since ${outputs.since}: ${outputs.changelog_items} changelog items, ${outputs.reader_items} reader-facing.`);
      if (!args["github-output"]) console.log(JSON.stringify(outputs, null, 2));
    })
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
