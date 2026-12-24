import { test } from "node:test";
import assert from "node:assert/strict";
import { updateChangelog, hasUrl, sectionHeading } from "./update-changelog.mjs";

const pr = (number, title, extra = {}) => ({
  kind: "pr",
  id: number,
  title,
  url: `https://github.com/o/r/pull/${number}`,
  labels: [],
  author: "rrabil",
  bot: false,
  date: "2026-12-14",
  releaseNote: null,
  skipped: false,
  readerFacing: true,
  ...extra,
});

test("writes a dated section with groups in Keep a Changelog order", () => {
  const items = [
    pr(3, "Fix search for accents"),
    pr(2, "Add CSV export"),
    pr(1, "Update the homepage layout"),
  ];
  const { text, added } = updateChangelog("", items, { date: "2026-12-14" });
  assert.equal(added, 3);
  assert.match(text, /^# Changelog/);
  const added1 = text.indexOf("### Added");
  const changed = text.indexOf("### Changed");
  const fixed = text.indexOf("### Fixed");
  assert.ok(added1 > 0 && added1 < changed && changed < fixed, "groups are in order");
  assert.match(text, /## 2026-12-14/);
  assert.match(text, /- Add CSV export \(\[#2\]\(https:\/\/github.com\/o\/r\/pull\/2\)\)/);
});

test("is idempotent: a second run adds nothing", () => {
  const items = [pr(2, "Add CSV export")];
  const first = updateChangelog("", items, { date: "2026-12-14" });
  const second = updateChangelog(first.text, items, { date: "2026-12-14" });
  assert.equal(second.added, 0);
  assert.equal(second.text, first.text);
});

test("adds to the same day's section instead of making a second heading", () => {
  const first = updateChangelog("", [pr(2, "Add CSV export")], { date: "2026-12-14" });
  const second = updateChangelog(first.text, [pr(4, "Remove the old importer")], { date: "2026-12-14" });
  assert.equal((second.text.match(/## 2026-12-14/g) ?? []).length, 1);
  assert.match(second.text, /### Removed/);
});

test("puts a new week above the older one", () => {
  const old = updateChangelog("", [pr(1, "Add first thing")], { date: "2026-12-07" }).text;
  const next = updateChangelog(old, [pr(9, "Add second thing", { date: "2026-12-14" })], { date: "2026-12-14" }).text;
  assert.ok(next.indexOf("## 2026-12-14") < next.indexOf("## 2026-12-07"));
});

test("mode manual never writes", () => {
  const { text, added } = updateChangelog("# Mine\n", [pr(1, "Add x")], { mode: "manual", date: "2026-12-14" });
  assert.equal(added, 0);
  assert.equal(text, "# Mine\n");
});

test("labels win over the title, and a security label wins over both", () => {
  const items = [
    pr(5, "Add a thing", { labels: ["changelog:fixed"] }),
    pr(6, "Update the parser", { labels: ["security"] }),
  ];
  const { text } = updateChangelog("", items, { date: "2026-12-14" });
  assert.match(text, /### Fixed\n\n- Add a thing/);
  assert.match(text, /### Security\n\n- Update the parser/);
});

test("skipped items stay out", () => {
  const { added } = updateChangelog("", [pr(7, "Add hidden", { skipped: true })], { date: "2026-12-14" });
  assert.equal(added, 0);
});

test("dependabot updates become one line", () => {
  const bots = [1, 2, 3].map((n) =>
    pr(100 + n, "Bump a dependency", { author: "dependabot[bot]", bot: true, url: `https://github.com/o/r/pull/10${n}` }),
  );
  const { text } = updateChangelog("", bots, { date: "2026-12-14" });
  assert.match(text, /- Updated 3 dependencies\. <!-- sources: .*pull\/101 .*pull\/103 -->/);
});

test("other bot pull requests get their own line, not the dependency count", () => {
  const item = pr(1, "Fix typos and grammar", { author: "mintlify[bot]", bot: true });
  const { text } = updateChangelog("", [item], { date: "2026-12-14" });
  assert.match(text, /### Fixed\n\n- Fix typos and grammar \(\[#1\]\(https:\/\/github\.com\/o\/r\/pull\/1\)\)/);
  assert.doesNotMatch(text, /Updated 1 dependency/);
});

test("versions mode: items go under Unreleased, then the version heading when it ships", () => {
  const open = updateChangelog("", [pr(1, "Add search")], { versions: true, date: "2026-12-14" }).text;
  assert.match(open, /## \[Unreleased\]/);
  const shipped = updateChangelog(open, [pr(2, "Fix crash")], { versions: true, version: "1.4.0", date: "2026-12-15" }).text;
  assert.match(shipped, /## \[1\.4\.0\] - 2026-12-15/);
  assert.doesNotMatch(shipped, /## \[Unreleased\]\n\n### Added/);
});

test("hasUrl does not match a longer number", () => {
  assert.equal(hasUrl("see [#12](https://github.com/o/r/pull/12)", "https://github.com/o/r/pull/1"), false);
  assert.equal(hasUrl("see [#12](https://github.com/o/r/pull/12)", "https://github.com/o/r/pull/12"), true);
});

test("sectionHeading picks the right heading", () => {
  assert.equal(sectionHeading({ versions: false, date: "2026-12-14" }), "## 2026-12-14");
  assert.equal(sectionHeading({ versions: true, date: "2026-12-14" }), "## [Unreleased]");
  assert.equal(sectionHeading({ versions: true, version: "2.0.0", date: "2026-12-14" }), "## [2.0.0] - 2026-12-14");
});
