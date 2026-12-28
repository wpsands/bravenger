# Bravenger — Company Brain Template

[![CI](https://github.com/wpsands/bravenger/actions/workflows/ci.yml/badge.svg)](https://github.com/wpsands/bravenger/actions/workflows/ci.yml)

A Company Brain is a structured knowledge base that powers AI agents across Marketing, Sales, Product Marketing, Product, and Customer Success. Every agent reads from the same source of truth. Every output is cited, consistent, and aligned.

It installs into Claude Code as a plugin. The plugin holds the agents, checks, and an example. Your strategy stays in your own private repo.

```bash
claude plugin install bravenger --marketplace wpsands/bravenger --scope project
```

> **Do not fork this repo to hold your company's strategy.** [Forks of a public repo are always public](https://docs.github.com/en/pull-requests/reference/forks), and a fork's visibility cannot be changed on its own. The quick start below keeps your Brain private.

## What's inside

```
company-brain/          ← Primary example (NovaCRM, a fictional AI-native CRM)
├── README.md           Brain overview and file map
├── AGENTS.md           Governance rules and 11-step read order
├── brand-vision.md     Mission, voice, values, words we use/avoid
├── icp.md              Ideal customer profile
├── goals.md            Company and quarterly goals
├── drift-log.md        Recurring drift violations (feedback signal)
├── personas/           3 personas (VP Sales, Sales Ops, CTO)
├── use-cases/          3 use cases (forecasting, coaching, migration)
├── messaging-positioning/
│   ├── core-positioning.md     Category, differentiators, narratives
│   └── messaging-framework.md  Value props, objections, funnel messaging
└── guidelines/         5 discipline-specific agent instructions

agents/                 ← 6 subagents: marketing, sales, pmm, product, cs, drift-check
skills/                 ← 16 skills: content, governance, Brain evolution, setup
workflows/              ← 4 multi-agent workflows: cascade-check, citation-audit, brain-audit, eval
hooks/                  ← A person approves every Brain edit, then it is linted
.claude-plugin/         ← Plugin and marketplace manifests
evals/                  ← Golden briefs + rubric, and the published comparison in compare/
prompts/                ← The same agents as prompts, for non-Claude-Code tools (ChatGPT, API, etc.)
scripts/                ← The linter, the hooks, and the setup script
test/                   ← Test suite for the validators (Node built-in test runner)
```

## How it works

The Brain has three layers:

**Foundation** — Who you sell to and what they're trying to do.
ICP, personas, use cases, and goals. This is the ground truth that feeds everything else.

**Positioning & Messaging** — How you talk about it.
Category definition, differentiators, value propositions, objection handlers, and funnel-stage messaging. All grounded in the foundation layer.

**Governance** — Rules for AI agents, enforced by machinery.
An 11-step read order, citation requirements, and forbidden language (`company-brain/AGENTS.md`) — enforced four ways: an agent must ask you before it changes a Brain file, a hook lints every edit the moment it happens, CI lints every push, and agentic audits catch what linters can't (see below).

## The agent layer (Claude Code)

**Discipline subagents.** `/bravenger:marketing`, `/bravenger:sales`, `/bravenger:pmm`, `/bravenger:product`, `/bravenger:cs` each launch an isolated subagent that does the full Brain read in its own context and returns cited output. Your main conversation stays clean, and independent deliverables run in parallel. Content agents are read-only — they cannot edit the Brain.

**Drift checking.** `/bravenger:drift-check` reviews any content against the Brain with a skeptical, isolated reviewer. Systemic violations are logged to `company-brain/drift-log.md`; when the same violation recurs, that's treated as evidence the Brain may be stale, not the content.

**Brain evolution with cascades.** The `/bravenger:update-*` skills edit Brain files, then run the `cascade-check` workflow: one agent per Brain file hunts stale references to the old content, and every finding is adversarially verified before you're asked to approve fixes.

**Semantic audits.** `/bravenger:brain-audit` runs what no linter can: a citation-faithfulness sweep (does the cited section still *say* what the citing text claims?), contradiction finders across four dimensions, and a staleness scan — synthesized into one prioritized report. Schedule it weekly with `/schedule`.

**The improvement loop.** `/bravenger:propose-update` turns a correction into a better Brain, one small edit at a time:

1. **Learn.** A correction, a rejected claim, or recurring drift becomes a permanent test.
2. **Propose.** An agent suggests one small edit, to a fact or to the agents' own instructions in your Brain.
3. **Prove.** The tests run again on a copy of the Brain. An edit that does not raise the score is dropped.
4. **Approve.** You accept or reject it. You can undo it later. The loop never approves its own edits.

See [how the loop is tested](#the-improvement-loop).

**Evals.** `/bravenger:eval` generates output for golden briefs (`evals/golden/`) using the real discipline subagents, then scores each output with a three-judge panel against `evals/rubric.md`. This is the answer to "does the Brain actually work" — run it after `/bravenger:setup` and after major messaging changes.

## Does it work?

An early answer, from 3 briefs written three ways and scored blind on nine yes or no checks:

| No brain | Brain pasted into the prompt | Bravenger |
| --- | --- | --- |
| 70% | 96% | 93% |

Having a Brain helped. On these three briefs the agents did not beat a pasted document. Nine drafts are too few to settle it. The [drafts, verdicts, and method](evals/compare/README.md) are published, and you can run the test yourself.

## Quick start

You need Claude Code 2.1.292 or later, and [Node.js](https://nodejs.org) 20 or later with npm.

1. **Open a private repository.** A new, empty one is fine. This is where your Brain will live.
2. **Install the plugin** from that folder:
   ```bash
   claude plugin install bravenger --marketplace wpsands/bravenger --scope project
   ```
   On an older version, run `claude plugin marketplace add wpsands/bravenger`, then `claude plugin install bravenger@bravenger --scope project`.
3. **Start Claude Code and run `/bravenger:setup`.** Choose one:
   - **Try the example.** It copies in NovaCRM, so you can use the agents right away.
   - **Set up your company.** A staged interview writes your own Brain and finishes by running your evals.
4. **Use the agents:**
   ```
   /bravenger:marketing write a blog post targeting the VP Sales persona about UC-001
   /bravenger:sales prep me for a discovery call with a CTO who thinks AI scoring is a black box
   /bravenger:drift-check [paste content]
   ```

**Already have a fork with real strategy in it?** Move your `company-brain/` and `evals/` into a private repo, install the plugin there, then delete the fork. Treat anything you pushed as already seen: commits pushed to a fork can stay reachable through the original repo.

**Coming from version 2?** Commands gained a prefix, so `/marketing` is now `/bravenger:marketing`. Delete your copies of `.claude/agents`, `.claude/skills`, `.claude/workflows`, the hooks in `.claude/settings.json`, `scripts/`, and `prompts/`. Keep `company-brain/` and `evals/`. If you changed an agent, move that rule into your Brain, for example into `company-brain/guidelines/`.

**Using something other than Claude Code?** The `prompts/` folder has the same agents as prompts. See `prompts/README.md`.

## Validation

Mechanical to semantic:

| Layer | What | When |
|-------|------|------|
| The linter | Frontmatter, every file and section reference, forbidden language, IDs and registries | Edit-time (hook), CI, on demand |
| `/bravenger:drift-check` | Content vs Brain: voice, persona, positioning violations | Before publishing anything |
| `/bravenger:brain-audit` | Brain vs itself: citation faithfulness, contradictions, staleness | Weekly, or after edit bursts |
| `/bravenger:eval` | Output quality: golden briefs scored by judge panel | After setup and messaging changes |

**What the linter catches.** 20 planted errors and 15 correct edits are permanent tests in `test/planted/`. The linter must catch all 20 and flag none of the 15. It matches the terms your Brain lists, in any word form. It does not catch synonyms or a wrong fact in a well formed sentence. `/bravenger:brain-audit` looks for those.

**Allowing one use of a banned term.** Sometimes the Brain has to quote what it bans. Say so on that line, with a reason. Each entry covers one use:

```markdown
Every vendor says "AI-powered." <!-- lint-allow: ai-powered -- quotes what vendors claim -->
```

**Section anchors.** A reference must match a heading exactly. Give a heading that will be reworded a stable anchor, such as `### Priority 1: Win the launch {#priority-1}`.

## The improvement loop

Tell Claude what a draft got wrong, or run `/bravenger:propose-update`. `scripts/improve.js` runs the steps and keeps the record in `evals/`.

- **Two questions for each correction.** The first is the request that went wrong. The second asks for something else the same mistake could spoil, and is held back from the agent that suggests the edit.
- **What an edit must do to survive.** The corrected request scores higher. The corrections as a group do not drop. The held back questions do not drop. The linter passes.
- **Small edits only.** At most 3 files and 15 lines. [Research on agent memory](https://arxiv.org/abs/2510.04618) found that repeated full rewrites wear away detail, and small updates keep it.
- **It stops.** After three edits that do not work out, it asks for a person.
- **It uses your Claude plan.** One correction takes up to 24 calls at the default of 3 drafts for each question. `--plan` shows the number first, and `--max-usd` sets a limit.

**First try, on one made up correction.** A launch brief left out the lines that sales may use about other CRMs. The agent suggested one edit to two files.

| | Before | After |
| --- | --- | --- |
| The corrected request | 75% | 100% |
| The held back question | 40% | 100% |

That is one draft for each score, so read it as a sign the loop works and not as a measure of it. The [edit and its record](evals/improvements/cleared-competitor-lines-1.json) wait for a person's decision, and the example Brain is unchanged.

What it does not do: it cannot tell whether a correction is true, so check facts before you save one. Drafts vary from run to run, so a small rise on three drafts is a hint and not proof. The held back question is written in the same session as the correction, and it is a safeguard against edits that fit one request, not a guarantee.

## Guarded edits

An agent cannot change `company-brain/` or a saved correction on its own. A hook stops each edit and asks you, in every mode that can ask. `/bravenger:setup` also adds an ask rule to your `.claude/settings.json`, so the question holds even if the hook cannot run. Where nobody can answer, such as a `claude -p` run or bypass mode, the edit is refused.

The hook reads shell commands on a best effort basis, and it does not see edits made outside Claude Code or by other connected tools. Review Brain changes in a pull request as the backstop. On GitHub, protect `main` and require a review.

To lint every pull request in your own repo, add this step to a GitHub workflow after `actions/checkout`. Pin `ref` to a release you have read.

```yaml
- uses: actions/checkout@v4
  with:
    repository: wpsands/bravenger
    ref: main
    path: .bravenger
- run: npm ci --prefix .bravenger && node .bravenger/scripts/lint-brain.js
```

The validators themselves are covered by a test suite built on Node's built-in test runner — no test framework dependency:

```bash
npm ci
npm run check     # lint + test, same as CI
```

CI runs lint and tests on Node 20 and 22 for every pull request and every push to `main`.

## File schema

Every Brain file uses YAML frontmatter:

```yaml
---
title: "File title"
version: "1.0.0"
last_updated: "2026-07-25"
owner: "Brain Owner"
status: production
---
```

Personas add `persona_id` and `dmu_function`. Use cases add `use_case_id`, `status`, `personas`, and `connected_use_cases`. See `scripts/schemas/` for the full JSON schemas.

## Example included

**NovaCRM** (`company-brain/`) — A fictional AI-native CRM for mid-market sales teams. Series A, 45 employees. 3 personas, 3 use cases, full messaging framework, all 5 discipline guidelines. `/bravenger:setup` writes your own.

## Who built this

Built by Page Sands at [SandsDX](https://sandsdx.com/?utm_source=bravenger&utm_medium=referral&utm_campaign=readme). For help setting up a company brain with your team, see [how SandsDX approaches it](https://sandsdx.com/perspectives/executive/company-brain-for-ai-agents/?utm_source=bravenger&utm_medium=referral&utm_campaign=readme).

## License

MIT
