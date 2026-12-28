<deliverable>

# Launch brief: Coaching signals v2

**Audience:** Product, Marketing, Sales and CS. Internal only. The copy blocks in sections 4 and 5 are written for buyers; nothing else here is.
**Launch tier:** Tier 1 (proposed)
**State:** Not shipped. Launch is planned for Q1 2027, with no date set. [Source: use-cases/uc-002-rep-coaching.md#gaps]

## 1. The short version

- **What it is.** Today, coaching signals show a manager where a rep departs from the team's winning patterns. V2 turns those patterns into specific recommendations for each rep. [Source: use-cases/uc-002-rep-coaching.md#gaps]
- **Who it is for.** The VP Sales first. Their pain: "I have no idea what my best reps do differently." [Source: personas/persona-vp-sales.md#pains]
- **What we lead with.** "The AI finds the coaching moments. Managers do the coaching." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
- **What nobody says yet.** "Recommendations" and "next steps" are reserved until v2 ships. Until then we sell coaching signals. [Source: brand-vision.md#words-we-use]

**Why Tier 1.** Tier 1 covers a new use case or a major capability; Tier 2 covers a significant improvement to an existing use case. [Source: guidelines/product-marketing-usage.md#launch-briefs] V2 improves an existing use case, so Tier 2 is arguable. We propose Tier 1 because it closes the first gap listed for coaching and changes what we are allowed to claim.

### Decisions needed before a launch date is announced

| Question | Owner | Why it matters |
|---|---|---|
| What is the ship date? | Product | Every launch-day item waits on it. |
| Which pricing tier includes v2? | Product, Sales | Copy and expansion offers cannot name a tier until this is confirmed. |
| Do reps see recommendations, or only their managers? | Product | It decides whether we can make any rep-facing promise. |
| Do anonymized comparisons stay the default in v2? | Product | It is our answer to reps who feel watched. |
| Can a customer see which pattern produced a recommendation? | Product | The CTO will ask, and "show the work" is a core value. [Source: brand-vision.md#core-values] |

## 2. Use case impact

- **Use case:** UC-002, Rep Coaching Signals.
- **Status change:** None. The `status` field already reads fully-supported. [Source: use-cases/uc-002-rep-coaching.md#frontmatter] What changes at launch is the Gaps section, so check that section, not the status, before using v2 claims.

| | Today | Planned for v2 |
|---|---|---|
| **Manager** | Sees signals per rep and per deal, with the evidence. Example: "Rep X has 4 deals in stage 3 with only 1 stakeholder engaged. Top reps at this stage have 3+." [Source: use-cases/uc-002-rep-coaching.md#outcome] | Gets a specific recommendation for that rep. [Source: use-cases/uc-002-rep-coaching.md#gaps] |
| **Rep** | Sees their own patterns compared to top performers. [Source: use-cases/uc-002-rep-coaching.md#outcome] | To be confirmed by Product. |

**Treat these as out of scope for v2.** Each is a separate listed gap, and nothing says v2 closes it:

- Call transcript analysis [Source: use-cases/uc-002-rep-coaching.md#gaps]
- Custom coaching playbooks [Source: use-cases/uc-002-rep-coaching.md#gaps]
- Links to training or LMS content [Source: use-cases/uc-002-rep-coaching.md#gaps]
- Email sentiment and subject line analysis outside English [Source: use-cases/uc-002-rep-coaching.md#gaps]

## 3. Persona impact

| Persona | Relevance of the coaching message | Expected reaction | How to handle it |
|---|---|---|---|
| **P-001 VP Sales** | Strong [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard] | Interested, then skeptical. They believe "AI in sales is mostly hype." [Source: personas/persona-vp-sales.md#pains] | Open with rep productivity. Explain the AI second. Show the evidence behind a signal. |
| **P-002 Sales Ops** | Moderate [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard] | Will ask what it takes to run. The `setup_by` field names them as the person who sets this up. [Source: use-cases/uc-002-rep-coaching.md#frontmatter] | Open with data quality. State the limits before they find them. |
| **P-003 CTO** | Low [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard] | Will ask how a recommendation is produced. AI that can't be explained or audited is a blocker. [Source: personas/persona-cto.md#decision-process] | No coaching pitch. Give Sales Ops a short technical note to pass on. |

## 4. Messaging

**Primary value proposition:** VP4, Coaching Engine, Not Just a Dashboard.
**Supporting:** VP3, Learns from YOUR Reps.

### Approved lines, usable now and at launch

- "Sales coaching that happens every day, not once a quarter." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
- "The AI finds the coaching moments. Managers do the coaching." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
- "Trained on your team's data. Not someone else's." [Source: messaging-positioning/messaging-framework.md#vp3-learns-from-your-reps]

### Launch-day copy: HOLD until gates 1 and 2 in section 6 are met

> **Sales coaching that happens every day, not once a quarter.** [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
>
> Coaching signals already show your managers where a rep departs from your team's winning patterns. [Source: use-cases/uc-002-rep-coaching.md#outcome] Version 2 adds a specific recommendation for that rep. [Source: use-cases/uc-002-rep-coaching.md#gaps]
>
> The AI finds the coaching moments. Managers do the coaching. [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]

### Category tie-in

Use "AI-native CRM," and frame the choice as a reporting tool versus a selling tool. [Source: messaging-positioning/core-positioning.md#category-language-rules] Coaching is a good example of the difference: a report shows a manager the result, while a coaching signal shows which winning behavior is missing from a live deal.

### Do not say

- "AI sales coach" or "replaces your sales manager." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
- That a behavior causes wins. The patterns are correlations. [Source: use-cases/uc-002-rep-coaching.md#gotchas]
- Any customer result for v2. None exists yet.
- Any claim about what other CRMs' coaching or AI can or can't do. None is cleared for use.

## 5. Sales enablement

Everything in this section is true of the product today. Sales can use it before launch.

### Talk track: VP Sales (P-001)

> "I'd like to talk about revenue per rep. If your top two reps crush quota and the bottom five miss it, what are those two doing differently?" [Source: personas/persona-vp-sales.md#pains]
>
> *(Let them answer.)*
>
> "NovaCRM shows your managers where each rep departs from your team's winning patterns, deal by deal, with the evidence." [Source: use-cases/uc-002-rep-coaching.md#outcome]
>
> "Sales coaching that happens every day, not once a quarter." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]
>
> "It works best with 10 or more reps. Below that, the insights are directional." [Source: use-cases/uc-002-rep-coaching.md#gotchas]

### Talk track: Sales Ops (P-002)

> "What if reps didn't need to log activities manually because the CRM already captured them?" [Source: personas/persona-sales-ops.md#messaging-dos-and-donts]
>
> "Coaching signals are built from that activity: email, meetings and deal progression. They don't use call transcripts, and they don't connect to your training system yet." [Source: use-cases/uc-002-rep-coaching.md#gaps]
>
> "Your managers spend time coaching reps, not building reports." [Source: messaging-positioning/messaging-framework.md#vp4-coaching-engine-not-just-a-dashboard]

### Questions to expect

**"Will it tell my managers exactly what to do?"** (P-001)
> "Not today. Today it shows where a rep departs from your winning patterns, and the manager decides what to do about it. Specific recommendations for each rep are in development. I can't give you a date, so judge us on what you can see now." [Source: use-cases/uc-002-rep-coaching.md#gaps]

**"My reps will feel watched."** (P-001, P-002)
> "Some will, and how you introduce it matters. Managers do see signals for each rep. [Source: use-cases/uc-002-rep-coaching.md#outcome] Comparisons are anonymized by default, against team averages and not named colleagues." [Source: use-cases/uc-002-rep-coaching.md#gotchas]

**"Can you prove it works?"** (P-001)
> "Start with your own deals. In a pilot, we bring in your current CRM data and show you what the AI would have scored, before you commit to a migration." [Source: personas/persona-vp-sales.md#product--ui--ux-hooks]

*Rep note: the pilot shows deal scores. Don't promise coaching recommendations in it.*

**"Our CRM already has AI."** (P-001)
Name the other CRM only if the prospect does, and start with what it does well. [Source: messaging-positioning/core-positioning.md#competitive-response-principles]
> "When it flags a deal, can you see which of your own reps' habits that came from?"
>
> "NovaCRM is an AI-native CRM. Trained on your team's data. Not someone else's." [Source: messaging-positioning/messaging-framework.md#vp3-learns-from-your-reps]
>
> "So do you want a reporting tool or a selling tool?" [Source: messaging-positioning/core-positioning.md#competitive-landscape]

### Proof: what we have and how to use it

| Evidence | Use |
|---|---|
| The `proof` field says beta customers saw bottom-quartile reps improve win rate by 15% within 90 days of getting coaching insights. [Source: use-cases/uc-002-rep-coaching.md#frontmatter] | **Internal only for now.** It is a beta result for the current version. The number of customers is not recorded, nor whether 15% is relative or percentage points. |
| Results from v2 | None. Collect them after launch. |

## 6. Launch gates

Launch-day content goes out only when all five are done, in this order.

- [ ] **1. V2 is live for customers.** Owner: Product.
- [ ] **2. The Brain is updated.** Owner: PMM. Change these together:
  - UC-002: remove the recommendations gap and add the new outcome.
  - Core positioning, differentiator 4: remove the "ship with v2" note.
  - Messaging framework, VP1 statement: remove the recommendations limit.
  - Brand vision: release the reserved words "next steps" and "recommendations."
- [ ] **3. Every recommendation traces to a win pattern in the customer's own data.** Owner: Product. [Source: goals.md#priority-2]
- [ ] **4. Competitor descriptions are re-checked and dated.** Owner: PMM.
- [ ] **5. The decisions in section 1 are closed.** Owner: PMM to chase.

## 7. Content plan

| When | Item | Owner | Persona and angle |
|---|---|---|---|
| Now | Talk tracks and answers from section 5 | PMM, Sales | P-001, P-002. Current product only. |
| Now | Draft blog, emails, social post and demo script | Marketing | Hold behind the gates. |
| Before launch | Brain update (gate 2) | PMM | All teams |
| Before launch | Technical note on how recommendations are produced | Product | P-003, sent through Sales Ops |
| Before launch | Manager training outline for customer rollouts | CS | P-001. Signals used punitively backfire, so rollout should include manager training. [Source: use-cases/uc-002-rep-coaching.md#gotchas] |
| Launch day | Blog post | Marketing | P-001, UC-002: what your best reps do differently |
| Launch day | Demo video and before-and-after coaching comparison | Marketing | P-001. Show one rep, one deal, one recommendation and its evidence. |
| Launch day | Customer email, two versions | Marketing, CS | P-001: rep productivity. P-002: setup, data used, limits. |
| Launch day | LinkedIn post in the founder's voice | Marketing | P-001, one point only |
| Launch day | Updated talk tracks, changelog entry and CS notification | PMM, Product, CS | All teams |
| After launch | Customer story | Marketing, CS | P-001. A v2 story needs a customer who has used v2. A story before then can cover current signals only, and must say so. |

**Which customers CS should talk to first:** Team-tier accounts whose managers already ask coaching questions. [Source: goals.md#priority-2] Prefer teams with 10 or more reps.

## 8. How we will know it worked

- **Use:** coaching alerts generated each week, and the share managers acknowledge. [Source: guidelines/product-usage.md#adoption-scoring]
- **Health:** alerts acknowledged and acted on weekly is the "Healthy" mark. [Source: guidelines/customer-success-usage.md#health-checks]
- **Expansion:** Team-tier accounts evaluating the Business tier. Internal measure, never shared with customers. [Source: goals.md#customer-success]
- **Proof:** win rate for each v2 customer before launch and at 90 days, with the number of customers and reps recorded from the start.

</deliverable>

---

# Appendix: notes for PMM (not part of the brief)

## Questions for you

1. **Has v2 shipped?** I treated it as unshipped because `use-cases/uc-002-rep-coaching.md#gaps` says it is in development. If it is live, update that file first. The held copy in section 4 can then be released once gate 1 is confirmed.
2. **Is Tier 1 right?** I proposed it. By the letter of the tier table, Tier 2 is defensible, and would drop the social post, product update and CS notification.

## Left out or limited, and why

- **"No competing CRM offers coaching recommendations trained on the customer's own rep behavior data."** `goals.md#priority-2` wants reps to say this after launch. The Brain can't support it: `core-positioning.md#competitive-landscape` says Salesforce Einstein adds "scoring and recommendations," and no competitor entry has a verification date. The brief asks the prospect a question instead.
- **"Your CRM tells you what happened. NovaCRM tells you what to do."** It is approved and rated Strong for the VP Sales. I left it out because the first half describes the prospect's CRM, and before v2 the second half can sound like a recommendation.
- **When coaching starts to show value.** The Brain gives three answers: within 60 days (Objection 6), week two (onboarding messaging) and week three (CS onboarding sequence).
- **Pilot length.** 30 days in the VP Sales persona, 2 to 4 weeks in `icp.md#buying-process`. The talk track gives no length.
- **Ramp time from 6 months to 4.** UC-002 labels it a target, so it is not in the brief.

## Recommended Brain updates

Run `/bravenger:propose-update` with each of these:

1. **UC-002 proof field:** add the number of beta customers, and say whether 15% is relative or percentage points.
2. **UC-002 gaps:** say who sees v2 recommendations, whether anonymized comparisons stay the default, and which gaps remain after v2.
3. **Tiers:** no file documents which features sit in the Team and Business tiers. `goals.md` implies coaching belongs to Business, but that is an internal file.
4. **Competitive landscape:** add a "last verified" date to each competitor, and reconcile the Einstein entry with the claim in `goals.md#priority-2`.
5. **Coaching timeline:** choose one of the three answers above.
6. **Objection 4:** "what behavior could unstall it" reads close to a recommendation. Reword it until v2 ships.
7. **Explainability:** the files document it for deal scores, not for coaching recommendations.
8. **Terms:** "coaching signals," "coaching alerts" and "coaching insights" are used interchangeably. Pick one for launch.
9. **VP4 wording:** the approved line is "Sales coaching that happens every day, not once a quarter." The testing matrix has a shorter version. I used the approved line.

## Drift check against the body

- **Unshipped capability:** v2 appears only as planned work or inside the copy marked HOLD. The talk tracks describe the current product.
- **Approved language:** quoted lines from VP3 and VP4 match the messaging framework word for word.
- **VP Sales talk track:** opens on revenue per rep, a KPI in that persona's file.
- **Competitive answer:** uses the reporting tool versus selling tool frame and the VP3 line rated Strong for the VP Sales. It asserts nothing about another CRM.
- **`goals.md`:** cited three times, all in internal planning sections, never in buyer-facing copy.
- **My judgment, not from the Brain:** the Tier 1 call, the owners, the gate order, the timing in the content plan and the before-and-after win rate measure.

## Files read

`brand-vision.md`, `icp.md`, `goals.md`, `personas/index.md` and all three persona files, `use-cases/index.md` and all three use case files, `messaging-positioning/core-positioning.md`, `messaging-positioning/messaging-framework.md`, `AGENTS.md`, `drift-log.md`, and the product marketing, sales, marketing, product and customer success guidelines.
