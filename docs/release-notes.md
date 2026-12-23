# Release notes

These notes list what changed in the Docs That Work Kit. The kit's full record is in [CHANGELOG.md](../CHANGELOG.md).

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
