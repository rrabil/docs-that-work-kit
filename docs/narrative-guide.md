# Write the story page

Each repo-backed sample gets a detail page on the portfolio that tells the story behind it. The kit ships `narrative.md` as a starting draft. Copy it into the portfolio and finish it there. The page is not synced back to the sample.

The facts (title, practice, tags, links) come from `sample.meta.yml` through `sample_id`. Do not repeat them in the story.

## The top of the page

Under the title, the page shows up to three rows:

| Row | What it shows |
|---|---|
| **Skills** | The skill tags, as plain labels. Use three to five. |
| **Tools** | The tool tags, as plain labels. |
| **Docs** | A "Read the documentation" link. Use it only when the story is about docs that people can open. |

- Do not show the organization. Keep it in the metadata.
- Use one name for one skill on every page. For example, do not use both "AI workflow design" and "AI-assisted workflows."
- Use the most specific label that fits. If a skill is part of a broader one, do not list both.
- Use a broad label, such as "Technical writing," only where that work is the point of the story.

## The template

After the labels, the page has four fixed sections. Keep the headings as they are, so every story page reads the same way.

| Section | What to write | Length |
|---|---|---|
| **Problem** | What was hard or missing before, in the reader's terms. Name the audience and what they could not do. | A few short paragraphs |
| **Solution** | The decisions and the work, in order. Say what you chose and why. Include one picture. Add subheadings only if the story is long. | A few paragraphs or a short list |
| **Outcome** | What changed, with numbers only where you can back them up | A short list or paragraph |
| **See the Work** | Links to the work, with link text written by hand. If the work is internal, say so and link to a public example of the same approach. | A short list |

## The picture

- Use a simple diagram or a real screenshot. Reuse the picture from the story's card, so the card and the page match.
- Give a diagram a light version, a dark version, and a tall version for phones.
- Give each picture a text description, so that the Markdown twin has the same information.
- Make sure that a screenshot matches the text. If a button gets a new name, take a new screenshot.

## The card

- A card has one link. Do not stack two links on one card.
- If the piece has a story page, the link says "Read more" with a sideways arrow (→), and it opens the story in the same tab.
- If the piece has no story page, the link says what it opens, for example "Read the documentation," with a diagonal arrow (↗). It opens the other site in a new tab.
- Add the story to the left navigation, in the group for its practice. Write its name there in title case, like the page title.

## Rules

- **Do not invent facts or numbers.** Mark anything unconfirmed with a `:::note[To confirm]` admonition and resolve it before the sample's `status` is `published`.
- **Put limits on the page where they apply.** If the sample has a known gap, say so in Solution or Outcome. Do not put it on another page.
- **Say each result one time.** Put time saved and scores in Outcome, not also in Solution.
- **Keep the author's voice.** When the author supplies the text, edit it lightly.
- **Write for two readers.** A person skims the headings. An agent reads the Markdown twin. Plain headings and full sentences serve both.
- **Keep it short.** A hiring manager reads the first section and skims the rest.
