# Release notes

These notes list what changed in the Docs That Work Kit. The kit's full record is in [CHANGELOG.md](../CHANGELOG.md).

## Week of December 28, 2026

### New

- You can build a documentation site with Quarto. See [Quarto generator](../generators/quarto/README.md).
- Each Quarto page includes pointers for AI agents. See [Quarto generator](../generators/quarto/README.md).
- You can add your own paths and checks to a site's build pipeline. Set the options in the `with:` block of your site's workflow. See [Architecture](architecture.md).
- You can set how your site's pages and Markdown twins are named. See [Architecture](architecture.md).

### Improved

- The link check looks at links between your site's own pages. See [Architecture](architecture.md).
- Link checks combine the kit's settings with your site's settings. See [Architecture](architecture.md).
- The starter word list includes siloed, Mintlify, and semver. See [the kit overview](../README.md).
- The kit's notes for Claude cover branch names. They leave out attribution lines from commits and pull requests. See [Claude notes](../CLAUDE.md).
- The weekly release notes job runs on Node 24 actions. See [How release notes work](release-notes-how-it-works.md).

### Fixed

- Fixed release notes that left out commits made on the same day. See [How release notes work](release-notes-how-it-works.md).
- Fixed changelog lines for changes made by bots and by the weekly job. See [the changelog](../CHANGELOG.md).
- The Pages deploy retries when it fails. It no longer stops at the first failure. See [Architecture](architecture.md).
- Starting the deploy by hand now deploys the site. A re-run no longer creates duplicate Pages packages. See [Architecture](architecture.md).

## Week of December 23, 2026

### New

- You can turn on release notes and a changelog for your site. Set `enabled` to `true` in `release-notes.yml`. See [Release notes standard](release-notes-standard.md).
- You can read a plain guide to how release notes and changelogs work. See [How release notes work](release-notes-how-it-works.md).

### Fixed

- Fixed the weekly release notes job failing to push its draft.

## v0.1.0, December 16, 2026

### New

- You can build a documentation sample with Docusaurus, from the kit's template. See [Getting started](../README.md).
- You can add MkDocs to a site. The kit includes a hook that makes each page agent-ready. See [MkDocs support](../generators/mkdocs/README.md).
- Each page gets a **Use with AI** menu. You can copy the page as Markdown, open its Markdown version, or open `llms.txt`.
- The kit shows a pipeline diagram of its build and checks. See [Architecture](architecture.md).

### Improved

- The kit uses the shared skills library for writing and review skills. See [the skills folder](../skills/README.md).
- The README explains the kit in more detail.

### Fixed

- The heading link symbol shows correctly in MkDocs pages.
