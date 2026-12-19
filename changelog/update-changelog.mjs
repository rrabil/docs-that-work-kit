#!/usr/bin/env node
// Writes the new changelog lines into CHANGELOG.md, in Keep a Changelog 1.1.0 format.
//
// Reads the JSON file that collect-prs.mjs wrote. Adds one line for each change that is not in the file yet,
// so running it twice gives the same file. Nothing is written when the settings say mode: manual.
//
// Usage:
//   node changelog/update-changelog.mjs --items items.json [--changelog CHANGELOG.md] \
//     [--version 1.4.0] [--date YYYY-MM-DD] [--github-output "$GITHUB_OUTPUT"]
import { existsSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { GROUP_ORDER, renderGroups } from "../release-notes/lib/rules.mjs";
import { parseArgs } from "../release-notes/collect-prs.mjs";

const PREAMBLE = `# Changelog

All notable changes to this project are in this file. The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).
`;

// True when the text already has this URL, as a link or in a sources comment.
export function hasUrl(text, url) {
  const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${escaped}(?=[) \\n])`).test(text);
}

// The heading for the section that new items go into.
export function sectionHeading({ versions, version, date }) {
  if (!versions) return `## ${date}`;
  return version ? `## [${version}] - ${date}` : "## [Unreleased]";
}

// Splits one section into its group lines, keeping the order of the groups.
function readGroups(sectionLines) {
  const groups = new Map();
  let current = null;
  for (const line of sectionLines) {
    const heading = line.match(/^### (.+)$/);
    if (heading) {
      current = heading[1].trim();
      if (!groups.has(current)) groups.set(current, []);
      continue;
    }
    if (current && line.startsWith("- ")) groups.get(current).push(line);
  }
  return groups;
}

function renderSection(heading, groups) {
  const out = [heading, ""];
  for (const group of GROUP_ORDER) {
    const lines = groups.get(group);
    if (!lines || lines.length === 0) continue;
    out.push(`### ${group}`, "", ...lines, "");
  }
  return out;
}

// Adds items to the changelog text. Returns the new text and the number of lines added.
export function updateChangelog(text, items, options) {
  const { mode = "auto", versions = false, version = null, date } = options;
  if (mode === "manual") return { text, added: 0 };

  const fresh = items.filter((item) => !item.skipped && !hasUrl(text, item.url));
  if (fresh.length === 0) return { text, added: 0 };

  let source = text.trim() ? text : PREAMBLE;
  const heading = sectionHeading({ versions, version, date });
  let lines = source.split("\n");

  // Turn the open "Unreleased" section into the version's section when a version ships.
  if (versions && version && !lines.includes(heading)) {
    const unreleased = lines.indexOf("## [Unreleased]");
    if (unreleased !== -1) lines[unreleased] = heading;
  }

  const groupsToAdd = renderGroups(fresh);
  const added = groupsToAdd.reduce((n, g) => n + g.lines.length, 0);

  const start = lines.indexOf(heading);
  if (start === -1) {
    // New section: insert before the first existing section, or after the preamble.
    const firstSection = lines.findIndex((line) => line.startsWith("## "));
    const block = renderSection(heading, new Map(groupsToAdd.map((g) => [g.group, g.lines])));
    const at = firstSection === -1 ? lines.length : firstSection;
    lines = [...lines.slice(0, at), ...block, ...lines.slice(at)];
  } else {
    // Existing section (same day, or the same version): merge the new lines into its groups.
    let end = start + 1;
    while (end < lines.length && !lines[end].startsWith("## ")) end++;
    const groups = readGroups(lines.slice(start + 1, end));
    for (const { group, lines: newLines } of groupsToAdd) {
      groups.set(group, [...(groups.get(group) ?? []), ...newLines]);
    }
    lines = [...lines.slice(0, start), ...renderSection(heading, groups), ...lines.slice(end)];
  }

  let out = lines.join("\n").replace(/\n{3,}/g, "\n\n");
  if (!out.endsWith("\n")) out += "\n";
  return { text: out, added };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const items = JSON.parse(readFileSync(args.items, "utf8"));
  const file = args.changelog ?? "CHANGELOG.md";
  const current = existsSync(file) ? readFileSync(file, "utf8") : "";
  const settings = items.settings?.changelog ?? {};
  const options = {
    mode: args.mode ?? settings.mode ?? "auto",
    versions: args.versions !== undefined ? args.versions === "true" : Boolean(settings.versions),
    version: args.version ?? null,
    date: args.date ?? items.today,
  };
  const { text, added } = updateChangelog(current, items.items, options);
  if (added > 0) writeFileSync(file, text);
  console.log(`Added ${added} changelog lines to ${file}.`);
  if (args["github-output"]) appendFileSync(args["github-output"], `changed=${added > 0}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
