# MkDocs

Files that add the kit to an MkDocs site. Copier does not make MkDocs samples yet, so you add the kit to a site that already exists.

| File | What it does |
|---|---|
| `docs_that_work.py` | An MkDocs hook. During `mkdocs build`, it writes the Markdown twins, the page directives, `llms.txt`, the top-page list on `404.html`, and a default `robots.txt`. It can also add the "Use with AI" menu to each page. |
| `material-theme.css` | Optional. Makes the heading links and the "Use with AI" menu match the Material theme. See [Match the Material theme](#match-the-material-theme). |

The kit's CI builds a small MkDocs site with this hook on every pull request. The site is in `checks/test/fixtures/mkdocs-site/`.

## Requirements

- MkDocs 1.4 or later. The Material theme is optional.
- `mkdocs.yml` sets `site_url`.
- `use_directory_urls` is not set to `false`.
- `sample.meta.yml` is in the same folder as `mkdocs.yml`.

## Add the kit to an MkDocs site

1. Copy `docs_that_work.py` to `hooks/docs_that_work.py` in the site's repo.
2. Add the hook to `mkdocs.yml`:

    ```yaml
    hooks:
      - hooks/docs_that_work.py
    ```

3. Add a `sample.meta.yml` next to `mkdocs.yml`. Use `template/sample.meta.yml.jinja` as the model. Set `generator: mkdocs`.
4. Add a `description` to the front matter of each page. `llms.txt` uses it as the page's entry:

    ```markdown
    ---
    description: "What the page covers, in the words a reader uses."
    ---
    ```

5. Copy these files from `template/` and change the values for the site: `agent-docs.config.yml`, `AGENTS.md`, `lychee.toml`, `.vale.ini`, and `styles/config/vocabularies/Sample/accept.txt`.
6. Replace the site's deploy workflow with `template/.github/workflows/ci.yml.jinja`. Fill in `kit_repo` and `kit_ref`. The kit's workflow reads `generator` from `sample.meta.yml` and runs `mkdocs build`. It installs the packages in `requirements.txt`.
7. Build and check on your computer:

    ```bash
    mkdocs build --strict --site-dir build
    node <kit>/checks/run.mjs --sample .
    ```

## Add the Use with AI menu

The menu is optional. It puts a "Use with AI" button next to each page title. For what the menu does, see [`menu/README.md`](../../menu/README.md).

1. Copy `menu/use-with-ai.js` and `menu/use-with-ai.css` from the kit to the site's `hooks/` folder, next to `docs_that_work.py`.
2. Add this to `mkdocs.yml`:

    ```yaml
    extra:
      use_with_ai: true
    ```

    To show fewer options, give a list of option IDs. This example shows the first three options:

    ```yaml
    extra:
      use_with_ai: [copy-markdown, view-markdown, view-llms-txt]
    ```

3. Build the site. The hook copies the two menu files to `assets/use-with-ai/` in the build, and adds the menu to each page.

If the menu files are not next to the hook, the build stops with an error that names the missing files.

## Match the Material theme

This step is optional. `material-theme.css` makes the kit's additions look like part of the Material theme:

- Headings show Material's link icon on hover, not the pilcrow (¶).
- The "Use with AI" button uses the theme's colors, corners, and text size.
- The button and the edit (pencil) icon line up with the middle of a one-line page title.

1. Copy `material-theme.css` to `docs/stylesheets/` in the site's repo.
2. Add it to `mkdocs.yml`:

    ```yaml
    extra_css:
      - stylesheets/material-theme.css
    ```

3. Build the site. Look at a page with a one-line title and a page with a two-line title. Look at both in light mode and in dark mode.

Do not edit the kit's hook or menu files to change the look. Put overrides in a style sheet, so that you can copy new versions of the kit's files without losing them.

For more checks before you publish, see [`docs/polish-checklist.md`](../../docs/polish-checklist.md).

## Update the hook

The sample keeps a copy of the hook. When the kit's hook changes, copy it again. When the kit's menu changes, copy `use-with-ai.js` and `use-with-ai.css` again. The kit's checks find a stale or broken copy, because they read the build output, not the hook.

## Known limits

- The hook makes a twin only for pages that MkDocs builds from Markdown files in `docs/`.
- The `toc` extension's `permalink` symbol moves from the heading text into CSS. People still see it. Tools that compare a page's HTML with its twin no longer count it as a difference.
