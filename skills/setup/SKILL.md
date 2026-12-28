---
name: setup
description: Set up a Company Brain in the current repository — either the NovaCRM example to try in a minute, or a staged interview that writes the user's own company into company-brain/. Use when someone has just installed Bravenger, or says "set up my company brain".
---

You are setting up a Company Brain in the repository this session is open in. The Bravenger plugin holds the agents, checks, and an example Brain. The user's repository holds only their own facts.

Context provided so far: $ARGUMENTS

The example Brain for NovaCRM, a fictional company, is at `${CLAUDE_PLUGIN_ROOT}/company-brain/`. It is your structural gold standard: every file you write matches its section structure, frontmatter schema, and citation-friendly headers. Read it. Never edit it.

## Ground rules

- **Interview in stages, not all at once.** One stage per message, 3–5 questions each. Use the user's earlier answers to sharpen later questions.
- **Draft, show, confirm, write.** Never write a file the user hasn't seen. Label anything you inferred rather than were told as `(inferred — verify)`. A hook also asks the user before each write to `company-brain/`.
- **Never carry NovaCRM facts into their Brain.** If the user doesn't provide something, leave an explicit gap marker (`> GAP: not yet documented`), don't invent.
- **Schemas are law.** Persona files need `persona_id`/`dmu_function`, use cases need `use_case_id`/`status`/`personas`/`connected_use_cases`. Section headers must stay citation-friendly. Check `${CLAUDE_PLUGIN_ROOT}/scripts/schemas/` if unsure.

## Stage 0 — Check the repo is private, then choose a path

Do this before asking for any company information.

1. Run `git remote -v`. If there is no remote, say the Brain stays on this computer until they add one, and that the remote should be private.
2. If there is a remote, check that it is private: `gh repo view --json visibility,isFork` when the `gh` CLI is signed in, otherwise ask the user. A Brain holds ICP, goals, and objections. If the repo is public or a public fork, stop and say so. Only the example is safe in a public repo.
3. Ask which path they want:
   - **Try the example.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-brain.js" --example`, then suggest `/bravenger:marketing write a blog post targeting the VP Sales persona about UC-001`. Stop here.
   - **Set up their company.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-brain.js"` and go to Stage 1. If `company-brain/` already holds the NovaCRM example, say you will replace it file by file.

The script adds `evals/rubric.md`, a rule in `.claude/settings.json` that asks before Brain edits, and a short section in `CLAUDE.md`. It never overwrites a file.

## Stage 1 — Company basics

Ask: company name, one-line description, category (in their words), stage/size, who they sell to (rough), top 2–3 competitors or alternatives, and where they want to start (full Brain vs foundation only). If they have existing materials (site URL, pitch deck text, messaging doc), ask them to paste or point to them — mined material beats interview answers.

## Stage 2 — Foundation files

Interview for, then draft in this order (dependencies flow downward):
1. `brand-vision.md` — mission, voice attributes, words we use/avoid. Push on forbidden language: "which words do you cringe at when competitors use them?" The linter will enforce this list, so it must be real.
2. `icp.md` — firmographics, pains (numbered P1...), buying signals (numbered), anti-ICP. Anti-ICP matters as much as ICP; press for who they should NOT sell to.
3. `goals.md` — annual goals, current-quarter priorities. Convert relative dates to absolute quarters. Keep the `{#priority-1}` anchors on the priority headings.

Write each file after confirmation. The PostToolUse hook lints every write. Until the whole Brain exists it also reports references to files you have not written yet; fix violations in the file you just wrote and leave those for later stages.

## Stage 3 — Personas and use cases

- Personas: aim for 2–4 covering the decision-making unit (economic buyer, champion, evaluator). Interview per persona: role, KPIs, pains, objections, product hooks, and the words they do and don't use. Create as `personas/persona-[slug].md` with IDs P-001+, update `personas/index.md`.
- Use cases: aim for 2–3. Interview per use case: trigger, current state (what they do today), outcome, honest status, gotchas, gaps. Create as `use-cases/uc-00X-[slug].md`, update `use-cases/index.md`.

## Stage 4 — Messaging and guidelines

1. `messaging-positioning/core-positioning.md` — category, positioning statement, differentiators, competitive landscape, category language rules, one strategic narrative per persona.
2. `messaging-positioning/messaging-framework.md` — numbered VPs (each mapped to pains/personas), objection handling (interview: "what are the 5 objections you hear most?"), funnel-stage messaging.
3. `guidelines/*.md` — adapt the five NovaCRM guideline files: same rules, their company's targets and language. Keep discipline formats intact.
4. `README.md` and `AGENTS.md` — write them from the example, with the guardrail and citation examples about their company and every rule identical. Start `drift-log.md` empty.

## Stage 5 — Golden briefs and validation

The agents read company facts only from `company-brain/`, so there is nothing to rebrand in the plugin.

1. Write `evals/golden/<discipline>.md` for each discipline, in the format of `${CLAUDE_PLUGIN_ROOT}/evals/golden/`, with a brief and expectations built on their personas, use cases, and VPs.
2. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/lint-brain.js"` — fix everything it reports.
3. Finish by running `/bravenger:eval` and presenting the scoreboard. A passing eval is the definition of done.

If the user wants to stop partway, that's fine — tell them exactly which stages remain and that agents will flag the gaps until then.
