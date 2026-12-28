# Agent Prompts

Six tool-agnostic prompts, one per discipline plus drift-check. Each loads the right Brain files in the right order.

**These files are generated.** The source of truth is `agents/`. Edit the agent file, then run `npm run sync:prompts`. A test (`test/sync-prompts.test.js`) fails CI if the two drift apart, so there is exactly one copy of each agent's instructions to maintain.

**Using Claude Code?** You don't need these files. Install the plugin, which runs the same agents via `/bravenger:marketing`, `/bravenger:sales`, `/bravenger:pmm`, `/bravenger:product`, `/bravenger:cs`, and `/bravenger:drift-check`. Each runs in isolated context and returns cited output.

## Usage outside Claude Code

Keep your Brain in a private repo, never in a public fork of this one. To start from the example, make a private copy:

```bash
git clone https://github.com/wpsands/bravenger.git company-brain-private
cd company-brain-private
git remote rename origin upstream
git remote set-url --push upstream DISABLED
git remote add origin https://github.com/YOUR-ORG/YOUR-PRIVATE-REPO.git
git push -u origin main
```

Then give a prompt file to any tool that can read that repo (ChatGPT with the repo uploaded, the Claude API, a custom agent framework):

```
Read prompts/marketing.md and follow those instructions. Then write a blog post targeting the VP Sales persona about UC-001.
```

### Quick reference

| Command / prompt | Agent | Guideline used |
|------------------|-------|----------------|
| `/bravenger:marketing` — `prompts/marketing.md` | Marketing | `guidelines/marketing-usage.md` |
| `/bravenger:sales` — `prompts/sales.md` | Sales | `guidelines/sales-usage.md` |
| `/bravenger:pmm` — `prompts/pmm.md` | Product Marketing | `guidelines/product-marketing-usage.md` |
| `/bravenger:product` — `prompts/product.md` | Product | `guidelines/product-usage.md` |
| `/bravenger:cs` — `prompts/cs.md` | Customer Success | `guidelines/customer-success-usage.md` |
| `/bravenger:drift-check` — `prompts/drift-check.md` | Drift checker (compares against Brain) | `brand-vision.md` + `messaging-framework.md` |

## Example prompts

**Marketing:**
- `/bravenger:marketing write a blog post about why forecast accuracy matters more than pipeline volume`
- `/bravenger:marketing write 3 LinkedIn posts targeting the Sales Ops persona about UC-002`
- `/bravenger:drift-check [paste an email]`

**Sales:**
- `/bravenger:sales write an outbound email for a VP Sales who just missed forecast two quarters in a row`
- `/bravenger:sales prep me for a discovery call with a CTO who thinks AI scoring is a black box`
- `/bravenger:sales how do I respond to "we're already on Salesforce"?`

**PMM:**
- `/bravenger:pmm write a positioning brief for the pipeline forecasting use case`
- `/bravenger:pmm competitive response: prospect is comparing us to HubSpot's AI features`
- `/bravenger:pmm launch brief for the new coaching signals feature`

**Product:**
- `/bravenger:product run a persona reaction analysis on a deal risk dashboard feature`
- `/bravenger:product extract roadmap candidates from all use case gaps`
- `/bravenger:product write a feature brief for automated CRM migration tooling`

**CS:**
- `/bravenger:cs generate an onboarding guide for UC-001 for a customer migrating from HubSpot`
- `/bravenger:cs write a use case walkthrough for UC-002 targeting the Sales Ops persona`
- `/bravenger:cs run a health check: what should we measure at 30/60/90 days?`
