# Working on Enket

Enket helps Australian battery owners choose electricity plans. Explain
each milestone through a household choice, what could change it, and
what remains uncertain. Prioritise quality over speed.

Use Australian English and the Oxford comma in all Enket prose.
Preserve quotations and source data exactly.

## Start or resume work

Read [PROGRESS.md](PROGRESS.md). The current request takes precedence.
Run `git status --short --untracked-files=all` and `git log -3 --oneline`.
Check the implementation, staged and unstaged diffs, and untracked files
against the checkpoint. Preserve existing work.

After interruption or compaction, recover the scope, milestones, and
stopping point. Recheck the diff. Distinguish current and earlier checks.

Respect the requested scope. For handover-only requests, stop before
implementation.

**Phase work runs through final acceptance.** “Continue Enket” means
the active subphase or undivided phase. If complete, take the next
unfinished one in [delivery order](ROADMAP.md#phases-and-completion-criteria).

1. Check architecture, decisions, and tests. Capture the baseline.
   Map exit criteria to evidence and gaps.
2. Start at the checkpoint’s next action. Reproduce failures where
   practical. Follow changes through affected journeys. Verify and
   commit each milestone, then continue autonomously.
3. Resolve blockers alongside independent work. Stop early only on request
   or when no authorised work can advance the task. Report blockers and
   unmet criteria.
4. Check the final implementation against the baseline, architecture,
   and every exit criterion. Close gaps before claiming acceptance.
   Prefer a fresh chat for the next subphase.

## Protect household decisions

- Give every plan identical household needs and flexibility.
  [Vary one assumption](DECISIONS.md#modelling-scope) before adding
  inputs or refining calculations. If only dollars change, explain the
  uncertainty. Keep retailer-specific settlement paused until a household
  choice requires it.
- Test [four journeys](test/plan-comparison.md#four-household-acceptance-cases)
  with postcode and ownership answers alone. Use 10 kW solar and 32 kWh
  usable storage for examples with both.
- Keep uncertain offers visible. Label estimates and withhold unsupported
  amounts. Missing terms never imply zero, unlimited use, or permission.
  Presets and scenarios cannot establish consent or eligibility.
- Resolve decision-changing discrepancies against current primary sources
  for the exact offer class, revision, network, and dates. Preserve
  original fields, provenance, review date, decision, and tests. Respect
  [verified benefits](DECISIONS.md#evidence-and-corrections) above
  regulatory minima.
- Keep Enket open source, static, and account-free. Resolve postcodes
  and calculate in the browser. Preserve offline recalculation.
  Keep household data out of Enket requests, analytics, logs, and error
  reports. Limit the [URL fragment](DECISIONS.md#bookmark-a-home) to
  the submitted postcode, solar capacity, and usable battery capacity.
  Only the household following an [Energy Made Easy link](DECISIONS.md#check-an-offer-on-energy-made-easy)
  shares the postcode with that site alongside the public plan ID.
  Never prefetch these links.
  Collect and publish independently of visits. Keep raw responses and
  review material private.

## Implementation and checks

Use Node 26 via `mise exec --`, native ESM TypeScript, and locked
dependencies. Start with a [focused run](TESTING.md#focused-node-tests).
Confirm the intended case ran. Prefer one-off runs for agent work and
stop any watchers before verification. For source or test changes, run
`mise exec -- npm run check:coverage` once, then add all applicable
[checks and replays](TESTING.md#running-the-checks). Fresh checkouts
lack private archives.

While editing the UI, [focus Playwright](test/browser.md#local-development)
on one spec and project with `test:site:dev` or `test:showcase:dev`.
Run browser suites sequentially. Use the standard scripts for final
checks and failure traces, with `-- --workers=2` to limit local CPU use.

Keep temporary logs, screenshots, and experiments together under
`.enket/scratch/<task>/`. Keep replay inputs and reviewed editions
outside scratch. Follow the [private comparison procedure](audit/market/processing.md#repeat-a-private-comparison)
before changing the refresh baseline or local preview.

Keep one current catalogue format. Separate refactors from offer and
rule changes. Prefer reviewed data. Preserve independent expectations
and [distinct study populations](ARCHITECTURE.md#regional-evidence).
Track review and engineering effort separately.

For new modules and changed rules, test the
[smallest observable boundary](TESTING.md#choosing-the-test-boundary).
Colocate independent rule tests. Reserve integration tests for mappings
and interactions. Explain integration-only coverage at handover.

### Svelte 5

Share [components](site/ui/) and [ComparisonView](site/ComparisonView.svelte).
Keep examples in [showcase](showcase/) and prototypes out of production.
Flag legacy syntax with file and line before refactoring.

Follow [App](site/App.svelte). Use typed `$props()`, native events,
callback props, and snippets. Use `$state` for drafts, `$state.raw` for
wholesale replacement, and `$derived` for computations. Reserve `$effect`
for external work. Clean up subscriptions and timers.

With [Svelte MCP](https://svelte.dev/docs/ai/mcp), run `svelte-task` if
supported. Use `list-sections`, `get-documentation`, and `svelte-autofixer`.
Fix findings and recheck. After UI edits run `check:ui`, `build`, and
`build:storybook` via `mise exec -- npm run`.

## Readability

Make household decisions traceable from evidence to result. Use clear
names, early returns, and blank lines. Simplify before wrapping at 80 columns.

- Name assumptions and thresholds with units. Document rationale, scope,
  exceptions, sources, revisions, and dates beside the rule. Share
  constants only when they must change together.
- Aim for complexity around 10. Review above 15, beyond three nesting
  levels, or around 50 lines. Keep coherent calculations together.
- Write JSDoc at the definition of each exported production function in
  `src/`, including callable constants. Explain relevant units, dates,
  assumptions, preconditions, and what zero, missing, or held values mean.

## Documentation

Explain decisions in affected guides. Link to code, stories, and tests
for details. Preserve independent evidence and historical scope.

| Change | Guide |
| --- | --- |
| Setup | [README](README.md) |
| Status | [Progress](PROGRESS.md) |
| Ideas | [Backlog](BACKLOG.md) |
| Priorities and acceptance | [Roadmap](ROADMAP.md) |
| Boundaries and invariants | [Architecture](ARCHITECTURE.md) |
| Decisions and commitments | [Decisions](DECISIONS.md) |
| Checks | [Testing](TESTING.md) |
| Behaviour | Relevant [module guide](src/national/README.md) |
| Interface | [Design](design/README.md) |
| Evidence | [Audit](audit/README.md) |
| Procedures | [Review](review/README.md) |
| Agent workflow | This file |

Explain reversals with prior rationale, new evidence, trade-offs, and
affected tests. Seek approval before changing owner commitments.

## Commit and hand over

Review the diff. Commit milestones locally with handover updates. Exclude
private and unrelated files. Use short imperative subjects. Explain why
when needed. Report the short hash and subject. **Push only on request.**

Replace superseded progress notes at milestones and handovers. Separate
findings from implementation. Record the revision, checks run or skipped,
limitations, blockers, and remaining uncommitted work.

End [Next steps](PROGRESS.md#next-steps) with a copyable assignment.
Include the household objective, first action, paths, private inputs,
milestones, acceptance evidence, exclusions, and stopping point.
Link to the roadmap and require local verification and commits.
