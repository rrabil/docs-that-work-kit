# Checks

Every workflow uses the check scripts in this folder. Each check reads a sample's build, source, or live site. It writes one JSON result through `lib/results.mjs`. Only a hard check can fail the run.

## Run them

From the kit's root, after `npm ci`:

```powershell
node checks/run.mjs --sample ..\my-sample            # the build folder
node checks/run.mjs --sample ..\my-sample --live     # the published site
node checks/run.mjs --sample ..\my-sample --only twins,llms-txt-size
npm test                                             # prove each check passes and fails
```

The runner reads `generator` from `sample.meta.yml`, picks the matching profile in `profiles/`, and runs that profile's checks. Results go to `<sample>/results/<check id>.json`.

## The checks

| ID | Checks | Tier | Fix |
|---|---|---|---|
| `meta-schema` | `sample.meta.yml` shape, known generator, no placeholders once published | Hard | [remediation](../docs/remediation.md#meta-schema) |
| `twins` | Every page has a twin, an alternate link, and a twin directive | Hard | [remediation](../docs/remediation.md#twins) |
| `page-directives` | Every HTML page has a body directive near the top and a head comment | Hard | [remediation](../docs/remediation.md#page-directives) |
| `twin-links` | Links in twins are absolute and site links point to `.md` | Hard | [remediation](../docs/remediation.md#twin-links) |
| `llms-txt-coverage` | `llms.txt` lists every page once; top pages first (soft) | Hard | [remediation](../docs/remediation.md#llms-txt-coverage) |
| `llms-txt-size` | Under 14,000 characters; warns from 11,900 | Hard | [remediation](../docs/remediation.md#llms-txt-size) |
| `llms-txt-truncation` | The last entry survives a 14,321-character agent fetch | Hard | [remediation](../docs/remediation.md#llms-txt-truncation) |
| `guessed-paths` | Core paths and top pages resolve; common guesses warn | Hard | [remediation](../docs/remediation.md#guessed-paths) |
| `helpful-404` | Missing pages return 404 and list the top pages | Soft | [remediation](../docs/remediation.md#helpful-404) |
| `afdocs-config` | afdocs config matches `links.live`, the skip list, and `top_pages` | Soft | [remediation](../docs/remediation.md#afdocs-config) |
| `afdocs-trend` | Records the afdocs score and versions as a baseline (`afdocs/summarize.mjs`) | Soft | [remediation](../docs/remediation.md#afdocs-trend) |

Vale (hard, errors) and Lychee (soft) run as workflow jobs, not through the runner.

## Layout

| Path | What it holds |
|---|---|
| `run.mjs` | The runner |
| `profiles/` | One config per generator profile: checks, thresholds, guessed paths, afdocs skip list |
| `schema/` | The `sample.meta.yml` schema, its check, and fixtures |
| `agent-readiness/` | Twin, directive, `llms.txt`, guessed-path, and 404 checks |
| `afdocs/` | The afdocs config check and the report summarizer |
| `fidelity/` | Planned: HTML-to-Markdown fidelity |
| `lib/` | Shared helpers: results writer, metadata reader, build reader, a GitHub Pages-like static server |
| `test/` | Tests that build a small site with the template's real plugin, then prove each check passes on it and fails on a broken copy |

## Add a check

1. Add a module that exports `{id, title, tier, needs, run(ctx)}`. `run` returns `{failures, warnings, summary?}`.
2. Register it in `run.mjs` and in each profile that should run it.
3. Add a row above and a section in `docs/remediation.md` with the same ID.
4. Add a test that proves it fails on a known-bad input.
