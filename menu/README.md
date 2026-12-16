# Use with AI menu

The "Use with AI" menu is a button at the top of each page. It gives readers fast ways to use the page with an AI tool.

Mintlify sites have this menu already. This folder gives the same menu to samples that use MkDocs, Docusaurus, or Quarto.

## What the menu shows

The button text is **Use with AI**. When a reader clicks it, a list of options opens. The default list has five options, in this order:

| Option ID | Title | What it does |
|---|---|---|
| `copy-markdown` | Copy as Markdown | Copies the page's Markdown version to the clipboard. |
| `view-markdown` | View as Markdown | Opens the page's Markdown version in a new tab. |
| `view-llms-txt` | View llms.txt | Opens the site's `llms.txt` in a new tab. |
| `open-chatgpt` | Open in ChatGPT | Opens ChatGPT in a new tab, with a prompt that names the page's Markdown version. |
| `open-claude` | Open in Claude | Opens Claude in a new tab, with a prompt that names the page's Markdown version. |

A line separates the ChatGPT and Claude options from the other options. An arrow icon shows each option that opens a new tab.

If a sample shows only one option, the menu shows that option as a plain button.

## Files

| File | What it does |
|---|---|
| `use-with-ai.js` | Builds the button and the list, and handles clicks and keys. It has no dependencies. |
| `use-with-ai.css` | The menu's look, in light mode and dark mode. |

These two files are the only source of the menu. Each adapter keeps a copy (see [Adapters](#adapters)). The kit's tests fail when a copy is different from the source.

## Turn on the menu in a sample

Each site tool has an adapter. The adapter puts the menu on each page. Use the setting for the sample's site tool.

To show all five options, set the value to `true`. To show fewer options, give a list of option IDs. The menu shows the options in the order of the list.

### MkDocs

In `mkdocs.yml`:

```yaml
extra:
  use_with_ai: true
```

Example with the first three options only:

```yaml
extra:
  use_with_ai: [copy-markdown, view-markdown, view-llms-txt]
```

See [`generators/mkdocs/README.md`](../generators/mkdocs/README.md) for the files to copy.

### Docusaurus

In `docusaurus.config.js`, give the option to the kit's plugin:

```js
plugins: [['./plugins/docs-that-work/index.js', {useWithAI: true}]],
```

Example with the first three options only:

```js
plugins: [['./plugins/docs-that-work/index.js', {useWithAI: ['copy-markdown', 'view-markdown', 'view-llms-txt']}]],
```

New samples from Copier have this setting and the page-title code already.

### Quarto

In `_quarto.yml`:

```yaml
filters:
  - use-with-ai
use-with-ai: true
```

See [`generators/quarto/README.md`](../generators/quarto/README.md) for the files to copy.

### Mintlify

Do nothing. Mintlify has its own menu.

## Adapters

An adapter is a small part that connects the menu to one site tool. The menu is the same on all sites. Only the adapter changes.

Think of the menu as a lamp, and an adapter as the plug for one type of wall socket. You make one lamp. You change only the plug for each country.

| Site tool | Adapter | Copy of the menu files |
|---|---|---|
| MkDocs | The kit's hook, `generators/mkdocs/docs_that_work.py` | Next to the sample's copy of the hook, in `hooks/` |
| Docusaurus | The React component `template/plugins/docs-that-work/theme/UseWithAI/index.js` | In the same folder |
| Quarto | The extension `generators/quarto/_extensions/use-with-ai/` | In the same folder |

Each adapter tells the menu three things:

- The options to show.
- The URL of the page's Markdown version.
- The URL of the site's `llms.txt`.

## Change the menu

1. Change `menu/use-with-ai.js` or `menu/use-with-ai.css`.
2. Copy the changed file to each folder in the "Copy of the menu files" column.
3. Run `npm test`. The tests compare each copy with the source.
4. Open `menu/demo.html` in a browser to see the change. Serve the folder from a local web server, so that "Copy as Markdown" can read the demo file.
5. In each sample that uses the menu, copy the files again.

To add an option, add it to `OPTIONS` and `DEFAULT_OPTIONS` in `use-with-ai.js`. Then add its ID to each adapter's list of known IDs. The tests check that all lists agree.

## Place the menu in a page

Each adapter puts the menu next to the page title. To put the menu in a different location, add an empty mount point to the page:

```html
<div data-use-with-ai></div>
```

The script fills each mount point when the page loads. A mount point can also set its own values:

| Attribute | Value |
|---|---|
| `data-options` | Option IDs, separated by commas |
| `data-markdown-url` | The URL of the page's Markdown version |
| `data-llms-url` | The URL of the site's `llms.txt` |

## Match the site's colors

The menu has its own light and dark colors. To use the site's colors, set these CSS variables on `:root`:

`--uwa-text`, `--uwa-muted`, `--uwa-bg`, `--uwa-border`, `--uwa-hover`, `--uwa-focus`, `--uwa-success`, `--uwa-shadow`, `--uwa-font`

The menu finds dark mode in Material for MkDocs, Docusaurus, and Quarto.

For MkDocs sites with the Material theme, the kit has a ready style sheet that sets these variables and matches the theme's text size and corners. See [Match the Material theme](../generators/mkdocs/README.md#match-the-material-theme).

## Accessibility

- The button and each option work with a keyboard. Use the arrow keys to move, Enter to select, and Esc to close.
- Screen readers announce the list as a menu, and announce each new-tab option as "opens in a new tab".
- The menu does not print.

## Known limits

- "Copy as Markdown" reads the Markdown file from the same site. It does not work in a page that you open from a local file (`file://`).
- The Markdown version exists only after a full build. With `mkdocs serve` or `npm start`, the view and copy options can show "not found".
