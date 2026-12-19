# Changelog standard

Every repo made from the kit keeps a `CHANGELOG.md` at its root. The changelog is the full record. It lists every merged change, including internal work. Readers use the [release notes](release-notes-standard.md) for the short list.

The format follows [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/).

## Format

- The newest entry is at the top.
- Each entry is a heading. Use `## [1.4.0] - 2026-12-15` for a version. Use `## 2026-12-14` for a dated entry in a repo that does not use versions.
- Keep an `## [Unreleased]` heading at the top when the repo uses versions. New items go there until a version ships.
- Use these groups, in this order. Leave out empty groups:
  1. **Added**
  2. **Changed**
  3. **Deprecated**
  4. **Removed**
  5. **Fixed**
  6. **Security**

## One line per change

- A pull request gets one line. The line has its title and a link to the pull request.
- A commit that goes straight to the default branch gets one line. The line has its message and a link to the commit.
- Dependency updates from bots become one line. Example: "Updated 3 dependencies."

## How the group is picked

The script `changelog/update-changelog.mjs` picks the group in this order:

1. A `security` label puts the change in **Security**.
2. A `changelog:<group>` label puts the change in that group. Example: `changelog:fixed`.
3. The first word of the title picks the group:
   - `Add` goes to **Added**.
   - `Fix` goes to **Fixed**.
   - `Remove` or `Delete` goes to **Removed**.
   - `Deprecate` goes to **Deprecated**.
   - All other words go to **Changed**.

A pull request with a `skip-changelog` label stays out of the changelog. The list of skip labels is in `release-notes.yml`.

## Who writes it

- **Mode `auto`.** The script writes the lines. It costs no AI tokens. It gives the same result each time.
- **Mode `manual`.** A person writes the lines. The script does not change the file.

Set the mode in `release-notes.yml`:

```yaml
changelog:
  mode: auto
  versions: false
```

## Running again

Running the script twice adds no duplicate lines. Each line has a link, and the script checks for it first.

## History

When a repo starts using the standard, the first run can read the full history. Run the collector with `--since` set to the first commit date. Then run the updater with `--version` or a date. The result is the first version of the changelog.
