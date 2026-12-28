# Brain Evals

These check that the Brain works. Each golden brief in `golden/` is a realistic request for one discipline, with checkable expectations grounded in the Brain's actual content. The `/bravenger:eval` skill (backed by the `eval` workflow) generates output for each brief with the real discipline subagent, then scores it with a panel of three independent judges against `rubric.md`.

Run it:

```
/bravenger:eval            # all five disciplines
/bravenger:eval marketing  # one discipline
```

Why this exists: linters check that the Brain is *well-formed*; drift checks catch violations in *content you already have*. Evals answer the question that matters once the Brain is yours: does a customized Brain make agent output measurably better than a bare prompt? Run `/bravenger:eval` after replacing the NovaCRM example with your own company data, and again after any major messaging change.

Scores are relative to *your* Brain: a failing eval either means the agent misbehaved or your golden expectations no longer match your Brain. Keep `golden/` briefs updated when the Brain changes — stale expectations produce false failures.

## Files

- `rubric.md` — the six scored dimensions and the pass bar
- `golden/<discipline>.md` — one brief + expectations per discipline. Add more by copying the format; the eval workflow picks up every file in `golden/` automatically.
- `compare/` — the same briefs written with no Brain, with the Brain pasted in, and with Bravenger, scored blind. Its README has the published results.
- `corrections/` — one file for each correction a person has made: the request that went wrong, and yes or no checks. Saved by `/bravenger:propose-update`, and never replaced.
- `held-back/` — a second question for each correction. The agent that suggests edits is not given these. Do not paste them into a prompt.
- `improvements/` — every edit the loop has suggested, its scores before and after, and what a person decided.
