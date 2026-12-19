import { test } from "node:test";
import assert from "node:assert/strict";
import {
  loadSettings,
  parseReleaseNote,
  latestEntryDate,
  markReaderFacing,
  groupFor,
} from "./lib/rules.mjs";
import { parseDirectCommits, pullRequestToItem, shouldRunToday } from "./collect-prs.mjs";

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
