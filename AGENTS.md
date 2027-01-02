# Working on Enket

Enket helps Australian battery owners choose electricity plans. Explain
each milestone through a household choice, what could change it, and
what remains uncertain. Prioritise quality over speed. Use Australian
English and the Oxford comma. Preserve quotations and source data exactly.

## Start or resume work

Read [PROGRESS.md](PROGRESS.md). The current request takes precedence.
For handover-only work, stop before implementation. Run
`git status --short --untracked-files=all` and `git log -3 --oneline`.
Check implementation, staged and unstaged diffs, and untracked files
against the checkpoint. Preserve existing work. After interruption or
compaction, recover scope, milestones, and stopping point. Recheck the
diff and distinguish current checks from earlier ones.

“Continue Enket” means finish the active subphase or undivided phase.
If complete, take the next unfinished one in
[delivery order](ROADMAP.md#phases-and-completion-criteria).

1. Check architecture, decisions, and tests. Capture the baseline and
   map exit criteria to evidence and gaps.
2. Resume at the next action. Reproduce failures where practical, follow
   affected journeys, verify and commit each milestone, and continue.
3. Resolve blockers alongside independent work. Stop early only on request
   or when no authorised work can advance the task. Report unmet criteria.
4. Check against the baseline, architecture, and every exit criterion.
   Close gaps before acceptance. Prefer a fresh chat for the next subphase.

## Protect household decisions

- Give every plan identical needs and flexibility. [Vary one assumption](DECISIONS.md#modelling-scope)
  before adding inputs or refining calculations. Explain uncertainty when
  only dollars change. Defer retailer settlement until a choice requires it.
- Test [four journeys](test/plan-comparison.md#four-household-acceptance-cases)
  with postcode and ownership answers alone. For homes with both systems,
  use 10 kW solar and 32 kWh usable storage.
- Keep uncertain offers visible, label estimates, and withhold unsupported
  amounts. Missing terms never imply zero, unlimited use, or permission.
  Presets and scenarios cannot establish consent or eligibility.
- Resolve decision-changing discrepancies against current primary sources
  for the exact offer class, revision, network, and dates. Preserve original
  fields, provenance, review date, decision, and tests. Respect
  [verified benefits](DECISIONS.md#evidence-and-corrections) above regulatory minima.
- Keep Enket open source, static, and account-free. Resolve postcodes and
  calculate locally. Preserve offline edits. Keep household data out of
  Enket requests, analytics, logs, and error reports. Limit the
  [fragment](DECISIONS.md#bookmark-a-home) to submitted postcode, solar
  capacity, and usable battery capacity. Only following an
  [Energy Made Easy link](DECISIONS.md#check-an-offer-on-energy-made-easy)
  shares the postcode and public plan ID with that site. Never prefetch.
  Collect and publish independently of visits. Keep raw and review data private.

## Implementation and checks

Use Node 26 via `mise exec --`, native ESM TypeScript, and locked dependencies.
Confirm the [focused case](TESTING.md#focused-node-tests) ran. Prefer one-off
runs and stop watchers before verification. For source or test changes run
`mise exec -- npm run check:coverage` once, then all applicable
[checks and replays](TESTING.md#running-the-checks). Fresh checkouts lack private archives.

[Focus Playwright](test/browser.md#local-development) on one spec and project
with `test:site:dev` or `test:showcase:dev`. Run suites sequentially. Use
standard scripts with `-- --workers=2` for final checks and failure traces.

Keep temporary work in `.enket/scratch/<task>/`. Keep replay inputs and
reviewed editions outside scratch. Follow the [private comparison procedure](audit/market/processing.md#repeat-a-private-comparison)
before changing the refresh baseline or preview. Keep one current format.
Separate refactors from rule and offer changes. Prefer reviewed data. Preserve
independent expectations and [study populations](audit/README.md#choose-the-right-comparison).
Track review and engineering effort separately.

Test new modules and changed rules at the [smallest observable boundary](TESTING.md#choosing-the-test-boundary).
Colocate rule tests. Reserve integration tests for mappings and interactions.
Explain integration-only coverage at handover.

### Svelte 5

Share [components](site/ui/) and [ComparisonView](site/ComparisonView.svelte).
Keep examples in [showcase](showcase/) and prototypes out of production.
Flag legacy syntax with file and line before refactoring. Follow [App](site/App.svelte)
for typed `$props()`, native events, callback props, and snippets. Use `$state`
for drafts, `$state.raw` for replacement, `$derived` for computations, and
`$effect` for external work. Clean up subscriptions and timers.
With Svelte MCP run `svelte-task` if supported, then `list-sections`,
`get-documentation`, and `svelte-autofixer`. Fix and recheck. After UI edits
run `check:ui`, `build`, and `build:storybook` via `mise exec -- npm run`.

## Readability

Trace evidence to results. Use clear names, early returns, and blank lines.
Simplify before wrapping at 80 columns. Name assumptions and thresholds with
units. Document rationale, scope, exceptions, sources, revisions, and dates
beside rules. Share constants only when they must change together.
Aim for complexity around 10. Review above 15, beyond three nesting levels,
or around 50 lines. Keep coherent calculations together. Add JSDoc at each
exported production function definition in `src/`, including callable constants.
Explain units, dates, assumptions, preconditions, and zero, missing, or held values.

## Documentation

Give each fact one home. Link to existing detail. Update only affected guides.

- README covers setup, BACKLOG ideas, ROADMAP acceptance, and TESTING checks.
- DECISIONS records commitments. Seek approval before changing them. Explain
  reversals with prior rationale, new evidence, trade-offs, and affected tests.
- Change ARCHITECTURE only for boundaries, dependencies, invariants, or data
  flow. Put feature behaviour in module and design guides.
- Keep evidence and historical scope in audit/, procedures in review/, and
  recurring agent instructions here.

## Commit and hand over

Review the diff. Commit milestones locally with handover updates. Exclude
private and unrelated files. Report short hashes and imperative subjects.
**Push only on request.**

Replace [PROGRESS.md](PROGRESS.md) at handover. Aim for 60 lines or fewer.
Keep one checkpoint with revision, decision-changing findings, implementation,
checks run or skipped, limitations, blockers, and pending edits. Move unique
evidence to its guide. Leave completed work and old assignments in Git.

End [Next steps](PROGRESS.md#next-steps) with one copyable assignment covering
the household objective, first action, paths, private inputs, milestones,
[acceptance evidence](ROADMAP.md), exclusions, and stopping point. Require
local verification and commits. Link to the active roadmap section.
