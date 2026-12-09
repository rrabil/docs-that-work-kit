# The sample standard

Every sample made from the kit meets these rules. The checks enforce most of them. The rest are writing rules for authors.

## Tiers

| Tier | Meaning | Examples |
|---|---|---|
| **Hard** | Blocks the merge. The problem would mislead or block an agent. | Broken build, schema error, missing twin, missing page directive, `llms.txt` over budget, a core guessed path returning 404, a relative link in a twin |
| **Soft** | Logged as a trend. Worth watching, not worth blocking. | A dead external link, `llms.txt` near budget, a minor guessed path returning 404, an index entry with no description, the afdocs score |

Every check writes one JSON result file in the same format (see `checks/lib/results.mjs`). The dashboard format is still open, so that file is the one place to change it.

## Metadata

- Every sample has a `sample.meta.yml` that passes `meta-schema`.
- The sample owns its facts. The portfolio keeps a read-only copy and never edits it.
- Scores and grades never go in the metadata file.
- `tags` is one list of strings. The portfolio checks the values against its `tags.yml` when it copies the file in.

## Agent readiness

- Every page has a Markdown twin at `<page>/index.md`, with its front matter kept.
- Every HTML page points to `llms.txt` and its twin in three ways. It has a `<link rel="alternate">` tag, a head comment, and a visually hidden directive right after `<body>`.
- Links in twins are absolute and point to other pages' twins.
- `llms.txt` lists every page once, with `top_pages` first, and stays under 14,000 characters.
- The core paths (`/llms.txt`, `/sitemap.xml`, `/robots.txt`, and every top page) resolve.
- A missing page returns a real 404 and lists the top pages.

## Writing rules

These come from the Mintlify study of how agents use documentation. No check enforces them yet.

- **State limits and exceptions on the page where they apply.** Agents rarely read a second page. Link to detail, but put the fact where the reader is.
- **One value per fact.** If two pages give a number, they give the same number.
- **Write index descriptions in the reader's words.** The `description` in front matter becomes the `llms.txt` entry. Name what the page covers using the terms people search for.
- **Keep `top_pages` short and ordered** by how often readers need each page.
- **Mark unconfirmed facts** with a `:::note[To confirm]` admonition, and resolve them before `status: published`.

## Style

American English, active voice, and the Google developer documentation style guide. Vale enforces the style on `docs/`, `narrative.md`, and `README.md`.
