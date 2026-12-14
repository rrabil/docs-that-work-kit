# Docs That Work Kit

A starter kit for documentation samples.

The kit creates a new documentation sample with standard checks, CI, an agent-readiness suite, a metadata file, and a story-page template already in place. Every sample starts from the kit, so every sample passes the same gates.

> **Status:** checks built and tested on fixtures. A full Docusaurus build of a generated sample still needs to run in CI. See [Build status](#build-status).

## What a sample receives

1. **Scaffold** for the chosen generator. Copier makes Docusaurus samples. For MkDocs, you add the kit to an existing site (see [Add the kit to an MkDocs site](#add-the-kit-to-an-mkdocs-site)).
2. **Pipeline:** a thin workflow that calls this kit's reusable workflows, so a pipeline fix reaches every sample without a sync.
3. **Style and link checks:** Vale for prose style and Lychee for broken links.
4. **Agent-readiness suite:** Markdown twins, `llms.txt`, page directives, a guessed-path probe, and a helpful 404, scoped by generator profile.
5. **Metadata file** (`sample.meta.yml`) that describes the sample. The portfolio copies it. The sample never knows about the portfolio.
6. **Story-page template** (`narrative.md`) for the sample's detail page on the portfolio.
7. **"Use with AI" menu** next to each page title. Readers can copy the page as Markdown, open the Markdown version or `llms.txt`, or open the page in ChatGPT or Claude. See [`menu/README.md`](menu/README.md). The menu works with Docusaurus, MkDocs, and Quarto. Mintlify sites have their own menu.

## Create a sample

The kit uses [Copier](https://copier.readthedocs.io/) to create and update samples. Copier asks a few questions, then copies `template/` into a new folder with your answers filled in.

```powershell
uvx copier copy --trust gh:rrabil/docs-that-work-kit my-new-sample
```

## Add the kit to an MkDocs site

Copier does not make MkDocs samples yet. To add the kit to an MkDocs site that already exists, follow [`generators/mkdocs/README.md`](generators/mkdocs/README.md). You copy one hook file into the site, add a `sample.meta.yml`, and switch the site's workflow to call the kit's workflows.


## Repo layout

| Path | What it holds |
|---|---|
| `copier.yml` | The questions Copier asks when it creates a sample, plus update rules |
| `generators/` | Files for generators that Copier does not scaffold yet (MkDocs, Quarto) |
| `menu/` | The "Use with AI" menu: one script and one style sheet that every adapter copies |
| `docs/` | The standard, architecture, generator profiles, narrative guide, and fix library |
| `.github/workflows/` | Reusable workflows that samples call by reference |
| `checks/` | Check scripts shared by all workflows |
| `skills/` | A pointer to the shared skills library, [rrabil/skills](https://github.com/rrabil/skills). The kit keeps no skills. |
| `template/` | What a new sample receives |

## Checks

Every check has an ID, a tier, and a fix. **Hard** failures block a merge. **Soft** failures log a result and show as a trend. Every check writes one JSON result file to `results/`. See [`docs/remediation.md`](docs/remediation.md) for how to fix each failure.

| ID | What it checks | Tier | How to fix a failure |
|---|---|---|---|
| `meta-schema` | `sample.meta.yml` has the right shape | Hard | [Fix](docs/remediation.md#meta-schema) |
| `twins` | Every page has a Markdown twin and an alternate link | Hard | [Fix](docs/remediation.md#twins) |
| `page-directives` | Every HTML page points agents to `llms.txt` | Hard | [Fix](docs/remediation.md#page-directives) |
| `twin-links` | Links in twins are absolute and point to `.md` | Hard | [Fix](docs/remediation.md#twin-links) |
| `llms-txt-coverage` | `llms.txt` lists every page, top pages first | Hard | [Fix](docs/remediation.md#llms-txt-coverage) |
| `llms-txt-size` | `llms.txt` is under 14,000 characters | Hard | [Fix](docs/remediation.md#llms-txt-size) |
| `llms-txt-truncation` | `llms.txt` survives an agent fetch intact | Hard | [Fix](docs/remediation.md#llms-txt-truncation) |
| `guessed-paths` | Commonly guessed paths resolve | Hard (core), soft (rest) | [Fix](docs/remediation.md#guessed-paths) |
| `helpful-404` | Missing pages return 404 and list top pages | Soft | [Fix](docs/remediation.md#helpful-404) |
| `afdocs-config` | The afdocs config matches the sample | Soft | [Fix](docs/remediation.md#afdocs-config) |
| `afdocs-trend` | Records the afdocs score as a trend | Soft | [Fix](docs/remediation.md#afdocs-trend) |
| `vale` | Prose style | Hard (errors) | [Fix](docs/remediation.md#vale) |
| `lychee` | Broken links | Soft | [Fix](docs/remediation.md#lychee) |

## Build status

| Step | Status |
|---|---|
| Repo skeleton (Docusaurus only) | Done |
| Architecture doc, metadata file, schema, schema check | Done |
| Shared workflows moved in from the portfolio | Done, not yet run on GitHub |
| Agent-readiness checks | Done, tested on fixtures |
| `afdocs` config and CI jobs | Done, not yet run on GitHub |
| Throwaway sample generated and checked | Done in the kit's CI |
| MkDocs support (hook, profile, workflow, CI fixture) | Done. First sample: the game design document site |
| "Use with AI" menu (MkDocs, Docusaurus, Quarto adapters, CI fixtures) | Done. Samples: the game design document site, the portfolio, and the interactive storytelling report |

## License

The kit's code (scaffold, checks, workflows) is under the [MIT License](LICENSE). The license does not cover any sample's content. Each sample makes its own license decision.
