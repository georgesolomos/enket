# Working on Enket

Enket helps Australian battery owners decide which electricity plans make their battery more useful. Explain each milestone through a choice a household can make, what could change it, and what remains uncertain. Quality takes priority over speed.

**Keep the comparison a practical guide.** Use simple, realistic examples and give every plan the same household needs and flexibility. Before asking for more household detail or refining the simulation, [vary one assumption](DECISIONS.md#modelling-scope) and show what changes for the household. If only the estimated dollars change, prefer explaining the uncertainty. During development, simplify or replace existing interfaces where useful. Keep one current catalogue format and preserve independent evidence checks.

**Use the Oxford comma in all Enket prose.** In lists of three or more items, put a comma before the final conjunction, as in “summer, winter, and the whole year”. This applies to interface copy, documentation, code comments, commit messages, and project communications. Preserve exact quotations and source data.

## Resuming a session

1. Read this file and [PROGRESS.md](PROGRESS.md). The current request takes precedence over the checkpoint.
2. Run `git status --short --untracked-files=all` and `git log -3 --oneline`. Reconcile the checkpoint with recent commits, staged and unstaged diffs, and relevant untracked files. Preserve existing work. Check the implementation before relying on a progress claim.
3. Identify the household question, existing behaviour, missing evidence, and acceptance criteria. For phase work read the [delivery order and exit criteria](ROADMAP.md#phases-and-completion-criteria) and relevant sections of [ARCHITECTURE.md](ARCHITECTURE.md), [DECISIONS.md](DECISIONS.md), and [TESTING.md](TESTING.md).

After interruption or compaction, recover the full assignment, remaining milestones, and stopping point. Inspect the current diff before continuing. Distinguish checks already run on this work from earlier results. Treat the repository as project memory.

## Scope of an assignment

**Treat a request to start or continue a roadmap phase as an assignment to complete its remaining milestones through final acceptance.** For a general “continue Enket”, use the active subphase, such as P11b, or the whole phase if it has no subphases. If the checkpoint records completion, take the next unfinished one in delivery order. Respect explicit stopping points and keep focused fixes, questions, reviews, and handover-only requests within their stated scope.

1. **Establish the baseline.** Check the starting revision and map every exit criterion to existing evidence or a gap. Identify affected interfaces, dependencies, and household journeys. Capture comparable outputs, rejection cases, and measurements where relevant.
2. **Work through the milestones autonomously.** Start at the checkpoint's first action. Follow the decision across all affected paths. Reproduce gaps with focused failing cases where practical, implement the changes, and verify each milestone. After each local commit, continue to the next outstanding criterion in the same session.
3. **Resolve blockers.** Investigate discrepancies and preserve independent expectations. If one path needs evidence, access, or an owner decision, continue the independent work. Stop early only when the user asks or no authorised work can advance the assignment. Name the specific blocker and the criteria still open.
4. **Review the complete result.** Revisit the architecture and every exit criterion against the final implementation. Compare with the baseline, run the required checks and relevant replays, and close gaps found in review. Record trade-offs, limitations, and verification before claiming completion. Stop at the agreed boundary. Prefer a fresh chat for the next subphase.

## Where to read and what to maintain

| When this changes | Update |
| --- | --- |
| Current state, blockers, or next action | [PROGRESS.md](PROGRESS.md#next-steps) |
| Feature ideas and deferred enhancements | [Feature backlog](BACKLOG.md) |
| Priorities, dependencies, or acceptance criteria | [ROADMAP.md](ROADMAP.md) |
| System boundaries, interfaces, or invariants | [ARCHITECTURE.md](ARCHITECTURE.md) |
| Significant choices or owner commitments | [DECISIONS.md](DECISIONS.md) |
| Checks or test conventions | [TESTING.md](TESTING.md#running-the-checks) |
| Introduction or installation | [README.md](README.md#setup-and-checks) |
| Behaviour, evidence, or interaction design | Relevant [module guide](src/national/README.md), [audit](audit/README.md), [review procedure](review/README.md), or [design guide](design/README.md) |
| Standing agent workflow | This file |

Document what a reader needs to understand a decision or change it safely.
Link to the code, story, test, or other artefact that shows the details.
Keep independent evidence and worked calculations where they explain
a result that the implementation alone cannot establish.

Update only affected documents. Link to the authority for each fact. Keep historical analyses scoped to their original revision. Before reversing an accepted decision, identify the prior rationale, new evidence, trade-offs, and affected tests. Flag changes to owner commitments for approval. Record the replacement and why it supersedes the original.

## Engineering constraints

- Keep Enket open source and deployable as a static site. Resolve postcodes and calculate locally in the browser without accounts or a backend. Preserve offline recalculation. Keep household data out of network requests, analytics, logs, and error reports. Only the submitted postcode, solar capacity, and usable battery capacity may appear in a URL, and only in the [website fragment](DECISIONS.md#bookmark-a-home). Collect and publish independently of visits. Keep raw responses and review material private. Follow the [privacy commitment](DECISIONS.md#privacy-and-transparency).
- Test the first visit with postcode and both ownership answers alone. Use 10 kW solar and 32 kWh usable battery for examples with both. Preserve the [four journeys](test/plan-comparison.md#four-household-acceptance-cases) and keep prototype dependencies out of production.
- Keep uncertain offers visible. Label defensible estimates and withhold unsupported amounts. Missing information never grants a zero price, unlimited allowance, or permission. Presets and scenarios cannot confer consent or eligibility.
- For decision-changing discrepancies check current primary sources. Verify the exact offer class, revision, network, and dates. Preserve original fields, provenance, review date, decision, and tests. Resolve only supported facts and respect verified benefits above regulatory minima. See [evidence precedence](DECISIONS.md#evidence-and-corrections).
- Prefer reviewed data and independent expectations for familiar terms. Demonstrate a changed household choice for new calculations. Keep retailer-specific settlement [paused](DECISIONS.md#modelling-scope) until a household decision requires it.
- Separate behaviour-preserving refactors from offer additions or rule changes. Preserve independent checks and [distinct study populations](ARCHITECTURE.md#regional-evidence). Record review effort separately from engineering.
- For each new module or changed rule, identify the household decision and the smallest observable boundary that can protect it. Add or update colocated tests for independent rules. Reserve integration cases for mappings and interactions. If a rule stays integration-only, explain why in the handover. See [choosing the test boundary](TESTING.md#choosing-the-test-boundary).
- Use Node 26 via `mise exec --`, native ESM TypeScript, and locked dependencies. Follow [TESTING.md](TESTING.md) when writing or reviewing tests. Run the [required checks](TESTING.md#running-the-checks) for each affected area. A fresh checkout lacks private archives.

## Svelte 5

Keep shared UI in [site/ui](site/ui/) and [ComparisonView](site/ComparisonView.svelte). Keep Storybook examples in [showcase](showcase/). Flag legacy syntax with file and line before refactoring.

- Use `<script lang="ts">` when scripting. Destructure typed `$props()`. Use `$state` for editable drafts and `$state.raw` for results replaced wholesale, as in [App](site/App.svelte). Never mutate raw values in place.
- Use `$derived` or `$derived.by` for computed values such as filtered plans. Reserve `$effect` for external work such as updating the comparison worker. Clean up subscriptions and timers. Do not use implicit reactive `let`, `$:`, or `export let`.
- Use native event attributes (`onclick`, `oninput`) and typed callback props. Call `event.preventDefault()` in the handler when needed. Do not use `on:` or `createEventDispatcher`. Use `{#snippet}`, typed `Snippet` props, and `{@render}` for reusable markup instead of slots.
- When the [official Svelte MCP](https://svelte.dev/docs/ai/mcp) (`@sveltejs/mcp`) is available, run `svelte-task` if supported. Use `list-sections` and `get-documentation` for current Svelte 5 guidance. Analyse generated Svelte code with `svelte-autofixer`, address findings, and recheck.
- After UI edits, run `mise exec -- npm run check:ui`. Both workspaces run `svelte-check --fail-on-warnings`. Fix TypeScript, unused CSS, and accessibility diagnostics. TypeScript 7.1 enables `--tsgo` automatically. Use `--incremental` only when configured in [package.json](package.json).
- Run `mise exec -- npm run check` for code changes and follow the [affected-area checks](TESTING.md#running-the-checks). Build the site with `mise exec -- npm run build` and Storybook with `mise exec -- npm run build:storybook`.

## Readability

**Optimise for reading.** Someone familiar with the domain should be able to trace a household decision from evidence to result without decoding abbreviations, untangling Boolean expressions, or hunting for the meaning of a literal. Review the code even where the [readability report](TESTING.md#readability-review) is quiet.

- Separate distinct thoughts with blank lines. Keep related declarations together, and give independent rules room to stand out. Check how expressions read in an 80-column pane. Simplify dense lines before rewrapping them.
- Separate fixed assumptions, thresholds, time windows, patterns, and reviewed offer identities from the logic that applies them. Give meaningful constants domain names with units where relevant. Group them near the rule they govern. Share a definition across modules only when the values must change together. Keep independent test expectations and evidence checks separate.
- Document constants where they are defined. Explain why a value applies, its scope, and any boundary or exception that a reader could miss. Link reviewed values to their source or decision, including the revision and dates where relevant. Preserve exact source strings. Leave obvious literals inline when an alias would add no meaning.
- Prefer descriptive domain names, early returns, and named decisions over nested ternaries. Keep straightforward conditions together. Consider named options when a boolean argument hides the choice. Check the invariant behind each non-null assertion.
- Aim for complexity around 10 or less. Look again above 15, beyond three levels of nesting, or around 50 lines. Keep a coherent calculation intact when splitting it would obscure the reasoning. Avoid helpers that only move branches elsewhere.
- Document every exported production function in `src/` with JSDoc at its definition, including callable constants. Keep simple contracts brief. Describe relevant units, dates, preconditions, assumptions, and what zero, missing, or held values mean. Use inline comments for the reasons behind decisions, exceptions, and assumptions that the code cannot express. Let TypeScript describe the types. Link longer worked examples to the module guide.

## Committing completed work

At each completed phase or self-contained milestone, run relevant checks, review the diff, and commit locally without waiting for a separate request. Include handover updates in the same commit. Exclude unrelated changes and private files. Push only when asked.

Use a short imperative subject. If it tells the whole story, stop there. Otherwise, leave a blank line and use as many concise bullets as needed to explain what changed and why. Skip routine updates such as “tests passed” and lists of checks run.

Report the short hash and subject. If blocked, explain why and identify uncommitted work.

## Handing over

At significant milestones and before planned or requested handovers, replace superseded text in [PROGRESS.md](PROGRESS.md). Distinguish audit findings from implemented behaviour. Tie verification to the revision and checks actually run. Claim acceptance only against the phase criteria. Record partial work, open questions, blockers, skipped checks, and the exact next action with relevant paths and private dependencies. Keep worked evidence in its guide and earlier run logs in Git history.

Check the handover against the working tree. Flag only work that will remain uncommitted. In [Next steps](PROGRESS.md#next-steps), give the next agent a complete assignment with the household objective, starting point, remaining milestones, acceptance evidence, and explicit exclusions. Link to the roadmap for detailed criteria. End with a copyable prompt to complete that scope, verify and commit each milestone locally, and stop at the named boundary. For a handover-only request, stop before further implementation.
