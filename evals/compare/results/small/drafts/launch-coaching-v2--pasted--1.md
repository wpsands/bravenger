<deliverable>

# Launch: Coaching Signals v2

**For:** Marketing, Sales, CS, Product
**Owner:** PMM
**Launch window:** Q1 2027. The date gets set when the four launch gates below are met.
**Tier:** 1 (major capability). Full launch. [Source: guidelines/product-marketing-usage.md#launch-tier-framework]
**Status as of December 28, 2026:** In development, not shipped. [Source: use-cases/uc-002-rep-coaching.md#gaps]

## Summary

Coaching signals today show a manager where a rep diverges from the team's winning patterns. V2 adds the next piece: a specific recommendation for what that rep should do differently, based on what the team's own top performers do. [Source: goals.md#product]

This is our most defensible differentiator and the feature that justifies the Business tier. The launch has two jobs: win new VP Sales buyers, and move Team-tier customers into Business-tier evaluations. [Source: goals.md#priority-2]

**The rule that governs everything here:** until v2 ships and the UC-002 file is updated, we say "coaching signals." We do not say "recommendations" or "next steps" to anyone outside the company. [Source: goals.md#priority-2] [Source: brand-vision.md#words-we-use]

## Use case impact

- **Use case:** UC-002 Rep Coaching Signals
- **Status change:** None. UC-002 is already listed as `fully-supported` on the strength of v1. V2 closes its first documented gap, "No prescriptive coaching recommendations yet." Do not read the current status as permission to sell v2 early. [Source: use-cases/uc-002-rep-coaching.md#gaps]
- **New capability:** Managers get a specific recommendation per rep, and each one must trace to a win pattern in the customer's own data. [Source: goals.md#priority-2]

| | What the manager sees |
|---|---|
| **V1, today** | "Rep X has 4 deals in stage 3 with only 1 stakeholder engaged. Top reps at this stage have 3+." The manager works out the action. [Source: use-cases/uc-002-rep-coaching.md#outcome] |
| **V2, at launch** | The same evidence, plus an action. *Illustrative only:* "Have Rep X bring two more stakeholders into each of these 4 deals before the next stage." Product to replace with real output before any external use. |

**What v2 does not close.** Say so in every launch asset that describes scope. [Source: use-cases/uc-002-rep-coaching.md#gaps]

- No call transcript analysis. Native Gong integration is a separate roadmap item, targeted for Q1 2027. [Source: goals.md#product]
- No custom coaching playbooks.
- No link to an LMS or training content.
- Email sentiment and subject line analysis are English-only.

## Persona impact

**Lead persona: P-001. Secondary: P-002.** [Source: personas/index.md#selection-guide]

### P-001 VP Sales / CRO: high relevance
- **Expected reaction:** Interested, then skeptical. V2 answers a pain they state outright: "I have no idea what my best reps do differently." They also believe "AI in sales is mostly hype" and have paid for tools nobody used. [Source: personas/persona-vp-sales.md#pains]
- **Lead with:** Rep performance and coaching that repeats what top reps do. Bring in AI afterward, as the way it works.
- **Avoid:** "The model," "algorithm," and any promise of instant results. [Source: personas/persona-vp-sales.md#messaging-dos-and-donts]

### P-002 Sales Ops: moderate relevance
- **Expected reaction:** Supportive if it adds no admin work, and wary of rep pushback. They set this use case up, and they already hear that "reps see the CRM as punishment." [Source: personas/persona-sales-ops.md#pains] [Source: use-cases/uc-002-rep-coaching.md]
- **Lead with:** Automatic activity capture, which feeds the coaching data without manual logging. Then setup and the rollout plan. [Source: personas/persona-sales-ops.md#product-ui-ux-hooks]
- **Avoid:** Opening with the AI, or promising zero-effort adoption. [Source: personas/persona-sales-ops.md#messaging-dos-and-donts]

### P-003 CTO: low relevance
- **Expected reaction:** Cautious. They will ask how a recommendation is produced and whether it can be audited. [Source: personas/persona-cto.md#pains]
- **Lead with:** Security and data architecture, then how each recommendation is explained. Leave out the coaching story. [Source: messaging-positioning/messaging-framework.md#persona-specific-messaging-packages]
- **Route:** Through Sales Ops. CTOs almost never read vendor email. [Source: personas/persona-cto.md#preferred-content-and-channels]

## Messaging

**Primary VP:** VP4, Coaching Engine, Not Just a Dashboard. **Support:** VP3, Learns from YOUR Reps. [Source: messaging-positioning/messaging-framework.md#value-propositions]

### Approved now, safe before and after launch
- "Sales coaching that happens every day, not once a quarter."
- "The AI finds the coaching moments. Managers do the coaching."
- "Trained on your team's data. Not someone else's."

[Source: messaging-positioning/messaging-framework.md#value-propositions]

### Proposed for launch day, embargoed until the gates are met
These lines are new. They need Brain Owner approval and an entry in the messaging framework.

- **Headline:** "Walk into your 1:1s knowing what to coach."
- **Subhead:** "NovaCRM shows managers what each rep should do differently, based on how your own top reps win."
- **Trust line:** "Every recommendation shows the win pattern behind it. Your managers make the call."

### Category reinforcement
A reporting tool shows a manager what happened. A selling tool helps the manager change what happens next. V2 is the clearest example yet of why we call NovaCRM an AI-native CRM: coaching and deal scores come from the same rep behavior data. [Source: messaging-positioning/core-positioning.md#category-language-rules] [Source: use-cases/uc-002-rep-coaching.md#connected-use-cases]

### Do not say
- "AI sales coach," "replaces your sales manager," or "gamification." [Source: messaging-positioning/messaging-framework.md#value-propositions]
- That following a recommendation will win the deal. The patterns are correlations, and coaching still takes judgment. [Source: use-cases/uc-002-rep-coaching.md#gotchas]
- A competitor's name in public content. Contrast with "reporting-tool CRM." [Source: messaging-positioning/core-positioning.md#competitive-response-principles]

## Proof

| Claim | How to use it |
|---|---|
| Bottom-quartile reps at beta customers improved win rate by 15% within 90 days of coaching insight deployment. [Source: use-cases/uc-002-rep-coaching.md] | This is v1 evidence. Label it as early beta data and never present it as a v2 result. |
| Ramp time falls from 6 months to 4. [Source: use-cases/uc-002-rep-coaching.md#outcome] | This is a target. Do not publish it as a result. |
| No competing CRM offers coaching recommendations trained on the customer's own rep behavior data. [Source: goals.md#priority-2] | Hold until v2 ships, UC-002 is updated, and PMM has rechecked the market. |
| V2 customer results | The Brain documents none. See gate 3. |

## Launch gates

All external v2 claims wait for gates 1 and 2. Gates 3 and 4 hold only the assets named.

| # | Gate | Owner | If it is not met |
|---|---|---|---|
| 1 | V2 is generally available, and each recommendation traces to a win pattern in the customer's data | Product | No launch |
| 2 | Brain updated in one commit (files listed below) | PMM | No launch |
| 3 | A customer using v2 has results and has agreed to be featured | CS | Launch without the customer story and publish it later. Do not fill the slot with a v1 story. |
| 4 | Competitor claim rechecked against current products | PMM | Drop the claim from battle cards |

## Content plan

### Now, before v2 ships
- [ ] **Launch-day copy** approved. *PMM*
- [ ] **Real v2 output** supplied for the demo and comparison. *Product*
- [ ] **Expansion list:** Team-tier accounts where managers already ask coaching questions. *CS* [Source: goals.md#priority-2]
- [ ] **Customer story candidate** identified. *CS and Marketing*

### Launch day
- [ ] **Brain update**, committed before anything publishes. *PMM*
  - `use-cases/uc-002-rep-coaching.md`: outcome, gaps, proof
  - `messaging-positioning/core-positioning.md`: differentiator 4
  - `messaging-positioning/messaging-framework.md`: VP1 and VP4
  - `brand-vision.md`: the "Deal intelligence" entry that reserves "recommendations" and "next steps"
  - `goals.md`: Priority 2
- [ ] **Blog post** for P-001 on UC-002, 800 to 1,500 words. Open with the top-rep pain. *Marketing*
- [ ] **Demo video:** one rep, one deal, one recommendation, and the pattern behind it. *Marketing with Product*
- [ ] **Before-and-after comparison:** v1 signal next to v2 recommendation. *Marketing*
- [ ] **Customer emails**, 150 to 250 words each. P-001: what changes in 1:1s. P-002: setup and rollout, with a technical note to forward to the CTO. *Marketing*
- [ ] **Sales enablement:** talk track, battle cards, and the objections below. *PMM*
- [ ] **LinkedIn post**, founder voice, one point. *Marketing*
- [ ] **Changelog entry and CS notification.** *Product and PMM*

### After launch
- [ ] **Business-tier evaluations** with accounts on the expansion list. *CS*
- [ ] **Customer story**, once gate 3 is met. *Marketing*

## Sales and CS guidance

| They say | Say this |
|---|---|
| "Is this replacing my managers?" | No. NovaCRM finds the coaching moment and shows the evidence. The manager decides what to do. [Source: use-cases/uc-002-rep-coaching.md#outcome] |
| "My reps will feel watched." | A fair concern. Comparisons are against team averages by default, with no named individuals. How leadership introduces it matters, so plan manager training into the rollout. [Source: use-cases/uc-002-rep-coaching.md#gotchas] |
| "Why should I trust the recommendation?" | You can see the pattern it came from, in your own team's data. *(After launch only.)* [Source: goals.md#priority-2] |
| "Our team is small." | With fewer than 10 reps, patterns are directional and confidence is lower. We show confidence levels. [Source: use-cases/uc-002-rep-coaching.md#gotchas] |
| "Does it use our call recordings?" | Not today. It works from activity: email, meetings, and deal progression. [Source: use-cases/uc-002-rep-coaching.md#gaps] |

**Do not promise coaching recommendations inside a POC.** POCs run 2 to 4 weeks, while our approved timeline has coaching patterns surfacing within 60 days. Prove deal scores in the POC and show v2 in the demo. [Source: icp.md#typical-process] [Source: messaging-positioning/messaging-framework.md#objection-handling]

## How we measure it

**Internal only. None of these are customer commitments.** [Source: AGENTS.md#behavioral-guardrails]

| Measure | Target | Owner |
|---|---|---|
| Team-tier customers evaluating Business tier within 6 months | 30% [Source: goals.md#customer-success] | CS |
| Net revenue retention, FY2027 | 120% [Source: goals.md#company-level-goals] | CS |
| Coaching alerts generated per week, and % acknowledged by managers | None documented. Set after a baseline. [Source: guidelines/product-usage.md#adoption-scoring] | Product |

## Decisions needed before launch

| Decision | Owner |
|---|---|
| Launch date. The Brain says Q1 2027 and no more. | Product |
| Packaging. Is v2 Business tier only, and what do Team-tier customers keep? The Brain implies the first and does not state either. | Product and PMM |
| Do reps see their recommendations, or only managers? The Brain describes v2 for managers. | Product |
| When does a new customer see a first v2 recommendation? No timeline is documented. | Product and CS |

## Citations

- `goals.md`: Priority 2, Product, Customer Success, Company-Level Goals
- `use-cases/uc-002-rep-coaching.md`: proof, outcome, gotchas, gaps, connected use cases
- `personas/`: index, VP Sales, Sales Ops, CTO
- `messaging-positioning/messaging-framework.md`: value propositions, objection handling, persona packages
- `messaging-positioning/core-positioning.md`: differentiators, response principles, category language
- `brand-vision.md`: words we use, words we avoid
- `icp.md`: typical process
- `guidelines/product-marketing-usage.md`: launch briefs, launch tiers
- `guidelines/product-usage.md`: adoption scoring
- `AGENTS.md`: behavioral guardrails

</deliverable>

## Notes

**Judgment calls to check**
- **Tier 1.** V2 could also be read as Tier 2, a "significant improvement to existing use case." I chose Tier 1 because `goals.md#priority-2` calls it the biggest content moment of the quarter.
- **New copy.** The headline, subhead and trust line are mine, not approved language. The v2 example in the comparison table is illustrative and labeled that way.
- **Owners.** The Brain assigns some of this work by discipline. I assigned the rest.

**Conflicts and gaps in the Brain**
- **UC-002 status.** It says `fully-supported` while its first gap is the capability v2 adds. An agent reading only the status could claim v2 today.
- **Coaching timeline.** Objection 6 says coaching patterns surface within 60 days. The onboarding messaging says to add coaching alerts "in week two," and the CS guide activates coaching in week 3. I used 60 days as the cautious figure. Please pick one.
- **Win rate proof.** UC-002 doesn't say how many beta customers the 15% covers, or whether it means percent or percentage points. Confirm both before publishing it.
- **Frontline sales managers.** They will use v2 most, but there is no persona file for them. This brief targets the VP Sales and Sales Ops instead. A manager persona would sharpen the demo and rollout material.

**Questions**
1. Is any customer testing v2 now? That decides whether the customer story can run at launch.
2. Is v2 limited to the Business tier? The expansion emails can't be written until that is settled.
