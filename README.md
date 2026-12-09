# Docs That Work Kit

A starter kit for documentation samples.

The kit creates a new documentation sample with standard checks, CI, an agent-readiness suite, a metadata file, and a story-page template already in place. Every sample starts from the kit, so every sample passes the same gates.

> **Status:** skeleton. The folders and files below exist; most checks and workflows are stubs that later build steps fill in. See [Build status](#build-status).

## What a sample receives

1. **Scaffold** for the chosen generator. Docusaurus is the only generator today.
2. **Pipeline:** a thin workflow that calls this kit's reusable workflows, so a pipeline fix reaches every sample without a sync.
3. **Style and link checks:** Vale for prose style and Lychee for broken links.
4. **Agent-readiness suite:** Markdown twins, `llms.txt`, page directives, a guessed-path probe, and a helpful 404, scoped by generator profile.
5. **Metadata file** (`sample.meta.yml`) that describes the sample. The portfolio copies it; the sample never knows about the portfolio.
6. **Story-page template** (`narrative.md`) for the sample's detail page on the portfolio.

## Create a sample

The kit uses [Copier](https://copier.readthedocs.io/) to create and update samples. Copier asks a few questions, then copies `template/` into a new folder with your answers filled in.

```powershell
uvx copier copy --trust <KIT-REPO-URL> my-new-sample
```

`<KIT-REPO-URL>` is a placeholder until the kit is on GitHub.

## Repo layout

| Path | What it holds |
|---|---|
| `copier.yml` | The questions Copier asks when it creates a sample, plus update rules |
| `docs/` | The standard, architecture, generator profiles, narrative guide, and fix library |
| `.github/workflows/` | Reusable workflows that samples call by reference |
| `checks/` | Check scripts shared by all workflows |
| `skills/` | Claude Code skills that act on a sample (none yet) |
| `template/` | What a new sample receives |

## Checks

Every check has an ID, a tier, and a fix. **Hard** failures block a merge. **Soft** failures log a result and show as a trend. Every check writes one JSON result file to `results/`. See [`docs/remediation.md`](docs/remediation.md) for how to fix each failure.

| ID | What it checks | Tier | How to fix a failure |
|---|---|---|---|
| *(filled in as each check is built)* | | | |

## Build status

| Step | Status |
|---|---|
| Repo skeleton (Docusaurus only) | Done, awaiting review |
| Architecture doc, metadata file, schema, schema check | Not started |
| Shared workflows moved in from the portfolio | Not started |
| Agent-readiness checks | Not started |
| `afdocs` config and CI jobs | Not started |
| Throwaway sample generated and checked | Not started |

## License

The kit's code (scaffold, checks, workflows) is under the [MIT License](LICENSE). The license does not cover any sample's content. Each sample makes its own license decision.
