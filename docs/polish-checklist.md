# Polish checklist

Use this list before you publish a sample, or before you share it as a writing sample. The kit's checks cover what agents read. This list covers what people see. No check enforces it.

Each item came from a problem found on a real sample. Look at every item in light mode and in dark mode, and on a desktop and a phone.

## Browser tab icon

- **Set a favicon.** Without one, the tab shows the generator's default icon or nothing. In MkDocs Material, set `theme.favicon`. In Docusaurus, set `favicon`. In Quarto, set `website.favicon`.
- **Use a bold, simple shape.** A browser tab shows the icon at 16 pixels. One letter in white on a square of the site's main color reads well. Thin lines blur at that size.
- **Use an SVG file.** One SVG stays sharp at every size.

## Heading links

- **Show a symbol that readers know.** On hover, a heading shows a link to itself. A chain-link icon is clearer than the pilcrow (¶). For MkDocs Material, use [`generators/mkdocs/material-theme.css`](../generators/mkdocs/material-theme.css).
- **Look at the symbol in the browser.** A bug can show the wrong text, for example "B6" in place of ¶. A text search of the HTML does not find this, because the symbol comes from CSS.

## Use with AI menu

- **Match the site's text size.** The menu's text is 14 pixels. Next to 16-pixel page text, it looks small.
- **Match the site's colors and corners.** Set the menu's CSS variables to the theme's variables. See [Match the site's colors](../menu/README.md#match-the-sites-colors).
- **Check the vertical alignment.** Put the button next to a one-line page title. The button must line up with the middle of the letters, not with the bottom of the line. A two-line title hides an offset of a few pixels, so check a one-line title.
- **Put overrides in the site's style sheet.** Do not edit the kit's menu files. Then you can copy new versions of the kit's files without losing the changes.

## Tables

- **Let long cells wrap.** A rule such as `white-space: nowrap` on a column keeps short labels on one line. It also stops a long description from wrapping, and the table becomes too wide. Apply such rules only to columns that hold short values.
- **Check wide tables on a phone.**

## Images in light mode and dark mode

- **Give a large image two versions.** Make one with a light background for light mode and one with a dark background for dark mode. In MkDocs Material, add `#only-light` or `#only-dark` to the end of each image's address. In Docusaurus, use the `ThemedImage` component. In Quarto, use the `.light-content` and `.dark-content` classes.
- **In dark mode, match the image background to the page.** A large light image on a dark page draws the eye like a lamp in a dark room. Readers chose dark mode to reduce glare. Make the text in the image light so that it has enough contrast.
- **Write the same alt text for both versions.**

## Callout boxes

- **Use one callout type for one purpose.** If two pages show the same kind of note, use the same type, for example `note`. Different types have different colors. A strong color for a plain note looks like a warning.

## Diagrams

- **Connect boxes, not groups.** In Mermaid, an arrow from one subgraph to another starts and ends at the edge of each group. If a group has empty space, the arrow points at nothing. Draw the arrow from the last box of one row to the first box of the next row.
- **Make a row read from right to left with care.** In a U-turn layout, the second row reads from right to left. Mermaid ignores a subgraph's `direction` when a box in the subgraph links to a box outside it. One method is to write the second row from left to right with two-way links (`<-->`). Then remove the unwanted arrowheads with `linkStyle <numbers> marker-end:none`. Add a comment that explains the method.
- **Check that every arrow starts and ends on a box.**

## Cards

- **Give each card one link.** Two links stacked on a card look cluttered, and readers must choose before they know the difference.
- **Let the arrow say where the link goes.** A sideways arrow (→) stays on the site. A diagonal arrow (↗) opens another site.
- **Draw all arrows in one style.** Use the same size, line width, and corners.
- **Update the picture when the product changes.** A screenshot with an old button name makes the page look out of date.

## Older documents

Some samples republish a document that you wrote years ago. Such a document can have typos.

- **Find the typos with a review.** Use the `docs-review` skill from the [skills library](https://github.com/rrabil/skills). Put mechanical fixes (spelling, grammar, punctuation) in one list. Put conflicts between facts, for example a name that is different on two pages, in a separate list of questions.
- **Get the author's approval before you change the wording.** The sample shows the author's writing, so the author decides. Apply only the approved fixes. Ask the author for the answer to each fact question. Do not guess.
- **Record the rule in `AGENTS.md`.** Write which changes agents can make to the old text without approval, for example formatting only.
- **Tell readers what changed.** On the home page, say that the web edition has typo fixes. Link to the original file, so that readers can compare.

## Review and publish

- **Show a preview before a change goes live.** Build the site, and take screenshots in light mode and dark mode. Do this for every visual change.
- **Give each branch and pull request a readable name.** Name the change, for example `homepage-graphic-light-dark-modes`. A name such as `claude/project-thread-x1y2` tells nothing in the history.
