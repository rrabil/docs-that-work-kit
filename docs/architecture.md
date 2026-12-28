# Architecture

How the kit, the samples, and the portfolio fit together, and where each piece of metadata lives.

> **Analogy:** the kit is a franchise opening kit. It ships the building plan (the scaffold), the inspection checklist (the checks), and the paperwork that tells head office about the new location (the metadata). Head office (the portfolio) reads the paperwork. The kit never reaches back into head office.

## Layers

**Rule:** arrows only point down or right. Nothing reaches back up to the kit or to a sample.

```mermaid
flowchart TB
  subgraph KIT["1. Docs That Work Kit (the factory)"]
    T["Template<br/>scaffold and metadata"]
    C["Shared checks<br/>Vale, Lychee, afdocs"]
    R["Rules and schema<br/>standard, fix library"]
  end
  subgraph SAMPLES["2. Sample repos (one per sample)"]
    S1["Docusaurus sample<br/>built first"]
    S2["Mintlify sample<br/>hosted, added later"]
    S3["Two existing samples<br/>migrate later"]
  end
  subgraph PORTFOLIO["3. Portfolio site (the showcase)"]
    M["Metadata copies<br/>pulled, then validated"]
    D["Detail pages<br/>story, links out"]
    G["tags.yml<br/>allowed tag values"]
  end
  KIT -->|creates samples| SAMPLES
  SAMPLES -->|portfolio pulls metadata| PORTFOLIO
```

Samples live in their own repos and usually on their own sites. A detail page on the portfolio tells the story and links out to the sample. Pieces the kit did not make, such as employer docs or articles, have no repo, so their metadata lives in the detail page's front matter.

## Metadata flow

```mermaid
flowchart LR
  subgraph SRC["Where metadata is written"]
    A["sample.meta.yml<br/>in the sample repo"]
    B["Synced copy<br/>data/samples/ID.meta.yml"]
    C["Detail page front matter<br/>top of the .md file"]
    D["docs/tags.yml<br/>allowed values and labels"]
  end
  A -->|pulled by portfolio| B
  B --> P["work-catalog plugin<br/>builds one list"]
  C --> P
  C --> V["Docusaurus tag check<br/>fails on unknown tag"]
  D --> V
  P --> O1["Detail page chips"]
  P --> O2["Work cards and home"]
  P --> O3["Related work"]
  P --> O4["JSON-LD, twins, llms.txt<br/>machine-readable"]
```

The portfolio copies each sample's `sample.meta.yml` from the sample's default branch. It records the commit that the copy came from. Then it runs the kit's schema check on the copy. A sample never pushes to the portfolio.

## Metadata map

Three kinds of place hold metadata:

- **Page front matter** (the YAML block at the top of a portfolio detail page): facts about that one page. Portfolio-only pieces keep all their metadata here.
- **`sample.meta.yml`** (in a sample repo, plus a read-only copy in the portfolio): the same facts for a repo-backed sample.
- **`docs/tags.yml`** (portfolio only): the list of allowed tags, with their labels and groups. The kit checks only that `tags` is a list of strings.

`agent-docs.config.yml` (the `afdocs` scoring settings) and `AGENTS.md` are not metadata about content.

| Field | Lives in | Shows on the detail page? |
|---|---|---|
| `title` | Front matter or `sample.meta.yml` | Yes: the page heading |
| `description` | Same | No. Used for search previews and the `llms.txt` entry |
| `type` | Same | No. It is the small label on the card |
| `years`, `role`, `audience` | Same | No. Used for the machine-readable data |
| `tags` in the organization group | Listed in the file, defined in `tags.yml` | No. Kept for the record |
| `tags` in the tools and skills groups | Same | Yes: "Skills" and "Tools" rows of plain labels |
| `practice` | Same | No. It places the card in a Work section and the story in that group of the left navigation |
| `links` | Same | The visible links sit in the page's "See the Work" section, written by hand. If the story is about public docs, a "Read the documentation" link also shows under the labels. `links.live` also feeds the machine-readable data |
| `card_title`, `card_blurb`, `links.thumb`, `card_order`, `home_order` | Portfolio front matter only | No. They control the cards, so they are presentation, not sample facts |
| `generator`, `llms_txt_url`, `twin_url_pattern`, `top_pages`, `openapi_url`, `origin`, `id`, `status`, `updated`, `ai_disclosure`, `schema_version` | `sample.meta.yml` | Not today. The checks and the sync read them |

