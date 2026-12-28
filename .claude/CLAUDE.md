This repository is the source of Bravenger, a Claude Code plugin. It also holds the example Brain for NovaCRM, a fictional company, in `company-brain/`.

To work on it with the plugin loaded, start Claude Code with `claude --plugin-dir .`.

## Layout

- `agents/`, `skills/`, `workflows/`, `hooks/`, `.claude-plugin/`: the plugin. They must hold no NovaCRM facts, because every company uses the same copy. Company facts belong in `company-brain/`.
- `scripts/`: the linter, the hooks, and `init-brain.js`, which prepares a user's repo
- `prompts/`: generated from `agents/`. Never edit by hand. Run `npm run sync:prompts`.
- `evals/`: golden briefs and the rubric, the published comparison, and the corrections the improvement loop tests against
- `test/planted/`: planted errors the linter must catch, and correct edits it must not flag

## Rules

1. This repo is public. Only the made up NovaCRM goes in. No real company, client, or call content.
2. Run `npm run check` before every commit. If the linter gains a rule, add a planted error for it.
3. Change `company-brain/` only through a `/bravenger:update-*` skill or `/bravenger:propose-update`. A person approves each change. Do not look for a way around the approval.
4. Every factual claim about a company cites `[Source: filename#section]`. See `company-brain/AGENTS.md`.
