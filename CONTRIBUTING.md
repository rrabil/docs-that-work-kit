# Change the kit

This page explains how to change the Docs That Work Kit itself. To create a sample, see the [README](README.md).

## Rules

- **One-way dependency.** The kit never reads or names the portfolio. The portfolio reads the kit's schema and template.
- **Pipeline changes go in a reusable workflow.** If a sample would never edit a file, it belongs in `.github/workflows/` here, not in `template/`.
- **Scaffold changes go in `template/`.** Copier offers them to each sample as an update pull request.
- **Every check needs four things:** an ID, a tier (hard or soft), a README line, and a row in [`docs/remediation.md`](docs/remediation.md).
- **Prove every check fails.** Add a known-bad fixture and confirm the check rejects it before you rely on it.
- **Use a real YAML parser** anywhere code reads metadata.
- **Change the menu in `menu/` only.** Then copy `use-with-ai.js` and `use-with-ai.css` to each adapter folder. `npm test` fails when a copy is different from `menu/`. See [`menu/README.md`](menu/README.md#change-the-menu).
- **Write results in one place.** Checks write results only through `checks/lib/results.mjs`, so the result format can change in one file.

## Workflow

1. Create a branch. Give it a name that says what changes, for example `polish-checklist-and-material-styles`.
2. Make the change and run `npm test` from the repo root.
3. Open a pull request. Richard reviews and merges.

Nobody pushes to `main` directly after the first commit.

## Style

American English, active voice, and the [Google developer documentation style guide](https://developers.google.com/style).
