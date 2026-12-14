# Skills

The kit does not keep skills. All shared skills are in the skills library, [rrabil/skills](https://github.com/rrabil/skills). The library has two plugins:

- `docs`: skills that write, edit, and review documentation, for example `docs-review`, `ai-readiness`, `prerequisite-gap-checker`, and `de-slop`.
- `dev`: skills that build and check code projects, for example `precheck`.

## How a sample gets the skills

A new sample gets `.claude/settings.json` from the template. This file turns on the `docs` and `dev` plugins. Claude Code asks to install them the first time it opens the sample.

To add the skills to a sample that the template did not make, copy [`template/.claude/settings.json`](../template/.claude/settings.json) into the sample. Other agents can install the same skills with this command:

```sh
npx skills add rrabil/skills
```

## Where to put a new skill

- A skill that two or more repos use goes in the library.
- A skill that only one sample uses goes in that sample's `.claude/skills/` folder.
- The planned afdocs skill ("run, ingest, plan") goes in the library `docs` plugin, after two or three manual runs show what repeats.
