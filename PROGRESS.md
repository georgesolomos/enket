# Enket · current work

**1 January 2027 UTC · [P13d passed locally](audit/market/experience.md).
[P13e is next](#next-steps). Public release remains held.**

A household can compare plans locally. We still need to show what changes
after a price reset and determine which data can be distributed.
[Coverage can be partial](DECISIONS.md#regional-evidence-and-rollout).
Show gaps that could change the choice. No permission to share the
private comparison, host it, or activate a release has been granted.

## Whole-day household use

On `b05420f`, try **4000** in the [private preview](site/README.md#real-plans-on-this-mac)
on Energex with both systems. Raise winter midday use from 3.2 to 18.8 kWh.
FOUR4FREE narrowly replaces Origin for winter. Origin still leads for
the year. Reset restores the local example. The [hourly profiles](audit/market/whole-day.md) supersede the
[midday-only example](audit/market/household-use.md) on 2,910 reviewed
supplies. The owner declined additional options for moving consumption.
The four controls adjust the same needs across all plans. Keep the WA
and NT routines, unassigned examples, and historical replays separate.

The [research](audit/market/flexible-use.md) identified a winter shortfall
in Canberra. Rechecked all four homes using the 31 December prices.
The annual battery choices held across the 29 groups with alternatives.
Three Jemena groups changed winter choice. A separate calculation matched
400 annual and 824 seasonal amounts. Keep the [source and older client
checks](review/release-readiness.md#distribution-holds) open.

On `b05420f`, Node 26 via mise passed `check` and coverage (2,127 tests
each), both Svelte checks, readability, type-aware lint, 438 tests per host zone
with seed 47, worker parity, site isolation, 152 site cases, and 485
Storybook cases. The [regional browser test](test/site/regional-usage.spec.ts)
needs the supply, controls, annual result, and offline reset together.
Checked all six regions and the four Energex homes in local Chromium
at 1434 and 390 px. Chromium ran outside the filesystem sandbox.
No official Svelte MCP, physical device, full private browser sweep,
live refresh, hosted test, or release. Other local previews retain their
earlier builds.

## Documentation review

On `94c4a65`, shortened [Testing](TESTING.md) and separated the
[browser](test/browser.md), [national](test/national.md), and
[private replay](test/replays.md) procedures. Checked local links,
anchors, and script names. The documented Node commands passed 376
annual and national tests, 54 update tests, and 55 recovery tests.
These suites overlap. No browser or private rerun for this documentation edit.

On the source at `08d5766`, revised the [main README](README.md) around
the fictional battery comparison. Captured the [screenshot](design/plan-comparison.png)
with the site fixture’s fixed clock. In a clean archive with no private
inputs, verified `preview:site` on the device clock in Chromium. At 5000
with both systems, disabling exports offline changed the annual pick from
Export to Reward. Node 26 `check` passed all 2,127 tests. Checked links
and anchors. No application changes.

Reviewed the documentation from `e2db821`, including the regional
changes in `b05420f`. No application code, catalogues, owner commitments,
or independent test expectations changed in this review.

- `26ae4da` follows the [solar-only home in 5000](test/helpers/australian-gaps.ts)
  from the first visit to the [worker calculation](ARCHITECTURE.md#trace-a-comparison).
  The focused test confirmed that zero export turns a $586.09 annual
  saving into a $40.15 extra cost.
- `ceef29a` separates [browser checks](TESTING.md#playwright-component-checks),
  [tariff examples](design/tariff-schedules.md), and [candidate review](review/README.md#review-a-national-candidate).
  All 350 focused Node tests passed. The [disposable rehearsal](review/README.md#rehearse-a-failed-update)
  failed with the old report digest. Compared the complete reports on
  `7c868a4`, `396caf8`, and `e2db821`. Only `deadline` changed to
  `firstOfferEnd`. The documented command now passes twice with the same
  two snapshot IDs and no active pointer.
- `002258d` connects [eight offline examples](ARCHITECTURE.md#trace-simulation-and-private-files)
  and the [pilot walkthrough](src/home/README.md#what-changes-when-the-free-4-credit-is-corrected)
  to household decisions. Ran all eight and checked the 27 CSV rows,
  including nine unresolved results. The hypothetical Free 4 correction
  leaves controlled-load versions held.

Clarified the [two $50 decisions](DECISIONS.md#what-does-50-a-year-mean),
[release criteria](ROADMAP.md#phases-and-completion-criteria), and
[open findings](audit/findings.md). Checked local Markdown links, anchors,
and package script names across 79 documents. Verified source line ranges
at the [historical revisions](audit/README.md#trace-an-older-decision).
The final focused run included the threshold cases and passed 358 tests.
Kept historical evidence, generated tables, external review text, and
the prototype intact. No external source refresh, full browser rerun,
or P13e work during this documentation review.

## Production readability review

From `f163888` through `c994f2a`, reviewed all 146 production modules
and changed 92. Started with [routine feasibility](src/national/strategy.ts),
[eligibility](src/eligibility.ts), and [reviewed terms](src/national/terms.ts).
Separated a routine that cannot fit from a feasible one with no price.
Clarified time windows, storage losses, thresholds, and offer identities
from collection through billing and reports.

**Equivalence on that revision.** Isolated the comparison from subsequent
regional changes. Matched 49,848 records at 43 operations, including
651 throws, all 119 regional results, 5,445 schema and strategy probes,
and 37,147 equipment, access, and visibility records. A malformed rate
and clock exposed a changed failure order. Restored it in `9502048`.

All 11,936 [priced first visits](audit/market/prices.md#reproduction)
matched the baseline. The independent ledger checked 31,802 annual
estimates and 6,018 withheld amounts. The 2,120 tests passed in eight
host zones. Worker parity, both builds, 150 site cases, and 485 Storybook
cases passed. See `git show e2db821:PROGRESS.md` for coverage and replays.

**Limits.** Some source patterns and calculations exceed 80 columns.
The private CLI has lower portable coverage. Malformed decimal text can
still throw from `safeParse`. The historical worker still suggests
disputed Flow access. Neither behaviour changed in the refactor.

## Earlier results

Use the [evidence index](audit/README.md#choose-the-right-comparison) to
choose the right study. Counts from different selections overlap.
The detailed checkpoint before this edit is available with
`git show 002258d:PROGRESS.md`. Earlier preview ports, deadlines, and
handover prompts in that record are historical.

| Question | Evidence |
| --- | --- |
| What did the frozen inventory cover? | [P13a diagnostic](audit/market/results.md) and [P13b website](audit/market/website.md) |
| Which amounts were independently checked? | [P13c prices](audit/market/prices.md) and [the separate hourly comparison](audit/market/whole-day.md#check-a-new-selection) |
| What changed a household’s choice? | [P13d close result and limited supply](audit/market/experience.md), [battery size](audit/market/battery-sizes.md), and [timing](audit/market/flexible-use.md) |
| What should the page show now? | [Price display and interaction](design/eucalyptus.md#comparison-layout), [export advice](site/README.md#evening-exports-in-2040), and [bookmarks](site/README.md#bookmark-a-home) |
| Can an old price still appear? | [Refresh policy](DECISIONS.md#catalogue-maintenance). Show age, respect actual end dates, and honour withdrawals. |

### Small tidy

The [repository review](audit/20261231-repository-review.md) at `99563b4`
identified two unused UI exports. The follow-up removed `limits` and
`describePeriod` and shared the 32 kWh example. The 5000 settings
screenshots matched at 390 and 1434 px.

### Private comparisons

The [original local selection](audit/national/private.md#private-acceptance)
through `99563b4` covered 44 revisions on 34 supplies. At least two annual
estimates were available on 27 supplies with solar and 22 without.
This predates the larger private inventory.

### Combined verification

At `ece7eb2`, all three streams passed together. The 2,076 Node tests,
116 built site cases, 482 Storybook cases plus setup, and 24 private
Node output comparisons passed. Release isolation excluded fixtures,
Storybook, and private inputs. Engine coverage was 99.57% of lines and
96.74% of branches. [Separate site TypeScript coverage](audit/20261231-frontend-triage.md#verification-and-gaps)
was 90.31% and 88.66%, excluding Svelte and browser execution.

### Parallel checkpoints

All three streams are closed. To read the original briefs, run
`git show 3a3674f:STREAMS.md`.

#### Frontend

[All nine P12c corrections](ROADMAP.md#p12c-correct-the-frontend) passed
locally. Verified the four homes offline on desktop and emulated phone,
including keyboard, touch, focus, and 320 px reflow. Keep the
[remaining findings](audit/findings.md) separate from completed fixes.

#### Catalogue

The [31 December source check](audit/national/20261231-sources.md)
covered 76 endpoints. The catalogue stream fixed retained withdrawals,
contradictory VPP requirements, and unsupported import estimates.
The historical replays preserved the independent expectations.

#### Release readiness

`f4fee91` rejected key collisions and oversized editions before storage.
The [release checklist](review/release-readiness.md) records local evidence,
proposed hosted checks, unresolved rights, and owner questions.
Local verification grants no authority to publish.

## Next steps

**[P13e only](ROADMAP.md#p13e-keep-plans-current-and-confirm-distribution-rights).
Can households trust the shortlist after rates change?**

1. Read the [private dependencies](TESTING.md#private-website) and
   [source checks](ROADMAP.md#source-checks-throughout-p13). Start with
   the missing Victorian listings, scheduled GloBird ends, same-ID
   changes, successors, and Rimfire access. Use fresh private stores.
   Preserve `.enket/market-dec31/`, P13a–d, beta, and original archives.
2. Follow the [national edition procedure](review/README.md#national-edition-pass)
   for a quiet refresh and a substantial reset. Reconcile changed, ended,
   withdrawn, and returning revisions. Independently check the report,
   all four homes, rejection, retry, and rollback without reviving a
   withdrawal.
3. Record human review time and exceptions separately from engineering,
   collection, and waiting. Identify who handles failed collections.
   Keep [refresh timing flexible](DECISIONS.md#catalogue-maintenance)
   and approval manual.
4. Complete the [distribution inventory](review/release-readiness.md#distribution-holds),
   credits, and explanations. Check [hourly profiles](audit/market/whole-day.md#check-a-new-selection)
   separately from fixed historical prices. Withhold uncleared material,
   recheck the remaining coverage, and record missing evidence and owner
   decisions. No further [household sessions](ROADMAP.md#household-observation).

> Read AGENTS.md, PROGRESS.md, and TESTING.md. Complete P13e only.
> Show whether households can trust the shortlist after a quiet refresh
> and a substantial reset. Use fresh private stores, verify the four
> homes, check recovery and distribution rights, and document unresolved
> decisions. Verify and commit each milestone locally. Stop before P13f,
> real signing, hosting, sharing, or release.
