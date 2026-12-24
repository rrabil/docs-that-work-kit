import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadSettings,
  parseReleaseNote,
  latestEntryDate,
  markReaderFacing,
  groupFor,
} from "./lib/rules.mjs";
import { parseDirectCommits, pullRequestToItem, shouldRunToday, directCommitLog } from "./collect-prs.mjs";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const REPO = "https://github.com/o/r";

test("settings default to auto changelog, release notes off", () => {
  const s = loadSettings("");
  assert.equal(s.changelog.mode, "auto");
  assert.equal(s["release-notes"].enabled, false);
  assert.deepEqual(s["skip-labels"], []);
});

test("settings read the repo file", () => {
  const s = loadSettings(`
changelog:
  mode: manual
  versions: true
release-notes:
  enabled: true
  cadence: monthly
  output: docs/release-notes.md
skip-labels: [skip-changelog]
`);
  assert.equal(s.changelog.mode, "manual");
  assert.equal(s.changelog.versions, true);
  assert.equal(s["release-notes"].enabled, true);
  assert.equal(s["release-notes"].cadence, "monthly");
  assert.deepEqual(s["skip-labels"], ["skip-changelog"]);
});

test("Release note line: text, none, and missing", () => {
  assert.equal(parseReleaseNote("Summary\n\nRelease note: Adds CSV export."), "Adds CSV export.");
  assert.equal(parseReleaseNote("Release note: none"), "none");
  assert.equal(parseReleaseNote("Release note:   "), null);
  assert.equal(parseReleaseNote("No line here"), null);
  assert.equal(parseReleaseNote(null), null);
});

test("latest entry date is the newest date in any heading", () => {
  const text = "# Changelog\n\n## 2026-12-14\n\n- a\n\n## [1.0.0] - 2026-11-20\n\n- b\n";
  assert.equal(latestEntryDate(text), "2026-12-14");
  assert.equal(latestEntryDate("# Changelog\n"), null);
});

test("pull request maps to an item, and drafts or open PRs do not", () => {
  const pr = {
    number: 12,
    title: "Add CSV export ",
    body: "Details\nRelease note: You can export reports as CSV.",
    html_url: `${REPO}/pull/12`,
    labels: [{ name: "feature" }],
    user: { login: "rrabil", type: "User" },
    merged_at: "2026-12-15T10:00:00Z",
  };
  const item = pullRequestToItem(pr);
  assert.equal(item.kind, "pr");
  assert.equal(item.id, 12);
  assert.equal(item.title, "Add CSV export");
  assert.equal(item.date, "2026-12-15");
  assert.equal(item.releaseNote, "You can export reports as CSV.");
  assert.equal(pullRequestToItem({ ...pr, merged_at: null }), null);
});

test("the weekly release-notes pull request is left out, other branches are kept", () => {
  const pr = {
    number: 30,
    title: "Update release notes and changelog",
    body: "",
    html_url: `${REPO}/pull/30`,
    labels: [],
    user: { login: "github-actions[bot]", type: "Bot" },
    head: { ref: "release-notes/next" },
    merged_at: "2026-12-20T10:00:00Z",
  };
  assert.equal(pullRequestToItem(pr), null);
  const other = pullRequestToItem({ ...pr, number: 31, head: { ref: "docs/fix-typo" } });
  assert.equal(other.id, 31);
});

test("direct commits are kept, and PR merges and squash commits are left out", () => {
  const sep = "\x1f";
  const rec = "\x1e";
  const log = [
    `abc1234567890${sep}2026-12-16${sep}Richard${sep}Fix the homepage link${rec}`,
    `def1234567890${sep}2026-12-16${sep}Richard${sep}Add search (#8)${rec}`,
    `111aaaa567890${sep}2026-12-16${sep}Richard${sep}Merge pull request #9 from o/x${rec}`,
    `222bbbb567890${sep}2026-12-16${sep}dependabot[bot]${sep}Bump yaml from 2.8 to 2.9${rec}`,
  ].join("\n");
  const commits = parseDirectCommits(log, REPO);
  assert.equal(commits.length, 2);
  assert.equal(commits[0].title, "Fix the homepage link");
  assert.equal(commits[0].url, `${REPO}/commit/abc1234567890`);
  assert.equal(commits[0].id, "abc1234");
  assert.equal(commits[1].bot, true);
});

test("a skipped or bot item is not reader-facing", () => {
  const base = { kind: "pr", id: 1, title: "Add x", url: "u", labels: ["skip-changelog"], author: "rrabil", bot: false, releaseNote: null };
  assert.equal(markReaderFacing(base, ["skip-changelog"]).readerFacing, false);
  assert.equal(markReaderFacing({ ...base, labels: [], releaseNote: "none" }, []).readerFacing, false);
  assert.equal(markReaderFacing({ ...base, labels: [], bot: true, author: "dependabot[bot]" }, []).readerFacing, false);
  assert.equal(markReaderFacing({ ...base, labels: [] }, []).readerFacing, true);
});

test("title words pick the group", () => {
  assert.equal(groupFor({ title: "Add a thing", labels: [] }), "Added");
  assert.equal(groupFor({ title: "Fix a bug", labels: [] }), "Fixed");
  assert.equal(groupFor({ title: "Delete old files", labels: [] }), "Removed");
  assert.equal(groupFor({ title: "Deprecate v1", labels: [] }), "Deprecated");
  assert.equal(groupFor({ title: "Tidy up", labels: [] }), "Changed");
});

test("monthly repos run only in the first week of a month", () => {
  assert.equal(shouldRunToday("monthly", "2026-12-03"), true);
  assert.equal(shouldRunToday("monthly", "2026-12-14"), false);
  assert.equal(shouldRunToday("weekly", "2026-12-14"), true);
});

test("direct commits on the start date are found, even before the time the script runs", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "collect-since-"));
  try {
    const env = {
      ...process.env,
      GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com",
      GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com",
    };
    const run = (...args) => execFileSync("git", args, { cwd: dir, env, encoding: "utf8" });
    run("init", "-q", "-b", "main");
    run("config", "commit.gpgsign", "false");
    // 00:30 UTC on the start date, so it is earlier than most times the script runs.
    const when = "2026-11-19T00:30:00Z";
    execFileSync("git", ["commit", "-q", "--allow-empty", "-m", "Early start-date commit"], {
      cwd: dir,
      env: { ...env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when },
    });
    const found = directCommitLog(dir, "2026-11-19");
    assert.match(found, /Early start-date commit/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
