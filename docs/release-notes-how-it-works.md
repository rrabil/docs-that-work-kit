# How release notes and changelogs work

This guide explains the parts of the release notes system in plain words. It also gives the setup steps for each repo.

## The big picture

Think of a newspaper. Each site is a town, and the kit is the newspaper's style book and printing schedule. The skill is the reporter who writes the story.

- **The changelog** is the full logbook. It lists every change, including small internal ones. Every repo has one, named `CHANGELOG.md`.
- **The release notes** are the short list for readers. They come from the changelog, picked for what a reader would notice. Only sites that turn them on get a page.
- **The weekly job** does the work once a week. It reads the changes, writes the lines, and opens one pull request for you to review.

Nothing publishes without your review and merge.

## The pieces and how they connect

| Piece | Where it lives | What it does |
|---|---|---|
| Writing rules for one entry | `rrabil/skills`, the `docs` plugin, skill `release-notes-digest` | Turns a list of changes into a reader entry. Uses the wording rules of `release-notes-writer`. |
| Style standard | Kit: `docs/release-notes-standard.md` and `docs/changelog-standard.md` | The rules every site follows. |
| Page templates | Kit: `release-notes/templates/` | A starting page for MkDocs, Docusaurus, Quarto, or a repo-only changelog. |
| Collector script | Kit: `release-notes/collect-prs.mjs` | Lists merged pull requests and direct commits since the last entry. No AI. |
| Changelog writer | Kit: `changelog/update-changelog.mjs` | Adds the lines to `CHANGELOG.md`. Never adds a line twice. No AI. |
| Weekly job | Kit: `.github/workflows/release-notes-weekly.yml` | The steps that run each week. One copy, shared by all repos. |
| Caller | Each repo: `.github/workflows/release-notes.yml` | A short file that starts the shared job on a schedule. |
| Settings | Each repo: `release-notes.yml` | Says whether release notes are on, where the page is, and how often to run. |
| Secret | Each repo: `CLAUDE_CODE_OAUTH_TOKEN` | Lets the AI step use your Claude subscription. |

The arrows point one way. A repo calls the kit. The kit calls the skill. Nothing calls back the other way.

## What happens each Monday

1. The job opens the branch `release-notes/next`. If an open pull request already uses it, the job adds to it.
2. The collector lists what merged since the last entry.
3. The changelog writer adds the new lines to `CHANGELOG.md`.
4. If release notes are on and a reader would notice a change, Claude writes the page entry, using the skill and Haiku.
5. The job commits the changes and opens one pull request, or updates the open one.
6. You review, edit if needed, and merge.

If nothing changed, the job stops. It makes no pull request and uses no AI.

## Changes to the pull request

Add a line to the description of a pull request. Example: `Release note: You can export reports as CSV.` The weekly job reads this line first. Write `Release note: none` for changes readers do not need to see.

## Setup for each repo

Do these steps once for each repo that will use the framework.

1. **Add the framework.** Use `copier update` in the repo, or copy the caller and the settings file from the kit's template. This adds `release-notes.yml`, the caller workflow, `CHANGELOG.md`, and the pull request template line.
2. **Write the changelog history.** Run the collector with `--since` set to the first commit date, then run the changelog writer. Check the result by hand.
3. **Turn on release notes if the repo has a page.** Set `release-notes: enabled: true` in `release-notes.yml`. Leave it `false` for repos without a reader page.
4. **Add the secret.** Run `claude setup-token` on your computer. Copy the key it prints. In the repo on GitHub, open Settings, then Secrets and variables, then Actions. Add a secret named `CLAUDE_CODE_OAUTH_TOKEN` with that key.
5. **Run the job once by hand.** Open the Actions tab, choose the release notes workflow, and select Run workflow. Check the pull request it opens.

## Which repos use which setting

| Repo | Changelog | Release notes page |
|---|---|---|
| Docs That Work Kit | Yes | Yes, `docs/release-notes.md` |
| Game design doc | Yes | Yes, a page at the end of the left menu |
| Storytelling report | Yes | Yes, a section at the end of the report, monthly |
| Store Run app | Yes | Yes, an in-app sheet and a docs page |
| Portfolio | Yes | No |
| Skills library | Yes, written by hand | No |

## Things to know

- **Costs.** Changelog lines cost nothing. The AI step uses your Claude subscription through the secret.
- **Quiet weeks.** No changes means no entry and no pull request.
- **Manual mode.** Set `changelog: mode: manual` to write the changelog yourself. The script then leaves the file alone.
- **Running by hand.** You can run the job at any time from the Actions tab.
