# Fix library

How to fix each failure, keyed by check ID. Every section applies to the full profile (Docusaurus or MkDocs on GitHub Pages) unless it says otherwise. Each check's result file links to its section here.

**Before you fix anything,** confirm the problem in the built or live output. Some warnings are false alarms.

## Kit checks

### meta-schema

**Tier:** hard. **Checks:** `sample.meta.yml` has every required field, the right types, a known `generator`, and no placeholders once `status` is `published`.

**Fix:** read the failure line. It names the field.

- *Missing required field:* add it. See `template/sample.meta.yml.jinja` for an example of every field.
- *Unknown field:* check the spelling. Scores and grades never go in this file. They belong to the dashboard.
- *Unknown generator:* use a generator the kit supports (`docusaurus` or `mkdocs`). A new generator needs a profile in `checks/profiles/` first.
- *TODO-PLACEHOLDER value:* replace it with the real value. A draft only warns. A published sample fails.

### twins

**Tier:** hard. **Checks:** every HTML page has these three things:

- A Markdown twin at `<page>/index.md`.
- A `<link rel="alternate" type="text/markdown">` tag that points to the twin.
- An `llms.txt` directive line in the twin.

**Fix:** the `docs-that-work` plugin writes all three during `npm run build`. If a page has no twin, check these three things:

1. The page's source is a `.md` or `.mdx` file under `docs/`.
2. `docusaurus.config.js` still has `plugins: ['./plugins/docs-that-work/index.js']`.
3. The build ran to the end.

A page that only forwards an old address to a new one needs no twin, directive, or `llms.txt` entry. The checks skip it if its refresh tag has a delay of 0.

A page that Docusaurus does not build from Markdown gets no twin. An example is a custom React page under `src/pages/`. Move its content into `docs/`.

**MkDocs:** the `docs_that_work.py` hook writes all three during `mkdocs build`. If a page has no twin, check these three things:

1. `mkdocs.yml` still has `hooks: [hooks/docs_that_work.py]`.
2. `mkdocs.yml` has `site_url` set, and `use_directory_urls` is not `false`.
3. `sample.meta.yml` is in the same folder as `mkdocs.yml`.

### page-directives

**Tier:** hard. **Checks:** every HTML page, `404.html` included, has two pointers to `llms.txt` and the page's twin:

- A visually hidden directive near the top of `<body>`.
- A comment in `<head>`.

**Fix:** the plugin adds both. If they are missing, the plugin did not run on that file. Or a step after the build changed the HTML. If the directive is "not near the top," something sits between `<body>` and the directive. Make the directive the first element after `<body>`, outside `#__docusaurus`. In MkDocs, the hook adds both to every page and to `404.html`.

### twin-links

**Tier:** hard. **Checks:** links in twins are absolute, and links to other pages on the site point to their `.md` twins.

**Fix:** in the page source, link to other pages by their file, for example `[Get started](./getting-started.md)`. The plugin turns that into the absolute twin URL. A link the plugin cannot resolve (a relative link without `.md`) stays as written and fails here. In Docusaurus, links to images and other files keep their relative links and fail here (a known gap). In MkDocs, the hook makes them absolute URLs.

### llms-txt-coverage

**Tier:** hard (soft for order and descriptions). **Checks:** `llms.txt` lists every page once, as an absolute twin URL that exists in the build. Warns when `top_pages` are not first or an entry has no description.

**Fix:** the plugin writes `llms.txt` from the built pages. A missing or duplicate entry means that a person or a step changed the file after the build. For a missing description, add `description:` to the page's front matter. Use the words a reader would search for.

### llms-txt-size

**Tier:** hard over 14,000 characters. Soft from 11,900. **Checks:** `llms.txt` stays under the budget, so agent tools never cut it.

**Fix:** shorten page descriptions to one line, and drop pages that do not need to be in the index. Keep `top_pages` short. Do not move pages into `llms-full.txt` to save space. Agents rarely read it.

### llms-txt-truncation

**Tier:** hard. **Checks:** fetched over HTTP and cut at 14,321 characters (the smallest cutoff an agent tool was seen to use), `llms.txt` still contains its last entry.

**Fix:** the same as `llms-txt-size`. If the size check passes and this one fails, the served file differs from the build. Redeploy, and check that nothing else writes `llms.txt`.

### guessed-paths

**Tier:** hard for `/llms.txt`, `/sitemap.xml`, `/robots.txt`, each top page, and its twin. Soft for common guesses such as `/quickstart/` and `/errors/`.

**Fix:** for a core path, restore the file or page. `sitemap.xml` comes from the classic preset. `robots.txt` lives in `static/`. For a soft path, add the page if the sample covers the topic, or add a redirect page if the topic lives under another name. If the topic does not exist, leave the warning.

### helpful-404

**Tier:** soft. **Checks:** a missing page returns status 404, and the body links to every top page and to `llms.txt`.

**Fix:** the 404 page comes from `src/theme/NotFound/Content/index.js`, which reads `top_pages` through the plugin. If a top page is missing from it, check the path in `top_pages` matches the page's URL, with a trailing slash. A 200 status on a missing page means the host is not serving `404.html`.

### afdocs-config

**Tier:** soft. **Checks:** `agent-docs.config.yml` points at `links.live`, keeps the profile's skip list, and lists the same pages as `top_pages`, in order.

**Fix:** edit `agent-docs.config.yml` to match the failure line. Keep `pages` in step with `top_pages` so the afdocs trend compares the same pages every run.

### afdocs-trend

**Tier:** soft, trend only. **Records:** the afdocs score, grade, category scores, counts, zero-weight and skipped checks, and the afdocs, spec, and scoring versions, in `results/afdocs-baseline.json`.

**Fix:** a warning here means the report lacked a field the kit expects. afdocs may have changed its output. Check the pinned `AFDOCS_VERSION` in the workflows before you trust the numbers. To raise the score itself, fix by the afdocs check IDs below.

### vale

**Tier:** hard (errors only). **Checks:** prose style in `docs/`, `narrative.md`, and `README.md`, with the Google style. A site can name other files with the `vale-paths` setting.

**Fix:** follow the message Vale prints. Add a product name or term to `styles/config/vocabularies/Sample/accept.txt` only when its spelling is correct.

### lychee

**Tier:** soft. **Checks:** links in Markdown sources on every pull request, and every link on the live site weekly.

**Fix:** update or remove the broken link. Exclude a domain in `lychee.toml` only when it blocks automated checkers, and write the reason next to it.

## afdocs check IDs (Docusaurus on GitHub Pages)

| afdocs check | Fix | Where |
|---|---|---|
| `llms-txt-directive-html` | The page directive is missing or not near the top. See [page-directives](#page-directives). | `plugins/docs-that-work/index.js` |
| `llms-txt-directive-md` | Twins need the `llms.txt` directive line after the front matter. See [twins](#twins). | Same |
| `llms-txt-links-resolve`, `llms-txt-links-markdown` (skipped) | `llms.txt` entries must be absolute URLs to the twins. See [llms-txt-coverage](#llms-txt-coverage). | Same |
| `markdown-link-portability` | Links in twins must be absolute. See [twin-links](#twin-links). | Same |
| `markdown-content-parity` | Check the flagged text in the live twin before changing anything. Navigation, tables, and footers often cause false alarms. | Informational |
| `content-negotiation` | None on GitHub Pages. It is on the skip list with its reason. | `agent-docs.config.yml` |
