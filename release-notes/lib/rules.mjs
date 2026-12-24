// Shared rules for release notes and changelog items.
// Used by collect-prs.mjs and update-changelog.mjs. Pure functions only, so the tests need no network.
import { parse } from "yaml";

export const GROUP_ORDER = ["Added", "Changed", "Deprecated", "Removed", "Fixed", "Security"];

const TITLE_RULES = [
  [/^(add|adds|added|new)\b/i, "Added"],
  [/^(fix|fixes|fixed)\b/i, "Fixed"],
  [/^(remove|removes|removed|delete|deletes|deleted)\b/i, "Removed"],
  [/^(deprecate|deprecates|deprecated)\b/i, "Deprecated"],
];

const LABEL_GROUPS = {
  "changelog:added": "Added",
  "changelog:changed": "Changed",
  "changelog:deprecated": "Deprecated",
  "changelog:removed": "Removed",
  "changelog:fixed": "Fixed",
  "changelog:security": "Security",
};

const BOT_PATTERN = /dependabot|renovate|\[bot\]/i;

// Defaults for a repo that has no release-notes.yml yet.
export const DEFAULT_SETTINGS = {
  changelog: { mode: "auto", versions: false },
  "release-notes": { enabled: false, cadence: "weekly", output: null },
  "skip-labels": [],
};

export function loadSettings(text) {
  if (!text || !text.trim()) return structuredClone(DEFAULT_SETTINGS);
  const data = parse(text) ?? {};
  return {
    changelog: { ...DEFAULT_SETTINGS.changelog, ...(data.changelog ?? {}) },
    "release-notes": { ...DEFAULT_SETTINGS["release-notes"], ...(data["release-notes"] ?? {}) },
    "skip-labels": data["skip-labels"] ?? [],
  };
}

// The group an item belongs in. A security label wins, then a changelog:<group> label, then the title.
export function groupFor(item) {
  const labels = item.labels ?? [];
  if (labels.includes("security")) return "Security";
  for (const label of labels) {
    if (LABEL_GROUPS[label]) return LABEL_GROUPS[label];
  }
  for (const [pattern, group] of TITLE_RULES) {
    if (pattern.test(item.title)) return group;
  }
  return "Changed";
}

// Reads a "Release note:" line from a pull request body.
// Returns the text, "none" when the author opted out, or null when the line is missing.
export function parseReleaseNote(body) {
  if (!body) return null;
  const match = body.match(/^Release note:\s*(.*)$/im);
  if (!match) return null;
  const text = match[1].trim();
  if (!text) return null;
  return text.toLowerCase() === "none" ? "none" : text;
}

export function isBot(item) {
  return Boolean(item.bot) || BOT_PATTERN.test(item.author ?? "");
}

// Dependency bots (Dependabot and Renovate) open update pull requests. Their changes are summed into one line.
const DEPENDENCY_BOT_PATTERN = /dependabot|renovate/i;

export function isDependencyBot(item) {
  return DEPENDENCY_BOT_PATTERN.test(item.author ?? "");
}

// Items that stay out of the changelog and the release notes.
export function isSkipped(item, skipLabels = []) {
  return (item.labels ?? []).some((label) => skipLabels.includes(label));
}

// Adds the reader-facing flag. A reader-facing item can appear in the release notes.
export function markReaderFacing(item, skipLabels = []) {
  const skipped = isSkipped(item, skipLabels);
  const optedOut = item.releaseNote === "none";
  return { ...item, skipped, readerFacing: !skipped && !optedOut && !isBot(item) };
}

// Finds the newest date (YYYY-MM-DD) in the headings of a changelog. Returns null when there is none.
export function latestEntryDate(changelogText) {
  let newest = null;
  for (const line of (changelogText ?? "").split("\n")) {
    if (!line.startsWith("## ")) continue;
    const match = line.match(/(\d{4}-\d{2}-\d{2})/);
    if (match && (!newest || match[1] > newest)) newest = match[1];
  }
  return newest;
}

// The URL of an item, which is its unique key in the changelog.
export function itemKey(item) {
  return item.url;
}

// Formats one changelog line for an item. Bot items are summed in the caller.
export function changelogLine(item) {
  if (item.kind === "commit") {
    return `- ${item.title} ([${item.id}](${item.url}))`;
  }
  return `- ${item.title} ([#${item.id}](${item.url}))`;
}

// Returns the Keep a Changelog lines for a list of items, grouped and in order.
// Dependency bot updates (Dependabot, Renovate) become one line, with the URLs in a hidden comment for de-duplication.
// Other bot pull requests (for example, a docs bot's typo fix) get their own line, like any other change.
export function renderGroups(items) {
  const groups = new Map(GROUP_ORDER.map((g) => [g, []]));
  const bots = [];
  for (const item of items) {
    if (isDependencyBot(item)) {
      bots.push(item);
      continue;
    }
    groups.get(groupFor(item)).push(changelogLine(item));
  }
  if (bots.length) {
    const count = bots.length;
    const urls = bots.map((b) => b.url).join(" ");
    groups.get("Changed").push(`- Updated ${count} ${count === 1 ? "dependency" : "dependencies"}. <!-- sources: ${urls} -->`);
  }
  const out = [];
  for (const group of GROUP_ORDER) {
    const lines = groups.get(group);
    if (lines.length) out.push({ group, lines });
  }
  return out;
}
