# Release notes standard

Release notes tell readers what changed on a site or in an app. Every site made from the kit can publish them. Each one follows this standard.

Release notes are not the changelog. The changelog is the full record for builders. See [the changelog standard](changelog-standard.md). The release notes are a short list picked from it, for readers.

## Turn it on

Release notes are off by default. To turn them on, change one setting in the repo's `release-notes.yml`:

```yaml
release-notes:
  enabled: true
  output: docs/release-notes.md
  cadence: weekly    # weekly or monthly
```

Then add the caller workflow and the page. The kit's templates give you the starting page. See `release-notes/templates/`.

## Where entries go

| Site tool | Page | Template |
|---|---|---|
| MkDocs | `docs/release-notes.md`, last item in the left menu | `release-notes/templates/mkdocs-release-notes.md` |
| Docusaurus | `docs/release-notes.md` | `release-notes/templates/docusaurus-release-notes.md` |
| Quarto | A section at the end of the report, in its own file | `release-notes/templates/quarto-revision-history.md` |
| Repo only | `CHANGELOG.md` at the repo root | `release-notes/templates/repo-only-changelog.md` |

## Entry format

- Each entry has a heading with the date. Example: `### Week of December 14, 2026`.
- For a repo that ships versions, the heading has the version and date. Example: `### v1.4.0, December 15, 2026`.
- Put the newest entry first.
- Show only the groups that have items. Use these groups, in this order:
  1. **Breaking changes**
  2. **New**
  3. **Improved**
  4. **Fixed**
  5. **Deprecated**
- Each item is one or two sentences.
- Each item starts with what the reader can now do. Example: "You can export reports as CSV."
- Each item links to the page that explains it.
- Put breaking changes first. Give each one the steps to update.

## Writing rules

- Write in Simplified Technical English. Use short sentences. Use one instruction in each sentence. Use active voice.
- Do not use hype. Do not write "We're excited to announce." Do not write "seamless" or "robust."
- Do not use internal names. Leave out branch names, ticket IDs, and PR numbers in the reader text.
- Do not promise a result the sources do not show.
- Describe a fix by what the reader saw. Example: "Fixed search that returned no results for accented words."

## Who writes the entries

- **The weekly job** collects the changes and writes a draft. It opens a pull request. A person reviews and merges it. Nothing publishes without that review.
- **A person** can write or edit an entry at any time.

The job reads each pull request's `Release note:` line first. The line tells the job what readers need to know. Use `Release note: none` for changes that readers do not need to see. The pull request template has this line.

## Cadence

- **Weekly.** The job runs every Monday at 12:07 UTC. It covers the time since the last entry, not the last seven days.
- **Monthly.** The job runs in the first week of the month and covers the time since the last entry.
- **Quiet weeks.** If no reader-facing change exists, the job stops. It makes no entry and no pull request.
- **Versions.** When a version ships, the open items become one entry with that version as its heading.
- **By hand.** Run the job from the Actions tab at any time.

## Small changes

Group small fixes into one line. Example: "Fixed 4 typos and 2 broken links."

## Check the entry

- Every link works.
- Every breaking change has the steps to update.
- Every item starts with what the reader can do.
- The entry uses the groups in the order above.
- The page builds with the site.
