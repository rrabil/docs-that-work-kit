# Quarto

Files that add the kit's "Use with AI" menu to a Quarto website. For what the menu does, see [`menu/README.md`](../../menu/README.md).

The kit does not make Quarto samples, and the kit's agent-readiness checks do not run on Quarto sites yet. Quarto makes its own Markdown version of each page and its own `llms.txt`. The menu links to those files.

| File | What it does |
|---|---|
| `_extensions/use-with-ai/_extension.yml` | Tells Quarto that the folder is an extension with one filter. |
| `_extensions/use-with-ai/use-with-ai.lua` | The filter. It adds the menu files and a menu to each HTML page. |
| `_extensions/use-with-ai/use-with-ai.js`, `use-with-ai.css` | Copies of the kit's menu. Do not change them here. Change `menu/`, then copy. |

The kit's CI renders a small Quarto site with this extension on every pull request. The site is in `checks/test/fixtures/quarto-site/`.

## Requirements

- Quarto 1.9 or later. Quarto 1.9 added the `llms-txt` option. To see your version, run `quarto --version`.
- The project type is `website`.

## Add the menu to a Quarto site

1. Copy the `_extensions/use-with-ai/` folder to the site's `_extensions/` folder.
2. Add this to `_quarto.yml`:

    ```yaml
    website:
      llms-txt: true

    filters:
      - use-with-ai
    use-with-ai: true
    ```

    `llms-txt: true` tells Quarto to write `<page>.llms.md` next to each page, and `llms.txt` at the site root. The menu links to these files. Keep the other `website` settings.

3. To show fewer options, give a list of option IDs. This example shows the first three options:

    ```yaml
    use-with-ai: [copy-markdown, view-markdown, view-llms-txt]
    ```

    A page can also set `use-with-ai` in its front matter. The page's value replaces the site's value.

4. Run `quarto render`. Open the site and look for the "Use with AI" button.

## Where the menu goes

The menu goes in the page's title block, at the right. If the title block is hidden, the menu goes at the top of the page content.

To put the menu in a different location, add an empty mount point to the page:

```html
<div data-use-with-ai></div>
```

The filter's own menu then removes itself. In a `.qmd` file, put the mount point in a raw HTML block (```` ```{=html} ````) or a Markdown `div`.

## Update the extension

The site keeps a copy of the extension. When the kit's menu or filter changes, copy the `_extensions/use-with-ai/` folder again.

## Agent pointers and the "page not found" page

Two more files help AI agents and visitors who land on a wrong address. They are not part of the menu, and they are not copied with it.

| File | What it does |
|---|---|
| `agent-pointers.py` | Adds the agent pointers to each rendered page, and a directive line to each Markdown copy. See below. |
| `templates/404.qmd` | The "page not found" page. Quarto writes it as `404.html`, which GitHub Pages serves for unknown addresses. |

To use them in a Quarto site:

1. Copy `agent-pointers.py` to the site's root, and copy `templates/404.qmd` there too.
2. Add the script to `_quarto.yml`, with the site's root address. Add it under the `project:` section, and keep the other settings:

    ```yaml
    project:
      post-render:
        - python3 agent-pointers.py https://example.com/my-site/
    ```

    The script runs after each render. It adds, to each page, a head link and a hidden note that name the page's Markdown copy and `llms.txt`. It also adds one line to each Markdown copy that links to `llms.txt`.

3. If the Markdown copies have other names, pass the pattern with `--twin`. The default is `{stem}.llms.md`, which Quarto uses with `llms-txt: true`.
4. In `404.qmd`, replace the list with the site's main pages. Keep the links root-relative (starting with `/`), so they work from any address.

The kit's Quarto test (`checks/test/fixtures/quarto-site/`) runs the script and checks the result.