Scores and grades never go in `sample.meta.yml`. They belong to the dashboard.

## The build and check pipeline

Every sample runs the same pipeline. The kit's reusable workflow `build-and-check.yml` defines it. A sample calls the workflow from a thin workflow of its own.

```mermaid
flowchart LR
  SRC["Markdown in Git<br/>Plain text. Every change is a commit."]
  subgraph PIPE["Gated pipeline"]
    direction TB
    L["1. Lint (Vale)<br/>blocks"] --> LC["2. Link check (Lychee)<br/>reports only"]
    LC --> B["3. Build (Docusaurus or MkDocs)<br/>blocks"]
    B --> K["4. Kit checks<br/>blocks"]
    K --> A["5. Agent score (afdocs)<br/>reports only"]
    A --> D["6. Deploy (GitHub Pages)<br/>blocks"]
  end
  SRC --> PIPE
  PIPE --> P["For people<br/>Web page"]
  PIPE --> G["For agents<br/>Markdown twin + llms.txt"]
  classDef soft stroke-dasharray:4 3,fill:#f4f5f6,color:#555
  class LC,A soft
```

A step that blocks stops the deploy when it fails. A step that reports only (dashed box) saves its results and never stops the deploy.

- **Lint** fails on Vale errors.
- **Link check** reports broken links. It follows a link to another page of the site, such as `/guide`, to the page in the build.
- **Build** fails when the generator fails. The workflow builds `docusaurus` and `mkdocs` samples and stops on any other generator. Quarto sites get only the "Use with AI" menu, so they do not use this pipeline.
- **Kit checks** fail on a hard check. Soft checks report only.
- **Agent score** runs afdocs on the build and records a trend.
- **Deploy** runs only after a push to `main`.

A site can change what the pipeline checks. The settings go in the `with:` block of the site's thin workflow. Each one is optional.

| Setting | What it does | If you leave it out |
|---|---|---|
| `vale-paths` | Names the files and folders for Vale | Vale checks `docs/`, `README.md`, and `narrative.md` |
| `link-paths` | Names the files for Lychee | Lychee checks the Markdown files in `docs/` and the root folder |
| `site-checks` | Gives a command for checks that belong to this site only. It runs with the kit checks and blocks the deploy if it fails. | Only the kit checks run |

The diagram shows the steps in a line to keep the order simple. In the workflow, Lint and Build run at the same time. Link check, Kit checks, and Agent score start after Build. Deploy waits for Lint, Build, and Kit checks. It does not wait for Link check or Agent score.

The build makes two outputs. People read the web pages. Agents read the Markdown twins and `llms.txt`. A second workflow, `agent-readiness.yml`, checks the live site on a schedule. It never blocks a merge. It opens one GitHub issue when a check fails.

## Inside a sample build

```mermaid
flowchart LR
  S["docs/*.md<br/>sample.meta.yml"] --> B["docusaurus build<br/>or mkdocs build"]
  B --> H["HTML pages<br/>with directives"]
  B --> W["Markdown twins<br/>page/index.md"]
  B --> L["llms.txt<br/>top pages first"]
  B --> N["404.html<br/>lists top pages"]
  H & W & L & N --> K["Kit checks<br/>write results/*.json"]
```

In a Docusaurus sample, the `docs-that-work` plugin makes the twins, the page directives, `llms.txt`, and the 404 page list during the build. In an MkDocs sample, the `docs_that_work.py` hook does the same work. The kit's checks read the finished build. They never import the plugin or the hook, so a bug in either cannot hide from them.
