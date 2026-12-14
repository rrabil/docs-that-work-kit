# Generator profiles

Generators differ in what you can test. A static site generator hands you a build folder. A hosted platform builds and serves the site itself, so you can test only your source files and the live URL. The `generator` field in `sample.meta.yml` picks a profile, and the check runner runs only that profile's checks. An unknown generator fails with a clear message, so a new generator cannot slip in untested.

| Profile | Generators | Status | Config |
|---|---|---|---|
| Full | Docusaurus, MkDocs | Built | `checks/profiles/full.yml` |
| Hosted | Mintlify | Planned | `checks/profiles/hosted.yml` |

MkDocs is the second static generator in the full profile. The checks read only the build folder, so they are the same for both generators.

## Full profile

The kit generates the Markdown twins and `llms.txt` and verifies them on the build folder. Docusaurus samples use the `docs-that-work` plugin. MkDocs samples use the `docs_that_work.py` hook. The HTTP checks run against the build on a local server. The server acts like GitHub Pages:

- A folder address returns its `index.html`.
- `/page` redirects to `/page/`.
- A missing page returns `404.html` with a 404 status.

| Check | On pull requests (build) | Weekly (live site) |
|---|---|---|
| `meta-schema` | Yes | No |
| `twins`, `page-directives`, `twin-links`, `llms-txt-coverage` | Yes | No |
| `llms-txt-size`, `llms-txt-truncation`, `guessed-paths`, `helpful-404` | Yes | Yes |
| `afdocs-config` | Yes | No |
| afdocs score | Yes, on the served build | Yes, on the live site |
| Vale | Yes | No |
| Lychee | Yes, on sources | Yes, every live page |

### What GitHub Pages cannot do

| Gap | What the kit does instead |
|---|---|
| **Content negotiation.** The server ignores `Accept: text/markdown`. | Twins at `<page>/index.md`, plus the `<link rel="alternate">` tag, the head comment, and the body directive. `content-negotiation` is on the afdocs skip list with this reason. |
| **Per-request "closest pages" on a 404** | A static 404 page that lists `top_pages` |
| **Server-side redirects** | Redirect pages, when a sample needs them |
| **Agent traffic logs** | None. Out of scope for samples. |

`cache-header-hygiene` passes on GitHub Pages (`max-age=600`), so the live run keeps it. The pull request run skips it and `content-negotiation`, because a local server cannot answer either the way the real host does.

### afdocs runs

The kit pins afdocs to one version. To change it, edit `AFDOCS_VERSION` in the workflows. afdocs runs on Node 22 in its own job, so the sample's build keeps its own Node version.

- **Pull request:** serves the build on port 4173, sets `--canonical-origin` to `links.live`, uses deterministic sampling, and saves the JSON report. Never blocks.
- **Weekly:** checks the live site with the sample's `agent-docs.config.yml` (curated pages from `top_pages`), saves the JSON report, and records a baseline. Never blocks. If the kit's live checks fail, it opens an issue.

The kit's own checks are the gate. The afdocs score is a trend.

### Docusaurus and MkDocs compared

| Item | Docusaurus | MkDocs |
|---|---|---|
| Makes the twins, directives, and `llms.txt` | `plugins/docs-that-work/index.js` | `hooks/docs_that_work.py` (copy of `generators/mkdocs/docs_that_work.py`) |
| Build command in CI | `npm run build` | `mkdocs build --strict --site-dir build` |
| Dependencies | `package.json` | `requirements.txt` |
| Page description for `llms.txt` | `description` in front matter | `description` in front matter |
| Links to images and other files in twins | Stay as written (known gap) | Become absolute URLs |
| `robots.txt` | `static/robots.txt` | Written by the hook, unless `docs/robots.txt` exists |
| Created by Copier | Yes | No. Add the kit to an existing site. |

The reusable workflow reads `generator` from `sample.meta.yml` and picks the build steps. Each generator writes its output to `build/`, so the later jobs are the same.

## Hosted profile (planned)

For Mintlify. Content is MDX in the sample's repo, so Vale, Lychee, and the schema check run on the source. The platform generates the twins and `llms.txt`, so the build-folder checks become live-URL checks. Verify twin parity on a live API reference page and that the custom `llms.txt` lists every page before the API sample ships.
