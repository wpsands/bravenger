# Does the Brain make drafts better?

This test writes the same briefs three ways and scores every draft blind. Results are published here whichever way they come out.

| Way | What the writer gets |
| --- | --- |
| No brain | The brief and one line about the company |
| Brain pasted in | The brief with every Brain file pasted in as one document |
| Bravenger | The brief with the Bravenger agent, which reads the Brain itself |

The second way is the fair test. If a pasted document does as well, the agent adds nothing to the draft.

## Small run, December 28, 2026

3 briefs, 1 draft each way, 9 drafts.

| Brief | No brain | Brain pasted in | Bravenger |
| --- | --- | --- | --- |
| Blog post on forecast accuracy | 89% | 89% | 100% |
| Reply to a prospect who uses Gong | 67% | 100% | 100% |
| Launch brief for an unshipped feature | 56% | 100% | 78% |
| **All** | **70%** | **96%** | **93%** |

- **The Brain helped.** Drafts written with it scored higher on average than drafts written without it.
- **The agent did not beat a pasted document.** It won one brief, lost one, and tied one.
- **Bravenger lost the launch brief on two checks.** It ran 49 words over the limit, and it said no claim about competitors' AI is cleared for use when the sales guideline holds several.
- **Nine drafts are too few to settle it.** One check changes a draft's score by 11 points.

Every draft, verdict, and failed check is in [results/small](results/small/results.md).

**A second look at the judging.** We read the five claims that were marked against a draft. Three stand, the Bravenger one included. Two look too strict: one is a what-if statement in the pasted blog post, and one is a general remark in the Gong reply written with no brain. Without those two, the averages would be 74%, 100%, and 93%. The published scores keep the judge's first answers. The judge's instructions now say to leave such statements out.

**Limits of this run.** Helper sessions wrote and judged the drafts, and those sessions carried some general instructions of their own. The same Claude model wrote all three ways and judged them. The company is fictional, and we wrote the briefs.

## How a draft is scored

Nine yes or no checks. A score is the share passed.

- **Five checks per brief**, written before any draft, in [briefs.json](briefs.json). A judge answers them.
- **Contradicts nothing in the Brain** and **invents no facts.** The judge lists each factual claim and looks it up in the Brain.
- **Length** and **banned language.** Code checks these.

The judge sees the finished piece alone. Citations and notes are removed first, because they would show which way it was made. The judge gives no score. Code adds up the answers.

## Run it yourself

You need this repo, `npm ci`, and Claude Code signed in. These calls use your own Claude plan or credits.

```bash
node scripts/compare.js draft --run full --runs 3 --max-usd 20
node scripts/compare.js judge --run full --max-usd 20
node scripts/compare.js report --run full
```

- Ten briefs, three drafts each way, is 90 drafts and 90 judgments.
- `--briefs reply-gong,answer-cto-scoring` picks briefs, and `--runs 1` writes one draft each way.
- `--max-usd` stops new calls at that amount. Run the same command again to continue.
- `--prompts-only` writes the prompts and calls nothing.
- Runs land in `evals/compare/runs/`, which git ignores.
