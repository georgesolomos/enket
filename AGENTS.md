# Working on Enket

Enket helps Australian battery owners decide which electricity plans make their battery more useful. Explain each milestone through a choice a household can make, what could change it and what remains uncertain. Quality takes priority over speed.

## Resuming a session

1. Read this file and [PROGRESS.md](PROGRESS.md). The current request takes precedence over the checkpoint.
2. Run `git status --short --untracked-files=all` and `git log -3 --oneline`. Reconcile the checkpoint with recent commits, staged and unstaged diffs and relevant untracked files. Preserve existing work. Check the implementation before relying on a progress claim.
3. Identify the household question, existing behaviour, missing evidence and acceptance criteria. Read only the relevant sections below. For phase work follow the [delivery order and exit criteria](ROADMAP.md#phases-and-completion-criteria).

After interruption or compaction, recover the active request and inspect the current diff before continuing. Distinguish checks already run on this work from earlier results. Treat the repository as project memory. Prefer a fresh chat at major phase boundaries and a fresh perspective for architectural reviews.

## Where to read and what to maintain

| When this changes | Update |
| --- | --- |
| Current state, blockers or next action | [PROGRESS.md](PROGRESS.md#next-steps) |
| Priorities, dependencies or acceptance criteria | [ROADMAP.md](ROADMAP.md) |
| System boundaries, interfaces or invariants | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Significant choices or owner commitments | [DECISIONS.md](DECISIONS.md) |
| Checks or test conventions | [TESTING.md](TESTING.md#running-the-checks) |
| Introduction or installation | [README.md](README.md#setup-and-checks) |
| Behaviour, evidence or interaction design | Relevant [module guide](src/home/README.md), [audit](audit/sapn/study.md), [review procedure](review/README.md) or [design guide](design/README.md) |
| Standing agent workflow | This file |

Update only affected documents. Link to the authority for each fact. Keep historical analyses scoped to their original revision. Before reversing an accepted decision, identify the prior rationale, new evidence, trade-offs and affected tests. Flag changes to owner commitments for approval. Record the replacement and why it supersedes the original.

## Engineering constraints

- Keep Enket open source and deployable as a static site. Resolve postcodes and calculate locally in the browser without accounts or a backend. Preserve offline recalculation. Keep household data out of requests, URLs, analytics, logs and error reports. Collect and publish independently of visits. Keep raw responses and review material private. Follow the [privacy commitment](DECISIONS.md#privacy-and-transparency).
- Test the first visit with postcode and both ownership answers alone. Use 10 kW solar and 32 kWh usable battery for examples with both. Preserve the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) and keep prototype dependencies out of production.
- Keep uncertain offers visible. Label defensible estimates and withhold unsupported amounts. Missing information never grants a zero price, unlimited allowance or permission. Presets and scenarios cannot confer consent or eligibility.
- For decision-changing discrepancies check current primary sources. Verify the exact offer class, revision, network and dates. Preserve original fields, provenance, review date, decision and tests. Resolve only supported facts and respect verified benefits above regulatory minima. See [evidence precedence](DECISIONS.md#evidence-and-corrections).
- Prefer reviewed data and independent expectations for familiar terms. Demonstrate a changed household choice for new calculations. Keep retailer-specific settlement [paused](DECISIONS.md#modelling-scope) until a household decision requires it.
- Separate behaviour-preserving refactors from offer additions or rule changes. Preserve independent checks and [distinct study populations](ARCHITECTURE.md#regional-evidence). Record review effort separately from engineering.
- For each new module or changed rule, identify the household decision and the smallest observable boundary that can protect it. Add or update colocated tests for independent rules. Reserve integration cases for mappings and interactions. If a rule stays integration-only, explain why in the handover. See [choosing the test boundary](TESTING.md#choosing-the-test-boundary).
- Use Node 26 via `mise exec --`, native ESM TypeScript and locked dependencies. Follow [TESTING.md](TESTING.md) when writing or reviewing tests. Run the [required checks](TESTING.md#running-the-checks) for each affected area. A fresh checkout lacks private archives.

## Readability

Make the household decision easy to trace from evidence to result. Use the [readability report](TESTING.md#readability-review) to guide review. Treat these as prompts for judgment.

- Prefer descriptive domain names, early returns and named decisions over nested ternaries. Keep straightforward conditions together. Consider named options when a boolean argument hides the choice. Check the invariant behind each non-null assertion.
- Aim for complexity around 10 or less. Look again above 15, beyond three levels of nesting or around 50 lines. Keep a coherent calculation intact when splitting it would obscure the reasoning. Avoid helpers that only move branches elsewhere.
- Document every exported production function in `src/` with JSDoc at its definition, including callable constants. Keep simple contracts brief. Describe relevant units, dates, preconditions, assumptions and what zero, missing or held values mean. Use inline comments for the reasons behind decisions, exceptions and assumptions that the code cannot express. Let TypeScript describe the types. Link longer worked examples to the module guide.

## Committing completed work

At each completed phase or self-contained milestone, run relevant checks, review the diff and commit locally without waiting for a separate request. Include handover updates in the same commit. Exclude unrelated changes and private files. Push only when asked.

Use a short imperative subject, a blank line and concise bullets covering outcome, decisions and verification. Report the short hash and subject. If blocked, explain why and identify uncommitted work.

## Handing over

At significant milestones and before planned or requested handovers, replace superseded text in [PROGRESS.md](PROGRESS.md). Distinguish audit findings from implemented behaviour. Tie verification to the revision and checks actually run. Claim acceptance only against the phase criteria. Record partial work, open questions, blockers, skipped checks and the exact next action with relevant paths and private dependencies. Keep worked evidence in its guide and earlier run logs in Git history.

Check the handover against the working tree. Flag only work that will remain uncommitted. End with a short, copyable prompt naming the phase and first action. For a handover-only request, stop before further implementation.
