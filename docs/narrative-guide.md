# Write the story page

Each repo-backed sample gets a detail page on the portfolio that tells the story behind it. The kit ships `narrative.md` as a starting draft. Copy it into the portfolio and finish it there. The page is not synced back to the sample.

The facts (title, practice, type, years, role, audience, tags, links) come from `sample.meta.yml` through `sample_id`. Do not repeat them in the story. The page shows them as chips and a practice pill.

## The template

The page has metadata chips, then five fixed sections. Keep the headings as they are, so every detail page reads the same way.

| Section | What to write | Length |
|---|---|---|
| **At a glance** | What the sample is, who it is for, and the one result to remember | Two or three sentences |
| **The problem** | What was hard or missing before, in the reader's terms. Name the audience and what they could not do. | One short paragraph |
| **What I did** | The decisions and the work, in order. Say what you chose and why. | A few paragraphs or a short list |
| **Outcome** | What changed, with numbers only where you can back them up | One short paragraph |
| **See the work** | Links to the live sample and its repo, with link text written by hand | A short list |

## Rules

- **Do not invent facts or numbers.** Mark anything unconfirmed with a `:::note[To confirm]` admonition and resolve it before the sample's `status` is `published`.
- **Put limits on the page where they apply.** If the sample has a known gap, say so in "What I did" or "Outcome." Do not put it on another page.
- **Write for two readers.** A person skims the headings. An agent reads the Markdown twin. Plain headings and full sentences serve both.
- **Keep it short.** A hiring manager reads the first section and skims the rest.
